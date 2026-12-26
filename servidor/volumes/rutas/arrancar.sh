#!/bin/sh
# Prepara las vías (unos segundos) y atiende. © colaboradores de OpenStreetMap, licencia ODbL.
set -e
mkdir -p /tmp/r && cp /mapa/vias.osm.pbf /tmp/r/ && cd /tmp/r
osrm-extract -t 2 -p /opt/car.lua vias.osm.pbf
osrm-partition -t 2 vias.osrm
osrm-customize -t 2 vias.osrm
rm -f vias.osm.pbf
exec osrm-routed --algorithm mld -t 2 --max-table-size 60 vias.osrm
