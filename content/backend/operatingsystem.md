### Q1. What is an operating system?
Subtopic: OS Role and Startup

When a text editor saves `notes.txt`, it only asks the OS to write some bytes. The OS picks free disk blocks, talks to the SSD through its driver, checks permissions, and keeps the music player running at the same time.

### Q2. What are its main functions?
Subtopic: OS Role and Startup

Opening a browser uses most of them at once:

- **Process:** the kernel creates the browser's processes and schedules them.
- **Memory:** each tab's process gets its own address space.
- **File:** the profile and cache are read from disk.
- **Device:** the driver sends pixels to the graphics card.
- **Security:** the browser can read only the files your user may read.

### Q3. What is a kernel?
Subtopic: Kernel Design

On Linux you can see which kernel is running. The shell, `ls` and the desktop are ordinary programs outside it.

```bash
uname -sr
```

```text
Linux 6.8.0-45-generic
```

### Q4. Monolithic kernel vs microkernel?
Subtopic: Kernel Design

Suppose a USB driver writes through a bad pointer. In QNX the driver is a normal user process, so it crashes alone and can be restarted. In Linux the driver runs in kernel space, so the same bug can corrupt kernel memory and cause a panic.

"Modular" means Linux can load such drivers at run time, but they still run with full kernel privileges:

```bash
lsmod | head -3             # list loaded modules
sudo modprobe usb_storage   # load one without rebooting
```

### Q5. User mode vs kernel mode?
Subtopic: User and Kernel Mode

On x86, `cli` (disable interrupts) is a privileged instruction. If a normal program executes it, the CPU raises a protection fault, the kernel takes over, and Linux ends that program with `SIGSEGV`. The rest of the system keeps running.

### Q6. What is a system call?
Subtopic: User and Kernel Mode

Writing 1 MB one byte at a time, compared with a 4 KB buffer:

```text
unbuffered: 1,048,576 bytes ÷ 1 byte      = 1,048,576 write() calls
buffered:   1,048,576 bytes ÷ 4,096 bytes =       256 write() calls
```

The data is the same, but the buffered version enters the kernel 4,096 times less often.

### Q7. Interrupt vs trap (exception)?
Subtopic: User and Kernel Mode

While your program runs a loop, a network card signals that a packet has arrived: that is an interrupt, unrelated to the current instruction. If the loop then executes `x / 0` on integers, the CPU raises a trap at exactly that instruction. Run it again and the trap happens at the same place; the interrupt will not.

### Q8. What types of operating system exist?
Subtopic: System Types

- **Batch:** a payroll job that runs overnight without user input.
- **Time-sharing:** a Linux server with 30 users logged in over SSH.
- **Multiprocessor:** Windows on a 16-core workstation.
- **Real-time and embedded:** FreeRTOS on a motor controller.

One system can fit several types: Linux on a multi-core server is both time-sharing and multiprocessor.

### Q9. Multiprogramming vs multitasking vs multiprocessing vs multithreading?
Subtopic: System Types

On a 4-core laptop with a browser, an editor and a music player open:

- All three are in memory together: **multiprogramming**.
- The scheduler gives each short time slices: **multitasking**.
- Four of their threads can run at the same instant: **multiprocessing**.
- One browser process has separate threads for networking and rendering: **multithreading**.

### Q10. Hard vs soft real-time systems?
Subtopic: System Types

A video player at 60 frames per second has about 16.7 ms per frame. Finishing one frame in 20 ms causes a small stutter, so this is soft real-time. An airbag controller that fires 20 ms too late has failed completely, even if its calculation was correct, so it is hard real-time.

### Q11. What happens when a computer boots?
Subtopic: OS Role and Startup

On a Linux machine with systemd and UEFI, one command shows how long each stage took:

```bash
systemd-analyze
```

```text
Startup finished in 3.214s (firmware) + 1.102s (loader) + 1.950s (kernel) + 6.412s (userspace) = 12.678s
```

The stages follow the boot order: firmware, boot loader, kernel, then PID 1 and the services it starts.

### Q12. Program vs process?
Subtopic: Process Structure

`/usr/bin/python3` is one program file. Running two scripts with it creates two processes with different PIDs and separate memory:

```bash
python3 api.py &
python3 worker.py &
pgrep -a python3
```

```text
4101 python3 api.py
4102 python3 worker.py
```

### Q13. What does a process look like in memory?
Subtopic: Process Structure

```c
int limit = 10;              // data: initialized global
int counter;                 // BSS: uninitialized global, starts at 0

int main(void) {             // machine code: text
    int n = 5;               // stack
    int *p = malloc(400);    // p is on the stack, the 400 bytes on the heap
    free(p);
}
```

In practice an optimizing compiler may keep `n` in a register instead of on the stack.

### Q14. What are the process states?
Subtopic: Process Lifecycle

A process running `read()` on a file that is not cached moves through these states:

```text
Running → Waiting   it asked the disk for data
Waiting → Ready     the disk finished, but another process has the CPU
Ready   → Running   the scheduler picks it
Running → Ready     its time slice ended before it finished
```

In `ps`, Linux shows both ready and running as `R`, and waiting as `S` (interruptible) or `D` (uninterruptible).

### Q15. What is a Process Control Block (PCB)?
Subtopic: Process Structure

On Linux the PCB is `struct task_struct`. Part of it is visible under `/proc`:

```bash
grep -E '^(Name|State|Pid|PPid|Threads|voluntary)' /proc/4101/status
```

```text
Name:	python3
State:	S (sleeping)
Pid:	4101
PPid:	3990
Threads:	1
voluntary_ctxt_switches:	152
```

### Q16. What is a context switch? Why is it expensive?
Subtopic: Execution Behavior

If one switch costs 5 µs directly and a core switches 10,000 times per second:

```text
10,000 × 5 µs = 50 ms per second = 5% of the core
```

That is before the indirect cost: each task then runs slower for a while as it refills the caches.

### Q17. How do `fork()` and `exec()` work?
Subtopic: Process Lifecycle

This is roughly what a shell does for `ls -l`:

```c
pid_t pid = fork();
if (pid == 0) {                         // child
    execlp("ls", "ls", "-l", (char *)NULL);
    perror("exec");                     // reached only if exec failed
    _exit(127);
}
int status;
waitpid(pid, &status, 0);               // parent waits
```

The line after `execlp` never runs on success, because the child's program has been replaced.

### Q18. What is copy-on-write?
Subtopic: Process Lifecycle

Redis uses this for `BGSAVE`. With 4 GB of data it forks a child, which writes a snapshot from the shared pages. If clients modify pages totalling 200 MB during the save, only about 200 MB is copied, not 4 GB, and the child still sees the data as it was at the moment of the fork.

### Q19. Zombie vs orphan process?
Subtopic: Process Lifecycle

Find zombies and the parent that is not reaping them:

```bash
ps -eo pid,ppid,stat,comm | awk '$3 ~ /^Z/'
```

```text
   4312    4300 Z    worker <defunct>
```

`kill -9 4312` does nothing, since the process has already ended. Fix process 4300 so that it calls `wait()`; if 4300 ends, the zombie is adopted and reaped.

### Q20. What is inter-process communication (IPC)?
Subtopic: Inter-Process Communication

The shell connects two processes with a pipe:

```bash
cat access.log | grep -c ' 500 '
```

`cat` writes to the pipe and `grep` reads from it. Both run at the same time: if the pipe's buffer is full, `cat` blocks until `grep` has read some data.

### Q21. Shared memory vs message passing?
Subtopic: Inter-Process Communication

A video app passes 1920×1080 frames at 4 bytes per pixel, about 8.3 MB each, at 60 per second. Sending them through a pipe means copying roughly 500 MB/s into the kernel and again out of it. With shared memory, the producer writes the frame once, and a semaphore tells the consumer that it is ready.

For a few hundred small job messages per second, a queue or socket is the simpler choice.

### Q22. CPU-bound vs I/O-bound process?
Subtopic: Execution Behavior

Compare the CPU time with the elapsed time:

```text
encode video:  real 60 s   user 59 s    → CPU-bound
call an API:   real 60 s   user 0.8 s   → I/O-bound
```

A second thread on another core can help the encoder. The API client can run many requests at once on a single core, because it is idle about 99% of the time.

### Q23. Process vs thread?
Subtopic: Processes vs Threads

A Java web server has 200 threads. A shared `HashMap` cache is directly visible to all of them, which is convenient but needs locking. If native code in one thread causes a segmentation fault, all 200 requests are lost. With 200 separate worker processes, only one request would fail, but the cache would need IPC or an external store such as Redis.

### Q24. What do threads of a process share?
Subtopic: Processes vs Threads

```c
int total = 0;               // shared by all threads

void *work(void *arg) {
    int local = 0;           // each thread has its own copy, on its own stack
    local++;
    total++;                 // race: needs a lock or an atomic
    return NULL;
}
```

With 4 threads, every `local` ends as 1. `total` is usually 4, but can be lower because the updates are not synchronized.

### Q25. Concurrency vs parallelism?
Subtopic: Concurrency and Safety

One cook who chops vegetables while the soup simmers works concurrently: two dishes progress, but the cook does one thing at a time. Two cooks chopping at the same moment work in parallel.

In software, a single Node.js thread with 500 open requests is concurrent. Resizing 8 images on 8 cores at once is parallel.

### Q26. User-level vs kernel-level threads?
Subtopic: Threading Models

Suppose 100 user-level threads are mapped to one kernel thread, and one calls a blocking `read()` that takes 50 ms. The kernel puts the only kernel thread to sleep, so the other 99 also stop for 50 ms, even on an 8-core machine. With 100 kernel-level threads, only the calling one sleeps.

### Q27. What are the threading models?
Subtopic: Threading Models

```go
for i := 0; i < 10000; i++ {
    go handle(i)
}
```

This starts 10,000 goroutines. With `GOMAXPROCS` at 8, at most 8 of them execute Go code at any moment. In a one-to-one model, the same loop would create 10,000 kernel threads, each with its own stack and scheduling cost.

### Q28. What is a thread pool, and how do you size it?
Subtopic: Threading Models

### Q29. What does "thread-safe" mean?
Subtopic: Concurrency and Safety

```java
// Not thread-safe: two threads can both see null and create two objects
if (instance == null) instance = new Config();

// Thread-safe: class initialization runs once, guarded by the JVM
class Holder { static final Config INSTANCE = new Config(); }
```

Using thread-safe parts is not enough on its own: calling `map.containsKey(k)` and then `map.put(k, v)` on a `ConcurrentHashMap` is still a race. Use `putIfAbsent`.

### Q30. When are multiple processes better than threads?
Subtopic: Processes vs Threads

Four CPU-heavy tasks of 10 seconds each on a 4-core machine, in standard Python with the global interpreter lock:

```text
4 threads:    about 40 s   only one thread runs Python bytecode at a time
4 processes:  about 10 s   plus startup and data transfer
```

`concurrent.futures.ProcessPoolExecutor` makes the switch from `ThreadPoolExecutor` a small code change.

### Q31. What is CPU scheduling?
Subtopic: Scheduling Basics

On one core, a video export and a text editor both want to run. The editor is almost always waiting for a key press. When a key arrives, the scheduler runs the editor for a millisecond or so and then returns to the export: typing feels instant and the export is barely slower.

### Q32. Preemptive vs non-preemptive scheduling?
Subtopic: Scheduling Basics

P1 arrives at 0 with a burst of 10. P2 arrives at 1 with a burst of 2.

```text
Non-preemptive:          | P1 0-10 | P2 10-12 |          P2 waits 9
Preemptive (shortest     | P1 0-1 | P2 1-3 | P1 3-12 |   P2 waits 0
remaining time first):
```

Both finish at 12, but P2 completes at 3 instead of 12. P1 pays with a wait of 2.

### Q33. What are the scheduling criteria?
Subtopic: Scheduling Basics

A process arrives at 2, needs 4 units of CPU, first runs at 5, is preempted, and completes at 12:

```text
turnaround = 12 − 2 = 10
waiting    = 10 − 4 = 6
response   =  5 − 2 = 3
```

Response is shorter than waiting because the process also waited after its first run.

