### Q1. What is Linux?
Subtopic: Linux Basics

Containers show that "Linux" is really the kernel. An Alpine and an Ubuntu container have different tools and package managers, yet both print the host's kernel version:

```bash
docker run --rm alpine uname -r
docker run --rm ubuntu uname -r
```

### Q2. What is a Linux distribution?
Subtopic: Linux Basics

Installing `curl` in a Dockerfile depends on the base image, because each distribution family has its own package manager:

```text
FROM alpine      ->  RUN apk add --no-cache curl
FROM debian      ->  RUN apt-get update && apt-get install -y curl
FROM rockylinux  ->  RUN dnf install -y curl
```

### Q3. Kernel vs shell?
Subtopic: Kernel and Shell

You type `ls *.txt`. The shell expands `*.txt` to the matching names, finds `/usr/bin/ls` through `PATH` and asks the kernel to start it. The kernel creates the process, reads the directory from disk and passes the output to your terminal.

### Q4. User space vs kernel space? What is a system call?
Subtopic: Kernel and Shell

Even `cat` cannot touch the disk itself. It asks the kernel, one system call at a time (output trimmed):

```bash
strace -e trace=openat,read,write cat hello.txt > /dev/null
```

```text
openat(AT_FDCWD, "hello.txt", O_RDONLY) = 3
read(3, "hi\n", 131072)                 = 3
write(1, "hi\n", 3)                     = 3
read(3, "", 131072)                     = 0
```

### Q5. What does "everything is a file" mean?
Subtopic: Filesystem Layout

`/proc/uptime` has a size of 0 because nothing is stored on disk. The kernel creates the content at the moment you read it:

```bash
stat -c '%s bytes' /proc/uptime   # 0 bytes
cat /proc/uptime                  # 35217.42 139870.11
```

The first number is the seconds since boot.

### Q6. Describe the main directories.
Subtopic: Filesystem Layout

One installed package is spread over several of these directories. For Nginx on Ubuntu:

```text
/usr/sbin/nginx             the program
/etc/nginx/nginx.conf       its configuration
/var/log/nginx/access.log   its logs
/run/nginx.pid              runtime data, gone after a reboot
```

### Q7. How do you find the OS version, kernel and uptime?
Subtopic: System Information

On an Ubuntu server:

```bash
grep PRETTY_NAME /etc/os-release   # PRETTY_NAME="Ubuntu 24.04.1 LTS"
uname -r                           # 6.8.0-45-generic
uptime -p                          # up 3 weeks, 2 days, 4 hours
```

In a container, the first command describes the image, while the other two describe the host.

### Q8. How do you get help for a command?
Subtopic: System Information

`man cd` often finds nothing useful, and `type` tells you why:

```bash
type cd        # cd is a shell builtin   -> use: help cd
type grep      # may be an alias or a path such as /usr/bin/grep
man 5 passwd   # section 5: the file format, not the passwd command
```

### Q9. Which commands do you use to work with files?
Subtopic: Navigation and Paths

`mv` and `cp` overwrite an existing target without asking. With `-i`, you are asked first if `release/conf/app.conf` already exists:

```bash
mkdir -p release/{bin,conf,logs}   # three subdirectories at once
mv -i app.conf release/conf/
```

```text
mv: overwrite 'release/conf/app.conf'?
```

### Q10. Absolute vs relative path?
Subtopic: Navigation and Paths

If you are in `/srv/app/logs`, these two paths name the same file:

```bash
cat ../config/app.yml
cat /srv/app/config/app.yml
realpath ../config/app.yml   # prints /srv/app/config/app.yml
```

The relative one breaks as soon as a script is started from another directory.

### Q11. How do you view a file?
Subtopic: Viewing Files

To investigate a 5 GB log, open only what you need:

```bash
tail -n 1000 app.log | less    # just the newest lines
less +G app.log                # open at the end, scroll up from there
less +F app.log                # follow like tail -f; Ctrl+C to stop and search
```

### Q12. `tail -f` vs `tail -F`?
Subtopic: Viewing Files

You watch `app.log` when logrotate renames it to `app.log.1` and creates a new one. `tail -f app.log` goes quiet, because it is still reading `app.log.1`. `tail -F app.log` reports the change and continues:

```text
tail: 'app.log' has been replaced;  following new file
```

### Q13. What is an inode?
Subtopic: Inodes and Links

Renaming a file changes only the directory entry, so the inode number stays the same:

```bash
ls -i draft.txt            # 1835021 draft.txt
mv draft.txt final.txt
ls -i final.txt            # 1835021 final.txt
```

This is why `mv` within one filesystem is instant even for a 50 GB file.

### Q14. Hard link vs symbolic link?
Subtopic: Inodes and Links

Delete the original and compare what is left:

```bash
echo "hello" > a.txt
ln a.txt hard.txt
ln -s a.txt soft.txt
rm a.txt
cat hard.txt     # hello
cat soft.txt     # cat: soft.txt: No such file or directory
```

### Q15. How do you search for files?
Subtopic: Searching Files

Always quote the pattern. In a directory containing `a.log` and `b.log`, the shell expands an unquoted `*.log` before `find` sees it:

```bash
find . -name *.log      # wrong: becomes find . -name a.log b.log
find . -name "*.log"    # right
```

