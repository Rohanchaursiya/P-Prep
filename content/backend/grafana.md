### Q1. Monitoring vs observability?
Subtopic: Observability Concepts

An alert says that 8% of checkout requests fail: that is monitoring. You then split the errors by app version, region and payment provider, and find that only version 2.3 with one provider fails. Nobody had built a dashboard for that combination; being able to ask the new question is observability.

### Q2. What are the three pillars?
Subtopic: Observability Concepts

One slow checkout, seen through each pillar:

```text
Metric:  p95 latency of checkout rose from 0.3 s to 2.4 s at 14:05
Trace:   one request took 2.4 s, of which 2.1 s was in payment-service
Log:     payment-service: "connection pool exhausted, waited 2000 ms"
```

The metric shows that there is a problem, the trace shows where, and the log explains it.

### Q3. What are the four golden signals?
Subtopic: Signals and Methods

For a checkout API:

- **Latency:** 95% of requests finish within 300 ms.
- **Traffic:** 120 requests per second.
- **Errors:** 0.4% return a 5xx status.
- **Saturation:** 45 of 50 database connections are in use.

The last one is an early warning: users notice nothing yet, but a small rise in traffic will make requests wait.

### Q4. RED vs USE?
Subtopic: Signals and Methods

An orders API has a normal rate and few errors, but its duration doubles (RED). On the database server, disk utilization is 100% and I/O requests are queueing, which is saturation (USE). RED shows that users are affected; USE points to the resource that causes it.

### Q5. Why look at percentiles rather than averages?
Subtopic: Signals and Methods

Out of 100 requests, 98 take 50 ms and 2 take 5,000 ms:

```text
Average = (98 x 50 + 2 x 5000) / 100 = 149 ms
Median  = 50 ms
p99     = 5,000 ms
```

149 ms looks fine and describes no real request. The p99 shows that some users wait 5 seconds.

### Q6. What is Grafana?
Subtopic: Platform Overview

If Grafana is down from 10:00 to 11:00, the graphs for that hour are complete once it is back, because Prometheus kept collecting. If Prometheus is down for that hour, the graphs have a gap, however healthy Grafana was.

### Q7. Grafana vs Prometheus?
Subtopic: Related Tools

Prometheus answers queries without Grafana:

```bash
curl -s 'http://localhost:9090/api/v1/query?query=up'
```

```json
{
  "status": "success",
  "data": {
    "resultType": "vector",
    "result": [
      { "metric": { "__name__": "up", "instance": "api:3000", "job": "api" }, "value": [1766750400, "1"] }
    ]
  }
}
```

A Grafana panel sends the same kind of request and draws the result.

### Q8. What is a data source?
Subtopic: Platform Overview

A data source can be defined in a file under `/etc/grafana/provisioning/datasources/`:

```yaml
apiVersion: 1
datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true
```

`access: proxy` means that the Grafana server sends the queries, so users' browsers do not need to reach Prometheus.

### Q9. What are the main building blocks?
Subtopic: Platform Overview

How they fit together in one case:

```text
Folder          Payments (editable by the payments team)
Dashboard       Checkout API
Variable        env = staging | prod
Panel           "Requests by status" (table)
Query           sum by (status) (rate(http_requests_total{env="$env"}[5m]))
Transformation  rename the column "Value" to "Requests/s"
```

### Q10. Grafana vs Kibana vs Datadog?
Subtopic: Related Tools

- A team already keeps all logs in Elasticsearch and searches their text all day: Kibana.
- A team has Prometheus, a PostgreSQL database and CloudWatch, and wants them on one page: Grafana.
- A team of four with no time to run monitoring servers and a budget for it: Datadog.

### Q11. What is the LGTM stack?
Subtopic: Related Tools

Each backend has its own query language, and Grafana shows them all:

```text
Loki   (LogQL)    {app="checkout"} |= "error"
Tempo  (TraceQL)  { resource.service.name = "checkout" && duration > 2s }
Mimir  (PromQL)   sum(rate(http_requests_total{job="checkout"}[5m]))
```

Existing PromQL queries and dashboards work with Mimir, because it is compatible with Prometheus.

### Q12. Which panel type do you use for what?
Subtopic: Panels and Design

