### Q1. What is a relational database?
Subtopic: Relational Databases

An online shop keeps customers and orders in separate tables, linked by `customer_id`:

```text
customers               orders
id | name               id  | customer_id | amount
1  | Asha               101 | 1           | 500
2  | Ravi               102 | 1           | 250
```

Asha's name is stored once, and both of her orders point to it through the key `1`. Inserting an order with `customer_id = 9` fails if a foreign key is defined.

### Q2. What is SQL, and why is it called declarative?
Subtopic: SQL Language

The same query text can get a different plan after an index is added (PostgreSQL, plan shortened):

```sql
EXPLAIN SELECT * FROM users WHERE email = 'asha@example.com';
-- Seq Scan on users

CREATE INDEX idx_users_email ON users (email);

EXPLAIN SELECT * FROM users WHERE email = 'asha@example.com';
-- Index Scan using idx_users_email on users
```

You changed nothing in the query. The optimizer chose a new way to answer it.

### Q3. What are DDL, DML, DQL, DCL and TCL?
Subtopic: SQL Language

In PostgreSQL, a failed migration can undo its own DDL:

```sql
BEGIN;
CREATE TABLE audit_log (id BIGINT PRIMARY KEY);
ROLLBACK;

SELECT * FROM audit_log;
-- ERROR:  relation "audit_log" does not exist
```

In MySQL the same script leaves the table in place, because `CREATE TABLE` commits implicitly and `ROLLBACK` has nothing left to undo.

### Q4. SQL vs NoSQL: when do you choose which?
Subtopic: Relational Databases

A food delivery app could keep orders, payments and refunds in PostgreSQL, because a refund must update several rows together. The live driver position is written every few seconds and read by a single key, so it fits a key-value store such as Redis. Many systems use both, each for the access pattern it suits.

### Q5. What is NULL?
Subtopic: NULL Handling

Results in PostgreSQL:

```sql
SELECT NULL = NULL;      -- NULL (unknown), not true
SELECT NULL IS NULL;     -- true
SELECT 100 + NULL;       -- NULL
SELECT 'Hi ' || NULL;    -- NULL
```

One missing value makes a whole expression NULL, which is why a full name built from a NULL middle name can come out empty.

### Q6. What is three-valued logic, and how does it cause bugs?
Subtopic: NULL Handling

### Q7. `COALESCE` vs `NULLIF`?
Subtopic: NULL Handling

Combining them treats blank text as missing, then supplies a fallback:

```sql
SELECT COALESCE(NULLIF(TRIM(nickname), ''), first_name, 'Guest') AS display_name
FROM users;
```

With `nickname = '  '` and `first_name = 'Asha'`, `TRIM` gives `''`, `NULLIF` turns that into NULL, and `COALESCE` moves on to `Asha`.

### Q8. `CHAR` vs `VARCHAR` vs `TEXT`?
Subtopic: Data Types

In MySQL, a plain index on a `TEXT` column is rejected until you give a prefix length:

```sql
CREATE TABLE articles (id INT PRIMARY KEY, country CHAR(2), title VARCHAR(200), body TEXT);

CREATE INDEX idx_body ON articles (body);
-- ERROR 1170 (42000): BLOB/TEXT column 'body' used in key specification without a key length

CREATE INDEX idx_body ON articles (body(50));   -- works
```

`CHAR(2)` suits the country code because every value, such as `IN` or `US`, has the same length.

### Q9. Which type should you use for money?
Subtopic: Data Types

PostgreSQL shows the difference directly (output from version 12 or later):

```sql
SELECT 0.1::float8 + 0.2::float8;     -- 0.30000000000000004
SELECT 0.1::numeric + 0.2::numeric;   -- 0.3
```

With integer minor units, a price of 499.99 rupees is stored as `49999` paise, and adding three of them gives exactly `149997`.

### Q10. How should you store dates and times?
Subtopic: Data Types

In PostgreSQL, one `timestamptz` value is displayed differently per session, but it is the same instant:

```sql
CREATE TABLE meetings (starts_at timestamptz);
INSERT INTO meetings VALUES ('2024-01-15 18:00:00+05:30');

SET TIME ZONE 'UTC';
SELECT starts_at FROM meetings;   -- 2024-01-15 12:30:00+00

SET TIME ZONE 'America/New_York';
SELECT starts_at FROM meetings;   -- 2024-01-15 07:30:00-05
```

The original `+05:30` is gone. If you need it, store `Asia/Kolkata` in another column.

### Q11. Should you store JSON in a relational database?
Subtopic: Data Types

A PostgreSQL product table can keep shared fields as real columns and put only the varying ones in `jsonb`:

```sql
CREATE TABLE products (
  id    BIGINT PRIMARY KEY,
  name  TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  attrs JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX idx_products_attrs ON products USING gin (attrs);

SELECT name FROM products WHERE attrs @> '{"color": "red"}';
```

A laptop can store `{"ram_gb": 16}` and a shirt `{"color": "red", "size": "M"}` without empty columns.

### Q12. Explain the different types of keys.
Subtopic: Key Types

Take `employees(id, email, passport_no, name)`, where `id`, `email` and `passport_no` are each unique:

- Super keys include `{id}`, `{id, name}` and `{email, passport_no}`.
- Candidate keys are `{id}`, `{email}` and `{passport_no}`, since nothing can be removed from them.
- If `id` is the primary key, `email` and `passport_no` are alternate keys.

`{id, name}` is not a candidate key because `id` alone is already enough.

### Q13. Primary key vs unique key?
Subtopic: Key Types

A unique column in PostgreSQL accepts several NULLs by default, but not two equal values:

```sql
CREATE TABLE users (id INT PRIMARY KEY, phone TEXT UNIQUE);

INSERT INTO users VALUES (1, NULL), (2, NULL);   -- both rows accepted
INSERT INTO users VALUES (3, '555-0100');
INSERT INTO users VALUES (4, '555-0100');
-- ERROR:  duplicate key value violates unique constraint "users_phone_key"
```

Declaring the column as `UNIQUE NULLS NOT DISTINCT` (15+) would also reject the second NULL.

### Q14. Surrogate vs natural key?
Subtopic: ID Strategy

Suppose `email` is the primary key of `users` and 300 orders reference it. When the user changes their email, all 300 order rows must change too. With a surrogate key, only one row changes (PostgreSQL syntax):

```sql
CREATE TABLE users (
  id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE
);
UPDATE users SET email = 'new@example.com' WHERE id = 7;
```

### Q15. Auto-increment vs UUID primary keys?
Subtopic: ID Strategy

In InnoDB, every secondary index entry also stores the primary key. For 10 million rows and 5 secondary indexes, that is 50 million copies of the key:

```text
BIGINT       8 bytes  x 50,000,000 = 400 MB
BINARY(16)  16 bytes  x 50,000,000 = 800 MB
CHAR(36)    36 bytes  x 50,000,000 = 1.8 GB
```

These are raw key bytes, before page overhead. They show why a UUID stored as text is the most costly choice.

### Q16. What is a foreign key, and what are its referential actions?
Subtopic: Foreign Keys

Items can be deleted with their order, while a customer with orders is protected (PostgreSQL):

```sql
CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id)      -- default: NO ACTION
);
CREATE TABLE order_items (
  id BIGINT PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE
);

DELETE FROM customers WHERE id = 1;
-- ERROR:  update or delete on table "customers" violates foreign key
-- constraint "orders_customer_id_fkey" on table "orders"
```

### Q17. What are the downsides of foreign keys?
Subtopic: Foreign Keys

A support script deletes one customer who has 2,000 orders with 5 items each, and both foreign keys use `ON DELETE CASCADE`:

```sql
DELETE FROM customers WHERE id = 42;   -- PostgreSQL reports: DELETE 1
```

It really removes 1 + 2,000 + 10,000 = 12,001 rows and holds locks on them until commit. The reported count covers only the `customers` table, so the size of the delete is easy to miss.

### Q18. Are foreign key columns indexed automatically?
Subtopic: Foreign Keys

In PostgreSQL, deleting a customer makes the database look for matching orders. Without an index on `orders.customer_id`, that check scans all of `orders` for each deleted customer.

```sql
CREATE INDEX CONCURRENTLY idx_orders_customer_id ON orders (customer_id);
```

To find the problem, run `EXPLAIN ANALYZE` on the delete inside a transaction you roll back. A slow line such as `Trigger for constraint orders_customer_id_fkey` points to the missing index.