```text
find: paths must precede expression: `b.log'
```

### Q16. Why use `-print0` with `xargs -0`?
Subtopic: Searching Files

### Q17. How do you archive and compress files?
Subtopic: Archiving and Copying

You can restore one file without unpacking the rest, or drop the top-level folder while extracting:

```bash
tar -xzf app.tar.gz app/config.yml
tar -xzf app.tar.gz --strip-components=1 -C /srv/myapp
```

With the second command, `app/server.js` is written to `/srv/myapp/server.js`. The target directory must already exist.

### Q18. `scp` vs `rsync`?
Subtopic: Archiving and Copying

### Q19. `atime`, `mtime` and `ctime`?
Subtopic: Inodes and Links

A file was last edited at 09:00. Running `chmod` at 11:30 moves only `ctime`:

```bash
chmod 600 report.txt
stat -c 'mtime %y' report.txt
stat -c 'ctime %z' report.txt
```

```text
mtime 2026-03-01 09:00:00.000000000 +0000
ctime 2026-03-01 11:30:00.000000000 +0000
```

### Q20. Explain file permissions.
Subtopic: Permission Bits

`640` means owner 4+2 (read, write), group 4 (read), others 0, shown as `-rw-r-----`.

Only the **first matching class** is checked. If Asha owns a `-r--rw----` file and is also in its group, she cannot write to it: the owner bits apply to her, not the group bits.

### Q21. What do the permissions mean on a directory?
Subtopic: Permission Bits

Asha can remove a file that root owns and that she cannot even read, because the directory is hers:

```bash
ls -ld /home/asha          # drwxr-x--- asha asha
ls -l /home/asha/secret    # -rw------- root root
rm -f /home/asha/secret    # works
```

The reverse also holds: a file you own cannot be deleted from a directory where you have no write permission.

### Q22. How do you change permissions and ownership?
Subtopic: Changing Permissions

The capital `X` repairs a web folder whose modes are mixed up:

```bash
chmod -R u=rwX,go=rX site
stat -c '%a %n' site site/css site/index.html
```

```text
755 site
755 site/css
644 site/index.html
```

Directories got execute, and the HTML file did not.

### Q23. Why is `chmod 777` bad?
Subtopic: Changing Permissions

A web app cannot save uploads, and `chmod 777 uploads` makes the error go away. It also lets any other account on the server plant or change files there. Give the directory to the user the app runs as instead:

```bash
sudo chown -R www-data:www-data /srv/app/uploads
sudo chmod 750 /srv/app/uploads
```

### Q24. What is `umask`?
Subtopic: Permission Bits

A stricter mask for a server where others should see nothing:

```bash
umask 027
touch notes.txt && mkdir reports
stat -c '%a %n' notes.txt reports   # 640 notes.txt, 750 reports
```

The mask clears bits rather than subtracting numbers. With `umask 033`, a new file is `644`, not `633`.

### Q25. What are SUID, SGID and the sticky bit?
Subtopic: Special Bits and ACLs

A shared folder in which every new file belongs to the `dev` group, whoever creates it:

```bash
sudo chgrp dev /srv/shared
sudo chmod 2775 /srv/shared
ls -ld /srv/shared /tmp /usr/bin/passwd
```

The modes show all three bits: `drwxrwsr-x` for the SGID folder, `drwxrwxrwt` for the sticky `/tmp`, and `-rwsr-xr-x` for the SUID `passwd`.

### Q26. What are ACLs?
Subtopic: Special Bits and ACLs

Ravi needs to read one report but should not join the `dev` group. After `setfacl -m u:ravi:r report.csv`, `getfacl report.csv` prints:

```text
# file: report.csv
# owner: asha
# group: dev
user::rw-
user:ravi:r--
group::r--
mask::r--
other::---
```

Remove the entry later with `setfacl -x u:ravi report.csv`.

### Q27. `su` vs `sudo`?
Subtopic: Users and Accounts

A deploy account can be allowed to run a single command as root and nothing else. Add this with `sudo visudo -f /etc/sudoers.d/deploy`:

```text
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart myapp
```

`sudo systemctl restart myapp` then works for `deploy`, while `sudo cat /etc/shadow` does not. `sudo -l` lists what the current user may run.

### Q28. How do you manage users and groups?
Subtopic: Users and Accounts

What happens when `-a` is forgotten:

```bash
id -nG asha                       # asha sudo docker
sudo usermod -G www-data asha     # missing -a
id -nG asha                       # asha www-data
```

Asha has lost `sudo`. If she was the only administrator, repairing it needs root access by another route.

### Q29. What are `/etc/passwd` and `/etc/shadow`?
Subtopic: Users and Accounts

The two entries for one user (hash shortened):

```text
/etc/passwd  asha:x:1001:1001:Asha:/home/asha:/bin/bash
/etc/shadow  asha:$y$j9T$...:20454:0:99999:7:::
```

The `x` means the hash is in `shadow`. `20454` is the date of the last password change, counted in days since 1 January 1970: 1 January 2026.

### Q30. What is a system account?
Subtopic: Users and Accounts

Nobody can get a normal login session as `app`, but its processes still run:

```bash
sudo su - app                  # This account is currently not available.
sudo -u app /srv/app/health.sh # runs normally as app
```

If the web app is hacked, the attacker has only the files and rights of `app`, not those of root.

### Q31. What are stdin, stdout and stderr?
Subtopic: Streams and Redirection

The error skips the pipe and goes straight to the terminal, so `wc` counts only the one valid line:

```bash
ls /etc/hosts /nope | wc -l
```

```text
ls: cannot access '/nope': No such file or directory
1
```

### Q32. Explain redirection and pipes.
Subtopic: Streams and Redirection

A classic mistake is to write to the file you are reading. The shell empties the file before `sort` starts:

```bash
sort names.txt > names.txt      # wrong: names.txt is now empty
sort -o names.txt names.txt     # right: sort reads everything first
```

### Q33. How do you use `grep`?
Subtopic: Searching and Editing Text

In a pattern, `.` matches any character, and a match may be part of a longer word:

```bash
grep "10.0.0.1" access.log       # also matches 10.0.0.12 and 10.0.0.100
grep -Fw "10.0.0.1" access.log   # fixed text, whole word
```

`-F` turns off regular expressions, and `-w` stops the match from ending in the middle of a number.

### Q34. `grep` vs `sed` vs `awk`?
Subtopic: Searching and Editing Text

### Q35. How do `sort`, `uniq`, `cut`, `tr` and `wc` work?
Subtopic: Sorting and Counting

The effect of forgetting to sort before `uniq -c`:

```bash
printf 'red\nblue\nred\n' | uniq -c
printf 'red\nblue\nred\n' | sort | uniq -c
```

```text
      1 red
      1 blue
      1 red

      1 blue
      2 red