### Q34. Compare the scheduling algorithms.
Subtopic: Scheduling Algorithms

All arrive at 0, with bursts P1 = 6, P2 = 8, P3 = 7, P4 = 3:

```text
FCFS: P1, P2, P3, P4   waits 0, 6, 14, 21   average 41 ÷ 4 = 10.25
SJF:  P4, P1, P3, P2   waits 0, 3, 9, 16    average 28 ÷ 4 = 7.00
```

The total work is the same; only the order changes. Running short jobs first means fewer processes wait behind long ones.

### Q35. What is the convoy effect?
Subtopic: Scheduling Problems

Bursts are P1 = 24, P2 = 3, P3 = 3, all arriving at 0:

```text
P1, P2, P3:  waits 0, 24, 27   average 51 ÷ 3 = 17
P2, P3, P1:  waits 0, 3, 6     average  9 ÷ 3 = 3
```

It is like a supermarket checkout where two people with one item each stand behind a full cart.

### Q36. How do you choose the Round Robin time quantum?
Subtopic: Scheduling Algorithms

With a context switch of 0.1 ms, the share of CPU time lost is switch ÷ (quantum + switch):

```text
quantum 0.1 ms:   0.1 ÷ 0.2    = 50%
quantum 1 ms:     0.1 ÷ 1.1    ≈ 9%
quantum 10 ms:    0.1 ÷ 10.1   ≈ 1%
quantum 1000 ms:  0.1 ÷ 1000.1 ≈ 0.01%
```

At 1000 ms almost nothing is lost, but with 10 ready processes the last one waits about 9 seconds for its first turn.

### Q37. What are starvation and aging?
Subtopic: Scheduling Problems

Here a lower number means higher priority. A report job has priority 50, while jobs of priority 10 keep arriving, so it never runs. If aging improves its priority by 1 every 10 seconds, it reaches 10 after 40 × 10 = 400 seconds and then competes on equal terms.

### Q38. Long-term, short-term and medium-term scheduler?
Subtopic: Scheduling Basics

On a batch cluster, 500 jobs are submitted. The long-term scheduler admits 40, so that memory is not exhausted. The short-term scheduler picks among those that are ready, every few milliseconds. When memory runs low, the medium-term scheduler swaps out 5 idle ones and brings them back later.

Desktop systems usually have no long-term scheduler: every program you start is admitted at once.

### Q39. How does Linux schedule normal processes?
Subtopic: Linux Scheduling

Each nice level has a weight: nice 0 is 1024 and nice 5 is 335. If two busy tasks with these values share one core:

```text
nice 0: 1024 ÷ (1024 + 335) ≈ 75% of the CPU
nice 5:  335 ÷ (1024 + 335) ≈ 25%
```

```bash
nice -n 5 ./backup.sh
```

The backup still gets the whole core when nothing else wants it.

### Q40. What is processor affinity?
Subtopic: Linux Scheduling

```bash
taskset -c 2,3 ./worker &   # allow only cores 2 and 3
taskset -cp $!              # show the affinity of that process
```

```text
pid 5210's current affinity list: 2,3
```

The cost is flexibility: if cores 2 and 3 are busy, the worker waits even when core 0 is idle.

### Q41. What is a race condition?
Subtopic: Race Conditions

Two threads run `count++` when `count` is 5:

```text
Thread A: read 5
Thread B: read 5
Thread A: add, write 6
Thread B: add, write 6     ← one update lost, should be 7
```

The same happens in a web shop: two requests read `stock = 1`, both see that an item is available, and both sell it.

### Q42. What is a critical section? What must a solution guarantee?
Subtopic: Race Conditions

A transfer between two accounts, where only the marked lines need protection:

```python
rate = fetch_exchange_rate()       # slow, no shared data: keep outside
with accounts_lock:                # enter the critical section
    balance[a] -= amount
    balance[b] += amount * rate
send_email(a)                      # slow: outside again
```

Without the lock, another thread could add up the balances between the two updates and find money missing.

### Q43. Mutex vs semaphore?
Subtopic: Locks and Semaphores

A connection pool with 10 connections uses a semaphore starting at 10: the 11th request waits until any thread returns a connection. The list that stores the free connections is protected by a mutex, because only one thread may change it at a time.

### Q44. What do `wait` and `signal` do on a semaphore?
Subtopic: Locks and Semaphores

A semaphore starts at 2, and three threads arrive:

```text
T1 wait   → count 1, enters
T2 wait   → count 0, enters
T3 wait   → none available, blocks
T1 signal → wakes T3, which enters; count stays 0
T2 signal → count 1
T3 signal → count 2
```

### Q45. Mutex vs spinlock?
Subtopic: Locks and Semaphores

Assume that sleeping and waking a thread costs about 5 µs in total.

- Lock held for 0.1 µs: spinning wastes at most a fraction of a microsecond, far less than sleeping.
- Lock held for 10 ms during a disk write: spinning burns 10 ms of CPU, so a mutex is much better.

On a single core, spinning in user space is pointless: the holder cannot run and release the lock until the spinner is preempted.

### Q46. What is a monitor? What is a condition variable?
Subtopic: Locks and Semaphores

### Q47. Solve the producer-consumer problem.
Subtopic: Classic Problems

### Q48. What is the readers-writers problem?
Subtopic: Classic Problems

A configuration map is read thousands of times per second and reloaded once a minute:

```java
ReadWriteLock lock = new ReentrantReadWriteLock();

lock.readLock().lock();              // many threads can hold this together
try { return config.get(key); }
finally { lock.readLock().unlock(); }

lock.writeLock().lock();             // waits for all readers to leave
try { config.putAll(newValues); }
finally { lock.writeLock().unlock(); }
```

### Q49. What is the dining philosophers problem?
Subtopic: Classic Problems

Number the forks 0 to 4. Philosophers 0 to 3 have fork *i* on the left and *i + 1* on the right, so they take the left one first. Philosopher 4 sits between forks 4 and 0 and must take fork **0 first**.

```text
Left first:   P0→0  P1→1  P2→2  P3→3  P4→4   all forks taken, all wait
Lower first:  P0→0  P1→1  P2→2  P3→3  P4→0   P4 waits, fork 4 is free, P3 eats
```