### Q19. What constraints does SQL offer?
Subtopic: Integrity Rules

One PostgreSQL table using several constraints:

```sql
CREATE TABLE coupons (
  id         BIGINT PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,
  percent    INT  NOT NULL CHECK (percent BETWEEN 1 AND 100),
  created_by BIGINT REFERENCES users(id),
  active     BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO coupons (id, code, percent) VALUES (1, 'BIG', 150);
-- ERROR:  new row for relation "coupons" violates check constraint "coupons_percent_check"
```

### Q20. Validation in the application or in the database?
Subtopic: Integrity Rules

Two signup requests with the same email arrive together, and the application checks before inserting:

```text
Request A: SELECT ... WHERE email = 'asha@example.com'  -> no rows
Request B: SELECT ... WHERE email = 'asha@example.com'  -> no rows
Request A: INSERT -> ok
Request B: INSERT -> ok without a constraint: duplicate account
                     unique violation with one: show "email already used"
```

Both checks were correct when they ran. Only the unique constraint closes the gap between check and insert.

### Q21. What is the logical execution order of a SELECT?
Subtopic: Query Clauses

`WHERE` runs before the alias exists, but `ORDER BY` runs after (PostgreSQL error shown):

```sql
SELECT id, amount * 1.18 AS gross FROM orders WHERE gross > 1000;
-- ERROR:  column "gross" does not exist

SELECT id, amount * 1.18 AS gross
FROM orders
WHERE amount * 1.18 > 1000
ORDER BY gross DESC;   -- works
```

### Q22. `WHERE` vs `HAVING`?
Subtopic: Query Clauses

### Q23. `DELETE` vs `TRUNCATE` vs `DROP`?
Subtopic: Changing Data

In PostgreSQL, watch the identity counter of a table that holds rows 1 to 3:

```sql
DELETE FROM tasks;
INSERT INTO tasks (title) VALUES ('a') RETURNING id;   -- 4

TRUNCATE tasks;
INSERT INTO tasks (title) VALUES ('b') RETURNING id;   -- 5

TRUNCATE tasks RESTART IDENTITY;
INSERT INTO tasks (title) VALUES ('c') RETURNING id;   -- 1
```

These statements are destructive. A foreign key from another table also makes a plain `TRUNCATE` fail, unless that table is truncated in the same command or `CASCADE` is used.

### Q24. `UNION` vs `UNION ALL`?
Subtopic: Set Operations

Customers live in Pune and Delhi, and one supplier is in Pune:

```sql
SELECT city FROM customers UNION     SELECT city FROM suppliers;  -- 2 rows: Pune, Delhi
SELECT city FROM customers UNION ALL SELECT city FROM suppliers;  -- 3 rows: Pune, Delhi, Pune
```

When merging this year's and last year's payments, use `UNION ALL`. Two genuine payments that look identical would become one under `UNION`, and the total would be wrong.

### Q25. What are `INTERSECT` and `EXCEPT`?
Subtopic: Set Operations

Suppose customers 1, 2 and 3 ordered in January, and 2, 3 and 4 in February:

```sql
SELECT customer_id FROM january_orders
INTERSECT
SELECT customer_id FROM february_orders;   -- 2, 3   (came back)

SELECT customer_id FROM january_orders
EXCEPT
SELECT customer_id FROM february_orders;   -- 1      (did not come back)
```

Swapping the two queries in `EXCEPT` returns 4 instead, the new customer.

### Q26. `DISTINCT` vs `GROUP BY`?
Subtopic: Set Operations

The first query joins every order row and then removes the repeats. The second only asks whether an order exists:

```sql
SELECT DISTINCT c.id, c.name
FROM customers c JOIN orders o ON o.customer_id = c.id;

SELECT c.id, c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

For a customer with 5,000 orders, the join produces 5,000 rows just to return one. The `EXISTS` version can stop at the first match.

### Q27. `IN` vs `BETWEEN` vs `LIKE`?
Subtopic: Query Clauses

### Q28. Are results ordered without `ORDER BY`?
Subtopic: Sorting

Orders 11, 12 and 13 share the same `created_at`, and the page size is 2:

```sql
SELECT id FROM orders ORDER BY created_at LIMIT 2 OFFSET 0;       -- may return 11, 12
SELECT id FROM orders ORDER BY created_at LIMIT 2 OFFSET 2;       -- may return 12

SELECT id FROM orders ORDER BY created_at, id LIMIT 2 OFFSET 2;   -- always 13
```

In the unstable version, order 12 appears on both pages and 13 is never shown.

### Q29. How are NULLs sorted?
Subtopic: Sorting

Listing the most recent logins in PostgreSQL has a surprise, because descending order puts NULLs first:

```sql
SELECT name, last_login FROM users ORDER BY last_login DESC LIMIT 10;
-- users who never logged in fill the top

SELECT name, last_login FROM users ORDER BY last_login DESC NULLS LAST LIMIT 10;
-- real logins first
```

MySQL treats NULL as the lowest value, so the first query already puts NULLs last there.

### Q30. How does `CASE` work?
Subtopic: Query Clauses

### Q31. How do you write an upsert?
Subtopic: Changing Data

Sometimes you only want "insert if missing". In PostgreSQL:

```sql
INSERT INTO tags (name) VALUES ('sql') ON CONFLICT (name) DO NOTHING;   -- INSERT 0 1
INSERT INTO tags (name) VALUES ('sql') ON CONFLICT (name) DO NOTHING;   -- INSERT 0 0
```

This is safe to run twice. An upsert that adds, such as `qty = stock.qty + 5`, is not: starting from 10, a retried request leaves 20 instead of 15.

### Q32. Why avoid `SELECT *` in application code?
Subtopic: Query Clauses

A list page shows 1,000 users, and each row has a 20 KB `profile_html` column. `SELECT *` sends about 20 MB, while `SELECT id, name` at roughly 50 bytes per row sends about 50 KB. If someone later adds a `password_reset_token` column, `SELECT *` also starts passing it to the API layer without any code change.

### Q33. Explain the types of joins.
Subtopic: Join Types

Employees are Asha (dept 10) and Ravi (no dept). Departments are 10 Sales and 20 HR. Joining on `dept_id`:

```text
INNER       Asha-Sales
LEFT        Asha-Sales, Ravi-NULL
RIGHT       Asha-Sales, NULL-HR
FULL OUTER  Asha-Sales, Ravi-NULL, NULL-HR
CROSS       Asha-Sales, Asha-HR, Ravi-Sales, Ravi-HR
```

A self join answers "who is each person's manager?": `employees e LEFT JOIN employees m ON m.id = e.manager_id`.

### Q34. How do you do a full outer join in MySQL?
Subtopic: Join Types

### Q35. `ON` vs `WHERE` in an outer join?
Subtopic: Join Pitfalls

### Q36. Why does a join return more rows than expected?
Subtopic: Join Pitfalls

A customer has 3 orders worth 600 in total and 2 support tickets. Joining both tables gives 3 x 2 = 6 rows, so `SUM(o.amount)` returns 1,200. Aggregating first avoids it:

```sql
SELECT c.name, o.total, t.tickets
FROM customers c
LEFT JOIN (SELECT customer_id, SUM(amount) AS total
           FROM orders GROUP BY customer_id) o ON o.customer_id = c.id
LEFT JOIN (SELECT customer_id, COUNT(*) AS tickets
           FROM tickets GROUP BY customer_id) t ON t.customer_id = c.id;
```

`COUNT(DISTINCT o.id)` can repair a count, but `SUM(DISTINCT o.amount)` is wrong when two orders have the same amount.

### Q37. How do you find rows with no match?
Subtopic: Semi and Anti Joins

### Q38. What is a semi-join?
Subtopic: Semi and Anti Joins

Asha has 3 orders and Ravi has none:

```sql
SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id;
-- Asha, Asha, Asha

SELECT c.name FROM customers c
WHERE c.id IN (SELECT customer_id FROM orders);
-- Asha
```

In a PostgreSQL plan this often appears as `Hash Semi Join` or `Nested Loop Semi Join`.

### Q39. Do joins match NULLs?
Subtopic: Join Pitfalls

Two tables each have a row with `region = NULL`. The first join does not pair them, and the others do:

```sql
SELECT * FROM a JOIN b ON a.region = b.region;                      -- no match on NULL
SELECT * FROM a JOIN b ON a.region IS NOT DISTINCT FROM b.region;   -- PostgreSQL
SELECT * FROM a JOIN b ON a.region <=> b.region;                    -- MySQL
```

This matters when comparing two copies of a table, where NULL should count as equal to NULL.

### Q40. Does the order of tables in a join matter?
Subtopic: Join Types

Swapping the tables in an outer join asks a different question:

```sql
-- Every customer, including those with no orders
SELECT c.name, o.id FROM customers c LEFT JOIN orders o ON o.customer_id = c.id;

