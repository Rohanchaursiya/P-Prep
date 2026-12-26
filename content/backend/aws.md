### Q1. What is cloud computing?
Subtopic: Service Models

A startup needs 2 servers all year and 20 during a one-week sale. Buying hardware means paying for 20 all year. In the cloud it rents 18 extra servers for 7 days:

```text
owned:  20 servers × 365 days               = 7,300 server-days
cloud:  2 × 365 + 18 × 7 = 730 + 126        =   856 server-days
```

### Q2. IaaS vs PaaS vs SaaS?
Subtopic: Service Models

Running the same blog in three ways:

- **IaaS:** rent an EC2 instance, install Linux updates, Nginx, PHP and WordPress yourself.
- **PaaS:** upload your application to Elastic Beanstalk, which sets up the servers and deployment.
- **SaaS:** open an account on a hosted blog service and start writing.

When a security patch for the operating system appears, only the first option makes it your job.

### Q3. Region vs Availability Zone vs edge location?
Subtopic: Regions and Zones

An online shop runs in `ap-south-1` with servers in `ap-south-1a` and `ap-south-1b`. If `ap-south-1a` loses power, the servers in `ap-south-1b` continue. A visitor in Delhi gets product images from a nearby CloudFront edge location, without a round trip to Mumbai.

```bash
aws ec2 describe-availability-zones --region ap-south-1 \
  --query 'AvailabilityZones[].ZoneName' --output text
```

```text
ap-south-1a	ap-south-1b	ap-south-1c
```

### Q4. How do you choose a region?
Subtopic: Regions and Zones

A health application for German patients must keep its data in the EU, so `us-east-1` is out even if it is cheaper. `eu-central-1` (Frankfurt) and `eu-west-1` (Ireland) remain. The team then compares latency from Germany, checks that every service it needs exists in both, and compares prices.

### Q5. What is the shared responsibility model?
Subtopic: Service Models

A critical flaw is found in OpenSSL:

- **EC2:** you patch the library on your instances.
- **RDS:** AWS provides the patch, and it is applied in your maintenance window.
- **Lambda with a managed runtime:** AWS patches the runtime; you update only libraries you packaged yourself.

If an S3 bucket is public because of a wrong policy, that is your responsibility in every case.

### Q6. High availability vs fault tolerance vs scalability vs elasticity?
Subtopic: Architecture Principles

- **High availability:** a Multi-AZ RDS instance fails over, and the shop has errors for a minute or two.
- **Fault tolerance:** S3 Standard loses a whole Availability Zone, and requests keep working.
- **Scalability:** the design can go from 2 to 50 servers.
- **Elasticity:** it goes to 50 at noon and back to 2 at night without anyone acting.

An availability of 99.9% still allows about 43 minutes of downtime in a 30-day month: 43,200 minutes × 0.001.

### Q7. Vertical vs horizontal scaling?
Subtopic: Architecture Principles

A server is at its limit. Vertical scaling changes `m7g.large` (2 vCPU, 8 GB) to `m7g.2xlarge` (8 vCPU, 32 GB): no code change, but the instance must be stopped, and it is still a single point of failure. Horizontal scaling runs four `m7g.large` behind a load balancer. That works only if sessions are not kept in one server's memory, so they move to Redis or DynamoDB.

### Q8. What is the AWS Well-Architected Framework?
Subtopic: Architecture Principles

Reviewing one application against the pillars may produce this list:

- **Operational excellence:** deployments are manual → add a pipeline.
- **Security:** an access key sits in a config file → use a role.
- **Reliability:** the database is in one AZ → enable Multi-AZ.
- **Performance efficiency:** the same query runs on every request → add a cache.
- **Cost optimization:** test servers run at night → stop them on a schedule.
- **Sustainability:** instances average 5% CPU → use smaller ones.

### Q9. What is IAM?
Subtopic: IAM Basics

One request, split into the three parts IAM looks at:

```text
who:    arn:aws:iam::123456789012:role/report-job
what:   s3:GetObject
which:  arn:aws:s3:::acme-reports/2025/march.csv
```

If no policy allows this combination, the answer is `AccessDenied`, even if the role may read every other bucket.

### Q10. User vs group vs role vs policy?
Subtopic: IAM Basics

- Priya signs in through IAM Identity Center and gets a temporary **role** session, not a stored key.
- An old backup tool that cannot use roles has a **user** `backup-tool` with an access key.
- Three such users are in the **group** `legacy-tools`, which holds their shared permissions.
- The **policy** attached to the group says they may only call `s3:PutObject` on one bucket.

### Q11. Explain an IAM policy.
Subtopic: Policies

With only this policy attached, the results are:

```text
GetObject     acme-invoices/2025/01.pdf   allowed
ListBucket    acme-invoices               allowed
DeleteObject  acme-invoices/2025/01.pdf   denied: action not listed
GetObject     acme-reports/a.csv          denied: other bucket
```

If the second statement used `arn:aws:s3:::acme-invoices/*`, then `aws s3 ls s3://acme-invoices` would fail, although downloading a known file would still work.

### Q12. How does AWS decide whether a request is allowed?
Subtopic: Policies

A developer has `AdministratorAccess`, and an SCP on the account denies every action outside `eu-west-1`:

```text
ec2:RunInstances in eu-west-1  → allowed by the identity policy
ec2:RunInstances in us-east-1  → explicit Deny in the SCP → denied
```

Adding more Allow policies cannot fix the second case. Only a change to the SCP can.

### Q13. Identity-based vs resource-based policy?
Subtopic: Policies

A resource policy on the bucket `acme-reports` that lets a role from another account read objects:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::123456789012:role/report-reader" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::acme-reports/*"
  }]
}
```

An identity policy has no `Principal`, because it applies to whoever it is attached to. Here the role also needs its own identity policy, since the request crosses accounts.

### Q14. How does an application on EC2 or Lambda get credentials?
Subtopic: Roles and Accounts

The trust policy of a role that Lambda functions can use:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
```

The code then needs no keys at all: `new S3Client({})` finds the role's temporary credentials. For EC2 the service is `ec2.amazonaws.com`, and the role is attached through an instance profile.

### Q15. How do you give another account access?
Subtopic: Roles and Accounts

