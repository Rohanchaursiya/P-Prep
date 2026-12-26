### Q1. What is MongoDB?
Subtopic: Core Concepts

A food delivery app stores each restaurant as one document. Name, opening hours and address are read together with a single query, and no join is needed:

```json
{
  "_id": "r42",
  "name": "Spice Hub",
  "address": { "city": "Pune", "pin": "411001" },
  "hours": [{ "day": "Mon", "open": "10:00", "close": "22:00" }]
}
```

### Q2. SQL vs MongoDB: what are the differences?
Subtopic: SQL Comparison

An order with two items is three rows across two SQL tables (one in `orders`, two in `order_items`) joined at read time. In MongoDB it can be one document, written atomically:

```json
{
  "_id": 501,
  "customerId": 7,
  "items": [
    { "sku": "A1", "qty": 2, "price": 250 },
    { "sku": "B4", "qty": 1, "price": 100 }
  ],
  "total": 600
}
```

### Q3. When would you choose MongoDB, and when not?
Subtopic: SQL Comparison

- **Good fit:** an online store where a laptop has `ram` and `cpu` but a T-shirt has `size` and `fabric`. Each product keeps its own fields, without a wide table full of NULLs.
- **Poor fit:** a bank ledger where every transfer writes a debit row and a credit row, balances must always match, and auditors run ad-hoc joins. PostgreSQL is the safer choice there.

### Q4. Map SQL terms to MongoDB terms.
Subtopic: SQL Comparison

The same report in both languages:

```sql
SELECT status, COUNT(*) AS n
FROM orders
WHERE total > 500
GROUP BY status;
```

```js
db.orders.aggregate([
  { $match: { total: { $gt: 500 } } },
  { $group: { _id: "$status", n: { $sum: 1 } } }
])
```

### Q5. What is BSON, and why not plain JSON?
Subtopic: BSON and Data Types

`{"a":1}` is 7 bytes as JSON text but 12 bytes as BSON with a 32-bit integer:

```text
4  document length
1  type tag (int32)
2  field name "a" + null terminator
4  value 1
1  end of document
--
12 bytes
```

BSON is larger here, but the server knows the type and can jump over the value without parsing text.

### Q6. What is `_id`? Can you change it?
Subtopic: Document IDs

Trying to change `_id` in place fails, so copy the document and remove the original:

```js
db.users.updateOne({ _id: 1 }, { $set: { _id: 2 } })
// MongoServerError: ... would modify the immutable field '_id'

const doc = db.users.findOne({ _id: 1 })
db.users.insertOne({ ...doc, _id: 2 })
db.users.deleteOne({ _id: 1 })
```

If the collection has another unique index, such as on `email`, the insert fails until the old document is gone, so delete first inside a transaction.

### Q7. What is the structure of an ObjectId?
Subtopic: Document IDs

### Q8. What is the maximum document size, and why?
Subtopic: BSON and Data Types

16 MB is 16,777,216 bytes. If a post embeds comments of about 200 bytes each, it runs out of room near 83,000 comments, and it becomes slow long before that. Check the largest documents with `$bsonSize`:

```js
db.posts.aggregate([
  { $project: { bytes: { $bsonSize: "$$ROOT" } } },
  { $sort: { bytes: -1 } },
  { $limit: 5 }
])
```

### Q9. Is MongoDB schemaless?
Subtopic: Core Concepts

MongoDB accepts both documents below, but the adult filter silently misses Ravi, because a string never matches a numeric range:

```js
db.users.insertMany([
  { name: "Asha", age: 28 },
  { name: "Ravi", age: "28" }
])
db.users.find({ age: { $gte: 18 } }) // returns only Asha
```

The schema still exists; it just lives in the application unless you add validation.

### Q10. Which data types does MongoDB support?
Subtopic: BSON and Data Types

Doubles drift, while `Decimal128` stays exact:

```js
0.1 + 0.2 // 0.30000000000000004

db.wallets.insertOne({ _id: 1, balance: Decimal128("0.10") })
db.wallets.updateOne({ _id: 1 }, { $inc: { balance: Decimal128("0.20") } })
db.wallets.findOne({ _id: 1 }).balance // Decimal128("0.30")
```

### Q11. How are dates stored?
Subtopic: BSON and Data Types

A meeting at 09:00 in India is stored as 03:30 UTC. Keep the zone separately so you can display it as entered:

```js
db.meetings.insertOne({
  startsAt: new Date("2026-01-15T09:00:00+05:30"),
  timeZone: "Asia/Kolkata"
})
db.meetings.findOne().startsAt // ISODate("2026-01-15T03:30:00.000Z")
```

### Q12. When are databases and collections created?
Subtopic: Collection Types

Lazy creation means a typo does not raise an error; it quietly creates a second collection:

```js
db.users.insertOne({ name: "Asha" })
db.user.insertOne({ name: "Ravi" }) // typo, still succeeds
db.getCollectionNames() // [ "users", "user" ] (order may vary)
```

### Q13. What is a capped collection?
Subtopic: Collection Types

With a limit of three documents, the fourth insert pushes out the first:

```js
db.createCollection("recent", { capped: true, size: 4096, max: 3 })
db.recent.insertMany([{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }])
db.recent.find({}, { _id: 0 }) // { n: 2 }, { n: 3 }, { n: 4 }
```

### Q14. How does MongoDB relate to the CAP theorem?
Subtopic: Core Concepts

A five-member replica set has three nodes in Mumbai and two in Delhi, and the primary is in Delhi. When the link between the cities breaks, the Delhi primary sees only two of five members and steps down. Mumbai has three of five, elects a new primary and keeps accepting writes. Clients that can reach only Delhi cannot write, but they can still read possibly stale data with `secondaryPreferred`.

### Q15. Show the basic CRUD operations.
Subtopic: Write Operations

The returned counts tell you what really happened, so check them instead of assuming success:

```js
const r = db.users.updateOne({ name: "Nobody" }, { $set: { age: 40 } })
r.matchedCount  // 0: no error, but nothing was updated

const d = db.users.deleteMany({ archived: true })
d.deletedCount  // number of documents removed
```

### Q16. `updateOne` vs `replaceOne`?
Subtopic: Write Operations

Start each time from `{ _id: 1, name: "Ravi", age: 30, city: "Pune" }`:

```js
db.users.updateOne({ _id: 1 }, { $set: { age: 31 } })
// { _id: 1, name: "Ravi", age: 31, city: "Pune" }

db.users.replaceOne({ _id: 1 }, { name: "Ravi", age: 31 })
// { _id: 1, name: "Ravi", age: 31 }   city is gone
```

### Q17. `find()` vs `findOne()`?
Subtopic: Reading Results

A common bug is testing the cursor itself, which is an object and always truthy, even with no matches:

```js
if (db.users.find({ email: "x@example.com" })) {
  print("always printed")
}
if (db.users.findOne({ email: "x@example.com" }) !== null) {
  print("printed only when the user exists")
}
```

### Q18. What is a cursor?
Subtopic: Reading Results

With the Node.js driver, iterate the cursor so only one batch is in memory at a time:

```js
const cursor = db.collection("orders")
  .find({ status: "PAID" })
  .batchSize(500)

for await (const order of cursor) {
  await exportOrder(order)
}
```

The driver sends one `find` and then `getMore` commands, each returning up to 500 documents.

### Q19. List the common query operators.
Subtopic: Query Operators

Phones or tablets under 20,000 that have a rating and carry both tags:

```js
db.products.find({
  category: { $in: ["phone", "tablet"] },
  price: { $lt: 20000 },
  rating: { $exists: true },
  tags: { $all: ["5g", "dual-sim"] }
})
```

Conditions on different fields are combined with an implicit AND, so `$and` is not needed here.

### Q20. List the common update operators.
Subtopic: Update Operators

Several operators can run in one atomic update:

```js
// before: { _id: 1, stock: 10, price: 90, tags: ["new"], tmp: true }
db.products.updateOne({ _id: 1 }, {
  $inc: { stock: -1 },
  $min: { price: 80 },
  $push: { tags: "sale" },
  $unset: { tmp: "" }
})
// after:  { _id: 1, stock: 9, price: 80, tags: ["new", "sale"] }
```