-- Every order, including those with no matching customer
SELECT c.name, o.id FROM orders o LEFT JOIN customers c ON o.customer_id = c.id;
```

In PostgreSQL, `join_collapse_limit` (default 8) limits how many explicitly joined tables the planner will reorder freely.

### Q41. `USING` and `NATURAL JOIN`: should you use them?
Subtopic: Join Pitfalls

`employees` and `departments` share only `dept_id`, so this works at first:

```sql
SELECT * FROM employees NATURAL JOIN departments;
```

Later a migration adds `updated_at` to both tables. The same query now means `ON e.dept_id = d.dept_id AND e.updated_at = d.updated_at`. Almost no rows match, and no error is raised. `JOIN departments USING (dept_id)` keeps working as before.

### Q42. What types of subquery exist?
Subtopic: Subquery Types

All three kinds, on `employees` and `departments`:

```sql
-- Scalar: one value
SELECT name FROM employees WHERE salary = (SELECT MAX(salary) FROM employees);

-- Derived table: rows used in FROM
SELECT AVG(headcount) FROM
  (SELECT COUNT(*) AS headcount FROM employees GROUP BY dept_id) AS t;

-- Correlated: uses d.id from the outer query
SELECT d.name, (SELECT COUNT(*) FROM employees e WHERE e.dept_id = d.id) AS staff
FROM departments d;
```

A scalar subquery that returns two rows raises an error, so make sure it can only return one.

### Q43. Correlated vs non-correlated subquery?
Subtopic: Subquery Types

### Q44. `EXISTS` vs `IN`?
Subtopic: Membership Tests

How each one treats NULL in PostgreSQL:

```sql
SELECT 5 IN (5, NULL);         -- true
SELECT 5 IN (1, NULL);         -- NULL, not false
SELECT EXISTS (SELECT NULL);   -- true: a row exists, its content is ignored
```

In a `WHERE` clause, `IN` returning NULL just means the row is not kept, so plain `IN` is safe. The trouble starts when you negate it.

### Q45. What is the `NOT IN` with NULL trap?
Subtopic: Membership Tests

### Q46. What is a CTE?
Subtopic: Common Table Expressions

### Q47. CTE vs subquery vs temporary table?
Subtopic: Common Table Expressions

A PostgreSQL report script that needs the same expensive result in several queries can use a temporary table:

```sql
CREATE TEMP TABLE month_totals AS
SELECT customer_id, SUM(amount) AS total
FROM orders
WHERE created_at >= '2024-06-01' AND created_at < '2024-07-01'
GROUP BY customer_id;

CREATE INDEX ON month_totals (total);
ANALYZE month_totals;

SELECT * FROM month_totals ORDER BY total DESC LIMIT 10;
SELECT COUNT(*) FROM month_totals WHERE total > 10000;
```

With a CTE, `orders` would be aggregated again for each of the two final statements.

### Q48. What is a recursive CTE?
Subtopic: Common Table Expressions

### Q49. What is a `LATERAL` join?
Subtopic: Subquery Types

### Q50. `COUNT(*)` vs `COUNT(1)` vs `COUNT(col)`?
Subtopic: Counting and NULLs

A table of 4 users with phones `111`, `111`, NULL and `222`:

```sql
SELECT COUNT(*), COUNT(1), COUNT(phone), COUNT(DISTINCT phone) FROM users;
-- 4 | 4 | 3 | 2
```

The common bug is after a `LEFT JOIN`: a customer with no orders gets `COUNT(*) = 1`, because one row with NULLs is still a row. Use `COUNT(o.id)` to get 0.

### Q51. How do aggregates treat NULLs?
Subtopic: Counting and NULLs

A product has ratings 5, 3 and NULL:

```sql
SELECT AVG(rating)              FROM reviews;   -- (5 + 3) / 2 = 4
SELECT AVG(COALESCE(rating, 0)) FROM reviews;   -- (5 + 3 + 0) / 3 = about 2.67

SELECT SUM(amount)              FROM orders WHERE customer_id = 999;   -- NULL, no rows
SELECT COALESCE(SUM(amount), 0) FROM orders WHERE customer_id = 999;   -- 0
```

Choose between the two averages on purpose: "not rated" and "rated zero" are different facts.

### Q52. Which columns may appear in `SELECT` with `GROUP BY`?
Subtopic: Grouping

With `customers.id` as the primary key, PostgreSQL accepts the first query and rejects the second:

```sql
SELECT c.id, c.name, COUNT(o.id)
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id;      -- fine: name depends on the primary key

SELECT c.city, c.name, COUNT(*) FROM customers c GROUP BY c.city;
-- ERROR:  column "c.name" must appear in the GROUP BY clause
-- or be used in an aggregate function
```

A city has many names, so the second query has no single right answer to show.

### Q53. What is conditional aggregation?
Subtopic: Grouping

### Q54. What is a window function? How does it differ from `GROUP BY`?
Subtopic: Window Basics

### Q55. `ROW_NUMBER` vs `RANK` vs `DENSE_RANK`?
Subtopic: Ranking and Offsets

`ROW_NUMBER` is the usual tool for removing duplicates. In PostgreSQL, this keeps the lowest `id` for each email:

```sql
DELETE FROM users u
USING (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
  FROM users
) d
WHERE u.id = d.id AND d.rn > 1;
```

`RANK` would not work with `ORDER BY email`, because all copies would tie at 1. This statement is destructive, so run the inner `SELECT` first to check the rows.

### Q56. What do `LAG` and `LEAD` do?
Subtopic: Ranking and Offsets

Monthly sales of 100, 150 and 120:

```sql
SELECT month, amount,
       amount - LAG(amount) OVER (ORDER BY month) AS diff,
       LEAD(amount) OVER (ORDER BY month)         AS next_month
FROM sales ORDER BY month;
```

```text
month   | amount | diff | next_month
2024-01 |    100 | NULL |        150
2024-02 |    150 |   50 |        120
2024-03 |    120 |  -30 |       NULL
```

`LAG(amount, 1, 0)` would return 0 instead of NULL for the first row's previous value.

### Q57. What is a window frame? What is the default trap?
Subtopic: Window Basics

### Q58. How do you filter on a window function?
Subtopic: Window Basics

The two highest paid people in each department:

```sql
WITH ranked AS (
  SELECT name, dept_id, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, id) AS rn
  FROM employees
)
SELECT name, dept_id, salary FROM ranked WHERE rn <= 2;
```

Putting `ROW_NUMBER()` in `WHERE` directly fails. PostgreSQL says `window functions are not allowed in WHERE`.

### Q59. What are `ROLLUP`, `CUBE` and `GROUPING SETS`?
Subtopic: Grouping

PostgreSQL, with sales of 100 and 150 in the first two months of 2024 and 200 in January 2025:

```sql
SELECT year, month, SUM(amount) FROM sales
GROUP BY ROLLUP (year, month) ORDER BY year, month;
```

```text
2024 | 1    | 100
2024 | 2    | 150
2024 | NULL | 250   <- 2024 total
2025 | 1    | 200
2025 | NULL | 200   <- 2025 total
NULL | NULL | 450   <- grand total
```

`GROUPING(month)` returns 1 on the total rows, which tells them apart from a real NULL month.

### Q60. How do you concatenate values from a group?
Subtopic: Grouping

Listing each article's tags in MySQL, without repeats and with a higher length limit:

```sql
SET SESSION group_concat_max_len = 100000;