A monitoring vendor uses AWS account 123456789012. You create a role in your account with this trust policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::123456789012:root" },
    "Action": "sts:AssumeRole",
    "Condition": { "StringEquals": { "sts:ExternalId": "cust-7f3a" } }
  }]
}
```

Another customer of the vendor might enter *your* role ARN in the vendor's system. The vendor would then send that customer's external ID, which does not match, and the call fails.

### Q16. What are the IAM best practices?
Subtopic: IAM Basics

A CI user has `AdministratorAccess` and a two-year-old access key. A better setup in three steps:

1. Create a role that the pipeline assumes through OIDC.
2. Allow only what the deployment does, such as `ecr:PutImage` and `ecs:UpdateService` on the named repository and service.
3. Deactivate the old key, watch for failures for a week, then delete the user.

If the pipeline is compromised now, the attacker gets a short session with few permissions instead of the whole account.

### Q17. What are AWS Organizations and SCPs?
Subtopic: Roles and Accounts

An SCP that stops anyone in the member accounts, including their administrators, from disabling the audit log:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Deny",
    "Action": ["cloudtrail:StopLogging", "cloudtrail:DeleteTrail"],
    "Resource": "*"
  }]
}
```

It is attached next to the default `FullAWSAccess` SCP. Without that one, everything else would be blocked too.

### Q18. What is a VPC?
Subtopic: Subnets and Firewalls

A typical layout across two AZs:

```text
VPC 10.0.0.0/16
  10.0.0.0/24    public    ap-south-1a   load balancer, NAT
  10.0.1.0/24    public    ap-south-1b   load balancer, NAT
  10.0.10.0/24   private   ap-south-1a   application, database
  10.0.11.0/24   private   ap-south-1b   application, database
```

### Q19. Public vs private subnet?
Subtopic: Subnets and Firewalls

The only difference is one line in the route table:

```text
Public subnet                    Private subnet
10.0.0.0/16 → local              10.0.0.0/16 → local
0.0.0.0/0   → igw-0a1b2c3d       0.0.0.0/0   → nat-0d4e5f6a
```

An instance in the public subnet with only a private IP still cannot be reached from the internet, and cannot reach it either.

### Q20. Internet gateway vs NAT gateway?
Subtopic: Gateways and Connectivity

An application server at 10.0.10.15 in a private subnet downloads a package:

```text
10.0.10.15 → NAT gateway (public IP 203.0.113.20) → internet gateway → package server
```

The package server sees 203.0.113.20. Its reply comes back through the NAT, but nobody outside can start a connection to 10.0.10.15. If a partner asks for an IP address to allow, you give them the NAT gateway's Elastic IP.

### Q21. Security group vs network ACL?
Subtopic: Subnets and Firewalls

Allow PostgreSQL only from the application's security group:

```bash
aws ec2 authorize-security-group-ingress \
  --group-id sg-0d111111111111111 \
  --protocol tcp --port 5432 \
  --source-group sg-0a222222222222222
```

New application servers get access as soon as they join the group. With a network ACL, you would also have to allow the replies: outbound TCP to the ephemeral ports 1024-65535.

### Q22. How do you calculate subnet size?
Subtopic: Subnets and Firewalls

```text
usable = 2^(32 − prefix) − 5
/24 → 256 − 5 = 251
/26 →  64 − 5 =  59
/28 →  16 − 5 =  11   the smallest subnet AWS allows
```

In `10.0.0.0/24`, the reserved addresses are .0 (network), .1 (router), .2 (DNS), .3 (future use) and .255 (broadcast). EKS pods and Lambda functions in a VPC also use subnet addresses, so a `/28` fills up quickly.

### Q23. What are VPC endpoints?
Subtopic: Gateways and Connectivity

Private servers read 10 TB per month from S3 in the same region. Through a NAT gateway at a processing price of $0.045 per GB (check the current price for your region):

```text
10,000 GB × $0.045 = $450 per month
S3 gateway endpoint = $0
```

```bash
aws ec2 create-vpc-endpoint --vpc-id vpc-0abc1234 \
  --service-name com.amazonaws.ap-south-1.s3 \
  --route-table-ids rtb-0abc1234
```

### Q24. VPC peering vs Transit Gateway?
Subtopic: Gateways and Connectivity

Connecting 10 VPCs so that each one reaches all the others:

```text
Peering:         10 × 9 ÷ 2 = 45 connections, with routes on both sides of each
Transit Gateway: 10 attachments to one hub
```

For two or three VPCs, peering is simpler and has no hourly charge. Neither option works well if the VPCs have overlapping ranges, such as `10.0.0.0/16` in both.

### Q25. ALB vs NLB?
Subtopic: Load Balancing and Delivery

- A shop sends `/api/*` to one service and `/images/*` to another: **ALB**, because it must read the HTTP path.
- A game server uses UDP on port 7777: **NLB**, as an ALB does not handle UDP.
- A bank allows your service only by fixed IP address: **NLB** with one Elastic IP per AZ. If you also need path routing, an NLB can forward to an ALB.

### Q26. What is Route 53?
Subtopic: Load Balancing and Delivery

Moving 10% of users to a new version with weighted records:

```text
app.example.com  A alias → alb-old   weight 90   → 90 ÷ 100 = 90%
app.example.com  A alias → alb-new   weight 10   → 10 ÷ 100 = 10%
```

The split applies to DNS answers, not to requests. Resolvers cache an answer for its TTL, so going back to the old version is not instant either.

### Q27. What is CloudFront?
Subtopic: Load Balancing and Delivery

The response header shows whether the edge had the file:

```bash
curl -sI https://cdn.example.com/logo.png | grep -i x-cache
curl -sI https://cdn.example.com/logo.png | grep -i x-cache
```

```text
x-cache: Miss from cloudfront
x-cache: Hit from cloudfront
```

With 1,000,000 requests and a 95% hit ratio, only 50,000 reach the origin. Files with a content hash in the name, such as `app.4f2a.js`, never need an invalidation.

### Q28. What is EC2?
Subtopic: Instances and Pricing

```bash
aws ec2 run-instances \
  --image-id ami-0123456789abcdef0 \
  --instance-type t3.micro \
  --subnet-id subnet-0abc1234 \
  --security-group-ids sg-0123456789abcdef0 \
  --iam-instance-profile Name=web-server \
  --count 1
```

Each option is one of the choices: image, size, network, firewall and role. This starts a server that is billed until you stop or terminate it.

### Q29. What do instance families mean?
Subtopic: Instances and Pricing

A `t3.micro` has 2 vCPUs, earns 12 credits per hour and can store 288. One credit is one vCPU at 100% for one minute.

```text
both vCPUs at 100%:  2 × 60 = 120 credits per hour used
net loss:            120 − 12 = 108 per hour
288 ÷ 108 ≈ 2.7 hours until it slows down (standard mode)
```

