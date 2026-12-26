### Q1. What is a computer network?
Subtopic: Network Types

A laptop (`192.168.1.10`) and a printer (`192.168.1.20`) on the same home Wi-Fi form a small network. When you print, the laptop sends the document to the printer using IP for addressing, TCP for reliable delivery and IPP for the print job itself.

### Q2. LAN vs WAN vs MAN vs PAN?
Subtopic: Network Types

```text
PAN  phone  <-> wireless earbuds          a few metres
LAN  laptop <-> office printer            one building
MAN  university campuses linked by fiber  one city
WAN  Pune office <-> London office        thousands of km
```

A company typically owns its LAN equipment but rents WAN links from a telecom provider.

### Q3. Internet vs intranet vs extranet?
Subtopic: Network Types

A retailer's public shop at `shop.example.com` is on the internet. Its HR portal at `hr.corp.example.com`, reachable only from the office or VPN, is on the intranet. A portal where approved suppliers log in to see stock levels is an extranet.

### Q4. What are the network topologies?
Subtopic: Network Types

The cost of a full mesh shows in the number of cables. For `n` devices it needs `n(n − 1) / 2` links:

```text
10 devices, full mesh:  10 × 9 / 2 = 45 links
10 devices, star:       10 links to one central switch
```

In the star, one cut cable isolates one device, but a dead switch isolates all ten.

### Q5. Bandwidth vs throughput vs latency vs jitter?
Subtopic: Performance Metrics

Compare upgrading a link from 100 Mbps to 1 Gbps when latency is 80 ms:

```text
10 KB API response:  80 ms + 0.8 ms  ->  80 ms + 0.08 ms   (no visible gain)
1 GB download:       about 80 s      ->  about 8 s         (10 times faster)
```

If ping times read 80, 81, 79 ms, jitter is low. If they read 40, 150, 60 ms, jitter is high and a voice call will stutter.

### Q6. What are the parts of network delay?
Subtopic: Performance Metrics

A 1500-byte packet crosses a 3000 km, 10 Mbps link, with 100 equal packets already waiting:

```text
transmission = 12,000 bits / 10,000,000 bps = 1.2 ms
propagation  = 3,000,000 m / 200,000,000 m/s = 15 ms
queuing      = 100 × 1.2 ms = 120 ms
```

The queue costs far more than the distance, which is why a busy link feels slow.

### Q7. Circuit switching vs packet switching?
Subtopic: Communication Modes

Users share a 1 Mbps link. Each needs 100 kbps when active and is active 10% of the time. Circuit switching must reserve 100 kbps per user, so it supports 10 users. With packet switching, 35 users can share the link, and the chance that more than 10 are active at once is only about 0.0004.

### Q8. Unicast vs broadcast vs multicast vs anycast?
Subtopic: Communication Modes

```text
Unicast    192.168.1.20    one printer
Broadcast  192.168.1.255   every host in 192.168.1.0/24
Multicast  224.0.0.251     hosts that joined the mDNS group
Anycast    one public IP announced from many cities
```

With anycast, a user in Mumbai and a user in Paris query the same DNS server address, but routing takes each of them to a nearby site.

### Q9. Simplex vs half duplex vs full duplex?
Subtopic: Communication Modes

On Linux you can see what a network card negotiated with the switch:

```text
$ ethtool eth0 | grep -E 'Speed|Duplex'
	Speed: 1000Mb/s
	Duplex: Full
```

Full duplex at 1000 Mb/s means up to 1 Gbps in each direction at the same time. `Duplex: Half` on a modern LAN usually points to a bad cable or a wrong port setting.

### Q10. Client-server vs peer-to-peer?
Subtopic: Communication Modes

Send a 1 GB (8 Gb) file to 100 users:

```text
Client-server: one 1 Gbps server uploads 800 Gb      -> 800 s
Peer-to-peer:  server 1 Gbps + 100 peers × 50 Mbps
               = 6 Gbps total, 800 Gb / 6 Gbps       -> about 133 s at best
```

Each new peer adds upload capacity as well as demand, while each new client only adds demand.

### Q11. What are the seven OSI layers?
Subtopic: Layered Models

The layers give an order for troubleshooting a web page that will not load:

```text
Layer 1  Is the cable plugged in, is the link light on?
Layer 2  Does the switch see the MAC address, is the VLAN right?
Layer 3  Does ping to the gateway and to a remote IP work?
Layer 4  Is TCP port 443 open?
Layer 7  Does HTTP return 200, or an error such as 502?
```

### Q12. OSI vs TCP/IP model?
Subtopic: Layered Models

An HTTPS request mapped to both models:

```text
OSI 7, 6, 5  ->  Application   HTTP, TLS
OSI 4        ->  Transport     TCP, port 443
OSI 3        ->  Internet      IP
OSI 2, 1     ->  Link          Ethernet or Wi-Fi
```

People still use OSI numbers in practice: a "layer 7 load balancer" is one that understands HTTP.

### Q13. What is encapsulation?
Subtopic: Layered Models

### Q14. Why use layers?
Subtopic: Layered Models

HTTP/3 replaced TCP with QUIC at the transport level, yet `GET /orders/42` still means the same thing and returns the same status codes. Application code did not need rewriting, because only the layer beneath HTTP changed.

### Q15. At which layer do common devices work?
Subtopic: Network Devices

What each device looks at when a request for `/api/orders` arrives:

```text
Switch (2)            destination MAC      -> port 7
Router (3)            destination IP       -> next hop 198.51.100.1
Firewall (3-4)        TCP, port 443        -> allow
Load balancer (7)     path /api/orders     -> orders service
```