### Q21. What is an upsert?
Subtopic: Update Operators

### Q22. Why is `$elemMatch` needed?
Subtopic: Array Operations

### Q23. `$push` vs `$addToSet`?
Subtopic: Array Operations

```js
// { _id: 1, tags: ["db"], sizes: [{ w: 1, h: 2 }] }
db.p.updateOne({ _id: 1 }, { $push: { tags: "db" } })
// tags: ["db", "db"]

db.p.updateOne({ _id: 1 }, { $addToSet: { tags: "db" } })
// matchedCount: 1, modifiedCount: 0

db.p.updateOne({ _id: 1 }, { $addToSet: { sizes: { h: 2, w: 1 } } })
// added: same values, but the field order differs
```

### Q24. How do you update elements inside an array?
Subtopic: Array Operations

Starting each time from `items: [{ sku: "A1", qty: 2 }, { sku: "B2", qty: 7 }]`, the three updates give:

```text
$     A1 qty 5, B2 qty 7        only the matched element
$[]   A1 qty 3, B2 qty 8        every element
$[x]  A1 gets status "LOW"      B2 is untouched, 7 is not < 3
```

### Q25. How do you query nested documents?
Subtopic: Query Operators

For the stored document `{ address: { city: "Pune", pin: "411001" } }`:

```js
db.users.find({ "address.city": "Pune" })                       // match
db.users.find({ address: { city: "Pune" } })                    // no match, pin is missing
db.users.find({ address: { pin: "411001", city: "Pune" } })     // no match, wrong order
db.users.find({ address: { city: "Pune", pin: "411001" } })     // match
```

### Q26. `null` vs missing field: how do queries behave?
Subtopic: Query Operators

With three users, A `{ email: null }`, B with no `email` field, and C `{ email: "c@example.com" }`:

```text
{ email: null }                 -> A, B
{ email: { $exists: false } }   -> B
{ email: { $type: "null" } }    -> A
{ email: { $ne: null } }        -> C
```

### Q27. `$in` vs `$or`?
Subtopic: Query Operators

```js
// Same field: one index on { status: 1 } is enough
db.orders.find({ status: { $in: ["PAID", "SHIPPED"] } })

// Different fields: login by email or phone needs both indexes
db.users.createIndex({ email: 1 })
db.users.createIndex({ phone: 1 })
db.users.find({ $or: [{ email: "a@example.com" }, { phone: "5550100" }] })
```

Without the `phone` index, the last query becomes a collection scan even though `email` is indexed.

### Q28. What is projection?
Subtopic: Reading Results

```js
db.users.find({}, { name: 1, email: 1, _id: 0 }) // only name and email
db.users.find({}, { passwordHash: 0 })           // everything except the hash
db.users.find({}, { name: 1, passwordHash: 0 })  // error: mixes both styles
```

Prefer the inclusion form for API responses: a sensitive field added later is then not returned by accident.

### Q29. How do you paginate? Why is `skip` a problem?
Subtopic: Reading Results

### Q30. `countDocuments()` vs `estimatedDocumentCount()`?
Subtopic: Reading Results

An admin page shows "about 12 million orders" and "PAID orders today". Use the metadata count for the first and a filtered, indexed count for the second:

```js
db.orders.estimatedDocumentCount()

db.orders.createIndex({ status: 1, createdAt: 1 })
db.orders.countDocuments({
  status: "PAID",
  createdAt: { $gte: ISODate("2026-01-15T00:00:00Z") }
})
```

### Q31. What is `bulkWrite`? Ordered vs unordered?
Subtopic: Write Operations

Insert five documents where the third repeats an existing `_id`:

```js
const ops = [1, 2, 2, 3, 4].map(n => ({ insertOne: { document: { _id: n } } }))
db.t.bulkWrite(ops)                     // ordered: only 1 and 2 are stored
db.t.bulkWrite(ops, { ordered: false }) // on an empty collection: 1, 2, 3, 4 are stored
```

Both calls report the duplicate key error, but the unordered one still completes the remaining work.

### Q32. `findOneAndUpdate` vs `updateOne`?
Subtopic: Write Operations

Starting from `{ _id: "home", views: 10 }`:

```js
db.pages.updateOne({ _id: "home" }, { $inc: { views: 1 } })
// counts only: matchedCount 1, modifiedCount 1

db.pages.findOneAndUpdate({ _id: "home" }, { $inc: { views: 1 } })
// { _id: "home", views: 11 }   default: the document BEFORE this change

db.pages.findOneAndUpdate({ _id: "home" }, { $inc: { views: 1 } }, { returnDocument: "after" })
// { _id: "home", views: 13 }
```

### Q33. What is the main principle of MongoDB schema design?
Subtopic: Design Principles

A product page always shows the name, price, images and average rating, so those belong in one `products` document and load with one query. The full review list is opened by few visitors and has its own paging, so it goes in a separate `reviews` collection.

### Q34. Embedding vs referencing?
Subtopic: Relationships

### Q35. How do you model one-to-one, one-to-many and many-to-many?
Subtopic: Relationships

Many-to-many with attributes, using a junction collection indexed for both directions:

```js
db.enrollments.insertOne({ studentId: 1, courseId: "db101", grade: "A" })
db.enrollments.createIndex({ studentId: 1, courseId: 1 }, { unique: true })
db.enrollments.createIndex({ courseId: 1 })

db.enrollments.find({ studentId: 1 })       // courses of one student
db.enrollments.find({ courseId: "db101" })  // students in one course
```

### Q36. What is the unbounded array anti-pattern?
Subtopic: Design Patterns

50,000 comments of 300 bytes are 15,000,000 bytes, close to the 16,777,216-byte limit, and every read of the post loads them all. Keep only the newest 20 in the post and store the full list elsewhere:

```js
const comment = { user: "Asha", text: "Nice!", at: new Date() }
db.comments.insertOne({ postId: 1, ...comment })
db.posts.updateOne(
  { _id: 1 },
  { $push: { latest: { $each: [comment], $slice: -20 } } }
)
```

### Q37. Is denormalization good?
Subtopic: Design Principles

- **Good copy:** an order stores `{ sku: "A1", name: "Mug", price: 499 }`. When the price later becomes 599, the old invoice must still say 499.
- **Costly copy:** each post stores its author's display name. When an author with 10,000 posts changes that name, you must update 10,000 documents:

```js
db.posts.updateMany({ "author.id": 7 }, { $set: { "author.name": "Asha R." } })
```

### Q38. Explain the common schema design patterns.
Subtopic: Design Patterns

**Bucket:** a sensor sending one reading per minute creates 1,440 documents a day. Grouped by hour, that is 24 documents with 60 readings each.

**Computed:** with 4 ratings averaging 4.0 (sum 16), a new 5-star rating makes the sum 21 and the average 21 / 5 = 4.2. Storing the sum and count avoids re-reading all reviews:

```js
db.products.updateOne({ _id: 1 }, { $inc: { ratingSum: 5, ratingCount: 1 } })
```

### Q39. How do you enforce a schema?
Subtopic: Validation and Migration

With that validator in place:

```js
db.users.insertOne({ email: "a@example.com" })
// MongoServerError: Document failed validation   (createdAt is missing)

db.users.insertOne({ email: "a@example.com", createdAt: new Date(), age: 28.5 })
// fails too: 28.5 is a double, not an int

db.users.insertOne({ email: "a@example.com", createdAt: new Date(), age: 28 })
// accepted
```

The error has code 121, and its `errInfo` field explains which rule failed.

### Q40. How do you handle schema migrations without downtime?
Subtopic: Validation and Migration

Changing a single `phone` string into a `phones` array, one batch at a time:

```js
const filter = { schemaVersion: { $exists: false }, phone: { $exists: true } }
const ids = db.users.find(filter, { _id: 1 }).limit(1000).toArray().map(u => u._id)

db.users.updateMany(
  { _id: { $in: ids }, ...filter },
  [{ $set: { phones: ["$phone"], schemaVersion: 2 } }]
)
```