After that it is held at 10% per vCPU. A server that is busy all day belongs on an `m` or `c` instance.

### Q30. What are the pricing options?
Subtopic: Instances and Pricing

A company runs 10 web servers all the time, up to 25 during the day, and a nightly video job:

- 10 constant servers: **Savings Plan**, as the load is certain.
- Up to 15 extra during the day: **On-Demand** through Auto Scaling.
- The video job: **Spot**. It saves its progress to S3 after each chunk, so when the 2 minute warning arrives, another instance can continue.

### Q31. What is an Auto Scaling group?
Subtopic: Auto Scaling

A group has min 2, max 10 and target tracking at 50% CPU. Four instances are running at 75%:

```text
needed = 4 × 75 ÷ 50 = 6 instances → 2 are added
```

If one instance later fails its health check, the group terminates it and starts a replacement, in the AZ with the fewest instances. No alarm or person is needed.

### Q32. How do you scale on something better than CPU?
Subtopic: Auto Scaling

A worker needs 2 seconds per message, and a message may wait at most 60 seconds:

```text
acceptable backlog per worker = 60 ÷ 2 = 30 messages
1,200 messages in the queue   → 1,200 ÷ 30 = 40 workers
```

If the workers mostly wait for an external API, their CPU may stay at 10%, and a CPU-based rule would never add any.

### Q33. Stop vs terminate? What is lost?
Subtopic: Instance Lifecycle

An instance has an EBS root volume and a fast local NVMe disk (instance store) with temporary files:

```text
              EBS root   NVMe data   auto-assigned public IP
reboot        kept       kept        kept
stop + start  kept       lost        changes
terminate     deleted*   lost        released
```

\* Unless `DeleteOnTermination` is set to false. A stopped instance has no compute charge, but its EBS volumes are still billed.

### Q34. AMI vs user data?
Subtopic: Instance Lifecycle

The AMI already contains Node.js, the CloudWatch agent and the application. The user data only sets what differs per environment:

```bash
#!/bin/bash
echo "APP_ENV=production" >> /etc/shop.env
systemctl restart shop
```

If the user data ran `npm install` instead, every new instance would take minutes to start, and scaling out would fail whenever the package registry is down. Its output is in `/var/log/cloud-init-output.log`.

### Q35. How do you connect to an instance safely?
Subtopic: Secure Access

```bash
aws ssm start-session --target i-0123456789abcdef0
```

The instance needs the SSM Agent (included in Amazon Linux), a role with `AmazonSSMManagedInstanceCore`, and outgoing HTTPS access or VPC endpoints. Its security group can have no inbound rules at all. When a colleague leaves, you remove their IAM access instead of deleting their SSH key from every server.

### Q36. What is instance metadata, and why IMDSv2?
Subtopic: Secure Access

```bash
TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" \
  -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")
curl -s -H "X-aws-ec2-metadata-token: $TOKEN" \
  http://169.254.169.254/latest/meta-data/instance-id
```

A typical SSRF bug lets an attacker choose the URL of a `GET` request, but not send a `PUT` or add headers. Enforce version 2:

```bash
aws ec2 modify-instance-metadata-options \
  --instance-id i-0123456789abcdef0 --http-tokens required
```

### Q37. What is AWS Lambda?
Subtopic: Function Basics

3 million requests per month, 200 ms each, with 512 MB of memory, at x86 list prices for us-east-1 (check the current ones):

```text
duration: 3,000,000 × 0.2 s × 0.5 GB = 300,000 GB-seconds
          300,000 × $0.0000166667    = $5.00
requests: 3 million × $0.20 per million = $0.60
total:    about $5.60, before the free tier
```

If nobody calls the function, the cost is zero.

### Q38. What are the main Lambda limits?
Subtopic: Function Basics

A user uploads a photo through API Gateway to a Lambda function. Binary data is sent as Base64, which makes it a third larger:

```text
6 MB ÷ 4 × 3 = 4.5 MB is roughly the largest photo that fits
```

A 10 MB photo fails before your code runs. Let the browser upload directly to S3 with a pre-signed URL, and give the function only the object key.

### Q39. What is a cold start, and how do you reduce it?
Subtopic: Cold Starts and Reuse

The log line of a cold start contains an `Init Duration`; warm calls do not have it:

```text
REPORT RequestId: 8f5f2c1e-... Duration: 48.20 ms  Billed Duration: 461 ms  Memory Size: 512 MB  Max Memory Used: 91 MB  Init Duration: 412.35 ms
REPORT RequestId: 1b7d90aa-... Duration: 11.70 ms  Billed Duration: 12 ms   Memory Size: 512 MB  Max Memory Used: 92 MB
```

The first user waited about 460 ms, the next one 12 ms. If a deployment doubles `Init Duration`, look for a new, heavy dependency.

### Q40. What should go outside the handler?
Subtopic: Cold Starts and Reuse

```js
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';

const db = new DynamoDBClient({});   // good: created once, reused
let currentUser;                     // bad: survives between invocations

export const handler = async (event) => {
  if (event.userId) currentUser = event.userId;
  return { user: currentUser };
};
```

Request 1 sends `userId: "ana"`. Request 2 has no `userId`, reaches the same warm environment, and is answered as Ana. Declaring `currentUser` inside the handler fixes it.

### Q41. Reserved vs provisioned concurrency?
Subtopic: Concurrency and Networking

The account limit is 1,000, and `checkout` gets a reserved concurrency of 200:

```text
checkout:             at most 200; the 201st concurrent call is throttled
all other functions:  share the remaining 800
```

```bash
aws lambda put-function-concurrency \
  --function-name checkout --reserved-concurrent-executions 200
```

The first calls to `checkout` still have cold starts. To avoid them, add provisioned concurrency, for instance 50, on a version or alias.

### Q42. How do Lambda retries work?
Subtopic: Events and Integration

A function receives 10 SQS messages, and only one fails. Without special handling, all 10 come back. With `ReportBatchItemFailures` enabled on the event source mapping, only the failed one does:

```js
export const handler = async (event) => {
  const batchItemFailures = [];
  for (const record of event.Records) {
    try {
      await processOrder(JSON.parse(record.body));
    } catch {
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }
  return { batchItemFailures };
};
```

### Q43. Why can Lambda overwhelm a relational database?
Subtopic: Concurrency and Networking

The database accepts 200 connections. A campaign brings 500 concurrent invocations, and each opens one:

```text
500 wanted − 200 available = 300 invocations fail
FATAL: sorry, too many clients already
```

An RDS Proxy keeps a smaller pool, for instance 100 connections, and lends one to a function for each transaction. A larger pool inside each function does not help: an environment handles one request at a time, so it needs only one connection.