```

### Q36. Find the ten IP addresses with most requests in an access log.
Subtopic: Sorting and Counting

The output is a count and an address, highest first:

```text
   4821 203.0.113.50
   1290 198.51.100.7
    310 192.0.2.14
```

A likely follow-up is "only those causing server errors". In the default Nginx log format, the status is field 9:

```bash
awk '$9 >= 500 {print $1}' access.log | sort | uniq -c | sort -rn | head -n 10
```

### Q37. How do you compare files?
Subtopic: Comparing and Parsing

Finding out what someone changed in a config, with `diff -u app.conf.bak app.conf` (timestamps removed):

```text
--- app.conf.bak
+++ app.conf
@@ -1,3 +1,3 @@
 port=8080
-log=debug
+log=info
 workers=4
```

`-` lines exist only in the old file and `+` lines only in the new one.

### Q38. How do you process JSON on the command line?
Subtopic: Comparing and Parsing

`jq` can also count and convert:

```bash
json='{"data":[{"email":"asha@example.com","active":true},{"email":"ravi@example.com","active":false}]}'
echo "$json" | jq '[.data[] | select(.active)] | length'
echo "$json" | jq -r '.data[] | [.email, .active] | @csv'
```

```text
1
"asha@example.com",true
"ravi@example.com",false
```

### Q39. Program vs process vs thread?
Subtopic: Process Lifecycle

`/usr/bin/java` is one program. Start two services with it and you have two processes, each with many threads. `NLWP` is the thread count:

```bash
ps -C java -o pid,nlwp,cmd
```

```text
    PID NLWP CMD
   2310   48 java -jar orders.jar
   2544   35 java -jar payments.jar
```

If `orders` crashes, `payments` keeps running because its memory is separate.

### Q40. How do you view processes?
Subtopic: Monitoring Processes

Choose the columns and sort order you need, such as the four largest memory users:

```bash
ps -eo pid,user,%cpu,%mem,etime,cmd --sort=-%mem | head -n 5
```

`etime` is how long the process has been running. A value of a few seconds on a service that should be up for days means that it keeps restarting.

### Q41. How is a new process created?
Subtopic: Process Lifecycle

`exec` keeps the PID and swaps the program. Here Bash prints its PID and then becomes `ps`:

```bash
bash -c 'echo "shell $$"; exec ps -o pid,cmd -p $$'
```

```text
shell 4120
    PID CMD
   4120 ps -o pid,cmd -p 4120
```

Normally the shell calls `fork` first, so that it still exists when the command ends.

### Q42. What process states exist?
Subtopic: Process Lifecycle

`ps` adds letters after the state. `s` is a session leader, `l` has several threads and `+` is in the foreground:

```text
    PID STAT CMD
    812 Ss   sshd: /usr/sbin/sshd -D
   2310 Ssl  java -jar orders.jar
   3977 D    cp big.iso /mnt/nfs/
   4120 R+   ps -eo pid,stat,cmd
```

Here only `cp` deserves attention: it is stuck waiting for the network filesystem.

### Q43. Zombie vs orphan process?
Subtopic: Process Lifecycle

Find zombies together with their parent:

```bash
ps -eo pid,ppid,stat,cmd | awk '$3 ~ /^Z/'
```

```text
   5120    5098 Z    [worker] <defunct>
```

`kill -9 5120` does nothing. Restart the parent, 5098: when it ends, PID 1 adopts the zombie and collects it at once.

### Q44. What are the important signals?
Subtopic: Signals

When a signal ends a process, the shell reports exit status 128 plus the signal number:

```bash
sleep 100 &
kill "$!"
wait "$!"; echo "$?"     # 143 = 128 + 15, SIGTERM
```

So a container that exits with **137** (128 + 9) received `SIGKILL`, often because it went over its memory limit.

### Q45. `kill` vs `kill -9`?
Subtopic: Signals

A stop script should give the process time and force it only as a last resort:

```bash
kill "$pid"
for _ in {1..10}; do
  kill -0 "$pid" 2>/dev/null || exit 0   # gone, all good
  sleep 1
done
kill -9 "$pid"
```

`kill -0` sends no signal and only checks that the process exists. `docker stop` works the same way, with 10 seconds by default.

### Q46. How do you run something in the background?
Subtopic: Job Control

A long import over an unreliable SSH connection is safest in `tmux`:

```bash
tmux new -s import          # start a named session
./import.sh                 # then press Ctrl+b, d to detach
tmux attach -t import       # later, even from a new SSH login
```

Unlike `nohup`, you return to the live screen and can still type into it.

### Q47. What are `nice` and `renice`?
Subtopic: Job Control

A nightly archive that should not slow down the web server, and a change to a process that is already running:

```bash
nice -n 19 ionice -c 3 tar -czf /backup/data.tar.gz /data
sudo renice -n -5 -p 2310
```

```text
2310 (process ID) old priority 0, new priority -5
```

`ionice -c 3` is the idle class. It has an effect only with disk schedulers that support priorities, such as BFQ.

### Q48. What is a file descriptor? What causes "Too many open files"?
Subtopic: Files and Communication

### Q49. How do processes communicate?
Subtopic: Files and Communication

A named pipe connects two unrelated processes through a path:

```bash
mkfifo /tmp/jobs
echo "resize photo.jpg" > /tmp/jobs &   # waits for a reader
cat /tmp/jobs                           # resize photo.jpg
```

Docker shows another method: the `docker` command talks to its daemon through the Unix socket `/var/run/docker.sock`.

### Q50. What is a context switch?
Subtopic: Monitoring Processes

The kernel counts both kinds of switch for each process:

```bash
grep ctxt /proc/2310/status
```

```text
voluntary_ctxt_switches:	15230
nonvoluntary_ctxt_switches:	412
```

Voluntary means that it waited, for example for I/O or a lock. A fast-growing nonvoluntary count means that it wanted to keep running but had to give up the CPU to others.

### Q51. What is load average?
Subtopic: CPU Load

On a 4-core server, `uptime` ends with `load average: 6.00, 3.90, 1.80`. In the last minute there were 6 / 4 = 1.5 tasks per core, so some had to wait. The numbers fall from left to right, so the problem is recent and growing. `1.80, 3.90, 6.00` would mean that it is recovering.

### Q52. Load is high but CPU use is low. Why?
Subtopic: CPU Load

Twenty workers write to an NFS server that has stopped answering. On a 4-core machine the load climbs to about 20 while the CPU is almost idle:

```text
D    8123 cp report1.pdf /mnt/nfs/
D    8124 cp report2.pdf /mnt/nfs/
D    8125 cp report3.pdf /mnt/nfs/
```

More CPU would not help. The storage has to be repaired.

### Q53. What do the CPU values in `top` mean?
Subtopic: CPU Load

Reading one line:

```text
%Cpu(s): 12.0 us,  5.0 sy,  0.0 ni, 40.0 id, 42.0 wa,  0.0 hi,  1.0 si,  0.0 st
```

Only 18% of the time is real work (12 + 5 + 1). For 42% the CPU was idle with disk I/O pending, so look at `iostat -xz 1` before optimizing code.

### Q54. How do you read `free -h`? Is low "free" memory a problem?
Subtopic: Memory Usage

Only 310 MiB is free here, but the server is healthy:

```text
               total        used        free      shared  buff/cache   available
