### Q1. What is GraphQL?
Subtopic: Core Concepts

### Q2. Is GraphQL a database or a database query language?
Subtopic: Core Concepts

One `User` type can combine three sources, and the client never notices:

```js
const resolvers = {
  User: {
    orders: (user, _args, ctx) => ctx.ordersDb.findByUser(user.id),          // PostgreSQL
    lastSeen: (user, _args, ctx) => ctx.redis.get(`seen:${user.id}`),        // Redis
    invoices: (user, _args, ctx) => ctx.billingApi.get(`/invoices/${user.id}`), // REST
  },
};
```

### Q3. What problems does it solve?
Subtopic: REST Comparison

An app's home screen needs a user's name and the totals of their last two orders.

```text
REST:     GET /users/7            30 fields returned, 1 needed  (over-fetching)
          GET /users/7/orders     a second round trip           (under-fetching)

GraphQL:  { user(id: "7") { name orders(first: 2) { total } } }  one round trip
```

### Q4. GraphQL vs REST?
Subtopic: REST Comparison

Asking for a book that does not exist looks different to a monitoring tool:

```text
GET /books/99              ->  404 Not Found

POST /graphql              ->  200 OK
{ book(id: "99") { title } }   { "data": { "book": null } }
```

An alert that counts 4xx and 5xx responses catches the first case but not the second.

### Q5. When should you not use GraphQL?
Subtopic: REST Comparison

A public forecast at `GET /forecast/pune` receives 10,000 requests per minute. With `Cache-Control: public, max-age=300`, the CDN answers almost all of them and the server sees about one request every five minutes per CDN location. The same data through `POST /graphql` would send all 10,000 to the server by default. REST is the better choice here.

### Q6. What are the three operation types?
Subtopic: Operations and Protocol

One of each for a shop:

```graphql
query Cart { cart { total } }

mutation Add { addToCart(productId: "9", quantity: 1) { cart { total } } }

subscription Track { orderStatusChanged(orderId: "42") { status } }
```

The keyword may be left out only for a single unnamed query, as in `{ cart { total } }`.

### Q7. What are SDL and introspection?
Subtopic: Operations and Protocol

Asking the server which fields `Book` has:

```graphql
{ __type(name: "Book") { fields { name type { kind ofType { name } } } } }
```

If the SDL is `type Book { title: String! }`, the answer is:

```json
{
  "data": { "__type": { "fields": [
    { "name": "title", "type": { "kind": "NON_NULL", "ofType": { "name": "String" } } }
  ] } }
}
```

### Q8. Does GraphQL require HTTP?
Subtopic: Operations and Protocol

No special client is needed. `curl` is enough:

```bash
curl -s https://api.example.com/graphql \
  -H 'Content-Type: application/json' \
  -d '{"operationName":"GetBook","query":"query GetBook($id: ID!) { book(id: $id) { title } }","variables":{"id":"1"}}'
```

A server can also skip HTTP completely. Tests often call the `graphql()` function of the `graphql` package directly in the same process.

### Q9. What is a schema?
Subtopic: Types and Nullability

### Q10. What are the built-in scalar types?
Subtopic: Scalars and Enums

A field `sizeInBytes: Int` works until a file is larger than 2,147,483,647 bytes (about 2 GB). For a 3 GB file, graphql-js reports:

```text
Int cannot represent non 32-bit signed integer value: 3000000000
```

Use `Float`, which is exact for whole numbers up to 2^53, or a custom `BigInt` scalar.

### Q11. How do you represent dates, money or JSON?
Subtopic: Scalars and Enums

A `DateTime` scalar with graphql-js that rejects bad input:

```js
import { GraphQLError, GraphQLScalarType } from "graphql";

const DateTime = new GraphQLScalarType({
  name: "DateTime",
  serialize: (date) => date.toISOString(),     // server to client
  parseValue: (value) => {                      // client to server
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new GraphQLError("Invalid DateTime");
    return date;
  },
});
```

An argument of `"tomorrow"` now fails before your resolver runs.

### Q12. What does `!` mean? Explain list nullability.
Subtopic: Types and Nullability

A resolver returns `["new", null]` for a field called `tags`:

```text
tags: [String]     ["new", null]
tags: [String!]    null, plus an entry in errors
tags: [String!]!   the parent object becomes null, plus an entry in errors
```

`[String!]!` is a good choice for tags: a product without any returns `[]`, so clients can loop without a null check.

### Q13. Object type vs input type?
Subtopic: Input Types

`Address` is an object type, so it cannot be reused as an argument:

```graphql
type Address { street: String!, city: String!, mapUrl: String! }
input AddressInput { street: String!, city: String! }

type Mutation {
  saveAddress(address: AddressInput!): Address!
}
```

Writing `saveAddress(address: Address!)` makes the schema invalid. The two types differ for good reason: `mapUrl` is calculated by the server, so clients should not send it.

### Q14. Interface vs union?
Subtopic: Types and Nullability

