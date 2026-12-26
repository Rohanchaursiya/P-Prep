### Q1. What is Google Cloud, and what is it known for?
Subtopic: Platform Basics

An online shop could run its API containers on Cloud Run, store orders in Cloud SQL and product images in Cloud Storage, and analyze years of sales in BigQuery. The team installs no database servers and manages no cluster; it deploys containers and writes SQL.

### Q2. What is the resource hierarchy?
Subtopic: Resource Hierarchy

```text
example.com (organization)
├── Production (folder)
│   ├── shop-api-prod (project)
│   └── shop-data-prod (project)
└── Development (folder)
    └── shop-api-dev (project)
```

Grant the `developers` group Editor on the `Development` folder, and they can work in `shop-api-dev` and any project added there later, but get no access to `shop-api-prod`.

### Q3. What is a project?
Subtopic: Resource Hierarchy

```text
$ gcloud projects describe shop-api-prod
createTime: '2026-03-02T09:15:00.000Z'
lifecycleState: ACTIVE
name: Shop API (production)
projectId: shop-api-prod
projectNumber: '123456789012'
```

You use the ID in commands such as `--project=shop-api-prod`. The number appears in Google-created names, for example `123456789012-compute@developer.gserviceaccount.com`.

### Q4. Region vs zone vs multi-region?
Subtopic: Locations and Scope

```text
$ gcloud compute zones list --filter="region:asia-south1" --format="value(name)"
asia-south1-a
asia-south1-b
asia-south1-c
```

(The order may differ.) Two VMs in `asia-south1-a` and `asia-south1-b` survive the loss of one zone. To survive the loss of the whole Mumbai region, you also need a copy in another region, such as `asia-south2` (Delhi).

### Q5. Zonal, regional and global resources?
Subtopic: Locations and Scope

Zone `asia-south1-a` goes down:

- A single VM in that zone is unavailable, and so is its zonal disk.
- A Cloud Run service in `asia-south1` keeps serving from other zones.
- The subnet still works for VMs in `asia-south1-b`.
- The global load balancer stays up and sends traffic to the healthy backends.

### Q6. How does Google Cloud differ from AWS?
Subtopic: Platform Basics

A VM in Mumbai must call a VM in Frankfurt privately. In Google Cloud, both can be in one VPC with a subnet in each region, and a firewall rule is enough. In AWS, a VPC belongs to one region, so you create two VPCs and connect them, for example with VPC peering, and add routes on both sides.

### Q7. How do you interact with Google Cloud?
Subtopic: Platform Basics

A first deployment in a new project often fails with a message that an API "has not been used in project ... before or it is disabled". Enable what you need once per project:

```bash
gcloud config set project shop-api-dev
gcloud services enable run.googleapis.com artifactregistry.googleapis.com
gcloud services list --enabled
```

### Q8. What is the shared responsibility model?
Subtopic: Platform Basics

A serious vulnerability is found in OpenSSL. On Compute Engine, you must update the package on your VMs. On Cloud Run, Google patches the hosts, but if your container image includes the vulnerable library, you still have to rebuild and deploy it. In both cases, a storage bucket that you made public is your mistake to fix.

### Q9. How does IAM work?
Subtopic: Policies and Roles

### Q10. What types of role exist?
Subtopic: Policies and Roles

A monitoring tool only needs to list buckets, and no predefined role is that small. A custom role contains exactly two permissions:

```bash
gcloud iam roles create bucketLister --project=my-project \
  --title="Bucket Lister" \
  --permissions=storage.buckets.list,storage.buckets.get
```

You grant it as `projects/my-project/roles/bucketLister`. The cost is maintenance: Google updates predefined roles when a service changes, but not yours.

### Q11. How are permissions inherited?
Subtopic: Policies and Roles

Ravi has Editor on the `Production` folder. Giving him Viewer on one project inside it changes nothing: he still has Editor there. A deny policy can block one action for everyone except a chosen group:

```json
{
  "displayName": "Only platform team deletes projects",
  "rules": [{
    "denyRule": {
      "deniedPrincipals": ["principalSet://goog/public:all"],
      "exceptionPrincipals": ["principalSet://goog/group/platform@example.com"],
      "deniedPermissions": ["cloudresourcemanager.googleapis.com/projects.delete"]
    }
  }]
}
```

### Q12. What is a service account?
Subtopic: Service Accounts

The same account in both roles:

```bash
# principal: the workload may read a bucket
gcloud storage buckets add-iam-policy-binding gs://shop-invoices-example \
  --member="serviceAccount:invoice-api@my-project.iam.gserviceaccount.com" \
  --role="roles/storage.objectViewer"

# resource: the CI account may deploy services that run as it
gcloud iam service-accounts add-iam-policy-binding \
  invoice-api@my-project.iam.gserviceaccount.com \
  --member="serviceAccount:ci@my-project.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"
```

### Q13. Why avoid service account keys?
Subtopic: Keys and Credentials

A developer wants to test with the permissions of `invoice-api`. Instead of downloading its key, they impersonate it:

```bash
gcloud storage ls gs://shop-invoices-example \
  --impersonate-service-account=invoice-api@my-project.iam.gserviceaccount.com
```

They need `roles/iam.serviceAccountTokenCreator` on that account. The token lasts one hour by default, and removing the role is enough to end access. A copied key file would work until someone deleted the key.

### Q14. What are Application Default Credentials?
Subtopic: Keys and Credentials

This code has no credentials in it, and needs no change between environments:

```js
import { Storage } from '@google-cloud/storage'

const storage = new Storage()
const [files] = await storage.bucket('shop-invoices-example').getFiles()
console.log(files.length)
```

On a laptop it uses your login after `gcloud auth application-default login`. On Cloud Run it uses the service's own account. If it reports "Could not load the default credentials" locally, you probably ran only `gcloud auth login`.

