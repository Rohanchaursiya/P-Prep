### Q1. What is Docker?
Subtopic: Core Concepts

Run a Python version you have never installed on your machine:

```bash
docker run --rm python:3.13-slim python -c "print('hello from a container')"
```

Docker downloads the image, starts an isolated process, prints the text and removes the container. Nothing is installed on the host.

### Q2. What problem does it solve?
Subtopic: Core Concepts

A developer uses Node 22 locally, but the server has Node 18, so a newer API works on the laptop and crashes in production. With `FROM node:22-slim` in the Dockerfile, the runtime ships with the code and both places run the same Node version. A new team member needs only Docker and one command to start the project.

### Q3. Container vs virtual machine?
Subtopic: Container Tradeoffs

On a Linux host, the container reports the host's kernel version, because there is no second kernel:

```bash
uname -r
docker run --rm alpine uname -r
docker run --rm alpine cat /etc/os-release
```

The first two commands print the same version. The third shows Alpine even if the host is Ubuntu, because only the filesystem differs. A VM would show its own kernel.

### Q4. Image vs container?
Subtopic: Core Concepts

Two containers from one image do not see each other's changes:

```bash
docker run -d --name a nginx
docker run -d --name b nginx
docker exec a touch /tmp/only-in-a
docker exec b ls /tmp/only-in-a
```

The last command fails with "No such file or directory", because the file exists only in the writable layer of `a`.

### Q5. Describe Docker's architecture.
Subtopic: Docker Architecture

The client and daemon can be on different machines. This lists the containers of a remote server, while the CLI runs on your laptop:

```bash
DOCKER_HOST=ssh://deploy@192.0.2.10 docker ps
```

If the daemon is not running, the client still starts but reports:

```text
Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?
```

### Q6. What happens when you run `docker run nginx`?
Subtopic: Docker Architecture

The first run shows the pull step (shortened):

```text
Unable to find image 'nginx:latest' locally
latest: Pulling from library/nginx
...
Status: Downloaded newer image for nginx:latest
```

A second `docker run nginx` skips this and starts almost at once from the local image. It also creates a **second** container rather than reusing the first.

### Q7. Can Linux containers run on Windows and macOS?
Subtopic: Tools and Platforms

On a Windows laptop with Docker Desktop, the client runs on Windows while the daemon runs on Linux:

```bash
docker version --format '{{.Client.Os}} / {{.Server.Os}}'
```

```text
windows / linux
```

On a Mac the first value is `darwin`, and the second is still `linux`.

### Q8. Docker Engine vs Docker Desktop?
Subtopic: Tools and Platforms

A typical team uses both: developers on Windows and macOS install Docker Desktop, while the Ubuntu production server has only Engine, managed as a system service with `sudo systemctl status docker`. The image is the same in both places; only the tool around it differs.

### Q9. What are the drawbacks of containers?
Subtopic: Container Tradeoffs

A small company site with one PHP application and 200 visits a day runs well on a single managed host. Moving it to containers adds an image to patch, a registry, volume backups and log rotation, with little benefit. The same work pays off for ten services released several times a day.

### Q10. What are the alternatives to Docker?
Subtopic: Tools and Platforms

Podman runs the same OCI image with nearly the same command, without a daemon:

```bash
podman run --rm docker.io/library/alpine:3.22 echo hello
```

A common setup is building with Docker in CI and running the result on Kubernetes nodes that only have containerd.

### Q11. What is an image layer?
Subtopic: Layers and Size

Ten services share a 120 MB base image, and each adds 15 MB of its own layers:

```text
Without sharing: 10 x (120 + 15) = 1,350 MB
With shared layers: 120 + (10 x 15) = 270 MB
```

When you pull the second service, Docker prints `Already exists` for the base layers and downloads only the new ones.

### Q12. Where does an image name point?
Subtopic: Names, Tags and Variants

Short names are expanded like this:

```text
nginx                    -> docker.io/library/nginx:latest
myuser/api               -> docker.io/myuser/api:latest
ghcr.io/acme/api:2.1     -> GitHub Container Registry, tag 2.1
localhost:5000/api:2.1   -> a registry on this machine, tag 2.1
```

The first part counts as a registry only if it contains a dot or a port, or is `localhost`.

### Q13. What is wrong with the `latest` tag?
Subtopic: Names, Tags and Variants

Pushing a new version does not move `latest`:

```bash
docker build -t myuser/api:2.0 .
docker push myuser/api:2.0
```

Anyone who runs `docker pull myuser/api` still gets whatever was last pushed as `latest`, perhaps 1.9. Two servers that both run "latest" may also hold different images if they pulled on different days.

### Q14. Tag vs digest?
Subtopic: Names, Tags and Variants

Look up the digest behind a tag, then pin it:

```bash
docker buildx imagetools inspect postgres:17 --format '{{.Manifest.Digest}}'
```

```dockerfile
# Replace <digest> with the 64 hex characters printed above
FROM postgres:17@sha256:<digest>
```

When a patched image is published, the tag `postgres:17` moves to a new digest, but this Dockerfile keeps the old one until someone updates it.

### Q15. How do you make an image smaller?
Subtopic: Layers and Size

A Go service needs the compiler only to build, so the final image can hold little more than the binary:

```dockerfile
FROM golang:1.24 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /app .

FROM gcr.io/distroless/static-debian12
COPY --from=build /app /app
ENTRYPOINT ["/app"]
```

The build stage is hundreds of MB; the final image is a few MB plus the size of the binary.

### Q16. Why does deleting a file in a later layer not shrink the image?
Subtopic: Layers and Size

With a 200 MB archive, the first version ships all 200 MB and the second does not:

```dockerfile
# Bad: the archive stays in the first layer
RUN curl -fsSLO https://example.com/data.tgz
RUN tar xzf data.tgz && rm data.tgz

# Good: the archive never reaches a saved layer
RUN curl -fsSLO https://example.com/data.tgz \
 && tar xzf data.tgz \
 && rm data.tgz
```

