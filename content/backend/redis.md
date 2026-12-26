### Q1. What is Redis?
Subtopic: Core Concepts

A short `redis-cli` session, with a string, a counter and a hash:

```text
> SET greeting "hello"
OK
> INCR page:home:views
(integer) 1
> HSET user:42 name "Asha" city "Pune"
(integer) 2
> HGET user:42 city
"Pune"
```

### Q2. What is Redis used for?
Subtopic: Core Concepts

One online shop may use Redis for several of these at once:

```text
SET product:7 "{...}" EX 300        cache a product for 5 minutes
HSET session:ab12 userId 42         login session
INCR views:product:7                view counter
ZINCRBY bestsellers 1 product:7     ranking of popular products
```

### Q3. Why is Redis fast?
Subtopic: Speed and Threading

If reading a product takes 20 ms with a SQL join and 0.5 ms from Redis on the same network, a page showing 10 products one after another drops from 200 ms to 5 ms. Most of that 0.5 ms is the network, not Redis: the command itself usually takes microseconds.

### Q4. Is Redis single-threaded?
Subtopic: Speed and Threading

A server handles 50,000 commands per second. Someone runs a Lua script that takes 200 ms. During that time nothing else executes, so about 50,000 x 0.2 = 10,000 commands from all other clients wait in line. Extra I/O threads do not help, because the script occupies the thread that executes commands.

### Q5. Redis vs Memcached?
Subtopic: Comparisons

Caching rendered HTML by URL and nothing else: Memcached does this well and uses all CPU cores. If the same service also needs a "top 10 articles" ranking, Redis can keep it on the server, while with Memcached the application would have to read, change and rewrite the whole list:

```text
ZINCRBY articles:top 1 article:99
ZRANGE articles:top 0 9 REV WITHSCORES
```

### Q6. Redis vs a relational database?
Subtopic: Comparisons

An order is saved in PostgreSQL, because it must survive a crash and be joined with customers and invoices. The product page reads its data from Redis, because it is opened thousands of times a minute by a known key.

If Redis is emptied, the shop is slower until the cache refills. If PostgreSQL is emptied, the business has lost its orders.

### Q7. What is Valkey?
Subtopic: Comparisons

Existing clients and commands keep working after a switch. On a Valkey server, `INFO server` shows the compatibility version next to the real one:

```text
redis_version:7.2.4
server_name:valkey
valkey_version:8.0.1
```

Features added to Redis after the fork, such as hash field expiry from 7.4, may be missing or arrive in a different version, so check before you migrate.

### Q8. What are the main data types and their uses?
Subtopic: Choosing a Type

```text
> SADD post:1:likes user:7 user:9 user:7
(integer) 2
> SISMEMBER post:1:likes user:9
(integer) 1
> LPUSH user:7:recent product:3 product:5
(integer) 2
> LTRIM user:7:recent 0 9
OK
```

The set ignores the duplicate like, and the list keeps only the 10 most recently viewed products.

### Q9. String vs hash for storing an object?
Subtopic: Choosing a Type

Adding loyalty points with a hash is one atomic command. With a JSON string, the application must read, parse, change and write back everything, and two clients can overwrite each other:

```text
> HSET user:42 name "Asha" points 100
(integer) 2
> HINCRBY user:42 points 50
(integer) 150
> HEXPIRE user:42 600 FIELDS 1 points
1) (integer) 1
```

The last command, from Redis 7.4, expires only `points` after 10 minutes.

### Q10. How does a sorted set work?
Subtopic: Internals and Limits

```text
> ZADD board 100 asha 250 ravi 180 meera
(integer) 3
> ZRANGE board 0 -1 WITHSCORES
1) "asha"
2) "100"
3) "meera"
4) "180"
5) "ravi"
6) "250"
> ZRANK board ravi
(integer) 2
> ZSCORE board meera
"180"
```

`ZRANK` counts from 0, starting at the lowest score. With one million members, finding a rank takes roughly 20 steps rather than a million, because log2(1,000,000) is about 20.

### Q11. List vs stream for a queue?
Subtopic: Choosing a Type

A list queue that survives a worker crash. The job moves to a second list and is removed only after the work is done:

```text
LPUSH jobs "job-1"
LMOVE jobs processing RIGHT LEFT      take a job safely
LREM processing 1 "job-1"             finished
```