### Q16. Hub vs switch vs router?
Subtopic: Network Devices

PCs A, B and C are connected together, and A sends a file to C. With a hub, B's cable also carries every frame, so B could capture them. With a switch, only C's port receives them once its MAC address is known. When A opens a website, the frame goes to the router, which forwards the packet to another network.

A home "router" is usually a router, switch, Wi-Fi access point and firewall in one box.

### Q17. What is a MAC address?
Subtopic: MAC Addressing

```text
$ ip link show eth0
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP mode DEFAULT group default qlen 1000
    link/ether 3c:22:fb:10:4a:9e brd ff:ff:ff:ff:ff:ff
```

`link/ether` is the MAC address. You can often spot a randomized one: its second hex digit is `2`, `6`, `a` or `e`, as in `da:a1:19:00:12:34`, which marks a locally administered address.

### Q18. MAC address vs IP address?
Subtopic: MAC Addressing

Laptop `192.168.1.10` sends a packet to server `203.0.113.10` (assuming no NAT):

```text
Hop                 Source MAC   Dest MAC     Source IP      Dest IP
laptop -> router    laptop       router LAN   192.168.1.10   203.0.113.10
router -> next hop  router WAN   next hop     192.168.1.10   203.0.113.10
```

The MAC pair changes on every link, while the IP pair stays the same. With NAT, the router would also replace the source IP.

### Q19. What is ARP?
Subtopic: ARP

The cache on Linux after contacting another machine and the internet:

```text
$ ip neigh
192.168.1.5 dev eth0 lladdr 3c:22:fb:10:4a:9e REACHABLE
192.168.1.1 dev eth0 lladdr 3c:22:fb:00:00:01 STALE
```

There is no entry for any website. Internet traffic uses the MAC of the gateway, `192.168.1.1`.

### Q20. What is ARP spoofing?
Subtopic: ARP

A sign of spoofing is two IP addresses sharing one MAC, when one of them is the gateway:

```text
$ ip neigh
192.168.1.1  dev eth0 lladdr 02:00:00:aa:bb:cc REACHABLE   <- gateway
192.168.1.66 dev eth0 lladdr 02:00:00:aa:bb:cc REACHABLE   <- attacker
```

The victim now sends its internet traffic to `192.168.1.66`, which forwards it so that nothing seems broken. If the victim uses HTTPS, the attacker still cannot read the content.

### Q21. How does a switch learn where devices are?
Subtopic: Switching and VLANs

A switch has just started, so its table is empty:

```text
1. A (port 1) sends to B    learn A = port 1; B unknown -> flood
2. B (port 4) replies to A  learn B = port 4; A known   -> port 1 only
3. A sends to B again       B known                     -> port 4 only
```

Entries expire after a period of silence (often 300 seconds), so a device that moves to another port is learned again.

### Q22. What is a VLAN?
Subtopic: Switching and VLANs

An office uses VLAN 10 for staff (`192.168.10.0/24`) and VLAN 20 for guests (`192.168.20.0/24`) on one switch. Cisco configuration for a staff port:

```text
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
```

A guest on VLAN 20 never sees staff broadcasts, and reaches staff machines only if the router or firewall between the VLANs allows it.

### Q23. Collision domain vs broadcast domain?
Subtopic: Switching and VLANs

With 24 devices connected:

| Setup | Collision domains | Broadcast domains |
|---|---|---|
| 24-port hub | 1 | 1 |
| 24-port switch, one VLAN | 24 | 1 |
| 24-port switch, two VLANs | 24 | 2 |

### Q24. CSMA/CD vs CSMA/CA?
Subtopic: Access and Error Control

After a collision, old 10 Mbps Ethernet waited a random number of 51.2 µs slots. After the 3rd collision in a row, the number was chosen from 0 to 7, so the wait was at most 7 × 51.2 = 358.4 µs.

On Wi-Fi, two laptops at opposite ends of a building may each reach the access point but not hear each other. Neither can detect the collision, so Wi-Fi relies on random waiting, acknowledgments and optional RTS/CTS messages.

### Q25. How are transmission errors detected?
Subtopic: Access and Error Control

```text
Even parity: 1011001 has four 1s    -> parity bit 0
  one bit flips   -> odd number of 1s  -> detected
  two bits flip   -> still even        -> missed

CRC: data 1101, generator 1011
  1101000 divided by 1011 (using XOR)  -> remainder 001
  sent: 1101001; the receiver divides again and expects remainder 000
```

Ethernet uses a 32-bit CRC, which catches far more errors than a single parity bit.

### Q26. IPv4 vs IPv6?
Subtopic: Address Types

IPv6 addresses are shortened by dropping leading zeros and replacing one run of zero groups with `::`:

```text
2001:0db8:0000:0000:0000:ff00:0042:8329
2001:db8::ff00:42:8329
```

`::` may appear only once, otherwise the length of each gap would be ambiguous. In a URL the address needs brackets: `http://[2001:db8::1]:8080/`.

### Q27. Public vs private IP address?
Subtopic: Address Types

```text
172.20.5.4     private  (inside 172.16 to 172.31)
172.32.0.1     public   (just outside the range)
192.168.50.9   private
192.169.0.1    public   (not 192.168)
```

Your laptop may be `192.168.1.10` at home and at a friend's house. There is no conflict, because each router hides its own private network behind a different public address.

### Q28. Which addresses are special?
Subtopic: Address Types

A common container bug is listening only on loopback:

```js
import http from 'node:http'

const server = http.createServer((req, res) => res.end('ok'))
server.listen(3000, '127.0.0.1') // reachable only from inside the container
// server.listen(3000, '0.0.0.0') would accept connections on every interface
```