### Q15. What does "Service Account User" allow?
Subtopic: Service Accounts

Ravi may create VMs but cannot read the `payroll` bucket. The service account `payroll-job` can. If Ravi has Service Account User on the whole project, he creates a VM with `payroll-job` attached, logs in and reads the bucket through it. Granting him the role only on `web-frontend` closes that path.

### Q16. Why should you replace default service accounts?
Subtopic: Service Accounts

An image-resizing service has a bug that lets an attacker run code. With a default account that holds Editor, the attacker can change almost everything in the project. With its own account, they reach one bucket:

```bash
gcloud iam service-accounts create image-resizer
gcloud run deploy image-resizer --image=IMAGE --region=asia-south1 \
  --service-account=image-resizer@my-project.iam.gserviceaccount.com
```

### Q17. What are organization policies?
Subtopic: Guardrails and Conditions

```bash
gcloud resource-manager org-policies enable-enforce \
  iam.disableServiceAccountKeyCreation --project=shop-api-prod
```

Asha is an Owner of the project, so IAM allows her to create a key. The attempt still fails, because the policy applies to everyone:

```text
FAILED_PRECONDITION: Key creation is not allowed on this service account.
```

### Q18. What are IAM conditions?
Subtopic: Guardrails and Conditions

A contractor needs to read logs until the end of January:

```bash
gcloud projects add-iam-policy-binding my-project \
  --member="user:contractor@example.com" \
  --role="roles/logging.viewer" \
  --condition='expression=request.time < timestamp("2027-02-01T00:00:00Z"),title=until-end-of-january'
```

From 1 February (UTC) the binding no longer grants access, even if nobody remembers to delete it.

### Q19. What is special about a VPC in Google Cloud?
Subtopic: VPC Design

One VPC named `prod` has two subnets:

```text
prod (global)
├── asia-south1    10.10.0.0/20   vm-a  10.10.0.5
└── europe-west3   10.20.0.0/20   vm-b  10.20.0.7
```

`vm-a` can connect to `10.20.0.7` directly over Google's network once a firewall rule allows it. No VPN or peering is involved, although traffic between regions is charged.

### Q20. Auto mode vs custom mode VPC?
Subtopic: VPC Design

All auto mode networks take their ranges from `10.128.0.0/9`, so two of them can never be peered with each other. With custom mode you plan the ranges:

```bash
gcloud compute networks create prod --subnet-mode=custom
gcloud compute networks subnets create prod-mumbai \
  --network=prod --region=asia-south1 --range=10.10.0.0/20
```

### Q21. How do firewall rules work?
Subtopic: Firewalls and Egress

Only the API may reach the database VMs:

```bash
gcloud compute firewall-rules create allow-api-to-db \
  --network=prod --direction=INGRESS --priority=1000 --allow=tcp:5432 \
  --source-service-accounts=api@my-project.iam.gserviceaccount.com \
  --target-service-accounts=db@my-project.iam.gserviceaccount.com
```

Because rules are stateful, replies need no second rule. If someone adds a matching deny rule with priority 900, it wins over this one, since 900 is lower than 1000.

### Q22. How do private VMs reach the internet and Google APIs?
Subtopic: Firewalls and Egress

For VMs without an external IP, the first command opens access to Google APIs such as Cloud Storage. The other two let them reach public servers, for example to install packages:

```bash
gcloud compute networks subnets update prod-mumbai \
  --region=asia-south1 --enable-private-ip-google-access

gcloud compute routers create nat-router --network=prod --region=asia-south1
gcloud compute routers nats create prod-nat \
  --router=nat-router --region=asia-south1 \
  --auto-allocate-nat-external-ips --nat-all-subnet-ip-ranges
```

### Q23. Shared VPC vs VPC peering?
Subtopic: VPC Design

Network A is peered with B, and B with C. A VM in A can reach B but **not** C; that needs a direct A–C peering. With ten networks, a full mesh would take 10 × 9 / 2 = 45 peerings. If all ten belong to teams in one company, a Shared VPC with one network and a subnet per team is simpler.

### Q24. What load balancers exist?
Subtopic: Load Balancing and Edge

- Public website with users in India and Europe: **global external Application Load Balancer**. One IP, and each user goes to the nearest healthy region.
- An internal orders API called only by other services in the VPC: **internal Application Load Balancer**.
- A game server using UDP that must see the player's real IP: **external passthrough Network Load Balancer**.

### Q25. What is Private Service Connect?
Subtopic: Private Connectivity

The payments team publishes its service through Private Service Connect. The shop team creates an endpoint in its own VPC with the address `10.10.0.50` and calls that. Both networks may use `10.10.0.0/20`, because they are never joined, and the shop team can reach only that one service, not the other VMs in the payments network.

### Q26. How do you connect an on-premises network?
Subtopic: Private Connectivity

Copying 50 TB from a data center, at full line speed:

```text
50 TB = 400,000 gigabits
 1 Gbps:  400,000 s  = about 4.6 days
10 Gbps:   40,000 s  = about 11 hours
```

For occasional small transfers, Cloud VPN is quick to set up and cheap. For a copy like this every week, the bandwidth of Cloud Interconnect is worth its cost and longer setup.

### Q27. Cloud CDN and Cloud Armor?
Subtopic: Load Balancing and Edge

Limiting login attempts to 20 per minute for each IP address:

```bash
gcloud compute security-policies rules create 1000 \
  --security-policy=shop-policy \
  --expression="request.path.startsWith('/login')" \
  --action=throttle \
  --rate-limit-threshold-count=20 --rate-limit-threshold-interval-sec=60 \
  --conform-action=allow --exceed-action=deny-429 --enforce-on-key=IP
```

Cloud CDN handles a different path: `/images/logo.png` is served from a location near the user without reaching your backend.

### Q28. How many addresses can you use in a subnet?
Subtopic: VPC Design