Repeat until `ids` is empty. Running it twice is safe, because migrated documents no longer match the filter. The old `phone` field is removed only in the last step.

### Q41. Does MongoDB support foreign keys?
Subtopic: Relationships

Deleting a customer leaves their orders behind without any error. A periodic job can find such orphans:

```js
db.orders.aggregate([
  { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "c" } },
  { $match: { c: { $size: 0 } } },
  { $project: { customerId: 1 } }
])
```

### Q42. How do you model a tree or hierarchy?
Subtopic: Relationships

One category document that supports two of the approaches:

```js
db.categories.insertOne({
  _id: "android",
  ancestors: ["electronics", "phones"],
  path: "/electronics/phones/android/"
})
db.categories.createIndex({ ancestors: 1 })
db.categories.createIndex({ path: 1 })

// everything under phones
db.categories.find({ ancestors: "phones" })
db.categories.find({ path: /^\/electronics\/phones\// })
```

Moving "phones" under another parent means rewriting these fields on every descendant.

### Q43. How would you model a product catalog with varying attributes?
Subtopic: Design Patterns

### Q44. Is it fine to have many collections, such as one per customer?
Subtopic: Design Principles

With 5,000 tenants, 10 collections each and 4 indexes per collection (including `_id`), WiredTiger manages 5,000 x 10 x (1 + 4) = 250,000 files. Shared collections need only 10 x 5 = 50, and every query starts with the tenant:

```js
db.orders.createIndex({ tenantId: 1, createdAt: -1 })
db.orders.find({ tenantId: "t42" }).sort({ createdAt: -1 }).limit(20)
```

### Q45. How do you implement soft delete?
Subtopic: Design Patterns

A partial unique index lets a person sign up again with the same email after their old account was soft-deleted:

```js
db.users.createIndex(
  { email: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } }
)

db.users.updateOne({ _id: 1 }, { $set: { deletedAt: new Date() } })
db.users.find({ email: "a@example.com", deletedAt: null }) // active only
```

### Q46. What is an index, and what does it cost?
Subtopic: Index Management

Looking up one user by email among 1,000,000 documents:

```text
without index   totalDocsExamined: 1000000   COLLSCAN
{ email: 1 }    totalDocsExamined: 1         IXSCAN + FETCH
```

The price is paid on writes: with five secondary indexes, one insert updates the collection, the `_id` index and up to five more indexes.

### Q47. What types of index exist?
Subtopic: Index Types

```js
db.articles.createIndex({ title: "text" })
db.stores.createIndex({ location: "2dsphere" })
db.events.createIndex({ deviceId: "hashed" })
db.products.createIndex({ "specs.$**": 1 })     // wildcard: any field under specs

// case-insensitive unique email
db.users.createIndex(
  { email: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
)
```

### Q48. What is a compound index and the prefix rule?
Subtopic: Compound Indexes

With the index `{ city: 1, status: 1, createdAt: 1 }`:

```text
{ city }                      uses the index
{ city, status }              uses the index
{ city, createdAt }           uses city to narrow the scan; createdAt is
                              only checked on the keys found
{ status }                    cannot use the prefix, usually a COLLSCAN
```

It works like a phone book sorted by last name and then first name: finding everyone called "Asha" by first name means reading the whole book.

### Q49. What is the ESR rule?
Subtopic: Compound Indexes

### Q50. Does the order of fields in the query filter matter?
Subtopic: Compound Indexes

With the index `{ status: 1, customerId: 1 }`, both filters produce the same plan:

```js
db.orders.find({ status: "PAID", customerId: 7 })
db.orders.find({ customerId: 7, status: "PAID" })
```

The sort is different. `sort({ status: 1, customerId: 1 })` can read the index in order, while `sort({ customerId: 1, status: 1 })` without a filter needs an in-memory sort.

### Q51. Does ascending vs descending matter?
Subtopic: Compound Indexes

A leaderboard shows the highest score first, with ties ordered by name:

```js
db.scores.createIndex({ score: -1, name: 1 })

db.scores.find().sort({ score: -1, name: 1 })  // index order
db.scores.find().sort({ score: 1, name: -1 })  // same index, read backwards
db.scores.find().sort({ score: -1, name: -1 }) // blocking SORT stage
```

### Q52. What is a covered query?
Subtopic: Query Plans

### Q53. How do you read `explain()`?
Subtopic: Query Plans

Two results for the same query, before and after adding an index:

```text
                     before     after
stage                COLLSCAN   IXSCAN + FETCH
nReturned            12         12
totalKeysExamined    0          12
totalDocsExamined    500000     12
```

Before, the server read 500,000 documents to return 12. After, every key and document it touched was part of the answer, which is the ideal 1:1 ratio.

### Q54. Partial vs sparse index?
Subtopic: Index Types

### Q55. How does a unique index treat missing fields?
Subtopic: Index Types

```js
db.users.createIndex({ email: 1 }, { unique: true })
db.users.insertOne({ name: "Asha" }) // ok, email indexed as null
db.users.insertOne({ name: "Ravi" }) // fails
```

```text
E11000 duplicate key error collection: shop.users index: email_1 dup key: { email: null }
```

The error surprises people because neither document contains an email.

### Q56. What is a TTL index?
Subtopic: Index Types

### Q57. What is a multikey index and its main limitation?
Subtopic: Index Types

```js
db.products.createIndex({ tags: 1, sizes: 1 })

db.products.insertOne({ tags: ["a", "b", "c"], sizes: "M" }) // ok, 3 index entries
db.products.insertOne({ tags: "a", sizes: ["S", "M"] })      // ok, 2 index entries
db.products.insertOne({ tags: ["a", "b"], sizes: ["S", "M"] })
// MongoServerError: cannot index parallel arrays
```

### Q58. How does regex use indexes?
Subtopic: Query Plans

For an index on `sku`, `/^abc/` becomes the range `["abc", "abd")`, so only matching keys are read. Case-insensitive equality works with a collation index, as long as the query uses the same collation:

```js
const ci = { locale: "en", strength: 2 }
db.users.createIndex({ username: 1 }, { collation: ci })
db.users.find({ username: "ASHA" }).collation(ci) // finds "asha", uses the index
```

### Q59. Why might MongoDB not use your index?
Subtopic: Query Plans

`email` is indexed, but this search still scans the whole collection because one clause is not:

```js
db.users.find({ $or: [{ email: "a@example.com" }, { nickname: "asha" }] })
// winning plan: COLLSCAN

db.users.createIndex({ nickname: 1 })
// winning plan: OR over two IXSCAN stages
```

### Q60. How does the query planner choose an index?
Subtopic: Query Plans

The query is `{ status: "PAID", customerId: 7 }`, with separate indexes on both fields. 400,000 orders are PAID, but customer 7 has only 15 orders. In the trial, the `customerId` plan finishes after 15 documents, so it wins and is cached.

```js
db.orders.find({ status: "PAID", customerId: 7 }).explain().queryPlanner.winningPlan
db.orders.getPlanCache().list()   // cached plans by query shape
db.orders.getPlanCache().clear()  // forget them
```

### Q61. How do you create and remove indexes safely in production?
Subtopic: Index Management

### Q62. How many indexes can a collection have?
Subtopic: Index Management

Three indexes that can often be reduced to one, because the first two are prefixes of the third:

```text
{ customerId: 1 }                              redundant
{ customerId: 1, status: 1 }                   redundant
{ customerId: 1, status: 1, createdAt: -1 }    keep
```

`db.orders.getIndexes().length` shows the current count. The automatic `_id` index is included in the limit of 64.

### Q63. What is the aggregation pipeline?
Subtopic: Pipeline Basics

### Q64. List the important stages.
Subtopic: Pipeline Basics

The three best-selling products, combining five stages:

```js
db.orders.aggregate([
  { $match: { status: "PAID" } },
  { $unwind: "$items" },
  { $group: { _id: "$items.sku", sold: { $sum: "$items.qty" } } },
  { $sort: { sold: -1 } },
  { $limit: 3 }
])
```

```text
{ _id: 'A1', sold: 340 }
{ _id: 'C7', sold: 215 }
{ _id: 'B2', sold: 98 }
```