With `127.0.0.1`, `docker run -p 3000:3000` publishes the port, but requests from the host still fail.

### Q29. What are a subnet mask and CIDR?
Subtopic: Subnetting

### Q30. What were address classes?
Subtopic: Subnetting

A company with 300 hosts did not fit in a class C network (254 hosts), so it needed a class B with 65,534, or several class Cs. With CIDR it gets a `/23`:

```text
2^(32 − 23) − 2 = 510 usable hosts
```

### Q31. Why divide a network into subnets?
Subtopic: Subnetting

A cloud network `10.0.0.0/16` split into tiers:

```text
10.0.1.0/24  public   load balancer
10.0.2.0/24  private  application servers
10.0.3.0/24  private  database
```

One firewall rule, "allow TCP 5432 to `10.0.3.0/24` only from `10.0.2.0/24`", keeps the database unreachable from the public tier.

### Q32. What is NAT?
Subtopic: NAT and DHCP

Two laptops open the same website, and the router's public IP is `203.0.113.7`:

```text
Inside                   Outside               Destination
192.168.1.10:51000  ->   203.0.113.7:40001     198.51.100.20:443
192.168.1.11:51000  ->   203.0.113.7:40002     198.51.100.20:443
```

A reply to port 40002 goes to `192.168.1.11`. An unexpected incoming connection matches no row, so hosting a server at home needs a port forwarding rule.

### Q33. How does DHCP work?
Subtopic: NAT and DHCP

A laptop joins the office Wi-Fi:

```text
Discover  0.0.0.0:68 -> 255.255.255.255:67   "Is there a DHCP server?"
Offer     "You can use 192.168.1.50"
Request   "I will take 192.168.1.50"
Ack       "Yours for 24 hours; gateway 192.168.1.1, DNS 192.168.1.1"
```

If no server answers, many systems assign themselves a `169.254.x.x` address, which is a quick clue that DHCP failed.

### Q34. What does a router do with a packet?
Subtopic: Packet Forwarding

A packet for `10.1.2.5` arrives with TTL 64 at a router that does no NAT:

```text
              Arrives            Leaves
TTL           64                 63
IP pair       unchanged          unchanged
Dest MAC      this router        next-hop router
```

If two routers wrongly point at each other, the packet bounces between them only until its TTL reaches 0, instead of forever.

### Q35. What is longest prefix match?
Subtopic: Packet Forwarding

```text
Routing table                  Destination      Chosen route
10.1.0.0/16    via A           10.1.2.200   ->  10.1.2.128/25 via B
10.1.2.128/25  via B           10.1.2.5     ->  10.1.0.0/16   via A
0.0.0.0/0      via C           203.0.113.9  ->  0.0.0.0/0     via C
```

`10.1.2.5` does not match the `/25`, because that block covers only `10.1.2.128` to `10.1.2.255`.

### Q36. What is a default gateway?
Subtopic: Packet Forwarding

```text
$ ip route
default via 192.168.1.1 dev eth0 proto dhcp metric 100
192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.10 metric 100
```

Traffic to `192.168.1.20` goes directly to that machine. Traffic to `203.0.113.10` goes to `192.168.1.1`. If the default line is missing, local devices still work but the internet does not.

### Q37. Static vs dynamic routing?
Subtopic: Routing Protocols

A static route to a branch office network:

```bash
sudo ip route add 10.20.0.0/16 via 192.168.1.254
```

If `192.168.1.254` fails, this machine keeps sending packets to it until someone edits the route. With OSPF, the routers would detect the failure and switch to another path, if one exists.

### Q38. Distance vector vs link state? RIP vs OSPF vs BGP?
Subtopic: Routing Protocols

Router A can reach C directly over a 10 Mbps link, or through B over two 1 Gbps links:

```text
RIP (hops):              direct = 1          via B = 2            -> direct
OSPF (cost by speed):    direct = 10,000     via B = 100 + 100    -> via B
```

The costs assume an OSPF reference bandwidth of 100 Gbps. RIP picks the much slower path because it ignores speed.

### Q39. What is ICMP? How do `ping` and `traceroute` work?
Subtopic: ICMP and MTU

```text
$ traceroute -n 203.0.113.10
traceroute to 203.0.113.10 (203.0.113.10), 30 hops max, 60 byte packets
 1  192.168.1.1  1.120 ms  0.984 ms  1.013 ms
 2  198.51.100.1  8.412 ms  8.390 ms  8.501 ms
 3  * * *
 4  203.0.113.10  21.734 ms  21.690 ms  21.802 ms
```

Hop 3 shows stars because that router does not answer. It still forwards traffic, since hop 4 replies, so stars in the middle are not proof of a fault.

### Q40. What are MTU and fragmentation?
Subtopic: ICMP and MTU

Test the path with fragmentation forbidden. 1472 bytes of data + 8 (ICMP) + 20 (IP) = 1500:

```bash
ping -c 1 -M do -s 1472 192.0.2.10   # fits a 1500-byte MTU
ping -c 1 -M do -s 1473 192.0.2.10   # 1501 bytes: fails, too long
```

Through a VPN with an MTU of 1420, the largest size that works is 1420 − 28 = 1392. SSH login may work there while a large file copy hangs.

### Q41. What is a socket? What identifies a TCP connection?
Subtopic: Sockets

Two browser tabs on one laptop connect to the same server port:

```text
192.168.1.10:51000  ->  203.0.113.10:443
192.168.1.10:51001  ->  203.0.113.10:443
```

Only the source port differs, but that makes two separate connections. The server stays on port 443 for both, so it does not use up a port per client.