### Q44. Does a Lambda function in a VPC have internet access?
Subtopic: Concurrency and Networking

A function reads from RDS in a VPC and then calls a payment API on the internet. The database call works, but the payment call hangs until the function times out. The fix is routing:

```text
Lambda in private subnet → route 0.0.0.0/0 → NAT gateway in public subnet
                         → internet gateway → api.example.com
```

If the function only needed S3 besides RDS, a free S3 gateway endpoint would replace the NAT.

### Q45. What is API Gateway? HTTP API vs REST API?
Subtopic: Events and Integration

- A single-page app calls a Lambda function, and users sign in with Cognito: **HTTP API**, with the JWT checked by the built-in authorizer.
- A company sells an API with 1,000 calls per day on the basic plan and 100,000 on the premium plan: **REST API**, because it needs API keys and usage plans.

The limits of the plan are applied before your function runs, so rejected calls cost no Lambda time.

### Q46. When should you not use Lambda?
Subtopic: Function Basics

- Converting a two-hour film takes 40 minutes: over the 15 minute limit. Use a Fargate task or AWS Batch.
- An API gets 2,000 requests per second, day and night: a few containers at steady load usually cost less.
- A chat server keeps thousands of WebSocket connections in memory: use containers, or let API Gateway hold the connections and call Lambda per message.

A report that runs once a day for 30 seconds is a good fit for Lambda.

### Q47. ECS vs EKS vs Fargate?
Subtopic: Orchestration

The orchestrator and the place where containers run are separate choices:

```text
ECS + Fargate   small team, no servers to patch
ECS + EC2       needs GPUs or the lowest price at high, steady use
EKS + EC2       Kubernetes tools, full control of the nodes
EKS + Fargate   Kubernetes without nodes; DaemonSets are not supported
```

### Q48. When do you choose EKS over ECS?
Subtopic: Orchestration

- A team of four with six services, all on AWS and no Kubernetes knowledge: **ECS** on Fargate.
- A company that already runs Kubernetes on-premises, with Helm charts, operators and Argo CD: **EKS**, since those carry over.

An EKS cluster costs $0.10 per hour under standard support (check the current price), about $73 per month, before any container runs. Kubernetes versions must also be upgraded regularly.

### Q49. Explain the ECS building blocks.
Subtopic: Orchestration

A small task definition:

```json
{
  "family": "orders-api",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "executionRoleArn": "arn:aws:iam::123456789012:role/ecs-execution",
  "taskRoleArn": "arn:aws:iam::123456789012:role/orders-api",
  "containerDefinitions": [{
    "name": "api",
    "image": "123456789012.dkr.ecr.ap-south-1.amazonaws.com/orders-api:1.4.2",
    "portMappings": [{ "containerPort": 3000 }],
    "essential": true
  }]
}
```

A service with a desired count of 3 keeps three tasks of this kind running. If one crashes, a new one starts.

### Q50. Task role vs task execution role?
Subtopic: Images and Permissions

The moment of the failure tells you which role is wrong:

```text
Task never starts:    CannotPullContainerError ... not authorized to perform:
                      ecr:GetAuthorizationToken          → execution role
Running app returns:  AccessDenied ... not authorized to perform:
                      s3:PutObject                       → task role
```

### Q51. How do pods in EKS get AWS permissions?
Subtopic: Images and Permissions

With IRSA, an annotation links the service account to a role:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: orders-api
  namespace: shop
  annotations:
    eks.amazonaws.com/role-arn: arn:aws:iam::123456789012:role/orders-api
```

Pods with `serviceAccountName: orders-api` get this role. A logging pod on the same node does not, so it cannot read the orders bucket.

### Q52. What is ECR?
Subtopic: Images and Permissions

```bash
REPO=123456789012.dkr.ecr.ap-south-1.amazonaws.com
aws ecr get-login-password --region ap-south-1 |
  docker login --username AWS --password-stdin $REPO
docker tag orders-api:1.4.2 $REPO/orders-api:1.4.2
docker push $REPO/orders-api:1.4.2
```

The repository must exist first. The login is valid for 12 hours. A lifecycle rule such as "keep the last 30 images" stops storage from growing with every build.

### Q53. S3 vs EBS vs EFS?
Subtopic: Storage Types

A photo website uses all three:

- **S3:** the photos themselves, which browsers load through CloudFront.
- **EBS:** the disk of the EC2 instance that runs PostgreSQL.
- **EFS:** a theme folder that five web servers in three AZs all read and write.

Changing one byte in a 1 GB file means uploading the object again in S3, but writing just one block on EBS.

### Q54. What is S3?
Subtopic: S3 Objects and Uploads

Eleven nines means an average expected loss of 0.000000001% of objects per year:

```text
10,000,000 objects × 0.00000000001 = 0.0001 objects per year
→ one object lost every 10,000 years on average
```

Durability is not a backup: if your own script deletes the file, S3 deletes it reliably. Use versioning for that.

### Q55. What are the storage classes?
Subtopic: Storage Types

A lifecycle rule for application logs: read often for a month, rarely afterwards, deleted after a year.

```json
{
  "Rules": [{
    "ID": "logs",
    "Status": "Enabled",
    "Filter": { "Prefix": "logs/" },
    "Transitions": [
      { "Days": 30, "StorageClass": "STANDARD_IA" },
      { "Days": 90, "StorageClass": "GLACIER" }
    ],
    "Expiration": { "Days": 365 }
  }]
}
```

`GLACIER` is the API name of Glacier Flexible Retrieval. Standard-IA bills at least 30 days and at least 128 KB per object, so it is a poor choice for many tiny files.

### Q56. How do you secure an S3 bucket?
Subtopic: S3 Security and Protection

A bucket policy that refuses requests without TLS:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "DenyPlainHttp",
    "Effect": "Deny",
    "Principal": "*",
    "Action": "s3:*",
    "Resource": [
      "arn:aws:s3:::acme-invoices",
      "arn:aws:s3:::acme-invoices/*"
    ],
    "Condition": { "Bool": { "aws:SecureTransport": "false" } }
  }]
}
```

`"Principal": "*"` is not a risk here, because the statement only denies. It gives nobody access.

### Q57. What is a pre-signed URL?
Subtopic: S3 Objects and Uploads

```js
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({ region: 'ap-south-1' });
const url = await getSignedUrl(
  s3,
  new PutObjectCommand({ Bucket: 'acme-uploads', Key: 'users/7/avatar.png' }),
  { expiresIn: 300 }, // seconds
);
// In the browser: await fetch(url, { method: 'PUT', body: file });
```