### Q17. Alpine vs slim vs distroless?
Subtopic: Layers and Size

A Python package that publishes ready-made wheels only for glibc installs in seconds on `python:3.13-slim`. On `python:3.13-alpine`, pip must compile it from source, so you first need `apk add gcc musl-dev`. The build gets slower and the size advantage can disappear.

### Q18. What is a dangling image?
Subtopic: Image Management

Build the same tag twice with a code change in between, and the first image loses its name:

```bash
docker build -t my-api:dev .
# edit the code
docker build -t my-api:dev .
docker images --filter dangling=true
docker image prune
```

The filter lists the old build as `<none>`. `docker image prune` asks for confirmation, then removes it and keeps `my-api:dev`.

### Q19. `docker save`/`load` vs `export`/`import`?
Subtopic: Image Management

Move an image to a server without internet access:

```bash
docker save my-api:1.0 | gzip > my-api.tgz
# copy the file to the server, then:
docker load -i my-api.tgz
```

If you use `docker export` and `docker import` instead, `docker run my-api:flat` fails with `no command specified`, because `CMD` was lost.

### Q20. What is a multi-platform image?
Subtopic: Names, Tags and Variants

### Q21. What does `docker commit` do, and should you use it?
Subtopic: Image Management

Someone fixes a production container by hand and saves it with `docker commit web web:fixed`. Six months later the base image needs a security update, but `docker history web:fixed` does not show what was edited, so the fix cannot be repeated. One `RUN` line in a Dockerfile would have recorded it. A reasonable use is keeping a broken container's files for later investigation.

### Q22. What are the container states?
Subtopic: Container Lifecycle

Follow one container through several states:

```bash
docker create --name web nginx   # created
docker start web                 # running
docker pause web                 # paused
docker unpause web               # running
docker stop web                  # exited
docker inspect -f '{{.State.Status}}' web
```

The last command prints `exited`. The container still exists until you run `docker rm web`.

### Q23. Explain the common `docker run` options.
Subtopic: Running Containers

The options suit one-off tools as well as services. This checks the syntax of a local file using Node from a container:

```bash
docker run --rm -v "$PWD":/work -w /work node:22-slim node --check server.js
```

`-w` sets the working directory. There is no `-d` or `-p`, because the command runs, prints its result and exits.

### Q24. `docker run` vs `start` vs `exec`?
Subtopic: Running Containers

Using `run` again when you meant `start` gives a name conflict:

```bash
docker run -d --name web nginx
docker stop web
docker run -d --name web nginx   # fails: the name "/web" is already in use
docker start web                 # correct: same container, same data
docker exec web nginx -v         # extra command inside it
```

### Q25. `docker exec` vs `docker attach`?
Subtopic: Running Containers

To look around a running API, use `docker exec -it api sh` and leave with `exit`; the API keeps running. If you attached to a container started with `-it`, press Ctrl+P then Ctrl+Q to detach without stopping it. To only watch the output, `docker logs -f api` is safer than attaching.

### Q26. `docker stop` vs `docker kill`?
Subtopic: Container Lifecycle

`kill` can also send another signal. This makes nginx reload its configuration without stopping:

```bash
docker kill --signal HUP web
```

For a database, use `docker stop -t 60 db`. PostgreSQL then has up to a minute to shut down cleanly; after a plain `docker kill` it must run crash recovery on the next start.

### Q27. Why does my container exit immediately?
Subtopic: Exit Codes and Restarts

`docker run -d ubuntu` exits at once with code 0, because its default command `bash` has no terminal to read from. Starting a service in the background causes the same problem:

```dockerfile
# Bad: the start script returns, so the container ends
CMD service nginx start

# Good: nginx stays in the foreground as the main process
CMD ["nginx", "-g", "daemon off;"]
```

### Q28. What do common exit codes mean?
Subtopic: Exit Codes and Restarts

You can produce most of them yourself:

```bash
docker run --rm alpine sh -c 'exit 3'; echo $?   # 3, from the application
docker run --rm alpine nosuchcmd; echo $?        # 127, not found
docker run --rm alpine /etc; echo $?             # 126, a directory cannot be executed
docker run --nosuchflag alpine; echo $?          # 125, docker run failed
```

Codes above 128 mean 128 + signal number: 137 = 128 + 9 (`SIGKILL`), 143 = 128 + 15 (`SIGTERM`).

### Q29. What restart policies exist?
Subtopic: Exit Codes and Restarts

You stop a container on Friday for maintenance, and the server reboots on Saturday. With `always` it is running again on Saturday; with `unless-stopped` it stays stopped. You can change the policy without recreating the container:

```bash
docker update --restart unless-stopped api
docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' api
```

### Q30. Is data lost when a container stops?
Subtopic: Container Lifecycle

```bash
docker run -d --name box alpine sleep 1000
docker exec box sh -c 'echo hello > /note.txt'
docker stop box && docker start box
docker exec box cat /note.txt   # hello
docker rm -f box
docker run --rm alpine cat /note.txt   # No such file or directory
```

The file survived the restart, but not the removal.

### Q31. How do you view logs and resource use?
Subtopic: Inspection and Debugging

Take one snapshot with only the columns you need:

```bash
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

```text
NAME      CPU %     MEM USAGE / LIMIT
api       0.42%     118.3MiB / 512MiB
db        1.87%     201.6MiB / 1GiB
```

If `api` climbs steadily towards 512 MiB, check for a memory leak before it is killed.

### Q32. How do you copy files in and out?
Subtopic: Inspection and Debugging

`docker cp` also works on a **stopped** container, so you can collect evidence after a crash, when `docker exec` is no longer possible:

```bash
docker cp api:/app/heapdump.hprof ./heapdump.hprof
```

A file copied into the container disappears when Compose recreates it, which is why a "fixed" config can break again after the next deployment.

### Q33. What is a Dockerfile?
Subtopic: Dockerfile Instructions

A complete Dockerfile for a small Python web application:

```dockerfile
FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
USER 10001
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "app:app"]
```

Build it with `docker build -t shop .` and start it with `docker run -p 8000:8000 shop`. It assumes `gunicorn` is listed in `requirements.txt`.

### Q34. `CMD` vs `ENTRYPOINT`?
Subtopic: Startup and Health

### Q35. Shell form vs exec form?
Subtopic: Startup and Health

The two forms treat variables differently:

```dockerfile
CMD ["echo", "$HOME"]
# prints: $HOME