### Q42. What does TCP provide?
Subtopic: Reliability

A server sends a 100,000-byte image. With 1460 bytes of data per segment, TCP splits it into 69 segments (100,000 ÷ 1460 ≈ 68.5). Some may be lost or arrive out of order, but the browser reads exactly the same 100,000 bytes in the same order, with no extra code in the application.

### Q43. Explain the three-way handshake.
Subtopic: Connection Lifecycle

With real numbers, where the client starts at 1000 and the server at 5000:

```text
Client -> SYN      seq=1000
Server -> SYN-ACK  seq=5000 ack=1001
Client -> ACK      seq=1001 ack=5001
Client -> 200 bytes of data, seq=1001
Server -> ACK      ack=1201
```

A SYN uses up one sequence number, so the first data byte is 1001. An ACK names the next byte expected.

### Q44. Why three steps and not two?
Subtopic: Connection Lifecycle

A SYN with `seq=500` gets stuck in the network, and the client gives up. A minute later it reaches the server. With a two-step handshake, the server would open a connection and hold memory for it. With three steps, the server sends a SYN-ACK, the client does not recognize it and answers RST, and the server discards the attempt.

### Q45. How does a TCP connection close?
Subtopic: Connection Lifecycle

A half-finished close is visible on the server:

```text
$ ss -tan state close-wait
Recv-Q  Send-Q   Local Address:Port    Peer Address:Port
1       0            10.0.0.5:8080        10.0.0.9:51734
```

`CLOSE-WAIT` means the peer sent its FIN, but our application has not closed its side. If this count keeps growing, the application is probably leaking sockets by never calling `close()`.

### Q46. What is `TIME_WAIT` for?
Subtopic: Connection Lifecycle

A service opens a new connection to its database proxy for each of 200 requests per second and closes it first:

```text
200 per second × 60 s = about 12,000 sockets in TIME_WAIT
```

Count them with `ss -tan state time-wait | wc -l` (the total includes one header line). A pool of 20 reused connections brings the number close to zero.

### Q47. How does TCP ensure reliability?
Subtopic: Reliability

Five 1000-byte segments are sent, and the one starting at 2000 is lost:

```text
send 1000               -> ACK 2000
send 2000 (lost)
send 3000               -> ACK 2000  (duplicate 1)
send 4000               -> ACK 2000  (duplicate 2)
send 5000               -> ACK 2000  (duplicate 3) -> resend 2000 now
resend 2000             -> ACK 6000  (everything received)
```

Three duplicates trigger the resend without waiting for the timer.

### Q48. Flow control vs congestion control?
Subtopic: Flow and Congestion Control

```text
receiver window 64 KB, congestion window 20 KB -> at most 20 KB in flight (network limits)
receiver window  8 KB, congestion window 20 KB -> at most  8 KB in flight (receiver limits)
```

If the receiving program stops reading, its buffer fills and it advertises a window of 0. The sender then pauses and sends small probes until space is available.

### Q49. How does TCP congestion control work?
Subtopic: Flow and Congestion Control

Linux starts with a window of 10 segments, each with about 1460 bytes of data:

```text
round trip 1: 10 segments   total  14,600 bytes
round trip 2: 20 segments   total  43,800 bytes
round trip 3: 40 segments   total 102,200 bytes
```

So a 100 KB response on a new connection needs about 3 round trips, even on a very fast link. A 14 KB response fits in the first.

### Q50. What is the sliding window?
Subtopic: Flow and Congestion Control

The window is 4 packets, and packet 2 is lost. Packet 1 is acknowledged, so the sender also sends 5:

```text
Go-Back-N:         resend 2, 3, 4, 5
Selective Repeat:  resend 2 only (3, 4 and 5 were buffered)
```

On a clean link both behave the same. The difference grows with the loss rate and the window size.

### Q51. What is head-of-line blocking?
Subtopic: Latency and Framing

A page loads `app.css`, `app.js` and `logo.png` over one HTTP/2 connection. One packet carrying part of the CSS is lost. The JavaScript and image bytes have already arrived in the operating system, but the browser cannot read them until the missing packet is resent, which takes at least one more round trip. Over HTTP/3, only the CSS stream waits.

### Q52. What is Nagle's algorithm?
Subtopic: Latency and Framing

A program writes a small header, then a small body, then waits for the reply. Nagle holds the body until the header is acknowledged, while the receiver delays that ACK (typically by about 40 ms on Linux). Each request then takes about 40 ms longer than it should.

```js
import net from 'node:net'

const socket = net.connect(7000, '10.0.0.5')
socket.setNoDelay(true) // sets TCP_NODELAY
```

Writing the header and body in a single call also fixes it.

### Q53. Does TCP preserve message boundaries?
Subtopic: Latency and Framing

Reading messages that start with a 4-byte length:

```js
let buffer = Buffer.alloc(0)

socket.on('data', (chunk) => {
  buffer = Buffer.concat([buffer, chunk])
  while (buffer.length >= 4) {
    const size = buffer.readUInt32BE(0)
    if (buffer.length < 4 + size) break // wait for the rest
    handleMessage(buffer.subarray(4, 4 + size))
    buffer = buffer.subarray(4 + size)
  }
})
```

Calling `JSON.parse(chunk)` directly works in local tests, then fails in production when a message is split across two reads. Production code should also reject sizes above a maximum.

### Q54. What is TCP keep-alive?
Subtopic: Connection Lifecycle

```text
$ sysctl net.ipv4.tcp_keepalive_time net.ipv4.tcp_keepalive_intvl net.ipv4.tcp_keepalive_probes
net.ipv4.tcp_keepalive_time = 7200
net.ipv4.tcp_keepalive_intvl = 75
net.ipv4.tcp_keepalive_probes = 9
```