For an API dashboard: requests per second as a **time series**, current availability (99.95%) as a **stat**, disk use at 72% of capacity as a **gauge**, and the ten slowest routes as a **table**. Latency buckets fit a **heatmap**: if there are two separate bands, one at 50 ms and one at 2 s, you see that some requests take a different path. An average line would hide this.

### Q13. What are variables?
Subtopic: Variables and Intervals

Variables can depend on each other. `job` lists only jobs of the selected environment:

```text
env  =  label_values(up, env)
job  =  label_values(up{env="$env"}, job)
```

If the user selects `api` and `web`, Grafana turns `job=~"$job"` into `job=~"(api|web)"`. With `job="$job"` it would look for a job literally named `(api|web)` and show no data.

### Q14. What is `$__rate_interval`?
Subtopic: Variables and Intervals

It is the larger of `$__interval + scrape interval` and `4 x scrape interval`. With a 15-second scrape interval:

```text
Zoomed in,  $__interval = 15s:  max(30s, 60s)    = 60s
Zoomed out, $__interval = 5m:   max(5m15s, 60s)  = 5m15s
```

Zoomed in, `rate(...[$__interval])` would cover only about one sample and stay empty. Set the scrape interval in the data source settings to the real value, or the calculation is wrong.

### Q15. What makes a good dashboard?
Subtopic: Panels and Design

A layout for one service:

```text
Row 1   Availability | Requests/s | Error % | p95 latency
Row 2   Errors by route        | Latency heatmap
Row 3   CPU and memory         | DB connections (collapsed)
Links   Logs | Traces | Runbook
```

The person on call should see from row 1 within seconds whether users are affected. Units matter too: `0.3` on an axis is unclear, but `300 ms` is not.

### Q16. Why is a dashboard slow, and how do you fix it?
Subtopic: Dashboard Maintenance

A dashboard has 30 panels with one query each, and 20 people keep it open:

```text
Refresh every 5 s:   30 x 12 x 20 = 7,200 queries per minute
Refresh every 1 min: 30 x  1 x 20 =   600 queries per minute
```

If one panel calculates p95 over 50,000 bucket series, replace it with a recording rule, so that each load reads a few finished series instead.

### Q17. What are annotations?
Subtopic: Panels and Design

A deployment pipeline can create one through the HTTP API:

```bash
curl -X POST https://grafana.example.com/api/annotations \
  -H "Authorization: Bearer $GRAFANA_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"tags": ["deploy", "checkout"], "text": "checkout v2.3.0 deployed"}'
```

Dashboards that show annotations with the tag `deploy` get a vertical line at this moment. If latency rises right after the line, check that release first.

### Q18. How do you manage dashboards as code?
Subtopic: Dashboard Maintenance

A provider file in `/etc/grafana/provisioning/dashboards/` tells Grafana where the JSON files are:

```yaml
apiVersion: 1
providers:
  - name: team-dashboards
    folder: Payments
    type: file
    allowUiUpdates: false
    options:
      path: /var/lib/grafana/dashboards
```

To change a panel, edit a copy in the interface, export its JSON and open a pull request. With `allowUiUpdates: false`, nobody can save directly over the provisioned dashboard.

### Q19. What is Prometheus?
Subtopic: Prometheus Architecture

The default configuration monitors Prometheus itself, so you can try it in a minute:

```bash
docker run -d -p 9090:9090 prom/prometheus
```

Open `http://localhost:9090` and run `rate(prometheus_http_requests_total[5m])`. You see the request rate of Prometheus' own web server, one series per handler and status code.

### Q20. How does Prometheus collect data?
Subtopic: Collecting Metrics

A minimal target definition:

```yaml
scrape_configs:
  - job_name: api
    scrape_interval: 15s
    static_configs:
      - targets: ["api:3000"]
```

Every 15 seconds it requests `http://api:3000/metrics` and receives plain text such as `http_requests_total{method="GET",status="200"} 10482`. Prometheus adds the labels `job="api"` and `instance="api:3000"`.

### Q21. Pull vs push?
Subtopic: Collecting Metrics

A nightly backup runs for two minutes, so a scrape could miss it. It pushes its result at the end:

```bash
echo "backup_last_success_timestamp_seconds $(date +%s)" \
  | curl --data-binary @- http://pushgateway.example.com:9091/metrics/job/nightly_backup
```

