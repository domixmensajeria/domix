#!/usr/bin/env bash
# Aplica una migración SQL contra cualquier instancia Supabase / PostgreSQL
# (Cloud o self-hosted en Easypanel).
# Uso:
#   DATABASE_URL="postgres://postgres:...@host:5432/postgres" ./supabase/aplicar_selfhosted.sh supabase/migrations/0054_mandado_espera_y_google_auth.sql
set -euo pipefail

SQL_FILE="${1:?Uso: aplicar_selfhosted.sh <archivo.sql>}"
[ -f "$SQL_FILE" ] || { echo "No existe $SQL_FILE"; exit 1; }

if [ -n "${DATABASE_URL:-}" ]; then
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$SQL_FILE"
elif [ -n "${SUPABASE_ACCESS_TOKEN:-}" ] && [ -n "${SUPABASE_PROJECT_REF:-}" ]; then
  BODY="$(node -e "const fs=require('fs');console.log(JSON.stringify({query:fs.readFileSync(process.argv[1],'utf8')}))" "$SQL_FILE")"
  curl -fsSL -X POST "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/database/query" \
    -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$BODY"
else
  echo "Define DATABASE_URL (self-hosted Easypanel) o SUPABASE_ACCESS_TOKEN + SUPABASE_PROJECT_REF"
  exit 1
fi