With these defaults, a dead peer is noticed after 7200 + 9 × 75 = 7875 seconds, over 2 hours 11 minutes. If the load balancer drops idle connections after 350 seconds, set the first probe to something shorter, such as 60 seconds.

### Q55. TCP vs UDP?
Subtopic: Protocol Choice

A voice call sends 160 bytes of audio every 20 ms:

```text
UDP: 160 + 8 (UDP) + 20 (IP)  = 188 bytes, sent immediately
TCP: 160 + 20 (TCP) + 20 (IP) = 200 bytes, after a handshake
```

The size difference is small. What matters is loss: UDP plays on with a tiny gap, while TCP holds back all later audio until the lost part is resent.

### Q56. Why would you choose UDP?
Subtopic: Protocol Choice

A game sends each player's position 30 times per second. If one update is lost, a newer one arrives about 33 ms later, so resending the old position would be pointless. The same game may still use TCP for purchases and chat, where every message must arrive.

### Q57. What is QUIC?
Subtopic: Transport Features

You are downloading a file while walking out of the house, and your phone moves from Wi-Fi to mobile data:

```text
TCP:   the client IP changes -> the 4-tuple no longer matches -> reconnect
QUIC:  connection ID stays the same -> the server recognizes it -> continue
```

### Q58. What does the UDP checksum do?
Subtopic: Transport Features

The checksum is a 16-bit ones' complement sum. For two words (the real calculation also covers the ports, the length and the IP addresses):

```text
0x1234 + 0xF0F0 = 0x10324
wrap the carry:   0x0324 + 1 = 0x0325
invert:           0xFCDA     <- checksum
receiver check:   0x0325 + 0xFCDA = 0xFFFF  -> no error detected
```

If a DNS reply is damaged, it simply disappears, and the client asks again only because its own timer runs out.

### Q59. What is DNS?
Subtopic: Name Resolution

The name `shop.example.com` is read from right to left, and each level can be run by a different organization:

```text
.  (root)
└── com            run by the .com registry
    └── example    run by the domain's owner
        └── shop   a record the owner created, such as 192.0.2.10
```

No single server stores every name. The root servers only know who is responsible for `.com`.

### Q60. How does DNS resolution work?
Subtopic: Name Resolution

Suppose each server is 20 ms away from the resolver, and nothing is cached:

```text
resolver -> root server          "ask the .com servers"            20 ms
resolver -> .com server          "ask ns1.example.com"             20 ms
resolver -> ns1.example.com      "shop.example.com = 192.0.2.10"   20 ms
```

The first user waits about 60 ms plus the trip to the resolver. The next user of that resolver waits only for the trip to the resolver, until the TTL ends.

### Q61. Recursive vs iterative query?
Subtopic: Name Resolution

Ask a root server directly, without recursion:

```bash
dig +norecurse @a.root-servers.net www.example.com
```

The reply has no answer section. It only lists the name servers for `com.` in the authority section, which is a referral. Running `dig www.example.com` against your normal resolver returns the final address.

### Q62. What are the DNS record types?
Subtopic: Records and Transport

```text
example.com.       3600 IN A      192.0.2.10
www.example.com.   3600 IN CNAME  example.com.
example.com.       3600 IN MX     10 mail.example.com.
example.com.       3600 IN TXT    "v=spf1 ip4:192.0.2.25 -all"
example.com.       3600 IN CAA    0 issue "letsencrypt.org"
```

`example.com` already has A, MX and TXT records (plus NS and SOA), which shows why it cannot also be a CNAME. Some DNS providers offer an ALIAS or "flattened CNAME" feature for this case.

### Q63. Does DNS use TCP or UDP?
Subtopic: Records and Transport

A firewall that allows only UDP 53 causes a confusing fault: most names resolve, but a domain with a large reply fails. The server marks the UDP reply as truncated (the `TC` flag), and the client's retry over TCP is blocked. You can test it with:

```bash
dig +tcp example.com
```

### Q64. You changed a DNS record, but users still reach the old server. Why?
Subtopic: Caching and Security

```text
TTL 86400 (24 h): resolver cached the record Monday 09:50
                  you change it Monday 10:00
                  its users may see the old IP until Tuesday 09:50
TTL 300 (5 min):  the same users move within about 5 minutes
```

Lower the TTL at least one full old TTL before the change, here 24 hours, because resolvers may still hold the record with the long value.

### Q65. What is DNS spoofing?
Subtopic: Caching and Security

An attacker racing the real server must guess the values in the resolver's query:

```text
query ID only:              2^16 = 65,536 combinations
query ID + random port:     up to about 2^32 = 4.3 billion combinations
```

If a fake answer still gets through for `bank.example.com`, the browser shows a certificate warning, because the attacker has no valid certificate for that name.

### Q66. What happens when you type a URL and press Enter?
Subtopic: HTTP Protocol

A rough timeline for a first visit, with a 40 ms round trip to the server:

```text
DNS lookup                20 ms
TCP handshake             40 ms
TLS 1.3 handshake         40 ms
HTTP request + reply      40 ms
Server work               50 ms
First byte               190 ms
```

On the next request, the connection is reused and the first byte arrives after about 90 ms.

### Q67. HTTP vs HTTPS?
Subtopic: TLS

You open `https://shop.example.com/orders?id=42` on café Wi-Fi. Someone watching the network can see the server's IP address and usually the host name (from DNS or the TLS handshake). They cannot see the path, query string, cookies or page. Over plain HTTP they could read and change all of it.

