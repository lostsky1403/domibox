#!/bin/sh
# DomiBox API entrypoint — runs the migration before the server starts.
# 0001_init.sql is idempotent (IF NOT EXISTS / ON CONFLICT DO NOTHING),
# so running it on every container start is safe. The SQL file is copied
# into the image by the Dockerfile (tsc does not copy .sql into dist/).
# DATABASE_URL must be set (compose provides it); the db healthcheck in
# compose gates the container start until Postgres is ready.
set -e
node dist/db/migrate.js
exec "$@"
