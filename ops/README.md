# Deploying Taraz beside patient-book (taraz.dentixo.ir)

Taraz runs as its own Docker Compose project on the same VPS: the app (NestJS
API serving the built Angular app) and its Postgres database. patient-book's
Caddy, which already owns ports 80/443 for `dentixo.ir`, also serves
`taraz.dentixo.ir` and forwards it to the Taraz container.

```
                   :443
 iPhone ──► Caddy (patient-book `web`) ──┬── dentixo.ir        ──► patient-book (unchanged)
                                         └── taraz.dentixo.ir  ──► taraz:3400 ──► taraz-db (Postgres 17)
```

What keeps patient-book safe:

- **Separate project.** `/opt/taraz` is compose project `taraz`. Its commands
  (`up`, `down`, `--remove-orphans`, image prune) never touch patient-book's
  containers, volumes or database.
- **The database stays inside.** `taraz-db` is only on Taraz's own network;
  only the app container joins patient-book's network, so Caddy can reach it.
- **No restarts.** Taraz publishes its site as a file that patient-book's Caddy
  imports, then asks Caddy to *reload*: the new config is validated first and
  swapped in without dropping connections; an invalid file is refused and the
  old config keeps running.
- **Resource caps.** The app is limited to 1 CPU, 384 MB and 200 processes,
  read-only, no capabilities; the database to 1 CPU and 512 MB.
- **Own data and backups.** Postgres in the `taraz_pg` volume; daily dumps go
  to `/var/backups/taraz`.

---

## Moving from the old app (once)

The old Python app is replaced in place: same folder, same domain, same compose
project. Its SQLite volume is left alone as a fallback. The books come from the
Postgres database on your Mac.

### 1. Last backup of the old app — before pulling

The pull replaces `ops/backup.sh`, so take the old app's backup first, with its
own script:

```bash
cd /opt/taraz && ./ops/backup.sh
```

### 2. Pull the new setup and write `.env`

```bash
git pull --ff-only
```

```bash
mv .env .env.old && cp .env.production.example .env && chmod 600 .env
```

Fill in `DB_PASSWORD` and `JWT_SECRET`, each generated on the VPS:

```bash
openssl rand -hex 24
```

```bash
openssl rand -hex 48
```

If the VPS cannot reach Docker Hub or the npm registry, set the mirror lines at
the bottom of `.env` (the old `.env.old` shows which Docker mirror worked).

### 3. Deploy the first release

```bash
./ops/ship.sh v1.0.0
```

It checks out the release, builds the image, starts the database and the app
(the app creates the empty schema), replaces the old container, re-publishes the
Caddy site (the port changed from 8000 to 3400), reloads Caddy and checks that
`https://taraz.dentixo.ir` serves `v1.0.0`. Until the books are restored (step
4) nobody can sign in: the new database has no users yet.

### 4. Bring the books over from the Mac

On the Mac — a dump of the real database, kept out of the repository folder:

```bash
pg_dump -U dental -d taraz --format=custom --file ~/taraz.dump && chmod 600 ~/taraz.dump
```

```bash
scp ~/taraz.dump <user>@<vps>:/tmp/taraz.dump
```

On the VPS:

```bash
cd /opt/taraz && ./ops/restore.sh /tmp/taraz.dump
```

```bash
rm /tmp/taraz.dump
```

Then on the Mac:

```bash
rm ~/taraz.dump
```

Sign in with the same username and password as on the Mac — the users came
over with the books.

### 5. Afterwards

The old app's data stays in the `taraz_taraz_data` volume, and its backups in
`/var/backups/taraz` (`taraz-*.db`). Once you are sure, remove the volume:

```bash
docker volume rm taraz_taraz_data
```

The daily backup timer from the old setup calls `/opt/taraz/ops/backup.sh`, so
it now runs the new script. Check it is still enabled:

```bash
systemctl list-timers taraz-backup.timer
```

---

## First install on a new server

Same as above without steps 1 and 5: point a DNS A record `taraz` at the VPS,
make sure patient-book's Caddyfile ends with
`import /etc/caddy/sites/*.caddy` and mounts `/opt/caddy/sites` read-only, then:

```bash
sudo git clone https://github.com/aliyasoubi/taraz.git /opt/taraz && cd /opt/taraz
```

```bash
cp .env.production.example .env && chmod 600 .env
```

Fill in `.env`, run `./ops/ship.sh v1.0.0` (or the newest release), then
restore the books (step 4) and schedule the backups:

```bash
sudo cp ops/taraz-backup.service ops/taraz-backup.timer /etc/systemd/system/
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now taraz-backup.timer
```

## Backups

`ops/backup.sh` writes a `pg_dump` (custom format, consistent while the app
runs) to `/var/backups/taraz`, keeping 90 days. `deploy.sh` runs it on every
deploy, after the image is built and before the new app migrates — if it fails,
nothing is deployed — and the timer daily at 03:30.

These dumps are not encrypted: they are every patient's name and balance, in a
root-only folder. Copy `/var/backups/taraz` off the server with patient-book's
backups, to somewhere just as private.

Roll back to a backup (the current state is backed up first):

```bash
./ops/restore.sh /var/backups/taraz/taraz-<date>.dump
```

## Releases

A release is a git tag, `vMAJOR.MINOR.PATCH`, on a commit of `main` that CI
passed, published on GitHub: **Releases → Draft a new release**, type the new
tag, target `main`, **Generate release notes**. The tag is the version; nothing
in the repository is bumped for it. Same rules as patient-book:

| Goes up | When the release…                                       | Rolling back past it        |
| ------- | ------------------------------------------------------- | --------------------------- |
| MAJOR   | has migrations that drop, rename or rewrite stored data | needs the backup before it  |
| MINOR   | adds something the practice can do                      | ships the older release     |
| PATCH   | only fixes                                              | ships the older release     |

Ship one on the server:

```bash
cd /opt/taraz && ./ops/ship.sh v1.1.0
```

It fetches the tags, refuses anything that is not a release on `main` or a
checkout with local edits, checks the tag out and runs `deploy.sh` as that
version. Run it bare to list the releases and what ran here when
(`ops/deploys.log`). After it the checkout is on a tag, where `git pull` cannot
run; `git checkout main` first if you ever need one.

The image is built as that version: signed-in replies name it in an
`X-App-Version` header, and the app open on a phone from before the deploy shows
«به‌روزرسانی» in its top bar. A page whose code went with the deploy loads
itself again instead of doing nothing when tapped.

### Rolling back

**Within the same major version**, ship the release before. The books stay as
they are, including what was entered since:

```bash
./ops/ship.sh v1.0.0
```

**Below a major version** `ship.sh` refuses: go back to the backup `deploy.sh`
took just before that release (the newest `taraz-*.dump` from before it in
`/var/backups/taraz`). Anything entered since leaves the books, so note it first.
Build the older release before restoring, or its start would re-run the very
migrations you are undoing:

```bash
git checkout v1.3.0 && TARAZ_VERSION=v1.3.0 docker compose build
```

```bash
./ops/restore.sh /var/backups/taraz/taraz-<date>.dump
```

## Taking Taraz offline (patient-book unaffected)

```bash
sudo rm /opt/caddy/sites/taraz.caddy
```

```bash
docker exec "$(docker compose -p patient-book ps -q web)" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

```bash
cd /opt/taraz && docker compose down
```

(`down` without `-v` keeps the database volume.)
