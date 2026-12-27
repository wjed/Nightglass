import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {buildIndex} from '../web/query.js';
import {caseRecord,buildReport,assessment,leads,payments,sources} from '../web/case-file.js';
import {workflow} from '../web/workflow.js';
import {caseHTML} from '../web/case-report.js';

const data=JSON.parse(readFileSync(new URL('../web/data/archive.json',import.meta.url)));
const index=buildIndex(data),record=caseRecord(data,index);
assert.throws(()=>caseRecord({...data,doi:'different'},index));
assert.throws(()=>caseRecord(data,{search:()=>({...index.search(record.query),receivers:new Map()})}));
assert.deepEqual([record.id,record.start,record.end],[842,'2016-02-04','2016-02-04']);
assert.deepEqual(record.rows.map(row=>[row.code,row.category,row.sourceIds[0]]).sort(),[
  ['BD','Critical infrastructure','842_0_1'],['BD','State institutions / political system','842_0_0']]);
assert.deepEqual(payments.map(p=>[p.code,p.amount,p.status]),[
  ['US',951,'Attempted'],['PH',81,'Transferred'],['LK',20,'Transferred']]);
assert.equal(new Set(Object.values(sources).map(d=>d.url)).size,6);
assert.ok(sources.affidavit.url.endsWith('#page=60'));
assert.ok(sources.indictment.url.endsWith('#page=17'));
let count=0;
for(const include of [false,true])for(const lead of Object.keys(leads))for(const share of [false,true]){
 const note='SECRET <script>alert(1)</script>';
 const state={include,lead,share,note,payment:0};
 const r=buildReport(record,state,'2026-12-27T19:00:00Z');
 const html=caseHTML(r);
 assert.deepEqual(r.assessment,assessment(include));
 assert.equal(r.assessment.initial,include?81:null);
 assert.equal(r.assessment.stopped,include?20:null);
 assert.equal(r.assessment.sent,101);
 assert.equal(r.assessment.net,null);
 assert.equal(r.analystNote,share?note:'');
 assert.equal(html.includes('SECRET'),share);
 assert.doesNotMatch(html,/<script|undefined|\[object Object\]|WannaCry|Sony|Lazarus/i);
 assert.match(html,/presumed innocent/);
 assert.match(html,/10.5281\/zenodo.11108195/);
 assert.match(html,/842_0_0/);assert.match(html,/842_0_1/);
 assert.equal(html.includes(sources.affidavit.url),include);
 assert.equal(html.includes(sources.civil.url),lead==='holds');
 assert.equal(html.includes('$58.2M'),lead==='holds');
 if(!include)assert.doesNotMatch(html,/stopped|initial losses|before it reached|¶144/);
 for(let stage=0;stage<5;stage++){
   for(let payment=0;payment<payments.length;payment++){
     const preview=workflow(stage,{...state,payment});
     assert.doesNotMatch(JSON.stringify(preview),/SECRET|undefined|Lazarus/);
     if(stage===1)assert.equal(preview.result.amount,payments[payment].amount);
     if(stage===2)assert.equal(preview.result.initial_loss_usd_m,r.assessment.initial);
     if(stage===3)assert.equal(preview.result.draft,leads[lead].request);
     if(stage===4)assert.equal(preview.result.judgment,r.assessment.title);
     count++;
   }
 }
}
console.log('One incident, both receiver rows, evidence sensitivity, output escaping, 8 briefs and '+count+' workflow examples passed.');
