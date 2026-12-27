import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {buildIndex} from '../web/query.js';
import {exhibits,buildReport} from '../web/case-file.js';
import {makeTask} from '../web/review-task.js';

const data=JSON.parse(readFileSync(new URL('../web/data/archive.json',import.meta.url)));
const entries=exhibits(data,buildIndex(data));
let count=0;
for(let mask=1;mask<8;mask++){
  const ids=entries.filter((e,i)=>mask & (1<<i)).map(e=>e.id);
  for(const court of [false,true]){
    const state={ids,court,note:'PRIVATE-DO-NOT-COPY',share:true};
    const r=buildReport(data,entries,state,'2026-12-27T00:00:00Z');
    for(const mode of ['astra','dots']){
      for(const key of [0,...ids]){
        const task=makeTask(r,mode,key),t=task.text;
        assert.equal(task.count,ids.length+(court?3:0));
        assert.equal(task.item.id,key|| (ids.length===1?ids[0]:0));
        assert.equal(task.items.length,ids.length+(ids.length>1?1:0));
        assert.match(t,/10\.5281\/zenodo\.11108195/);
        assert.match(t,/CC BY 4.0/);
        assert.match(t,/No live data/);
        assert.doesNotMatch(t,/PRIVATE|undefined|\[object Object\]|null/);
        assert.ok(t.includes(task.item.question));
        for(const e of entries){
          const include=ids.includes(e.id);
          assert.equal(t.includes(e.finding),include);
          assert.equal(t.includes(e.court.url),court&&include);
          for(const row of e.rows)for(const id of row.sourceIds)assert.equal(t.includes(id),include);
        }
        if(!court)assert.doesNotMatch(t,/justice\.gov|indictment|prosecutors|DOJ|951 million/i);
        if(ids.includes(1016))assert.match(t,/end unknown/);
        if(ids.includes(644))assert.match(t,/16703/);
        assert.equal(t.includes('weekly review'),mode==='dots');
        count++;
      }
    }
  }
}
console.log(count+' public tasks passed across all incident subsets, review focuses, document scopes and workflows. No notes copied.');