An alert on `time() - backup_last_success_timestamp_seconds > 26 * 3600` then fires when no backup has succeeded for 26 hours.

### Q22. What are the parts of a Prometheus setup?
Subtopic: Prometheus Architecture

Follow one disk alert through all parts:

```text
Node Exporter   exposes node_filesystem_avail_bytes on port 9100
Prometheus      scrapes it and evaluates the alert rule
Alertmanager    receives the firing alert and sends it to the on-call person
Grafana         shows the disk graph linked from the message
```

If Grafana is down at this moment, the alert is still delivered.

### Q23. How do you add metrics to an application?
Subtopic: Collecting Metrics

### Q24. How does Prometheus store data, and for how long?
Subtopic: Storage and Availability

Estimate the disk space for 100,000 series scraped every 15 seconds, at about 1.5 bytes per sample:

```text
Samples per second = 100,000 / 15             = about 6,667
15 days            = 1,296,000 seconds
Disk               = 6,667 x 1,296,000 x 1.5  = about 13 GB
```

To keep 30 days, start Prometheus with `--storage.tsdb.retention.time=30d` and plan about twice the space.

### Q25. How do you make Prometheus highly available?
Subtopic: Storage and Availability

Both servers have the same configuration except for one label:

```yaml
global:
  external_labels:
    cluster: prod
    replica: a   # the second server uses "b"
```

Start Thanos Query with `--query.replica-label=replica`. If server `a` restarts for five minutes, Thanos fills the gap with data from `b`. For Alertmanager, drop the `replica` label with `alert_relabel_configs`, because alerts are deduplicated only when their labels are identical.

### Q26. What are the metric types?
Subtopic: Types and Naming

How they look on a `/metrics` page:

```text
# TYPE http_requests_total counter
http_requests_total{status="200"} 10482
# TYPE queue_size gauge
queue_size 17
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{le="0.1"} 850
http_request_duration_seconds_bucket{le="0.5"} 980
http_request_duration_seconds_bucket{le="+Inf"} 1000
http_request_duration_seconds_sum 92.4
http_request_duration_seconds_count 1000
```

Buckets are cumulative: 980 requests took at most 0.5 s, including the 850 that took at most 0.1 s.

### Q27. Histogram vs summary?
Subtopic: Types and Naming

Two servers handled 1,000 requests each. With histograms you can add the buckets:

```text
Requests <= 0.3 s:  server A 990  +  server B 500  =  1,490 of 2,000  =  74.5%
```

With summaries you only have "p95 on A = 0.2 s" and "p95 on B = 1.8 s". The average, 1.0 s, is not the p95 of all requests, and there is no way to calculate the real one from these two numbers.

### Q28. What is a label?
Subtopic: Labels and Cardinality

One metric name, three separate time series:

```text
http_requests_total{method="GET",  status="200"}  9120
http_requests_total{method="GET",  status="500"}    14
http_requests_total{method="POST", status="200"}   861
```

`http_requests_total{method="GET"}` selects the first two, and `sum(http_requests_total)` adds all three to 9,995.

### Q29. What is high cardinality, and why is it dangerous?
Subtopic: Labels and Cardinality

A counter has 5 methods and 4 statuses, so at most 20 series. Someone adds `user_id` for 50,000 users:

```text
Before:  5 x 4            =        20 series
After:   5 x 4 x 50,000   = 1,000,000 series (at most)
```

To find what one user did, search the logs for `user_id` instead. The metric only needs to show that errors are rising.

### Q30. How many series does a metric create?
Subtopic: Labels and Cardinality

Add a `region` label with 3 values to the metric from the answer:

```text
Counter:    6,000 x 3  =  18,000 series
Histogram: 84,000 x 3  = 252,000 series
```

These are upper limits, because not every combination occurs. If each instance runs in only one region, `region` adds no new series at all.

### Q31. How should metrics be named?
Subtopic: Types and Naming

```text
Avoid                      Better
requestTime                http_request_duration_seconds
memory_mb                  process_resident_memory_bytes
orders                     orders_created_total
errors_api_get_total       api_errors_total{method="GET"}
```

