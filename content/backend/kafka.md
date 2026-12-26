### Q1. What is Kafka?
Subtopic: Why Kafka

A ride-hailing app writes each trip event once to a `trips` topic, and three teams read it independently:

```text
trips:  [TripStarted] [LocationUpdated] [TripEnded] ...
billing    has read up to TripEnded
analytics  has read up to TripStarted, runs hourly
support    joined today, reads from the beginning
```

Reading does not remove anything, so the slow analytics job does not affect billing.

### Q2. What is Kafka used for?
Subtopic: Why Kafka

An online shop might run all of these on one cluster:

- `orders`: the order service tells payment, inventory and email that an order was placed.
- `page-views`: each click is recorded for product recommendations.
- `app-logs`: servers send logs here before they are loaded into Elasticsearch.
- `db.public.products`: row changes captured from PostgreSQL keep the search index current.

### Q3. What are the main components?
Subtopic: Architecture

Describing a topic shows most of these parts at once:

```bash
kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic orders
```

```text
Topic: orders  PartitionCount: 3  ReplicationFactor: 3
  Topic: orders  Partition: 0  Leader: 1  Replicas: 1,2,3  Isr: 1,2,3
  Topic: orders  Partition: 1  Leader: 2  Replicas: 2,3,1  Isr: 2,3,1
  Topic: orders  Partition: 2  Leader: 3  Replicas: 3,1,2  Isr: 3,1,2
```

The output is shortened. The numbers 1, 2 and 3 after `Leader` are broker IDs, so each broker leads one partition here.

### Q4. Why use a message broker at all?
Subtopic: Why Kafka

Checkout calls payment (200 ms), inventory (50 ms), email (120 ms) and loyalty (80 ms) one after another, so the user waits 450 ms, and a broken email service breaks checkout. With a broker, checkout takes the payment, publishes `OrderPlaced`, and responds. If the email service is down for an hour, its messages wait and are sent when it returns. The price is that the loyalty points may appear a few seconds late.

### Q5. Kafka vs RabbitMQ?
Subtopic: Why Kafka

Two needs in one company:

- **Orders** are read by billing, search and fraud detection. Fraud detection later wants to reprocess the last 5 days with a new model. Kafka fits, because the events are still in the log.
- **Thumbnail jobs** go to whichever of 20 workers is free, must run once, and are useless afterwards. RabbitMQ fits: a job is acknowledged and gone, and urgent jobs can use a priority queue.

### Q6. What replaced ZooKeeper?
Subtopic: Architecture

Settings for one of three dedicated KRaft controllers:

```text
process.roles=controller
node.id=1
controller.quorum.voters=1@ctrl1.example.com:9093,2@ctrl2.example.com:9093,3@ctrl3.example.com:9093
controller.listener.names=CONTROLLER
listeners=CONTROLLER://:9093
```

The quorum needs a majority: 3 controllers survive the loss of 1, and 5 survive the loss of 2. You can check the current leader with `kafka-metadata-quorum.sh --bootstrap-server localhost:9092 describe --status`.

### Q7. Why is Kafka fast?
Subtopic: Architecture

Batching alone makes a large difference. Sending 1,000,000 messages of 100 bytes one by one takes 1,000,000 requests. A 16 KB batch holds about 160 of them, which cuts it to roughly 6,250 requests. Similar messages in one batch also compress well, because JSON field names such as `"customerId"` repeat in every one.

### Q8. What is a partition, and why does it matter?
Subtopic: Partition Basics

A topic `orders` with 3 partitions:

```text
Partition 0:  0 1 2 3 4 5        -> broker 1, read by consumer A
Partition 1:  0 1 2              -> broker 2, read by consumer B
Partition 2:  0 1 2 3            -> broker 3, read by consumer C
```

Each partition numbers its own records, so offset 2 exists three times. A record is identified by topic, partition **and** offset together.

### Q9. Does Kafka guarantee ordering?
Subtopic: Partition Basics

Order 7 is created, paid and shipped.

```text
No key:         partition 0: Created        partition 1: Paid, Shipped
Key = "ord-7":  partition 1: Created, Paid, Shipped
```

Without a key, the consumer of partition 1 may handle `Paid` before another consumer has handled `Created`. With the key, all three stay in sequence. Orders 7 and 8 have no guaranteed order between them, which is normally fine.

### Q10. How is the partition chosen?
Subtopic: Partition Strategy

Choosing the partition in three ways with the Java producer:

```java
// Same key, same partition, as long as the partition count stays the same
producer.send(new ProducerRecord<>("orders", "ord-7", json));

// No key: the producer spreads batches over partitions
producer.send(new ProducerRecord<>("orders", json));

// Explicit partition 2
producer.send(new ProducerRecord<>("orders", 2, "ord-7", json));
```

As a worked case, if the hash of a key is 1,000,003 and there are 6 partitions, the record goes to 1,000,003 mod 6 = partition 1.

### Q11. How many partitions should a topic have?
Subtopic: Partition Strategy

A topic must handle 60 MB/s. Tests show one consumer processes 8 MB/s, and a producer can write 20 MB/s to one partition:

```text
Consumers:  60 / 8  = 7.5  -> 8 partitions
Producers:  60 / 20 = 3    -> 3 partitions
Take the larger: 8, then add room to grow -> 12
```

Twelve also divides evenly among 2, 3, 4, 6 or 12 consumers, so no consumer gets more partitions than another.

### Q12. Can you change the number of partitions?
Subtopic: Partition Strategy

Growing `orders` from 6 to 8 partitions:

```bash
kafka-topics.sh --bootstrap-server localhost:9092 --alter --topic orders --partitions 8
```

Take a key whose hash is 1,000,003. Before, it maps to 1,000,003 mod 6 = 1. After, it maps to 1,000,003 mod 8 = 3. Old events stay in partition 1 and new ones go to partition 3, so two consumers may process the same order at once. Asking for `--partitions 4` is rejected with an error.

### Q13. How long does Kafka keep data?
Subtopic: Storage and Retention

Keeping one topic for 3 days (259,200,000 ms):

```bash
kafka-configs.sh --bootstrap-server localhost:9092 --alter \
  --entity-type topics --entity-name page-views \
  --add-config retention.ms=259200000
```

Segments explain the delay. A quiet topic with default settings rolls a new segment only after 7 days, and a segment is deleted once its **newest** record is over 7 days old. The first record in it can therefore live for about 14 days.

### Q14. What is log compaction?
Subtopic: Storage and Retention

A compacted `user-profiles` topic, before and after cleaning:

```text
Before:  0:u1=Pune  1:u2=Delhi  2:u1=Mumbai  3:u2=null  4:u3=Goa
After:              2:u1=Mumbai  3:u2=null  4:u3=Goa
```

Offsets do not change, so there are gaps. The tombstone for `u2` stays for a while (`delete.retention.ms`, 24 hours by default) so that consumers can see the deletion, and is then removed too. A new consumer rebuilds the current state by reading the topic from the start.

### Q15. What does a record contain?
Subtopic: Storage and Retention

The console consumer can print every part of a record:

```bash
kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic orders \
  --from-beginning --property print.timestamp=true --property print.partition=true \
  --property print.offset=true --property print.headers=true --property print.key=true
```

```text
CreateTime:1718000000000  Partition:2  Offset:57  traceId:abc123  ord-7  {"status":"PAID"}
```

In this record `ord-7` is the key, `traceId` is a header, and the JSON is the value. Headers suit tracing data that consumers can read without parsing the value.

### Q16. What happens when a producer sends a record?
Subtopic: Sending and Acks

Handling the result of an asynchronous send in Java:

```java
producer.send(new ProducerRecord<>("orders", "ord-7", json), (metadata, error) -> {
    if (error != null) {
        log.error("Order ord-7 was not published", error);
    } else {
        log.info("Stored in partition {} at offset {}", metadata.partition(), metadata.offset());
    }
});
producer.close();   // sends what is still buffered; do this at shutdown only
```

If the program exits without `close()` or `flush()`, records still in the memory buffer are lost, even though `send()` returned normally.

### Q17. What does `acks` mean?
Subtopic: Sending and Acks

How a confirmed message can disappear with `acks=1`:

```text
1. Producer sends ord-7 to the leader, broker 1
2. Broker 1 writes it and replies "ok"
3. Broker 1 crashes before the followers copy the record
4. Broker 2 becomes leader, without ord-7
```

The producer believes the write succeeded and does not retry. With `acks=all`, step 2 waits until every in-sync follower has the record, so broker 2 would have it.

### Q18. What is an idempotent producer?
Subtopic: Sending and Acks

The broker compares sequence numbers per producer and partition:

```text
Producer 9 sends seq 5  -> stored, but the reply is lost on the network
Producer 9 retries seq 5 -> already stored: acknowledged, not written again
Your code calls send() again with the same order -> seq 6: stored as a second record
```