Anyone who has this URL can upload that one key for 5 minutes. The bucket also needs a CORS rule that allows `PUT` from your website.

### Q58. How does versioning help, and what happens on delete?
Subtopic: S3 Security and Protection

```text
put report.pdf      → version v1
put report.pdf      → version v2 (current), v1 kept
delete report.pdf   → delete marker dm1 (current): GET returns 404
delete marker dm1   → v2 is current again
```

Restoring the file means deleting the marker by its version ID:

```bash
aws s3api delete-object --bucket acme-docs \
  --key report.pdf --version-id "$DELETE_MARKER_ID"
```

The same command with the ID of `v2` would delete that version permanently.

### Q59. How do you upload large files?
Subtopic: S3 Objects and Uploads

A 100 GB file in parts of 100 MB:

```text
100,000 MB ÷ 100 MB = 1,000 parts (the limit is 10,000)
part 640 fails → only 100 MB is sent again, not 100 GB
```

The CLI does this automatically for large files:

```bash
aws s3 cp backup.tar s3://acme-backups/backup.tar
```

### Q60. How do you replicate or protect S3 data?
Subtopic: S3 Security and Protection

Keep an audit file unchangeable until 2032, in a bucket with Object Lock enabled:

```bash
aws s3api put-object-retention \
  --bucket acme-audit --key 2025/ledger.csv \
  --retention '{"Mode":"COMPLIANCE","RetainUntilDate":"2032-01-01T00:00:00Z"}'
```

In `COMPLIANCE` mode not even the root user can delete this version earlier, so test with a short date. `GOVERNANCE` mode lets users with a special permission override it. This also protects backups against ransomware.

### Q61. Which EBS volume types exist?
Subtopic: Storage Types

A database on 200 GB needs 6,000 IOPS:

```text
gp2 (older): 3 IOPS per GB → 6,000 ÷ 3 = 2,000 GB needed just for the speed
gp3:         3,000 IOPS included → 200 GB plus 3,000 extra IOPS
```

Snapshots: the first one of a volume with 100 GB of data stores 100 GB. If 2 GB changes, the next one stores only about 2 GB, but either can be restored in full.

### Q62. Which AWS database would you choose?
Subtopic: Choosing a Database

An online shop can use several at once:

- Orders and payments with transactions: **Aurora**.
- Shopping carts, always read by user ID: **DynamoDB**.
- The home page's bestseller list, calculated once a minute: **ElastiCache**.
- "red shoes" with typo tolerance: **OpenSearch Service**.
- Yearly sales reports over log files in S3: **Athena**.

A small project should start with one relational database and add others only for a clear need.

### Q63. What does RDS manage for you?
Subtopic: RDS and Aurora

A query on 20 million orders takes 8 seconds. RDS patches the server and takes backups, but it does not add the missing index. That is your work:

```sql
CREATE INDEX CONCURRENTLY idx_orders_customer
  ON orders (customer_id, created_at);
```

You get no SSH access to the server either; settings such as `work_mem` are changed through a parameter group.

### Q64. Multi-AZ vs read replica?
Subtopic: RDS and Aurora

A reporting page slows down the primary. A **read replica** takes over the reports. A user who changes their name and reads from the replica right away may still see the old one, because replication is asynchronous; send that read to the primary.

When the AZ of the primary fails, **Multi-AZ** switches the DNS name to the standby, usually within one to two minutes. The endpoint stays the same, but the application must reconnect.

### Q65. What makes Aurora different?
Subtopic: RDS and Aurora

A cluster has different endpoints for writing and reading:

```text
writer: shop.cluster-abc123.ap-south-1.rds.amazonaws.com
reader: shop.cluster-ro-abc123.ap-south-1.rds.amazonaws.com
```

When you add a third replica to a 2 TB database, no data is copied, because it reads the same storage. If the writer fails, a replica is promoted and the writer endpoint points to it. Writes need four of the six copies, so losing a whole AZ (two copies) does not stop them.

### Q66. How do backups and point-in-time recovery work in RDS?
Subtopic: RDS and Aurora

At 10:15 someone runs `DELETE FROM orders` without a `WHERE`. Restore to the minute before:

```bash
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier shop-prod \
  --target-db-instance-identifier shop-restored \
  --restore-time 2025-03-01T10:14:00Z
```

`shop-prod` is not changed. Copy the missing rows from `shop-restored`, or switch the application to its new endpoint. Multi-AZ would not have helped: the delete was replicated to the standby at once.

### Q67. What is DynamoDB?
Subtopic: Choosing a Database

A session store, where every access is by session ID:

```bash
aws dynamodb get-item --table-name Sessions \
  --key '{"sessionId": {"S": "a81f"}}'
```

```json
{
  "Item": {
    "sessionId": { "S": "a81f" },
    "userId": { "S": "7" },
    "expiresAt": { "N": "1767225600" }
  }
}
```

With TTL enabled on `expiresAt`, old sessions are removed automatically. A question like "average age of all users per city" would be a poor fit; use SQL for that.

### Q68. How do you design a DynamoDB table?
Subtopic: DynamoDB Design

One table, with a user's profile and orders under the same partition key:

```text
PK       SK                    attributes
USER#7   PROFILE               name, email
USER#7   ORDER#2025-02-11#38   total
USER#7   ORDER#2025-03-01#42   total
```

The last 10 orders, newest first:

```bash
aws dynamodb query --table-name Shop \
  --key-condition-expression 'PK = :u AND begins_with(SK, :o)' \
  --expression-attribute-values '{":u":{"S":"USER#7"},":o":{"S":"ORDER#"}}' \
  --no-scan-index-forward --limit 10
```

Dates in ISO format sort correctly as text, which is why the key starts with the year.

### Q69. GSI vs LSI?
Subtopic: DynamoDB Design

The table `Orders` has the partition key `customerId` and the sort key `orderDate`.

- "All orders with status SHIPPED, by date" needs another partition key: a **GSI** with `status` and `orderDate`.
- "This customer's orders by amount" keeps the partition key: an **LSI** with `customerId` and `amount`, if it was planned when the table was created. Otherwise a GSI works too.

An order written a moment ago may be missing from the GSI for a short time, so do not use it to check whether something was just saved.

### Q70. What is a hot partition?
Subtopic: DynamoDB Design

All votes are counted on one item, `PK = CANDIDATE#5`, at 5,000 writes per second. The limit is about 1,000, so most are throttled. Spread them over 10 suffixes:

```text
CANDIDATE#5#0 ... CANDIDATE#5#9, chosen at random
5,000 ÷ 10 = 500 writes per second per key
```

The price is a more expensive read: fetch all 10 items and add the counts.

### Q71. How do you prevent conflicts in DynamoDB?
Subtopic: DynamoDB Design

Sell one unit only if there is stock:

```bash
aws dynamodb update-item --table-name Products \
  --key '{"PK": {"S": "PRODUCT#12"}}' \
  --update-expression 'SET stock = stock - :n' \
  --condition-expression 'stock >= :n' \
  --expression-attribute-values '{":n": {"N": "1"}}'
```

Two customers try to buy the last item. One update succeeds; the other gets:

```text
An error occurred (ConditionalCheckFailedException) when calling the UpdateItem operation: The conditional request failed
```

### Q72. How do you connect and store database credentials?
Subtopic: RDS and Aurora

With IAM database authentication, a short-lived token replaces the password:

```bash
aws rds generate-db-auth-token \
  --hostname shop.abc123.ap-south-1.rds.amazonaws.com \
  --port 5432 --username app --region ap-south-1
```

The token is valid for 15 minutes for opening a connection, and TLS is required. With Secrets Manager rotation instead, the application should read the secret again when a login fails, since the password may just have changed.

### Q73. SQS vs SNS vs EventBridge vs Kinesis?
Subtopic: Messaging Patterns

- Resize an uploaded image later, by one worker: **SQS**.
- "Order paid" must reach billing, shipping and email: **SNS**, with a queue for each.
- Send only orders above 1,000 euros to a fraud check, and start a job every night: **EventBridge** rules and schedules.
- 50,000 click events per second, read by two applications that may start again from yesterday: **Kinesis Data Streams**.

### Q74. Standard vs FIFO queue?
Subtopic: SQS Queues

A bank account receives "deposit 100", then "withdraw 80", from a balance of 0. In a standard queue the withdrawal may be processed first and be rejected. In a FIFO queue:

```bash
aws sqs send-message \
  --queue-url https://sqs.ap-south-1.amazonaws.com/123456789012/payments.fifo \
  --message-body '{"type":"withdraw","amount":80}' \
  --message-group-id account-7 \
  --message-deduplication-id tx-9002
```

Messages of `account-7` stay in order, while `account-8` is processed in parallel. If every message used the same group ID, only one consumer could work at a time.

### Q75. What is the visibility timeout?
Subtopic: SQS Queues

The timeout is 30 seconds, and a job takes 45:

```text
 0 s  worker A receives the message, hidden until 30 s
30 s  the message becomes visible, worker B receives it
45 s  worker A finishes: the work is now being done twice
```

Set the timeout to 90 seconds or more, or let the worker extend it while it is busy with `ChangeMessageVisibility`. For a Lambda function with a timeout of 20 seconds, six times is 120 seconds.

### Q76. What is a dead letter queue?
Subtopic: SQS Queues

The redrive policy on the main queue:

```json
{
  "deadLetterTargetArn": "arn:aws:sqs:ap-south-1:123456789012:orders-dlq",
  "maxReceiveCount": "5"
}
```

A message with invalid JSON fails on five receives. At the next attempt it goes to `orders-dlq` instead, while the other orders continue. After fixing the bug, "Start DLQ redrive" in the console sends it back. Give the DLQ a long retention, such as 14 days, so there is time to look.

### Q77. Short vs long polling?
Subtopic: SQS Queues

One worker polls an empty queue for an hour:

```text
short polling, once per second:   3,600 requests
long polling, 20 s wait:          3,600 ÷ 20 = 180 requests
```

```bash
aws sqs receive-message \
  --queue-url https://sqs.ap-south-1.amazonaws.com/123456789012/orders \
  --wait-time-seconds 20 --max-number-of-messages 10
```

It is not slower: if a message arrives after 2 seconds, the call returns immediately.

### Q78. What is the fan-out pattern?
Subtopic: Messaging Patterns

The topic `order-paid` feeds the queues `billing`, `shipping` and `email`. If the email service is down for an hour, its queue fills up while the other two continue. Each queue needs a policy that lets the topic write to it:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "sns.amazonaws.com" },
    "Action": "sqs:SendMessage",
    "Resource": "arn:aws:sqs:ap-south-1:123456789012:billing",
    "Condition": {
      "ArnEquals": { "aws:SourceArn": "arn:aws:sns:ap-south-1:123456789012:order-paid" }
    }
  }]
}
```

### Q79. What is Step Functions?
Subtopic: Messaging Patterns

An order as a saga: if the shipment fails, the payment is undone.

```text
ReserveStock → ChargeCard → CreateShipment → Done
                                 │ error
                                 ↓
                  RefundCard → ReleaseStock → Failed
```

In the state machine, `CreateShipment` has a `Retry` with 3 attempts and a `Catch` that goes to `RefundCard`. For any order, the execution history shows which step failed and with which input.

### Q80. How do you encrypt data on AWS?
Subtopic: Encryption and Secrets

Encrypting an existing unencrypted RDS instance:

```bash
aws rds create-db-snapshot --db-instance-identifier shop \
  --db-snapshot-identifier shop-plain
aws rds wait db-snapshot-available --db-snapshot-identifier shop-plain
aws rds copy-db-snapshot --source-db-snapshot-identifier shop-plain \
  --target-db-snapshot-identifier shop-enc --kms-key-id alias/shop-db
aws rds wait db-snapshot-available --db-snapshot-identifier shop-enc
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier shop-encrypted --db-snapshot-identifier shop-enc
```

Data written after the first snapshot is missing in the new instance, so stop writes first or use DMS to catch up.

### Q81. What is KMS and envelope encryption?
Subtopic: Encryption and Secrets

Encrypting a 5 GB file, when KMS accepts at most 4 KB of data per `Encrypt` call:

```text
Encrypt: GenerateDataKey → plaintext key + encrypted key
         encrypt the 5 GB locally with the plaintext key (AES-256)
         store file + encrypted key, erase the plaintext key from memory

Decrypt: send the encrypted key to KMS Decrypt → plaintext key
         decrypt the 5 GB locally
```

Only a few bytes travel to KMS, and every decryption of a data key appears in CloudTrail.

### Q82. Secrets Manager vs Parameter Store?
Subtopic: Encryption and Secrets

```bash
aws ssm get-parameter --name /shop/prod/api-url \
  --query Parameter.Value --output text

aws secretsmanager get-secret-value --secret-id shop/prod/db \
  --query SecretString --output text
