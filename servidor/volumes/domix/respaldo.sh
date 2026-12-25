#!/usr/bin/env bash
# Copia diaria. Vive en el mismo servidor: protege de un borrado, no de perder el servidor.
while true; do
  d=$(date +%Y%m%d-%H%M)
  if pg_dump -Fc -f "/respaldos/base-$d.dump.tmp"; then
    mv "/respaldos/base-$d.dump.tmp" "/respaldos/base-$d.dump"
    tar -czf "/respaldos/archivos-$d.tar.gz" -C /archivos . 2>/dev/null
    echo "COPIA LISTA $d"
    find /respaldos -type f -mtime +14 -delete
  else
    rm -f "/respaldos/base-$d.dump.tmp"; echo "COPIA FALLIDA $d"
  fi
  sleep 86400
done