Mem:           7.7Gi       2.9Gi       310Mi       120Mi       4.5Gi       4.4Gi
```

New programs can still get about 4.4 GiB, because most of the 4.5 GiB of cache can be dropped. Worry when **available** gets close to zero.

### Q55. What is swap?
Subtopic: Memory Usage

Two lines from `vmstat 1` on different servers (columns shortened):

```text
 r  b    swpd    si    so
 1  0  204800     0     0    fine: some old pages were swapped out, no traffic
 2  6 1893200  5120  7340    trouble: swapping in and out every second
```

It is the constant `si`/`so` traffic that hurts, not the amount in `swpd`.

### Q56. What is virtual memory? VSZ vs RSS?
Subtopic: Memory Usage

Three workers each show an RSS of 150 MB, of which 100 MB is the same shared memory. Adding RSS gives 450 MB, but the real use is 100 + 3 × 50 = 250 MB. **PSS** divides the shared part among its users, so it can be added up:

```bash
sudo grep '^Pss:' /proc/2310/smaps_rollup
```

### Q57. What is the OOM killer?
Subtopic: Memory Limits

### Q58. What are cgroups and namespaces?
Subtopic: Memory Limits

You can use both without a container tool:

```bash
# cgroup: the job gets at most 200 MB of RAM and half a CPU
sudo systemd-run --scope -p MemoryMax=200M -p CPUQuota=50% ./job.sh

# PID namespace: ps sees only itself, as PID 1
sudo unshare --pid --fork --mount-proc ps aux
```

`docker run --memory 200m --cpus 0.5` sets the same kind of cgroup limits.

### Q59. `df` vs `du`?
Subtopic: Disk Space

### Q60. `df` says the disk is full, but `du` finds little. Why?
Subtopic: Disk Space

Someone deleted a 40 GiB log that Java still has open. `sudo lsof +L1` shows it with a link count (`NLINK`) of 0:

```text
COMMAND  PID USER  FD   TYPE DEVICE    SIZE/OFF NLINK   NODE NAME
java    2310  app   5w   REG    8,1 42949672960     0 393241 /var/log/app.log (deleted)
```

If a restart must wait, empty the file through the process. This discards its content:

```bash
sudo truncate -s 0 /proc/2310/fd/5
```

### Q61. "No space left on device", but `df -h` shows space. Why?
Subtopic: Disk Space

A PHP app stored one tiny session file per visitor and never removed them. `df -h` shows 40% used, but `df -i` shows the cause:

```text
Filesystem      Inodes   IUsed IFree IUse% Mounted on
/dev/sda1      3276800 3276800     0  100% /
```

Find the directory with the most files:

```bash
sudo du --inodes -xS / 2>/dev/null | sort -rn | head -n 5
```

### Q62. How do you add and mount a disk?
Subtopic: Filesystems

The matching `/etc/fstab` line, with a made-up UUID:

```text
UUID=1c2d3e4f-0000-4a5b-8c6d-112233445566  /data  ext4  defaults,nofail  0  2
```

Check it before rebooting:

```bash
sudo findmnt --verify
sudo mount -a && df -h /data
```

The UUID is safer than `/dev/sdb1`, because device names can change when disks are added.

### Q63. What filesystems do you know?
Subtopic: Filesystems

Data on tmpfs lives in memory, so it is fast and disappears on unmount or reboot:

```bash
sudo mkdir -p /mnt/cache
sudo mount -t tmpfs -o size=512M tmpfs /mnt/cache
df -hT /mnt/cache      # Type column shows tmpfs
```

XFS shows why the choice matters. To make a 500 GB XFS volume smaller, you normally back it up, create a new filesystem and restore the data.

### Q64. What is LVM?
Subtopic: Volumes and RAID

### Q65. What are the common RAID levels?
Subtopic: Volumes and RAID

Usable space with four 4 TB disks (16 TB raw):

```text
RAID 0   16 TB   any failure loses everything
RAID 5   12 TB   survives 1 failed disk
RAID 6    8 TB   survives any 2 failed disks
RAID 10   8 TB   survives 1 per mirror pair
```

If someone runs `rm -rf` on the wrong folder, every level removes the files from all disks at once. That is why you still need backups.

### Q66. What does `fsync` do, and why does it matter?
Subtopic: Filesystems

Replacing a config file so that a power cut leaves either the old or the new version, never half a file:

```js
import { open, rename } from "node:fs/promises";