The last line moves a value from the name into a label, so one query can add up all methods. Grafana converts base units for display: with the unit "seconds", 0.25 is shown as 250 ms.

### Q32. Instant vector vs range vector?
Subtopic: Vectors and Rates

```promql
up{job="api"}          # instant: 1 value per instance
up{job="api"}[1m]      # range: about 4 values per instance at a 15s scrape interval
avg_over_time(up{job="api"}[1h])   # range in, instant out: availability of each target
```

You cannot draw a range vector directly. Graphing the second line gives the error `invalid expression type "range vector" for range query, must be Scalar or instant Vector`.

### Q33. `rate` vs `irate` vs `increase`?
Subtopic: Vectors and Rates

A counter grows from 1,000 to 1,300 in five minutes, and the last two samples, 15 seconds apart, are 1,240 and 1,300 (ignoring extrapolation):

```text
rate(x[5m])      = 300 / 300 s = 1 per second
increase(x[5m])  = 300
irate(x[5m])     = 60 / 15 s   = 4 per second
```

`irate` shows the burst at the end, and `rate` smooths it over the whole window.

### Q34. Write queries for a service's traffic, errors and latency.
Subtopic: Aggregation and Joins

If 3 of 120 requests per second fail, the error query returns 3 / 120 = 0.025, or 2.5%. To find which route causes it, keep `path` on both sides:

```promql
topk(5,
  sum by (path) (rate(http_requests_total{status=~"5.."}[5m]))
    / sum by (path) (rate(http_requests_total[5m]))
)
```

A result such as `{path="/checkout"} 0.31` shows that one route has a 31% error rate, which the overall 2.5% hides.

### Q35. `by` vs `without`?
Subtopic: Aggregation and Joins

Four series with the labels `path` and `instance`:

```text
{path="/a", instance="1"} 10     {path="/a", instance="2"} 20
{path="/b", instance="1"}  5     {path="/b", instance="2"}  5
```

`sum by (path)` and `sum without (instance)` both give `/a` = 30 and `/b` = 10. If you later add a `region` label, `by (path)` drops it, while `without (instance)` keeps it and returns one result per path and region.

### Q36. How do you join two metrics?
Subtopic: Aggregation and Joins

### Q37. What are recording rules?
Subtopic: Rules and Detection

```yaml
groups:
  - name: api-recording
    interval: 30s
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job) (rate(http_requests_total[5m]))
```

A panel then uses `job:http_requests:rate5m{job="api"}` and reads one series instead of thousands. The new series starts when the rule is loaded; older data is not filled in automatically.

### Q38. How do you detect a missing metric?
Subtopic: Rules and Detection

`up == 0` and `absent()` catch different failures:

```text
Target listed but not answering:    up == 0 matches,   absent(up{...}) is empty
Target removed from the config:     up == 0 is empty,  absent(up{...}) returns 1
```

The second case happens, for instance, when service discovery breaks after a label is renamed. For metrics that appear only now and then, `absent_over_time(metric[1h])` avoids false alarms.

### Q39. How do you predict when a disk will be full?
Subtopic: Rules and Detection

Free space has been falling by 2 GB per hour in a steady line:

```text
40 GB free:   40 - (24 x 2)  =  -8 GB   -> below 0, the alert matches
100 GB free: 100 - (24 x 2)  =  52 GB   -> no alert
```

A fixed rule such as "less than 10% free" would treat a slowly filling 10 TB disk and a rapidly filling 50 GB disk the same. Add `for: 1h` so that one large temporary file does not trigger it.

### Q40. What is Loki?
Subtopic: Loki Overview

For this log line, only the part in braces is indexed:

```text
{app="orders", env="prod"}  2026-03-02T10:15:00Z level=error msg="payment timeout" order_id=1842
```

The query `{app="orders", env="prod"} |= "1842"` uses the index to find the stream, then reads through its compressed text for `1842`. A narrow label selector and time range keep that scan small.

### Q41. Loki vs Elasticsearch?
Subtopic: Loki Overview

- "Show errors of the orders service in the last 30 minutes": Loki is a good fit, because labels and time limit the data to a small part.
- "Find this email address in all logs of the last 90 days": Elasticsearch looks it up in its index, while Loki has to scan everything stored for that period.

### Q42. How do logs get into Loki?
Subtopic: Log Collection

