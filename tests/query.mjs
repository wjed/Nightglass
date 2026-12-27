import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildIndex,emptyQuery} from '../web/query.js';

const data=JSON.parse(readFileSync(new URL('../web/data/archive.json',import.meta.url)));
const index=buildIndex(data);
const run=params=>index.search({...emptyQuery(),...params});
const count=(params,n)=>assert.equal(run(params).matches.length,n,JSON.stringify(params));
const all=run({});
assert.equal(all.mapped,2670);
assert.equal(all.pins.reduce((n,p)=>n+p.count,0),3986);
assert.equal(new Set(all.matches.map(i=>i.id)).size,2889);
count({year:'blank'},81);count({country:'unmapped'},219);
count({country:'AM'},16);count({term:'#2',country:'AM'},1);
assert.equal(run({term:'#2'}).pins[0].count,1);
assert.equal(run({term:'#11'}).pins.length,2);
count({term:'#11'},1);

const paired={term:'#3158',category:'Critical infrastructure'};
count({...paired,country:'US'},0);
count({...paired,country:'CA'},1);
count({...paired,country:'US',category:'State institutions / political system'},1);
count({...paired,region:'Europe'},0);
count({...paired,year:'blank'},1);
count({...paired,from:'2000-01-01'},0);
count({...paired,from:'2000-01-01',includeUnknown:true},1);
assert.deepEqual(run(paired).pins.map(p=>p.code),['CA']);
assert.deepEqual(run({term:'3158',category:'State institutions / political system'}).pins.map(p=>p.code),['US']);
const sony={term:'Sony',country:'JP',type:'Ransomware',basis:'Contested attribution'};
count({...sony,from:'2023-09-23',to:'2023-09-23'},1);
count({...sony,to:'2023-09-22'},0);
count({...sony,from:'2023-09-24'},0);
count({...sony,type:'Data theft'},0);
count({...sony,type:'Data theft & Doxing'},1);
count({basis:'Contested attribution'},24);
count({term:'3436',year:'blank',country:'AU'},1);
count({term:'3436',year:'2024'},0);

// Independently enumerate every source category and ensure every projected marker
// counts only IDs with a matching row, even when other countries occur on the ID.
for(const category of index.choices.category){
  const ids=new Set(),byCode=new Map();
  for(const item of data.incidents)for(const r of item.receivers){
    const key=r.category && r.category!=='Not available'?r.category:'unavailable';
    if(key!==category)continue;
    ids.add(item.id);
    if(!r.code)continue;
    if(!byCode.has(r.code))byCode.set(r.code,new Set());
    byCode.get(r.code).add(item.id);
  }
  const filtered=run({category});
  assert.deepEqual(new Set(filtered.matches.map(i=>i.id)),ids);
  assert.equal(filtered.pins.length,byCode.size);
  for(const p of filtered.pins)assert.equal(p.count,byCode.get(p.code).size);
}
// Synthetic fixture isolates the SQL-style cross-claim join failure.
const test=structuredClone(data.incidents[0]);
test.claims=[{basis:['A'],type:['X']},{basis:['B'],type:['Y']}];
const fixture=buildIndex({...data,incidents:[test]});
assert.equal(fixture.search({...emptyQuery(),basis:'A',claimType:'Y'}).matches.length,0);
assert.equal(fixture.search({...emptyQuery(),basis:'A',claimType:'X'}).matches.length,1);
console.log('Unique IDs, paired country and category across all codes, region, claim ID, unknown and inclusive dates passed.');