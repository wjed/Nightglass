import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildIndex,emptyQuery} from '../web/query.js';
import {snapshot,compare,dataset,validateSnapshots} from '../web/comparison.js';
import {makeBrief} from '../web/brief.js';
import {startYears} from '../web/comparison.js';

const source=JSON.parse(readFileSync(new URL('../web/data/archive.json',import.meta.url)));
const index=buildIndex(source);
const frozenAt='2026-12-22T20:30:00.000Z';
const freeze=fields=>snapshot(index,{...emptyQuery(),...fields},frozenAt);
const blank=freeze({term:'#999999'});
for(const item of [blank,freeze({year:'blank'}),freeze({}),freeze({term:'#11'})]){
  const stats=startYears(index,{a:item,b:item});
  assert.equal(stats.rows.find(r=>r.year==='Unknown').a,item.query.year==='blank'||!item.query.term?81:0);
  assert.ok(stats.rows.every(r=>r.a===r.b));
  assert.equal(stats.rows.reduce((n,r)=>n+r.a,0),item.resultIds.length);
}
const armenia=freeze({term:'#2',country:'AM'});
const twoCountries=freeze({term:'#11'});
assert.deepEqual(armenia.resultIds,[2]);
assert.deepEqual(twoCountries.resultIds,[11]);
assert.deepEqual(compare(blank,blank),{a:[],b:[],shared:[],onlyA:[],onlyB:[]});
assert.deepEqual(compare(blank,armenia),{a:[],b:[2],shared:[],onlyA:[],onlyB:[2]});
assert.deepEqual(compare(armenia,twoCountries),{a:[2],b:[11],shared:[],onlyA:[2],onlyB:[11]});

const caQuery={...emptyQuery(),term:'#3158',country:'CA',category:'Critical infrastructure'};
const ca=snapshot(index,caQuery,frozenAt);
caQuery.country='US';
assert.equal(ca.query.country,'CA');
assert.equal(ca.frozenAt,frozenAt);
assert.deepEqual(freeze(caQuery).resultIds,[]);
const us=freeze({...caQuery,category:'State institutions / political system'});
assert.deepEqual(compare(ca,us),{a:[3158],b:[3158],shared:[3158],onlyA:[],onlyB:[]});

// Independent expected sets from the source receiver rows, never the query evaluator.
const partition=(a,b)=>source.incidents.filter(i=>{
  const has=code=>i.receivers.some(r=>r.code===code);
  return (a===null||a===has('CA'))&&(b===null||b===has('US'));
}).map(i=>i.id).sort((x,y)=>x-y);
const canada=freeze({country:'CA'}), states=freeze({country:'US'});
const a=partition(true,null), b=partition(null,true), shared=partition(true,true);
const onlyA=partition(true,false), onlyB=partition(false,true);
assert.ok(onlyA.length&&onlyB.length&&shared.includes(3158));
assert.deepEqual(compare(canada,states),{a,b,shared,onlyA,onlyB});
assert.deepEqual(compare(states,states),{a:b,b,shared:b,onlyA:[],onlyB:[]});
assert.deepEqual(compare(...JSON.parse(JSON.stringify([canada,states]))),{a,b,shared,onlyA,onlyB});
const pair={dataset:dataset(source),a:canada,b:states};
const brief=makeBrief(source,{entries:[],pair},frozenAt);
assert.deepEqual(brief.comparison.shared,shared);
assert.deepEqual(brief.comparison.onlyA,onlyA);
assert.deepEqual(brief.comparison.onlyB,onlyB);
assert.throws(()=>validateSnapshots(source,index,{...pair,dataset:{...pair.dataset,version:'other'}}));
assert.throws(()=>makeBrief(source,{entries:[],pair:{...pair,a:{...canada,resultIds:[]}}},frozenAt));
console.log('Frozen queries, empty, disjoint, identical, overlapping and multi-receiver sets passed.');