The last line is what happens when a user clicks "Pay" twice. Put a unique ID in the event so that consumers can detect it.

### Q19. How do you increase producer throughput?
Subtopic: Size and Throughput

A producer sends 10,000 messages of 1 KB per second to one partition. In 10 ms, about 100 messages (100 KB) arrive, but the default 16 KB batch holds only about 16. These settings let a batch hold them all:

```text
batch.size=131072
linger.ms=10
compression.type=lz4
```

That means about 100 requests per second instead of more than 600, at the cost of up to 10 ms extra delay. Since Kafka 4.0 the default `linger.ms` is 5; before that it was 0.

### Q20. How do you send large messages?
Subtopic: Size and Throughput

A 40 MB scanned invoice goes to object storage, and only this small event goes through Kafka:

```json
{
  "eventId": "evt-42",
  "type": "InvoiceUploaded",
  "invoiceId": "inv-1001",
  "location": "s3://invoices-example/2024/inv-1001.pdf",
  "sizeBytes": 41943040,
  "sha256": "fake-checksum-for-illustration"
}
```

Upload the file first and publish second, or a fast consumer may look for a file that is not there yet. The files should also be kept at least as long as the topic's retention.

### Q21. How do consumer groups work?
Subtopic: Consumer Groups

A topic with 6 partitions, read by two groups:

```text
Group billing (3 consumers)       Group analytics (1 consumer)
  A: partitions 0, 1                X: partitions 0, 1, 2, 3, 4, 5
  B: partitions 2, 3
  C: partitions 4, 5
```

An order in partition 2 is processed once by billing (B) and once by analytics (X). If B stops, its partitions 2 and 3 are given to A and C, while analytics notices nothing.

### Q22. What if there are more consumers than partitions?
Subtopic: Consumer Groups

A topic has 4 partitions and Kubernetes scales the service to 6 pods. Four pods get one partition each and two get none. If the autoscaler goes to 10 pods because lag is growing, throughput does not change at all, since six pods are now idle. Set the autoscaler's maximum to the partition count. An idle pod is still useful as a standby that takes over if another fails.

### Q23. How are offsets stored?
Subtopic: Offsets

A consumer finishes the records at offsets 40, 41 and 42 and commits 43, the next one to read. It then processes 43 and 44 and crashes before committing:

```text
offsets:    40 41 42 | 43 44 | 45
                     ^ committed offset = 43
```

After the restart it begins at 43, so 43 and 44 are processed a second time. Committing 42 instead of 43 is a common off-by-one mistake, which repeats one record after every restart.

### Q24. Automatic vs manual commit?
Subtopic: Offsets

Manual commit with the plain Java client, using `enable.auto.commit=false`:

```java
while (running) {
    ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(500));
    for (ConsumerRecord<String, String> record : records) {
        saveOrder(record.value());
    }
    consumer.commitSync();   // only after the whole batch is saved
}
```

If `saveOrder` throws on the third of ten records, nothing from this batch is committed. After a restart all ten come again, so `saveOrder` must cope with the first two being repeated.

### Q25. What does `auto.offset.reset` do?
Subtopic: Offsets

A topic already holds 1,000 records (offsets 0 to 999) when a new group starts:

```text
latest    begins at offset 1000, never sees the first 1,000 records
earliest  begins at offset 0 (or the oldest record still retained)
none      throws NoOffsetForPartitionException
```

Once the group has committed an offset, changing the setting to `earliest` has no effect on a restart. To read old records again, reset the group's offsets or use a new `group.id`.

### Q26. What is a rebalance, and what triggers it?
Subtopic: Rebalancing

A consumer polls 500 records and each needs 0.8 seconds because a database is slow:

```text
500 x 0.8 s = 400 s   more than max.poll.interval.ms = 300 s
```

At 300 seconds the consumer leaves the group, and its partitions go to another one. That consumer reads the same 500 records, is equally slow, and is removed as well. The group keeps rebalancing and makes no progress, although no process has crashed.

### Q27. How do you reduce rebalances?
Subtopic: Rebalancing

Settings for a service whose records take about 1 second each, using the classic protocol:

```text
max.poll.records=100
max.poll.interval.ms=300000
partition.assignment.strategy=org.apache.kafka.clients.consumer.CooperativeStickyAssignor
group.instance.id=billing-1
session.timeout.ms=60000
```

A batch takes about 100 seconds, well below the 300 allowed. Each instance needs its own `group.instance.id`. If `billing-1` restarts within 60 seconds, it gets the same partitions back without a rebalance.