If the worker dies after `LMOVE`, `job-1` is still in `processing`, but you must write the code that notices and returns it. A stream has this built in.

### Q12. What is HyperLogLog?
Subtopic: Internals and Limits

```text
> PFADD visitors user:1 user:2 user:3
(integer) 1
> PFADD visitors user:2
(integer) 0
> PFCOUNT visitors
(integer) 3
```

For 1,000,000 unique visitors the estimate is typically within about 8,100 (0.81%), in at most 12 KB. A set of a million 36-character UUIDs needs at least 36 MB for the text alone.

### Q13. How would you count daily active users?
Subtopic: Choosing a Type

With a bitmap, the user ID is the bit position. Combining two days shows who came back:

```text
SETBIT dau:2026-01-15 42 1
SETBIT dau:2026-01-16 42 1
BITCOUNT dau:2026-01-15
BITOP AND returned dau:2026-01-15 dau:2026-01-16
BITCOUNT returned
```

10,000,000 users need 10,000,000 bits, and divided by 8 that is 1,250,000 bytes. If IDs are random 64-bit numbers, a bitmap does not work, and a set or HyperLogLog is the choice.

### Q14. What is the maximum size of a value?
Subtopic: Internals and Limits

A 200 KB JSON value read 5,000 times per second moves about 1 GB per second, or 8 Gbit/s. That nearly fills a 10 Gbit network card, although the value is far below the 512 MB limit. If the page needs only name and price, storing a 200-byte summary under its own key cuts the traffic to about 1 MB per second.

### Q15. How should you name keys?
Subtopic: Working with Keys

```text
shop:v2:user:42:cart        service, format version, entity, ID, content
shop:v2:product:7:stock

usr42crt                    unclear, cannot be grouped by pattern
```

When the cart format changes, the new release writes to `shop:v3:...` and never misreads old values, which simply expire. With 10 million keys, names that are 40 bytes shorter save about 400 MB.

### Q16. How does expiry work?
Subtopic: Expiration

```text
> SET otp:42 "123456" EX 300
OK
> TTL otp:42
(integer) 300
> SET otp:42 "654321"
OK
> TTL otp:42
(integer) -1
> SET otp:42 "654321" EX 300
OK
```

After the second `SET`, the code would have been valid forever. `INCR` and `HSET` do not have this effect: they change the value and keep the remaining TTL.

### Q17. How does Redis delete expired keys?
Subtopic: Expiration

One million temporary keys expire at 12:00. A client that reads one of them at 12:00:01 correctly gets nil, because the key is checked on access. The keys nobody reads are removed over the next moments by the background cycle, so `DBSIZE` and `used_memory` fall gradually rather than at once.

### Q18. Expiration vs eviction?
Subtopic: Memory Limits

A cached product with `EX 3600` disappears after an hour even if memory is almost empty: that is expiration. The same product may disappear after 5 minutes because `maxmemory` was reached: that is eviction. `INFO stats` counts them separately:

```text
expired_keys:15230
evicted_keys:87
```

If `evicted_keys` keeps growing, the cache is too small for its data.

### Q19. What are the eviction policies?
Subtopic: Memory Limits

```text
maxmemory 2gb
maxmemory-policy allkeys-lfu
```

A common trap is `volatile-lru` in a database where no key has a TTL. There is nothing it may evict, so it behaves like `noeviction` and writes fail:

```text
(error) OOM command not allowed when used memory > 'maxmemory'.
```

### Q20. Why should you avoid `KEYS *`?
Subtopic: Working with Keys

`SCAN` returns the next cursor and some keys. Repeat until the cursor is 0:

```text
> SCAN 0 MATCH session:* COUNT 100
1) "176"
2) 1) "session:ab12"
   2) "session:cd34"
> SCAN 176 MATCH session:* COUNT 100
1) "0"
2) (empty array)
```

From the shell, `redis-cli` handles the loop:

```bash
redis-cli --scan --pattern 'session:*' | wc -l
```

An empty page does not mean the scan is finished; only cursor 0 does.

### Q21. `DEL` vs `UNLINK`?
Subtopic: Working with Keys

A hash holds 5 million fields. `DEL` must free every field on the main thread, so other clients can freeze for a noticeable time. `UNLINK` gives the same result to the client and returns immediately:

```text
> UNLINK stats:2025
(integer) 1
> EXISTS stats:2025
(integer) 0
```