The same rule applies to locking two bank accounts: lock the lower account number first.

### Q50. What is compare-and-swap (CAS)?
Subtopic: Atomics and Memory Order

```js
const counter = new Int32Array(new SharedArrayBuffer(4));
Atomics.store(counter, 0, 10);

Atomics.compareExchange(counter, 0, 10, 11); // returns 10: matched, now 11
Atomics.compareExchange(counter, 0, 10, 12); // returns 11: no match, still 11
```

The second caller sees that the returned value is not the expected 10, so it reads the current value and tries again. That retry loop is how a lock-free counter works.

### Q51. What is priority inversion?
Subtopic: Locks and Semaphores

Low (L), medium (M) and high (H) priority tasks share one core:

```text
t=0  L locks the bus
t=1  H starts, needs the bus, blocks
t=2  M starts and preempts L, runs for 50 ms
     H now waits for M, although M does not use the bus
```

With priority inheritance, L runs at H's priority from t=1. M cannot preempt it, L releases the lock quickly, and H continues.

### Q52. What are memory visibility and barriers?
Subtopic: Atomics and Memory Order

```java
class Loader {
    int data;
    volatile boolean ready;

    void writer() { data = 42; ready = true; }
    void reader() { while (!ready) { } System.out.println(data); }
}
```

This always prints 42. Without `volatile`, the reader may loop forever because it never sees the change, or print 0 because the two writes become visible in another order.

### Q53. What is a deadlock?
Subtopic: Deadlock Conditions

Two database transactions lock the same rows in opposite order:

```text
T1: UPDATE accounts ... WHERE id = 1   -- locks row 1
T2: UPDATE accounts ... WHERE id = 2   -- locks row 2
T1: UPDATE accounts ... WHERE id = 2   -- waits for T2
T2: UPDATE accounts ... WHERE id = 1   -- waits for T1
```

Neither can commit, so neither releases its lock.

### Q54. What are the four necessary conditions?
Subtopic: Deadlock Conditions

Thread 1 holds the printer and wants the scanner; thread 2 holds the scanner and wants the printer.

- **Mutual exclusion:** each device serves one thread at a time.
- **Hold and wait:** each keeps its device while waiting.
- **No preemption:** nobody can take the device away.
- **Circular wait:** 1 waits for 2, and 2 waits for 1.

If both threads had to take the printer first, the cycle could not form.

### Q55. How do you prevent deadlocks?
Subtopic: Prevention and Handling

A transfer that always locks the lower account ID first:

```python
def transfer(a, b, amount):          # a and b are different accounts
    first, second = sorted((a, b), key=lambda acc: acc.id)
    with first.lock, second.lock:
        a.balance -= amount
        b.balance += amount
```

`transfer(x, y)` and `transfer(y, x)` running together now both want the same lock first, so one simply waits for the other.

### Q56. Prevention vs avoidance vs detection?
Subtopic: Prevention and Handling

The same two-lock problem, handled in three ways:

- **Prevention:** a coding rule says lock `orders` before `stock`, always.
- **Avoidance:** the system knows in advance that both threads may need both locks, so it makes the second thread wait before it takes its first one.
- **Detection:** a database notices the cycle, rolls back one transaction with an error, and the application retries it.

### Q57. What is a safe state?
Subtopic: Safe States

There are 12 units of one resource, 3 of them free:

```text
      holds  max  still needs
P1      5    10       5
P2      2     4       2
P3      2     9       7
```

Safe: P2 finishes (5 free), then P1 (10 free), then P3 (12 free). If P3 is first given one more unit, only 2 are free: P2 can finish, leaving 4, but P1 needs 5 and P3 needs 6. That state is unsafe, although nobody is deadlocked yet.

### Q58. Explain the Banker's algorithm.
Subtopic: Safe States

Two resource types (A, B), with (1, 1) available:

```text
      Allocation   Max     Need
P0      (1,0)     (3,2)    (2,2)
P1      (2,1)     (3,1)    (1,0)
P2      (1,1)     (4,3)    (3,2)

P1: need (1,0) ≤ (1,1) → finishes, available = (1,1) + (2,1) = (3,2)
P0: need (2,2) ≤ (3,2) → finishes, available = (3,2) + (1,0) = (4,2)
P2: need (3,2) ≤ (4,2) → finishes, available = (4,2) + (1,1) = (5,3)
```

The safe sequence is P1, P0, P2. The final (5,3) equals the total of each resource, which is a useful check.

### Q59. What is a resource allocation graph?
Subtopic: Deadlock Conditions

An arrow R → P means "assigned to", and P → R means "requests".

```text
R1 → P1 → R2 → P2 → R1
```

If R1 and R2 have one instance each, this cycle is a deadlock. If R2 has a second instance held by P3, which waits for nothing, P3 will finish and release it. P1 then gets R2 and the cycle disappears.

### Q60. Deadlock vs livelock vs starvation?
Subtopic: Deadlock Conditions

- **Deadlock:** two threads each hold one lock and sleep, waiting for the other. CPU use is about 0%.
- **Livelock:** both use `tryLock`, fail, release, wait exactly 10 ms and try again at the same moment, forever. The CPU is active but no work is done. Waiting a random 5 to 15 ms breaks the pattern.
- **Starvation:** a writer never gets a read-write lock because new readers keep arriving, while the readers work normally.

### Q61. How do real operating systems handle deadlocks?
Subtopic: Prevention and Handling

PostgreSQL checks for a cycle after a lock wait of `deadlock_timeout` (1 second by default) and aborts one transaction:

```text
ERROR:  deadlock detected
DETAIL:  Process 2101 waits for ShareLock on transaction 780; blocked by process 2102.
Process 2102 waits for ShareLock on transaction 779; blocked by process 2101.
```

The application should catch this error (SQLSTATE `40P01`) and retry the transaction. Two deadlocked threads in your own program get no such help from Linux: they hang until you restart them.

### Q62. Logical vs physical address?
Subtopic: Address Translation

Two processes can use the same logical address and reach different RAM (4 KB pages):