### Q28. `session.timeout.ms` vs `max.poll.interval.ms`?
Subtopic: Rebalancing

Two failures, with default settings for the classic protocol in Kafka 3.0 or later:

- The machine loses power. Heartbeats stop, and after 45 seconds (`session.timeout.ms`) the partitions move to other consumers.
- The code hangs on a call without a timeout. The heartbeat thread keeps running, so the session looks healthy. Only after 5 minutes without `poll()` does the consumer leave the group.

In the second case, setting a 10-second timeout on the call helps more than changing Kafka's settings.

### Q29. What is consumer lag?
Subtopic: Lag and Threading

Checking the lag of a group:

```bash
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing
```

```text
GROUP    TOPIC   PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG
billing  orders  0          1500            1520            20
billing  orders  1          1480            1490            10
billing  orders  2          900             5900            5000
```

The output is shortened. Partition 2 is the problem, not the group as a whole. A lag of 5,000 is 5 seconds of work at 1,000 records per second, but almost 3 hours at 30 per minute.

### Q30. Is a Kafka consumer thread-safe?
Subtopic: Lag and Threading

Worker threads process the records at offsets 10, 11 and 12. Offsets 10 and 12 are finished, and 11 is still running:

```text
10 done   11 running   12 done
          ^ commit 11, the next offset to read
```

Committing 13 would lose record 11 if the process crashed now. Committing 11 means 12 may be repeated, which is safe if processing is idempotent. When 11 finishes, you can commit 13 in one step.

### Q31. How does replication work?
Subtopic: Replicas and ISR

Partition 0 of `orders` when broker 1 fails:

```text
Before:  Leader: 1   Replicas: 1,2,3   Isr: 1,2,3
After:   Leader: 2   Replicas: 1,2,3   Isr: 2,3
```

Producers and consumers fetch new metadata and switch to broker 2, usually without any code noticing. When broker 1 returns, it copies the records it missed and joins the ISR again. With a replication factor of 1, the partition would simply be offline.

### Q32. What is the ISR?
Subtopic: Replicas and ISR

Broker 3 has a slow disk and has not caught up with the leader for more than 30 seconds, so it is removed from the ISR. This command lists such partitions:

```bash
kafka-topics.sh --bootstrap-server localhost:9092 --describe --under-replicated-partitions
```

```text
Topic: orders  Partition: 0  Leader: 1  Replicas: 1,2,3  Isr: 1,2
```

Broker 3 is still in `Replicas`, because it is meant to hold a copy. It returns to `Isr` once it has caught up.

### Q33. How do `acks=all` and `min.insync.replicas` work together?
Subtopic: Replicas and ISR

### Q34. What is the high watermark?
Subtopic: Replicas and ISR

One partition with all three replicas in sync:

```text
Leader      0 1 2 3 4 5 6 7 8 9 10
Follower A  0 1 2 3 4 5 6 7 8 9
Follower B  0 1 2 3 4 5 6 7 8
                              ^ high watermark = 9
```

Consumers can read offsets 0 to 8. Records 9 and 10 are on the leader but hidden. If the leader died now and B took over, a consumer that had already read record 10 would have seen something that no longer exists.

### Q35. What is unclean leader election?
Subtopic: Failure Scenarios

The leader has offsets 0 to 1000. A replica that fell behind, and is out of the ISR, has only 0 to 900. All in-sync replicas then fail:

```text
unclean.leader.election.enable=false  partition offline until an in-sync replica returns
unclean.leader.election.enable=true   back online quickly, offsets 901 to 1000 are lost
```

Payments should wait, because losing 100 records is worse than an outage. For website click tracking, a team may accept the loss and enable it on that topic only.

### Q36. How do you protect against a zone failure?
Subtopic: Failure Scenarios

Settings for brokers and consumers in three zones:

```text
# broker in zone a
broker.rack=ap-south-1a
replica.selector.class=org.apache.kafka.common.replica.RackAwareReplicaSelector

# consumer in zone a
client.rack=ap-south-1a
```

With a replication factor of 3, each zone holds one replica. If zone a goes down, two replicas remain, and writes continue with `min.insync.replicas=2`. With only two zones, one would hold two of the three replicas, and losing it would stop those writes.

### Q37. At-most-once vs at-least-once vs exactly-once?
Subtopic: Delivery Semantics

A consumer reads "charge 500 to card" and crashes at the worst moment:

```text
At most once:   commit offset -> CRASH -> charge         customer is never charged
At least once:  charge -> CRASH -> commit offset         charged again after restart
At least once + unique payment ID:  the second charge is recognized and skipped
```

