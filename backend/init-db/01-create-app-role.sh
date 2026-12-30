#!/bin/sh
set -eu

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set=ON_ERROR_STOP=1 \
  --set=app_password="$SANKALP_APP_PASSWORD" <<'SQL'
CREATE ROLE sankalp_app LOGIN PASSWORD :'app_password';
GRANT CONNECT ON DATABASE sankalp TO sankalp_app;
GRANT USAGE ON SCHEMA public TO sankalp_app;
ALTER DEFAULT PRIVILEGES FOR ROLE sankalp_admin IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sankalp_app;
SQL