CMD echo $HOME
# prints: /root
```

If you need a variable and correct signals, combine them: `CMD ["sh", "-c", "exec node server.js --port $PORT"]`. The `exec` replaces the shell, so Node becomes PID 1 and receives `SIGTERM`.

### Q36. `RUN` vs `CMD`?
Subtopic: Dockerfile Instructions

```dockerfile
FROM alpine
RUN date > /built.txt
CMD cat /built.txt; date
```

Every container prints the same first line (when the image was built) and a new second line (when the container started). A classic mistake is `RUN npm start`: the server starts during the build, and the build never finishes.

### Q37. `COPY` vs `ADD`?
Subtopic: Dockerfile Instructions

The same archive gives different results:

```dockerfile
COPY site.tar.gz /srv/   # result: /srv/site.tar.gz
ADD  site.tar.gz /srv/   # result: the unpacked files in /srv/
```

With `ADD https://example.com/site.tar.gz /srv/`, the file is downloaded but by default **not** unpacked. Surprises like this are why teams prefer `COPY`.

### Q38. `ARG` vs `ENV`?
Subtopic: Dockerfile Instructions

```dockerfile
ARG PY=3.13
FROM python:${PY}-slim
ARG PY
RUN echo "building for Python $PY"
ARG GIT_SHA=unknown
ENV GIT_SHA=$GIT_SHA
```

Without the second `ARG PY`, the `echo` would print an empty value. The last two lines keep a build value at runtime: after `docker build --build-arg GIT_SHA=3f9c2ab .`, the application can read `GIT_SHA` and show it on a version page.

### Q39. Does `EXPOSE` publish a port?
Subtopic: Dockerfile Instructions

The nginx image contains `EXPOSE 80`:

```bash
docker run -d --name web1 nginx
docker port web1          # prints nothing: not published
docker run -d --name web2 -P nginx
docker port web2
```

```text
80/tcp -> 0.0.0.0:32768
80/tcp -> [::]:32768
```

The host port is chosen by Docker, so yours may differ.

### Q40. How does the build cache work?
Subtopic: Build Cache and Context

### Q41. What is a multi-stage build?
Subtopic: Build Best Practices

### Q42. What is the build context and `.dockerignore`?
Subtopic: Build Cache and Context

### Q43. How do you write an `apt-get` step properly?
Subtopic: Build Best Practices

The failure case, with the commands in separate layers:

```dockerfile
RUN apt-get update
RUN apt-get install -y curl
```

Weeks later you change the second line to `curl git`. Docker reuses the cached `update` layer, so apt asks for a package version that the mirror has already replaced. The build stops with `404 Not Found` and a hint to run `apt-get update`.

### Q44. What is BuildKit?
Subtopic: Build Cache and Context

### Q45. How does `HEALTHCHECK` work?
Subtopic: Startup and Health