The third line is what most systems use in practice. The message arrives twice, but its effect happens once.

### Q38. How does exactly-once work in Kafka?
Subtopic: Delivery Semantics

Reading from `orders` and writing to `invoices` as one unit, with a `transactional.id` set on the producer:

```java
producer.initTransactions();   // once, at startup

// for each polled batch
producer.beginTransaction();
for (var record : records) {
    producer.send(new ProducerRecord<>("invoices", record.key(), toInvoice(record.value())));
}
producer.sendOffsetsToTransaction(nextOffsets, consumer.groupMetadata());
producer.commitTransaction();
```

If the program crashes before `commitTransaction`, the invoices are aborted and the offsets are not moved. A `read_committed` consumer never sees those invoices, and the batch is processed again.

### Q39. How do you make a consumer idempotent?
Subtopic: Duplicates and Loss

### Q40. When can messages be lost?
Subtopic: Duplicates and Loss

A topic keeps data for 24 hours, and its consumer is down from Friday 18:00 until Sunday 00:00, which is 30 hours. The events from the first 6 hours have expired. The saved offset no longer exists, so `auto.offset.reset` applies: `earliest` continues with the remaining 24 hours, while `latest` skips those too. Retention should cover the longest outage you expect, for example a long weekend.

### Q41. How do you handle a message that fails?
Subtopic: Retry Strategies

Two failures in a payment consumer:

```text
HTTP 503 from the bank   temporary: retry after 1 s, 2 s, 4 s (7 s in total), then park it
amount = "abc"           permanent: dead letter topic at once, retries cannot help
```

Suppose the invalid message is at offset 500 and the consumer retries forever. Offsets 501 and later in that partition are never read, while other partitions continue. On a dashboard this looks like lag growing on a single partition.

### Q42. What is a dead letter topic?
Subtopic: Bad Messages

A record sent to the dead letter topic by Spring Kafka keeps its original key and value and gains headers like these:

```text
kafka_dlt-original-topic:      orders
kafka_dlt-original-partition:  2
kafka_dlt-original-offset:     500
kafka_dlt-exception-message:   amount must be a number
```

With these you can find the source record, fix the consumer, and send the record back to `orders`. Alert on the first message in the topic. If nobody looks at it, it is only a slower way of losing data.

### Q43. How do you retry without blocking the partition?
Subtopic: Retry Strategies

The email service fails while order 7 is being processed:

```text
10:00:00  orders            ord-7 fails, copied to orders-retry-1m, offset committed
10:00:01  orders            ord-8 succeeds, not blocked
10:01:00  orders-retry-1m   ord-7 fails again, copied to orders-retry-10m
10:11:00  orders-retry-10m  ord-7 succeeds
```

Order 8 overtook order 7, which is fine for emails. It would not be for `BalanceChanged` events of one account, where a later value could be overwritten by an earlier one.

### Q44. What if the message cannot be deserialized?
Subtopic: Bad Messages

Spring Boot settings that wrap the real deserializer, here for Avro:

```yaml
spring:
  kafka:
    consumer:
      value-deserializer: org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
      properties:
        spring.deserializer.value.delegate.class: io.confluent.kafka.serializers.KafkaAvroDeserializer
        schema.registry.url: http://schema-registry.example.com:8081
```

If someone sends plain text `hello` to the topic, the wrapper catches the failure and passes it to the listener container's error handler. Without it, `poll()` fails at the same offset again and again.

### Q45. Why use a schema registry?
Subtopic: Schemas

With Confluent's serializers, each Avro message begins with 5 extra bytes:

```text
byte 0      magic byte, value 0
bytes 1-4   schema ID, for example 17
bytes 5+    the Avro data, without field names
```

The consumer fetches schema 17 once and caches it. If a team tries to register a version of `orders-value` in which `amount` changes from a number to text, the registry refuses it, and the mistake shows up in the build rather than in every consumer.

### Q46. Backward vs forward vs full compatibility?
Subtopic: Schemas

Version 2 of an Avro schema adds `currency` with a default:

```json
{
  "type": "record",
  "name": "OrderCreated",
  "fields": [
    { "name": "orderId", "type": "string" },
    { "name": "amount", "type": "long" },
    { "name": "currency", "type": "string", "default": "INR" }
  ]
}
```

A new consumer reading an old event fills in `INR`. An old consumer reading a new event ignores `currency`. Without the default, the new consumer could not read old events, so the change would no longer be backward compatible.