A Grafana Alloy configuration that reads the logs of all Docker containers:

```text
discovery.docker "containers" {
  host = "unix:///var/run/docker.sock"
}
loki.source.docker "logs" {
  host       = "unix:///var/run/docker.sock"
  targets    = discovery.docker.containers.targets
  forward_to = [loki.write.default.receiver]
}
loki.write "default" {
  endpoint {
    url = "http://loki:3100/loki/api/v1/push"
  }
}
```

The application only prints to stdout and does not know that Loki exists.

### Q43. What is LogQL?
Subtopic: Log Queries and Labels

Calculate a latency percentile from logs when the application has no metric for it:

```logql
quantile_over_time(0.95,
  {app="orders"} | json | __error__="" | unwrap duration_ms [5m]
) by (app)
```

`unwrap` uses the number in the `duration_ms` field as the value, and `__error__=""` skips lines that are not valid JSON. With 100 matching lines like `{"path":"/orders","duration_ms":240}`, you get their p95 in milliseconds.

### Q44. What are good Loki labels?
Subtopic: Log Queries and Labels

```text
app (10) x env (3) x cluster (2)          =  at most 60 streams
the same plus request_id, 1 million a day =  at least 1 million new streams a day
```

You can still find one request without a label:

```logql
{app="orders", env="prod"} | json | request_id="req-81f2"
```

### Q45. What should a good log entry contain?
Subtopic: Log Collection

```json
{
  "time": "2026-03-02T10:15:00.123Z",
  "level": "error",
  "service": "payment",
  "message": "card provider timed out",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "order_id": 1842,
  "duration_ms": 3000
}
```

Compare it with `Error in payment!!`: that line cannot be filtered, counted or connected to a request. The entry includes the order ID but no card number.

### Q46. What is a trace?
Subtopic: Tracing Concepts

One checkout request as a tree of spans:

```text
POST /checkout             820 ms  gateway
└─ create order            790 ms  order-service
   ├─ INSERT orders         15 ms  order-service
   └─ POST /charge         740 ms  payment-service
```

About 90% of the time is spent in the payment call. The trace ID travels in a header: `traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`, which contains version, trace ID, parent span ID and flags (`01` = sampled).

### Q47. What is OpenTelemetry?
Subtopic: Telemetry Integration

Applications send OTLP to the Collector, and only its configuration knows the backend:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
exporters:
  otlp:
    endpoint: tempo:4317
    tls:
      insecure: true
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlp]
```

To move from Tempo to another backend that accepts OTLP, change the exporter. No service has to be rebuilt. (`insecure: true` is for a private test network only.)

### Q48. What is sampling?
Subtopic: Tracing Concepts

A service handles 1,000,000 requests a day, of which 500 fail:

```text
1% head sampling:        10,000 traces kept, about 5 of them errors
Tail sampling
  (all errors + 1%):     about 10,500 traces kept, all 500 errors
```

The storage is nearly the same, but with head sampling the failed request a customer asks about is probably missing. The price is that the Collector must hold all spans in memory until each trace is complete.

### Q49. How do you connect metrics, logs and traces?
Subtopic: Telemetry Integration

An exemplar adds a trace ID to a histogram bucket (OpenMetrics format):

```text
http_request_duration_seconds_bucket{le="2.5"} 1043 # {trace_id="4bf92f3577b34da6a3ce929d0e0e4736"} 1.8
```

In Grafana it appears as a dot on the latency graph. Click it to open that 1.8-second trace in Tempo, then read the logs of the same request:

```logql
{app="checkout"} |= "4bf92f3577b34da6a3ce929d0e0e4736"
```

### Q50. What makes a good alert?
Subtopic: Alert Quality

```text
Bad:   CPU high on node-7

Good:  [critical] Checkout: 7.2% of requests failing for 5 minutes (limit 5%)
       Impact: customers cannot pay
       Runbook: https://wiki.example.com/runbooks/checkout-errors