### Q65. `find()` vs `aggregate()`?
Subtopic: Pipeline Basics

"Show the customer's last 10 orders" is a `find()`. "How much did the customer spend per month?" needs `aggregate()`:

```js
db.orders.find({ customerId: 7 }).sort({ createdAt: -1 }).limit(10)

db.orders.aggregate([
  { $match: { customerId: 7 } },
  { $group: {
      _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
      spent: { $sum: "$total" }
  } }
])
```

### Q66. How does `$lookup` work, and what are its costs?
Subtopic: Joins and Arrays

Order 1 belongs to customer 7. Order 2 points to a deleted customer:

```text
after $lookup
{ _id: 1, customerId: 7, customer: [ { _id: 7, name: 'Asha' } ] }
{ _id: 2, customerId: 9, customer: [] }

after $unwind with preserveNullAndEmptyArrays
{ _id: 1, customerId: 7, customer: { _id: 7, name: 'Asha' } }
{ _id: 2, customerId: 9 }
```

Without `preserveNullAndEmptyArrays`, order 2 would vanish from the report.

### Q67. What does `$unwind` do? What is the common pitfall?
Subtopic: Joins and Arrays

An order has `amount: 100` and three items. After `$unwind` there are three copies of the order, so summing `amount` gives 300 instead of 100:

```js
db.orders.aggregate([
  { $unwind: "$items" },
  { $group: { _id: null, revenue: { $sum: "$amount" } } } // wrong: 300
])
```

Sum a per-item value such as `$items.price` times `$items.qty` instead, or compute the total before unwinding.

### Q68. How do you optimize a pipeline?
Subtopic: Pipeline Performance

Computing each order's total without `$unwind` and `$group`:

```js
db.orders.aggregate([
  { $match: { status: "PAID" } },
  { $set: { total: { $sum: { $map: {
      input: "$items",
      as: "i",
      in: { $multiply: ["$$i.qty", "$$i.price"] }
  } } } } }
])
```

Each document is handled on its own, so there is no blocking stage and nothing to hold in memory.

### Q69. What are the memory limits?
Subtopic: Pipeline Performance

Sorting 2,000,000 documents of 500 bytes means about 1 GB of data, ten times the 100 MB limit, so the sort spills to disk. Two fixes:

- An index on the sort field, so no blocking sort is needed.
- `$sort` directly followed by `{ $limit: 10 }`, because the server then only keeps the best 10 documents in memory.

### Q70. `$group` accumulators? `$push` vs `$addToSet`?
Subtopic: Grouping and Windows

Customer 7 bought a pen, a pen and a book, in that order:

```js
db.purchases.aggregate([
  { $sort: { date: 1 } },
  { $group: {
      _id: "$customerId",
      all: { $push: "$item" },        // ["pen", "pen", "book"]
      unique: { $addToSet: "$item" }, // ["book", "pen"], any order
      firstItem: { $first: "$item" }, // "pen"
      n: { $sum: 1 }                  // 3
  } }
])
```

### Q71. What is `$facet`? What is the drawback?
Subtopic: Grouping and Windows

### Q72. `$out` vs `$merge`?
Subtopic: Views and Output

A nightly job that updates only one day's totals and leaves earlier days alone:

```js
db.orders.aggregate([
  { $match: { day: "2026-01-15" } },
  { $group: { _id: "$day", revenue: { $sum: "$total" } } },
  { $merge: { into: "dailyRevenue", on: "_id", whenMatched: "replace", whenNotMatched: "insert" } }
])
```

With `{ $out: "dailyRevenue" }` the collection would afterwards contain only 2026-01-15. The `$merge` job is also safe to run twice.

### Q73. View vs on-demand materialized view?
Subtopic: Views and Output

```js
// View: always current, computed on every read
db.createView("activeUsers", "users", [
  { $match: { active: true } },
  { $project: { passwordHash: 0 } }
])
db.activeUsers.find({ city: "Pune" })
```

Hiding `passwordHash` from analysts suits a view. A sales dashboard opened 1,000 times an hour over millions of orders suits a materialized view refreshed every 10 minutes: the pipeline runs 6 times an hour instead of 1,000.

### Q74. What are window functions?
Subtopic: Grouping and Windows

### Q75. Aggregation vs MapReduce?
Subtopic: Pipeline Basics

The same total per customer in both styles:

```js
// Deprecated
db.orders.mapReduce(
  function () { emit(this.customerId, this.amount) },
  function (key, values) { return Array.sum(values) },
  { out: "totals" }
)

// Preferred
db.orders.aggregate([
  { $group: { _id: "$customerId", total: { $sum: "$amount" } } },
  { $out: "totals" }
])
```

### Q76. Is MongoDB ACID compliant?
Subtopic: Atomicity and Retries

Adding an item and updating the total in one order document needs no transaction, because it is a single-document write. Other clients see both changes or neither:

```js
db.orders.updateOne({ _id: 501 }, {
  $push: { items: { sku: "C7", price: 150 } },
  $inc: { total: 150 }
})
```

Moving money between two account documents does need one.

### Q77. How do you write a transaction?
Subtopic: Multi-Document Transactions

If account A holds only 50, the first update matches nothing, the callback throws, and neither balance changes. The classic mistake is using the normal `db` handle inside the callback:

```js
session.withTransaction(() => {
  const accounts = session.getDatabase("bank").accounts
  accounts.updateOne({ _id: "A" }, { $inc: { balance: -100 } })
  db.audit.insertOne({ note: "debit A" }) // no session: stays even if we abort
})
```

### Q78. What are the limits and costs of transactions?
Subtopic: Multi-Document Transactions

Two transactions update the same stock document. The second one gets a `WriteConflict` error (code 112) with the label `TransientTransactionError`, and `withTransaction` runs its callback again.

If hundreds of buyers do this at once, most of the work is retries. A single conditional update, `{ sku: "A1", stock: { $gte: 1 } }` with `$inc: { stock: -1 }`, avoids the transaction entirely.

### Q79. What is write concern?
Subtopic: Read and Write Concern

In a three-member replica set, `"majority"` means two members. If both secondaries are down when this runs, it reports a write concern error after five seconds, yet the document is already on the primary:

```js
db.orders.insertOne(
  { _id: 501, total: 600 },
  { writeConcern: { w: "majority", wtimeout: 5000 } }
)
```

Blindly inserting again with a new `_id` would create a duplicate order. Retry with the same `_id`, or check first.

### Q80. What is read concern?
Subtopic: Read and Write Concern

An order is written to the primary with `w: 1`, and the primary crashes before replicating it. A `local` read just before the crash shows the order, which then disappears after failover. A `majority` read would never have shown it:

```js
db.orders.find({ _id: 501 }).readConcern("majority")
```

### Q81. What is read preference?
Subtopic: Read and Write Concern

Send a heavy monthly report to a secondary, but keep the checkout page on the primary:

```js
db.orders.find({ month: "2026-01" }).readPref("secondary")
```

For a whole application, set it in the connection string. Here secondaries lagging more than about 120 seconds are skipped:

```text
mongodb://db1.example.com,db2.example.com/shop?replicaSet=rs0&readPreference=secondaryPreferred&maxStalenessSeconds=120
```

### Q82. How do you guarantee read-your-own-writes?
Subtopic: Read and Write Concern

A user changes their name and the next page still shows the old one, because the read went to a lagging secondary. With the Node.js driver:

```js
const session = client.startSession({ causalConsistency: true })
const users = client.db("app").collection("users", {
  readConcern: { level: "majority" },
  writeConcern: { w: "majority" },
  readPreference: "secondary"
})
await users.updateOne({ _id: 1 }, { $set: { name: "Asha R." } }, { session })
await users.findOne({ _id: 1 }, { session }) // waits until the secondary has the write
await session.endSession()
```

### Q83. How does MongoDB handle concurrency?
Subtopic: Concurrency Control

A page has `views: 10`. Two clients send `{ $inc: { views: 1 } }` at the same moment. One write commits first, the other detects the conflict and is retried by the server on the new value, so the result is 12 and neither client sees an error. A report reading the page meanwhile is not blocked; it sees the last committed value. Updates to two different pages do not conflict at all.