### Q47. What is Kafka Connect?
Subtopic: Kafka Connect and CDC

A sink that writes `orders` to S3 needs configuration, not code. This one uses Confluent's S3 connector:

```json
{
  "name": "orders-to-s3",
  "config": {
    "connector.class": "io.confluent.connect.s3.S3SinkConnector",
    "topics": "orders",
    "tasks.max": "2",
    "s3.bucket.name": "orders-archive-example",
    "s3.region": "ap-south-1",
    "storage.class": "io.confluent.connect.s3.storage.S3Storage",
    "format.class": "io.confluent.connect.s3.format.json.JsonFormat",
    "flush.size": "1000"
  }
}
```

Send it with `POST /connectors` to the Connect REST API (port 8083 by default). Connect then tracks offsets and moves tasks if a worker fails.

### Q48. What is change data capture (CDC)?
Subtopic: Kafka Connect and CDC

A support engineer runs `UPDATE orders SET status = 'PAID' WHERE id = 7` directly in MySQL. Debezium publishes an event like this one (shortened):

```json
{
  "op": "u",
  "before": { "id": 7, "status": "PENDING" },
  "after": { "id": 7, "status": "PAID" },
  "source": { "connector": "mysql", "db": "shop", "table": "orders" }
}
```

Application code that publishes events itself would have missed this manual change. The `op` values are `c` for create, `u` for update, `d` for delete and `r` for a snapshot read.

### Q49. What is Kafka Streams?
Subtopic: Stream Processing

Counting failed logins per user in 5-minute windows:

```java
KStream<String, String> logins = builder.stream("login-events");   // key = user ID

logins.filter((userId, result) -> result.equals("FAILED"))
      .groupByKey()
      .windowedBy(TimeWindows.ofSizeWithNoGrace(Duration.ofMinutes(5)))
      .count()
      .toStream()
      .filter((window, count) -> count >= 5)
      .foreach((window, count) -> log.warn("{} failed {} times", window.key(), count));
```

This runs as an ordinary Java application with no separate cluster. If you start a second instance, the partitions and their counts are shared between the two.

### Q50. KStream vs KTable?
Subtopic: Stream Processing

The same three records for account `A`, read in both ways:

```text
Record        KStream sees       KTable holds
A = 100       event 100          A = 100
A = 50        event 50           A = 50
A = 30        event 30           A = 30
```

If the values are deposits, use a stream and sum them: 180. If they are balances, use a table: the balance is 30. Reading deposits as a KTable would keep only the last one and lose 150.

### Q51. What do you monitor?
Subtopic: Monitoring and Testing

Two commands for a quick health check, both of which should print nothing:

```bash
# No leader available: reads and writes fail now
kafka-topics.sh --bootstrap-server localhost:9092 --describe --unavailable-partitions

# Fewer in-sync replicas than min.insync.replicas: acks=all writes fail now
kafka-topics.sh --bootstrap-server localhost:9092 --describe --under-min-isr-partitions
```

For lag, alert on time rather than count, for example "billing is more than 5 minutes behind for 10 minutes". A fixed limit of 1,000 records is trivial for a busy topic and serious for a quiet one.

### Q52. Consumer lag keeps growing. What do you do?
Subtopic: Monitoring and Testing

Messages arrive at 1,000 per second and 2 consumers together handle 800:

```text
Lag grows by 200 per second = 720,000 after one hour
Scale to handle 1,400 per second: 1,400 - 1,000 = 400 per second spare
720,000 / 400 = 1,800 s = 30 minutes to catch up
```

Matching the incoming rate would only stop the lag from growing. You need spare capacity to clear it, and the topic needs enough partitions for the added consumers.

### Q53. What is a hot partition?
Subtopic: Capacity and Hot Spots

One large customer, `shop-1`, sends 60% of all events. A suffix spreads only that key over 4 values:

```js
const HOT_KEYS = new Set(['shop-1'])

function partitionKey(shopId, orderId) {
  if (!HOT_KEYS.has(shopId)) return shopId
  return `${shopId}#${Number(orderId) % 4}` // shop-1#0 to shop-1#3
}
```

Events of one order still share a key, so they stay in order, but the shop's orders are no longer ordered relative to each other. Two of the four keys may still hash to the same partition.

### Q54. Why could Kafka's disk fill up?
Subtopic: Capacity and Hot Spots

Disk needed for a topic that receives 50 MB per second:

```text
50 MB/s x 86,400 s = 4.32 TB per day
x 7 days retention = 30.24 TB
x 3 replicas       = 90.72 TB in the cluster
```

Reducing retention to 3 days brings it down to 38.88 TB. People often forget the replication factor, or that the brokers also need free space for traffic peaks and for moving partitions.

### Q55. How do you secure Kafka?
Subtopic: Security and Networking

Allowing the billing service only to read `orders` as group `billing`:

```bash
kafka-acls.sh --bootstrap-server kafka.example.com:9093 \
  --command-config admin.properties \
  --add --allow-principal User:billing \
  --consumer --topic orders --group billing
