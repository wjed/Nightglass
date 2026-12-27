import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {buildIndex} from '../web/query.js';
import {exhibits,buildReport} from '../web/case-file.js';
import {caseHTML} from '../web/case-report.js';

const data=JSON.parse(readFileSync(new URL('../web/data/archive.json',import.meta.url)));
const index=buildIndex(data), entries=exhibits(data,index);
assert.throws(()=>exhibits({...data,doi:'different'},index));
assert.deepEqual(entries.map(e=>[e.id,e.country,e.start,e.end,e.page,e.act]),[
  [644,'US','2014-01-01','2014-11-24',16,1],
  [842,'BD','2016-02-04','2016-02-04',17,6],
  [1016,'GB','2017-05-01',null,18,13]
]);
assert.deepEqual(entries.map(e=>e.rows.flatMap(r=>r.sourceIds).sort()),[
  ['644_0_0'],['842_0_0','842_0_1'],['1016_9_0','1016_9_1','1016_9_2','1016_9_3']
]);
assert.deepEqual(entries[0].dispute,['16703']);
assert.equal(entries[2].otherReceivers.length,9);
const note='<img src="https://example.invalid/"> confidential & unverified';
for(let mask=1;mask<=7;mask++)for(const court of [true,false])for(const share of [true,false]){
  const ids=entries.filter((e,i)=>mask&(1<<i)).map(e=>e.id);
  const r=buildReport(data,entries,{ids:[...ids,...ids],court,note,share},'test');
  const html=caseHTML(r);
  assert.deepEqual(r.ids,ids);
  assert.equal(r.entries.length,ids.length);
  assert.equal(r.analystNote,share?note:'');
  assert.equal(html.includes('confidential &amp; unverified'),share);
  assert.doesNotMatch(html,/<(img|script|iframe)\b|undefined|\[object Object\]/i);
  assert.equal(/justice\.gov/.test(html),court);
  assert.equal(r.linkage.length,court?2:0);
  assert.equal(Object.keys(r.sources).length,ids.length+(court?2:0));
  if(ids.length===1)assert.doesNotMatch(r.judgment.title,/links the incidents|impacts separately/);
  for(const e of entries){
    const selected=ids.includes(e.id);
    const inReport=r.entries.find(item=>item.id===e.id);
    assert.equal(!!inReport,selected);
    assert.equal(html.includes(e.court.url),selected&&court);
    assert.equal(html.includes(e.rows[0].sourceIds[0]),selected);
    if(selected){
      assert.deepEqual(index.search(inReport.query).receivers.get(e.id),inReport.rows);
      assert.equal(inReport.page,court?e.page:undefined);
      assert.equal(inReport.act,court?e.act:undefined);
    }
  }
}
console.log('Three mapped exhibits, seven original receiver rows, 28 selection/scope/note combinations and safe HTML passed.');