SELECT article_id, GROUP_CONCAT(DISTINCT tag ORDER BY tag SEPARATOR ', ') AS tags
FROM article_tags
GROUP BY article_id;
-- 1 | database, mysql, sql
```

At the default limit, a group with 300 tags of 10 characters needs about 3,600 bytes and is cut at 1,024. MySQL raises only a warning, so the loss is easy to miss.

### Q61. What is normalization, and why do it?
Subtopic: Normal Forms

One table holds everything about orders:

```text
order_id | customer | customer_city | amount
101      | Asha     | Pune          | 500
102      | Asha     | Pune          | 250
103      | Ravi     | Delhi         | 900
```

- **Update anomaly:** Asha moves, and only row 101 is changed, so she now has two cities.
- **Delete anomaly:** deleting order 103 also removes everything known about Ravi.
- **Insert anomaly:** a new customer cannot be saved until they order.

Moving `customer` and `customer_city` to a `customers` table fixes all three.

### Q62. Explain 1NF, 2NF, 3NF and BCNF.
Subtopic: Normal Forms

BCNF is the one people struggle to illustrate. In `enrollment(student, course, teacher)`, each teacher teaches only one course, and a student has one teacher per course:

```text
student | course | teacher
Asha    | SQL    | Mr. Rao
Ravi    | SQL    | Mr. Rao
Asha    | Java   | Ms. Shah
```

The key is `(student, course)`, but `teacher` determines `course` and is not a candidate key. It is in 3NF, not BCNF, and "Mr. Rao teaches SQL" is repeated. Split it into `teachers(teacher, course)` and `student_teachers(student, teacher)`.

### Q63. What are 4NF and 5NF?
Subtopic: Normal Forms

Asha has 3 skills and speaks 2 languages. In one table `(employee, skill, language)`, every combination must be stored:

```text
Asha | SQL  | English      Asha | SQL  | Hindi
Asha | Java | English      Asha | Java | Hindi
Asha | AWS  | English      Asha | AWS  | Hindi
```

That is 3 x 2 = 6 rows, and learning a third language adds 3 more. After splitting into `employee_skills` (3 rows) and `employee_languages` (2 rows), a new language is just one row.

### Q64. When would you denormalize?
Subtopic: Denormalization

A feed shows the comment count of every post. Counting comments on each page view is slow, so the count is cached on the post and kept in sync in the same transaction:

```sql
BEGIN;
INSERT INTO comments (post_id, body) VALUES (7, 'Nice post');
UPDATE posts SET comment_count = comment_count + 1 WHERE id = 7;
COMMIT;
```

The cost is visible: every comment now also locks the post row, so a very popular post can become a bottleneck. A scheduled job should compare the cached number with the real count.

### Q65. How do you model one-to-one, one-to-many and many-to-many?
Subtopic: Relationship Modeling

### Q66. How do you store a hierarchy?
Subtopic: Relationship Modeling

For the category path Electronics (1) > Phones (4) > Android (9), a closure table stores every pair:

```text
ancestor | descendant | depth
1        | 1          | 0
1        | 4          | 1
1        | 9          | 2
4        | 4          | 0
4        | 9          | 1
9        | 9          | 0
```

```sql
SELECT descendant FROM category_paths WHERE ancestor = 1 AND depth > 0;   -- 4, 9
```

An adjacency list needs only 3 rows for the same tree, but reading the subtree takes a recursive CTE.

### Q67. How do you represent inheritance in tables?
Subtopic: Relationship Modeling

Payments by card and by UPI, using the class table approach:

```sql
CREATE TABLE payments (
  id BIGINT PRIMARY KEY, amount DECIMAL(12,2) NOT NULL, type VARCHAR(10) NOT NULL
);
CREATE TABLE card_payments (
  payment_id BIGINT PRIMARY KEY, last4 CHAR(4) NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES payments(id)
);
CREATE TABLE upi_payments (
  payment_id BIGINT PRIMARY KEY, upi_id VARCHAR(100) NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES payments(id)
);
```

`last4` can be `NOT NULL` here. In a single table it would have to be nullable, because UPI rows have no card.

### Q68. What is the EAV anti-pattern?
Subtopic: Design Trade-offs

Finding red shirts in size M with EAV needs one join per attribute:

```sql
SELECT p.id FROM products p
JOIN product_attrs c ON c.product_id = p.id AND c.name = 'color' AND c.value = 'red'
JOIN product_attrs s ON s.product_id = p.id AND s.name = 'size'  AND s.value = 'M';
```

With real columns it is `WHERE color = 'red' AND size = 'M'`. EAV also stores a price as text, so nothing stops `value = 'cheap'`, and `'100' < '20'` is true when compared as strings.

### Q69. Soft delete: pros and cons?
Subtopic: Design Trade-offs

### Q70. OLTP vs OLAP? Star vs snowflake schema?
Subtopic: Denormalization

Placing one order at checkout is OLTP: a few rows, a few milliseconds. This report on a star schema is OLAP:

```sql
SELECT d.year, p.category, SUM(f.amount) AS revenue
FROM fact_sales f
JOIN dim_date d    ON d.date_key = f.date_key
JOIN dim_product p ON p.product_key = f.product_key
GROUP BY d.year, p.category;
```

In a snowflake schema, `category` would move to its own `dim_category` table, adding one more join but storing each category name once.

### Q71. What is an index, and what does it cost?
Subtopic: Index Structure

A PostgreSQL table with a primary key and 4 more indexes has 6 structures to maintain: the table itself and 5 indexes. Inserting one row normally writes to all 6. In return, looking up one user by email among a million rows reads a few pages instead of the entire table.

### Q72. How does a B+ tree index work?
Subtopic: Index Structure

If each page holds about 500 keys, the reach grows by 500 times per level:

```text
1 level   500
2 levels  500 x 500       = 250,000
3 levels  500 x 500 x 500 = 125,000,000
```

So finding one row among 125 million takes 3 page reads, and the upper pages are usually already in memory. For `BETWEEN 100 AND 200`, the engine finds 100 once and then follows the linked leaf pages.

### Q73. Clustered vs non-clustered index?
Subtopic: Index Structure

With an InnoDB table `users(id PRIMARY KEY, email, name)` and an index on `email`:

```sql
SELECT name FROM users WHERE email = 'asha@example.com';
```

```text
1. Search the email index  -> finds id = 42
2. Search the clustered index for id = 42 -> finds the full row, reads name
```

`SELECT id FROM users WHERE email = ...` stops after step 1, because the secondary index already holds the primary key.

### Q74. What index types exist?
Subtopic: Index Structure

Creating some of them in PostgreSQL:

```sql
CREATE INDEX idx_orders_created ON orders (created_at);               -- B-tree
CREATE INDEX idx_sessions_token ON sessions USING hash (token);       -- token = '...'
CREATE INDEX idx_products_attrs ON products USING gin (attrs);        -- attrs @> '{"color":"red"}'
CREATE INDEX idx_shops_location ON shops USING gist (location);       -- nearest shops
CREATE INDEX idx_logs_created ON logs USING brin (created_at);        -- append-only logs
```

The BRIN index stores one small summary per block range, so it stays tiny even when the log table is very large.

### Q75. What is a composite index and the leftmost prefix rule?
Subtopic: Composite and Covering Indexes

With `CREATE INDEX idx_addr ON addresses (country, city, zip);`:

```sql
WHERE country = 'IN'                                     -- uses country
WHERE country = 'IN' AND city = 'Pune'                   -- uses country, city
WHERE city = 'Pune' AND country = 'IN'                   -- same: AND order is irrelevant
WHERE country = 'IN' AND zip = '411001'                  -- seeks on country, filters zip
WHERE city = 'Pune'                                      -- cannot seek
```

It works like a phone book sorted by last name, then first name: finding everyone called "Asha" means reading the whole book.

### Q76. How do you choose the column order?
Subtopic: Composite and Covering Indexes

### Q77. What is a covering index?
Subtopic: Composite and Covering Indexes

In PostgreSQL, adding `amount` to the index avoids reading the table:

```sql
CREATE INDEX idx_orders_cust_amount ON orders (customer_id) INCLUDE (amount);

EXPLAIN (ANALYZE, COSTS OFF) SELECT amount FROM orders WHERE customer_id = 42;
```

Look for these lines in the plan:

```text
Index Only Scan using idx_orders_cust_amount on orders
  Index Cond: (customer_id = 42)
  Heap Fetches: 0
```

A high `Heap Fetches` number means many pages are not marked as all-visible, so the table is still read. Running `VACUUM orders` helps.

### Q78. Why is my index not being used?
Subtopic: Index Usage

In MySQL, `phone` is `VARCHAR(20)` with an index:

```sql
EXPLAIN SELECT * FROM users WHERE phone = 9876543210;     -- type: ALL (full scan)
EXPLAIN SELECT * FROM users WHERE phone = '9876543210';   -- type: ref (uses the index)
```

Without quotes, MySQL must convert every stored string to a number before comparing. PostgreSQL refuses instead, with `operator does not exist: character varying = bigint`.

### Q79. What does "sargable" mean?
Subtopic: Index Usage

### Q80. Should you index a low-cardinality column?
Subtopic: Index Usage

A PostgreSQL `jobs` table has 1,000,000 rows, of which 500 are `PENDING`:

```sql
CREATE INDEX idx_jobs_pending ON jobs (created_at) WHERE status = 'PENDING';