```

```text
https://api.example.com
{"username":"app","password":"not-a-real-password"}
```

The API address, feature flags and log level go to Parameter Store. The database password, which should change every 30 days without anyone's help, goes to Secrets Manager.

### Q83. CloudTrail vs CloudWatch vs Config?
Subtopic: Auditing and Detection

The website is unreachable at 14:10, and each service answers a different question:

- **CloudWatch:** when did it start? Successful requests dropped to zero at 14:02.
- **Config:** what changed? Port 443 was removed from security group `sg-0123456789abcdef0` at 14:01.
- **CloudTrail:** who did it? `RevokeSecurityGroupIngress`, called by the role `deploy` from 203.0.113.50.

### Q84. What other security services should you know?
Subtopic: Auditing and Detection

- A bot tries 10,000 passwords per minute from one IP address: a **WAF** rate rule blocks it.
- An EC2 instance suddenly contacts a known cryptocurrency mining address: **GuardDuty** reports it.
- An image in ECR contains a library with a known vulnerability: **Inspector** lists it.
- Someone uploaded a file with credit card numbers to a shared bucket: **Macie** finds it.

**Security Hub** shows the findings of the last three in one place.

### Q85. An access key was leaked on GitHub. What do you do?
Subtopic: Auditing and Detection

```bash
aws iam update-access-key --user-name ci-bot \
  --access-key-id AKIAIOSFODNN7EXAMPLE --status Inactive

aws cloudtrail lookup-events --region us-east-1 \
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIAIOSFODNN7EXAMPLE \
  --query 'Events[].[EventTime,EventName]' --output text
```

Repeat the second command for every region, as event history is regional. Removing the commit from GitHub is not enough: bots scan public repositories constantly, so treat the key as already copied.

### Q86. What do you monitor with CloudWatch?
Subtopic: Monitoring and Releases

Good alarms for a web shop:

```text
page someone:   5xx responses > 1% of requests for 5 minutes
page someone:   p99 latency > 2 s for 5 minutes
create ticket:  disk used > 80% (needs the CloudWatch agent)
no alarm:       CPU at 85% while latency is normal
```

Watch percentiles, not only averages. If 98 requests take 100 ms and 2 take 10 s, the average is about 298 ms, while p99 is 10 s.

### Q87. What is infrastructure as code?
Subtopic: Infrastructure as Code

A small CloudFormation template:

```yaml
Resources:
  Uploads:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain
    Properties:
      VersioningConfiguration:
        Status: Enabled
