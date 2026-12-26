"""Pasa el mapa generado (mbtiles) a archivos sueltos para Cloudflare.

1. Bajar colombia-latest.osm.pbf de Geofabrik y planetiler.jar (Java 25).
2. java -Xmx1000m -jar planetiler.jar --osm-path=colombia.osm.pbf --bounds=-77.26,3.18,-76.2,4.12
   --minzoom=8 --maxzoom=14 --languages=es --download --output=dom.mbtiles --nodemap-storage=mmap
   --only-layers=water,waterway,landcover,park,transportation,transportation_name,place,water_name,building,poi
3. python tools/mapa.py dom.mbtiles 2027-06   (la versión también se cambia en packages/ui/src/mapaFuente.ts)
"""
import gzip, os, shutil, sqlite3, sys
from collections import defaultdict

origen, version = sys.argv[1:3]
raiz = os.path.join(os.path.dirname(__file__), '..', 'workers', 'mapa', 'dist')
destino = os.path.join(raiz, 'mapa', version)
if os.path.isdir(destino):
    shutil.rmtree(destino)
peso = defaultdict(list)
for z, x, y, d in sqlite3.connect(origen).execute('select zoom_level,tile_column,tile_row,tile_data from tiles'):
    y = 2**z - 1 - y
    crudo = gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d
    peso[z].append(len(gzip.compress(crudo)))
    os.makedirs(f'{destino}/{z}/{x}', exist_ok=True)
    with open(f'{destino}/{z}/{x}/{y}.pbf', 'wb') as f:
        f.write(crudo)
with open(os.path.join(raiz, '_headers'), 'w', encoding='utf8', newline='\n') as f:
    f.write('/mapa/*\n  Cache-Control: public, max-age=31536000, immutable\n  Access-Control-Allow-Origin: *\n'
            '  X-Content-Type-Options: nosniff\n/mapa/*.pbf\n  Content-Type: application/x-protobuf\n')
for z, p in sorted(peso.items()):
    print(f'z{z}: {len(p)} cuadros, medio {sum(p) / len(p) / 1024:.1f} KB, mayor {max(p) / 1024:.0f} KB')
print('total', sum(map(len, peso.values())), 'archivos')