### Q68. How does the TLS 1.3 handshake work?
Subtopic: TLS

The idea of the key share, with tiny numbers (real keys are vastly larger). Public values: p = 23, g = 5.

```text
Client secret a = 6    sends 5^6  mod 23 = 8
Server secret b = 15   sends 5^15 mod 23 = 19
Client computes 19^6 mod 23 = 2
Server computes 8^15 mod 23 = 2     <- same secret, never sent
```

Both secrets are thrown away after the session, which is where forward secrecy comes from.

### Q69. Why use both asymmetric and symmetric encryption?
Subtopic: TLS

RSA with a 2048-bit key and common padding (OAEP with SHA-256) can encrypt at most 190 bytes at a time, so it is unsuitable for a 1 GB download. TLS uses asymmetric operations only during the handshake, then encrypts the whole gigabyte with a fast cipher such as AES-GCM.

### Q70. How does a browser verify a certificate?
Subtopic: TLS

The site opens in Chrome, but a backend service calling it fails:

```text
curl: (60) SSL certificate problem: unable to get local issuer certificate
```

A likely cause is a missing intermediate certificate, which some browsers can obtain on their own. Check what the server sends:

```bash
openssl s_client -connect shop.example.com:443 -servername shop.example.com -showcerts </dev/null
```

With Nginx and Let's Encrypt, the fix is to use `fullchain.pem` instead of `cert.pem`.

### Q71. HTTP/1.1 vs HTTP/2 vs HTTP/3?
Subtopic: HTTP Protocol

A page needs 60 small files from one host. Browsers typically open up to 6 HTTP/1.1 connections per host, so the files load in about 10 rounds of 6. With HTTP/2 or HTTP/3, all 60 requests can be sent at once on one connection. This is why tricks such as joining images into sprites matter less today.

### Q72. HTTP is stateless. How do websites remember you?
Subtopic: State and Storage

```http
POST /login HTTP/1.1
Host: shop.example.com

HTTP/1.1 200 OK
Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax

GET /cart HTTP/1.1
Host: shop.example.com
Cookie: sid=abc123
```

The server looks up `abc123` in its session store and finds user 42. Without the cookie, the `/cart` request would look like one from a stranger.

### Q73. Cookie vs session vs local storage?
Subtopic: State and Storage

A site sets two cookies, `sid` (with `HttpOnly`) and `theme`. In the browser console:

```js
document.cookie                // "theme=dark" - sid is hidden from scripts
localStorage.setItem('draft', 'Hello')
localStorage.getItem('draft')  // "Hello" - still there after a restart
```

An injected script could copy `draft` and `theme`, but could not read `sid`. The user's name and roles stay in the server-side session.

### Q74. What are the important HTTP methods and status codes?
Subtopic: HTTP Protocol

```text
POST   /orders      -> 201 Created, Location: /orders/42
GET    /orders/42   -> 200 OK
GET    /orders/42   -> 304 Not Modified (sent with a matching ETag)
GET    /orders/999  -> 404 Not Found
DELETE /orders/42   -> 204 No Content
GET    /orders      -> 401 Unauthorized (no token)
```

### Q75. What is a WebSocket?
Subtopic: Real-time Communication

