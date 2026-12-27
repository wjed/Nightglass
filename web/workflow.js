import {payments,assessment,leads,sources} from './case-file.js';

// Prepared integration examples. The UI never sends a request. Only the
// allowlisted evidence, selection and arithmetic populate the examples.
const docs='https://developers.openai.com/api/docs/guides/';
export function workflow(stage,state){
  const a=assessment(state.include),lead=leads[state.lead],p=payments[state.payment];
  const response={name:'Responses API',url:docs+'text/'};
  switch(stage){
    case 0:return {name:'File search',url:docs+'tools-file-search/',
      role:'Find the filing that breaks down the payment orders across jurisdictions.',
      task:'Search the approved case file for the 4 February orders. Return the passage that names both destinations and the amount attempted.',
      result:{source:'04',page:17,passage:'Overt Act 6',event_date:'2016-02-04'},
      check:'Open the cited page and confirm the date and account owner before using the figures.'};
    case 1:return {name:'Structured Outputs',url:docs+'structured-outputs/',
      role:'Extract each amount with its payment status. Nightglass adds only the two transfers.',
      task:'From Act 6, return one structured entry per figure with currency, status, country role and source. Leave unreported receipt amounts null.',
      result:{amount:p.amount,unit:'USD millions, approximate',status:p.status,role:p.caption,recipient_credit:null,source:'04 · p. 17'},
      check:'A schema constrains the fields. The analyst checks the amounts and the app enforces which rows can be added.'};
    case 2:return {name:'GPT-6.3 Astra',url:'https://openai.com/index/introducing-gpt-6-3-astra/',
      role:'Compare what each document means by “transferred” and flag any unsupported loss figure.',
      task:'Challenge the claim that $101M was lost. Cite the selected passages. Separate transfer, beneficiary receipt and recovery. Return unknown when unsupported.',
      result:{sources:state.include?['04 · Act 6','02 · ¶144','03']:['04 · Act 6','03'],transferred_usd_m:a.sent,stopped_usd_m:a.stopped,initial_loss_usd_m:a.initial,net_loss_usd_m:null},
      check:'The analyst decides whether to rely on the sworn account. Withholding it must remove the loss estimate.'};
    case 3:return {name:'Function calling',url:docs+'function-calling/',
      role:'Turn the unresolved question into a specific evidence request for an analyst to review.',
      task:'Prepare one draft for the selected lead. Never contact anyone or claim records have been obtained.',
      result:{function:'draft_evidence_request',source:sources[lead.source].id,question:lead.question,draft:lead.request},
      check:'Only draft creation would be exposed to the model. A person would decide whether to pursue the request.'};
    default:return {...response,
      role:'Draft a cited assessment from the selected evidence. Keep unresolved questions visible.',
      task:'Build a short supervisor brief from reviewed findings and the proposed request. Cite the source of each amount and state what remains unknown.',
      result:{judgment:a.title,final_loss:null,proposed_lead:lead.name,release:'Human review required'},
      check:'Nightglass renders the same reviewed fields into HTML and JSON. A supervisor would check the citations before release.'};
  }
}