```

If billing's password leaks, the attacker can read `orders` but cannot write to it or read `payments`. Remember the group permission: with access to the topic only, the consumer fails with a `GroupAuthorizationException`.

### Q56. What are advertised listeners?
Subtopic: Security and Networking

Listener settings for a broker in Docker Compose that is used from other containers and from your laptop:

```yaml
environment:
  KAFKA_LISTENERS: INTERNAL://:29092,EXTERNAL://:9092,CONTROLLER://:9093
  KAFKA_ADVERTISED_LISTENERS: INTERNAL://kafka:29092,EXTERNAL://localhost:9092
  KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: INTERNAL:PLAINTEXT,EXTERNAL:PLAINTEXT,CONTROLLER:PLAINTEXT
  KAFKA_INTER_BROKER_LISTENER_NAME: INTERNAL
  KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
```

Containers connect to `kafka:29092`, your laptop to `localhost:9092`. If a container used port 9092, the broker would tell it to continue at `localhost:9092`, which inside that container is the container itself.

### Q57. How do you test Kafka code?
Subtopic: Monitoring and Testing

Testing with a real broker through Testcontainers and JUnit 5:

```java
@Testcontainers
class OrderFlowTest {
    @Container
    static KafkaContainer kafka = new KafkaContainer("apache/kafka:3.8.0");

    @Test
    void sameEventTwiceIsProcessedOnce() {
        publish(kafka.getBootstrapServers(), "orders", "ord-7", "evt-42");
        publish(kafka.getBootstrapServers(), "orders", "ord-7", "evt-42");

        await().atMost(Duration.ofSeconds(20))
               .untilAsserted(() -> assertEquals(2, handler.receivedCount()));
        assertEquals(1, invoiceRepository.count());
    }
}
```

`publish`, `handler` and `invoiceRepository` stand for your own code, and `await` comes from Awaitility. Waiting for both deliveries first matters, or the test could pass before the duplicate arrives.

### Q58. How do you send and receive messages?
Subtopic: Messaging and Acknowledgment

Matching Spring Boot settings, with JSON values (Spring Kafka 3):

```yaml
spring:
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
    consumer:
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      auto-offset-reset: earliest
      properties:
        spring.json.trusted.packages: com.example.orders
```

If the package of `OrderCreated` is not trusted, the consumer refuses to deserialize the event. With `concurrency = "3"` and 2 application instances, the group has 6 consumers, so `orders` needs at least 6 partitions to keep them all busy.

### Q59. How do you configure retries and a dead letter topic in Spring?
Subtopic: Error Recovery

The non-blocking version with annotations (Spring Kafka 3):

```java
@RetryableTopic(attempts = "4", backoff = @Backoff(delay = 1000, multiplier = 2.0))
@KafkaListener(topics = "orders", groupId = "billing")
void handle(OrderCreated event) {
    billing.charge(event);
}

@DltHandler
void giveUp(OrderCreated event) {
    log.error("Order {} failed all attempts", event.orderId());
}
```

`attempts` counts the first try, so there are 3 retries, after about 1, 2 and 4 seconds. Failed records move through retry topics, and other orders continue meanwhile. The blocking `DefaultErrorHandler` holds up its partition during each wait.

### Q60. What acknowledgment modes does Spring offer?
Subtopic: Messaging and Acknowledgment

With `spring.kafka.listener.ack-mode: manual`, the listener receives an `Acknowledgment`:

```java
@KafkaListener(topics = "orders", groupId = "billing")
void handle(OrderCreated event, Acknowledgment ack) {
    invoices.save(event);
    ack.acknowledge();   // not reached if save() throws
}
```

To compare the modes, suppose 500 records are polled and the process dies during record 300. With `BATCH`, all 299 finished records are repeated. With `RECORD`, only the unfinished one is, but there are up to 500 commits instead of 1.

### Q61. How do you save to a database and publish an event reliably?
Subtopic: System Design

A simple poller for PostgreSQL, which several instances can run at once:

```sql
BEGIN;
SELECT id, topic, msg_key, payload
FROM outbox
WHERE sent_at IS NULL
ORDER BY id
LIMIT 100
FOR UPDATE SKIP LOCKED;