```

At 3 a.m., the second message tells the person how serious it is and what to do first. The first may just be a nightly report using the CPU as planned.

### Q51. How does an alert rule work in Prometheus?
Subtopic: Rules and Notifications

The rule from the answer, evaluated once a minute:

```text
10:00  error rate 7%   pending
10:03  error rate 2%   inactive (the timer is reset)
10:06  error rate 8%   pending
10:11  still above 5%  firing, sent to Alertmanager
```

A 3-minute spike wakes nobody. The cost is a delay: with `for: 5m`, a real outage is reported at least five minutes after the rule first matches.

### Q52. What does Alertmanager do?
Subtopic: Rules and Notifications

```yaml
route:
  receiver: team-chat
  group_by: [alertname, cluster]
  routes:
    - matchers: ['severity="critical"']
      receiver: on-call-phone
inhibit_rules:
  - source_matchers: ['alertname="ClusterDown"']
    target_matchers: ['severity="warning"']
    equal: [cluster]
receivers:
  - name: team-chat
  - name: on-call-phone
```

If 40 pods raise the same critical alert, the on-call person gets one grouped message. While `ClusterDown` fires, warnings from that cluster are held back. The receivers here still need their chat or phone settings.

### Q53. Grafana alerting vs Prometheus alerting?
Subtopic: Rules and Notifications

"No order in the last 15 minutes" may be a question only the shop database can answer. A Grafana alert rule can query PostgreSQL directly:

```sql
SELECT count(*) AS orders
FROM orders
WHERE created_at > now() - interval '15 minutes';
```

Alert when the value is below 1. A Prometheus rule cannot do this unless the application or an exporter first exposes the number as a metric.

### Q54. What should happen when there is no data?
Subtopic: Rules and Notifications

- **Error rate of the payment API:** choose alert, because no data probably means it is down or not scraped.
- **Count of 5xx responses where the series exists only after the first error:** choose normal, because no data is the healthy state.
- **A source with short connection problems:** keep the last state, so the alert does not switch on and off.

### Q55. What is alert fatigue?
Subtopic: Alert Quality

A team gets 200 alerts a week and acts on 10, so 95% are noise and the important one is easily missed. In a review, they delete "CPU above 80%", turn "certificate expires in 21 days" into a ticket, and group 60 pod alerts into one per service. The phone then rings only for problems that need someone now.

### Q56. SLI vs SLO vs error budget?
Subtopic: SLOs and Error Budgets

A service receives 10 million requests in 30 days with an SLO of 99.9%:

```text
Error budget:  0.1% x 10,000,000   = 10,000 failed requests
So far:        4,000 failed        = 40% of the budget used
SLI if the period ended now:         99.96%
```

There is room for risky releases. At 9,500 failures, the team would pause new features and work on reliability instead.

### Q57. What is burn rate alerting?
Subtopic: SLOs and Error Budgets

For a 99.9% SLO, using two recording rules for the error ratio:

```promql
job:slo_errors:ratio_rate1h{job="api"} > (14.4 * 0.001)
and
job:slo_errors:ratio_rate5m{job="api"} > (14.4 * 0.001)
```

At this speed, the 30-day budget (720 hours) is gone in 720 / 14.4 = 50 hours. When the problem is fixed, the 5-minute value drops quickly and the alert ends, although the 1-hour value is still high.

### Q58. What does Grafana store in its own database?
Subtopic: Storage and Access

Settings for running several Grafana instances on one PostgreSQL database:

```yaml
environment:
  GF_DATABASE_TYPE: postgres
  GF_DATABASE_HOST: db:5432
  GF_DATABASE_NAME: grafana
  GF_DATABASE_USER: grafana
  GF_DATABASE_PASSWORD__FILE: /run/secrets/grafana_db
```

With the default SQLite file inside a container and no volume, all dashboards created in the interface are lost when the container is replaced.

### Q59. How do you manage access?
Subtopic: Storage and Access

Developers sign in through SSO as Viewers, and the payments team gets Edit permission only on the "Payments" folder. The CI pipeline uses a service account rather than a person's login:

```bash
curl -H "Authorization: Bearer $GRAFANA_SA_TOKEN" \
  "https://grafana.example.com/api/search?type=dash-db"