```text
Process A: logical 0x4010 = page 4, offset 0x010 → frame 9 → physical 0x9010
Process B: logical 0x4010 = page 4, offset 0x010 → frame 2 → physical 0x2010
```

This is why printing the same pointer value in two programs does not mean that they share memory.

### Q63. Stack vs heap?
Subtopic: Allocation and Fragmentation

```c
int *bad(void)  { int x = 5; return &x; }     // stack: x is gone on return

int *good(void) {
    int *p = malloc(sizeof *p);               // heap: lives until free()
    if (p) *p = 5;
    return p;
}
```

A caller that uses `bad()` has undefined behavior. A caller that forgets `free()` after `good()` leaks memory. On Linux, `ulimit -s` commonly shows a stack limit of 8192 KB.

### Q64. Internal vs external fragmentation?
Subtopic: Allocation and Fragmentation

```text
Internal: a 13 KB request with 4 KB pages
          → 4 pages = 16 KB, so 3 KB is wasted in the last page

External: free holes of 3 KB, 4 KB and 5 KB = 12 KB free in total
          → a contiguous 6 KB request still fails
```

### Q65. First fit vs best fit vs worst fit?
Subtopic: Allocation and Fragmentation

Holes in memory order are 100, 500, 200, 300 and 600 KB. A request for 212 KB arrives:

```text
First fit → 500 KB hole, leaves 288 KB
Best fit  → 300 KB hole, leaves  88 KB
Worst fit → 600 KB hole, leaves 388 KB
```

### Q66. What is paging?
Subtopic: Paging Design

### Q67. Paging vs segmentation?
Subtopic: Paging Design

A segment table entry has a base and a limit. Suppose segment 1 has base 6300 and limit 400:

```text
(segment 1, offset 53)  → 53 < 400   → physical 6300 + 53 = 6353
(segment 1, offset 852) → 852 ≥ 400  → trap: outside the segment
```

With paging there is no limit check per page, because an offset of 12 bits can never exceed a 4 KB page.

### Q68. What is a TLB?
Subtopic: Address Translation

Reading an array of 4-byte integers in order, with 4 KB pages:

```text
4096 ÷ 4 = 1024 integers per page
1 TLB miss + 1023 hits per page ≈ 99.9% hit ratio
```

If a program instead reads one integer from each of a million different pages in random order, almost every access misses the TLB.

### Q69. Why use multi-level page tables?
Subtopic: Paging Design

A 32-bit address with two levels is split into 10 + 10 + 12 bits. Each second-level table has 1024 entries of 4 bytes (4 KB) and covers 1024 × 4 KB = 4 MB of memory.

A small process uses three separate areas (code, heap, stack), each inside one 4 MB region:

```text
1 top-level table + 3 second-level tables = 4 × 4 KB = 16 KB, not 4 MB
```

### Q70. What are huge pages?
Subtopic: Paging Design

Mapping a 1 GB buffer pool:

```text
4 KB pages: 1 GB ÷ 4 KB = 262,144 entries
2 MB pages: 1 GB ÷ 2 MB =     512 entries
```

Check how transparent huge pages are set; the value in brackets is active:

```bash
cat /sys/kernel/mm/transparent_hugepage/enabled
```

```text
always [madvise] never
```

### Q71. What is virtual memory?
Subtopic: Mapping and Demand Paging

`ps` shows the difference between address space (`VSZ`) and RAM in use (`RSS`), in KB:

```bash
ps -o pid,vsz,rss,comm -p 6120
```

```text
    PID    VSZ   RSS COMMAND
   6120 4812340 212480 java
```

The process has about 4.6 GB of virtual memory mapped, but only about 208 MB is in RAM.

### Q72. What is demand paging?
Subtopic: Mapping and Demand Paging

A program file is 80 MB, but starting it and showing the main window touches only 12 MB of code. With demand paging, about 12 MB is read, or 3,072 pages of 4 KB. The PDF export code is loaded only if the user clicks Export, and that first click is slightly slower.

### Q73. What happens on a page fault?
Subtopic: Page Faults

GNU time counts both kinds:

```bash
/usr/bin/time -v ./report 2>&1 | grep 'page faults'
```

```text
	Major (requiring I/O) page faults: 214
	Minor (reclaiming a frame) page faults: 5821
```

Run it again right away and the major count usually drops close to 0, because the file pages are now in the page cache.

### Q74. What is a segmentation fault?
Subtopic: Page Faults

```c
int main(void) {
    int *p = NULL;
    *p = 1;          // address 0 is not mapped
}
```

```text
Segmentation fault (core dumped)
```

The shell reports exit code 139, which is 128 + 11 (`SIGSEGV`). A normal page fault is different: the address is legal, the kernel loads the page, and the program never notices.

### Q75. Compare the page replacement algorithms.
Subtopic: Page Replacement

Three frames hold A, B and C after the accesses A, B, C, A. Now D is needed, and the future accesses are B, A:

```text
FIFO    evicts A   loaded first, even though it was just used
LRU     evicts B   its last use is the oldest
LFU     evicts B or C   one use each, A has two
Optimal evicts C   never needed again
```

Here LRU guesses wrong, since B is needed next. Only Optimal knows the future.

### Q76. What is Belady's anomaly?
Subtopic: Page Replacement

FIFO with the accesses 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5. Look at memory just after page 5 is loaded:

```text
3 frames hold 1, 2, 5     → the next accesses 1 and 2 are hits
4 frames hold 2, 3, 4, 5  → 1 misses and evicts 2, then 2 misses and evicts 3, ...
```

With 4 frames, each miss evicts exactly the page needed next. The totals are 9 faults with 3 frames and 10 with 4.

### Q77. What is thrashing?
Subtopic: Working Sets

A machine has 1,000 free frames and runs 5 processes, each actively using 300 pages:

```text
needed: 5 × 300 = 1,500 frames > 1,000 → constant page faults
suspend 2 processes: 3 × 300 = 900 ≤ 1,000 → the rest run at full speed
```

Three processes running normally finish more work than five that are thrashing.

### Q78. What are locality of reference and the working set?
Subtopic: Working Sets

```c
long sum = 0;
for (int i = 0; i < n; i++)
    sum += a[i];
```

