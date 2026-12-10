#!/usr/bin/env bash
# Runs PostgreSQL (with PostGIS) and Redis without Docker, using the binaries in .local/env.
# Usage: infrastructure/local/db.sh setup|start|stop|status
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BIN="$ROOT/.local/env/bin"
DATA="$ROOT/.local/pgdata"
RUN="$ROOT/.local/run"
PG_PORT="${PG_PORT:-5432}"
REDIS_PORT="${REDIS_PORT:-6379}"

if [ ! -x "$BIN/pg_ctl" ]; then
  echo "PostgreSQL not found in .local/env. See docs/database.md." >&2
  exit 1
fi
mkdir -p "$RUN"

start() {
  if ! "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
    "$BIN/pg_ctl" -D "$DATA" -l "$RUN/postgres.log" \
      -o "-p $PG_PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" -w start
  fi
  if ! "$BIN/redis-cli" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
    "$BIN/redis-server" --port "$REDIS_PORT" --bind 127.0.0.1 --save '' --appendonly no \
      --daemonize yes --pidfile "$RUN/redis.pid" --logfile "$RUN/redis.log" --dir "$RUN"
  fi
}

case "${1:-}" in
  setup)
    # Local development cluster: loopback only, password from POSTGRES_PASSWORD.
    : "${POSTGRES_PASSWORD:?export POSTGRES_PASSWORD first}"
    if [ ! -f "$DATA/PG_VERSION" ]; then
      "$BIN/initdb" -D "$DATA" -U nearbynow --encoding=UTF8 --locale=C \
        --auth=scram-sha-256 --pwfile=<(printf '%s\n' "$POSTGRES_PASSWORD")
    fi
    start
    for db in nearbynow nearbynow_test; do
      if ! PGPASSWORD="$POSTGRES_PASSWORD" "$BIN/psql" -h 127.0.0.1 -p "$PG_PORT" -U nearbynow \
        -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$db'" | grep -q 1; then
        PGPASSWORD="$POSTGRES_PASSWORD" "$BIN/createdb" -h 127.0.0.1 -p "$PG_PORT" -U nearbynow "$db"
      fi
    done
    echo "Databases ready."
    ;;
  start)
    start
    echo "PostgreSQL on $PG_PORT and Redis on $REDIS_PORT are running."
    ;;
  stop)
    "$BIN/pg_ctl" -D "$DATA" -w stop || true
    "$BIN/redis-cli" -p "$REDIS_PORT" shutdown nosave || true
    ;;
  status)
    "$BIN/pg_ctl" -D "$DATA" status || true
    "$BIN/redis-cli" -p "$REDIS_PORT" ping || true
    ;;
  *)
    echo "Usage: $0 setup|start|stop|status" >&2
    exit 1
    ;;
esac