`node:22-slim` has no `curl`, so a curl check would always fail. Use the runtime that is already there:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD ["node", "-e", "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
```

Read the result with `docker inspect -f '{{.State.Health.Status}}' api`, which prints `starting`, `healthy` or `unhealthy`. After a crash of the endpoint, three failed checks at 30-second intervals mean it takes over a minute to be marked unhealthy.

### Q46. List Dockerfile best practices.
Subtopic: Build Best Practices

Several of them together in a Node.js image without a build step:

```dockerfile
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
CMD ["node", "src/server.js"]
```

It has a pinned major version, dependencies before code for caching, no dev packages, a non-root user and exec form. A `.dockerignore` keeps `.env` and `node_modules` out of the context.

### Q47. Volume vs bind mount vs tmpfs?
Subtopic: Mount Types

### Q48. `-v` vs `--mount`?
Subtopic: Mount Types

A typo in the path (`confg`) shows the difference:

```bash
docker run -v "$PWD/confg":/etc/app my-api:1.0
docker run --mount type=bind,src="$PWD/confg",dst=/etc/app my-api:1.0
```

The first starts with an empty `/etc/app` and leaves a new `confg` directory on the host. The second stops with a clear message:

```text
invalid mount config for type "bind": bind source path does not exist: /home/dev/confg
```

### Q49. What happens when you mount over a non-empty directory?
Subtopic: Mount Behavior

nginx ships with a welcome page in `/usr/share/nginx/html`:

```bash
mkdir empty
docker run -d -p 8081:80 -v "$PWD/empty":/usr/share/nginx/html nginx
docker run -d -p 8082:80 -v html:/usr/share/nginx/html nginx
```

Port 8081 returns `403 Forbidden`, because the empty bind mount hides the page. Port 8082 shows the welcome page, because the new named volume was filled from the image.

### Q50. Named vs anonymous volume?
Subtopic: Mount Types

```bash
docker run -d -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=dev postgres:17
docker run -d -e POSTGRES_PASSWORD=dev postgres:17
docker volume ls -q
```

The list shows `pgdata` and a 64-character hexadecimal name. The second one exists because the image declares a `VOLUME`. After you remove both containers, it is easy to attach `pgdata` again, but hard to tell what the random name held.

### Q51. How do you back up a volume?
Subtopic: Data Safety

A backup is useful only if you can restore it. This fills a new volume from the archive:

```bash
docker volume create mydata-restored
docker run --rm -v mydata-restored:/data -v "$PWD":/backup:ro alpine \
  tar xzf /backup/mydata.tgz -C /data
```

For a running PostgreSQL container, use its own tool:

```bash
docker exec db pg_dump -U postgres app > app.sql
```

### Q52. Why do I get permission errors with mounts?
Subtopic: Mount Behavior

On a Linux host with user ID 1000:

```bash
docker run --rm -v "$PWD":/w alpine touch /w/a.txt
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/w alpine touch /w/b.txt
ls -ln a.txt b.txt
```

`a.txt` belongs to UID 0, so your editor cannot save changes to it. `b.txt` belongs to UID 1000 and works normally.

### Q53. Should you run a database in Docker?
Subtopic: Data Safety

For tests, a throwaway database in memory is fast and always starts clean:

```bash
docker run --rm -d --name testdb -p 127.0.0.1:5433:5432 \
  --tmpfs /var/lib/postgresql/data \
  -e POSTGRES_PASSWORD=test postgres:17
```

All data is gone when it stops, which is ideal for CI. For a payment system in production, a managed database with automatic backups and failover is usually the better answer.

### Q54. What network drivers exist?
Subtopic: Network Drivers

An API and its database on one server use a `bridge` network. A monitoring agent that must see the server's real interfaces uses `host`:

```bash
docker run -d --network host nginx
```

On Linux, nginx is now on port 80 of the server without `-p`, and it fails to start if that port is already taken. A batch job that processes untrusted files can use `none`, so it cannot send data anywhere.

### Q55. Default bridge vs user-defined bridge?
Subtopic: Network Drivers

### Q56. How do you connect from one container to another?
Subtopic: Container Communication

```bash
docker network create backend
docker run -d --name cache --network backend -p 6380:6379 redis:7-alpine
docker run --rm --network backend redis:7-alpine redis-cli -h cache -p 6379 ping
```

The last command prints `PONG`. Other containers use port 6379; the published port 6380 is only for connections through the host.

### Q57. Why does `localhost` not work inside a container?
Subtopic: Container Communication

A server runs directly on your laptop on port 3000:

```bash
docker run --rm curlimages/curl http://localhost:3000
docker run --rm --add-host=host.docker.internal:host-gateway \
  curlimages/curl http://host.docker.internal:3000
```

The first fails with `curl: (7) Failed to connect to localhost port 3000`, because nothing listens inside that container. The second reaches the laptop, as long as the server there does not listen only on `127.0.0.1` (this last condition matters on Linux).

### Q58. What does `-p 8080:80` do?
Subtopic: Published Ports

Two containers can use the same internal port if the host ports differ:

```bash
docker run -d --name blue -p 8080:80 nginx
docker run -d --name green -p 8081:80 nginx
curl -I http://localhost:8081
```

The reply starts with `HTTP/1.1 200 OK` from `green`. For UDP, add the protocol: `-p 5353:53/udp`.

### Q59. The port is published, but the application is unreachable. Why?
Subtopic: Connectivity Problems

Flask's development server listens on `127.0.0.1` by default. With `-p 5000:5000`, the browser shows an empty or reset connection although the log says the server is running. The fix is one option:

```dockerfile
CMD ["flask", "run", "--host=0.0.0.0", "--port=5000"]
```

The startup log is the clue: `Running on http://127.0.0.1:5000` alone means it accepts only connections from inside the container.

### Q60. How do published ports interact with a firewall?
Subtopic: Published Ports

A server has `ufw deny 5432`, and PostgreSQL was started with `-p 5432:5432`. The database is still reachable from the internet. Publish it only locally, and use an SSH tunnel for administration:

```bash
docker run -d --name db -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=change-me postgres:17
# from your laptop:
ssh -L 5432:127.0.0.1:5432 deploy@203.0.113.10
```

### Q61. How do you debug container networking?
Subtopic: Connectivity Problems

Inside the netshoot container, test one step at a time:

```bash
nslookup db
nc -zv db 5432
curl -v http://localhost:3000/health
```

- The name does not resolve: the containers are not on the same user-defined network.
- "Connection refused": the name works, but nothing listens on that port.
- A timeout: a firewall or wrong network is dropping packets.

### Q62. What is Docker Compose?
Subtopic: Compose Basics

Without Compose, a new developer must type all of this in the right order:

```bash
docker network create shop
docker volume create pgdata
docker run -d --name db --network shop -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=dev postgres:17
docker build -t shop-api .
docker run -d --name api --network shop -p 8080:3000 -e DB_HOST=db shop-api
```

With a `compose.yaml` in the repository, it becomes `docker compose up -d`.

### Q63. Write a Compose file for an API with a database and cache.
Subtopic: Compose Basics

If you forget the password, the `:?` syntax stops the start instead of creating a database with an empty password:

```text
required variable DB_PASSWORD is missing a value: set DB_PASSWORD
```

Set it in `.env`, run `docker compose up -d`, and Compose starts `db` and `cache` first. `api` starts only after `pg_isready` succeeds. The API is at `http://localhost:8080`, while `db` and `cache` have no host ports at all.

### Q64. `docker-compose` vs `docker compose`?
Subtopic: Compose Basics

Old scripts can break on container names, because the separator changed for a project called `shop`:

```text
docker-compose (v1):  shop_api_1
docker compose (v2):  shop-api-1
```

Use the service name instead, which works regardless of the container name: `docker compose exec api sh`. If a file still contains `version: "3.8"`, Compose prints a warning that the attribute is obsolete; just delete the line.

### Q65. Does `depends_on` wait until a service is ready?
Subtopic: Service Communication

PostgreSQL's container starts in under a second but may need several seconds to accept connections, so an API that connects at once gets `ECONNREFUSED`. A retry in the application also covers later database restarts:

```js
async function connectWithRetry(connect, attempts = 10) {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await connect()
    } catch (err) {
      if (i === attempts) throw err
      await new Promise((resolve) => setTimeout(resolve, 1000 * i))
    }
  }
}
```

### Q66. How do services communicate in Compose?
Subtopic: Service Communication

In a folder called `shop`, the default network is `shop_default`. You can separate services with your own networks:

```yaml
services:
  proxy:
    image: nginx
    networks: [front]
  api:
    build: .
    networks: [front, back]
  db:
    image: postgres:17
    environment: { POSTGRES_PASSWORD: dev }
    networks: [back]
networks:
  front:
  back:
```

`api` reaches the database at `db:5432`, but `proxy` cannot even resolve the name `db`.

### Q67. `docker compose up` vs `start` vs `run`?
Subtopic: Compose Commands

You change `LOG_LEVEL` in `compose.yaml`:

```bash
docker compose start                        # old container, old LOG_LEVEL
docker compose up -d                        # recreates api with the new value
docker compose run --rm api npm run migrate # one-off task, then removed
```

`run` does not publish the service's ports by default, so it does not clash with the running API. Add `--service-ports` if you need them.

### Q68. `docker compose stop` vs `down`?
Subtopic: Compose Commands

For a project called `shop` with a `pgdata` volume:

```bash
docker compose down
docker volume ls -q     # shop_pgdata is still there
docker compose up -d    # new containers, same data

# DESTRUCTIVE: deletes the database data
docker compose down -v
```

The last form is useful to reset a development database so that its init scripts run again. Never use it on a server without a backup.

### Q69. How do you handle environment variables?
Subtopic: Configuration and Development

`.env` contains `TAG=1.4` and `LOG_LEVEL=debug`:

```yaml
services:
  api:
    image: myuser/api:${TAG}
    environment:
      LOG_LEVEL: ${LOG_LEVEL}
```

`TAG` only selects the image and does not exist inside the container. `LOG_LEVEL` does, because it is listed under `environment`. If a variable is set in both `env_file` and `environment`, the value in `environment` wins.

### Q70. How do you use different settings per environment?
Subtopic: Configuration and Development

A database viewer that starts only on request:

```yaml
services:
  db:
    image: postgres:17
    environment: { POSTGRES_PASSWORD: dev }
  adminer:
    image: adminer
    profiles: [debug]
    ports: ["127.0.0.1:8081:8080"]
```

`docker compose up -d` starts only `db`. `docker compose --profile debug up -d` starts both. Keep development bind mounts in `compose.override.yaml`; when you pass files with `-f` in production, the override is not loaded.

### Q71. How do you scale a service?
Subtopic: Compose Commands

With `ports: ["8080:3000"]`, the second copy fails with `Bind for 0.0.0.0:8080 failed: port is already allocated`. Publish only the proxy instead:

```yaml
services:
  proxy:
    image: nginx
    ports: ["8080:80"]
  api:
    build: .
    expose: ["3000"]
```

`docker compose up -d --scale api=3` then creates `shop-api-1`, `shop-api-2` and `shop-api-3`, and nginx (configured with `proxy_pass http://api:3000`) forwards to them.

### Q72. How do you get live reload in development?
Subtopic: Configuration and Development

Compose Watch copies changed files into the container and rebuilds only when dependencies change:

```yaml
services:
  web:
    build: .
    command: npm run dev
    develop:
      watch:
        - action: sync
          path: ./src
          target: /app/src
        - action: rebuild
          path: package.json
```

Run `docker compose watch`. No bind mount is used, so the image's `node_modules` stays visible.

### Q73. How do containers provide isolation?
Subtopic: Linux Kernel Features

On a Linux host, the same process is visible from both sides:

```bash
docker run -d --name s alpine sleep 1000
docker exec s ps             # sleep is PID 1
ps -ef | grep 'sleep 1000'   # the same process with a normal host PID
```

This shows that a container is not a machine: host root can see the process and even kill it with `kill`.

### Q74. What namespaces are used?
Subtopic: Linux Kernel Features

```bash
docker run --rm alpine ps
docker run --rm --pid host alpine ps
docker run --rm --hostname web1 alpine hostname
```

The first lists only `ps` itself, as PID 1. The second shares the host's `pid` namespace, so it lists the host's processes too. The third prints `web1`, because the `uts` namespace gives the container its own hostname.

### Q75. What are cgroups?
Subtopic: Linux Kernel Features

On a host with cgroup v2, you can read the limits from inside the container:

```bash
docker run --rm --memory 512m --cpus 1.5 alpine \
  cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max
```

```text
536870912
150000 100000
```

512 MiB is 536,870,912 bytes. The second line means 150,000 microseconds of CPU time per 100,000-microsecond period, which is 1.5 CPUs.

### Q76. What is a union filesystem and copy-on-write?
Subtopic: Linux Kernel Features

`docker diff` shows what is in the writable layer:

```bash
docker run --name t alpine sh -c 'echo hi >> /etc/motd; echo new > /note.txt'
docker diff t
```

```text
C /etc
C /etc/motd
A /note.txt
```

`C` means changed: `/etc/motd` was copied up from the image before the write. `A` means added. The Alpine image itself is unchanged.

### Q77. What is the PID 1 problem?
Subtopic: Runtime and Processes

`sleep` has no `SIGTERM` handler, so as PID 1 it ignores the signal:

```bash
docker run -d --name a alpine sleep 600
time docker stop a     # about 10 seconds, then SIGKILL
docker run -d --init --name b alpine sleep 600
time docker stop b     # about a second or less
```

With `--init`, a tiny init process is PID 1 and forwards the signal. `sleep` is then an ordinary process, so the default action (terminate) applies.

### Q78. What are containerd, runc and OCI?
Subtopic: Runtime and Processes

Because runtimes follow a standard, you can replace the lowest level. With gVisor installed and registered as `runsc`, the same image runs in a stronger sandbox:

```bash
docker info --format '{{.DefaultRuntime}}'
docker run --rm --runtime=runsc alpine echo sandboxed
```

The first command normally prints `runc`. Neither the image nor the Dockerfile changes.

### Q79. What happens to containers if the Docker daemon restarts?
Subtopic: Runtime and Processes

Put this in `/etc/docker/daemon.json` and reload the daemon with `sudo systemctl reload docker`:

```json
{
  "live-restore": true
}
```

A later `sudo systemctl restart docker` leaves the containers running, and `docker ps` still shows, for instance, `Up 3 days`. Without the setting, a container with the default `no` policy stays stopped after the restart. Live restore is not available for Swarm services.

### Q80. How do you secure a container?
Subtopic: Container Hardening

### Q81. Why not run as root?
Subtopic: Container Hardening

On a Linux host with a default (rootful) setup, compare the two users with a root-only host file mounted:

```bash
docker run --rm -v /etc/shadow:/s:ro alpine head -n 1 /s
docker run --rm --user 10001 -v /etc/shadow:/s:ro alpine head -n 1 /s
```

The first prints a line of the host's password file. The second fails with `Permission denied`. The mount is equally careless in both, but the non-root user limits the damage. In a Dockerfile, the fix is a `USER` line.

### Q82. Why is mounting `docker.sock` dangerous?
Subtopic: Container Hardening

Mounting it as read-only does not help:

```bash
docker run -v /var/run/docker.sock:/var/run/docker.sock:ro some-tool
```

`:ro` only prevents replacing the socket file. The tool can still connect and send API requests, including "create a container". A reverse proxy that only needs to list containers should talk to a socket proxy that allows `GET /containers` and rejects `POST`.

### Q83. What does `--privileged` do?
Subtopic: Container Hardening

A VPN container needs to create a network tunnel. Give it exactly that:

```bash
docker run -d --cap-add NET_ADMIN --device /dev/net/tun my-vpn:1.0
```

With `--privileged`, the same container could also access the host's disks under `/dev` and mount them. If a guide tells you to use `--privileged`, first find out which capability or device it really needs.

### Q84. How do you manage secrets?
Subtopic: Secrets and Supply Chain

Compose can mount a secret as a file, and the official PostgreSQL image can read its password from one:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
secrets:
  db_password:
    file: ./secrets/db_password.txt
```

`docker inspect` now shows only the file path, not the password. Keep the `secrets/` folder out of Git.

### Q85. How do you scan images?
Subtopic: Secrets and Supply Chain

A CI step that fails the build only for serious problems that already have a fix:

```bash
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 my-api:1.0
```

By default Trivy returns exit code 0 even when it finds vulnerabilities, so without `--exit-code 1` the pipeline would stay green.

### Q86. What are SBOM, signing and provenance?
Subtopic: Secrets and Supply Chain

```bash
docker buildx build --sbom=true --provenance=mode=max \
  -t ghcr.io/acme/api:1.0 --push .
cosign sign --key cosign.key "ghcr.io/acme/api@$DIGEST"
cosign verify --key cosign.pub "ghcr.io/acme/api@$DIGEST"
```

`DIGEST` holds the `sha256:...` value of the pushed image. When a serious flaw is announced in a library, you search the stored SBOMs to see which images contain it, instead of rescanning or guessing.

### Q87. What is a registry?
Subtopic: Registry Access

You can run a small one on your own machine to see how it works:

```bash
docker run -d -p 127.0.0.1:5000:5000 --name registry registry:2
docker pull alpine
docker tag alpine localhost:5000/alpine:test
docker push localhost:5000/alpine:test
```

The address in front of the image name decides where `push` sends it.

### Q88. How do you publish an image?
Subtopic: Registry Access

Pushing without your namespace is the usual first mistake:

```bash
docker push my-api:1.0
```

```text
The push refers to repository [docker.io/library/my-api]
...
denied: requested access to the resource is denied
```

`library` is reserved for official images. Tag it as `myuser/my-api:1.0` and push again.

### Q89. What tagging strategy do you use in CI?
Subtopic: Build Pipelines

CI builds commit `3f9c2ab` once. After staging has passed, the release only adds a second tag to the same image:

```bash
docker buildx build -t ghcr.io/acme/api:3f9c2ab --push .
# after approval:
docker buildx imagetools create -t ghcr.io/acme/api:1.4.0 ghcr.io/acme/api:3f9c2ab
```

Nothing is rebuilt, so production runs exactly what was tested.

### Q90. Describe a CI/CD pipeline with Docker.
Subtopic: Build Pipelines

The build part as GitHub Actions steps (login to the registry and Trivy installation omitted):

```yaml
steps:
  - uses: actions/checkout@v4
  - run: docker build -t ghcr.io/acme/api:${{ github.sha }} .
  - run: docker run --rm ghcr.io/acme/api:${{ github.sha }} npm test
  - run: trivy image --severity CRITICAL --exit-code 1 ghcr.io/acme/api:${{ github.sha }}
  - run: docker push ghcr.io/acme/api:${{ github.sha }}
```

If the test or scan fails, the job stops and the image is never pushed. A rollback means deploying the previous commit's tag. The test step assumes the image contains the test tools.

### Q91. How do you speed up image builds in CI?
Subtopic: Build Pipelines

### Q92. How do you handle Docker Hub rate limits?
Subtopic: Registry Access

A build that worked in the morning fails in the afternoon with `toomanyrequests`, because all CI runners share one public IP address. Point the daemon at a pull-through cache in `daemon.json`:

```json
{
  "registry-mirrors": ["https://hub-mirror.example.com"]
}
```

After a daemon restart, `FROM node:22-slim` goes through the mirror. This setting applies only to Docker Hub images, not to other registries.

### Q93. What is Docker-in-Docker?
Subtopic: Build Pipelines

A GitLab CI job that uses it, on a runner configured with `privileged = true` and a shared `/certs/client` volume:

```yaml
build:
  image: docker:28
  services:
    - docker:28-dind
  variables:
    DOCKER_TLS_CERTDIR: "/certs"
  script:
    - docker build -t my-api:ci .
```

The inner daemon starts empty for each job, so there is no local layer cache. That is why such jobs often need a registry cache.

### Q94. How do you limit CPU and memory?
Subtopic: Resource Limits

Try to use 300 MB in a container limited to 100 MB:

```bash
docker run --rm --memory 100m --memory-swap 100m python:3.13-slim \
  python -c "x = b'a' * (300 * 1024 * 1024)"
echo $?
```

This prints `137`: the kernel killed the process. Setting `--memory-swap` to the same value disables swap; otherwise the container may use as much swap again as its memory limit.

### Q95. How do you run Java in a container properly?
Subtopic: Resource Limits

For a container with a 2 GB limit:

```text
Default (25%):             about 512 MB heap, 1.5 GB hardly used
MaxRAMPercentage=75:       about 1.5 GB heap, 512 MB for everything else
-Xmx2g:                    heap can fill the whole limit -> OOM kill (137)
```

```dockerfile
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
```

If you later raise the limit to 4 GB, the heap grows with it and the image stays the same.

### Q96. How do you handle logs?
Subtopic: Logs and Monitoring

### Q97. How do you shut down gracefully?
Subtopic: Releases and Shutdown

A Node.js server that finishes open requests first:

```js
import http from 'node:http'

const server = http.createServer((req, res) => res.end('ok'))
server.listen(3000)

process.on('SIGTERM', () => {
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 25_000).unref()
})
```

The 25-second safety timer must be shorter than the wait, so stop it with `docker stop -t 30 api`.

### Q98. How do you deploy without downtime?
Subtopic: Releases and Shutdown

Renaming a column `name` to `full_name` while old and new versions run side by side takes several releases:

```text
1. Add full_name; the new version writes both columns, reads name
2. Copy old values into full_name
3. Release a version that reads full_name, still writes both
4. Release a version that uses only full_name
5. Drop the column name
```

Renaming it in one step would make every old container fail during the rolling update.

### Q99. How should containers be configured?
Subtopic: Container Design

The same image with different settings:

```bash
docker run -d -e LOG_LEVEL=debug -e DB_HOST=staging-db.example.com my-api:1.4
docker run -d -e LOG_LEVEL=info  -e DB_HOST=prod-db.example.com    my-api:1.4
```

If the application saves uploads to its local disk, a replaced container loses them and three copies each see different files. Store them in object storage, and any copy can be replaced at any time.

### Q100. How do you monitor containers?
Subtopic: Logs and Monitoring

With cAdvisor metrics in Prometheus, this finds a container that is close to its memory limit:

```promql
container_memory_working_set_bytes{name="api"}
  / container_spec_memory_limit_bytes{name="api"} > 0.9