### Q15. What is an enum, and what is the risk of changing one?
Subtopic: Scalars and Enums

The API adds `RETURNED` to `enum OrderStatus { PENDING SHIPPED DELIVERED }`. An older app with a default case keeps working:

```js
function statusLabel(status) {
  switch (status) {
    case "PENDING": return "Being prepared";
    case "SHIPPED": return "On its way";
    case "DELIVERED": return "Delivered";
    default: return "See order details";   // RETURNED ends up here
  }
}
```

Without the default, the function returns `undefined` and the screen shows an empty label.

### Q16. What are directives?
Subtopic: Directives and Workflow

A custom directive is declared and applied in the schema:

```graphql
directive @auth(role: Role!) on FIELD_DEFINITION
enum Role { USER ADMIN }

type Query {
  salaries: [Salary!]! @auth(role: ADMIN)
}
```

This alone protects nothing. Until the server has code that reads `@auth` and checks the role, `salaries` is returned to everyone.

### Q17. What is `@oneOf`?
Subtopic: Input Types

### Q18. Schema-first vs code-first?
Subtopic: Directives and Workflow

Code-first with graphql-js, printing the SDL that you commit and review:

```js
import { GraphQLNonNull, GraphQLObjectType, GraphQLString, printType } from "graphql";

const Book = new GraphQLObjectType({
  name: "Book",
  fields: { title: { type: new GraphQLNonNull(GraphQLString) } },
});

console.log(printType(Book));
```

```graphql
type Book {
  title: String!
}
```

In schema-first, you would write the second block by hand.

### Q19. What are arguments and variables?
Subtopic: Arguments and Aliases

### Q20. What is an alias?
Subtopic: Arguments and Aliases

### Q21. What is a fragment?
Subtopic: Fragments

### Q22. What is an inline fragment?
Subtopic: Fragments

### Q23. What is `__typename`?
Subtopic: Directives and Meta Fields

For `{ book(id: "1") { __typename id title } }`, the server answers:

```json
{ "data": { "book": { "__typename": "Book", "id": "1", "title": "Dune" } } }
```

Apollo Client stores this object under the key `Book:1`. It adds `__typename` to your queries automatically, so you rarely write it yourself.

### Q24. How do `@include` and `@skip` work?
Subtopic: Directives and Meta Fields

With the variables `{ "withAuthor": false }`, the `author` key is missing from the response. It is not `null`:

```json
{ "data": { "book": { "title": "Dune" } } }
```

The server does not run the `author` resolver either, so a list page can leave out the expensive part. `@skip(if: $compact)` is the reverse: it removes the field when the variable is true.

### Q25. Why name your operations?
Subtopic: Query Practices

A slow request in the log is easy to trace when it has a name:

```text
operation=GetCheckoutPage duration=2140ms   -> you know which screen to open
operation=(anonymous)     duration=2140ms   -> you have to guess
```

If a document contains two operations and the request gives no `operationName`, graphql-js answers: `Must provide operation name if query contains multiple operations.`

### Q26. Can a client request all fields, like `SELECT *`?
Subtopic: Query Practices

`{ book(id: "1") }` does not mean "everything". It fails validation:

```text
Field "book" of type "Book" must have a selection of subfields. Did you mean "book { ... }"?
```

Because every field is named, usage data can show, for instance, that nobody has asked for `Book.legacyCode` in 90 days, so it can be removed.

### Q27. How do you write a mutation?
Subtopic: Mutation Design

Variables with an empty title:

```json
{ "input": { "title": "", "authorId": "5" } }
```

The response tells the form which field to mark:

```json
{
  "data": {
    "addBook": {
      "book": null,
      "errors": [{ "field": "title", "message": "Title is required" }]
    }
  }
}
```

Adding `isbn: String` to `AddBookInput` later does not change any existing call.

### Q28. Query vs mutation: what is the technical difference?
Subtopic: Mutation Execution

The order is guaranteed here, so checkout always sees the new item:

```graphql
mutation {
  addToCart(productId: "9", quantity: 1) { cart { total } }
  checkout { order { id } }
}
```

In a query such as `{ user(id: "7") { name } products(first: 5) { edges { node { name } } } }`, the server may start both fields together. Only the top-level mutation fields are serial; the fields inside them may still run in parallel.

### Q29. If one request has two mutations and the second fails, is the first rolled back?
Subtopic: Mutation Execution

Moving 500 from account A to B with two mutations is dangerous:

```graphql
mutation {
  withdraw(account: "A", amount: 500) { balance }   # succeeds
  deposit(account: "B", amount: 500) { balance }    # fails: the 500 is gone
}
```

One mutation lets the server run both steps in a single transaction:

```graphql
mutation {
  transferMoney(from: "A", to: "B", amount: 500) { transfer { id } }
}
```

### Q30. What should a mutation return?
Subtopic: Mutation Design

A new review also changes the book's average rating, so return both:

```graphql
mutation {
  addReview(input: { bookId: "1", stars: 5 }) {
    review { id stars }
    book { id averageRating }
    errors { field message }
  }
}
```

Because `book` comes back with its `id`, a normalized cache updates the rating on every screen that shows it. Returning only `success: true` would force a second request.

### Q31. How do you make mutations idempotent?
Subtopic: Mutation Design

The unique constraint makes the check safe even if two retries arrive together (PostgreSQL):

```sql
INSERT INTO payments (idempotency_key, order_id, amount)
VALUES ('k-81f3', 42, 500)
ON CONFLICT (idempotency_key) DO NOTHING
RETURNING id;
```

The first call returns an id and continues. A retry after a lost response returns no row, so the resolver loads the saved payment by its key and returns that instead of charging again.

### Q32. How do subscriptions work?
Subtopic: Real-Time Updates

### Q33. How do you scale subscriptions?
Subtopic: Real-Time Updates

Asha's phone is connected to server A, but the order is updated on server B. The broker connects the two:

```text
mutation shipOrder -> server B -> PUBLISH order:42 -> Redis
                                                        |
Asha's phone <- WebSocket <- server A <- SUBSCRIBE -----+
```

With in-memory pub/sub, the event would stay in server B and Asha would see nothing. If server A held 10,000 connections and restarts, all clients reconnect, so they should wait a random time first.

### Q34. When should you use polling instead of subscriptions?
Subtopic: Real-Time Updates

A report takes about a minute to generate, so checking every five seconds is good enough. With Apollo Client in React:

```js
const { data, stopPolling } = useQuery(GET_REPORT, {
  variables: { id: "12" },
  pollInterval: 5000,
});
```

Call `stopPolling()` when the status is `DONE`. Estimate the load first: 2,000 open screens polling every 10 seconds make 200 requests per second.

### Q35. How do you upload files?
Subtopic: Mutation Design

A profile picture in three steps:

```graphql
mutation { createUpload(filename: "me.png", contentType: "image/png") { id url } }
```

```bash
curl -T me.png -H 'Content-Type: image/png' "$UPLOAD_URL"
```

```graphql
mutation { confirmAvatar(uploadId: "u-55") { user { id avatarUrl } } }
```

The file never passes through the GraphQL server. In the last step, the server should check that the object exists and has an allowed size and type.

### Q36. What is a resolver?
Subtopic: Resolver Basics

### Q37. What is a default resolver?
Subtopic: Resolver Basics

The database row is `{ id: 7, email: "asha@example.com", first_name: "Asha" }`, and the type has the fields `id`, `email` and `firstName`. Only the name that differs needs code:

```js
const resolvers = {
  User: {
    firstName: (user) => user.first_name,
  },
};
```

Without this resolver, `firstName` would be `null`, because the row has no property with that name.

### Q38. How is a query executed?
Subtopic: Query Execution

The error tells you how far the request got:

```text
{ book(id: "1") { title }       Parse:    Syntax Error: Expected Name, found <EOF>.
{ book(id: "1") { titel } }     Validate: Cannot query field "titel" on type "Book".
                                          Did you mean "title"?
{ book(id: "1") { title } }     Execute:  Query.book runs, then Book.title
```

In the first two cases no resolver runs, so the database is never touched.

### Q39. What belongs in the context?
Subtopic: Context and Services

With Apollo Server and Express, the function runs once per request:

```js
app.use("/graphql", express.json(), expressMiddleware(server, {
  context: async ({ req }) => ({
    user: await getUserFromToken(req.headers.authorization),
    requestId: crypto.randomUUID(),
    loaders: createLoaders(),
  }),
}));
```

A module-level `const context = { user: null }` that each request overwrites would be a serious bug: while Asha's request waits for the database, Ravi's request replaces `user`.

### Q40. Where should business logic live?
Subtopic: Context and Services

The rule "a shipped order cannot be cancelled" is written once:

```js
class OrderService {
  async cancel(user, orderId) {
    const order = await this.orders.findForUser(user.id, orderId);
    if (!order) throw new Error("Order not found");
    if (order.status === "SHIPPED") throw new Error("Order already shipped");
    return this.orders.setStatus(orderId, "CANCELLED");
  }
}

const resolvers = {
  Mutation: {
    cancelOrder: (_, { id }, ctx) => ctx.orderService.cancel(ctx.user, id),
  },
};
```

An admin script can call the same `cancel` method.

### Q41. What is the `info` argument used for?
Subtopic: Query Execution

A simple attempt to read the selected fields:

```js
const book = (_parent, args, ctx, info) => {
  const names = info.fieldNodes[0].selectionSet.selections.map((s) => s.name?.value);
  console.log(names);
  return ctx.books.findById(args.id);
};
```

`{ book(id: "1") { title pages } }` prints `[ 'title', 'pages' ]`. With `{ book(id: "1") { title ...BookParts } }`, it prints `[ 'title', 'BookParts' ]`: the name of the fragment, not its fields. This is why a helper library is recommended.