For a small string there is no practical difference.

### Q22. What caching patterns do you know?
Subtopic: Caching Patterns

- **Cache-aside:** product pages, where a miss just costs one database query.
- **Write-through:** user settings, which are read right after they are saved.
- **Write-behind:** video view counts. `INCR` runs in Redis, and a job writes totals to the database every 10 seconds. A crash can lose up to about 10 seconds of views, which is acceptable for views but not for payments.
- **Refresh-ahead:** the home page, rebuilt at 50 seconds when its TTL is 60.

### Q23. Show cache-aside in code.
Subtopic: Caching Patterns

The Redis commands this code sends for product 7:

```text
get_product(7)       GET product:7                    nil, so the database is read
                     SET product:7 "{...}" EX 337     300 + a random 37
get_product(7)       GET product:7                    hit, no database query
update_product(p)    DEL product:7                    after the database save
get_product(7)       GET product:7                    nil, loads the new version
```

### Q24. Why delete the cache instead of updating it?
Subtopic: Caching Patterns

Two requests change a price, and both also update the cache:

```text
A: database price = 100
B: database price = 120
B: SET product:7 120
A: SET product:7 100     delayed by the network
```

The database says 120, but the cache shows 100 until it expires. If both had called `DEL product:7` instead, the order would not matter: the next reader would load 120.

### Q25. What is a cache stampede, and how do you prevent it?
Subtopic: Cache Failures

The query behind `product:7` takes 2 seconds, and the page gets 500 requests per second. When the key expires, about 1,000 requests start the same query before the first one finishes. With a lock, only the winner runs it:

```text
SET lock:product:7 <random-token> NX PX 5000
  OK    -> load from the database, SET product:7, release the lock
  nil   -> wait 50 ms and read product:7 again, or serve the old copy
```

### Q26. Cache penetration vs breakdown vs avalanche?
Subtopic: Cache Failures

- **Penetration:** a bot requests `product:-1`, `product:-2` and so on. None exist, so every request reaches the database. Cache the miss briefly: `SET product:-1 "__none__" EX 30`.
- **Breakdown:** the product on today's front page expires at the busiest moment.
- **Avalanche:** a nightly job loads 100,000 products with exactly `EX 3600`, and all expire together an hour later. With `3600 + random(0, 600)`, they spread over 10 minutes, about 167 per second.

### Q27. How do you choose a TTL?
Subtopic: Cache Tuning

```text
country list          24 h       almost never changes
product description   10 min     a short delay is harmless
stock shown on page   10 s       changes often, checkout checks the database
```

A 10-second TTL is still useful: at 1,000 reads per second for one product, it means about one database query instead of 10,000 in each 10-second period.

### Q28. What is a good cache hit ratio?
Subtopic: Cache Tuning

```text
keyspace_hits:900000
keyspace_misses:100000
```

The ratio is 900,000 / 1,000,000 = 90%. If Redis takes 1 ms and the database 50 ms, the average read is 0.9 x 1 + 0.1 x (1 + 50) = 6 ms instead of 50 ms. Raising the ratio to 95% gives 3.5 ms and halves the load on the database.

### Q29. What should you not cache?
Subtopic: Cache Tuning

A user has 500 in their wallet and the cache still says 800. Displaying 800 for a few seconds is a small annoyance, but approving a payment of 700 based on it is a real loss. Show the cached value if you like, and make the decision in the database:

```sql
UPDATE wallets SET balance = balance - 700
WHERE user_id = 42 AND balance >= 700;
```

If zero rows are updated, the payment is refused.

### Q30. Are Redis commands atomic?
Subtopic: Atomic Operations

Two clients count a visit when `visits` is 10:

```text
Client A: GET visits      -> 10
Client B: GET visits      -> 10
Client A: SET visits 11
Client B: SET visits 11   one visit is lost
```

With `INCR visits` from both, the replies are 11 and 12, and the final value is 12.

### Q31. How do `MULTI` and `EXEC` work?
Subtopic: MULTI and WATCH

```text
> MULTI
OK
> SET name "asha"
QUEUED
> INCR name
QUEUED
> SET visits 1
QUEUED
> EXEC
1) OK
2) (error) ERR value is not an integer or out of range
3) OK
```

The second command failed, but `name` and `visits` were still written. The application must check each reply.

### Q32. What does `WATCH` do?
Subtopic: MULTI and WATCH

