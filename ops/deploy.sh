#!/usr/bin/env bash
# Build, back up, roll the containers, publish the Caddy site:  ./ops/deploy.sh
#
# Deploys whatever is checked out. A release goes out through ops/ship.sh,
# which checks out its tag and runs this (ops/README.md, "Releases").
#
# Touches only the `taraz` compose project. patient-book is never restarted: its
# Caddy is asked to *reload*, which validates the new config first and keeps the
# old one if anything is wrong. Migrations run as the app starts.
set -euo pipefail
cd "$(dirname "$0")/.."

[[ -f .env ]] || { echo "✗  no .env — see .env.production.example" >&2; exit 1; }
set -a; source .env; set +a
: "${TARAZ_DOMAIN:?set TARAZ_DOMAIN in .env}"
CADDY_SITES=${CADDY_SITES:-/opt/caddy/sites}
PB_PROJECT=${PB_PROJECT:-patient-book}

# The release this is. ship.sh passes the tag it checked out; otherwise git
# says: the tag on a release commit (v1.4.0), how far past one this is
# (v1.4.0-3-g7b4b038), and -dirty when tracked files were edited here.
if [[ -z "${TARAZ_VERSION:-}" ]]; then
  TARAZ_VERSION="$(git describe --tags --match 'v[0-9]*' --always --dirty 2>/dev/null || echo dev)"
fi
if [[ ! "$TARAZ_VERSION" =~ ^[A-Za-z0-9._+-]{1,64}$ ]]; then
  echo "✗  TARAZ_VERSION must look like v1.4.0, not '$TARAZ_VERSION'" >&2
  exit 1
fi
export TARAZ_VERSION

echo "→ building $TARAZ_VERSION"
docker compose build

# After the build, so a failed build costs no dump, and right before `up`,
# whose new app runs the migrations. No backup, no deploy. The first deploy
# has no database to back up yet.
if docker compose ps --status running --services 2>/dev/null | grep -qx taraz-db; then
  ./ops/backup.sh
fi

docker compose up -d --remove-orphans
docker image prune -f >/dev/null

echo "→ waiting for taraz to become healthy"
status=starting
for _ in $(seq 1 45); do
  status=$(docker inspect --format '{{.State.Health.Status}}' "$(docker compose ps -q taraz)" 2>/dev/null || echo starting)
  [[ "$status" == healthy ]] && break
  sleep 2
done
if [[ "$status" != healthy ]]; then
  echo "✗  taraz did not become healthy; recent logs:" >&2
  docker compose logs --tail 50 taraz >&2
  exit 1
fi

echo "→ publishing the Caddy site for $TARAZ_DOMAIN"
mkdir -p "$CADDY_SITES"
rendered=$(sed "s|\${TARAZ_DOMAIN}|$TARAZ_DOMAIN|" ops/caddy/site.caddy.template)
if [[ ! -f "$CADDY_SITES/taraz.caddy" ]] || [[ "$rendered" != "$(cat "$CADDY_SITES/taraz.caddy")" ]]; then
  printf '%s\n' "$rendered" >"$CADDY_SITES/taraz.caddy"
  caddy_id=$(docker compose -p "$PB_PROJECT" ps -q web)
  [[ -n "$caddy_id" ]] || { echo "✗  patient-book's Caddy (service web) is not running" >&2; exit 1; }
  # Graceful: validates first, swaps without dropping connections, keeps the old config on error.
  docker exec "$caddy_id" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
fi

# Through Caddy itself: the API answers, and a route of the app is the app
# stamped as this release — not a cached page or the previous container.
# Captured, not piped into `grep -q`: under pipefail, grep exiting on the first
# match would SIGPIPE curl and fail a check that actually passed.
serves() {
  local body
  body="$(curl -fsS --max-time 10 --resolve "$TARAZ_DOMAIN:443:127.0.0.1" "https://$TARAZ_DOMAIN$1" 2>/dev/null)" &&
    [[ "$body" == *"$2"* ]]
}
echo "→ checking https://$TARAZ_DOMAIN"
live=false
for _ in $(seq 1 12); do
  if serves /api/health '"ok"' && serves /month "content=\"$TARAZ_VERSION\""; then
    live=true
    break
  fi
  sleep 5  # a first deploy may still be obtaining its certificate
done
if [[ "$live" != true ]]; then
  echo "✗  https://$TARAZ_DOMAIN does not serve $TARAZ_VERSION yet — check DNS and: docker compose -p $PB_PROJECT logs web" >&2
  exit 1
fi

# What ran here and when: the list ship.sh shows when choosing a release to go
# back to. Gitignored, so checking out another release leaves it in place.
printf '%s  %s\n' "$(date '+%Y-%m-%d %H:%M')" "$TARAZ_VERSION" >>ops/deploys.log
echo "✓  taraz $TARAZ_VERSION is live at https://$TARAZ_DOMAIN"