### Q84. How do you prevent lost updates?
Subtopic: Concurrency Control

### Q85. Optimistic vs pessimistic locking in MongoDB?
Subtopic: Concurrency Control

A pessimistic-style lock that expires after 30 seconds, so a crashed worker cannot hold it forever:

```js
const now = new Date()
const doc = db.docs.findOneAndUpdate(
  { _id: 1, $or: [{ lock: null }, { "lock.until": { $lt: now } }] },
  { $set: { lock: { owner: "w1", until: new Date(now.getTime() + 30000) } } },
  { returnDocument: "after" }
)
// null means someone else holds the lock
```

To release it, match the owner: `{ _id: 1, "lock.owner": "w1" }` with `$unset: { lock: "" }`.

### Q86. What are retryable writes and reads?
Subtopic: Atomicity and Retries

The driver sends `$inc: { balance: 100 }`, the server applies it, and the connection drops before the reply. The driver resends the command with the same transaction number, and the server recognizes it and returns the original result, so the balance rises by 100, not 200.

If the user instead clicks "Pay" twice, those are two separate operations, and both are applied. Only an idempotency key protects against that.

### Q87. How do you generate auto-increment IDs?
Subtopic: Atomicity and Retries

Turning the counter into a readable invoice number:

```js
const { seq } = db.counters.findOneAndUpdate(
  { _id: "invoice-2026" },
  { $inc: { seq: 1 } },
  { upsert: true, returnDocument: "after" }
)
const invoiceNo = "INV-2026-" + String(seq).padStart(5, "0")
// seq 42 -> "INV-2026-00042"
```

If the application crashes right after this, number 42 is never used and the next invoice is 00043.

### Q88. What is a replica set?
Subtopic: Replica Set Basics

```js
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "db1.example.com:27017" },
    { _id: 1, host: "db2.example.com:27017" },
    { _id: 2, host: "db3.example.com:27017" }
  ]
})
rs.status().members.map(m => m.stateStr)
// [ "PRIMARY", "SECONDARY", "SECONDARY" ]
```

### Q89. How does replication work?
Subtopic: Oplog and Lag

A page has `views: 5` and a client runs `$inc: { views: 1 }`. Since MongoDB 5.0 the oplog entry looks roughly like this, holding the result rather than the increment:

```text
{ op: 'u', ns: 'shop.pages', o2: { _id: 'home' },
  o: { '$v': 2, diff: { u: { views: 6 } } } }
```

If a secondary applies it twice after a restart, `views` is still 6.

### Q90. What is the oplog, and what if it is too small?
Subtopic: Oplog and Lag

A 50 GB oplog that fills at 2 GB per hour covers 25 hours. A secondary that is down for a 30-hour weekend repair cannot catch up and needs an initial sync. Check the window and enlarge it (size in MB) on each member:

```js
rs.printReplicationInfo()
db.adminCommand({ replSetResizeOplog: 1, size: Double(102400) }) // 100 GB
```

At the same write rate, 100 GB covers about 50 hours.

### Q91. What happens when the primary fails?
Subtopic: Elections and Failover

```text
00 s  primary db1 loses power
10 s  secondaries pass electionTimeoutMillis (10000)
11 s  db2 asks for votes, gets 2 of 3
12 s  db2 is primary, drivers discover it and writes resume
```

The driver can only do this if it knows the set, so list several members:

```text
mongodb://db1.example.com,db2.example.com,db3.example.com/shop?replicaSet=rs0&retryWrites=true
```

### Q92. Why use an odd number of members?
Subtopic: Elections and Failover

```text
voting members   majority needed   failures tolerated
3                2                 1
4                3                 1
5                3                 2
6                4                 2
7                4                 3
```

A set split evenly across two data centers, 2 + 2, is even worse: if the link breaks, neither side has 3 votes and there is no primary at all.

### Q93. What is an arbiter? Is it recommended?
Subtopic: Replica Set Basics

In a primary-secondary-arbiter set, the secondary's disk fails. The primary and arbiter still have two of three votes, so the primary stays up. But a write with `w: "majority"` needs two members that store data, and only one is left, so it waits until the secondary returns or `wtimeout` expires. With a third data-bearing member, the same failure would go unnoticed by the application.

### Q94. What are priority 0, hidden and delayed members?
Subtopic: Replica Set Basics

Making the third member a hidden copy that stays one hour behind (option name for 5.0+):

```js
const cfg = rs.conf()
cfg.members[2].priority = 0
cfg.members[2].hidden = true
cfg.members[2].secondaryDelaySecs = 3600
rs.reconfig(cfg)
```

If someone drops a collection at 14:00 and you notice at 14:20, this member still has the data until 15:00.

### Q95. What is replication lag, and how do you fix it?
Subtopic: Oplog and Lag

```text
source: db2.example.com:27017
{
  syncedTo: 'Mon Jan 12 2026 10:15:00 GMT+0000 (Coordinated Universal Time)',
  replLag: '95 secs (0.03 hrs) behind the primary '
}
```

If the lag starts exactly when a nightly job deletes 5 million documents, split the job into batches of about 1,000 with a short pause and `writeConcern: { w: "majority" }`, so each batch waits for a secondary before the next begins.

### Q96. What is a rollback?
Subtopic: Elections and Failover

A primary accepts orders 101 to 105 with `w: 1`, and only 101 to 103 reach a secondary before the network fails. That secondary becomes primary. When the old primary rejoins, it removes 104 and 105 and saves them to files in its `rollback` directory. Two customers got a confirmation for orders that no longer exist. With `w: "majority"`, the server would not have confirmed 104 and 105.

### Q97. Replication vs sharding?
Subtopic: Replica Set Basics

6 TB of data on 3 shards with 3 members each:

```text
each shard holds       2 TB of different data   (sharding)
each shard keeps       3 copies of its 2 TB     (replication)
data-bearing servers   3 x 3 = 9
total stored           6 TB x 3 = 18 TB
```

Losing one server loses no data. Losing a whole shard makes a third of the data unavailable.

### Q98. What is sharding and when do you need it?
Subtopic: Cluster Architecture

An application has 8 TB of data, and the part it reads all day is about 600 GB. The largest server on offer has 256 GB of RAM. Indexes are already tuned and old data is archived, yet reads keep hitting the disk. Spreading the collection over four shards leaves about 150 GB of hot data per shard, which such a server can hold much better.

If the active data were 40 GB, a bigger server or a better index would be the right answer.

### Q99. What are the components of a sharded cluster?
Subtopic: Cluster Architecture

The application connects to the routers only, never to a shard directly:

```text
app -> mongos1 / mongos2 -> shard A (3 members)
            |            -> shard B (3 members)
            v
     config servers (3 members)
```

```text
mongodb://mongos1.example.com:27017,mongos2.example.com:27017/shop
```

From a `mongos`, `sh.status()` lists the shards and how each collection is distributed.

### Q100. What makes a good shard key?
Subtopic: Shard Keys

Candidates for an `orders` collection that is mostly queried by customer:

```text
{ status: 1 }                   bad: about 5 distinct values
{ createdAt: 1 }                bad: always increasing, one hot shard
{ customerId: 1 }               fair: but one huge customer cannot be split
{ customerId: 1, orderId: 1 }   good: targeted reads, large customers can split
```

### Q101. Ranged vs hashed sharding?
Subtopic: Shard Keys

```js
sh.shardCollection("app.readings", { deviceId: 1, ts: 1 })
sh.shardCollection("app.sessions", { userId: "hashed" })
```

"Readings of device 9 from Monday to Friday" reads neighbouring values on one or a few shards. Sessions are always fetched by exact `userId`, so hashing costs nothing there. But a range such as `userId` between 100 and 200 on `sessions` must ask every shard.

### Q102. What is a hotspot?
Subtopic: Shard Keys

A collection sharded on `{ createdAt: 1 }` has three shards and receives 9,000 inserts per second:

```text
{ createdAt: 1 }                shard A 0      shard B 0      shard C 9000
{ deviceId: 1, createdAt: 1 }   shard A ~3000  shard B ~3000  shard C ~3000
```