In `10.0.1.0/24` the reserved addresses are:

```text
10.0.1.0     network address
10.0.1.1     default gateway
10.0.1.254   reserved for future use
10.0.1.255   broadcast address
```

That leaves 256 − 4 = 252. A `/29`, the smallest subnet allowed, has 8 − 4 = 4 usable addresses. AWS reserves 5 in every subnet, so a `/24` there gives 251.

### Q29. What is Compute Engine?
Subtopic: VM Types and Pricing

A report generator needs 4 vCPUs but only 10 GB of memory. The standard N2 size with 4 vCPUs has 16 GB, so a custom type avoids paying for the other 6:

```bash
gcloud compute instances create report-vm \
  --zone=asia-south1-a \
  --custom-vm-type=n2 --custom-cpu=4 --custom-memory=10GB
```

### Q30. What machine families exist?
Subtopic: VM Types and Pricing

The name tells you the size: series, type, number of vCPUs.

```text
n2-highcpu-8     8 vCPU    8 GB   video encoding
n2-standard-8    8 vCPU   32 GB   web and application servers
n2-highmem-8     8 vCPU   64 GB   caches, databases
```

A small internal tool would start on something like `e2-small`, while an in-memory database needing terabytes of RAM belongs on the M series.

### Q31. What is a managed instance group (MIG)?
Subtopic: Instance Groups

Rolling out a new version across a regional group without losing capacity:

```bash
gcloud compute instance-groups managed rolling-action start-update web-mig \
  --region=asia-south1 --version=template=web-v2 \
  --max-surge=3 --max-unavailable=0
```

Up to three new VMs are added, one in each of three zones, before old ones are removed. If `web-v2` is faulty, run the same command with `web-v1` to go back.

### Q32. Autohealing vs load balancer health check?
Subtopic: Instance Groups

| Setting | Load balancer check | Autohealing check |
|---|---|---|
| Interval | 5 s | 30 s |
| Failures needed | 2 | 5 |
| Reacts after about | 10 s | 150 s |

A VM is overloaded for 40 seconds. The load balancer stops sending it traffic after about 10 seconds, it recovers and gets traffic again. With the same fast settings for autohealing, it would have been deleted and recreated while the others were already busy.

### Q33. What are Spot VMs?
Subtopic: VM Lifecycle

```bash
gcloud compute instances create batch-1 --zone=asia-south1-a \
  --provisioning-model=SPOT --instance-termination-action=DELETE \
  --metadata-from-file=shutdown-script=save-progress.sh
```

A video job processes 1,000 clips and records each finished clip in Cloud Storage. If the VM is reclaimed at clip 640, the shutdown script has up to about 30 seconds to save its state, and a new VM continues from there. Do not run your only database this way.

### Q34. What is live migration?
Subtopic: VM Lifecycle

A web server VM on `n2-standard-4` keeps its IP addresses, memory and open connections during host maintenance; users may notice a very short slowdown. A training VM with a GPU is stopped instead, so it must use the terminate policy, and the training code should save checkpoints:

```bash
gcloud compute instances set-scheduling train-1 --zone=us-central1-a \
  --maintenance-policy=TERMINATE --restart-on-failure
```

### Q35. Persistent Disk vs Local SSD?
Subtopic: VM Storage and Access

A PostgreSQL VM keeps its data files on a Persistent Disk. If the VM is broken, you attach the disk to a new one and continue. The same VM can use Local SSD for temporary sort files: they are read and written very fast, and losing them costs nothing but a repeated query.

### Q36. How do you connect to a VM safely?
Subtopic: VM Storage and Access

IAP can tunnel other ports as well. To reach PostgreSQL on a private VM from your laptop:

```bash
gcloud compute start-iap-tunnel db-vm 5432 \
  --local-host-port=localhost:5432 --zone=asia-south1-a
```

Then connect with `psql -h localhost`. You need the IAP-secured Tunnel User role and a firewall rule that allows IAP's address range to port 5432. If the command hangs or fails to connect, check the firewall rule first.

### Q37. What is Cloud Run?
Subtopic: Choosing Compute

The smallest useful service reads the port from the environment:

```js
import { createServer } from 'node:http'

const port = Number(process.env.PORT) || 8080
createServer((req, res) => {
  res.end('Hello\n')
}).listen(port, '0.0.0.0', () => console.log(`Listening on ${port}`))
```

If nobody calls it overnight, it scales to zero instances. The first request in the morning starts one and is slightly slower.

### Q38. Which compute option would you choose?
Subtopic: Choosing Compute

- A REST API in a container, busy by day and idle at night: **Cloud Run**.
- Create a thumbnail whenever an image is uploaded: **Cloud Run functions**.
- 40 services that rely on Kubernetes operators and a service mesh: **GKE**.
- A licensed product that needs its own kernel module: **Compute Engine**.

### Q39. Cloud Run service vs job?
Subtopic: Choosing Compute

A nightly job processes 10,000 invoices with 10 parallel tasks, so each handles 1,000. Cloud Run tells each task its number:

```js
const index = Number(process.env.CLOUD_RUN_TASK_INDEX ?? 0)
const count = Number(process.env.CLOUD_RUN_TASK_COUNT ?? 1)

const ids = Array.from({ length: 10000 }, (_, i) => i + 1)
const mine = ids.filter((id) => id % count === index)
console.log(`Task ${index} handles ${mine.length} invoices`)
```

Create it with `gcloud run jobs create invoices --image=IMAGE --tasks=10`. It opens no port and exits when finished.

### Q40. What is concurrency in Cloud Run?
Subtopic: Scaling and Performance

400 requests per second at 200 ms each means about 400 × 0.2 = 80 requests in progress at any moment.

```text
concurrency 80  ->   1 instance  (in practice 2 or more, for headroom)
concurrency 10  ->   8 instances
concurrency  1  ->  80 instances
```