### Q42. How do you resolve a union or interface type?
Subtopic: Query Execution

For `union SearchResult = Book | Author`, the resolver can look at the data:

```js
const resolvers = {
  SearchResult: {
    __resolveType: (item) => (item.isbn ? "Book" : "Author"),
  },
};
```

If nothing tells the server the type, the query fails with an error that begins `Abstract type "SearchResult" must resolve to an Object type at runtime`.

### Q43. What is the N+1 problem in GraphQL?
Subtopic: DataLoader

The database log for `{ books(first: 3) { author { name } } }`, a list of 3 books:

```sql
SELECT * FROM books LIMIT 3;
SELECT * FROM authors WHERE id = 5;
SELECT * FROM authors WHERE id = 8;
SELECT * FROM authors WHERE id = 5;
```

That is 1 + 3 = 4 queries, and author 5 is loaded twice. With 100 books it would be 101. At 2 ms each, one after another, that is about 200 ms spent only on small lookups.

### Q44. How does DataLoader solve it?
Subtopic: DataLoader

### Q45. Why create a DataLoader per request?
Subtopic: DataLoader

Build the loaders inside a function that the context calls for each request:

```js
const createLoaders = (db) => ({
  user: new DataLoader((ids) => db.usersByIds(ids)),
});

const renameUser = async (_, { id, name }, ctx) => {
  await ctx.db.renameUser(id, name);
  ctx.loaders.user.clear(id);          // forget the old copy
  return ctx.loaders.user.load(id);    // loads the new name
};
```

Without `clear`, the mutation could return the old name if the user had already been loaded in that request.

### Q46. DataLoader vs SQL join?
Subtopic: Batching Strategies

Load 100 books, each with 5 tags and 4 reviews:

```text
One join:    1 query,   100 x 5 x 4       = 2,000 rows, mostly repeated data
DataLoader:  3 queries, 100 + 500 + 400   = 1,000 rows, no repetition
```

For a to-one relation such as `book.author`, a join does not multiply rows, so there it can be the faster option.

### Q47. How do you batch a paginated child list, such as the first 3 orders of each user?
Subtopic: Batching Strategies

The first 3 orders for each of three users, in one query:

```sql
SELECT * FROM (
  SELECT o.*, ROW_NUMBER() OVER (
           PARTITION BY user_id ORDER BY created_at DESC, id DESC
         ) AS rn
  FROM orders o
  WHERE user_id IN (7, 8, 9)
) ranked
WHERE rn <= 3;
```

This returns at most 9 rows. With a plain `LIMIT 3`, user 7 alone could take all three. The loader key would be `{ userId: 7, first: 3 }`, together with a `cacheKeyFn` such as `(k) => k.userId + ":" + k.first`.

### Q48. How do you find slow resolvers?
Subtopic: Slow Fields

A trace of one slow request points directly at the problem:

```text
GetOrders                              640 ms
├─ Query.orders                         18 ms
├─ Order.customer      x50   each about  4 ms   50 SQL queries
└─ Order.shippingQuote x1               590 ms  external API
```

There are two separate fixes: a DataLoader for `customer`, and a cache or timeout for `shippingQuote`. The second one saves far more time.

### Q49. How do you handle a slow field?
Subtopic: Slow Fields

The page shows the product at once, and the slow recommendations follow in a later part of the same response:

```graphql
query ProductPage {
  product(id: "9") {
    name
    price
    ... @defer {
      recommendations { id name }
    }
  }
}
```

If your server does not support `@defer`, send `recommendations` as a second query, so that it does not hold up the first.

### Q50. What does a GraphQL error look like?
Subtopic: Error Responses

The `path` also identifies the position in a list. Here only the third book's rating failed:

```json
{
  "data": { "books": [{ "rating": 4.5 }, { "rating": 3.9 }, { "rating": null }] },
  "errors": [
    { "message": "Rating service timed out", "path": ["books", 2, "rating"] }
  ]
}
```

The client can show two ratings and "not available" for the third.

### Q51. Why might an error return HTTP 200?
Subtopic: Error Responses

A client that checks only the status misses GraphQL errors:

```js
const res = await fetch("/graphql", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ query: "{ user { name } orders { id } }" }),
});
const { data, errors } = await res.json();

if (!res.ok || errors) console.warn("Request had errors", errors);
```

If only the order service is down, `res.ok` is `true`, `data.user` is filled and `errors` describes `orders`.

### Q52. What is null propagation (null bubbling)?
Subtopic: Null Handling

The image service is down, and the schema is:

```graphql
type Query { user(id: ID!): User }
type User { name: String!, avatarUrl: String! }
```

`{ user(id: "7") { name avatarUrl } }` returns this data, together with an `errors` entry:

```json
{ "data": { "user": null } }
```

The name was available but is lost. With `avatarUrl: String`, the result would be `{ "user": { "name": "Asha", "avatarUrl": null } }`.

### Q53. How do you decide between nullable and non-null?
Subtopic: Null Handling