const file = await open("config.json.tmp", "w");
await file.writeFile(JSON.stringify({ port: 8080 }));
await file.sync();                  // fsync: data is on disk
await file.close();
await rename("config.json.tmp", "config.json");
```

Without `sync()`, the rename could reach the disk before the content does.

### Q67. Which network commands should you know?
Subtopic: Network Commands

`curl` can show where the time goes. The values count from the start of the request:

```bash
curl -s -o /dev/null -w 'dns %{time_namelookup}\nconnect %{time_connect}\ntls %{time_appconnect}\ntotal %{time_total}\n' https://example.com
```

```text
dns 0.012034
connect 0.041210
tls 0.098377
total 1.420518
```

Here the network is fast. Most of the 1.4 seconds is spent waiting for the server and receiving its answer.

### Q68. How do you find which process uses a port?
Subtopic: Network Commands

Your app fails with "address already in use" on port 8080. Find out who has it:

```bash
sudo ss -ltnp 'sport = :8080'
```

```text
State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
LISTEN 0      511          0.0.0.0:8080      0.0.0.0:*    users:(("node",pid=2310,fd=18))
```

`ps -fp 2310` then shows the full command line and who started it.

### Q69. "Connection refused" vs "connection timed out"?
Subtopic: Connection Errors

The speed of the failure is a clue. The first message appears at once, the second after a long wait:

```text
ssh: connect to host 192.0.2.10 port 22: Connection refused
ssh: connect to host 192.0.2.20 port 22: Connection timed out
```

For the first, check that sshd is running on the server. For the second, check the security group, the route and whether the machine is up.

### Q70. How do you troubleshoot a connection?
Subtopic: Connection Errors

An API answers `curl localhost:3000` on the server but is refused from outside, although the firewall is open. On the server:

```bash
ss -ltn 'sport = :3000'
```

```text
State  Recv-Q Send-Q Local Address:Port Peer Address:Port
LISTEN 0      511        127.0.0.1:3000      0.0.0.0:*
```

It listens only on loopback. Bind it to `0.0.0.0`, or keep it private and put Nginx in front.

### Q71. How does Linux resolve a host name?
Subtopic: Network Commands

A developer added `10.0.0.5 api.example.com` to `/etc/hosts` for a test and forgot it. The two tools now disagree:

```bash
getent hosts api.example.com     # 10.0.0.5        api.example.com
dig +short api.example.com       # 203.0.113.20
```

`curl` and most applications use the first answer, so DNS "looks right" while the app connects to the wrong machine.

### Q72. TCP vs UDP?
Subtopic: TCP and UDP

In a video call, a frame that arrives 300 ms late is useless, so sending it again makes no sense: UDP. In a file download, one missing byte corrupts the file, so waiting for a resend is right: TCP.

Setup time differs too. With a 50 ms round trip, TCP plus TLS 1.3 needs 2 round trips (100 ms) before the first HTTP request, and QUIC needs 1 (50 ms).

### Q73. `TIME_WAIT` vs `CLOSE_WAIT`?
Subtopic: TCP and UDP

Count connections by state:

```bash
ss -tan | awk 'NR > 1 {print $1}' | sort | uniq -c | sort -rn
```

```text
    312 CLOSE-WAIT
     95 ESTAB
     40 TIME-WAIT