A service that mostly waits for a database handles 80 well. One that resizes images uses a full CPU per request, so a low value is better.

### Q41. How do you reduce cold starts?
Subtopic: Scaling and Performance

```bash
gcloud run services update checkout --region=asia-south1 \
  --min-instances=1 --cpu-boost
```

One warm instance is ready for the first customer, and you pay for it while it is idle. It does not remove every cold start: if a spike needs five instances, four still start cold. That is why a small image and fast startup code matter as well.

### Q42. Why might background work stop after a response in Cloud Run?
Subtopic: Scaling and Performance

An endpoint answers first and sends the email afterwards:

```js
app.post('/orders', async (req, res) => {
  const order = await saveOrder(req.body)
  res.status(201).json(order)
  sendEmail(order) // may freeze here: the request is already over
})
```

Some emails arrive minutes late or never. The fix is to create a Cloud Tasks task **before** responding. Cloud Tasks then calls `/send-email` as a request of its own, with CPU and retries.

### Q43. How do you deploy safely with Cloud Run?
Subtopic: Rollout and Access

### Q44. How does Cloud Run reach a private database?
Subtopic: Rollout and Access

PostgreSQL allows 100 connections and each instance has a pool of 10. At 20 instances, the service may open 20 × 10 = 200, and requests start to fail. With `--max-instances=15` and a pool of 5, the limit is 75, leaving room for migrations and administrators.

```bash
gcloud run deploy api --image=IMAGE --region=asia-south1 \
  --network=prod --subnet=prod-mumbai --vpc-egress=private-ranges-only \
  --max-instances=15
```

### Q45. How do you protect a Cloud Run service?
Subtopic: Rollout and Access

The `orders` service calls the private `payments` service. The library fetches an ID token for the given audience and adds it to the request:

```js
import { GoogleAuth } from 'google-auth-library'

const url = 'https://payments.example.com'
const auth = new GoogleAuth()
const client = await auth.getIdTokenClient(url)
const response = await client.request({ url: `${url}/charge`, method: 'POST' })
```

In practice, `url` is the `run.app` address of `payments`. The service account of `orders` needs `roles/run.invoker` on `payments`.

### Q46. What is GKE?
Subtopic: Cluster Setup and Identity

A working cluster needs two commands, with no control plane servers to install:

```bash
gcloud container clusters create-auto shop --region=asia-south1
gcloud container clusters get-credentials shop --region=asia-south1
kubectl create deployment web --image=nginx:1.27 --replicas=3
kubectl get pods
```

From there it is ordinary Kubernetes: the same YAML files work on another provider, apart from cloud-specific parts such as load balancer settings.

### Q47. Autopilot vs Standard?
Subtopic: Cluster Setup and Identity

Three pods each request 0.5 vCPU and 1 GiB. On Autopilot you pay for about 1.5 vCPU and 3 GiB while they run. On Standard with three `e2-standard-4` nodes, you pay for 12 vCPUs whether the pods use them or not. Standard is the better fit if you need to run something Autopilot restricts, such as a privileged container that changes the node.

### Q48. Explain the main Kubernetes objects.
Subtopic: Workloads and Scaling

An online shop on GKE:

```text
Browser -> Gateway (shop.example.com) -> Service "web" -> 3 web Pods
                                                          (one Deployment)
Settings and passwords     ConfigMap + Secret
Kafka with its own disks   StatefulSet: kafka-0, kafka-1, kafka-2
Log collector              DaemonSet: one on every node
Nightly sales report       CronJob: 0 2 * * *
```

If a web Pod dies, the Deployment creates another with a new IP, and the Service keeps the same address.

### Q49. How does scaling work in GKE?
Subtopic: Workloads and Scaling

Four pods run at 90% CPU and the target is 60%. The Horizontal Pod Autoscaler calculates:

```text
desired = ceil(4 × 90 / 60) = 6 pods
```

If the nodes have room for only one more, the sixth pod stays `Pending` until the cluster autoscaler adds a node. The percentage refers to the CPU **request**: a pod with a request of 100m that uses 90m is at 90%, even on an almost idle node.

### Q50. Liveness vs readiness vs startup probe?
Subtopic: Pod Health and Debugging

```yaml
startupProbe:
  httpGet: { path: /healthz, port: 8080 }
  periodSeconds: 10
  failureThreshold: 30
livenessProbe:
  httpGet: { path: /healthz, port: 8080 }
readinessProbe:
  httpGet: { path: /ready, port: 8080 }
```

The application has up to 30 × 10 = 300 seconds to start. If `/healthz` checked the database, a one-minute database outage would restart every pod and make recovery slower.

### Q51. How do pods access Google Cloud services?
Subtopic: Cluster Setup and Identity

Allow the Kubernetes service account `orders` in namespace `shop` to read objects:

```bash
POOL="projects/123456789012/locations/global/workloadIdentityPools/my-project.svc.id.goog"
gcloud projects add-iam-policy-binding my-project \
  --role=roles/storage.objectViewer --condition=None \
  --member="principal://iam.googleapis.com/$POOL/subject/ns/shop/sa/orders"
```

Pods with `serviceAccountName: orders` can now read the files. Pods in the same cluster that use another service account cannot.

### Q52. A pod is in `CrashLoopBackOff` or `Pending`. What do you check?
Subtopic: Pod Health and Debugging

`kubectl describe pod` usually names the cause. A crashing pod that needs a higher memory limit, or has a memory leak:

```text
Last State:  Terminated
  Reason:    OOMKilled
  Exit Code: 137
```

A pending pod that requests more CPU than any node has free:

```text
Warning  FailedScheduling  0/3 nodes are available: 3 Insufficient cpu.
```

### Q53. What is Cloud Storage?
Subtopic: Buckets and Classes