In the first case, you pay for three shards and get the write capacity of one. The second layout assumes many devices with similar activity.

### Q103. Targeted vs scatter-gather queries?
Subtopic: Cluster Architecture

For a collection sharded on `{ tenantId: 1, orderId: 1 }`:

```js
db.orders.find({ tenantId: "t42", orderId: 9 }) // one shard
db.orders.find({ tenantId: "t42" })             // prefix: usually one shard
db.orders.find({ orderId: 9 })                  // no prefix: all shards
```

In `explain()`, a targeted query shows the stage `SINGLE_SHARD`, while a broadcast shows `SHARD_MERGE`.

### Q104. What are chunks and the balancer?
Subtopic: Chunks and Balancing

Allow migrations only between 01:00 and 05:00, by running this on a `mongos`:

```js
db.getSiblingDB("config").settings.updateOne(
  { _id: "balancer" },
  { $set: { activeWindow: { start: "01:00", stop: "05:00" } } },
  { upsert: true }
)
sh.getBalancerState() // true when enabled
```

Since 6.0 small differences are ignored: a collection counts as balanced while its shards differ by less than three times the range size, 384 MB by default.

### Q105. What is a jumbo chunk?
Subtopic: Chunks and Balancing

A `users` collection sharded on `{ country: 1 }` puts every Indian user under the single value `"IN"`. MongoDB can only split between different key values, so that chunk grows without limit. Adding a suffix creates split points inside `"IN"`:

```js
db.users.createIndex({ country: 1, userId: 1 })
db.adminCommand({
  refineCollectionShardKey: "app.users",
  key: { country: 1, userId: 1 }
})
```

### Q106. Can you change the shard key?
Subtopic: Shard Keys

`orders` was sharded on `{ createdAt: 1 }` and all inserts hit one shard. Adding a suffix would not help, because the first field still increases, so the key must be replaced:

```js
db.adminCommand({
  reshardCollection: "shop.orders",
  key: { customerId: "hashed" }
})
```

If the key were `{ customerId: 1 }` and only a few large customers were the problem, refining it to `{ customerId: 1, orderId: 1 }` would be enough and far cheaper.

### Q107. How do unique indexes work on a sharded collection?
Subtopic: Shard Keys

For `users` sharded on `{ tenantId: 1 }`:

```js
db.users.createIndex({ email: 1 }, { unique: true })
// error: the shard key is not a prefix

db.users.createIndex({ tenantId: 1, email: 1 }, { unique: true })
// ok: unique within a tenant, the same email may exist in another tenant
```

For a globally unique email, first insert `{ _id: "a@example.com", userId: 7 }` into a separate `emails` collection. A duplicate key error means the address is taken.

### Q108. What is zone sharding?
Subtopic: Chunks and Balancing

Keeping EU users on the shard in Frankfurt, with the shard key `{ region: 1, userId: 1 }`:

```js
sh.addShardToZone("shardFrankfurt", "EU")
sh.updateZoneKeyRange(
  "app.users",
  { region: "EU", userId: MinKey() },
  { region: "EU", userId: MaxKey() },
  "EU"
)
```

The balancer then moves matching ranges to that shard. `region` must be part of the shard key for this to work.

### Q109. What is WiredTiger?
Subtopic: WiredTiger Internals

Compression can be chosen per collection. For rarely read logs, `zstd` usually saves more space than Snappy at a higher CPU cost:

```js
db.createCollection("auditLogs", {
  storageEngine: { wiredTiger: { configString: "block_compressor=zstd" } }
})

const s = db.orders.stats()
s.size        // uncompressed bytes of all documents
s.storageSize // bytes allocated on disk, usually smaller
```

### Q110. What are journaling and checkpoints?
Subtopic: WiredTiger Internals

```text
10:00:00  checkpoint written
10:00:20  order 501 written and journaled
10:00:45  server loses power
10:03:00  restart: load the 10:00:00 checkpoint,
          replay the journal, order 501 is back
```

The journal is flushed to disk every 100 ms by default, so a write acknowledged without `j: true` on a single server could still be lost if the crash comes within that short gap.

### Q111. What is the working set?
Subtopic: WiredTiger Internals

Default cache size on a server with 16 GB of RAM: 50% of (16 - 1) = 7.5 GB. On 64 GB it is 50% of 63 = 31.5 GB.

If a shop has 500 GB of orders but customers mostly open the last month, about 5 GB with its indexes, the working set fits in the 16 GB server. A report that scans the full 500 GB pushes those pages out of the cache and slows everyone.

### Q112. How do you troubleshoot a slow query?
Subtopic: Diagnosis and Monitoring

"My orders" takes 2 seconds. `explain` shows an `IXSCAN` on `{ customerId: 1 }`, then `FETCH` of 40,000 documents and an in-memory `SORT`, only to return 20. The index finds the customer but not the order. Fix:

```js
db.orders.createIndex({ customerId: 1, createdAt: -1 })
db.orders.find({ customerId: 7 }).sort({ createdAt: -1 }).limit(20)
// totalDocsExamined: 20, no SORT stage
```

### Q113. How do you use the profiler?
Subtopic: Diagnosis and Monitoring

The useful fields of a profiler entry (shortened):

```text
{ op: 'query', ns: 'shop.orders', millis: 840,
  planSummary: 'COLLSCAN',
  keysExamined: 0, docsExamined: 500000, nreturned: 12 }
```

500,000 documents read for 12 results points to a missing index. Turn the profiler off when finished:

```js
db.setProfilingLevel(0)
```

### Q114. Which monitoring tools and metrics matter?
Subtopic: Diagnosis and Monitoring

Checking how full the cache and the connection limit are:

```js
const s = db.serverStatus()
const c = s.wiredTiger.cache
const used = c["bytes currently in the cache"] / c["maximum bytes configured"]
print((used * 100).toFixed(1) + "% of cache used")
print(s.connections.current + " open, " + s.connections.available + " available")
```

About 80% cache use is normal. Usage staying near 95% or more together with rising latency means eviction cannot keep up.

### Q115. How do you find and stop a long-running operation?
Subtopic: Diagnosis and Monitoring

Listing the long operations and stopping one, then limiting the query so it cannot happen again:

```js
db.currentOp({ active: true, secs_running: { $gt: 10 } }).inprog
  .map(o => ({ opid: o.opid, ns: o.ns, secs: o.secs_running, plan: o.planSummary }))
// [ { opid: 81423, ns: "shop.orders", secs: 312, plan: "COLLSCAN" } ]

db.killOp(81423)

db.orders.find({ note: /refund/ }).maxTimeMS(5000)
// fails with "operation exceeded time limit" (code 50) after 5 s
```

### Q116. What is connection pooling?
Subtopic: Throughput Tuning

20 application instances with `maxPoolSize: 100` can open 20 x 100 = 2,000 connections. If autoscaling raises that to 60 instances, the limit becomes 6,000.

```js
// Wrong: a new client and pool on every request
app.get("/a", async (req, res) => {
  const c = await new MongoClient(uri).connect()
  res.json(await c.db("shop").collection("a").findOne())
})

// Right: one shared client, created at startup
const client = new MongoClient(uri, { maxPoolSize: 20 })
app.get("/b", async (req, res) => {
  res.json(await client.db("shop").collection("b").findOne())
})
```

### Q117. How do you make bulk inserts faster?
Subtopic: Throughput Tuning

Loading 100,000 documents one by one takes 100,000 round trips. At 1 ms each, that is 100 seconds of waiting alone. In batches of 1,000 it is 100 round trips:

```js
for (let i = 0; i < docs.length; i += 1000) {
  await products.insertMany(docs.slice(i, i + 1000), { ordered: false })
}
await products.createIndex({ category: 1, price: 1 }) // after the load
```

### Q118. Does deleting documents free disk space?
Subtopic: WiredTiger Internals

After deleting half of a 100 GB collection, the file is still about 100 GB. The free space inside it is visible here:

```js
db.logs.stats().wiredTiger["block-manager"]["file bytes available for reuse"]
db.runCommand({ compact: "logs" }) // tries to return it to the OS
```

With one collection per month, removing January is instant and frees the disk at once. This permanently deletes the data:

```js
db.logs_2026_01.drop()
```

### Q119. How do you secure a MongoDB deployment?
Subtopic: Deployment Hardening

The core settings in `mongod.conf`:

```yaml
net:
  port: 27017
  bindIp: 127.0.0.1,10.0.0.5
  tls:
    mode: requireTLS
    certificateKeyFile: /etc/ssl/mongodb.pem
security:
  authorization: enabled
```

With `bindIp: 0.0.0.0`, no `authorization` and an open firewall, anyone who finds the address could read or delete everything.

### Q120. Authentication vs authorization in MongoDB?
Subtopic: Authentication and Roles

### Q121. What is NoSQL injection and how do you prevent it?
Subtopic: Deployment Hardening

### Q122. What encryption options exist?
Subtopic: Data Protection

Which layer stops which attacker, for a stored passport number:

```text
attack                                in transit   at rest   in use
listening on the network              yes          no        yes
stealing a disk from the server       no           yes       yes
database admin runs find()            no           no        yes
```

Only in-use encryption hides the value from the administrator, because the server receives ciphertext and the key stays with the application.

### Q123. How do nodes in a cluster authenticate to each other?
Subtopic: Authentication and Roles

Create one keyfile and copy the same file to every member:

```bash
openssl rand -base64 756 > /etc/mongodb/keyfile
chmod 400 /etc/mongodb/keyfile
chown mongodb:mongodb /etc/mongodb/keyfile
```

```yaml
security:
  keyFile: /etc/mongodb/keyfile
replication:
  replSetName: rs0
```

A server without the matching key cannot join the replica set. Setting `keyFile` also turns on user authentication.

### Q124. How do you handle personal data and deletion requests?
Subtopic: Data Protection

User 7 asks for deletion. Their live documents can be removed today, but 30 daily backups still contain them, and editing backups is not practical. If their name and address were encrypted with a key that belongs only to user 7, deleting that key makes the copies in all 30 backups unreadable at once. The keys must therefore be stored and backed up separately from the data.

### Q125. What are the backup options?
Subtopic: Backup and Recovery

A dump of a whole replica set that includes the writes made during the dump, and its restore:

```bash
mongodump --uri="mongodb://db2.example.com:27017/?replicaSet=rs0" \
  --oplog --gzip --archive=/backup/2026-01-15.gz

mongorestore --uri="mongodb://restore-test.example.com:27017" \
  --oplogReplay --gzip --archive=/backup/2026-01-15.gz
```

Restoring into a test server each week, and comparing document counts, proves that the backup really works.

### Q126. `mongodump` vs `mongoexport`?
Subtopic: Backup and Recovery

```bash
# Backup: exact types, one BSON file per collection plus metadata
mongodump --db=shop --collection=orders --out=/backup

# Spreadsheet for the finance team
mongoexport --db=shop --collection=orders --type=csv \
  --fields=_id,total,createdAt --out=orders.csv
```

In the CSV, `total` is plain text. After re-importing it, a `Decimal128` amount may come back as a different number type, and the indexes are not included.

### Q127. What are RPO and RTO?
Subtopic: Backup and Recovery

Backups run nightly at 02:00 and the database is lost at 14:00. Twelve hours of orders are gone, so the achieved RPO is 12 hours. Restoring 500 GB at 250 GB per hour takes 2 hours, plus 30 minutes to verify, so the achieved RTO is 2.5 hours.

If the business accepts at most 5 minutes of loss, nightly dumps cannot meet it, and you need continuous backup with point-in-time recovery.

### Q128. How do you upgrade with minimal downtime?
Subtopic: Upgrades and Editions

Going from 7.0 to 8.0 on a three-member set: upgrade the two secondaries, step down the primary, upgrade it, and run for a while on the new binaries. Then finish on the primary:

```js
db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 })
// featureCompatibilityVersion: { version: "7.0" }

db.adminCommand({ setFeatureCompatibilityVersion: "8.0", confirm: true })
```

Until that last command, going back to the 7.0 binaries is still straightforward.

### Q129. What are change streams?
Subtopic: Streams and Storage

### Q130. What is GridFS?
Subtopic: Streams and Storage

A 10 MB file is 10,240 KB, and 10,240 / 255 = 40.2, so GridFS stores 41 chunk documents and one document in `fs.files`:

```bash
mongofiles --db=media put lecture.mp4
mongofiles --db=media list
mongofiles --db=media get lecture.mp4
```

Because chunks are separate documents, a player can fetch only the middle of a video. With object storage, you would save just the URL in MongoDB.

### Q131. What are time series collections?
Subtopic: Streams and Storage

### Q132. How do geospatial queries work?
Subtopic: Search and Geospatial

Swapping the numbers for a store in Pune does not raise an error, because both orders are valid coordinates:

```text
[73.85, 18.52]   Pune, India
[18.52, 73.85]   the Arctic sea north of Norway
```

The store then never appears in nearby searches. To find points inside an area without sorting, use `$geoWithin`; the radius is in radians, so divide 5 km by the Earth's radius:

```js
db.stores.find({
  location: { $geoWithin: { $centerSphere: [[73.85, 18.52], 5 / 6378.1] } }
})
```

### Q133. Text index vs Atlas Search vs Elasticsearch?
Subtopic: Search and Geospatial

A shop sells a "Coffee mug", and the user types "cofee":

```js
db.products.createIndex({ title: "text" })
db.products.find({ $text: { $search: "mugs" } })  // found through stemming
db.products.find({ $text: { $search: "cofee" } }) // nothing

// Atlas Search tolerates one wrong letter
db.products.aggregate([
  { $search: { text: { query: "cofee", path: "title", fuzzy: { maxEdits: 1 } } } }
])
```

### Q134. Community vs Enterprise vs Atlas?
Subtopic: Upgrades and Editions

- A two-person startup with no database administrator: **Atlas**, because backups, upgrades and failover are managed.
- A hospital that must run in its own data center with LDAP login and audit logs: **Enterprise**.
- A developer's laptop, or a team that is happy to run its own servers: **Community**.

### Q135. Native driver vs ODM?
Subtopic: Drivers and Timeouts

The same insert in Node.js with the driver and with Mongoose:

```js
// Driver: any shape is accepted
await db.collection("users").insertOne({ emial: "a@example.com" }) // typo is stored

// Mongoose: checked before it is sent
const User = mongoose.model("User", new mongoose.Schema({
  email: { type: String, required: true }
}))
await User.create({ emial: "a@example.com" }) // ValidationError: email is required
```

### Q136. What is the N+1 problem in MongoDB?
Subtopic: Query Efficiency

A page with 50 posts runs 1 + 50 = 51 queries if each author is loaded in the loop. With `$in` it runs 2:

```js
const posts = await db.collection("posts").find().limit(50).toArray()
const ids = [...new Set(posts.map(p => p.authorId))]
const authors = await db.collection("users").find({ _id: { $in: ids } }).toArray()

const byId = new Map(authors.map(a => [String(a._id), a]))
for (const p of posts) p.author = byId.get(String(p.authorId))
```

### Q137. What does `lean()` do in Mongoose?
Subtopic: Query Efficiency

```js
const full = await User.findById(id)
full.name = "Asha R."
await full.save()      // works

const plain = await User.findById(id).lean()
plain.name = "Asha R." // changes only this object
typeof plain.save      // "undefined"
```

An endpoint that lists 1,000 products as JSON is a good place for `lean()`, because it never edits them.

### Q138. Which timeouts should you configure?
Subtopic: Drivers and Timeouts

For an API that must answer within 5 seconds:

```js
const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 2000,
  connectTimeoutMS: 2000,
  waitQueueTimeoutMS: 1000
})
await client.db("shop").collection("orders")
  .find({ customerId: 7 })
  .maxTimeMS(1500)
  .toArray()
```

The default `serverSelectionTimeoutMS` is 30 seconds, so without this setting, requests would hang for that long when no server is reachable.

### Q139. How do you handle duplicate key errors?
Subtopic: Errors and Testing

```js
app.post("/users", async (req, res) => {
  try {
    await users.insertOne({ email: String(req.body.email).toLowerCase() })
    res.status(201).end()
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Email already registered" })
    }
    throw err
  }
})
```