```

The 40 are harmless. The 312 point to a leak: the app does not close its sockets, for example because it never closes HTTP responses after an error. `sudo ss -tnp state close-wait` names the process.

### Q74. What does a firewall do in Linux?
Subtopic: Ports and Firewalls

### Q75. Which ports should you remember?
Subtopic: Ports and Firewalls

Node running as a normal user on port 80 fails with `Error: listen EACCES: permission denied 0.0.0.0:80`. Instead of running it as root, give the systemd service just that one right:

```ini
[Service]
User=app
AmbientCapabilities=CAP_NET_BIND_SERVICE
```

The common alternative is to listen on 3000 and let Nginx take ports 80 and 443.

### Q76. Describe the boot process.
Subtopic: Boot and Targets

`systemd-analyze` shows how long the stages took on a virtual machine:

```text
Startup finished in 2.135s (kernel) + 9.482s (userspace) = 11.617s
```

`systemd-analyze blame` then lists the slowest units. The stages also help to locate a failure: a `grub>` prompt means the boot loader has a problem, while "emergency mode" often means a bad line in `/etc/fstab`.

### Q77. What is systemd?
Subtopic: Systemd Services

### Q78. `start` vs `enable`? `restart` vs `reload`?
Subtopic: Systemd Services

A service works today but is gone after a reboot, because it was started and never enabled:

```bash
systemctl is-active myapp     # active
systemctl is-enabled myapp    # disabled
sudo systemctl enable myapp
```

For Nginx, test first and then reload, so that open connections are not dropped: `sudo nginx -t && sudo systemctl reload nginx`.

### Q79. Write a systemd service for an application.
Subtopic: Systemd Services

Prove that the restart policy works by killing the process on purpose, on a test server:

```bash
sudo systemctl kill -s SIGKILL myapp
sleep 4
systemctl is-active myapp              # active
systemctl show -p NRestarts myapp      # NRestarts=1
```

`Restart=on-failure` does not restart the service after a clean exit with status 0, nor after `systemctl stop`.

### Q80. A service will not start. What do you check?
Subtopic: Systemd Services

`systemctl status nginx` says only "failed", but the journal has the reason:

```bash
journalctl -u nginx -n 20 --no-pager
```

```text
nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)
```

`sudo ss -ltnp 'sport = :80'` shows that Apache already has the port. Stop and disable it, or move one of the two.

### Q81. How do you manage packages?
Subtopic: Packages and Settings

Find which package a command came from, and stop a package from being upgraded:

```bash
dpkg -S /usr/bin/ssh          # openssh-client: /usr/bin/ssh
sudo apt-mark hold nginx      # nginx set on hold.
apt-mark showhold             # nginx
sudo apt-mark unhold nginx
```

A hold is useful when a new version must be tested before `apt upgrade` installs it on production servers.

### Q82. What are runlevels and targets?
Subtopic: Boot and Targets

A server was installed with a desktop that nobody uses. Boot it without the graphical interface to save memory:

```bash
systemctl get-default                            # graphical.target
sudo systemctl set-default multi-user.target     # from the next boot
sudo systemctl isolate multi-user.target         # switch now, ends the desktop
```

### Q83. What are kernel parameters, and how do you change them?
Subtopic: Packages and Settings

A machine that routes traffic for others needs IP forwarding, and it must survive a reboot:

```bash
echo 'net.ipv4.ip_forward = 1' | sudo tee /etc/sysctl.d/99-forward.conf
sudo sysctl --system
sysctl net.ipv4.ip_forward     # net.ipv4.ip_forward = 1
```

`sudo echo ... > file` would fail, because your own unprivileged shell opens the file. That is why `tee` is used.

### Q84. What is a shebang?
Subtopic: Running and Debugging

A script saved with Windows line endings fails in a confusing way, because the kernel looks for an interpreter called `bash\r`:

```text
/usr/bin/env: 'bash\r': No such file or directory
```

```bash
sed -i 's/\r$//' deploy.sh   # remove the carriage returns
./deploy.sh
```

Note that `sh deploy.sh` ignores the shebang and runs the script with `sh`.

### Q85. What does `set -euo pipefail` do?
Subtopic: Script Safety

Without `pipefail`, a failed step in a pipeline goes unnoticed:

```bash
false | true; echo "$?"      # 0
set -o pipefail
false | true; echo "$?"      # 1
```

`-u` guards against typing errors. If `BUILD_DIR` is misspelled in `rm -rf "$BUILD_DR/"`, the script stops with `BUILD_DR: unbound variable` instead of running `rm -rf /`.

### Q86. Single quotes vs double quotes vs none?
Subtopic: Quoting and Operators

A space in a file name turns one argument into two:

```bash
file="my report.txt"
touch "$file"
rm $file        # tries to delete "my" and "report.txt"
rm "$file"      # deletes the right file
```

```text
rm: cannot remove 'my': No such file or directory
rm: cannot remove 'report.txt': No such file or directory
```

### Q87. What are the special variables?
Subtopic: Variables and Environment

Save this as `cities.sh` and run `bash cities.sh "New York" Paris`:

```bash
echo "$# arguments"
for city in "$@"; do echo "[$city]"; done
```

```text
2 arguments
[New York]
[Paris]
```

With an unquoted `$@`, the loop would run three times: `[New]`, `[York]`, `[Paris]`.

### Q88. `;` vs `&&` vs `||`?
Subtopic: Quoting and Operators

`a && b || c` is not a real if/else, because `c` also runs when `b` fails:

```bash
npm test && ./deploy.sh || echo "tests failed"
```

If the tests pass but `deploy.sh` fails, this still prints "tests failed". Use a proper condition:

```bash
if npm test; then ./deploy.sh; else echo "tests failed"; fi
```

### Q89. `[ ]` vs `[[ ]]`?
Subtopic: Quoting and Operators

An empty variable breaks an unquoted `[ ]` test but not `[[ ]]`:

```bash
name=""
[ $name = "asha" ]      # bash: [: =: unary operator expected
[[ $name = "asha" ]]    # simply false
```

A regular expression with a captured group:

```bash
[[ "v14.2.0" =~ ^v([0-9]+)\. ]] && echo "${BASH_REMATCH[1]}"   # 14
```

### Q90. Shell variable vs environment variable?
Subtopic: Variables and Environment

The child process sees the variable only after `export`:

```bash
city=Pune
bash -c 'echo "[$city]"'    # []
export city
bash -c 'echo "[$city]"'    # [Pune]
```

To set a variable for a single command, put it in front: `PORT=4000 node server.js`.

### Q91. What is `PATH`?
Subtopic: Variables and Environment

The first match wins, which explains why the "wrong" version of a tool runs:

```bash
type -a python3
```

```text
python3 is /home/asha/bin/python3
python3 is /usr/bin/python3
```

The current directory is normally not in `PATH`. That is why you type `./deploy.sh` and not `deploy.sh`.

### Q92. `.bashrc` vs `.bash_profile`?
Subtopic: Variables and Environment

Most `~/.bash_profile` files contain this line, so that aliases also work over SSH:

```bash
[ -f ~/.bashrc ] && . ~/.bashrc
```

To see which kind of shell you are in:

```bash
shopt -q login_shell && echo "login" || echo "non-login"
```

It prints "login" after `ssh user@host`, and usually "non-login" in a new terminal tab on a Linux desktop.

### Q93. Write a script that checks a URL and retries.
Subtopic: Script Safety

Running it against a service that keeps answering 503:

```text
$ ./check.sh https://example.com/health
curl: (22) The requested URL returned error: 503
attempt 1 failed
curl: (22) The requested URL returned error: 503
attempt 2 failed
curl: (22) The requested URL returned error: 503
attempt 3 failed
```

The pauses add up to 2 + 4 + 6 = 12 seconds, and the exit status is 1, so a pipeline step that calls it fails. `-f` is what makes `curl` treat a 503 as an error.

### Q94. How do you clean up when a script ends?
Subtopic: Script Safety

The same method makes sure that a service is started again even if the backup fails halfway:

```bash
#!/usr/bin/env bash
set -euo pipefail

trap 'systemctl start myapp' EXIT
systemctl stop myapp
tar -czf /backup/myapp.tar.gz /srv/myapp/data
```

If `tar` fails because the disk is full, `set -e` ends the script and the trap still starts `myapp`.

### Q95. How do you debug a script?
Subtopic: Running and Debugging

For a script that sets `name="asha"` and runs `echo "hello $name"`, `bash -x hello.sh` prints every expanded command with a `+` in front:

```text
+ name=asha
+ echo 'hello asha'
hello asha
```

To trace only one part of a long script, put `set -x` before it and `set +x` after it.

### Q96. How do you stop two copies of a script running together?
Subtopic: Script Safety

The lock can also be taken inside the script, so it works however the script is started:

```bash
exec 9> /var/lock/backup.lock
flock -n 9 || { echo "already running" >&2; exit 1; }