```bash
gcloud storage buckets create gs://shop-images-example \
  --location=asia-south1 --uniform-bucket-level-access
gcloud storage cp logo.png gs://shop-images-example/2026/logo.png
```

If someone else already uses that bucket name, the first command fails, because names are shared by all customers. After the copy finishes, every reader sees the new `logo.png` at once; there is no delay during which the old version is returned.

### Q54. What are the storage classes?
Subtopic: Buckets and Classes

Invoices are read often for a month, rarely after that, and must be kept for seven years:

```json
{
  "rule": [
    { "action": { "type": "SetStorageClass", "storageClass": "NEARLINE" }, "condition": { "age": 30 } },
    { "action": { "type": "SetStorageClass", "storageClass": "ARCHIVE" }, "condition": { "age": 365 } },
    { "action": { "type": "Delete" }, "condition": { "age": 2555 } }
  ]
}
```

Colder is not always cheaper: a file stored as Coldline and deleted after 10 days is still charged for 90.

### Q55. How do you control access?
Subtopic: Access and Uploads

A customer downloads one private invoice through a link that stops working after 15 minutes:

```js
import { Storage } from '@google-cloud/storage'

const file = new Storage().bucket('shop-invoices-example').file('2026/inv-42.pdf')
const [url] = await file.getSignedUrl({
  version: 'v4',
  action: 'read',
  expires: Date.now() + 15 * 60 * 1000,
})
```

Anyone who has the link can use it until then, so check that the invoice belongs to the logged-in user before creating it.

### Q56. How do you protect against accidental deletion?
Subtopic: Deletion Protection

A script deletes `2026/inv-42.pdf` on Monday, and you notice on Wednesday. With the default 7-day soft delete it can still be restored:

```bash
gcloud storage ls --soft-deleted gs://shop-invoices-example/2026/inv-42.pdf
gcloud storage restore "gs://shop-invoices-example/2026/inv-42.pdf#GENERATION"
```

The first command shows the generation number to put in the second. If you noticed after ten days, the file would be gone unless versioning or a retention policy had kept it.

### Q57. How do you handle large uploads?
Subtopic: Access and Uploads

A 10 GB video upload loses its connection at 8 GB. A resumable upload asks the server how much arrived and sends the remaining 2 GB; a simple upload would start again from zero.

Use the browser-to-bucket method for users: your API returns a signed URL, and the browser sends the file straight to Cloud Storage. The bucket needs a CORS rule for your site, and a Cloud Run instance never has to hold the 10 GB.

### Q58. Which database would you choose?
Subtopic: Choosing a Database

A food delivery company could use several at once:

- Orders and payments with joins and transactions: **Cloud SQL**.
- Live order status shown in the mobile app: **Firestore**.
- Courier positions, thousands of writes per second: **Bigtable**.
- Menu data requested on every page: **Memorystore** in front of Cloud SQL.
- Monthly revenue by city over three years: **BigQuery**.

### Q59. How does Cloud SQL provide high availability?
Subtopic: Relational Databases

Turning on high availability and then testing it in a staging project:

```bash
gcloud sql instances patch orders-db --availability-type=REGIONAL
gcloud sql instances failover orders-db
```

During the failover, open connections break and new ones fail for a short time, commonly around a minute. An application that retries recovers without a restart, because the IP address stays the same. If reports slow the database down, high availability does not help; add a read replica.

### Q60. What is Spanner?
Subtopic: Relational Databases

A bank has customers in Asia, Europe and America. Asha in Mumbai transfers 500 to Tom in London. In Spanner, both balances change in one transaction, and any strong read afterwards, from any region, sees both changes or neither. With Cloud SQL split into one database per region, the application would have to coordinate that itself. For a shop serving one country, Cloud SQL is simpler and cheaper.

### Q61. How do you avoid hotspots in Spanner and Bigtable?
Subtopic: Data Modeling and Limits

Row keys for sensor readings in Bigtable:

```text
Bad:   20261226T1015#sensor-42    all current writes go to one place
Good:  sensor-42#20261226T1015    writes are spread over all sensors
```

The good key also answers "readings of sensor 42 today" with one prefix scan, `sensor-42#20261226`. It cannot answer "all sensors at 10:15" efficiently, so if you need that query, plan another table for it.

### Q62. What is Firestore, and what are its limits?
Subtopic: Data Modeling and Limits

```js
const snapshot = await db.collection('orders')
  .where('customerId', '==', 'c42')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .get()
```

This is billed as at most 20 document reads, whether `orders` holds 5,000 or 5 million documents. It needs a composite index on `customerId` and `createdAt`; without it, the query fails with an error containing a link to create the index. Do not store all orders in one customer document, as it would eventually reach the 1 MiB limit.

### Q63. Firestore vs Bigtable?
Subtopic: Choosing a Database

10,000 sensors that each send one reading per second produce 10,000 × 86,400 = 864 million writes per day. Firestore charges per write, so Bigtable, which charges for nodes and storage, fits better. A to-do app with 2,000 users is the opposite: Firestore costs little or nothing at that size, while a Bigtable node is paid for around the clock.

### Q64. What is BigQuery?
Subtopic: Warehouse Design

"Revenue per country over three years" on a table with 60 columns:

```sql
SELECT country, SUM(total) AS revenue
FROM shop.orders
GROUP BY country;
```

BigQuery reads only the `country` and `total` columns, even over billions of rows. Loading one order by its ID on every page view is the wrong use: it takes longer than in Cloud SQL and, on an unclustered table, scans the whole columns to find one row.

### Q65. How is BigQuery priced, and how do you control cost?
Subtopic: Query Cost

Check first, then run with a safety limit of 10 GiB:

```text
$ bq query --use_legacy_sql=false --dry_run \
    'SELECT country, total FROM shop.orders WHERE order_date = "2026-12-01"'
Query successfully validated. Assuming the tables are not modified,
running this query will process 1073741824 bytes of data.

$ bq query --use_legacy_sql=false --maximum_bytes_billed=10737418240 '...'
```