If two sign-ups with the same email arrive together, exactly one gets 201 and the other gets 409.

### Q140. How do you test code that uses MongoDB?
Subtopic: Errors and Testing

```js
import { MongoDBContainer } from "@testcontainers/mongodb"
import { MongoClient } from "mongodb"

const container = await new MongoDBContainer("mongo:8.0").start()
const client = new MongoClient(container.getConnectionString(), { directConnection: true })
const users = client.db("test").collection("users")
await users.createIndex({ email: 1 }, { unique: true })

const results = await Promise.allSettled([
  users.insertOne({ email: "a@example.com" }),
  users.insertOne({ email: "a@example.com" })
])
// expect exactly one "fulfilled" and one "rejected"
```

A mocked repository would never catch a missing unique index.

### Q141. How do you use MongoDB with a Redis cache?
Subtopic: Cross-System Patterns

```js
async function getProduct(id) {
  const key = `product:${id}`
  const hit = await redis.get(key)
  if (hit) return JSON.parse(hit)
  const product = await products.findOne({ _id: id })
  if (product) await redis.set(key, JSON.stringify(product), { EX: 300 })
  return product
}

async function setPrice(id, price) {
  await products.updateOne({ _id: id }, { $set: { price } })
  await redis.del(`product:${id}`)
}
```

`JSON.stringify` turns dates and ObjectIds into strings, so a cached product is not identical to one read from MongoDB.

### Q142. How do you publish an event reliably with a database write?
Subtopic: Cross-System Patterns

```js
await session.withTransaction(async () => {
  await orders.insertOne({ _id: orderId, total: 600 }, { session })
  await outbox.insertOne(
    { _id: eventId, type: "OrderCreated", orderId, sentAt: null },
    { session }
  )
})

// Separate worker
for await (const e of outbox.find({ sentAt: null }).sort({ _id: 1 })) {
  await publish(e)
  await outbox.updateOne({ _id: e._id }, { $set: { sentAt: new Date() } })
}
```

If the worker crashes between `publish` and `updateOne`, the event is sent again, so consumers skip an `eventId` they have already processed.

### Q143. How do you prevent overselling inventory?
Subtopic: Data Integrity

### Q144. How do you make a payment API idempotent?
Subtopic: Data Integrity

Using the key as `_id` gives the unique index for free:

```js
db.payments.insertOne({
  _id: "key-7f3a", requestHash: "sha256-of-body",
  status: "IN_PROGRESS", createdAt: new Date()
})
```

```text
first request                     inserted, charge the card, store the result
retry, status DONE                return the stored result, no second charge
retry, status IN_PROGRESS         409, try again shortly
same key, different requestHash   422, the key was reused by mistake
```

### Q145. A query became slow after data growth. What do you do?
Subtopic: Production Incidents

An order history page went from 50 ms to 3 seconds in a year. `explain` shows 80,000 keys examined for 20 results, only on deep pages, because of `skip(80000)`. No deployment changed, the data simply grew.

The fix is keyset pagination on `{ customerId: 1, createdAt: -1, _id: -1 }`. Every page then examines about 20 keys, however deep it is. Adding shards would have been expensive and would not have removed the wasted work.

### Q146. CPU suddenly hits 100% in production. How do you respond?
Subtopic: Production Incidents

```text
14:02  alert: CPU 100%
14:04  currentOp: 180 copies of the same find on orders, all COLLSCAN
14:06  the index on couponCode was dropped by the 13:55 release
14:08  feature flag off, running copies killed, CPU falls to 40%
14:20  index created again, feature back on
```

Afterwards, the query gets `maxTimeMS(2000)`, and a CI test fails if its plan contains `COLLSCAN`. Restarting the server at 14:03 would only have added a cold cache to the problem.

### Q147. Design a schema for an e-commerce system.
Subtopic: Application Design

An `orders` document that stays correct even if the product is renamed or the customer moves:

```json
{
  "_id": "ord-501",
  "userId": 7,
  "status": "PAID",
  "items": [
    { "productId": "p1", "name": "Steel Mug", "price": 499, "qty": 2 }
  ],
  "shippingAddress": { "city": "Pune", "pin": "411001" },
  "total": 998,
  "createdAt": "2026-01-15T03:30:00Z"
}
```

"My orders" uses the index `{ userId: 1, createdAt: -1 }` and needs no `$lookup`.

### Q148. Design a chat application.
Subtopic: Application Design

Loading older messages and counting unread ones both use the index `{ conversationId: 1, _id: -1 }`:

```js
// next 30 messages older than the oldest one on screen
db.messages.find({ conversationId: "c1", _id: { $lt: oldestId } })
  .sort({ _id: -1 }).limit(30)

// unread badge, stops counting at 100 and shows "99+"
db.messages.countDocuments(
  { conversationId: "c1", _id: { $gt: lastReadMessageId } },
  { limit: 100 }
)
```

Opening the chat updates one `lastReadMessageId` instead of hundreds of messages.

### Q149. Design a URL shortener.
Subtopic: Application Design

Six characters from a-z, A-Z and 0-9 give 62^6, about 56.8 billion codes. With 100 million links stored, a random code collides with a chance of about 0.18%, so a short retry loop is enough:

```js
async function shorten(url) {
  for (let i = 0; i < 5; i++) {
    try {
      const code = randomCode(6)
      await links.insertOne({ _id: code, url })
      return code
    } catch (err) {
      if (err.code !== 11000) throw err
    }
  }
  throw new Error("no free code found")
}
```

### Q150. Design a social feed.
Subtopic: Application Design

A user with 300 followers posts once: 300 small feed updates, done in the background. A celebrity with 5 million followers would cause 5 million updates for one post, so those posts are read at request time and merged in.

Pushing to one feed and keeping the newest 500 entries:

```js
db.feeds.updateOne(
  { _id: followerId },
  { $push: { posts: { $each: [postId], $position: 0, $slice: 500 } } },
  { upsert: true }
)
```

### Q151. How would you store and query billions of log events?
Subtopic: Scale and Migration

One billion events a day is about 11,600 per second on average, or roughly 12 `insertMany` calls per second with batches of 1,000. At 200 bytes each it is 200 GB of raw data a day, so 30 days of retention is 6 TB before compression.

Dashboards should read a rollup instead of raw events. With 50 services and one document per service per minute, that is 50 x 1,440 = 72,000 documents a day instead of a billion.

### Q152. How do you build a job queue in MongoDB?
Subtopic: Scale and Migration

Finishing a job must also check ownership, because the lease may have expired and another worker may have taken over:

```js
const r = db.jobs.updateOne(
  { _id: jobId, workerId: "w1", status: "RUNNING" },
  { $set: { status: "DONE", finishedAt: new Date() } }
)
if (r.matchedCount === 0) print("lease lost, another worker owns this job")

// supports both branches of the claim query
db.jobs.createIndex({ status: 1, runAt: 1 })
db.jobs.createIndex({ status: 1, lockedUntil: 1 })
```

### Q153. How do you migrate from SQL to MongoDB?
Subtopic: Scale and Migration

Three tables become one document, because the order page always reads them together:

```text
orders(id, customer_id, created_at)
order_items(order_id, sku, qty, price)      ->  orders { _id, customerId, createdAt,
order_addresses(order_id, city, pin)              items: [...], address: {...} }
```

`customers` stays separate and is referenced by `customerId`. During shadow reads, the application answers from SQL, also queries MongoDB in the background, and logs differences. Traffic moves only after those differences reach zero.

### Q154. Someone accidentally deleted production data. What now?
Subtopic: Production Incidents

At 14:00 a script deletes all orders of 2025. The backup is restored to 13:59 on a separate server, checked, and its orders are loaded into a database named `recovered`. This copies back only what is missing and never overwrites newer changes:

```js
db.getSiblingDB("recovered").orders.aggregate([
  { $merge: {
      into: { db: "shop", coll: "orders" },
      on: "_id",
      whenMatched: "keepExisting",
      whenNotMatched: "insert"
  } }
])
```

Restoring straight over production would have lost every order placed after 13:59.