```

With a 512 MiB limit, it returns a result above about 461 MiB, so you can act before the OOM kill. It needs a memory limit to be set, because without one there is nothing meaningful to compare with.

### Q101. Do containers slow applications down?
Subtopic: Resource Limits

On Windows, `npm install` in a project bind-mounted from `C:\projects\shop` can be many times slower than in `~/projects/shop` inside WSL, because each of thousands of small files crosses the VM boundary. The container is the same in both cases; only the location of the files changes. For a database, moving data from the container layer to a volume removes the copy-on-write cost.

### Q102. One process per container: is it a rule?
Subtopic: Container Design

An nginx container has one master and several worker processes, and that is fine: they do one job. If the API and PostgreSQL share a container, scaling the API to three copies also creates three separate databases with different data, and every API release restarts the database.

### Q103. Why do you need an orchestrator?
Subtopic: Orchestrator Basics

You want six copies of an API on three servers. At 3 a.m. one server dies and two copies are gone. With plain Docker, someone has to notice and start them elsewhere. An orchestrator compares "six wanted" with "four running", starts two on the remaining servers and sends traffic only to healthy copies.

### Q104. Docker vs Kubernetes?
Subtopic: Comparing Platforms

They follow each other in one workflow:

```bash
docker build -t ghcr.io/acme/web:1.0 .
docker push ghcr.io/acme/web:1.0
kubectl create deployment web --image=ghcr.io/acme/web:1.0
kubectl scale deployment web --replicas=5
```

Docker produces the image; Kubernetes pulls it and keeps five copies running across the cluster.

### Q105. Docker Compose vs Swarm vs Kubernetes?
Subtopic: Comparing Platforms

- An internal tool for 30 people on one server: Compose with `restart: unless-stopped`.
- Three servers, a small team and simple needs: Swarm can reuse much of the Compose file through `docker stack deploy`.
- Forty services, several teams and autoscaling: Kubernetes, usually a managed one such as EKS, GKE or AKS.

### Q106. Did Kubernetes drop Docker?
Subtopic: Moving to Kubernetes

Check which runtime your nodes use:

```bash
kubectl get nodes -o jsonpath='{.items[*].status.nodeInfo.containerRuntimeVersion}'
```

The output looks like `containerd://1.7.27`. On such a node, `docker ps` does not show the pods; use `crictl ps` instead. The images you build with `docker build` need no change.