The dry run is free and reports 1 GiB here. A query that would bill more than the limit fails without being charged.

### Q66. Partitioning vs clustering?
Subtopic: Warehouse Design

### Q67. How do you load data into BigQuery?
Subtopic: Loading and Pipelines

A nightly batch load of CSV files exported from another system:

```bash
bq load --source_format=CSV --skip_leading_rows=1 --autodetect \
  shop.orders 'gs://shop-exports-example/orders/2026-12-26-*.csv'
```

If the dashboard must show orders within seconds, use the Storage Write API instead. If you want to keep Cloud SQL and BigQuery in step without writing code, Datastream copies each change.

### Q68. Dataflow vs Dataproc vs Composer?
Subtopic: Loading and Pipelines

Every night at 02:00, **Composer** starts a workflow: wait for the sales files, run an existing Spark job on **Dataproc**, load the result into BigQuery, and send an alert if a step fails. Separately, a **Dataflow** streaming pipeline runs all day, reading clicks from Pub/Sub and counting them per minute. Composer never touches the rows; it only decides what runs and when.

### Q69. What is Pub/Sub?
Subtopic: Topics and Subscriptions

```bash
gcloud pubsub topics create orders
gcloud pubsub subscriptions create email-sub --topic=orders
gcloud pubsub subscriptions create stock-sub --topic=orders
gcloud pubsub topics publish orders --message='{"orderId": 42}'
```

Both the email service and the stock service receive order 42 (fan-out). If the email service runs three workers on `email-sub`, they share its messages, so normally only one of them handles order 42 (queue).

### Q70. Pull vs push subscription?
Subtopic: Topics and Subscriptions

A push request to your endpoint looks like this, with the payload in base64:

```json
{
  "message": {
    "data": "eyJvcmRlcklkIjo0Mn0=",
    "messageId": "1234567890",
    "publishTime": "2026-12-26T10:15:00Z"
  },
  "subscription": "projects/my-project/subscriptions/email-sub"
}
```

`data` decodes to `{"orderId":42}`. Returning 204 acknowledges it. Returning 500 makes Pub/Sub send it again later.

### Q71. How does delivery and acknowledgment work?
Subtopic: Delivery Guarantees

The deadline is 10 seconds, and a plain API client without automatic extension needs 15:

```text
10:00:00  worker A receives message 7 and starts a payment
10:00:10  no acknowledgment yet, so the deadline expires
10:00:11  worker B receives message 7 and starts the same payment
10:00:15  worker A finishes
```

A longer deadline (`gcloud pubsub subscriptions update pay-sub --ack-deadline=60`) makes this rarer. Checking whether payment 7 already exists makes it harmless.

### Q72. How do you get ordered messages?
Subtopic: Delivery Guarantees

```js
import { PubSub } from '@google-cloud/pubsub'

const topic = new PubSub().topic('orders', { messageOrdering: true })
for (const status of ['created', 'paid', 'shipped']) {
  await topic.publishMessage({
    data: Buffer.from(JSON.stringify({ orderId: 42, status })),
    orderingKey: 'order-42',
  })
}
```

With ordering enabled on the subscription, order 42 is never seen as shipped before paid. Order 43 has its own key and is not delayed. One key for all orders would remove that parallelism.

### Q73. What is a dead letter topic?
Subtopic: Delivery Guarantees

```bash
gcloud pubsub topics create orders-dead
gcloud pubsub subscriptions create orders-dead-sub --topic=orders-dead
gcloud pubsub subscriptions update orders-sub \
  --dead-letter-topic=orders-dead --max-delivery-attempts=5

SA="serviceAccount:service-123456789012@gcp-sa-pubsub.iam.gserviceaccount.com"
gcloud pubsub topics add-iam-policy-binding orders-dead \
  --member="$SA" --role=roles/pubsub.publisher
gcloud pubsub subscriptions add-iam-policy-binding orders-sub \
  --member="$SA" --role=roles/pubsub.subscriber
```

An order with invalid JSON now fails about five times and then waits in `orders-dead-sub`, where you can inspect it, instead of being retried again and again.

### Q74. Pub/Sub vs Cloud Tasks?
Subtopic: Choosing a Service

An email provider accepts 10 requests per second and you must send 3,000 emails:

```bash
gcloud tasks queues create emails --location=asia-south1 \
  --max-dispatches-per-second=10 --max-attempts=5
```

The queue sends them steadily over about 3,000 / 10 = 300 seconds. With Pub/Sub, subscribers would take messages as fast as they can and exceed the limit. Pub/Sub fits the step before: announcing "order placed" to billing, stock and analytics.

### Q75. What are Eventarc, Workflows and Cloud Scheduler?
Subtopic: Choosing a Service

- A PDF is uploaded to a bucket and must be scanned: **Eventarc** calls the scanner service.
- An order needs payment, then stock, then shipping, with a refund if stock fails: **Workflows**.
- A report every day at 02:00 Indian time: **Cloud Scheduler**.

```bash
gcloud scheduler jobs create http daily-report --location=asia-south1 \
  --schedule="0 2 * * *" --time-zone="Asia/Kolkata" \
  --uri="https://reports.example.com/run" --http-method=POST
```

### Q76. How is data encrypted?
Subtopic: Encryption and Secrets

A hospital must be able to make its stored files unreadable at any time. It sets its own key as the default for a bucket:

```bash
gcloud storage buckets update gs://records-example \
  --default-encryption-key=projects/my-project/locations/asia-south1/keyRings/records/cryptoKeys/files
```

New objects now use that key. If the hospital disables it, reads of those objects fail, for the application too. Destroying the key permanently makes the data unrecoverable, so restrict who can do it.

### Q77. How do you manage secrets?
Subtopic: Encryption and Secrets

