#!/usr/bin/env bash
# Aplica las migraciones que falten, en orden, y anota las hechas. Nunca imprime claves.
set -euo pipefail
q() { psql -v ON_ERROR_STOP=1 -qtAX "$@"; }
for i in $(seq 1 60); do
  [ "$(q -c "select count(*) = 3 and to_regclass('auth.users') is not null from information_schema.columns where table_schema = 'storage' and table_name = 'buckets' and column_name in ('public', 'file_size_limit', 'allowed_mime_types')")" = "t" ] && break
  echo "Esperando a Supabase ($i)"; sleep 5
done
q -c "create schema if not exists domix; create table if not exists domix.migraciones (nombre text primary key, aplicada timestamptz not null default now()); revoke all on schema domix from public;"
for f in /domix/migraciones/*.sql; do
  n=$(basename "$f")
  [ "$(q -c "select count(*) from domix.migraciones where nombre = '$n'")" = "1" ] && continue
  echo "Aplicando $n"
  # Los archivos que ya traen su propio BEGIN/COMMIT se aplican tal cual.
  if grep -qiE '^\s*(BEGIN|COMMIT)\s*;' "$f"; then q -f "$f"; else q -1 -f "$f"; fi
  q -c "insert into domix.migraciones (nombre) values ('$n')"
done
# Clave con la que la base avisa a la API (la misma que tiene el Worker). No se imprime.
if [ -n "${DOMIX_WEBHOOK_SECRET:-}" ]; then
  printf '%s' "insert into public.app_config (key, value) values ('webhook_secret', :'s') on conflict (key) do update set value = excluded.value;" | q -v s="$DOMIX_WEBHOOK_SECRET"
fi
echo "BASE LISTA: $(q -c 'select count(*) from domix.migraciones') archivos"