SELECT id FROM jobs WHERE status = 'PENDING' ORDER BY created_at LIMIT 10;
```

The index holds only about 500 entries and is already sorted. A full index on `status` would have 1,000,000 entries, and searching it for `DONE` would match almost the whole table, so the planner would choose a scan anyway.

### Q81. How do you index for text search?
Subtopic: Index Usage

A search box that must find "phone" inside "Headphones" can use trigrams in PostgreSQL:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_products_name_trgm ON products USING gin (name gin_trgm_ops);

SELECT name FROM products WHERE name ILIKE '%phone%';   -- can use the index
```

Full-text search would not match here, because it compares whole words (after stemming), and "Headphones" is a different word from "phone".

### Q82. How do you find unused or redundant indexes?
Subtopic: Index Maintenance

Listing the largest never-used indexes in PostgreSQL, leaving out unique ones because they enforce a rule even when never scanned:

```sql
SELECT s.indexrelid::regclass AS index_name,
       pg_size_pretty(pg_relation_size(s.indexrelid)) AS size
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0 AND NOT i.indisunique
ORDER BY pg_relation_size(s.indexrelid) DESC;
```

In MySQL 8.0, try hiding one first: `ALTER TABLE orders ALTER INDEX idx_old INVISIBLE;`. Changing it back to `VISIBLE` is immediate, unlike rebuilding it.

### Q83. How do you add an index in production without blocking?
Subtopic: Index Maintenance

Cleaning up after a failed concurrent build in PostgreSQL:

```sql
CREATE INDEX CONCURRENTLY idx_orders_status ON orders (status);
-- cancelled halfway

SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;
-- idx_orders_status

DROP INDEX CONCURRENTLY idx_orders_status;
-- then run the CREATE again
```

The invalid index is not used by queries, but it still slows down writes. Migration tools often wrap scripts in a transaction, so this statement needs that turned off.

### Q84. How do you optimize a slow query?
Subtopic: Tuning Workflow

An order history page is slow. In PostgreSQL, `EXPLAIN (ANALYZE, BUFFERS)` shows a `Seq Scan on orders` with `Rows Removed by Filter: 1999980` to return 20 rows.

```sql
CREATE INDEX CONCURRENTLY idx_orders_cust_created
  ON orders (customer_id, created_at DESC);
```

Running the same command again should now show an index scan that touches far fewer buffers. If the plan has not changed, the index does not match the filter, or the table needs `ANALYZE`.

### Q85. How do you read `EXPLAIN`?
Subtopic: Execution Plans

Part of a PostgreSQL plan, where the numbers need multiplying by `loops`:

```text
Nested Loop  (actual time=0.05..1080.00 rows=150000 loops=1)
  ->  Seq Scan on customers  (actual time=0.01..12.00 rows=50000 loops=1)
  ->  Index Scan using idx_orders_customer on orders
        (actual time=0.010..0.020 rows=3 loops=50000)
```

The index scan looks fast at 0.020 ms, but 0.020 ms x 50,000 loops = 1,000 ms, which is nearly all of the time. It also returned 3 x 50,000 = 150,000 rows. A hash join may be better here.

### Q86. Seq scan vs index scan vs bitmap scan?
Subtopic: Execution Plans

PostgreSQL can combine two single-column indexes for an `OR`:

```sql
EXPLAIN (COSTS OFF)
SELECT * FROM orders WHERE customer_id = 42 OR status = 'PENDING';
```

```text
Bitmap Heap Scan on orders
  Recheck Cond: ((customer_id = 42) OR (status = 'PENDING'::text))
  ->  BitmapOr
        ->  Bitmap Index Scan on idx_orders_customer
              Index Cond: (customer_id = 42)
        ->  Bitmap Index Scan on idx_orders_status
              Index Cond: (status = 'PENDING'::text)
```

If most orders were `PENDING`, a sequential scan would be the cheaper choice.

### Q87. What are the main join algorithms?
Subtopic: Execution Plans

Two joins on the same tables, with 1 million customers and 10 million orders:

- Orders of the 20 customers in one small town: a **nested loop** does about 20 index lookups on `orders.customer_id`.
- Total spend per customer for everyone: a nested loop would need 1 million lookups, so a **hash join** builds a hash table of customers and reads `orders` once.

If the planner wrongly expects 20 customers and gets 200,000, it may pick the nested loop, and the query becomes very slow. Bad row estimates often show up this way.

### Q88. What are table statistics?
Subtopic: Execution Plans

A table has 1,000,000 addresses. The filter `city = 'Pune'` matches 1%, and `zip = '411001'` matches 0.1%, all of them in Pune. Assuming the columns are independent, the planner estimates 1,000,000 x 0.01 x 0.001 = 10 rows, but the real answer is 1,000. PostgreSQL can learn the link:

```sql
CREATE STATISTICS st_city_zip (dependencies) ON city, zip FROM addresses;
ANALYZE addresses;
```

### Q89. Why is `OFFSET` pagination slow? What is better?
Subtopic: Query Patterns

### Q90. What is the N+1 query problem?
Subtopic: Query Patterns

Showing 50 orders with their customer names, as seen in the query log:

```text
SELECT * FROM orders LIMIT 50
SELECT * FROM customers WHERE id = 1
SELECT * FROM customers WHERE id = 2
... 50 customer queries, 51 in total
```

With a 2 ms round trip, that is about 100 ms of waiting on the network alone. One batched query replaces the 50:

```sql
SELECT id, name FROM customers WHERE id IN (1, 2, 3 /* ... */);
```

### Q91. How do you speed up bulk inserts?
Subtopic: Bulk Operations

Inserting 100,000 rows one at a time with a 1 ms round trip spends 100 seconds on the network. In batches of 1,000 it is 100 round trips, or 0.1 seconds, plus the actual write work.

```sql
INSERT INTO products (sku, name, price) VALUES
  ('A1', 'Pen', 10.00),
  ('A2', 'Book', 120.00),
  ('A3', 'Bag', 900.00);
```

For a file, `psql` can stream it to PostgreSQL:

```text
\copy products (sku, name, price) FROM 'products.csv' WITH (FORMAT csv, HEADER true)
```

### Q92. How do you delete millions of rows safely?
Subtopic: Bulk Operations

### Q93. Why is `COUNT(*)` slow on a large table?
Subtopic: Query Patterns

PostgreSQL keeps an estimate that can be read instantly:

```sql
SELECT reltuples::bigint AS estimated_rows
FROM pg_class
WHERE oid = 'public.orders'::regclass;
```

It is refreshed by `VACUUM` and `ANALYZE`, and is `-1` if neither has run yet. That is good enough for "about 12 million orders". For a paginated list, fetching 21 rows to show 20 tells you whether there is a next page without any count.

### Q94. A query is fast in the SQL client but slow in the application. Why?
Subtopic: Tuning Workflow

In PostgreSQL, a driver may use a prepared statement whose generic plan does not suit your value. You can reproduce it in the client:

```sql
PREPARE by_status(text) AS SELECT * FROM orders WHERE status = $1;

SET plan_cache_mode = force_generic_plan;
EXPLAIN ANALYZE EXECUTE by_status('REFUNDED');   -- one plan for any status

SET plan_cache_mode = force_custom_plan;
EXPLAIN ANALYZE EXECUTE by_status('REFUNDED');   -- plan for this rare status
```

If only the first is slow, the generic plan is the cause. By default, PostgreSQL uses custom plans for the first five executions before it considers a generic one, so the slowdown can appear later.

### Q95. What is a transaction? Explain ACID.
Subtopic: ACID

### Q96. How does the database implement ACID internally?
Subtopic: ACID

The server loses power during two transfers:

```text
T1: changes written to the log, COMMIT flushed to disk, client told "ok"
T2: changes written to the log, no COMMIT yet
--- power failure ---
Restart: replay the log
T1: its changes are restored, even if the data pages were never written (durability)
T2: its changes are undone or stay invisible (atomicity)
```

This is why commit speed depends on log flush speed. PostgreSQL's `synchronous_commit = off` makes commits faster, but the last few can be lost in a crash.

