# Move Kraken Habits to your home server

Start with **Part 1**. It is a rehearsal. Your website and Render API can stay online while you do it.

After the switch, people still open `https://habits.krakenserv.dev`. Vercel serves the website. Cloudflare Tunnel sends API requests to Docker on your home server. PostgreSQL runs in the same Docker project and is reachable privately by the API.

## Part 1. Rehearse while the app is online

### 1. Collect four things

- In **Render**, open the Kraken Habits API service. In its deploy history, record the full commit SHA of the live backend. In **Environment**, locate `JWT_SECRET` and any password-email settings. Keep the same JWT secret so existing sessions can survive the move.
- In **your database dashboard**, locate the database that Render uses. Get its **direct, unpooled PostgreSQL connection URL** and run `SHOW server_version;` in its SQL editor. The connection URL for `pg_dump` should come from the database provider, since Prisma-specific parameters such as `schema=public` are not valid libpq options. Keep the URL private. If the database is on Neon, switch off connection pooling in the connection dialog. If it is Render Postgres, copy the **External Database URL**. [Neon connection options](https://neon.com/blog/pgbouncer-the-one-with-the-prepared-statements) · [Render Postgres connections](https://render.com/docs/postgresql-creating-connecting)
- In **Vercel**, record the current production deployment and the Production value of `VITE_API_URL`. This is what you restore if you need to go back before the home app accepts new check-ins.
- Over **Tailscale**, open a terminal on your home server. Run `docker version --format '{{.Server.Version}}'` and `docker compose version`. Use Docker Engine 28 or later for the loopback port binding and Compose 2.30 or later for the environment-file format. [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/) · [Compose environment files](https://docs.docker.com/reference/compose-file/services/#env_file)

### 2. Start PostgreSQL at home

On the home server, use a dedicated checkout of the exact live Render commit. Start in a clone of `GeorgeDeveloperJ/habits-tracker`. Replace `LIVE_RENDER_SHA` below, then run the commands.

```bash
git fetch origin
git worktree add --detach "$HOME/kraken-habits-home" LIVE_RENDER_SHA
cd "$HOME/kraken-habits-home"
```

Copy the companion [compose.home-server.yml](../compose.home-server.yml) into that folder. From the machine where you have this guide, use your normal Tailscale SSH address in this command.

```bash
scp compose.home-server.yml YOUR_TAILSCALE_SSH_ADDRESS:~/kraken-habits-home/
```

On the home server, start a Bash shell and run the rest of the terminal commands from `~/kraken-habits-home`. Enter a major number such as `17`. Choose PostgreSQL 17 if the source is 17 or older. If your source is newer, use the source major version. The data directory changes in PostgreSQL 18. [PostgreSQL Docker image](https://hub.docker.com/_/postgres#pgdata)

```bash
bash
cd "$HOME/kraken-habits-home"
umask 077
read -rp 'PostgreSQL major version for the home server: ' HABITS_PG_MAJOR
HABITS_PG_VOLUME_PATH=/var/lib/postgresql/data
if (( HABITS_PG_MAJOR >= 18 )); then
  HABITS_PG_VOLUME_PATH=/var/lib/postgresql
fi
printf 'HABITS_RELEASE=%s\nHABITS_PG_MAJOR=%s\nHABITS_PG_VOLUME_PATH=%s\nHABITS_API_HOST_PORT=13000\n' \
  "$(git rev-parse HEAD)" "$HABITS_PG_MAJOR" "$HABITS_PG_VOLUME_PATH" > .env.home-settings

if [ ! -e .env.home-postgres ]; then
  printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" > .env.home-postgres
fi
touch .env.home-api
chmod 600 .env.home-postgres .env.home-api
compose() { docker compose --env-file .env.home-settings -f compose.home-server.yml "$@"; }
compose config --quiet
compose up -d --wait --wait-timeout 90 db
```

Create the account the API will use. Run this once. At the password prompts, use a new password from your password manager. Use a randomly generated 32-character or longer password made up of hex digits so it can go directly into the database URL.

```bash
compose exec db psql -U habits_admin -d postgres -v ON_ERROR_STOP=1 \
  -c 'CREATE ROLE habits_app LOGIN;'
compose exec db psql -U habits_admin -d postgres -c '\password habits_app'
```

### 3. Copy the cloud database into a rehearsal database

Still in Bash on the home server, set up this backup command. It asks you to paste the direct connection URL without displaying it or putting it in your shell history. The archive contains private app data and password hashes, so keep the backup folder private.

```bash
backup_dir="$HOME/.local/share/kraken-habits/backups"
mkdir -p "$backup_dir"
chmod 700 "$backup_dir"

dump_cloud() (
  set -e -o pipefail
  read -rsp 'Paste the direct cloud PostgreSQL URL: ' source_url
  printf '\n' >&2
  printf '%s\n' "$source_url" |
    docker run --rm -i "postgres:${HABITS_PG_MAJOR}-alpine" sh -ec '
      IFS= read -r url
      exec pg_dump --dbname="$url" --format=custom --schema=public --strict-names
    ' > "$1.partial"
  compose exec -T db pg_restore --list < "$1.partial" > /dev/null
  mv -- "$1.partial" "$1"
)

rehearsal_dump="$backup_dir/cloud-rehearsal-$(date -u +%Y%m%dT%H%M%SZ).dump"
dump_cloud "$rehearsal_dump"
```

If the dump command fails, stop here and fix the connection or version before restoring. A successful dump gives you an archive of the app schema and its data, including Prisma's migration history. [PostgreSQL dump and restore](https://www.postgresql.org/docs/current/backup-dump.html)

Restore the archive into a fresh database, then inspect the table counts. Keep the `&&` in the command. It allows the restore to replace the empty `public` schema only if the new database was just created. If you repeat the rehearsal, use a new database name.

```bash
compose exec db createdb -U habits_admin -O habits_app habits_rehearsal &&
compose exec -T db pg_restore -U habits_app -d habits_rehearsal \
  --clean --if-exists --single-transaction --exit-on-error --no-owner --no-privileges < "$rehearsal_dump"

counts_sql='SELECT (SELECT count(*) FROM "User") AS users,
                   (SELECT count(*) FROM "Cycle") AS cycles,
                   (SELECT count(*) FROM "DailyLog") AS days,
                   (SELECT count(*) FROM "PlannedAction") AS actions;'
compose exec db psql -U habits_app -d habits_rehearsal -v ON_ERROR_STOP=1 -c "$counts_sql"
```

Edit `.env.home-api` on the home server. Replace `YOUR_APP_DATABASE_PASSWORD` and `YOUR_CURRENT_RENDER_JWT_SECRET` with the real values in the file. Keep the literal `KEY=value` format without quotes. Copy any existing web origins from Render into the comma-separated list. If Render has password recovery set up, also copy `SMTP_URL` and `PASSWORD_RESET_FROM` and set `PUBLIC_APP_URL=https://habits.krakenserv.dev`.

```dotenv
DATABASE_URL=postgresql://habits_app:YOUR_APP_DATABASE_PASSWORD@db:5432/habits_rehearsal?schema=public
JWT_SECRET=YOUR_CURRENT_RENDER_JWT_SECRET
CORS_ORIGINS=https://habits.krakenserv.dev,tauri://localhost,https://tauri.localhost
```

Omit `DB_ADAPTER` so the app uses standard PostgreSQL for the new local database. Build and test the home API.

```bash
compose config --quiet
compose build api
compose up -d --no-build --wait --wait-timeout 90 api
curl --fail --silent --show-error http://127.0.0.1:13000/api/ready
```

Expect `{"status":"ready"}`. Then run `compose stop api` so the rehearsal copy stays private. Before scheduling the switch, copy the rehearsal archive to an encrypted location off the home server. The successful restore above checks that the archive is usable.

## Part 2. Switch during a short maintenance window

Do this after the rehearsal passes. Keep the cloud database and Render service available for recovery.

1. **Pause saves.** Tell everyone when the brief outage starts. Suspend the **API web service** in Render and confirm that the old endpoint no longer responds to app requests. Pause any other writer you know about. Leave the cloud PostgreSQL database running for the export. [Render service suspension](https://api-docs.render.com/reference/suspend-service-1)
2. **Take the final copy.** In the same Bash session, run the block below. If you opened a new session, re-enter the checkout, restore the `compose` and `dump_cloud` functions and set `backup_dir` and `counts_sql` from Part 1, and load the settings with `. ./.env.home-settings`. Use a fresh destination database name if `habits` already exists. Stop on any failure. After the restore, compare the four row counts with the same query in the cloud database SQL editor before proceeding.

   ```bash
   final_dump="$backup_dir/cloud-final-$(date -u +%Y%m%dT%H%M%SZ).dump"
   dump_cloud "$final_dump"
   compose exec db createdb -U habits_admin -O habits_app habits &&
   compose exec -T db pg_restore -U habits_app -d habits \
     --clean --if-exists --single-transaction --exit-on-error --no-owner --no-privileges < "$final_dump"
   compose exec db psql -U habits_app -d habits -v ON_ERROR_STOP=1 -c "$counts_sql"
   ```

3. **Start the home API on the final copy.** In `.env.home-api`, change the database name in `DATABASE_URL` from `habits_rehearsal` to `habits`. If you used a different fresh name above, use that name. Restart the API with the command below and check that it says ready. Save an encrypted off-server copy of the final archive.

   ```bash
   compose up -d --no-deps --no-build --force-recreate --wait --wait-timeout 90 api
   curl --fail --silent --show-error http://127.0.0.1:13000/api/ready
   ```

4. **Give the API a public address.** In Cloudflare, open **Networking → Tunnels**, select the tunnel on your home server and add a published application route. Use hostname `habits-api.krakenserv.dev` and service URL `http://127.0.0.1:13000`. The tunnel publishes the API's HTTPS address. The app's own sign-in is the authentication layer on this hostname. Check `https://habits-api.krakenserv.dev/api/ready` from a device using mobile data and expect the same ready response. [Cloudflare Tunnel setup](https://developers.cloudflare.com/tunnel/get-started/)
5. **Point the website at the home API.** In your Vercel frontend project, set the **Production** value of `VITE_API_URL` to `https://habits-api.krakenserv.dev/api`. Redeploy the previous production frontend build from the same source revision so the new URL is included. Once it is live, open the website using mobile data. Check that old habits are visible, then use a test account to save a check-in and reload to confirm it stuck. Verify password email if enabled. Tell your users the app is back once these checks pass. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)

## If anything goes wrong

| What you see | What to do |
|---|---|
| Local `/api/ready` returns 503 | Check that `.env.home-api` points to `db:5432`, that its database name matches the restored database, and that restore completed. Use `compose ps` and `compose logs --tail=50 api db` on the server. Keep any sensitive log content private. |
| Local readiness works, public URL returns 502 | Check that the active tunnel runs on this host and that the route says `http://127.0.0.1:13000`. [Cloudflare troubleshooting](https://developers.cloudflare.com/tunnel/troubleshooting/) |
| Readiness works, browser can't sign in | Confirm that the newly deployed frontend calls the home API and that `CORS_ORIGINS` contains the exact website origin. Recreate the API after editing the environment file. |
| The switch fails before people save to the home database | Resume the Render API, restore the old Vercel production deployment, and reset the Production `VITE_API_URL` to its old value for future builds. [Vercel rollback](https://vercel.com/docs/instant-rollback) |
| A failure happens after people save to the home database | Keep the home database as the source of truth and restore the API against it. Before moving back to the cloud, pause writes and back up the latest home database so those check-ins can be carried back. |

The API applies login rate limits using the client address. Through the tunnel, the default can group requests under one address. If you configure `TRUSTED_PROXY_CIDRS`, use only the immediate proxy address actually seen by the API container and verify attribution from two networks. Keep this setting unset until you can confirm the proxy path. [Express behind proxies](https://expressjs.com/en/guide/behind-proxies/)

## After the switch

Keep a recurring off-server backup and periodically rehearse restoring it into a fresh database. This command produces a PostgreSQL archive of the live home database. Run it in the server checkout using the same Bash setup. Use the database name you actually deployed if it differs from `habits`.

```bash
umask 077
home_dump="$backup_dir/home-$(date -u +%Y%m%dT%H%M%SZ).dump"
if compose exec -T db pg_dump -U habits_app -d habits --format=custom > "$home_dump.partial" &&
   compose exec -T db pg_restore --list < "$home_dump.partial" > /dev/null; then
  mv -- "$home_dump.partial" "$home_dump"
fi
```

Rebuild the Android and Flatpak packages with `VITE_API_URL=https://habits-api.krakenserv.dev/api` before distributing them. Previously installed packages keep the address they were built with until updated. See the [app release guide](app-releases.md).
