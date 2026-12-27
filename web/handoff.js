import {icon} from './icons.js';
import {esc,link} from './case-report.js';
import {makeTask} from './review-task.js';

const providers={
  astra:{name:'GPT-6.3 Astra',url:'https://openai.com/index/introducing-gpt-6-3-astra/',
    purpose:'Before briefing, ask Astra to challenge a claim and tie each correction to a source. A person approves the final wording.'},
  dots:{name:'Dots',url:'https://learn.chatgpt.com/docs/enterprise/dots-security',
    purpose:'After briefing, an eligible team could ask a dot to flag changes to the cited publications for human review.'}
};
export function openHandoff(report,focus){
  const dialog=document.getElementById('handoff');
  let mode='astra',current;
  dialog.innerHTML=`
    <div class="taskHeader"><div><div class="taskLabel">Nightglass &nbsp; / &nbsp; Manual handoff</div>
      <h2 id="taskTitle">Where OpenAI fits</h2></div>
      <button data-dismiss class="square" aria-label="Close handoff">${icon('close',20)}</button></div>
    <div class="taskLayout">
      <div class="taskMenu">
        <div class="taskLabel">Proposed workflow</div>
        <div role="group" aria-label="Task type">
          <button data-mode="astra"><b>Astra</b><span>Review evidence</span></button>
          <button data-mode="dots"><b>Dots</b><span>Follow up</span></button>
        </div>
        <div class="taskLabel">Current brief</div>
        <div id="taskScope"></div>
      </div>
      <div class="taskWork">
        <div id="taskUse"></div>
        <div class="taskLabel">Review focus</div>
        <div id="taskItems" role="group" aria-label="Review focus"></div>
        <div id="taskCheck" aria-live="polite"></div>
        <details id="taskDetails"><summary>Preview exact task and evidence</summary>
          <textarea id="taskText" readonly spellcheck="false" aria-label="Prepared task and public sources"></textarea>
        </details>
      </div>
    </div>
    <div class="taskActions"><div><strong id="taskStatus" role="status"></strong>
      <span>Public records only. Notes excluded. Use an approved workspace.</span></div>
      <button class="primary" id="taskCopy">${icon('copy',16)}Copy task</button>
    </div>`;
  const $=id=>dialog.querySelector('#'+id);
  function render(){
    const task=current=makeTask(report,mode,focus);
    const {count,item,items}=task;
    focus=item.id;
    const provider=providers[mode];
    for(const button of dialog.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    $('taskScope').innerHTML='<strong>'+esc(report.scope)+'</strong><span>'+report.ids.length+' incident'+(report.ids.length===1?'':'s')+' · '+count+' publication'+(count===1?'':'s')+'</span><span>+ EuRepoC V1.2</span>'+
      (report.linkage.length?'<small>All cited acts come from one indictment.</small>':'');
    $('taskUse').innerHTML='<p>'+esc(provider.purpose)+'</p>'+
      (mode==='dots'?'<strong>Dots are unavailable in FedRAMP workspaces. Review manually there.</strong>':'')+
      link(provider.url,mode==='dots'?'Dots security and availability':provider.name+' overview');
    if(!$('taskItems').children.length)$('taskItems').innerHTML=items.map(i=>'<button data-focus="'+i.id+'">'+esc(i.name)+'</button>').join('');
    for(const b of $('taskItems').children)b.setAttribute('aria-pressed',String(+b.dataset.focus===focus));
    $('taskCheck').innerHTML='<h3>'+esc(item.question)+'</h3><div class="taskLabel">Editorial check · Written in advance</div><p>'+esc(item.boundary)+'</p>'+
      '<div>'+item.links.map(s=>link(s.url,s.filed?'Indictment · '+s.locator:s.publisher+' · '+s.published)).join('')+
      (item.id===644?link(report.archive.record,'EuRepoC · #644'):'')+'</div>';
    $('taskText').value=task.text;
    $('taskText').scrollTop=0;
    $('taskStatus').textContent='Prepared locally. No AI connected or task scheduled.';
  }
  dialog.onclick=async ev=>{
    const b=ev.target.closest('button');
    if(!b)return;
    if(b.dataset.mode){mode=b.dataset.mode;render()}
    if(b.hasAttribute('data-focus')){focus=+b.dataset.focus;render()}
    if(b.id==='taskCopy'){
      const task=current;
      try{
        await navigator.clipboard.writeText(task.text);
        if(task===current&&dialog.contains(b))$('taskStatus').textContent='Copied to clipboard. Nothing sent or scheduled.';
      }catch{
        if(task!==current||!dialog.contains(b))return;
        $('taskDetails').open=true;
        $('taskText').focus();$('taskText').select();
        $('taskStatus').textContent='Clipboard blocked. Copy the selected text manually.';
      }
    }
  };
  render();
  dialog.showModal();
  dialog.scrollTop=0;
}