### Q97. What are the read anomalies?
Subtopic: Isolation Levels

A lost update on a balance of 100, where two requests each add money:

```text
T1: reads 100
T2: reads 100
T1: writes 100 + 50 = 150, commits
T2: writes 100 + 30 = 130, commits
```

The final balance is 130 instead of 180, so the 50 has vanished. `UPDATE accounts SET balance = balance + 30 WHERE id = 1` avoids it, because the database reads the current value while holding the row lock.

### Q98. Explain the isolation levels.
Subtopic: Isolation Levels

The same transaction reads a balance twice, while another session changes it from 100 to 80 in between (PostgreSQL):

```sql
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id = 1;   -- 100
-- another session: UPDATE accounts SET balance = 80 WHERE id = 1; and commits
SELECT balance FROM accounts WHERE id = 1;   -- still 100
COMMIT;
```

Under Read Committed, the second read returns 80. A report that adds up several tables usually wants the first behavior.

### Q99. How do MySQL and PostgreSQL differ at Repeatable Read?
Subtopic: Isolation Levels

Stock is 10, both sessions use Repeatable Read, and the application computes the new value:

```text
T1: SELECT qty FROM stock WHERE id = 1;      -> 10
T2: UPDATE stock SET qty = 7 WHERE id = 1;   COMMIT   (sold 3)
T1: UPDATE stock SET qty = 9 WHERE id = 1;            (sold 1)

PostgreSQL: ERROR:  could not serialize access due to concurrent update
MySQL:      succeeds, qty = 9, and the sale of 3 is lost
```

In MySQL, read with `SELECT ... FOR UPDATE`, or write `SET qty = qty - 1`.

### Q100. What is MVCC?
Subtopic: MVCC and Vacuum

A long report runs while a purchase changes the same row:

```text
Report:   BEGIN (Repeatable Read), reads stock = 10
Purchase: UPDATE stock SET qty = 9, COMMIT       does not wait for the report
Report:   reads again, still sees qty = 10       does not wait for the purchase
Report:   COMMIT
```

Two versions of the row exist until the report ends. Two **writers** on the same row still block each other, because MVCC removes only the reader-writer conflict.

### Q101. What does `VACUUM` do in PostgreSQL?
Subtopic: MVCC and Vacuum

Finding the PostgreSQL tables with the most dead rows:

```sql
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 5;
```

If a busy table has more dead than live rows, let autovacuum start earlier. This triggers it at about 2% dead rows instead of the default 20%:

```sql
ALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.02);
```

### Q102. Shared vs exclusive locks?
Subtopic: Locking

Adding an item to a cart must not race with the cart being closed:

```text
T1: SELECT * FROM carts WHERE id = 5 FOR SHARE;    gets a shared lock
T2: SELECT * FROM carts WHERE id = 5 FOR SHARE;    also gets one, no waiting
T3: UPDATE carts SET status = 'CLOSED' WHERE id = 5;   waits for T1 and T2
```

If T1 and T2 now both try to update cart 5, each waits for the other's shared lock and a deadlock follows. When you plan to update the row, take `FOR UPDATE` from the start.

### Q103. What are gap and next-key locks?
Subtopic: Locking

An InnoDB table has an index on `amount` with the values 10, 20 and 30. At Repeatable Read, using that index:

```sql
-- Session 1
BEGIN;
SELECT * FROM orders WHERE amount BETWEEN 15 AND 25 FOR UPDATE;

-- Session 2
INSERT INTO orders (amount) VALUES (22);   -- waits: inside the locked gap
INSERT INTO orders (amount) VALUES (35);   -- succeeds: outside the range
```

Session 2 waits even though no row with 22 exists. Under Read Committed, InnoDB does not use gap locks for this search, so the first insert would also succeed.

### Q104. Optimistic vs pessimistic locking?
Subtopic: Locking

### Q105. What is a deadlock, and how do you handle it?
Subtopic: Locking

Two transfers run at once in opposite directions:

```text
T1: UPDATE accounts ... WHERE id = 1    locks 1
T2: UPDATE accounts ... WHERE id = 2    locks 2
T1: UPDATE accounts ... WHERE id = 2    waits for T2
T2: UPDATE accounts ... WHERE id = 1    waits for T1 -> deadlock
```

MySQL aborts one with error 1213, and PostgreSQL with `deadlock detected` (SQLSTATE 40P01). If both transfers lock the lower account id first, T2 simply waits for T1 and no deadlock is possible.

### Q106. What does `SKIP LOCKED` do?
Subtopic: Locking

### Q107. What is write skew? Give an example.
Subtopic: Isolation Levels

Fixing the on-call case in PostgreSQL by locking the rows the rule depends on:

```sql
BEGIN;
SELECT id FROM doctors WHERE shift_id = 7 AND on_call FOR UPDATE;
-- the application continues only if 2 or more rows came back
UPDATE doctors SET on_call = FALSE WHERE id = 1;
COMMIT;
```

At Read Committed, the second doctor's `SELECT` waits, then rechecks the rows and returns only one, so the application refuses. With `SERIALIZABLE` and no explicit locks, one transaction fails with `could not serialize access due to read/write dependencies among transactions` and is retried.

### Q108. What is a savepoint?
Subtopic: Transaction Control

An order should be saved even if the optional coupon fails (PostgreSQL):

```sql
BEGIN;
INSERT INTO orders (id, amount) VALUES (101, 500);

SAVEPOINT coupon;
INSERT INTO coupon_uses (coupon_id, user_id) VALUES (3, 7);
-- ERROR:  duplicate key value violates unique constraint ...
ROLLBACK TO SAVEPOINT coupon;

COMMIT;   -- order 101 is saved, without the coupon
```

Without the savepoint, `COMMIT` would end in a rollback and the order would be lost as well.

### Q109. Why are long transactions harmful?
Subtopic: Transaction Control

Finding transactions open for more than 5 minutes in PostgreSQL:

```sql
SELECT pid, state, now() - xact_start AS open_for, left(query, 60) AS last_query
FROM pg_stat_activity
WHERE xact_start < now() - interval '5 minutes'
ORDER BY xact_start;
```

The state `idle in transaction` usually means the application began a transaction and is busy elsewhere, for example waiting for a payment API. Setting `idle_in_transaction_session_timeout = '60s'` ends such sessions automatically.

### Q110. What is two-phase commit? What are the alternatives?
Subtopic: Transaction Control

PostgreSQL exposes both phases as commands. The database holding the sender's account runs this, and the receiver's database does the same with its own update:

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
PREPARE TRANSACTION 'transfer-42';   -- phase 1: promise to commit

COMMIT PREPARED 'transfer-42';       -- phase 2: only after all have prepared
```

If the coordinator dies between the phases, the row on account 1 stays locked until someone resolves it by hand, and `pg_prepared_xacts` lists it. The feature is off by default (`max_prepared_transactions = 0`).

### Q111. View vs materialized view?
Subtopic: Views and Derived Data

A sales dashboard in PostgreSQL reads a stored summary instead of scanning all orders:

```sql
CREATE MATERIALIZED VIEW daily_sales AS
SELECT created_at::date AS day, SUM(amount) AS total
FROM orders GROUP BY created_at::date;

CREATE UNIQUE INDEX ON daily_sales (day);

REFRESH MATERIALIZED VIEW CONCURRENTLY daily_sales;
```

If a job refreshes it every 10 minutes, an order placed just now can be missing for up to about 10 minutes. With an ordinary view it would appear at once, but every page load would repeat the aggregation.

### Q112. Can you update data through a view?
Subtopic: Views and Derived Data

In PostgreSQL, the check option stops an update that would make the row disappear from the view:

```sql
CREATE VIEW active_users AS
SELECT id, email, status FROM users WHERE status = 'ACTIVE'
WITH CHECK OPTION;

UPDATE active_users SET email = 'new@example.com' WHERE id = 5;   -- works
UPDATE active_users SET status = 'CLOSED' WHERE id = 5;
-- ERROR:  new row violates check option for view "active_users"
```

### Q113. Stored procedure vs function?
Subtopic: Stored Code

One of each in PostgreSQL:

```sql
CREATE FUNCTION with_tax(amount numeric) RETURNS numeric
LANGUAGE sql IMMUTABLE AS $$ SELECT round(amount * 1.18, 2) $$;

SELECT id, with_tax(amount) FROM orders;   -- 100 becomes 118.00