`sum`, `i` and the loop's instructions are used again and again (temporal). `a[0]`, `a[1]`, `a[2]` are neighbors, so one cache line load serves several of them (spatial). The working set at any moment is just the code page, the stack page and the current page of `a`, even if the array is huge.

### Q79. What is a memory-mapped file?
Subtopic: Mapping and Demand Paging

```python
import mmap

with open("big.log", "rb") as f:
    with mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ) as m:
        print(m[:20])              # reads only the first page or so
        print(m.find(b"ERROR"))    # pages are loaded as the search moves on
```

The file can be 10 GB on a machine with 4 GB of RAM: the kernel loads pages as they are touched and drops them when memory is needed.

### Q80. What is memory overcommit?
Subtopic: Mapping and Demand Paging

On a server with 8 GB of RAM and no swap, four processes each reserve 4 GB. All four calls succeed, although 16 GB has been promised. While each uses 1 GB, everything works. When they all grow towards 2.5 GB (10 GB in total), RAM runs out on the way and the kernel kills one:

```text
Out of memory: Killed process 7311 (worker) total-vm:4194304kB, anon-rss:1998848kB, ...
```

Setting `vm.overcommit_memory=2` makes the kernel refuse such reservations instead.

### Q81. What is a file system?
Subtopic: Storage Layout

```bash
df -T /  /mnt/usb
```

```text
Filesystem     Type  1K-blocks     Used Available Use% Mounted on
/dev/nvme0n1p2 ext4  102626232 48211904  49155064  50% /
/dev/sda1      exfat  31250432  1200128  30050304   4% /mnt/usb
```

Both appear as folders in one directory tree, although they store data differently. For instance, exFAT has no Unix owners or permission bits.

### Q82. What is an inode?
Subtopic: File Metadata and Links

```bash
ls -i report.txt
mv report.txt final.txt
ls -i final.txt
```

```text
1311042 report.txt
1311042 final.txt
```

The inode number is the same after renaming: only the directory entry changed. This is also why moving a 50 GB file within one file system is instant.

### Q83. What happens when you open a file?
Subtopic: File Metadata and Links

```c
int fd = open("/etc/hosts", O_RDONLY);  // 3: 0, 1 and 2 are already in use
char buf[100];
read(fd, buf, sizeof buf);              // uses fd, not the path
close(fd);                              // frees number 3 for reuse
```

Permissions are checked in `open()`. If someone runs `chmod 000` on the file afterwards, the open descriptor can still read. Forgetting `close()` in a server eventually gives "Too many open files".

### Q84. Contiguous vs linked vs indexed allocation?
Subtopic: Storage Layout

Reading byte 10,000 of a file with 4 KB blocks. It is in logical block 10,000 ÷ 4,096 = 2 (counting from 0):

```text
Contiguous: file starts at block 200 → read block 200 + 2 = 202
Linked:     read block 0 → next → block 1 → next → block 2
Indexed:    read the index block, entry 2 → read that block
Extent:     (start 200, length 50) → block 202, one record for 50 blocks
```

### Q85. What is journaling?
Subtopic: Crash Safety

Appending to a file changes the inode (new size), the free-block bitmap and a data block. If power fails after only the inode is written, the file points to a block still marked as free. With a journal:

```text
crash before the commit record → the entry is ignored, the file is unchanged
crash after the commit record  → the changes are replayed at mount
```

### Q86. Hard link vs symbolic link?
Subtopic: File Metadata and Links

```bash
echo hello > a.txt
ln a.txt hard.txt
ln -s a.txt soft.txt
rm a.txt
cat hard.txt
cat soft.txt
```

```text
hello
cat: soft.txt: No such file or directory
```

`hard.txt` still points to the inode. `soft.txt` holds only the path `a.txt`, which no longer exists.

### Q87. How can you write a file safely?
Subtopic: Crash Safety

```js
import { open, rename } from 'node:fs/promises';

export async function saveConfig(text) {
  const tmp = await open('config.json.tmp', 'w');
  await tmp.writeFile(text);
  await tmp.sync();                 // data reaches the disk
  await tmp.close();
  await rename('config.json.tmp', 'config.json'); // atomic switch
  const dir = await open('.', 'r');
  await dir.sync();                 // the rename itself is durable (Linux)
  await dir.close();
}
```

Writing directly to `config.json` truncates it first, so a crash at that moment leaves an empty file.

### Q88. Polling vs interrupts vs DMA?
Subtopic: I/O Models

Reading a 1 MB block from disk:

- **Polling:** the CPU checks a status register in a loop until the disk is ready, and does nothing else on that core.
- **Interrupts without DMA:** the CPU works on other tasks, but is interrupted for each small chunk and copies it itself.
- **DMA:** the driver gives the controller a memory address and a length. The CPU gets one interrupt when the whole 1 MB is in RAM.

### Q89. Blocking vs non-blocking vs asynchronous I/O?
Subtopic: I/O Models

Reading from a socket that has no data yet:

```text
Blocking:      read(fd, ...)      sleeps until data arrives
Non-blocking:  read(fd, ...)      returns -1 at once, errno = EAGAIN; try later
Asynchronous:  submit the read    continue working; a completion event arrives
               (io_uring)         when the data is already in your buffer
```

Non-blocking tells you when you *can* read. Asynchronous tells you that the read *is done*.

### Q90. What is I/O multiplexing? `select` vs `epoll`?
Subtopic: I/O Models

A chat server has 10,000 connections, 20 of them active at a given moment. `poll` passes and scans 10,000 entries on every call to find those 20. `epoll_wait` returns just the 20:

```c
epoll_ctl(ep, EPOLL_CTL_ADD, client, &ev);     // once per connection
int n = epoll_wait(ep, events, 64, -1);        // n = 20
for (int i = 0; i < n; i++)
    handle(events[i].data.fd);
```

### Q91. Compare the disk scheduling algorithms.
Subtopic: Storage Devices

The head is at 50, and requests arrive in the order 45, 60, 20, 90:

```text
FCFS:          45, 60, 20, 90   5 + 15 + 40 + 70 = 130
SSTF:          45, 60, 90, 20   5 + 15 + 30 + 70 = 120
LOOK, up:      60, 90, 45, 20   10 + 30 + 45 + 25 = 110
```

