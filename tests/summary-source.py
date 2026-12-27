"""Compare JS summary buckets to a separate count of distinct IDs from cached V1.2 CSVs."""
from pathlib import Path
import csv, json, subprocess, hashlib
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
data=json.loads((root/'web/data/archive.json').read_bytes())
csv.field_size_limit(10_000_000)
def read(i):
    src=data['sources'][i]
    file=root/'.cache'/src['file']
    assert hashlib.sha256(file.read_bytes()).hexdigest()==src['sha256']
    with file.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
global_rows={int(r['ID']):r for r in read(0)}
receivers=read(1)
assert len(global_rows)==2889 and len(receivers)==11183
for incident in data['incidents']:
    row=global_rows[incident['id']]
    for key in ('sources_url','sources_attribution'):
        refs=list(dict.fromkeys(v.strip() for v in row[key].split('; ') if v.strip() not in ('','Not available')))
        assert refs==incident['references'][key]
cases=[{},dict(year='blank'),dict(country='AM'),dict(term='#2'),dict(term='#11'),
       dict(term='3158'),dict(term='3158',country='US',category='Critical infrastructure'),
       dict(term='3158',country='CA',category='Critical infrastructure'),
       dict(country='US',category='State institutions / political system'),
       dict(country='CA',category='Critical infrastructure',year='blank'),
       dict(country='US',category='Media',**{'from':'2021-07-19','to':'2023-03-01','includeUnknown':True}),
       dict(category='unavailable'),dict(category='Unknown'),dict(year='2024')]
js="""import {buildIndex,emptyQuery} from './web/query.js';
import {summarize,narrow} from './web/analysis.js';
import fs from 'node:fs';
const {search}=buildIndex(JSON.parse(fs.readFileSync('web/data/archive.json')));
const ids=r=>r.matches.map(i=>i.id).sort((a,b)=>a-b);
const cases=JSON.parse(fs.readFileSync(0,'utf8'));
console.log(JSON.stringify(cases.map(fields=>{
  const q={...emptyQuery(),...fields},result=search(q),summary=summarize(result);
  const drill=(buckets,key)=>Object.fromEntries(buckets.map(b=>[b.value,ids(search(narrow(q,key,b.value)))]));
  return {summary,years:drill(summary.years,'year'),categories:drill(summary.categories,'category')};
})));"""
results=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],input=json.dumps(cases).encode(),cwd=root))
for q,actual in zip(cases,results,strict=True):
    years=defaultdict(set,blank=set())
    cats=defaultdict(set)
    unique=set()
    for row in receivers:
        i=int(row['incident_id'])
        date=global_rows[i]['start_date']
        year=date[:4] or 'blank'
        cat=row['category'] if row['category'] not in ('','Not available') else 'unavailable'
        if q.get('country') and row['country']!={'US':'United States','CA':'Canada','AM':'Armenia'}[q['country']]:continue
        if q.get('term') and int(q['term'].lstrip('#'))!=i:continue
        if q.get('year') and q['year']!=year:continue
        if q.get('from') and not ((q['from']<=date<=q['to']) or (not date and q['includeUnknown'])):continue
        if q.get('category') and q['category']!=cat:continue
        years[year].add(i);cats[cat].add(i);unique.add(i)
    assert actual['summary']['denominator']==len(unique),q
    for name,table in [('years',years),('categories',cats)]:
        assert {b['value']:b['count'] for b in actual['summary'][name]}=={k:len(v) for k,v in table.items()},q
        for k,v in table.items():
            if v:assert actual[name][k]==sorted(v),(q,name,k)
print('All reference lists, counts and nonempty drill-down ID sets match cached CSVs for',len(cases),'queries.')