Withdraw 30 only if the balance has not changed since it was read:

```text
> WATCH balance:42
OK
> GET balance:42
"100"
> MULTI
OK
> SET balance:42 70
QUEUED
> EXEC
(nil)
```

The nil reply means another client changed `balance:42` after `WATCH`. Nothing was written, so read the new balance and try again.

### Q33. Pipeline vs transaction?
Subtopic: MULTI and WATCH

With a 1 ms round trip, 1,000 separate `SET` commands spend about 1 second waiting for the network. One pipeline spends only a few milliseconds:

```python
pipe = r.pipeline(transaction=False)   # pipeline only
for i in range(1000):
    pipe.set(f"product:{i}", i, ex=300)
pipe.execute()

pipe = r.pipeline(transaction=True)    # wrapped in MULTI / EXEC
pipe.decr("stock:A1")
pipe.incr("sold:A1")
pipe.execute()
```

### Q34. When do you use Lua scripts?
Subtopic: Atomic Operations

Check the stock and decrement it as one unit:

```lua
local stock = tonumber(redis.call("GET", KEYS[1]) or "0")
local qty = tonumber(ARGV[1])
if stock >= qty then
  return redis.call("DECRBY", KEYS[1], qty)
end
return -1
```

Saved as `buy.lua`, it is called with the key before the comma and the arguments after it:

```bash
redis-cli --eval buy.lua stock:A1 , 2
```

With a stock of 3, the first call returns 1 and the second returns -1, leaving 1 in stock.

### Q35. How do you implement a distributed lock?
Subtopic: Distributed Locks

What happens when a client deletes the lock without checking the token:

```text
00 s  A gets the lock, token a1, expires after 30 s
30 s  A is still working, the lock expires
31 s  B gets the lock, token b7
35 s  A finishes and runs DEL, which removes B's lock
36 s  C gets the lock while B is still working
```

With the script, A's token `a1` does not match `b7`, so it returns 0 and B's lock stays.

### Q36. What are the limits of a Redis lock?
Subtopic: Distributed Locks

Client A gets the lock with fencing token 33 and then pauses. The lock expires, and B gets it with token 34 and saves. When A wakes up, its write is rejected because the row already has a higher token:

```sql
UPDATE reports
SET body = 'version from A', last_token = 33
WHERE id = 1 AND last_token < 33;
-- 0 rows updated, last_token is already 34
```

The token can come from `INCR lock:report:1:token`, as long as that counter is never lost, or from ZooKeeper or etcd.

### Q37. What is Redlock?
Subtopic: Distributed Locks

With five independent servers, a client needs three. It asks for a lock with a 30-second expiry:

```text
server 1 OK, server 2 OK, server 3 down, server 4 OK, server 5 nil
3 of 5 granted, it took 2 s
remaining validity: about 30 - 2 = 28 s, minus a small margin for clock drift
```

If only two servers had agreed, the client would release them and retry after a random delay.

### Q38. How do you build a rate limiter?
Subtopic: Rate Limiting

A fixed window that is safe against crashes, limiting `KEYS[1]` to `ARGV[1]` requests per `ARGV[2]` seconds:

```lua
local n = redis.call("INCR", KEYS[1])
if n == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[2])
end
return n <= tonumber(ARGV[1]) and 1 or 0
```

Its weakness: with 100 per minute, a client can send 100 at 10:00:59 and 100 more at 10:01:00.

The sliding counter smooths this. With 80 requests in the previous minute, 30 so far, and 15 seconds into the current minute, the estimate is 30 + 80 x 0.75 = 90, still under 100.

### Q39. Pub/Sub vs Streams?
Subtopic: Choosing a Messaging Tool

```text
> PUBLISH news "sale starts"
(integer) 0
> XADD news:stream * text "sale starts"
"1768447800000-0"
> XRANGE news:stream - +
1) 1) "1768447800000-0"
   2) 1) "text"
      2) "sale starts"
```

`PUBLISH` returned 0, meaning nobody was subscribed, and that message is gone. The stream entry can still be read hours later.

### Q40. How do consumer groups work in Streams?
Subtopic: Consumer Groups

```text
XGROUP CREATE orders billing $ MKSTREAM
XADD orders * orderId 501
XREADGROUP GROUP billing w1 COUNT 10 BLOCK 5000 STREAMS orders >
XACK orders billing <message-id>
```