Choices for a product, with the reason for each:

```graphql
type Product {
  id: ID!               # always exists
  name: String!         # NOT NULL column in our own database
  rating: Float         # comes from another service, which may fail
  costPrice: Float      # visible to staff only, null for others
  images: [Image!]!     # from the same row; no images means []
}
```

When unsure, start with nullable, because you can tighten it later without breaking clients.

### Q54. How do you model expected errors?
Subtopic: Error Design

### Q55. How do you avoid leaking internal details?
Subtopic: Error Design

With Apollo Server, log the original and return only a reference:

```js
const server = new ApolloServer({
  typeDefs,
  resolvers,
  formatError(formatted, error) {
    if (formatted.extensions?.code !== "INTERNAL_SERVER_ERROR") return formatted;
    const ref = crypto.randomUUID();
    console.error(ref, error);
    return { message: `Something went wrong (ref ${ref})`, extensions: formatted.extensions };
  },
});
```

Without it, the client could see a message such as `duplicate key value violates unique constraint "users_email_key"`. Also make sure that stack traces are off (`includeStacktraceInErrorResponses: false`).

### Q56. How do you paginate in GraphQL?
Subtopic: Pagination

### Q57. Why should every list be paginated?
Subtopic: Pagination

Reject large pages in the resolver, or better in a shared helper:

```js
import { GraphQLError } from "graphql";

function pageSize(first = 10, max = 50) {
  if (first < 1 || first > max) {
    throw new GraphQLError(`"first" must be between 1 and ${max}`);
  }
  return first;
}
```

With the default of 10, three nested lists return at most 10 × 10 × 10 = 1,000 items. At the maximum they still reach 50 × 50 × 50 = 125,000, so a limit on the total cost is also needed.

### Q58. Why is HTTP caching difficult with GraphQL?
Subtopic: HTTP Caching

To a CDN, these two requests look alike, because the difference is only in the body:

```text
POST /graphql   {"query":"{ books(first: 10) { title } }"}    public, could be cached for an hour
POST /graphql   {"query":"{ me { email } }"}                  private, must never be shared
```

With REST, `GET /books` and `GET /me` have different URLs and can each send their own `Cache-Control` header.

### Q59. What caching options exist?
Subtopic: Cache Layers

Caching a product for five minutes in the service, so that every query that reaches it benefits:

```js
async function getProduct(id) {
  const key = `product:${id}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const product = await db.products.findById(id);
  await redis.set(key, JSON.stringify(product), { EX: 300 });
  return product;
}
```

For private data, the key has to name the owner, such as `cart:${userId}`. A plain `cart` key would show one customer another's cart.

### Q60. What are persisted queries?
Subtopic: HTTP Caching

With APQ, the client first sends only the SHA-256 hash, here for the query `{__typename}`:

```json
{
  "extensions": {
    "persistedQuery": {
      "version": 1,
      "sha256Hash": "ecf4edb46db40b5132295c0291d62fb65d6759a9eedfa4d5d612dd5ec54a6b38"
    }
  }
}
```

If the server does not know it, it answers `PersistedQueryNotFound`. The client repeats the request with the hash **and** the query text, and from then on the hash is enough. With trusted documents, that second step does not exist: an unknown hash is rejected.

### Q61. How does a normalized client cache work?
Subtopic: Cache Layers

The cache of Apollo Client after loading a list with one book:

```json
{
  "ROOT_QUERY": { "books": [{ "__ref": "Book:1" }] },
  "Book:1": { "__typename": "Book", "id": "1", "title": "Dune", "stock": 4 }
}
```

A mutation that returns `book { id stock }` with a stock of 3 changes the `Book:1` entry, and the list shows 3 as well. If the mutation returned `stock` without `id`, the cache could not tell which book it belongs to.

### Q62. What are the main security risks?
Subtopic: Common Attacks

A single query can show several of the risks:

```graphql
{
  users(first: 100000) {          # no page limit: expensive
    email                         # personal data without a permission check
    orders { items { name } }     # nested lists: many rows, possibly N+1
  }
}
```

The matching controls are a maximum page size, authorization on `User.email` and `User.orders`, and a cost limit for the whole operation.

### Q63. How do you stop expensive queries?
Subtopic: Query Abuse

### Q64. How does rate limiting work?
Subtopic: Query Abuse

Suppose every returned object costs 1 point and each user has 5,000 points per hour:

```graphql
{ users(first: 50) { orders(first: 20) { id } } }
```

The highest possible cost is 50 users + 50 × 20 orders = 1,050 points. The user can run this 4 times (4,200 points), and the fifth would exceed the budget. A query like `{ me { name } }` costs 1 point, so they could run it 5,000 times. A limit of "100 requests per hour" would treat both the same.

### Q65. What is an alias or batching attack?
Subtopic: Query Abuse

### Q66. Where do authentication and authorization go?
Subtopic: Access Control

The check is in the service, so all routes to an order use it:

```js
class OrderService {
  async get(user, id) {
    const order = await this.orders.findById(id);
    if (!order) return null;
    const allowed = user && (order.userId === user.id || user.role === "ADMIN");
    return allowed ? order : null;
  }
}