```bash
printf '%s' 'not-a-real-password' | gcloud secrets create db-password --data-file=-
gcloud run deploy api --image=IMAGE --region=asia-south1 \
  --set-secrets=DB_PASSWORD=db-password:1
```

To rotate, add version 2 and deploy with `db-password:2`; if that fails, going back to the previous revision also goes back to version 1. The service account needs `roles/secretmanager.secretAccessor`. Reading the real value from a file avoids leaving it in your shell history.

### Q78. What are VPC Service Controls?
Subtopic: Perimeters and Access

An employee with valid BigQuery access tries to copy `prod.customers` into a dataset in a personal project. IAM allows it: the person may read the source and owns the destination. With a perimeter around the production project, the request is refused because the destination is outside. The same happens if an attacker uses a stolen token from a network that the perimeter does not allow.

### Q79. What is Identity-Aware Proxy?
Subtopic: Perimeters and Access

An internal admin site used to require the company VPN. With IAP in front, Asha opens `https://admin.example.com`, signs in with her work account, and gets in because her group has the IAP-secured Web App User role. Ravi, from another team, sees an access denied page and his request never reaches the application. A rule can also require a company-managed device.

### Q80. What do Cloud Audit Logs record?
Subtopic: Observability and Reliability

Someone deleted a firewall rule. The Admin Activity log shows who and when:

```bash
gcloud logging read \
  'logName:"cloudaudit.googleapis.com%2Factivity" AND protoPayload.methodName:"firewalls.delete"' \
  --freshness=7d --limit=5 \
  --format="table(timestamp, protoPayload.authenticationInfo.principalEmail)"
```

"Who downloaded this file from the bucket last week?" is a Data Access question. If those logs were not enabled for Cloud Storage beforehand, the audit logs cannot answer it.

### Q81. How do you monitor applications?
Subtopic: Observability and Reliability

One JSON object per line becomes a searchable log entry:

```js
console.log(JSON.stringify({
  severity: 'ERROR',
  message: 'Payment failed',
  orderId: 42,
  durationMs: 5012,
}))
```

In Logs Explorer you can then filter with `severity=ERROR AND jsonPayload.orderId=42`. The plain text `Payment failed for 42 after 5012ms` would allow only text search, and would not be marked as an error if written to stdout.

### Q82. What are SLI, SLO, SLA and error budget?
Subtopic: Observability and Reliability

An API gets 2,000,000 requests in 30 days with an SLO of 99.9%.

```text
error budget    2,000,000 × 0.1%          = 2,000 failed requests
failed so far   1,500                     = 75% of the budget
SLI             1,998,500 / 2,000,000     = 99.925%
```

The SLO is still met, but one more bad release could break it, so the team postpones a risky change. The SLA promised to customers might be 99.5%, so there is a warning before any contract is broken.

### Q83. How do you build a CI/CD pipeline?
Subtopic: Deployment Automation

A `cloudbuild.yaml` started by a push to `main`:

```yaml
steps:
  - name: node:22
    entrypoint: bash
    args: ['-c', 'npm ci && npm test']
  - name: gcr.io/cloud-builders/docker
    args: [build, -t, 'asia-south1-docker.pkg.dev/$PROJECT_ID/shop/api:$SHORT_SHA', .]
images:
  - 'asia-south1-docker.pkg.dev/$PROJECT_ID/shop/api:$SHORT_SHA'
```

If a test fails, no image is built. Tagging with the commit instead of `latest` shows exactly which code is running, and rolling back means deploying an earlier tag.

### Q84. How do you manage infrastructure as code?
Subtopic: Deployment Automation

```hcl
terraform {
  backend "gcs" {
    bucket = "my-project-tfstate"
    prefix = "shop/prod"
  }
}

resource "google_storage_bucket" "images" {
  name     = "shop-images-example"
  location = "ASIA-SOUTH1"
}
```

Changing `location` later makes `terraform plan` report that the bucket "must be replaced", meaning deleted and created again. Reading the plan is what stops you from applying that to a bucket full of images.

### Q85. How do you design for high availability?
Subtopic: Availability and Recovery

Parts that depend on each other multiply their availability:

```text
API 99.9% × database 99.9% × auth 99.9%   = about 99.7%
2 zones at 99% each, either one is enough = 1 − 0.01 × 0.01 = 99.99%
```

The second line assumes that the zones fail independently and one can carry the full load. If two VMs each run at 80% CPU, the survivor would need 160%, so three VMs at about 50% are safer.

### Q86. How do you plan disaster recovery?
Subtopic: Availability and Recovery

| System | RPO | RTO | Approach |
|---|---|---|---|
| Internal wiki | 24 h | 1 day | Daily backup in another region |
| Online shop | 1 min | 1 h | Cross-region Cloud SQL replica, promoted when needed |
| Payments | 0 | About 0 | Spanner and services in several regions |

RPO is how much data you may lose, and RTO how long you may be down. If the backup runs at 02:00 and the failure is at 20:00, 18 hours of wiki edits are lost, which is within its RPO.

### Q87. What discounts exist?
Subtopic: Cost and Quotas

A service always needs 10 VMs, needs 16 during office hours, and runs a batch job at night:

- The constant 10: **committed use** discount.
- The extra 6 by day: normal pricing, with **sustained use** discounts if the machine series qualifies.
- The nightly batch: **Spot VMs**.

Committing to all 16 would mean paying for 6 VMs that are off most of the day.

### Q88. How do you control costs?
Subtopic: Cost and Quotas

```bash
gcloud billing budgets create \
  --billing-account=000000-000000-000000 \
  --display-name="Shop monthly" --budget-amount=500USD \
  --threshold-rule=percent=0.5 --threshold-rule=percent=0.9
```

You are notified at 250 and 450 dollars, but services continue to run past 500. To limit the spending itself, set something that has an effect, such as `--max-instances` on Cloud Run or `maximum_bytes_billed` in BigQuery.