If `w1` crashes before `XACK`, worker `w2` can take over messages that have been idle for 60 seconds:

```text
XAUTOCLAIM orders billing w2 60000 0-0
```

A second group, such as `shipping`, receives every order independently of `billing`.

### Q41. Redis Streams vs Kafka?
Subtopic: Choosing a Messaging Tool

- **Streams:** a web shop sends 200 confirmation emails per minute and already runs Redis. One stream with a consumer group is enough.
- **Kafka:** click events arrive at 100,000 per second, five teams read them, and last month must be replayable. At 200 bytes per event that is 20 MB per second, or about 1.7 TB per day, far too much to keep in memory.

### Q42. RDB vs AOF?
Subtopic: RDB and AOF

The last snapshot was at 10:00:00 and the server crashes at 10:04:30. With RDB only, 4.5 minutes of writes are gone. With AOF and `everysec`, about the last second is gone. Using both:

```text
save 300 100
appendonly yes
appendfsync everysec
```

`save 300 100` takes a snapshot after 300 seconds if at least 100 keys changed. The compact RDB file is handy for backups, and the AOF is used at restart.

### Q43. What are the AOF sync options?
Subtopic: RDB and AOF

At 5,000 writes per second:

```text
appendfsync always      sync before replying, almost nothing at risk, slowest
appendfsync everysec    about 5,000 writes at risk
appendfsync no          everything since the OS last flushed, often up to
                        about 30 s on Linux, so around 150,000 writes
```

`everysec` suits sessions and carts. A system that cannot lose a single confirmed write should normally keep that data in a relational database.

### Q44. How are snapshots taken without stopping?
Subtopic: Snapshots

An instance uses 10 GB. While the child writes the snapshot, clients modify 20% of the memory pages, so Linux copies about 2 GB and the peak is around 12 GB. In the worst case every page changes and it approaches 20 GB. On a server with 11 GB, the kernel could kill Redis.

```bash
redis-cli BGSAVE
redis-cli INFO persistence | grep rdb_bgsave_in_progress
redis-cli INFO stats | grep latest_fork_usec
```

The last value is the duration of the most recent fork in microseconds.

### Q45. Does a cache need persistence?
Subtopic: Snapshots

A site has 20,000 reads per second and a 95% hit ratio, so the database normally sees 1,000 per second. After a restart with an empty cache it suddenly gets close to 20,000, twenty times its usual load. Loading an hour-old snapshot brings most keys back immediately. Keys whose TTL passed in the meantime are not served.

### Q46. How does replication work?
Subtopic: High Availability

```text
> SET order:501 "paid"
OK
> WAIT 1 100
(integer) 1
```

`WAIT 1 100` blocks until one replica has confirmed the write or 100 ms have passed, and returns how many confirmed. A reply of 0 does not undo the write; it only tells you that no replica has confirmed it yet. If the primary dies at that moment, `order:501` may be missing after failover.

### Q47. What is Sentinel?
Subtopic: High Availability

Each of three Sentinels has this configuration, where 2 is the quorum:

```text
sentinel monitor mymaster 10.0.0.1 6379 2
sentinel down-after-milliseconds mymaster 5000
```

The application asks the Sentinels for the primary instead of using a fixed address:

```python
from redis.sentinel import Sentinel

sentinel = Sentinel([("10.0.0.11", 26379), ("10.0.0.12", 26379), ("10.0.0.13", 26379)])
primary = sentinel.master_for("mymaster", socket_timeout=0.5)
primary.set("greeting", "hello")
```

### Q48. What is Redis Cluster?
Subtopic: Cluster Sharding

With three primaries, the slots are usually split like this:

```text
10.0.0.1   slots 0-5460
10.0.0.2   slots 5461-10922
10.0.0.3   slots 10923-16383
```

The key `foo` belongs to slot 12182, so the first server redirects the client:

```text
10.0.0.1:6379> CLUSTER KEYSLOT foo
(integer) 12182
10.0.0.1:6379> GET foo
(error) MOVED 12182 10.0.0.3:6379
```

`redis-cli -c` and cluster-aware client libraries follow the redirect automatically.

### Q49. What are the limits of a cluster?
Subtopic: Cluster Sharding

```text
> MSET user:42:cart "a" user:42:profile "b"
(error) CROSSSLOT Keys in request don't hash to the same slot
> MSET {user:42}:cart "a" {user:42}:profile "b"
OK
```