const resolvers = {
  Query: { order: (_, { id }, ctx) => ctx.orderService.get(ctx.user, id) },
  Invoice: { order: (invoice, _, ctx) => ctx.orderService.get(ctx.user, invoice.orderId) },
};
```

Returning `null` for "not yours" also avoids confirming that the order exists.

### Q67. Should you disable introspection in production?
Subtopic: Access Control

In Apollo Server, introspection is controlled by one option:

```js
const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: process.env.NODE_ENV !== "production",
});
```

A person can still learn names by guessing. Asking for `usr` may return `Cannot query field "usr" on type "Query". Did you mean "user"?`. If `user.salary` has no permission check, hiding the schema only delays its discovery.

### Q68. Can GraphQL suffer from SQL injection?
Subtopic: Common Attacks

`search(text: String!)` accepts the text `' OR '1'='1` without complaint, because it is a valid `String`:

```js
// unsafe: the WHERE clause becomes  title = '' OR '1'='1'  and matches every row
const unsafe = (_, { text }, { db }) =>
  db.query(`SELECT * FROM books WHERE title = '${text}'`);

// safe: the text is sent as a value and never parsed as SQL
const safe = (_, { text }, { db }) =>
  db.query("SELECT * FROM books WHERE title = $1", [text]);
```

GraphQL variables do not help with this. They protect the query document, not your SQL.

### Q69. How do you prevent CSRF?
Subtopic: Common Attacks

A page on another site can submit this form without JavaScript. The browser may attach the victim's cookies, and the body happens to be valid JSON:

```html
<form method="POST" enctype="text/plain" action="https://api.example.com/graphql">
  <input name='{"query":"mutation { deleteAccount { ok } }","x":"' value='"}'>
</form>
```

A server that accepts only `Content-Type: application/json` rejects it, since HTML forms cannot send that type. JavaScript on the other site could, but the browser then sends a preflight request first, and your CORS rules refuse it.

### Q70. What are good schema design practices?
Subtopic: Design Practices

The same feature, first copied from the tables and then designed for clients:

```graphql
# copied from the database
type tbl_order { id: ID!, customer_id: Int, status: Int }
type Mutation { updateOrder(id: ID!, status: Int): tbl_order }

# designed for clients
enum OrderStatus { PENDING SHIPPED CANCELLED }
type Order { id: ID!, customer: Customer, status: OrderStatus! }
type Mutation { cancelOrder(input: CancelOrderInput!): CancelOrderPayload! }
```

`status: 3` means nothing to a reader, and `cancelOrder` has an obvious place for its own rules and permissions. The two parts are alternatives, not one schema.

### Q71. How do you version a GraphQL API?
Subtopic: Versioning and Changes

### Q72. Which schema changes are breaking?
Subtopic: Versioning and Changes

Adding a required argument to `books` breaks a query that nobody has touched:

```graphql
type Query { books(genre: Genre!): [Book!]! }
```

```text
Field "books" argument "genre" of type "Genre!" is required, but it was not provided.
```

With `genre: Genre`, or `genre: Genre! = FICTION`, old queries stay valid. A change from `name: String!` to `name: String` breaks clients later, at runtime: `user.name.toUpperCase()` crashes on the first `null`.

### Q73. How do you prevent accidental breaking changes?
Subtopic: Versioning and Changes

A pull request step that compares the changed schema with the one on `main`:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- run: npx --package=@graphql-inspector/cli --package=graphql graphql-inspector diff git:origin/main:schema.graphql schema.graphql
```

If someone removes `User.name`, the command lists it as a breaking change and exits with an error, so the check fails. Renaming a field is reported too, as one removal and one addition.

### Q74. Should one type match one database table?
Subtopic: Design Practices

The database has `orders`, `order_items` and `shipments`. Clients see one concept:

```graphql
type Order {
  id: ID!
  total: Money!              # calculated from order_items
  items: [OrderItem!]!       # order_items joined with products
  trackingUrl: String        # built from shipments
}
```

Columns such as `orders.fraud_score` and `orders.deleted_at` are not in the schema. If `shipments` later moves to its own service, only the `trackingUrl` resolver changes.

### Q75. What is global object identification?
Subtopic: Design Practices

The ID often combines the type and the database key. `Qm9vazox` is Base64 for `Book:1`:

```graphql
{
  node(id: "Qm9vazox") {
    id
    ... on Book { title }
  }
}
```

The server decodes the ID, sees `Book` and loads row 1. Base64 is not encryption: anyone can encode `Order:43`, so `node` needs the same permission check as `order(id:)`.

### Q76. How do you introduce GraphQL to existing REST services?
Subtopic: Architecture Choices

A resolver that wraps an existing endpoint, with a timeout and the caller's identity:

```js
const resolvers = {
  Query: {
    customer: async (_, { id }, ctx) => {
      const res = await fetch(`https://crm.example.com/customers/${encodeURIComponent(id)}`, {
        headers: { Authorization: ctx.authHeader },
        signal: AbortSignal.timeout(2000),
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`CRM returned ${res.status}`);
      return res.json();
    },
  },
};
```

If the CRM offers `GET /customers?ids=1,2,3`, use it as the batch function of a DataLoader.

### Q77. What is schema stitching vs federation?
Subtopic: Stitching and Federation

Joining `users` and `orders`, seen from the place where the link is written:

```text
Stitching    gateway code:     "for Order.customer, call user(id:) on the users service"
Federation   orders subgraph:  type Order @key(fields: "id") { id: ID!, customer: User! }
             users subgraph:   type User  @key(fields: "id") { id: ID!, name: String! }
             router:           no custom code, it plans the calls from the keys
```

When a new relation is needed, stitching usually means changing and deploying the gateway. In federation, the team that owns the subgraph publishes the change itself.

### Q78. How does Apollo Federation work?
Subtopic: Stitching and Federation

### Q79. When is federation worthwhile?
Subtopic: Stitching and Federation

A shop has separate teams for catalog, orders, payments and reviews, and each wants to release several times a day. With one shared GraphQL server, a problem in the reviews code blocks everyone's release, so subgraphs are worth the extra work.

A start-up with five developers has no such problem. A single server with the folders `catalog/`, `orders/` and `reviews/` keeps the same boundaries, and can be split later.

### Q80. GraphQL as a backend for frontend?
Subtopic: Architecture Choices

Two clients use the same graph for the product page and take only what they need:

```graphql
query ProductMobile { product(id: "9") { name price thumbnailUrl } }

query ProductWeb {
  product(id: "9") {
    name price description
    gallery { url }
    reviews(first: 5) { edges { node { stars text } } }
  }
}
```

"Orders over 50 ship free" still belongs in the order service. If the rule were in this layer, partners who call the order service directly would get a different price.

### Q81. Should microservices call each other with GraphQL?
Subtopic: Architecture Choices

The order service always asks the inventory service the same question: "reserve these items". One fixed gRPC method says exactly that:

```protobuf
service Inventory {
  rpc Reserve(ReserveRequest) returns (ReserveResponse);
}
message ReserveRequest { string order_id = 1; repeated string sku = 2; }
message ReserveResponse { bool ok = 1; }
```

Choosing fields adds nothing here, because the caller needs the whole small answer every time. The mobile app, whose screens differ, still talks to GraphQL.

### Q82. How do you test a GraphQL API?
Subtopic: Testing and Monitoring

A test that fails if someone removes the DataLoader. `createTestContext` is your own helper, which counts database calls:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { graphql } from "graphql";

test("books with authors use 2 queries", async () => {
  const ctx = createTestContext({ books: 20 });
  const result = await graphql({
    schema,
    source: "{ books { title author { name } } }",
    contextValue: ctx,
  });
  assert.equal(result.errors, undefined);
  assert.equal(ctx.db.queryCount, 2);   // 21 without batching
});
```

### Q83. How do you monitor it when everything is `POST /graphql`?
Subtopic: Testing and Monitoring

Metrics labelled by operation, as Prometheus would show them:

```text
graphql_requests_total{operation="GetCart",result="ok"}       48210
graphql_requests_total{operation="GetCart",result="error"}     2530
graphql_requests_total{operation="GetHome",result="ok"}       91877
```

`GetCart` fails in 2,530 of 50,740 requests, about 5%, although every response may have been HTTP 200. Take the label only from known operations. If clients can send any name, each new one creates another time series.

### Q84. What tools should you know?
Subtopic: Tools and Frameworks

One realistic combination for a TypeScript project with React:

```text
Server       GraphQL Yoga + DataLoader
Client       urql
Types        GraphQL Code Generator
Exploring    GraphiQL (built into Yoga)
CI           GraphQL Inspector
```

A Java team would replace the first line with Spring for GraphQL and keep most of the rest. In an interview, it is better to explain one stack you know than to list every name.

### Q85. How does GraphQL work with TypeScript?
Subtopic: Tools and Frameworks

A small `codegen.ts` for the client side:

```ts
import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  schema: "./schema.graphql",
  documents: ["src/**/*.tsx"],
  generates: {
    "./src/gql/": { preset: "client" },
  },
};
export default config;
```

If `Book.title` is renamed to `Book.name`, the next `npx graphql-codegen` run reports that the query uses an unknown field. The problem shows up in CI and not in a user's browser.

### Q86. How do you implement GraphQL in Spring Boot?
Subtopic: Tools and Frameworks

The schema file that matches the controller, `src/main/resources/graphql/schema.graphqls`:

```graphql
type Query {
  book(id: ID!): Book
}
type Book {
  id: ID!
  title: String!
  author: Author
}
type Author {
  id: ID!
  name: String!
}
```