### Q107. What is Docker Swarm?
Subtopic: Orchestrator Basics

### Q108. What do you change when moving from Docker to Kubernetes?
Subtopic: Moving to Kubernetes

A Compose health check and memory limit become part of the container definition in a Deployment:

```yaml
containers:
  - name: api
    image: ghcr.io/acme/api:1.4.0
    envFrom:
      - configMapRef: { name: api-config }
    readinessProbe:
      httpGet: { path: /health, port: 3000 }
    resources:
      requests: { cpu: 250m, memory: 256Mi }
      limits: { memory: 512Mi }
```

`depends_on` has no direct equivalent, so the application must retry until the database is reachable.

### Q109. A container keeps restarting. How do you investigate?
Subtopic: Crashes and Restarts

How to read the output of the `inspect` command:

```text
1 false      -> application error: read the logs
127 false    -> command not found: check CMD and PATH
137 true     -> out of memory: check the limit
```

With `1 false` and a last log line such as `Error: DB_HOST is not set`, the cause is missing configuration. Confirm it with `docker inspect -f '{{.Config.Env}}' api`, but remember that this also prints secrets.

### Q110. The container exits with code 137. What do you do?
Subtopic: Crashes and Restarts

`docker inspect -f '{{.State.OOMKilled}}' api` prints `true`, and the host's kernel log confirms it:

```bash
sudo dmesg | grep -i 'out of memory'
```

If use rises from 200 MB to the 512 MB limit over six hours under steady traffic, it is probably a leak, and a higher limit only delays the crash. If it jumps only during a nightly export, process the data in smaller parts or raise the limit.

### Q111. The API cannot reach the database in Compose. What do you check?
Subtopic: Connection and Port Problems

The Compose file has `ports: ["5433:5432"]` for the service `db`:

```text
postgres://app:pw@localhost:5433/app   wrong: localhost is the API container
postgres://app:pw@db:5433/app          wrong: 5433 exists only on the host
postgres://app:pw@db:5432/app          correct
```

Test the name from inside with `docker compose exec api getent hosts db`. If you see `password authentication failed`, the network is fine and the credentials are the problem.

### Q112. "Port is already allocated." How do you fix it?
Subtopic: Connection and Port Problems

Often it is an old container of your own:

```bash
docker ps --filter publish=8080 --format '{{.Names}}'
```

If this prints `old-api`, run `docker stop old-api`. If it prints nothing, a program outside Docker uses the port; either stop it or start yours with `-p 8081:80`. Only the left number has to change.

### Q113. The server's disk is full because of Docker. What do you do?
Subtopic: Image and Build Problems

`docker system df` shows where to start:

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          42        6         18.4GB    15.1GB (82%)
Containers      9         6         1.2GB     310MB (25%)
Local Volumes   7         4         9.8GB     2.1GB (21%)
Build Cache     210       0         11.3GB    11.3GB
```

Here, `docker image prune -a` and `docker builder prune` can free about 26 GB without touching any volume. The three inactive volumes may hold real data, so inspect them first.

### Q114. Your code change does not appear in the container. Why?
Subtopic: Image and Build Problems

Check whether the running container uses the image you just built:

```bash
docker inspect -f '{{.Image}}' api
docker image inspect -f '{{.Id}}' my-api:dev
```

If the two IDs differ, the container is from the old image; `docker restart` will not help, so recreate it. If they match, check the file itself with `docker exec api cat /app/server.js` and look for a mount that hides it.

### Q115. The build takes 15 minutes. How do you improve it?
Subtopic: Image and Build Problems

Suppose the build output shows three slow steps, one after another:

```text
Before:  npm ci 6 min + tests 5 min + compile 4 min        = 15 min
After:   npm ci cached + tests and compile in parallel     = about 5 min
```

Copying `package*.json` first saves 6 minutes on every build that changes only code. Putting tests and compile into separate stages lets BuildKit run them at the same time, so the longer one (5 minutes) sets the total.

### Q116. The image is 1.5 GB. How do you reduce it?
Subtopic: Image and Build Problems

Illustrative numbers for a Node.js API, using sizes from `docker history`:

```text
                      Before                  After