```

When someone leaves the company, their SSO account is disabled and the pipeline keeps working.

### Q60. How do you secure Grafana?
Subtopic: Storage and Access

Give Grafana a database user that can only read what dashboards need:

```sql
CREATE USER grafana_ro WITH PASSWORD 'change-me';
GRANT USAGE ON SCHEMA reporting TO grafana_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA reporting TO grafana_ro;
```

If the data source used the database owner instead, anyone with edit rights could write a panel query that reads the customers table or even runs `DELETE`. A hidden panel does not protect data; the account's permissions do.

### Q61. How do you monitor Kubernetes?
Subtopic: Monitoring Infrastructure

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: orders
  labels:
    release: monitoring
spec:
  selector:
    matchLabels:
      app: orders
  endpoints:
    - port: http
      path: /metrics
      interval: 30s
```

`port` is the **name** of the port in the Service, not its number. If the target does not appear, check the `release` label: by default the chart selects only monitors labelled with its Helm release name, here `monitoring`.

### Q62. Who monitors the monitoring?
Subtopic: Monitoring Infrastructure

The rule is always true:

```yaml
- alert: Watchdog
  expr: vector(1)
  labels:
    severity: none
  annotations:
    summary: "Alerting pipeline is working"
```

Alertmanager sends it to an outside heartbeat service every 5 minutes. If Prometheus, Alertmanager or the network fails, the signal stops, and the outside service calls you after, say, 15 minutes of silence.

### Q63. An alert says latency has risen. How do you investigate?
Subtopic: Incident Investigation

```text
14:07  Alert: p95 of the orders API is 2.4 s (normally 0.3 s)
14:09  Only GET /orders is slow, in all regions, since 14:02
14:10  Annotation: orders v5.1 deployed at 14:01
14:12  Slow trace: 80 small SQL queries in one request
14:14  Roll back to v5.0; p95 returns to 0.3 s by 14:18
Later  Fix the N+1 query and add a test for the query count
```

The rollback came before the full explanation, because it was the fastest way to help users.

### Q64. Grafana shows "No data". What do you check?
Subtopic: Query and Graph Problems

Shorten the query step by step until data appears:

```promql
sum(rate(http_requests_total{job="api", status="5xx"}[5m]))   # no data
rate(http_requests_total{job="api", status="5xx"}[5m])        # no data
http_requests_total{job="api"}                                # data
```

The last result shows `status="500"`, so the filter must be `status=~"5.."`. If even `up{job="api"}` returns nothing, the problem is the scrape configuration and not the panel.

### Q65. Prometheus runs out of memory. What do you do?
Subtopic: Monitoring Operations

### Q66. The error rate graph shows 100%, but only one request failed. Why?
Subtopic: Query and Graph Problems

```text
03:00  1 request in 5 minutes,    1 failed   -> 100%   (1 affected user)
12:00  30,000 requests in 5 min,  1,800 fail ->   6%   (serious problem)
```

With the condition "more than 1 request per second", the night case is ignored: 1 / 300 s is about 0.003 per second. The noon case has 100 per second and still fires.

### Q67. A counter graph only goes up. How do you make it useful?
Subtopic: Query and Graph Problems

`orders_created_total` shows 1,204,332, which says nothing about today. Ask for a period instead:

```promql
sum(rate(orders_created_total[5m])) * 60    # orders per minute
sum(increase(orders_created_total[24h]))    # orders in the last 24 hours
```

If the first drops from 40 to 0 at noon, you see it at once. On the raw graph, the line would only become flat.

### Q68. How would you set up monitoring for a new service?
Subtopic: Monitoring Operations

For a new coupon service:

```text
SLO         99.9% of requests succeed; 95% finish within 200 ms
Metrics     http_requests_total, http_request_duration_seconds,
            coupons_redeemed_total
Logs        JSON with trace_id and coupon_id
Alerts      error budget burns too fast; no redemptions for 30 minutes
Test        stop its database in staging: does the alert arrive,
            and does the runbook help?
```

The business metric catches cases where every response is 200 but no coupon is actually applied.

### Q69. Users report problems, but all dashboards are green. Why?
Subtopic: Incident Investigation

One region receives 5% of the traffic, and 60% of its requests fail:

```text
Overall error rate = 5% x 60% = 3%   -> below the 5% alert limit: green
That region        = 60%             -> most of its users see errors
```

Splitting the error rate with `sum by (region) (...)` shows it at once. If the requests never arrive because of a DNS mistake, server metrics show only less traffic, so a synthetic check from outside is needed.