CREATE PROCEDURE close_order(p_id bigint)
LANGUAGE sql AS $$
  UPDATE orders SET status = 'CLOSED' WHERE id = p_id;
$$;

CALL close_order(101);
```

The function is used inside a query for every row. The procedure stands alone as its own statement.

### Q114. Business logic in stored procedures: good or bad?
Subtopic: Stored Code

Applying monthly interest to 2 million accounts suits a procedure: the data never leaves the server, and one statement replaces 2 million reads and writes over the network. A rule such as "gold customers get free delivery above 500" belongs in application code, where it changes often, needs unit tests and is easy to review in a pull request.

### Q115. What is a trigger? When should you avoid it?
Subtopic: Stored Code

Recording price changes in PostgreSQL (11+):

```sql
CREATE FUNCTION log_price_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO price_history (product_id, old_price, new_price, changed_at)
  VALUES (OLD.id, OLD.price, NEW.price, now());
  RETURN NEW;
END $$;

CREATE TRIGGER trg_price_change
AFTER UPDATE OF price ON products
FOR EACH ROW WHEN (OLD.price IS DISTINCT FROM NEW.price)
EXECUTE FUNCTION log_price_change();
```

It works even for manual fixes made in a SQL client. But an update of 1 million prices now also inserts 1 million history rows, and nothing in the `UPDATE` hints at that.

### Q116. What is a cursor?
Subtopic: Stored Code

Reading a large PostgreSQL table in pieces for an export:

```sql
BEGIN;
DECLARE order_cur CURSOR FOR SELECT id, amount FROM orders ORDER BY id;
FETCH 1000 FROM order_cur;   -- first 1,000 rows
FETCH 1000 FROM order_cur;   -- next 1,000 rows
CLOSE order_cur;
COMMIT;
```

By contrast, looping over a cursor to raise each salary by 10% runs one update per row. `UPDATE employees SET salary = salary * 1.10` does the same in a single statement.

### Q117. What is a generated column?
Subtopic: Views and Derived Data

Indexing a field inside JSON in MySQL:

```sql
ALTER TABLE events
  ADD COLUMN user_id BIGINT GENERATED ALWAYS AS (payload->>'$.userId') VIRTUAL;

CREATE INDEX idx_events_user ON events (user_id);

SELECT id FROM events WHERE user_id = 42;   -- can use the index
```

The column cannot get out of step with the JSON, because you are not allowed to write to it directly. A simple stored case is `line_total` computed from `qty * unit_price`.

### Q118. How do you scale a relational database?
Subtopic: Scaling Strategy

A shop's database is at 90% CPU. The team might go through these steps in order:

1. An index removes the most expensive full scan, and CPU drops to 50%.
2. Product pages are cached in Redis for 60 seconds.
3. Reports move to a read replica.
4. Orders older than 3 years go to an archive.

At this point sharding is still unnecessary. Had they sharded first, the missing index would simply exist on every shard. The percentages here only illustrate the order of work.

### Q119. How does replication work? Synchronous vs asynchronous?
Subtopic: Replication

A primary handles 500 commits per second, and its asynchronous replica is 200 ms behind. If the primary's disk is lost, about 500 x 0.2 = 100 confirmed commits are missing on the new primary. With synchronous replication those commits would be safe, but if the replica is 5 ms away, every commit waits at least 5 ms longer.

### Q120. What is replication lag, and how do you handle it?
Subtopic: Replication

PostgreSQL can check whether a replica has reached a given write:

```sql
-- On the primary, right after the commit
SELECT pg_current_wal_lsn();                                   -- 0/3000148

-- On the replica, before reading
SELECT pg_last_wal_replay_lsn() >= '0/3000148'::pg_lsn;        -- true: safe to read here
```

If it returns false, wait briefly or read from the primary. Without this, a user who changes their name and reloads the page may see the old name and submit it again.

### Q121. Replication vs partitioning vs sharding?
Subtopic: Partitioning and Sharding

A 900 GB `orders` table under each approach:

```text
Replication (3 servers)   900 GB + 900 GB + 900 GB   full copy on each
Partitioning (by month)   12 pieces of 75 GB         all on one server
Sharding (3 shards)       300 GB + 300 GB + 300 GB   different rows on each
```

Replication helps reads and availability but not writes. Only sharding spreads writes across servers. Large systems combine them, for example 3 shards with 2 replicas each.

### Q122. What partitioning types exist, and when do they help?
Subtopic: Partitioning and Sharding

Monthly partitions in PostgreSQL:

```sql
CREATE TABLE logs (
  id BIGINT NOT NULL, created_at TIMESTAMPTZ NOT NULL, message TEXT,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE logs_2024_01 PARTITION OF logs
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
CREATE TABLE logs_2024_02 PARTITION OF logs
  FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

SELECT * FROM logs WHERE created_at >= '2024-02-10' AND created_at < '2024-02-11';
-- reads only logs_2024_02

DROP TABLE logs_2024_01;   -- destructive: removes January in one step
```

`WHERE id = 5` alone has to look in every partition.

### Q123. What makes a good shard key, and what does sharding make harder?
Subtopic: Partitioning and Sharding

Three candidate keys for an orders table on 4 shards:

- `created_at` by range: today's orders all go to the newest shard, so one server does all the inserts.
- `status`: only a handful of values, so most rows pile up on the shard holding `DELIVERED`.
- `customer_id` by hash: load is spread, and "orders of customer 42" asks a single shard.

Even with `customer_id`, "top 10 products this week" must query all 4 shards and merge the results.

### Q124. Why use a connection pool? How do you size it?
Subtopic: Scaling Strategy

PostgreSQL has `max_connections = 200`, and 12 application instances each use a pool of 20:

```text
12 x 20 = 240   more than 200: "FATAL: sorry, too many clients already"
12 x 10 = 120   fits, with room for migrations, admin and monitoring
```

Rolling deployments matter too. If old and new instances overlap fully for a minute, 120 becomes 240, so either surge fewer instances or put PgBouncer in between.

### Q125. What backup strategies exist?
Subtopic: Backup and Monitoring

A logical PostgreSQL backup, with a restore test into a separate database:

```bash
pg_dump --format=custom --file=shop.dump shop
createdb shop_restore_test
pg_restore --dbname=shop_restore_test shop.dump
```

If this dump runs at 02:00 and the disk fails at 17:00, you lose 15 hours of data. A physical base backup plus continuous WAL archiving can restore to just before the failure, so the loss is usually minutes or less.

### Q126. How do you change a schema with zero downtime?
Subtopic: Schema Changes

Renaming `phone` to `mobile` in PostgreSQL, with old and new application versions running side by side:

```sql
SET lock_timeout = '2s';
ALTER TABLE users ADD COLUMN mobile TEXT;

-- after deploying code that writes both columns, repeat per id range
UPDATE users SET mobile = phone
WHERE id BETWEEN 1 AND 10000 AND mobile IS NULL;

-- weeks later, when nothing uses phone (destructive)
ALTER TABLE users DROP COLUMN phone;
```

A direct `RENAME COLUMN` is instant, but every running instance that still selects `phone` starts failing at that moment.

### Q127. How do you add a `NOT NULL` column to a huge table?
Subtopic: Schema Changes

Making `country` mandatory on a large PostgreSQL 12+ table without a long lock:

```sql
ALTER TABLE users ADD COLUMN country TEXT;
-- backfill in batches, and make new code always set it

ALTER TABLE users ADD CONSTRAINT users_country_nn
  CHECK (country IS NOT NULL) NOT VALID;                      -- brief lock, no scan
ALTER TABLE users VALIDATE CONSTRAINT users_country_nn;       -- scans, writes continue
ALTER TABLE users ALTER COLUMN country SET NOT NULL;          -- skips the scan
ALTER TABLE users DROP CONSTRAINT users_country_nn;
```

Running `SET NOT NULL` straight away would scan the whole table while blocking reads and writes.

### Q128. What do you monitor?
Subtopic: Backup and Monitoring

A quick connection check in PostgreSQL:

```sql
SELECT state, COUNT(*)
FROM pg_stat_activity
WHERE backend_type = 'client backend'
GROUP BY state;
```

```text
        state        | count
---------------------+-------
 active              |     6
 idle                |    30
 idle in transaction |    14
```

Here the 14 sessions `idle in transaction` deserve attention: they may hold locks and block vacuum while doing nothing. A useful alert is "more than 5 such sessions for 2 minutes".

### Q129. What is SQL injection, and how do you prevent it?
Subtopic: Safe Queries

### Q130. How do you handle dynamic column names safely?
Subtopic: Safe Queries

A sortable list, where the user's choice only selects from fixed strings:

```js
const SORT_COLUMNS = new Map([
  ['name', 'name'],
  ['date', 'created_at'],
])

function buildQuery(sort, direction) {
  const column = SORT_COLUMNS.get(sort) ?? 'created_at'
  const order = direction === 'asc' ? 'ASC' : 'DESC'
  return `SELECT id, name FROM products ORDER BY ${column} ${order}, id LIMIT 20`
}
```

The input `name; DROP TABLE products` is not in the map, so the query falls back to `created_at`. Binding the column as a parameter does not work, because a bound value is the same constant for every row and so sorts nothing.

### Q131. How do you apply least privilege?
Subtopic: Access and Data Protection

Separate PostgreSQL roles for the application and for reports:

```sql
CREATE ROLE app_user LOGIN PASSWORD 'change-me';
GRANT SELECT, INSERT, UPDATE, DELETE ON orders, customers TO app_user;

CREATE ROLE report_user LOGIN PASSWORD 'change-me-too';
GRANT SELECT ON orders TO report_user;
```

If the application is attacked through SQL injection, `DROP TABLE orders` fails with `must be owner of table orders`. If generated ids use a `serial` column, `app_user` also needs `USAGE` on its sequence.

### Q132. How do you store passwords and sensitive data?
Subtopic: Access and Data Protection

Hashing and checking a password with the `bcrypt` package in Node.js:

```js
import bcrypt from 'bcrypt'

const hash = await bcrypt.hash('fake-password-123', 12)
// "$2b$12$..." : algorithm, cost and salt are stored inside the 60 characters

const ok = await bcrypt.compare('fake-password-123', hash) // true
const wrong = await bcrypt.compare('guess', hash) // false
```

Two users with the same password get different hashes, because each has its own salt. Raising the cost from 12 to 13 doubles the work for you and for an attacker.

### Q133. What is row-level security?
Subtopic: Access and Data Protection

Limiting PostgreSQL rows to the current tenant:

```sql
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_only ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::bigint);