Only the text inside the braces is hashed, so both keys land in the slot of `user:42`. Tagging everything with `{shop}` would also work, but it would put the entire shop on one server.

### Q50. Sentinel vs Cluster?
Subtopic: Cluster Sharding

- **Sentinel:** 15 GB of sessions and 20,000 operations per second. One server handles this easily, and the only need is automatic failover.
- **Cluster:** 300 GB of cached data. With six primaries, each holds about 50 GB, and each has a replica, so 12 servers in total.

If the 15 GB application moved to Cluster anyway, its multi-key scripts would need hash tags without any real benefit.

### Q51. How do you find performance problems?
Subtopic: Diagnosis

One slow log entry:

```text
1) 1) (integer) 14
   2) (integer) 1768447800
   3) (integer) 182000
   4) 1) "KEYS"
      2) "session:*"
   5) "10.0.0.8:51244"
   6) "admin-tool"
```

The third value is the execution time in microseconds, so this `KEYS` blocked the server for 182 ms. The last two show which client sent it. If the slow log is empty but the application still sees slow calls, look at the network or the connection pool.

### Q52. What is a big key, and why is it a problem?
Subtopic: Big and Hot Keys

A set `followers:celebrity` with 5 million members is read with `SMEMBERS`, which blocks the server and sends hundreds of megabytes. Split it into 100 sets of about 50,000 members, chosen by user ID:

```python
def follower_key(user_id: int) -> str:
    return f"followers:celebrity:{user_id % 100}"

r.sadd(follower_key(1234), 1234)          # followers:celebrity:34
r.sismember(follower_key(1234), 1234)     # still a single lookup
```

`MEMORY USAGE followers:celebrity` shows the approximate size of a suspicious key in bytes.

### Q53. What is a hot key? How do you handle it?
Subtopic: Big and Hot Keys

During a sale, `product:1` gets 200,000 reads per second. With 20 application servers that each keep it in memory for one second, Redis receives only about 20 reads per second for it, and the data is at most one second older.

With copies instead, writers update all of them and readers pick one at random:

```python
COPIES = ["a", "b", "c", "d"]
value = r.get(f"product:1:{random.choice(COPIES)}")   # about 50,000 reads/s each
```

In a cluster, check that the copies really land on different servers.

### Q54. Redis is using too much memory. What do you do?
Subtopic: Diagnosis

```text
used_memory_human:6.00G
used_memory_rss_human:9.00G
mem_fragmentation_ratio:1.50
maxmemory_human:0B
```

The data takes 6 GB, but the process holds 9 GB, so about 3 GB is overhead, mostly fragmentation. `maxmemory` 0 means no limit, so Redis could grow until the server runs out of memory. First steps:

```bash
redis-cli CONFIG SET maxmemory 8gb
redis-cli CONFIG SET maxmemory-policy allkeys-lru
redis-cli CONFIG SET activedefrag yes
redis-cli --bigkeys
```

The eviction policy deletes data, so use it only if this instance is purely a cache.

### Q55. How should applications connect?
Subtopic: Connections and Security

```python
r = redis.Redis(
    host="10.0.0.5", max_connections=50,
    socket_connect_timeout=0.2, socket_timeout=0.2,
)

def get_product(product_id):
    try:
        cached = r.get(f"product:{product_id}")
        if cached:
            return json.loads(cached)
    except redis.RedisError:
        log.warning("cache unavailable")
    return db.find_product(product_id)
```

If Redis is down, each call loses at most a fraction of a second and then uses the database. Without timeouts, requests could hang and use up all web server threads.

### Q56. How do you secure Redis?
Subtopic: Connections and Security

A user for the shop application that can reach only `shop:*` keys and no dangerous commands:

```text
ACL SETUSER shopapp on >example-password ~shop:* +@read +@write -@dangerous
```

```text
> AUTH shopapp example-password
OK
> SET shop:product:7 "mug"
OK
> FLUSHALL
(error) NOPERM ...
> GET billing:invoice:1
(error) NOPERM ...
```

The rules are read from left to right, so `-@dangerous` must come after the parts that add commands.

### Q57. Design a leaderboard for a game.
Subtopic: System Design

