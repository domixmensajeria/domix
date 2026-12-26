import duckdb,time,os,osmium
from osmium.osm import mutable as m
t=time.time();c=duckdb.connect();c.execute("SET memory_limit='1200MB';SET threads=4;INSTALL spatial;LOAD spatial;")
NO="'footway','path','steps','cycleway','bridleway','corridor','proposed','construction','pedestrian','platform','raceway','elevator'"
c.execute("create table n as select id,lat,lon from ST_ReadOSM('co.osm.pbf') where kind='node' and lat between 3.18 and 4.12 and lon between -77.26 and -76.2");print('nodos',c.execute('select count(*) from n').fetchone(),round(time.time()-t),flush=True)
c.execute(f"create table w0 as select id,tags,refs from ST_ReadOSM('co.osm.pbf') where kind='way' and tags['highway'] is not null and tags['highway'] not in ({NO})");print('vías país',c.execute('select count(*) from w0').fetchone(),round(time.time()-t),flush=True)
c.execute("create table w as select * from w0 where id in (select distinct u.id from (select id,unnest(refs) r from w0) u join n on n.id=u.r)")
c.execute("create table r as select id,tags,refs,ref_roles,ref_types from ST_ReadOSM('co.osm.pbf') where kind='relation' and tags['type']='restriction'")
W=c.execute('select id,tags,refs from w order by id').fetchall();ids={x[0] for x in W}
c.execute("create table u as select distinct unnest(refs) id from w");falta=c.execute("select count(*) from u where id not in (select id from n)").fetchone()[0]
N=c.execute("select n.id,lat,lon from n join u using(id) order by n.id").fetchall();hay={x[0] for x in N}
tg=c.execute("select id,tags from ST_ReadOSM('co.osm.pbf') where kind='node' and tags is not null and lat between 3.18 and 4.12 and lon between -77.26 and -76.2 and (tags['highway'] is not null or tags['barrier'] is not null)").fetchall();tg=dict(tg)
R=[x for x in c.execute('select id,tags,refs,ref_roles,ref_types from r order by id').fetchall() if x[2] and all((k!='way' or f in ids) and (k!='node' or f in hay) for f,k in zip(x[2],x[4]))]
if os.path.exists('vias.osm.pbf'):os.remove('vias.osm.pbf')
o=osmium.SimpleWriter('vias.osm.pbf')
for i,la,lo in N:o.add_node(m.Node(id=i,location=(lo,la),tags=dict(tg.get(i) or {})))
for i,g,f in W:
    f=[x for x in f if x in hay]
    if len(f)>1:o.add_way(m.Way(id=i,nodes=f,tags=dict(g)))
for i,g,f,ro,k in R:o.add_relation(m.Relation(id=i,members=[(a[0],b,x or '') for a,b,x in zip(k,f,ro)],tags=dict(g)))
o.close();print('vías',len(W),'nodos',len(N),'fuera del borde',falta,'restricciones',len(R),os.path.getsize('vias.osm.pbf')//1024,'KB',round(time.time()-t))
