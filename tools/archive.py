"""Create the historical receiver layer from the pinned EuRepoC release."""
import csv
import datetime as dt
import hashlib
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache'
CACHE.mkdir(exist_ok=True)
DATA = ROOT / 'web/data'
RECORD = 'https://zenodo.org/records/11108195'
DOI = '10.5281/zenodo.11108195'
FILES = {
    'Global_Database': '9956c2519605ed0d0de673c99cc53b23',
    'Receiver_Dataset': '7abfea8bbf3e953a403d937ae61828ce',
    'Attribution_Dataset': 'dc8a1ef57c002e8cbd02c23881ad523c',
}
# Exact labels only. No country assignment for regions, organizations or blanks.
ALIASES = {
    'Bahamas':'BS','China':'CN','Congo, the Democratic Republic of the':'CD',
    'Holy See (Vatican City State)':'VA','Iran, Islamic Republic of':'IR',
    "Korea, Democratic People's Republic of":'KP','Korea, Republic of':'KR',
    'Macao':'MO','Moldova, Republic of':'MD','United States':'US',
    'St. Vincent and the Grenadines':'VC','Swaziland':'SZ'
}
csv.field_size_limit(10_000_000)

def load(name, url):
    path = CACHE/name
    if not path.is_file():
        raise FileNotFoundError(f"Offline rebuild requires {path} from {url}")
    return path

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

record=load('record.json','https://zenodo.org/api/records/11108195')
meta=json.loads(record.read_bytes())
m=meta['metadata']
assert (str(meta['id']),m['doi'],m['version'],m['publication_date'],m['license']['id']) == (
    '11108195',DOI,'1.2.0','2024-05-03','cc-by-4.0')
sources=[]
def table(stem):
    name='EuRepoC_'+stem+'_1.2.csv'
    url=RECORD+'/files/'+name+'?download=1'
    f=load(name,url)
    entry=next(i for i in meta['files'] if i['key']==name)
    # Compare the publisher's file integrity values and retain an additional SHA-256.
    assert entry['checksum']=='md5:'+FILES[stem] and f.stat().st_size==entry['size']
    assert hashlib.md5(f.read_bytes(),usedforsecurity=False).hexdigest()==FILES[stem]
    stamp=dt.datetime.fromtimestamp(f.stat().st_mtime,dt.timezone.utc).isoformat(timespec='seconds')
    sources.append(dict(file=name,url=url,retrievedAt=stamp,md5=FILES[stem],sha256=sha(f)))
    with f.open(encoding='utf-8-sig',newline='') as stream:
        reader=csv.DictReader(stream,strict=True)
        rows=list(reader)
        assert all(None not in row and None not in row.values() for row in rows), name
        return rows
g,r,a=map(table,FILES)
assert [len(g),len(r),len(a)]==[2889,11183,3698]
assert all(row['ID'].isascii() and row['ID'].isdigit() for row in g)
ids={int(row['ID']) for row in g}
assert len(ids)==len(g)
assert all({int(row['incident_id']) for row in t}==ids for t in (r,a))

geosource=json.loads((DATA/'basemap.json').read_bytes())['countries.geojson']
geo=load('countries.geojson',geosource['url'])
assert sha(geo)==geosource['sha256']
anchors={}
codes={}
shapes={}
for f in json.loads(geo.read_bytes())['features']:
    p=f['properties']
    code=p['ISO_A2_EH']
    if len(code)!=2: continue
    shapes[code]=f['geometry']
    codes[p['NAME_EN']]=code
    anchors[code]=[p['CONTINENT'],p['LABEL_Y'],p['LABEL_X']]
codes.update(ALIASES)
# These two French territories are separate receiver labels in the input.
codes.update({'French Guiana':'GF','Martinique':'MQ'})
anchors.update({'GF':['South America',4.0,-53.0],'MQ':['North America',14.65,-61.0]})
anchors['MV'][0]='Asia'
anchors['SC'][0]='Africa'
# Some source label positions fall offshore or outside generalized boundaries.
for code in ['MO','NZ','TT','VA','VC']:
    geom=shapes[code]
    polygons=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
    xy=max(polygons,key=lambda p:len(p[0]))[0]
    lon,lat=[round(sum(axis)/len(axis),5) for axis in zip(*xy)]
    anchors[code][1:]=[lat,lon]

def inside(geom,x,y):
    def contains(ring):
        crossings=0
        for (a,b),(c,d) in zip(ring,ring[1:]):
            if (b>y)!=(d>y) and x<a+(y-b)*(c-a)/(d-b):
                crossings+=1
        return crossings%2
    paths=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
    return any(contains(p[0]) and not any(map(contains,p[1:])) for p in paths)