On Linux, the bracketed entry is the scheduler in use; NVMe drives often use none:

```bash
cat /sys/block/nvme0n1/queue/scheduler
```

```text
[none] mq-deadline
```

### Q92. HDD vs SSD?
Subtopic: Storage Devices

Random reads on a 7,200 rpm disk with an 8 ms average seek:

```text
one rotation = 60 s ÷ 7,200 = 8.33 ms, so half a turn on average = 4.17 ms
per read     = 8 + 4.17 = 12.17 ms → about 82 reads per second
```

An SSD with a 0.1 ms read latency does about 10,000 per second, even one at a time. For a large sequential file the gap is much smaller, because the HDD seeks only once.

### Q93. Buffering vs caching vs spooling?
Subtopic: Data Transfer

- **Buffering:** a video player downloads 30 seconds ahead, so an uneven network does not stop playback.
- **Caching:** the second time you open the same file, it comes from RAM instead of the disk.
- **Spooling:** three people print at once; the jobs are stored on disk and printed one after another, while their applications continue.

### Q94. What is zero-copy?
Subtopic: Data Transfer

Sending a file from the page cache to a socket:

```text
read() + write():  page cache → user buffer → socket buffer   2 CPU copies, 2 system calls
sendfile():        page cache → network card via DMA          0 CPU copies, 1 system call
                   (if the card supports scatter-gather)
```

In Nginx this is `sendfile on;`. If the server must encrypt the data itself in user space for TLS, this shortcut is lost.

### Q95. Virtual machine vs container?
Subtopic: Virtualization

On a Linux host, a container shows the host's kernel, even if its image is a different distribution:

```bash
uname -r
docker run --rm alpine uname -r
```

```text
6.8.0-45-generic
6.8.0-45-generic
```

A VM on the same host could show any kernel version, or run Windows.

### Q96. Type 1 vs type 2 hypervisor?
Subtopic: Virtualization

A developer who runs an Ubuntu VM in VirtualBox on a Windows laptop uses type 2: Windows runs first, and VirtualBox is one of its applications. A company with 20 physical servers installs ESXi directly on each and has no general-purpose OS underneath, which is type 1.

### Q97. How does the OS protect processes from each other?
Subtopic: Isolation and Attacks

A normal user tries to stop PID 1 and to read the password hashes:

```bash
kill 1
cat /etc/shadow
```

```text
bash: kill: (1) - Operation not permitted
cat: /etc/shadow: Permission denied
```

Both are refused inside system calls, where the kernel compares the user's ID with the owner and the permissions.

### Q98. What is a buffer overflow, and what protects against it?
Subtopic: Isolation and Attacks

```c
void greet(const char *input) {
    char name[8];
    strcpy(name, input);        // no length check
}
```

With a 40-character input, the copy runs past `name` and over the stack canary. A program built with `-fstack-protector-strong` notices it before returning:

```text
*** stack smashing detected ***: terminated
Aborted (core dumped)
```

Fix the code itself with `snprintf(name, sizeof name, "%s", input)`.

### Q99. What are Spectre and Meltdown?
Subtopic: Isolation and Attacks

Linux reports the state of each vulnerability:

```bash
cat /sys/devices/system/cpu/vulnerabilities/meltdown
```

```text
Mitigation: PTI
```

PTI (page table isolation) removes most kernel mappings while user code runs, so page tables are switched on every kernel entry and exit. A program with many system calls notices this more than one that only calculates. CPUs without the flaw show `Not affected`.

### Q100. How does a web server handle 10,000 connections?
Subtopic: Server Concurrency

With one thread per connection and 1 MB of stack reserved for each:

```text
10,000 × 1 MB ≈ 10 GB of reserved address space, plus 10,000 threads to schedule
```

An event-driven server might keep a few KB of state per connection. At 10 KB each, that is about 100 MB with one thread per core. Also raise the file descriptor limit (`ulimit -n`), since every connection needs one.

### Q101. Why must you not block the event loop in Node.js?
Subtopic: Server Concurrency

```js
import { createServer } from 'node:http';
import { pbkdf2, pbkdf2Sync } from 'node:crypto';

createServer((req, res) => {
  if (req.url === '/bad') {
    // every other client waits until this returns
    res.end(pbkdf2Sync('pw', 'salt', 1_000_000, 64, 'sha512').toString('hex'));
  } else {
    // runs in libuv's thread pool; the event loop stays free
    pbkdf2('pw', 'salt', 1_000_000, 64, 'sha512', (err, key) => {
      if (err) { res.statusCode = 500; return res.end(); }
      res.end(key.toString('hex'));
    });
  }
}).listen(3000);
```

If one hash takes 500 ms, ten simultaneous `/bad` requests take 5 seconds, and even a health check has to wait.

### Q102. How does Redis stay fast with mostly one thread?
Subtopic: Server Concurrency

If a simple `GET` takes about 1 µs of server time and `KEYS *` on millions of keys takes 1 second, a single `KEYS *` delays all other commands sent in that second. Use `SCAN`, which works in small steps:

```text
> SCAN 0 MATCH session:* COUNT 100
1) "176"
2) 1) "session:81"
   2) "session:12"
```

Continue with cursor 176 until it returns 0. Other clients are served between the steps.

### Q103. What is the page cache, and why do databases care?
Subtopic: Memory and Limits

```bash
free -h
```

```text
               total        used        free      shared  buff/cache   available
Mem:            15Gi       4.1Gi       600Mi       210Mi        10Gi        10Gi
```

Only 600 MB is "free", but about 10 GB is available: most of the page cache can be dropped when programs need memory. This is also why the first run of a large query after a reboot is much slower than the second.

### Q104. What is false sharing?
Subtopic: CPU Cache Effects

```c
struct bad  { long a; long b; };                          // usually one 64-byte line

struct good { _Alignas(64) long a; _Alignas(64) long b; }; // separate lines
```

Thread 1 increments only `a`, and thread 2 only `b`. With `bad`, the line moves between the two cores at every write, and two threads can be slower than one. `good` uses 128 bytes instead of 16, but the threads no longer disturb each other.

