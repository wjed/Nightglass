import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeBrief, briefHTML} from '../web/brief.js';
import {buildIndex, emptyQuery} from '../web/query.js';

const data=JSON.parse(readFileSync(new URL('../web/data/archive.json',import.meta.url)));
const {search}=buildIndex(data);
const createdAt='2026-12-22T23:00:00.000Z';
const savedAt='2026-12-22T22:59:45.000Z';
const hostile='</title><img src=x onerror="window.x=1"><script>hello</script>';
function collect(id,fields) {
  const query={...emptyQuery(),...fields};
  const resultIds=search(query).matches.map(i=>i.id);
  assert.ok(resultIds.includes(id));
  return {id,savedAt,query,resultIds,note:id===2?hostile:'Review '+id};
}
const entries=[
  collect(2,{country:'AM',year:'2000'}),
  collect(3158,{country:'CA',category:'Critical infrastructure',year:'blank'}),
  collect(2757,{term:'Sony',type:'Ransomware',basis:'Contested attribution',from:'2023-09-23',to:'2023-09-23',includeUnknown:true}),
  collect(3131,{term:'#3131'}),
  collect(3416,{country:'unmapped',term:'#3416'}),
  collect(11,{term:'#11'})
];
entries[0].resultIds.push(2);
const workspace={title:'Case '+hostile,note:'Test only\nSecond line & review',entries:[...entries,entries[0]]};
const before=structuredClone(workspace);
const brief=makeBrief(data,workspace,createdAt);
assert.deepEqual(workspace,before);
assert.equal(brief.entries.length,entries.length);
assert.equal(brief.source.doi,'10.5281/zenodo.11108195');
assert.equal(brief.source.license,'https://creativecommons.org/licenses/by/4.0/');
assert.equal(brief.source.codebookPage,2);
assert.equal(brief.source.codebook,data.codebook);
assert.deepEqual(brief.source.sources,data.sources);
assert.deepEqual(JSON.parse(JSON.stringify(brief)),brief);
for(const row of brief.entries){
  const expected=search(row.query).matches.map(i=>i.id).sort((a,b)=>a-b);
  assert.deepEqual(row.resultIds,expected);
  assert.deepEqual(row.incident,data.incidents.find(i=>i.id===row.id));
  assert.equal(row.savedAt,savedAt);
}
assert.equal(brief.entries[1].incident.start,null);
assert.deepEqual(brief.entries[5].incident.countries,['GB','US']);
const html=briefHTML(brief);
assert.equal(html,briefHTML(makeBrief(data,before,createdAt)));
assert.doesNotMatch(html,/<script|<img|<iframe|<form|<object|<embed/i);
assert.ok(html.includes('&lt;script&gt;hello&lt;/script&gt;'));
assert.ok(html.includes('Test only\nSecond line &amp; review'));
assert.ok(html.includes('Contested attribution'));
assert.ok(html.includes('global CSV omits'));
assert.ok(html.includes('Canada (CA)</dt><dd>Critical infrastructure'));
assert.ok(html.includes('United States (US)</dt><dd>State institutions / political system'));
assert.ok(html.includes('Armenia (AM)</dt><dd>Media · Other · State institutions / political system'));
assert.ok(html.includes('Coded start</dt><dd>Unavailable'));
assert.ok(html.includes('Claim date</dt><dd>2005</dd>'));
assert.ok(html.includes(data.codebook));
for(const f of data.sources)assert.ok(html.includes(f.sha256));
assert.equal((html.match(/id="incident-2"/g)||[]).length,1);
const other=makeBrief(data,{
  ...workspace,currentQuery:{...emptyQuery(),term:'#999999'},entries:[collect(3431,{term:'#3431'})]
},createdAt);
assert.equal(other.summaries[0].denominator,0);
assert.deepEqual(other.summaries[0].years,[{value:'blank',count:0}]);
assert.deepEqual(other.summaries[1].resultIds,[3431]);
assert.match(briefHTML(other),/JSON lists three incident references/);
assert.doesNotMatch(briefHTML(other),/NaN|Infinity/);
assert.throws(()=>makeBrief(data,{
  ...workspace,currentQuery:entries[0].query,entries:[{...entries[0],resultIds:[2,11]}]
},createdAt),/no longer reproduces/);
for(const wrong of [{id:'SIM-001'},{id:2,resultIds:[]}]) {
  const invalid={...workspace,entries:[{...entries[0],...wrong}]};
  assert.throws(()=>makeBrief(data,invalid,createdAt));
}
entries[0].query.country='US';
assert.equal(brief.entries[0].query.country,'AM');
console.log('Brief exports preserve source data, query replay, category pairings, uncertainty and escaped analyst text.');