```http
GET /chat HTTP/1.1
Host: chat.example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

If Alice is connected to server 1 and Bob to server 2, server 1 cannot reach Bob directly. A shared channel, such as Redis Pub/Sub, passes the message between servers.

### Q76. Polling vs long polling vs SSE vs WebSocket?
Subtopic: Real-time Communication

10,000 users watch an order status page. Polling every 5 seconds creates 10,000 ÷ 5 = 2,000 requests per second, most of which say "no change". SSE sends data only when something happens:

```js
const events = new EventSource('/orders/42/events')
events.onmessage = (e) => console.log(JSON.parse(e.data).status)
```

The user only receives updates here, so a WebSocket would add complexity without benefit.

### Q77. SMTP vs IMAP vs POP3?
Subtopic: Mail and File Transfer

```text
Alice's mail app  --SMTP, port 587-->  mail.example.com
mail.example.com  --SMTP, port 25--->  mail.example.org
Bob's phone       --IMAP, port 993-->  mail.example.org
```

If Bob reads the message on his phone, IMAP also shows it as read on his laptop. With POP3 set to delete after download, the laptop might never see it.

### Q78. FTP vs SFTP vs FTPS?
Subtopic: Mail and File Transfer

The difference is clear in the firewall rules a server needs:

```text
SFTP  TCP 22
FTPS  TCP 21 (or 990) plus a range for data, such as 50000-50100
FTP   the same as FTPS, but passwords are sent in plain text
```

An SFTP session uses the same keys as SSH: `sftp deploy@files.example.com`.

### Q79. What is gRPC, in networking terms?
Subtopic: RPC and Time Sync

One client sends 900 calls per second to a service with three instances:

```text
Layer 4: one connection -> instance A gets 900, B and C get 0
Layer 7: each call is routed -> about 300 each
```

Nginx can balance per call:

```nginx
upstream orders {
  server 10.0.0.11:50051;
  server 10.0.0.12:50051;
  server 10.0.0.13:50051;
}
server {
  listen 8080;
  http2 on;
  location / { grpc_pass grpc://orders; }
}
```

### Q80. What does NTP do, and why does time matter?
Subtopic: RPC and Time Sync

A login server issues a 5-minute token at 12:00, so it expires at 12:05. An API server whose clock runs 6 minutes fast already reads 12:06 and rejects the token as expired. Users see random 401 errors only when they reach that server. `timedatectl` shows whether the clock is synchronized.

### Q81. Forward proxy vs reverse proxy?
Subtopic: Proxies

Forward proxy, chosen by the client:

```bash
curl -x http://proxy.corp.example.com:3128 https://example.com/
```

Reverse proxy, set up by the site owner and invisible to the client:

```nginx
location /api/ {
  proxy_pass http://10.0.0.11:3000;
}
```

### Q82. Layer 4 vs layer 7 load balancing?
Subtopic: Load Balancing

```text
Layer 4   203.0.113.10:5432        -> a database replica (any TCP traffic)

Layer 7   shop.example.com/api/*    -> API servers
          shop.example.com/images/* -> image servers
          header X-Beta: true       -> new version
```

The layer 4 balancer cannot apply the `/api/` rule: it sees only addresses and ports, and with HTTPS passed through, the path is encrypted.

### Q83. What load balancing algorithms exist?
Subtopic: Load Balancing

A cache cluster grows from 4 to 5 servers:

```text
hash(key) % N:       only 4 of every 20 hash values keep their server -> 80% of keys move
consistent hashing:  the new server takes about 1/5 of the keys       -> about 20% move
```

With `% N`, most of the cache is suddenly missed and the database takes the load.

### Q84. What are sticky sessions?
Subtopic: Load Balancing

Three servers keep shopping carts in memory, with sticky sessions. Restarting server B for a release empties the carts of about a third of the users. An added server D also gets only new visitors, so A, B and C stay busy. If carts are in Redis, any server can handle any request, and restarts go unnoticed.

### Q85. How does the application see the real client IP behind a proxy?
Subtopic: Proxies

A client at `203.0.113.7` sends a fake header, and your load balancer adds the address it really saw:

```http
X-Forwarded-For: 198.51.100.99, 203.0.113.7
```

Code that reads the first value gets the fake `198.51.100.99`. In Express, state how many proxies are yours:

```js
app.set('trust proxy', 1) // req.ip is now 203.0.113.7
```

### Q86. What is a CDN?
Subtopic: Content Delivery

```http
/assets/app.3f9a1c.js   Cache-Control: public, max-age=31536000, immutable
/index.html             Cache-Control: no-cache
```

A new release produces `app.8b2d47.js`, and `index.html` points to it. Users get the new code at once with no need to clear the CDN, because the old file name is simply no longer requested.

### Q87. What is a firewall? Stateless vs stateful?
Subtopic: Access Control

A minimal stateful web server firewall. Do not run this over SSH as it is, because it has no rule for port 22 and would lock you out:

```bash
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -j ACCEPT
iptables -P INPUT DROP
```

The second line allows replies to connections the server itself opened. A stateless firewall would need a wide rule for all possible reply ports.

### Q88. What is a VPN?
Subtopic: Secure Channels

A WireGuard client that sends only company traffic through the tunnel:

```ini
[Interface]
PrivateKey = <client-private-key>
Address = 10.8.0.2/32

[Peer]
PublicKey = <server-public-key>
Endpoint = vpn.example.com:51820
AllowedIPs = 10.0.0.0/16
```

`10.0.5.20` goes through the VPN, while normal browsing does not (split tunnel). `AllowedIPs = 0.0.0.0/0` would send all IPv4 traffic through it.

### Q89. What is a man-in-the-middle attack?
Subtopic: Secure Channels

A user on public Wi-Fi types `bank.example.com`, and the browser first tries plain HTTP. An attacker can intercept that request and serve a copy without HTTPS. If the site has previously sent this header over HTTPS, the browser goes straight to HTTPS for a year:

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

### Q90. DoS vs DDoS? How do you defend?
Subtopic: Denial of Service

```text
DoS:   1 host sending 5,000 requests/s        -> block one IP address
DDoS:  50,000 bots × 2 requests/s each        -> 100,000 requests/s
```

Each bot stays below a limit of 10 requests per second per IP, so simple rate limiting does not stop the second attack. It needs a CDN or scrubbing service with enough capacity, plus caching so that most requests never reach the origin.

### Q91. What is a SYN flood?
Subtopic: Denial of Service

If the queue holds 1,024 half-open connections and an attacker sends 1,000 forged SYNs per second, it is full in about one second and real users cannot connect.

```bash
ss -tan state syn-recv | wc -l      # many half-open connections
sysctl net.ipv4.tcp_syncookies      # 1 = use cookies when the queue overflows
```

### Q92. What is an amplification attack?
Subtopic: Denial of Service

```text
request 60 bytes, reply 3,000 bytes  -> amplification 3,000 / 60 = 50×
attacker sends 100 Mbps              -> victim receives about 5 Gbps
```

This does not work through TCP in the same way, because a forged source address never completes the handshake.

### Q93. What is zero trust?
Subtopic: Access Control

An employee opens the payroll application. In the old model, being on the office network or VPN was enough. With zero trust, the application checks the user's login with MFA, whether the laptop is managed and up to date, and whether this person may use payroll. A stolen laptop on the office Wi-Fi gets nothing without those checks.

### Q94. Find the details of 192.168.10.75/26.
Subtopic: Subnet Calculations

The same result in binary, for the last octet:

```text
address    75  = 01001011
mask      192  = 11000000
AND            = 01000000 =  64   network
host bits to 1 = 01111111 = 127   broadcast
```

Usable hosts are everything between them: 126 − 65 + 1 = 62.

### Q95. Find the network and broadcast of 172.16.45.200/20.
Subtopic: Subnet Calculations

Check the third octet in binary:

```text
address    45  = 00101101
mask      240  = 11110000
AND            = 00100000 = 32   network   172.16.32.0
host bits to 1 = 00101111 = 47   broadcast 172.16.47.255
```

Usable addresses run from `172.16.32.1` to `172.16.47.254`. Note that `172.16.40.0` and `172.16.40.255` are ordinary usable hosts here.

### Q96. Divide 10.0.0.0/24 for teams of 100, 50 and 20 hosts.
Subtopic: Subnet Calculations

Used addresses: 128 + 64 + 32 = 224 of 256, leaving 32. A new team of 25 fits in `10.0.0.224/27` (30 usable). A team of 40 does not, because it needs a `/26` with 62 usable addresses, so you would need another address block.

### Q97. Are 192.168.1.130 and 192.168.1.120 in the same /25?
Subtopic: Subnet Calculations

```text
/25 mask, last octet 128:   130 AND 128 = 128    120 AND 128 = 0   -> different
/24 mask, last octet 0:     130 AND 0   = 0      120 AND 0   = 0   -> same
```

With a `/24` mask on both hosts, they would talk directly. If only one is set to `/24` by mistake, it looks for the other with ARP and gets no reply, which is a classic wrong-mask fault.

### Q98. How long does it take to send 1000 bytes over a 2000 km, 1 Mbps link?
Subtopic: Performance Calculations

Change one value at a time to see which part dominates:

```text
1000 bytes at 1 Gbps:   0.008 ms + 10 ms = 10.008 ms   (distance dominates)
1 MB at 1 Mbps:         8,000 ms + 10 ms = 8.01 s      (bandwidth dominates)
```

A link 1000 times faster still cannot take the small message below 10 ms.

### Q99. What is the bandwidth-delay product of 100 Mbps with 50 ms RTT?
Subtopic: Performance Calculations

A TCP window field alone allows 65,535 bytes, so filling this link needs window scaling:

```text
scale 3: 65,535 × 8  =   524,280 bytes   less than 625,000, too small
scale 4: 65,535 × 16 = 1,048,560 bytes   enough
```

For comparison, 1 Gbps with 20 ms RTT needs 1,000,000,000 × 0.02 ÷ 8 = 2.5 MB.

### Q100. How many round trips before the first byte of a new HTTPS response?
Subtopic: Performance Calculations

Three requests in sequence at 100 ms RTT, with TLS 1.3 and ignoring server time:

```text
new connection each time:  3 × 3 RTT       = 9 RTT = 900 ms
one reused connection:     3 + 1 + 1 RTT   = 5 RTT = 500 ms
reused, edge at 20 ms:     5 × 20 ms               = 100 ms
```

### Q101. A website does not load for one user. How do you troubleshoot?
Subtopic: Site Troubleshooting

A session that finds the fault:

```bash
ping -c 2 192.168.1.1            # replies: local network is fine
ping -c 2 8.8.8.8                # replies: internet is fine
dig shop.example.com             # times out: the configured resolver is broken
dig @8.8.8.8 shop.example.com    # answers: the record itself exists
```

The user's DNS setting points to a server that is down. Correcting the DNS server fixes the site, with no change to the website.

### Q102. "Connection refused", "timed out", "reset" and "no route to host": what do they suggest?
Subtopic: Connection Problems

```text
$ nc -zv 192.0.2.10 8080
nc: connect to 192.0.2.10 port 8080 (tcp) failed: Connection refused

$ curl --connect-timeout 5 http://192.0.2.20/
curl: (28) Connection timed out after 5001 milliseconds
```

The first fails at once: check that the application is running and on which address (`ss -ltnp`). The second waits for the full 5 seconds: check security groups and firewalls first.

### Q103. A service works by IP address but not by name. What do you check?
Subtopic: Site Troubleshooting

Compare what DNS says with what the system uses:

```text
$ dig +short api.example.com
203.0.113.10
$ getent hosts api.example.com
192.0.2.99      api.example.com
```

`dig` skips the `hosts` file, while `getent` reads it. The difference points to an old line in `/etc/hosts`. To test the right server with the right certificate name, use `curl --resolve api.example.com:443:203.0.113.10 https://api.example.com/`.

### Q104. An API is fast locally but slow for users far away. How do you improve it?
Subtopic: Site Troubleshooting

```bash
curl -s -o /dev/null -w 'dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}\n' https://api.example.com/orders
```

```text
dns 0.012000  tcp 0.192000  tls 0.372000  first byte 0.602000
```

The times are cumulative. TCP took 180 ms and TLS another 180 ms, so the RTT is about 180 ms. The last step took 230 ms, of which only about 50 ms is server work. Tuning the database would barely help here, while an edge location near users would.

### Q105. Requests fail now and then with "connection reset" behind a load balancer. Why?
Subtopic: Connection Problems

The load balancer keeps idle connections for 60 seconds, but the application closes them after 5. In Node.js, raise the server's values above 60 seconds:

```js
const server = app.listen(3000)
server.keepAliveTimeout = 65_000 // longer than the load balancer's 60 s
server.headersTimeout = 66_000   // slightly longer again
```

Now the load balancer always closes first, so it never sends a request on a connection the application has just closed.

### Q106. A client machine runs out of ports. Why, and what do you do?
Subtopic: Connection Problems

The default Linux range is 32768 to 60999, which is 28,232 ports:

```text
28,232 ports / 60 s in TIME_WAIT = about 470 new connections per second
```

Above that rate to one destination, calls fail with `EADDRNOTAVAIL`. Reusing connections removes the limit:

```js
import http from 'node:http'

const agent = new http.Agent({ keepAlive: true, maxSockets: 50 })
http.get('http://10.0.0.5:8080/orders', { agent }, (res) => res.resume())
```