```

```bash
aws cloudformation deploy --template-file bucket.yaml --stack-name uploads-test
```

Using another stack name creates a second, identical environment. A colleague reviews a change to this file in a pull request, before it reaches AWS.

### Q88. CloudFormation vs Terraform?
Subtopic: Infrastructure as Code

An update creates a queue, then fails on a database setting. CloudFormation goes to `UPDATE_ROLLBACK_COMPLETE` and removes the queue again. Terraform stops with an error and keeps the queue in its state; you fix the setting and run `terraform apply` again.

Remote state for Terraform, with locking (`use_lockfile` needs version 1.10 or later):

```text
terraform {
  backend "s3" {
    bucket       = "acme-tf-state"
    key          = "shop/prod.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

### Q89. What is drift?
Subtopic: Infrastructure as Code

During an incident, someone changes an instance from `t3.small` to `t3.large` in the console. The next plan wants to undo it:

```text
  # aws_instance.web will be updated in-place
  ~ resource "aws_instance" "web" {
      ~ instance_type = "t3.large" -> "t3.small"
    }

Plan: 0 to add, 1 to change, 0 to destroy.
```

Either write `t3.large` into the code or accept the change back. Running `terraform plan -detailed-exitcode` every night finds such cases: exit code 2 means that there are differences.

### Q90. What deployment strategies can you use?
Subtopic: Monitoring and Releases

A canary release with a Lambda alias: version 8 gets 10% of the calls, and version 7 the rest.

```bash
aws lambda update-alias --function-name checkout --name live \
  --function-version 7 \
  --routing-config '{"AdditionalVersionWeights":{"8":0.1}}'
```

If the errors of version 8 stay low, move the alias to it completely:

```bash
aws lambda update-alias --function-name checkout --name live \
  --function-version 8 --routing-config '{"AdditionalVersionWeights":{}}'
```

### Q91. How does GitHub Actions deploy to AWS without keys?
Subtopic: Monitoring and Releases

```yaml
permissions:
  id-token: write
  contents: read
steps:
  - uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: arn:aws:iam::123456789012:role/github-deploy
      aws-region: ap-south-1
  - run: aws sts get-caller-identity
```

The `Condition` in the role's trust policy limits who can use it:

```json
{
  "StringEquals": {
    "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
    "token.actions.githubusercontent.com:sub": "repo:acme/shop:ref:refs/heads/main"
  }
}
```

Without `id-token: write`, the workflow cannot request a token. Without the `sub` condition, workflows of other repositories could use the role.

### Q92. How do you design for high availability?
Subtopic: Resilience Planning

If one AZ setup is available 99% of the time and failures are independent, two give:

```text
1 − 0.01 × 0.01 = 0.9999 = 99.99%
```

Size it for the loss of one zone. If the load needs 4 servers, running 2 + 2 leaves only 2 after a failure. Use 4 + 4 in two AZs, or 2 + 2 + 2 in three, which survives with 6 servers instead of 8.

### Q93. What are the disaster recovery strategies?
Subtopic: Resilience Planning

A database is copied to another region every 6 hours, and restoring takes 3 hours:

```text
RPO: up to 6 hours of data lost
RTO: about 3 hours of downtime
```

That can be fine for an internal wiki. A shop that accepts 1 minute of data loss and 15 minutes of downtime needs a warm standby: a small copy of the system running in the second region with continuous replication, scaled up when needed.

### Q94. How do you reduce an AWS bill?
Subtopic: Cost Control

Test servers are only needed on working days from 8:00 to 20:00:

```text
always on:  24 × 7 = 168 hours per week
scheduled:  12 × 5 =  60 hours per week → 64% less compute cost
```

Find volumes that are attached to nothing but still billed:

```bash
aws ec2 describe-volumes --filters Name=status,Values=available \
  --query 'Volumes[].[VolumeId,Size,CreateTime]' --output table
```

### Q95. Which costs surprise people?
Subtopic: Cost Control

A test environment that nobody uses, at us-east-1 list prices (check the current ones) and 730 hours per month:

```text
NAT gateway:      730 × $0.045 = $32.85, plus $0.045 per GB
its public IPv4:  730 × $0.005 =  $3.65
second AZ:        the same again
total:            about $73 per month without any traffic
```

### Q96. What are service quotas?
Subtopic: Resilience Planning

```bash
aws lambda get-account-settings \
  --query AccountLimit.ConcurrentExecutions
```

```text
1000
```

Concurrency = requests per second × duration. A launch with 4,000 requests per second at 0.5 s needs 4,000 × 0.5 = 2,000, twice this limit. Request the increase well before the launch, because approval can take days.

### Q97. Design a scalable three-tier web application.
Subtopic: System Design

The security groups form a chain, so each tier accepts traffic only from the one before it:

```text
alb-sg:    443  from 0.0.0.0/0 (or only from CloudFront's prefix list)
app-sg:    3000 from alb-sg
db-sg:     5432 from app-sg
cache-sg:  6379 from app-sg
```

A user's request passes three of them. Someone who finds the database's host name still cannot connect from the internet: its subnet has no public route, and `db-sg` refuses the address.

### Q98. Design a serverless image processing system.
Subtopic: System Design

```text
browser → API: request upload URL → PUT acme-photos-in/42.jpg
S3 event → SQS thumbs → Lambda → acme-photos-out/42-200px.jpg
                      │        → DynamoDB: photoId 42, status READY
                      └─ 3 failures → thumbs-dlq
```

The same event may be delivered twice. Because the output key is derived from the input key, the second run writes the same file again and does no harm. A text file renamed to `.jpg` fails to decode: mark it as `INVALID` instead of retrying it three times.

### Q99. An EC2 instance cannot reach the internet. What do you check?
Subtopic: Troubleshooting

Test one layer at a time from the instance:

```bash
curl -sS -m 5 https://example.com -o /dev/null && echo ok
getent hosts example.com        # does DNS work?
ip route | grep default         # is there a default route in the OS?
```

- DNS fails: check that DNS support is enabled in the VPC.
- DNS works, but `curl` times out: check the route table, public IP or NAT, security group and network ACL.

A frequent mistake is a network ACL that allows outbound 443 but not inbound 1024-65535, so the replies are dropped.

### Q100. A Lambda function times out connecting to RDS. Why?
Subtopic: Troubleshooting

The log tells you which kind of problem it is:

```text
Task timed out after 3.00 seconds             → network, or timeout too short
password authentication failed for user "app" → network is fine, wrong credentials
sorry, too many clients already               → connection limit reached
```

For the first case, compare the groups: the function uses `sg-lambda`, but the database allows 5432 only from `sg-ec2`. Add a rule to the database's group with `sg-lambda` as the source.

### Q101. You get `AccessDenied` although the policy looks right. What do you check?
Subtopic: Troubleshooting

```bash
aws sts get-caller-identity
```

```json
{
  "UserId": "AROAEXAMPLEID:i-0123456789abcdef0",
  "Account": "123456789012",
  "Arn": "arn:aws:sts::123456789012:assumed-role/web-server/i-0123456789abcdef0"
}
```

You edited the policy of `orders-api`, but the instance uses `web-server`: wrong identity. If the identity is right, read the end of the error message. "because no identity-based policy allows the s3:GetObject action" means that an Allow is missing; "with an explicit deny in a service control policy" means that no change to your role will help.

### Q102. Traffic will grow tenfold for a sale. How do you prepare?
Subtopic: System Design

Normal peak is 300 requests per second, and one server handles 100 at a safe load:

```text
sale: 300 × 10 = 3,000 requests per second → 30 servers
plus 30% reserve → 39 servers
```

Raise the minimum of the Auto Scaling group an hour before the start:

```bash
aws autoscaling put-scheduled-update-group-action \
  --auto-scaling-group-name shop-web --scheduled-action-name sale \
  --start-time 2025-11-28T07:00:00Z \
  --min-size 39 --desired-capacity 39 --max-size 60
```

Then check the database: at 20 connections per server, 60 servers open 1,200.

### Q103. How do you make SQS consumers safe from duplicates?
Subtopic: System Design

The marker and the balance change succeed or fail together:

```js
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';

export async function credit(db, { paymentId, accountId, amount }) {
  await db.send(new TransactWriteCommand({
    TransactItems: [
      { Put: { TableName: 'Processed', Item: { id: paymentId },
          ConditionExpression: 'attribute_not_exists(id)' } },
      { Update: { TableName: 'Accounts', Key: { id: accountId },
          UpdateExpression: 'ADD balance :a',
          ExpressionAttributeValues: { ':a': amount } } },
    ],
  }));
}
```

For a duplicate, the call throws `TransactionCanceledException` with the reason `ConditionalCheckFailed`. Treat that as "already done" and delete the message.

### Q104. How do you migrate a monolith and its database to AWS?
Subtopic: System Design

A Java shop with an Oracle database and a file share:

1. **Rehost** the application on EC2 without code changes.
2. **Replatform** the file share to EFS, and the database to Aurora PostgreSQL. The schema and stored procedures are converted first.
3. DMS copies the data and then keeps applying changes for two weeks, while both databases are compared.
4. Cutover on a Sunday: stop writes, wait until the replication lag is 0, switch the connection string.
5. **Refactor** later: move the image upload out of the monolith to S3 and Lambda.

If the checks after step 4 fail, switch back before new orders are accepted.

### Q105. How would you serve a single-page application?
Subtopic: System Design

Upload with different cache rules:

```bash
aws s3 sync dist/ s3://acme-spa --exclude index.html \
  --cache-control 'public,max-age=31536000,immutable'
aws s3 cp dist/index.html s3://acme-spa/index.html \
  --cache-control 'no-cache'
```

The assets go first, so a new `index.html` never points to missing files. For a route like `/orders/7` there is no object, and S3 answers 403 if CloudFront may not list the bucket. Add custom error responses in CloudFront that turn 403 and 404 into `/index.html` with status 200.

### Q106. The AWS bill doubled overnight. What do you do?
Subtopic: Troubleshooting

```bash
aws ce get-cost-and-usage \
  --time-period Start=2025-03-10,End=2025-03-12 \
  --granularity DAILY --metrics UnblendedCost \
  --group-by Type=DIMENSION,Key=SERVICE
```

Summarized, the result might be:

```text
                 10 March   11 March
EC2 Compute        $40        $41
AmazonCloudWatch    $5        $92
```

CloudWatch jumped, so look at log ingestion per log group. A debug flag left on in yesterday's deployment is a typical cause. If it were EC2 in a region you never use, treat it as a compromised account first. The end date is exclusive, so this covers two days.