-- in the application, as a role that does not own the table
BEGIN;
SET LOCAL app.tenant_id = '42';
SELECT * FROM invoices;   -- only tenant 42, even without a WHERE
COMMIT;
```

`SET LOCAL` ends with the transaction. A plain `SET` would stay on the pooled connection and leak tenant 42's setting to the next request.

### Q134. How do you prevent overselling the last item?
Subtopic: Safe Updates

### Q135. How do you make a payment API idempotent?
Subtopic: Safe Updates

Claiming the key first in PostgreSQL:

```sql
INSERT INTO idempotency_keys (key, request_hash, status)
VALUES ('pay-7f3a', 'hash-of-body', 'IN_PROGRESS')
ON CONFLICT (key) DO NOTHING;
-- INSERT 0 1: first request, go on and charge
-- INSERT 0 0: duplicate, look up the saved result instead

SELECT request_hash, status, response FROM idempotency_keys WHERE key = 'pay-7f3a';
```

When a mobile client times out and retries with `pay-7f3a`, it gets the stored response and the card is charged once. Pass the same key to the gateway if it supports one, in case your server crashes right after the charge.

### Q136. Design a schema for an e-commerce system.
Subtopic: Schema Design

Checkout for 2 units of `PEN-1` at 10.00 each, as one transaction:

```sql
BEGIN;
UPDATE inventory SET stock = stock - 2
WHERE sku = 'PEN-1' AND warehouse_id = 1 AND stock >= 2;   -- must change 1 row

INSERT INTO orders (id, user_id, status, total, created_at)
VALUES (101, 7, 'PENDING', 20.00, CURRENT_TIMESTAMP);

INSERT INTO order_items (order_id, sku, qty, unit_price)
VALUES (101, 'PEN-1', 2, 10.00);
COMMIT;
```

If the pen later costs 12.00, order 101 still shows 10.00, because the price was copied into `order_items`.

### Q137. Design a schema for a movie or seat booking system.
Subtopic: Schema Design

Two people try to book seat 14 of show 9 at the same time (PostgreSQL):

```sql
INSERT INTO booking_seats (show_id, seat_id, booking_id) VALUES (9, 14, 501);   -- ok

INSERT INTO booking_seats (show_id, seat_id, booking_id) VALUES (9, 14, 502);
-- ERROR:  duplicate key value violates unique constraint "booking_seats_show_id_seat_id_key"
-- DETAIL:  Key (show_id, seat_id)=(9, 14) already exists.
```

The second user sees "seat just taken". Holds that expire must delete their `booking_seats` row, or the seat stays blocked. Booking seats 14 and 15 in seat order avoids a deadlock with someone booking 15 and 14.

### Q138. How would you design a money ledger?
Subtopic: Schema Design

Asha sends 500 to Ravi, and the transfer is later reversed:

```text
txn  | account | amount
T1   | Asha    |  -500
T1   | Ravi    |  +500
T2   | Ravi    |  -500     reversal of T1
T2   | Asha    |  +500
```

A regular check should return no rows:

```sql
SELECT txn_id, SUM(amount) FROM ledger_entries
GROUP BY txn_id HAVING SUM(amount) <> 0;
```

T1 stays in the ledger forever, so an auditor can see both the mistake and its correction.

### Q139. How do you design for multiple tenants?
Subtopic: Schema Design

In shared tables, uniqueness and indexes are usually defined per tenant:

```sql
CREATE TABLE users (
  tenant_id BIGINT NOT NULL,
  id        BIGINT NOT NULL,
  email     VARCHAR(255) NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, email)
);
```

The same person can then join two companies with one email address. A product with 5,000 small customers fits this model well, while a bank that demands its own backups and encryption keys may justify a separate database.

### Q140. Database CPU is at 100% in production. What do you do?
Subtopic: Production Incidents

Finding and stopping the worst query in PostgreSQL:

```sql
SELECT pid, now() - query_start AS running_for, left(query, 80) AS query
FROM pg_stat_activity
WHERE state = 'active' AND pid <> pg_backend_pid()
ORDER BY query_start
LIMIT 10;

SELECT pg_cancel_backend(12345);      -- stops the query, keeps the connection
SELECT pg_terminate_backend(12345);   -- closes the connection, if cancel is not enough
```

Forty copies of the same query suggest a missing index or a retry storm. One query running for 50 minutes suggests a report that should be on a replica.

### Q141. Someone ran `UPDATE` without `WHERE` in production. What now?
Subtopic: Production Incidents

At 14:05 someone sets every price to 0. The backup is restored to 14:04 on another server, and its table is copied over as `products_restored`. In PostgreSQL:

```sql
BEGIN;
UPDATE products p
SET price = r.price
FROM products_restored r
WHERE p.id = r.id AND p.price = 0;   -- keeps prices corrected since 14:05
-- check the row count, then
COMMIT;
```

Starting MySQL's client with `--safe-updates` rejects such a statement with error 1175 when it has neither a `WHERE` on a key column nor a `LIMIT`.

### Q142. How do you keep the database and a message queue consistent?
Subtopic: Data Consistency

The order and its event are saved together (PostgreSQL):

```sql
BEGIN;
INSERT INTO orders (id, status) VALUES (101, 'PAID');
INSERT INTO outbox (id, topic, payload)
VALUES ('evt-9', 'orders', '{"type": "OrderPaid", "orderId": 101}');
COMMIT;
```

Compare what a crash does. Writing the order and then publishing directly can leave a paid order that the warehouse never hears about. With the outbox, the row is still there after the restart and is sent then. If the relay crashes after sending but before marking it sent, `evt-9` goes out twice, so consumers ignore ids they have already seen.

### Q143. How do you migrate a live table to a new database?
Subtopic: Data Consistency

Comparing old and new databases in ranges of 100,000 ids, by running the same query on both:

```sql
SELECT FLOOR(id / 100000) AS bucket, COUNT(*) AS row_count, SUM(amount) AS total
FROM orders
GROUP BY FLOOR(id / 100000)
ORDER BY bucket;
```

```text
bucket | old count | new count
0      | 99,999    | 99,999
1      | 100,000   | 99,998    <- look only at ids 100000 to 199999
```

Traffic can then move step by step, for example 1%, 10%, 50% and 100% of reads. Writes move last, with changes streamed back to the old database so that you can still return.