tar -czf /backup/data.tar.gz /data
```

If cron starts this every 5 minutes and one run takes 12, the runs in between exit at once instead of piling up.

### Q97. How does SSH key authentication work?
Subtopic: SSH Access

### Q98. "Permission denied (publickey)": what do you check?
Subtopic: SSH Access

Everything looks right on the client, but the server's log (`journalctl -u ssh`) explains the refusal:

```text
Authentication refused: bad ownership or modes for directory /home/asha/.ssh
```

Someone had made the folder writable for the group. Fix it on the server:

```bash
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys
```

### Q99. What is an SSH tunnel?
Subtopic: SSH Access

### Q100. What does the "host key changed" warning mean?
Subtopic: SSH Access

`web1` was reinstalled yesterday, so a new key is expected. Confirm it through a trusted path, such as the cloud provider's console:

```bash
# on the server, in the provider's console
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub

# on your machine, only if the fingerprint matches the one in the warning
ssh-keygen -R web1.example.com
```

If nobody rebuilt or moved the server, stop and investigate instead of removing the entry.

### Q101. How do you harden a Linux server?
Subtopic: Server Protection

Put the SSH rules in their own file, such as `/etc/ssh/sshd_config.d/00-hardening.conf`:

```text
PermitRootLogin no
PasswordAuthentication no
AllowGroups ssh-users
```

Then check the syntax and the settings that really apply:

```bash
sudo sshd -t && sudo sshd -T | grep -E '^(permitrootlogin|passwordauthentication)'
```

Before reloading, make sure that your own account is in `ssh-users`, or you will lock yourself out.

### Q102. What are SELinux and AppArmor?
Subtopic: Access Control

On Rocky Linux, Nginx returns 403 for files in `/data/www`, although the permissions are correct. The files have the wrong SELinux label, so give them the web content label:

```bash
sudo ausearch -m avc -ts recent      # shows the denial
sudo semanage fcontext -a -t httpd_sys_content_t "/data/www(/.*)?"
sudo restorecon -Rv /data/www
```

This keeps the protection active, unlike `setenforce 0`.

### Q103. What are Linux capabilities?
Subtopic: Access Control

Containers use the same mechanism. This one keeps only the right to use low ports, even if the process inside is root:

```bash
docker run --cap-drop ALL --cap-add NET_BIND_SERVICE myapp
```

On a host, `getcap -r /usr 2>/dev/null` lists the programs that have capabilities. Treat `CAP_SYS_ADMIN` as almost equal to full root.

### Q104. How do you investigate a possibly compromised server?
Subtopic: Server Protection

Save volatile evidence first, to storage that is not part of the suspect server:

```bash
out=/mnt/evidence
sudo ss -tunap    > "$out/connections.txt"
ps auxf           > "$out/processes.txt"
last -Fi          > "$out/logins.txt"
sudo find /etc /usr/bin /usr/sbin -type f -mtime -7 > "$out/changed.txt"
```

An attacker may have replaced `ps` or `ss` on the machine, so treat the output as a clue and confirm it from the disk snapshot.

### Q105. Where are the logs?
Subtopic: System Logs

Checking for password guessing on Ubuntu:

```bash
sudo grep "Failed password" /var/log/auth.log | tail -n 1
```

```text
Mar  1 10:14:07 web1 sshd[1423]: Failed password for invalid user admin from 203.0.113.50 port 51122 ssh2
```

On Rocky Linux the same messages are in `/var/log/secure`. Some newer systems have neither file by default, so use `journalctl`.

### Q106. How do you use `journalctl`?
Subtopic: System Logs

Narrowing down an incident that happened between 02:00 and 02:15:

```bash
journalctl -u myapp --since "2026-03-01 02:00" --until "2026-03-01 02:15"
journalctl -b -1 -p err           # errors from the previous boot
sudo journalctl --vacuum-size=500M  # deletes old archived logs
```

`-b -1` needs persistent storage in `/var/log/journal`; otherwise the logs are lost at reboot.

### Q107. What is log rotation?
Subtopic: System Logs

A file in `/etc/logrotate.d/` that keeps two weeks of compressed logs:

```text
/var/log/myapp/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    postrotate
        systemctl kill -s HUP myapp
    endscript
}
```

This assumes that `myapp` reopens its log on `SIGHUP`. `sudo logrotate -d /etc/logrotate.d/myapp` shows what would happen without changing anything.

### Q108. How does cron work?
Subtopic: Scheduled Jobs

Two expressions that are easy to misread:

```text
15 8-18/2 * * 1-5   weekdays at 08:15, 10:15, 12:15, 14:15, 16:15 and 18:15
0 9 13 * 5          09:00 on every 13th AND on every Friday
```

When both day fields are restricted, cron runs if **either** matches, so the second line does not mean "Friday the 13th".

### Q109. A script works by hand but not in cron. Why?
Subtopic: Scheduled Jobs

An unescaped `%` ends the command, because cron turns it into a newline:

```text
wrong:  0 2 * * * /srv/app/backup.sh > /var/log/backup-$(date +%F).log 2>&1
right:  0 2 * * * /srv/app/backup.sh > /var/log/backup-$(date +\%F).log 2>&1
```

To reproduce cron's bare environment by hand:

```bash
env -i HOME="$HOME" PATH=/usr/bin:/bin /bin/sh -c '/srv/app/backup.sh'
```

### Q110. Cron vs systemd timers?
Subtopic: Scheduled Jobs

A nightly job as `/etc/systemd/system/backup.timer`, which starts `backup.service`:

```ini
[Unit]
Description=Nightly backup

