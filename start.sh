#!/bin/sh
# Runs nginx and the API in one container, and keeps the API running.
# - If the API exits, it is restarted with a short backoff.
# - If it crashes 5 times within a minute, or nginx stops, the container exits
#   with an error so the platform (Railway ON_FAILURE, Docker restart policy) replaces it.
# - On SIGTERM both processes are stopped cleanly.
set -e

PORT=${PORT:-80}
export PORT

echo "TerraVest starting on port $PORT"

envsubst '$PORT' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf
nginx -t

echo "Applying committed database migrations..."
(cd /app/server && npx prisma migrate deploy)

set +e

BACKEND_PID=""
NGINX_PID=""

shutdown() {
  echo "Shutting down..."
  [ -n "$BACKEND_PID" ] && kill -TERM "$BACKEND_PID" 2>/dev/null
  [ -n "$NGINX_PID" ] && kill -TERM "$NGINX_PID" 2>/dev/null
  wait
  exit 0
}
trap shutdown TERM INT

echo "Starting nginx..."
nginx -g 'daemon off;' &
NGINX_PID=$!

failures=0
window_start=$(date +%s)

while true; do
  echo "Starting backend on port 3001..."
  (cd /app/server && NODE_ENV=${NODE_ENV:-production} PORT=3001 exec node dist/server.js) &
  BACKEND_PID=$!

  while kill -0 "$BACKEND_PID" 2>/dev/null; do
    if ! kill -0 "$NGINX_PID" 2>/dev/null; then
      echo "nginx stopped unexpectedly; exiting so the container is replaced." >&2
      kill -TERM "$BACKEND_PID" 2>/dev/null
      exit 1
    fi
    sleep 2
  done
  wait "$BACKEND_PID"
  code=$?
  BACKEND_PID=""

  now=$(date +%s)
  if [ $((now - window_start)) -gt 60 ]; then
    failures=0
    window_start=$now
  fi
  failures=$((failures + 1))
  echo "Backend exited with code $code (failure $failures in the last minute)." >&2

  if [ "$failures" -ge 5 ]; then
    echo "Backend keeps crashing; exiting so the container is replaced." >&2
    kill -TERM "$NGINX_PID" 2>/dev/null
    exit 1
  fi
  sleep "$failures"
done