Base image            node (full)   1,100 MB  node slim   230 MB
node_modules          with dev        300 MB  prod only    80 MB
Build tools and code                  100 MB  code only    10 MB
Total                               1,500 MB              320 MB
```

The base change saves 870 MB of the 1,180 MB, which is why it comes first.

### Q117. It works locally but fails in production. What differs?
Subtopic: Debugging Environments

An image built on an Apple silicon Mac is `arm64` by default. On an `amd64` server it stops with `exec format error`. Check with `docker image inspect -f '{{.Architecture}}' my-api:1.0`.

To find other differences, start it locally under production rules:

```bash
docker run --rm --memory 512m --read-only --tmpfs /tmp \
  --user 10001 --env-file prod-like.env my-api:1.0
```

A permission or "read-only file system" error now appears on your machine.

### Q118. How do you debug a container without a shell?
Subtopic: Debugging Environments

### Q119. A secret was included in a pushed image. What now?
Subtopic: Image and Build Problems

A Dockerfile contained `ENV API_KEY=fake-key-123`. Anyone who can pull the image can read it:

```bash
docker history --no-trunc my-api:1.0 | grep API_KEY
trivy image --scanners secret my-api:1.0
```

Adding `ENV API_KEY=` in a new version does not help, because version 1.0 still contains the key. So the first step is revoking the key at the provider; cleaning up images comes second.

### Q120. "exec /entrypoint.sh: no such file or directory", but the file exists. Why?
Subtopic: Crashes and Restarts

Check the file, then fix it:

```bash
file entrypoint.sh              # "... with CRLF line terminators"
sed -i 's/\r$//' entrypoint.sh
echo '*.sh text eol=lf' >> .gitattributes
```

The kernel looks for an interpreter literally named `/bin/sh\r`, which does not exist, so the message is about the interpreter and not about your script.

### Q121. How would you containerize an existing application?
Subtopic: Migration and Testing

An older Java web shop, item by item:

```text
Found on the server                 In the container setup
Java 21, started by a shell script  eclipse-temurin:21-jre, exec-form ENTRYPOINT
DB password in config.properties    Mounted secret file
Logs in /var/log/shop.log           stdout
Uploads in /var/shop/uploads        Object storage
Nightly cron job                    Separate container run on a schedule
```

Moving uploads and the cron job out is usually the real work; the Dockerfile itself is short.

### Q122. How do you run integration tests with Docker?
Subtopic: Migration and Testing

```js
import { PostgreSqlContainer } from '@testcontainers/postgresql'
import pg from 'pg'

const container = await new PostgreSqlContainer('postgres:17').start()
const client = new pg.Client({ connectionString: container.getConnectionUri() })
await client.connect()
const { rows } = await client.query('SELECT 1 AS ok')
console.log(rows[0].ok) // 1
await client.end()
await container.stop()
```

The host port is random, so two test runs on the same CI machine do not conflict.