Method names are matched to field names: `book()` serves `Query.book`, and `author(List<Book>)` serves `Book.author`. If you add a query that returns 20 books, Spring calls `author` once with all 20 instead of 20 times.

### Q87. A query makes 500 database calls. How do you fix it?
Subtopic: Performance Incidents

A page shows 499 reviews with the name of each writer:

```text
before:  1 query for reviews + 499 for users          = 500
after:   1 query for reviews + 1 query with IN (...)  = 2
```

If only 40 different people wrote those reviews, DataLoader also removes the duplicates, so the `IN` list has 40 ids. With `reviews(first: 20)`, the page then loads 20 rows instead of 499.

### Q88. One client's query overloads the server. What do you do?
Subtopic: Performance Incidents

The logs, grouped by operation, show one outlier:

```text
operation=ExportOrders  client=partner-x  duration=41000ms
{ users(first: 500) { orders(first: 200) { id total } } }
```

It asks for up to 500 × 200 = 100,000 orders in one request. Block `ExportOrders` for that client now. Then offer a flat, paginated query such as `orders(first: 100, after: $cursor)`, and set a cost limit that rejects the old one before it runs.

### Q89. A user can see another user's orders through a nested field. Why?
Subtopic: Authorization and Errors

The nested field trusts whatever parent it receives:

```js
const before = {
  // any logged-in user can ask { user(id: "8") { orders { total } } }
  User: { orders: (user, _, ctx) => ctx.db.ordersByUser(user.id) },
};

const after = {
  User: { orders: (user, _, ctx) => ctx.orderService.listFor(ctx.user, user.id) },
};
```

`listFor` compares the viewer with the owner. The regression test logs in as user 7, requests the orders of user 8 and expects none back.

### Q90. The whole response became null because one service was down. Why, and how do you fix it?
Subtopic: Authorization and Errors

The home page includes a list from the recommendation service:

```graphql
type Query {
  me: User
  recommendations: [Product!]!   # change to: [Product!]
}
```

When that service is down, `recommendations` cannot be null, so `data` itself becomes `null` and `me` is lost too. After the change, the same failure gives:

```json
{
  "data": { "me": { "name": "Asha" }, "recommendations": null },
  "errors": [{ "message": "Service unavailable", "path": ["recommendations"] }]
}
```

### Q91. After creating an item, the list in the UI does not update. Why?
Subtopic: Client Updates

Two ways to fix it with Apollo Client:

```js
// simple: load the list again (one more request)
const [addBookSimple] = useMutation(ADD_BOOK, { refetchQueries: ["GetBooks"] });

// faster: add the new book to the cached list
const [addBook] = useMutation(ADD_BOOK, {
  update(cache, { data }) {
    cache.modify({
      fields: {
        books: (existing = [], { toReference }) => [...existing, toReference(data.addBook.book)],
      },
    });
  },
});
```

The second assumes that `books` is a plain list and that the mutation returns the book's `id`. For a filtered or sorted list, refetching is usually safer.

### Q92. The mobile team needs one more field. How does that differ from REST?
Subtopic: Client Updates

The app needs the delivery date, and `Order.deliveryDate` is already in the schema. The whole change is one line in the app's query:

```diff
 query GetOrder($id: ID!) {
   order(id: $id) {
     id
     status
+    deliveryDate
   }
 }
```

With REST, someone would have to add the field to `GET /orders/42`, where every client receives it, or build a separate endpoint for mobile.

### Q93. How do you remove a field still used by old mobile apps?
Subtopic: Client Updates

`name` has been replaced by `fullName`, and the old field needs only one line to stay alive:

```js
const resolvers = {
  User: {
    name: (user) => user.fullName,   // deprecated, remove when unused
  },
};
```

An illustrative usage report that supports the decision:

```text
User.name requests per day     app 4.1: 12,400    app 4.2 and later: 0
```

Version 4.1 still depends on it, so keep the field. Once 4.1 is retired or forced to update, delete both the field and the resolver.

### Q94. Design a GraphQL schema for a blog.
Subtopic: Design Decisions

The payloads and the draft rule complete the design:

```graphql
enum PostStatus { DRAFT PUBLISHED }

input AddCommentInput { postId: ID!, text: String! }

type AddCommentPayload {
  comment: Comment
  errors: [UserError!]!
}
type UserError { field: String, message: String! }
```

`Post` gets `status: PostStatus!`. The post service returns a draft only to its author and gives `null` to others. That is why `Query.post` is nullable, while `title` and `body` are not.

### Q95. Would you choose REST or GraphQL for a new project?
Subtopic: Design Decisions

Two projects with different answers:

- **Marketplace** with web, iOS and Android apps, whose screens mix products, sellers, reviews and orders: GraphQL. Each app takes what its screen needs.
- **Currency rates API** for outside developers, with three endpoints and data that changes once an hour: REST. `GET /rates/EUR` is easy to document and to cache in a CDN.

The marketplace would still use REST for payment provider webhooks, because the provider decides the format.