[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true
RandomizedDelaySec=10m

[Install]
WantedBy=timers.target
```

Enable it with `sudo systemctl enable --now backup.timer`, and see the next run with `systemctl list-timers`. If the server was off at 02:00, the job runs soon after the next boot.

### Q111. What is `strace`?
Subtopic: Tracing and Editing

A program exits with only "failed to start". Its system calls show which file it was looking for:

```bash
strace -f -e trace=openat ./myapp 2>&1 | grep ENOENT
```

```text
openat(AT_FDCWD, "/etc/myapp/config.yml", O_RDONLY|O_CLOEXEC) = -1 ENOENT (No such file or directory)
```

A few `ENOENT` lines for shared libraries are normal, because the loader tries several directories.

### Q112. What are the basic Vim commands?
Subtopic: Tracing and Editing

Useful combinations while editing a config on a server:

```text
42G                             go to line 42
5dd                             delete five lines
gg / G                          start / end of the file
:%s/localhost/db.internal/gc    replace all, asking each time
:w !sudo tee %                  save a file you opened without sudo
```

### Q113. A server is slow. What do you check in the first minute?
Subtopic: Slow Servers

A 4-core server shows these values:

```text
uptime    load average: 14.20, 13.80, 9.10
vmstat    r=1  b=12  si=0  so=0  us=6  wa=71
iostat    nvme0n1  %util=99.8
```

`b=12` means twelve tasks are blocked, `wa` is high and the CPU has little real work. The bottleneck is the disk, and there is no swapping. The next step is to find who uses it with `sudo iotop -o` or `pidstat -d 1`.

### Q114. CPU is at 100%. How do you find the cause?
Subtopic: Slow Servers

Thread 2345 of Java process 2310 uses 99% CPU. Match it to a stack trace:

```bash
top -H -p 2310             # busiest thread: 2345
printf '%x\n' 2345         # 929
jstack 2310 | grep -A 10 -E 'nid=(0x929|2345)'
```

The pattern also covers newer JDKs that print `nid` in decimal. Take three dumps a few seconds apart: if the same method is on top each time, it is your suspect.

### Q115. Memory use keeps growing. What do you do?
Subtopic: Memory Problems

Record the RSS every ten minutes:

```bash
while sleep 600; do echo "$(date +%T) $(ps -o rss= -p 2310)"; done >> rss.log
```

Suppose it grows from 400 MB at 10:00 to 460 at 11:00 and 520 at 12:00. At 60 MB per hour, a 1,000 MB limit is reached in (1,000 - 520) / 60 = 8 hours, at 20:00. A cache would level off instead of rising in a straight line.

### Q116. The disk is 100% full in production. How do you respond?
Subtopic: Disk and Files

Commands that quickly free space on an Ubuntu Docker host. All of them delete data for good:

```bash
sudo journalctl --vacuum-size=200M
sudo apt clean
docker image prune -a                                     # images used by no container
sudo find /var/log -name "*.gz" -mtime +14 -print -delete # rotated logs over 14 days old
```

Run the `find` without `-delete` first. Check with `df -h` after each step, and stop when the service is healthy again.

### Q117. A website returns 502. How do you investigate?
Subtopic: Failing Services

The Nginx error log usually tells you which case it is (shortened):

```text
connect() failed (111: Connection refused) while connecting to upstream
    -> nothing listens on the port: the app is down or uses another one
upstream prematurely closed connection while reading response header
    -> the app accepted the request, then crashed or closed the connection
connect() to unix:/run/myapp.sock failed (13: Permission denied)
    -> Nginx may not open the socket
```

An application that is only too slow normally gives **504**, not 502.

### Q118. A process ignores `kill`. Why?
Subtopic: Failing Services

This loop ignores `SIGTERM`, which you can try safely:

```bash
bash -c 'trap "" TERM; while true; do sleep 1; done' &
pid=$!
kill "$pid"; sleep 1
ps -o pid,stat,cmd -p "$pid"    # still there
kill -9 "$pid"                  # now it ends
```

For a real process, look at the `STAT` column first. `D` or `Z` tells you that `kill -9` will not help.

### Q119. You deleted a file by accident. Can you recover it?
Subtopic: Disk and Files

Someone ran `rm /var/log/app.log`, but the app still has it open:

```bash
sudo lsof +L1 | grep app.log
```

```text
java  2310  app  5w  REG  8,1  52428800  0  393241  /var/log/app.log (deleted)
```

PID 2310, descriptor 5:

```bash
sudo cp /proc/2310/fd/5 /root/app.log.recovered
```

Do this **before** restarting the app. Closing the last descriptor removes the data.

### Q120. SSH to a server fails. What do you do?
Subtopic: Access and Deployment

Filter the verbose output to see how far it gets:

```bash
ssh -v asha@192.0.2.10 2>&1 | grep -E 'Connecting|established|Offering|can continue'
```

```text
debug1: Connecting to 192.0.2.10 [192.0.2.10] port 22.
debug1: Connection established.
debug1: Offering public key: /home/asha/.ssh/id_ed25519 ED25519 SHA256:...
debug1: Authentications that can continue: publickey
```

The network and sshd are fine, and the key was offered but not accepted. So check the user name and `authorized_keys` on the server.

### Q121. A server ran out of memory at night. How do you find out what happened?
Subtopic: Memory Problems

The kernel log on an 8 GB server contains (shortened):

```text
Mar 01 02:07:31 kernel: Out of memory: Killed process 2310 (java) total-vm:9437184kB, anon-rss:6291456kB
```

6,291,456 kB is 6 GiB, so Java was the largest user. The memory history around that time shows whether it was alone:

```bash
sar -r -f /var/log/sysstat/sa01 -s 02:00:00 -e 02:30:00   # /var/log/sa/ on Red Hat
```

A cron job at 02:00 that loads a whole export into memory would explain the timing. The victim is not always the culprit.

### Q122. How would you deploy an application to a bare Linux server?
Subtopic: Access and Deployment

With versioned directories, a release and a rollback are each a change of symlink plus a restart:

```bash
sudo mkdir -p /srv/myapp/releases/1.4.2
sudo tar -xzf myapp-1.4.2.tar.gz -C /srv/myapp/releases/1.4.2
sudo ln -sfn /srv/myapp/releases/1.4.2 /srv/myapp/current
sudo systemctl restart myapp
curl -fsS http://localhost:3000/health

# rollback
sudo ln -sfn /srv/myapp/releases/1.4.1 /srv/myapp/current
sudo systemctl restart myapp
```

The systemd unit always points to `/srv/myapp/current`, so it never has to change.