```text
> ZADD board:2026-w03 120 player:3 200 player:7 120 player:9
(integer) 3
> ZRANGE board:2026-w03 0 2 REV WITHSCORES
1) "player:7"
2) "200"
3) "player:9"
4) "120"
5) "player:3"
6) "120"
> ZREVRANK board:2026-w03 player:3
(integer) 2
```

Ranks start at 0, so show player 3 as number 3. Players 3 and 9 have the same score, and Redis orders ties by name, not by who got there first. If the first to reach a score should win, include the time in the score.

### Q58. How do you store user sessions?
Subtopic: System Design

```text
login            HSET session:ab12 userId 42 role customer
                 EXPIRE session:ab12 1800
                 SADD user:42:sessions ab12
each request     HGETALL session:ab12
                 EXPIRE session:ab12 1800
log out all      SMEMBERS user:42:sessions
                 DEL session:ab12 session:cd34
                 DEL user:42:sessions
```

A session read every few minutes stays alive, and one left idle for 30 minutes disappears. The set can still contain IDs of expired sessions, so remove those when you list the user's devices.

### Q59. How do you handle a flash sale with Redis?
Subtopic: System Design

`KEYS[1]` is the stock, `KEYS[2]` the set of buyers, and `ARGV[1]` the user ID:

```lua
if redis.call("SISMEMBER", KEYS[2], ARGV[1]) == 1 then
  return "ALREADY_BOUGHT"
end
if tonumber(redis.call("GET", KEYS[1]) or "0") < 1 then
  return "SOLD_OUT"
end
redis.call("DECR", KEYS[1])
redis.call("SADD", KEYS[2], ARGV[1])
return "OK"
```

With 100 items and 50,000 buyers, exactly 100 get `OK` and only those reach the database. In a cluster, name the keys `{sale:1}:stock` and `{sale:1}:buyers` so they share a slot.

### Q60. Users see old data after an update. What do you check?
Subtopic: Incidents

The price was changed to 120, but the page shows 100. Compare each layer:

```text
database             120    correct
GET product:7        100    stale, so the problem is here or earlier
TTL product:7        -1     no expiry, it will never correct itself
```

The cause turns out to be a new bulk-import job that updates the database directly and never deletes the cache key. Fix the job, delete the affected keys, and set a TTL as a safety net. If Redis had shown 120, the next suspects would be the local cache and the CDN.

### Q61. Redis goes down. What happens to your system?
Subtopic: Incidents

The database handles 3,000 queries per second, and Redis normally absorbs 20,000. Without protection, an outage sends all 20,000 to the database and both are down. With a plan:

```text
product page    local cache for 30 s, then the database, at most 2,000/s
search ideas    switched off, the box stays empty
rate limiter    allows requests, with a rough limit kept in each server
login check     refuses when it cannot be verified
```

A circuit breaker stops calling Redis after repeated errors and tests it again every few seconds.

### Q62. How do you implement a delayed job queue?
Subtopic: System Design

Schedule an email for a given time, then claim one due job. `KEYS[1]` is `jobs:delayed`, `KEYS[2]` is `jobs:processing`, `ARGV[1]` is the current time and `ARGV[2]` the end of the lease:

```text
ZADD jobs:delayed 1768447800 email:501
```

```lua
local due = redis.call("ZRANGE", KEYS[1], "-inf", ARGV[1], "BYSCORE", "LIMIT", 0, 1)
if #due == 0 then return nil end
redis.call("ZREM", KEYS[1], due[1])
redis.call("ZADD", KEYS[2], ARGV[2], due[1])
return due[1]
```

After sending, the worker runs `ZREM jobs:processing email:501`. A separate task moves entries whose lease has passed back to `jobs:delayed`, so the same email can be attempted twice.

### Q63. How would you implement "nearby drivers"?
Subtopic: System Design

```text
GEOADD drivers:pune 73.8567 18.5204 driver:1
ZADD drivers:pune:seen 1768447800 driver:1

GEOSEARCH drivers:pune FROMLONLAT 73.85 18.52 BYRADIUS 3 km ASC COUNT 5 WITHDIST
```

Every few seconds, a task finds drivers who have not reported for 60 seconds and removes them from both keys:

```text
ZRANGE drivers:pune:seen -inf 1768447740 BYSCORE
ZREM drivers:pune driver:1
ZREM drivers:pune:seen driver:1
```

`ZREM` works on the location key because geospatial data is stored in a sorted set.
