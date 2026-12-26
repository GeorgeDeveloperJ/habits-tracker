# Move the production API and PostgreSQL database to the home server

Run these commands from the Kraken Habits checkout on the home server. The stack (`compose.home-server.yml`) runs both the production PostgreSQL database (`db`) and the backend API (`api`) locally on the home server, eliminating database round-trip latency while the hosted web, Android, and Linux clients talk to the API over Cloudflare Tunnel.

## 1. Prepare environment files and inspect the source database

1. In Render, record the live API deploy's commit and confirm it matches the live production configuration. Check out that commit (or the release commit being deployed) on the home server and confirm `compose.home-server.yml` is present at the root.
2. Inspect the live Neon/Render database for its PostgreSQL major version and default data directory layout:
   - Run `SHOW server_version_num;` on the live database to get the major version (for example `17`) and set `HABITS_PG_MAJOR` accordingly.
   - Confirm the target container data path (`/var/lib/postgresql/data` for PostgreSQL 17 and earlier, `/var/lib/postgresql` for 18+) and set `HABITS_PG_VOLUME_PATH`.
3. Create `.env.home-postgres` with mode `0600` using a strong newly generated password:
   ```env
   POSTGRES_PASSWORD=<generated-strong-password>
   ```
4. Create `.env.home-api` with mode `0600` using literal `KEY=value` lines without surrounding quotes. Copy `JWT_SECRET` (and `SMTP_URL`, `PASSWORD_RESET_FROM`, `PUBLIC_APP_URL` if password recovery is enabled) from the production secret store so existing user sessions remain valid. Point `DATABASE_URL` at the local `db` service and omit `DB_ADAPTER`:
   ```env
   DATABASE_URL=postgresql://habits_admin:<url-encoded-password>@db:5432/postgres?schema=public
   JWT_SECRET=<existing-production-jwt-secret>
   CORS_ORIGINS=https://habits.krakenserv.dev,tauri://localhost,https://tauri.localhost
   ```

## 2. Start PostgreSQL and migrate existing production data

1. Export the runtime compose variables and start the `db` container first:
   ```sh
   export HABITS_RELEASE="$(git rev-parse HEAD)"
   export HABITS_PG_MAJOR=18
   export HABITS_PG_VOLUME_PATH=/var/lib/postgresql
   export HABITS_API_HOST_PORT=13000

   docker compose -f compose.home-server.yml config --quiet
   docker compose -f compose.home-server.yml up -d db --wait --wait-timeout 60
   ```
2. Dump the live cloud database and restore it into the local `db` container (place the cloud connection string in a `0600` file or pass via environment variable without echoing it to terminal logs):
   ```sh
   docker compose -f compose.home-server.yml exec -T db sh -c \
     'pg_dump --no-owner --no-acl --clean --if-exists "$SOURCE_DATABASE_URL" | psql -v ON_ERROR_STOP=1 -U habits_admin -d postgres'
   ```
   *(If initializing a fresh database instead of migrating from a dump, build and run the `release-tools` target from `backend/Dockerfile` against `db` to run `prisma migrate deploy` and `prisma db seed`.)*
3. Verify the restored row counts match the source database across `"User"`, `"HabitCategory"`, `"Cycle"`, `"DailyLog"`, and `"PlannedAction"`.

## 3. Build and start the API behind Caddy

1. Build and start the production `api` container on the loopback port (`13000` by default):
   ```sh
   docker compose -f compose.home-server.yml build api
   docker compose -f compose.home-server.yml up -d --no-build --wait --wait-timeout 90
   curl --fail --silent --show-error "http://127.0.0.1:${HABITS_API_HOST_PORT}/api/ready"
   ```
2. Configure `/etc/caddy/Caddyfile` to trust the local `cloudflared` proxy and route `http://habits-api.krakenserv.dev` (`/api` and `/api/*`) to `127.0.0.1:13000`:
   ```caddyfile
   {
   	servers {
   		trusted_proxies static 127.0.0.1/8 ::1
   	}
   }

   http://habits-api.krakenserv.dev {
   	@api path /api /api/*
   	handle @api {
   		reverse_proxy 127.0.0.1:13000 {
   			header_up X-Forwarded-Proto https
   			header_up Host {host}
   		}
   	}

   	handle {
   		header Content-Type application/json
   		respond `{"error":"Not found"}` 404
   	}
   }
   ```
   Reload Caddy (`sudo systemctl reload caddy`) and point `habits-api.krakenserv.dev` in the Cloudflare Tunnel configuration to `http://127.0.0.1:80`. Verify `https://habits-api.krakenserv.dev/api/ready` returns HTTP 200.
3. Configure `TRUSTED_PROXY_CIDRS` in `.env.home-api` with the immediate Docker bridge gateway address (or `127.0.0.1,172.16.0.0/12,192.168.0.0/16` for local bridge hops), then recreate the `api` container (`docker compose -f compose.home-server.yml up -d api`). Confirm that two client addresses produce distinct IP rate-limit buckets and that a client-supplied forwarding header cannot spoof the client IP.

## 4. Cut over and verify

- Build a frontend preview with `VITE_API_URL=https://habits-api.krakenserv.dev/api`. Verify browser CORS, sign-in, an existing session on the home-server API, and a test-account check-in that persists after refresh.
- Point the production frontend (`VITE_API_URL`) and native builds ([app release guide](app-releases.md)) at `https://habits-api.krakenserv.dev/api` and redeploy.
- Verify `docker compose -f compose.home-server.yml ps` shows both `db` and `api` healthy and that `/api/ready` responds in single-digit milliseconds locally.
- Schedule regular `pg_dump` backups of the `kraken-habits-home` database volume (`postgres_data`).