-- send the rows to Kafka and wait for the acknowledgments, then
UPDATE outbox SET sent_at = now() WHERE id IN (1, 2, 3);
COMMIT;
```

If the poller crashes after sending but before `COMMIT`, the rows are sent again. With several pollers, events for the same key can also go out of order, so use one poller or Debezium when order matters.

### Q62. Design an order processing system with Kafka.
Subtopic: System Design

A payment that fails, step by step:

```text
order-service      ord-7 saved as PENDING     -> OrderCreated
inventory-service  reserves 2 items           -> StockReserved
payment-service    card declined              -> PaymentFailed
inventory-service  releases the 2 items       -> StockReleased
order-service      ord-7 becomes CANCELLED    -> OrderCancelled
notification       emails the customer
```

Every event uses the key `ord-7`. If `PaymentFailed` is delivered twice, the inventory service must not release 4 items, so it first checks whether the reservation is still active.

### Q63. A user was notified twice. Why, and how do you fix it?
Subtopic: Troubleshooting

What probably happened, and the check that prevents most cases (PostgreSQL):

```text
10:00:00  email for evt-42 sent
10:00:01  pod killed during a deployment, offset not committed
10:00:20  another pod reads evt-42 and sends the email again
```

```sql
INSERT INTO sent_notifications (event_id, channel) VALUES ('evt-42', 'email')
ON CONFLICT (event_id, channel) DO NOTHING;
-- INSERT 0 0 means it was already claimed: skip sending
```

If the process dies after the insert but before the email leaves, the email is never sent. A status column with `SENDING` and `SENT` lets a job find these rows and decide.

### Q64. How do you replay events after fixing a bug?
Subtopic: Replay and Migration

A bug was deployed on 1 June 2024 at 10:00 UTC. After stopping the consumers, preview the change first:

```bash
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group billing --topic orders \
  --reset-offsets --to-datetime 2024-06-01T10:00:00.000Z --dry-run
```

Run it again with `--execute` instead of `--dry-run` to apply it. The command is refused while the group still has active members. Without stable IDs in your invoice table, this replay would create a second invoice for every order since 10:00.

### Q65. Events arrive out of order. What could be wrong?
Subtopic: Troubleshooting

`OrderShipped` (version 3) arrives before `OrderPaid` (version 2). A version check ignores the late one:

```sql
UPDATE orders SET status = 'SHIPPED', version = 3 WHERE id = 7 AND version < 3;   -- 1 row
UPDATE orders SET status = 'PAID',    version = 2 WHERE id = 7 AND version < 2;   -- 0 rows
```

The order stays `SHIPPED`. This works when each event carries the full state. If events are changes, such as "add 50", skipping one gives a wrong total, so they must be processed in order.

### Q66. How do you handle a consumer calling a slow external API?
Subtopic: Troubleshooting

The API takes 2 seconds per call. With `max.poll.records=100`, a single thread needs 200 seconds per batch, while 10 workers need about 20. When the workers' queue is full, pause fetching but keep polling:

```java
if (queue.remainingCapacity() == 0) {
    consumer.pause(consumer.assignment());
} else {
    consumer.resume(consumer.paused());
}
var records = consumer.poll(Duration.ofMillis(200));   // empty for paused partitions
```

The calls to `poll()` keep the consumer in its group, even if the API is down for an hour. Meanwhile the messages wait safely in Kafka.

### Q67. When would you not use Kafka?
Subtopic: System Design

An internal tool sends 200 emails a day from one application. A `jobs` table with a `status` column, checked every few seconds, does this with no new infrastructure, and failed jobs are easy to find with a query. If the same company later has 8 services that all react to customer changes, and a new one wants the history, Kafka starts to be worth its cost.

### Q68. How do you migrate consumers to a new event format?
Subtopic: Replay and Migration

Changing `amount` from a decimal number to paise cannot be compatible, because old consumers would read 49999 as 49,999 rupees:

```text
Week 1  Producer writes to orders and orders.v2
Week 2  billing moves to orders.v2, then analytics, then search
Week 3  No group reads orders any more: stop writing to it
Week 4  Retention of 7 days has passed: delete orders
```

A consumer that switches must not process the same order from both topics. Keep the same event ID in both, so that duplicates are recognized. Check for remaining readers with `kafka-consumer-groups.sh` before week 3.