### Q105. Why does iterating over an array beat a linked list?
Subtopic: CPU Cache Effects

Summing 1,000,000 integers of 4 bytes, with 64-byte cache lines:

```text
Array:       64 ÷ 4 = 16 integers per line → 62,500 lines, prefetched in order
Linked list: up to 1,000,000 lines, and each address is known only after
             the previous node has been loaded
```

The list also needs more memory: with an 8-byte pointer and padding, a node takes 16 bytes instead of 4.

### Q106. What does your program experience when a container reaches its limits?
Subtopic: Memory and Limits

A container has a limit of 0.5 CPU, which means 50 ms of CPU time per 100 ms period. A request needs 120 ms of CPU on one thread:

```text
period 1:   0-100 ms   runs 50 ms, then throttled
period 2: 100-200 ms   runs 50 ms, then throttled
period 3: 200-220 ms   runs the last 20 ms
```

The response takes about 220 ms instead of 120, although average CPU use on the host looks low.

### Q107. Calculate average waiting time for these processes.
Subtopic: Process and Disk Calculations

**Round Robin, q = 4, worked out.** P2, P3 and P4 have all arrived by time 4, so they are ahead of P1 in the queue:

```text
| P1 0-4 | P2 4-8 | P3 8-12 | P4 12-16 | P1 16-20 | P3 20-24 | P4 24-25 | P3 25-26 |

      completion − arrival − burst
P1:       20     −    0    −   8   = 12
P2:        8     −    1    −   4   =  3
P3:       26     −    2    −   9   = 15
P4:       25     −    3    −   5   = 17
average = 47 ÷ 4 = 11.75
```

Check that the last end time (26) equals the sum of the bursts: 8 + 4 + 9 + 5 = 26.

### Q108. Count page faults for 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5.
Subtopic: Paging Calculations

**FIFO with 3 frames, step by step** (oldest page on the left, F = fault):

```text
1 → 1       F      5 → 1 2 5   F
2 → 1 2     F      1 → 1 2 5   hit
3 → 1 2 3   F      2 → 1 2 5   hit
4 → 2 3 4   F      3 → 2 5 3   F
1 → 3 4 1   F      4 → 5 3 4   F
2 → 4 1 2   F      5 → 5 3 4   hit
```

That is 9 faults and 3 hits. A hit does not change the FIFO order; in LRU, the page would move to the newest position.

### Q109. Calculate effective memory access time.
Subtopic: Paging Calculations

### Q110. Translate address 8196 with 4 KB pages. Page 2 is in frame 5.
Subtopic: Paging Calculations

In hexadecimal, a 4 KB page offset is exactly the last three digits, so you can swap the page number for the frame number:

```text
8196  = 0x2004 → page 2, offset 0x004
frame 5        → 0x5004 = 20484
```

If the program uses address 12300 instead, that is page 3, offset 12. If page 3 is not in memory, a page fault occurs. Once it is loaded into frame 7, the address is 7 × 4096 + 12 = 28684.

### Q111. How large is a single-level page table for 32-bit addresses?
Subtopic: Paging Calculations

The same calculation for 48-bit virtual addresses, as on common x86-64 systems, with 8-byte entries:

```text
2⁴⁸ ÷ 2¹² = 2³⁶ pages
2³⁶ × 8 bytes = 2³⁹ bytes = 512 GB per process
```

This is why such systems use four levels and allocate only the tables they need.

### Q112. How many processes exist after three `fork()` calls in a row?
Subtopic: Process and Disk Calculations

A common follow-up with a different answer:

```c
fork() && fork();
printf("hi\n");
```

The first call creates a child. In the child it returns 0, so `&&` stops there. The parent gets a non-zero PID and calls the second `fork()`. The total is **3 processes**, and `hi` is printed 3 times, not 4 (assuming no call fails).

### Q113. Calculate total head movement.
Subtopic: Process and Disk Calculations

**SSTF worked out:** from 53, always go to the nearest remaining request.

```text
53 → 65 → 67 → 37 → 14 → 98 → 122 → 124 → 183
   12    2   30   23   84   24    2     59      total = 236
```

At 67 the choice is between 37 (distance 30) and 98 (distance 31), so the head turns back.

**C-LOOK:** 53 up to 183 is 130, the jump to 14 is 169, and 14 to 37 is 23. That gives 322 with the jump, or 153 without it.

### Q114. An application hangs with 0% CPU. What do you suspect?
Subtopic: Troubleshooting

```bash
jstack 8123 | grep -A 6 'Found one Java-level deadlock'
```

```text
Found one Java-level deadlock:
=============================
"worker-1":
  waiting to lock monitor 0x00007f1c2c003f00 (object 0x000000076ab1c2d8, a Account),
  which is held by "worker-2"
```

If there is no deadlock and all threads are waiting inside the pool's `getConnection()`, look for code that borrows a connection and does not return it when an exception is thrown.

### Q115. An application hangs with 100% CPU. What do you suspect?
Subtopic: Troubleshooting

Find the busy thread of Java process 4300, then look it up in the thread dump:

```bash
top -H -b -n 1 -p 4300 | head -12    # busiest thread: 4321
printf '%x\n' 4321                   # prints 10e1
jstack 4300 | grep -A 10 -i 'nid=0x10e1'
```

If the thread is `GC Thread#0`, the heap is probably too small or leaking. If it is `http-worker-7` and always inside the same regular expression, you have found the code to fix. Some newer JDKs print `nid` in decimal, so search for 4321 as well.

### Q116. A system becomes extremely slow when many programs are open. Why?
Subtopic: Troubleshooting

```bash
vmstat 1 3
```

```text
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1  9 6291456  81240   1200  90312 8120 9444  9210  9980 5200 9100  4  9  2 85  0
 0 11 6310912  79904   1184  88760 9032 8716  9874  9120 5410 9350  3  8  1 88  0
```

Constantly high `si` and `so` (swap in and out), many blocked processes (`b`) and mostly I/O wait (`wa`) with little user CPU (`us`) point to thrashing. Swap that is used but shows `si` and `so` near 0 is not a problem.