### Q89. What are quotas?
Subtopic: Cost and Quotas

Before a sale, a team raises the autoscaler maximum to 50 VMs of type `e2-standard-4`. That needs 50 × 4 = 200 vCPUs. If the regional CPU quota is 72, the group stops at 18 VMs with a quota error, however well autoscaling is configured. Requesting the increase a few weeks earlier avoids discovering this during the sale.

### Q90. Design a scalable web API on Google Cloud.
Subtopic: Architecture Design

Adding numbers makes the design convincing. For a peak of 2,000 requests per second at 100 ms:

```text
in progress     2,000 × 0.1 s        = 200 requests
instances       200 / concurrency 50 = 4; allow a maximum of 12
DB connections  12 × pool of 5       = 60, below a limit of 100
```

If 80% of the requests are product pages served from Cloud CDN, only 400 per second reach Cloud Run. Order emails go through Pub/Sub, so a slow email provider does not slow down checkout.

### Q91. Design a real-time analytics pipeline.
Subtopic: Architecture Design

A click `{"eventId": "e1", "page": "/shoes", "ts": "2026-12-26T10:15:00Z"}` arrives in Pub/Sub twice. Dataflow keeps one copy based on `eventId`, counts it in the 10:15 one-minute window, and writes it to the 26 December partition. An event without `ts` goes to a dead letter topic instead of stopping the pipeline. When a bug in the counting is fixed next week, the raw files in Cloud Storage are processed again.

### Q92. A Cloud Run service returns 403. What do you check?
Subtopic: Access Problems

Test with your own identity first:

```bash
curl -i -H "Authorization: Bearer $(gcloud auth print-identity-token)" \
  "$SERVICE_URL/health"
```

If this returns 200 but the calling service still gets 403, the service itself works and the problem is the caller: its account lacks `roles/run.invoker`, or it sends the wrong token. `gcloud auth print-access-token` gives an access token, which Cloud Run does not accept here.

### Q93. Cloud Run fails with "container failed to start and listen on the port". Why?
Subtopic: Failures and Overload

This works on a laptop and fails on Cloud Run for two reasons: a fixed port, and an address reachable only from inside the container.

```js
app.listen(3000, '127.0.0.1')                    // fails
app.listen(process.env.PORT || 8080, '0.0.0.0')  // works
```

If the log says `exec format error` instead, the image was built for ARM. Rebuild it with `docker build --platform linux/amd64 -t IMAGE .`

### Q94. "Permission denied" from a Google API. How do you debug it?
Subtopic: Access Problems

```text
api@my-project.iam.gserviceaccount.com does not have storage.objects.get
access to the Google Cloud Storage object.
```

The message gives the identity and the missing permission. Grant `roles/storage.objectViewer` on that bucket. If the message names `123456789012-compute@developer.gserviceaccount.com` instead, the service runs as the default account, and the real mistake is a missing `--service-account` in the deployment.

### Q95. A BigQuery query cost far more than expected. What do you do?
Subtopic: Cost and Capacity

Find the most expensive queries of the last week, then require a date filter:

```sql
SELECT user_email, total_bytes_billed, query
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
ORDER BY total_bytes_billed DESC
LIMIT 10;

ALTER TABLE shop.events SET OPTIONS (require_partition_filter = TRUE);
```

A dashboard query scanning 200 GB every 5 minutes runs 288 times a day, which is 57.6 TB. After the change, a query without a date filter is rejected instead of being billed.

### Q96. Pub/Sub messages are processed more than once. Why?
Subtopic: Failures and Overload

Two deliveries of the same order must reduce the stock only once (PostgreSQL):

```sql
BEGIN;
INSERT INTO processed_orders (order_id) VALUES (42)
ON CONFLICT (order_id) DO NOTHING;
-- continue only if the insert reported 1 row; otherwise roll back and ack
UPDATE stock SET quantity = quantity - 1 WHERE product_id = 7;
COMMIT;
```

Use the order ID rather than Pub/Sub's `messageId`: if the publisher sends the same order twice, the two messages have different message IDs.

### Q97. How do you migrate an application from AWS to Google Cloud?
Subtopic: Architecture Design

| AWS | Google Cloud |
|---|---|
| ECS on Fargate | Cloud Run |
| RDS for PostgreSQL | Cloud SQL |
| S3 | Cloud Storage |
| SNS and SQS | Pub/Sub |
| CloudWatch | Cloud Logging and Monitoring |

For the switch, lower the DNS TTL to 60 seconds the day before, send 5% of traffic to the new system, then 50%, then all. Plan the database step with care: once orders are written to Cloud SQL, going back to RDS needs those rows copied back.

### Q98. Cloud Run overloads Cloud SQL with connections. How do you fix it?
Subtopic: Cost and Capacity

A traffic peak creates 60 instances with 10 connections each: 600 connections against a limit of 200.

```text
before   60 instances × pool 10 = 600   "too many clients already"
after    30 instances × pool 5  = 150   fits, with 50 to spare
```

To handle the same traffic with half the instances, raise concurrency from 20 to 40, after a load test. Requests then wait briefly for a free connection in the pool instead of failing.

### Q99. A developer needs temporary production access. How do you grant it?
Subtopic: Access Problems

Asha may act as a read-only support account until 18:00 UTC today:

```bash
gcloud iam service-accounts add-iam-policy-binding \
  prod-readonly@my-project.iam.gserviceaccount.com \
  --member="user:asha@example.com" \
  --role="roles/iam.serviceAccountTokenCreator" \
  --condition='expression=request.time < timestamp("2026-12-26T18:00:00Z"),title=incident-1042'
```

She adds `--impersonate-service-account=prod-readonly@my-project.iam.gserviceaccount.com` to her `gcloud` commands. A token issued just before 18:00 can remain valid for up to an hour.