receivers=defaultdict(set)
receiver_pairs=defaultdict(lambda:defaultdict(list))
unplaced=defaultdict(set)
labels={}
assert len({row['id'] for row in r if row['id']})==len(r)
for row in r:
    key=int(row['incident_id'])
    name=row['country'].strip()
    receiver_pairs[key][(name,row['category'].strip())].append(row['id'])
    if name in codes:
        code=codes[name]
        assert labels.setdefault(code,name)==name
        receivers[key].add(code)
    else:
        unplaced[key].add(name or 'Blank country field')

def unique(values):
    return list(dict.fromkeys(v.strip() for v in values if v.strip()))
# Attribution countries refer to those making claims. They never enter receivers.
groups=defaultdict(lambda:defaultdict(list))
for row in a:
    groups[int(row['incident_id'])][row['attribution_id']].append(row)
def claims(key):
    result=[]
    for ident,rows in groups[key].items():
        item={'id':ident}
        for suffix in ['date','basis','type','actor','company','country']:
            values=unique(row['attribution_'+suffix] for row in rows)
            if values and values!=['Not available']:
                item[suffix]=values
        result.append(item)
    return result

incidents=[]
for row in g:
    key=int(row['ID'])
    assert int(row['number_of_attributions'])==len(groups[key])
    global_ids=set(unique(row['attribution_ID'].split(';')))
    assert global_ids.issubset(groups[key])
    incidents.append(dict(id=key,title=row['name'],type=row['incident_type'],
        start=row['start_date'] or None,end=row['end_date'] if row['end_date'] not in ('','Not available') else None,
        countries=sorted(receivers[key]),other=sorted(unplaced[key]),claims=claims(key),
        receivers=[dict(code=codes.get(label),label=label,category=category or None,sourceIds=source_ids)
                   for (label,category),source_ids in sorted(receiver_pairs[key].items())],
        idMismatch=global_ids!=set(groups[key]),
        named=unique(row['attributed_initiator'].split('; ')),
        references={field:unique(v for v in row[field].split('; ') if v.strip()!='Not available')
                    for field in ('sources_url','sources_attribution')},
        associated=unique(row['attributed_initiator_country'].split('; '))))
    # Comparison only. The V1.2 JSON is not a data input to this extract.
    if key==3431:
        assert len(incidents[-1]['references']['sources_url'])==2
        incidents[-1]['referenceNote']=(
            'EuRepoC V1.2 JSON lists three incident references for #3431. '
            'This extract uses the two in the global CSV. The reason for the difference is unknown.')
places=[]
for code,name in sorted(labels.items()):
    region,lat,lon=anchors[code]
    assert region in ['Europe','Asia','Africa','Oceania','North America','South America']
    assert -90<=lat<=90 and -180<=lon<=180
    assert inside(shapes['FR' if code in ('GF','MQ') else code],lon,lat),code
    places.append(dict(code=code,name=name,region=region,lat=lat,lon=lon))
total=sum(len(i['countries']) for i in incidents)
mapped=sum(bool(i['countries']) for i in incidents)
print('places, mapped IDs, pairs, attribution IDs',len(places),mapped,total,sum(len(i['claims']) for i in incidents))
print('excluded geographic values',sorted(set().union(*unplaced.values())))
assert receivers[2]=={'AM'} and sum(i['start'] is None for i in incidents)==81
assert sum(row['country']=='Armenia' and row['incident_id']=='2' for row in r)==3
assert sum(len(i['claims']) for i in incidents)==3327
assert sum(i['idMismatch'] for i in incidents)==10
assert (len(places),mapped,total)==(163,2670,3986)
assert receivers[11]=={'GB','US'}
for code,expected in [('US',734),('GB',143),('AM',16)]:
    assert sum(code in values for values in receivers.values())==expected
out=dict(creator=m['creators'][0]['name'],title=m['title'],published=m['publication_date'],version=m['version'],
    doi=DOI,record=RECORD,license='https://creativecommons.org/licenses/by/4.0/',
    changes='Selected fields, preserved receiver country and category pairs with their original row IDs, regrouped attribution codes, joined geographic labels to map points and counted distinct incident IDs. Split references on semicolon-space and removed duplicate and unavailable entries within each source field.',
    codebook='https://eurepoc.eu/wp-content/uploads/2023/07/EuRepoC_Codebook_1_2.pdf',
    sources=sources,places=places,incidents=incidents)
(DATA/'archive.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
