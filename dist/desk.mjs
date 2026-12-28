import {model} from './consumer.mjs';
import {localDate} from './optimizer.mjs';
import {compareQuick} from './quick-math.mjs';
import {mountSignCheck} from './sign-check.mjs';
import {mountRequest} from './request.mjs';

const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd=x=>currency.format(x), n=x=>Number(x).toLocaleString('en-US');
const clean=s=>String(s).trim().replace(/^\$\s*/,'').replace(/^(\d{1,3})((,\d{3})+)(?=\.|$)/,a=>a.replaceAll(',',''));
const tabs={request:'Get quotes',quick:'Compare',contract:'At signing'};
const quickKey='leasedial-quick-v1';
const fmtDate=date=>new Date(date).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const blank=v=>({payment:'',due:'',term:v.term||36,miles:v.miles||10000,trade:'',deposit:'',perMile:'',disposition:'',delayed:false,basis:'unknown'});
export function fromState(s){
 const r=model(s.v),v=s.v;
 if(!r.valid||r.invalidQuote||v.creditUsed?.expires<localDate())return null;
 const quoted=r.quotedPayment!=null;
 return {payment:r.quotedPayment??r.payment,due:v.due,term:v.term,miles:v.miles,trade:Math.max(+v.trade,0),deposit:0,
  perMile:v.perMile,disposition:Math.round((+v.disposition + +v.wear)*100)/100,delayed:!!v.delayed,
  basis:quoted?'unknown':v.taxMode==='none'?'before':'after',expires:v.creditUsed?.expires||'',
  source:[s.name||[s.vehicle.year,s.vehicle.make,s.vehicle.model].join(' '),s.isExample?'Example':quoted?'Entered payment':'Calculated payment',+v.trade<0?'Includes rolled debt':''].filter(Boolean).join(' · ')};
}
// Each counter changes one charge. Round down to the last cent that still
// beats or matches the reference. No discount is applied to upfront cash.
export function matchTargets(a,b,common,result=compareQuick(a,b,common)){
 if(!result.valid||result.gap==null||Math.abs(result.gap)<.005)return null;
 const flip=result.gap<0;
 const offer=flip?a:b;
 const {gap,ceiling}=flip?compareQuick(b,a,common):result;
 const due=Math.floor((+offer.due-gap)*100+1e-7);
 const min=Math.round((+offer.deposit||0)*100)+(offer.delayed?0:Math.round(+offer.payment*100));
 return {label:flip?'A':'B',offer,bill:ceiling,cash:due>=min?due/100:null};
}
function demo(){
 const base={...blank({term:36,miles:12000}),basis:'after',source:'Example'};
 return {a:{...base,payment:500,due:500},b:{...base,payment:440,due:3000},rate:0,driving:12000};
}
function numeric(q,k,line,label,esc,example=''){
 return '<input type="text" autocomplete="off" maxlength="16" inputmode="'+(['term','miles','driving'].includes(k)?'numeric':'decimal')+'" data-quick="'+line+'.'+k+'" aria-label="'+(line?line.toUpperCase()+' · ':'')+label+'" value="'+esc(q[k]??'')+'" placeholder="'+example+'">';
}
const core=[['payment','Monthly bill ($)'],['due','Total due ($)'],['term','Months'],['miles','Miles / year']];
const extras=[['trade','Equity used ($)','0'],['deposit','Deposit ($)','0'],['disposition','Return costs ($)','0'],['perMile','Excess ($/mi)','—']];
function quickUI(root,{state,saved,esc,ico,persist,read,copy}){
 const fresh=()=>({a:blank(state.v),b:blank(state.v),rate:state.v.rate??0,driving:state.v.driving??10000});
 const prior=read(quickKey,null);
 let practice=null;
 let data=prior?.a&&prior?.b&&typeof prior.a==='object'&&typeof prior.b==='object'?prior:fresh();
 const picks=[state,...saved].filter(s=>s?.v&&s.vehicle);
 const cols=['a','b'];
 const pair=(label,fn,extra='')=>'<div class="qrow '+extra+'"><span>'+label+'</span>'+cols.map(w=>fn(data[w],w)).join('')+'</div>';
 const select=(la,k,choices)=>pair(la,(q,w)=>'<select aria-label="'+w.toUpperCase()+' · '+la+'" data-quick="'+w+'.'+k+'">'+choices.map(([id,t])=>'<option value="'+id+'" '+(String(q[k])===id?'selected':'')+'>'+t+'</option>').join('')+'</select>');
 const group=fields=>fields.map(([k,la,p])=>pair(la,(q,w)=>numeric(q,k,w,la,esc,p))).join('');
 function draw(){
  root.innerHTML='<div class="desk-flex"><h3>Two offers, one comparison</h3><button class="textbtn" data-demo>'+(practice?'Back to my offers':'Try example')+'</button></div>'+
   '<p class="small">'+(practice?'<b>Practice only. Changes here won’t replace your offers.</b> ':'')+'Use the same vehicle and options. Include the first bill in total cash due if paid at signing. Enter trade equity separately.</p>'+
   pair('<button class="textbtn" data-swap>Swap A &amp; B</button>',(_,w)=>'<select data-which="'+w+'" aria-label="Load deal '+w.toUpperCase()+'"><option value="">'+w.toUpperCase()+' · Load…</option>'+picks.map((s,i)=>'<option value="'+i+'">'+(i?esc(s.name):'Dashboard'+(s.isExample?' example':''))+'</option>').join('')+'<option value="clear">Clear '+w.toUpperCase()+'</option></select>','loadrow')+
   '<p class="small" data-load-note role="status"></p>'+
   pair('Quoted terms',(_,w)=>'<b>Offer '+w.toUpperCase()+'</b>','qhead')+
   group(core)+select('First bill','delayed',[['false','At signing'],['true','Month 1']])+
   select('Taxes','basis',[['unknown','Unsure'],['after','Included'],['before','Excluded']])+
   '<details class="qopts"><summary>Trade, deposit, return fees & mileage</summary>'+group(extras)+
   '<p class="note">Count positive trade equity given up in addition to cash. Include the security deposit in total cash due and enter it here if fully refundable at return. Include expected wear in return costs. Blank costs count as zero. Enter mileage rates in dollars, e.g. 0.25.</p></details>'+
   '<div class="pair qcommon"><label>My miles / year'+numeric(data,'driving','','My miles per year',esc)+'</label><label>Discount rate (%)'+numeric(data,'rate','','Annual discount rate',esc)+'</label></div>'+
   '<p class="small">These apply to both. Use 0% to ignore the time value of money.</p>'+
   '<div class="qresults" aria-live="polite"></div>'+
   '<div class="desk-flex"><span class="small" data-local></span><button class="textbtn" data-clear>Clear both</button></div>'+
   '<div class="actions"><button class="secondary" data-do="audit">Check worksheet</button><button class="textbtn" data-tab="contract">Review a contract</button></div>';
  update(false);
 }
 function update(save=true){
  const msg=root.querySelector('[data-local]');
  if(practice)msg.textContent='Practice only · Your offers are unchanged.';
  else if(save){data.time=Date.now();msg.textContent=persist(quickKey,data)?'Saved here · '+fmtDate(data.time):'Storage unavailable. Keep this panel open.'}
  else msg.textContent=Number.isFinite(data.time)?'Saved here · '+fmtDate(data.time):'Figures stay in this browser.';
  root.querySelector('[data-load-note]').textContent=cols.filter(w=>data[w].source).map(w=>w.toUpperCase()+' · '+data[w].source).join(' / ');
  const result=compareQuick(data.a,data.b,data),out=root.querySelector('.qresults');
  if(!result.valid){
   const missing=cols.some(w=>['payment','due'].some(k=>data[w][k]===''));
   out.innerHTML=missing?'<p class="qtip">Enter both payments and signing amounts for a cost comparison. No money factor or residual needed.</p>':'<div class="caution">'+result.errors.map(esc).join('<br>')+'</div>';return;
  }
  const {gap,monthlyGap}=result;
  const warnings=result.warnings.filter(x=>!x.includes('ceiling')&&!x.startsWith('Even with'));
  const expired=cols.some(w=>data[w].expires&&data[w].expires<localDate());
  if(expired)warnings.unshift('An imported rebate expired. Get an updated quote before choosing.');
  const taxOK=data.a.basis==='after'&&data.b.basis==='after';
  const sameTax=taxOK||(data.a.basis==='before'&&data.b.basis==='before');
  if(!sameTax)warnings.unshift('Confirm the tax basis on both offers to see a recommendation.');
  if(sameTax&&!taxOK)warnings.unshift('Before-tax comparison only. Ask for tax-inclusive figures.');
  const canRank=gap!=null&&sameTax&&!expired;
  if(canRank&&(+data.a.trade||+data.b.trade))warnings.push('If you still owe on a trade, check that the payoff is handled consistently on both quotes.');
  const tie=canRank&&Math.abs(gap)<0.005;
  const winner=gap>0?'A':'B',delta=+data.b.payment-+data.a.payment;
  const deceptive=canRank&&!tie&&delta*gap<0;
  const line=(name,key,fmt=usd,extra='')=>pair(name,(_,w)=>'<b>'+fmt(result[w][key])+'</b>',extra);
  let summary=canRank?(tie?'Same cost in today’s dollars':winner+' costs '+usd(Math.abs(gap))+' less in today’s dollars'):'Check the terms before choosing';
  if(canRank&&!taxOK)summary+=' · before tax';
  const match=canRank?matchTargets(data.a,data.b,data,result):null;
  const bill=match?.bill,cash=match?.cash,q=match?.offer;
  const options=(bill==null?'':'<button data-deal-ask="payment" aria-pressed="true"><b>'+usd(bill)+'/mo</b><span>Keep '+usd(q.due)+' due</span></button>')+
   (cash==null?'':'<button data-deal-ask="cash" aria-pressed="'+(bill==null)+'"><b>'+usd(cash)+' due</b><span>Keep '+usd(q.payment)+'/mo</span></button>');
  const target=match&&options?'<section class="qtarget"><strong>What '+match.label+' needs to match '+winner+'</strong><p>Choose one change for the message below. Keep everything else fixed.</p><div>'+options+'</div></section>':'';

  out.innerHTML='<div class="qsummary"><b>'+summary+'</b>'+(canRank&&!tie?'<p>'+(deceptive?'The lower bill costs more overall. ':'')+usd(Math.abs(monthlyGap))+' difference per month on the same payment schedule.</p>':'')+'</div>'+
   (warnings.length?'<div class="qwarn">'+warnings.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>':'')+
   target+
   pair('Cost details',(_,w)=>'<b>Offer '+w.toUpperCase()+'</b>','qhead')+
   line('Signing + trade','signing')+line('Bills left','remaining',n)+
   pair('Later bills',(q,w)=>'<b>'+usd(result[w].remaining*q.payment)+'</b>')+
   line('Extra miles ($)','overage',x=>x==null?'Unknown':usd(x))+line('Net at return¹','end')+
   line('Total','total',usd,'qsum')+line('Average / mo','perMonth')+
   line('Value today','npv')+line('PV / month','pvMonthly',usd,'qsum')+
   '<p class="note">¹ Includes excess miles once, plus return costs less the deposit refund. Present value (PV) discounts each bill to today. PV per month spreads that value over equal payments starting today. Assumes you return the vehicle.</p>'+
   '<div class="desk-out"><div class="desk-flex"><b>What to ask '+(match?.label||'next')+'</b><button class="textbtn" data-qcopy>'+ico('copy',16)+' Copy</button></div><p data-message></p></div>';
  const message=out.querySelector('[data-message]');
  function setAsk(kind){
   const isCash=kind==='cash';
   const text=!canRank?'Could you re-quote for '+data.a.term+' months and '+n(data.driving)+' miles per year? Please include taxes, the full amount due, first payment date, excess mileage rate and return fee.':
    options?'Could you beat '+usd(isCash?q.payment:bill)+' per month '+(taxOK?'including taxes':'before tax')+' on the '+q.term+'-month lease with '+n(q.miles)+' miles a year and '+usd(isCash?cash:q.due)+' total due at signing? Keep the trade, deposit, fees and payment dates unchanged. Please send the revised price and money factor in writing.':
    tie?'Could you improve the selling price without changing the cash due, money factor, fees or mileage? Please send the final worksheet with the VIN and expiration date.':
    'Could you reduce the upfront cost and send a new itemized worksheet? I need to see all signing amounts and fees.';
   message.textContent=isCash&&options?'Can you get total cash at signing down to '+usd(cash)+' or less and keep the '+usd(q.payment)+' monthly bill '+(taxOK?'including taxes':'before tax')+'? Please keep the '+q.term+' months, '+n(q.miles)+' miles a year, fees, deposit, trade and payment dates unchanged. Can you send a revised worksheet?':text;
   for(const b of out.querySelectorAll('[data-deal-ask]'))b.setAttribute('aria-pressed',String(b.dataset.dealAsk===kind));
  }
  for(const b of out.querySelectorAll('[data-deal-ask]'))b.onclick=()=>setAsk(b.dataset.dealAsk);
  setAsk(bill==null?'cash':'payment');
 }
 root.addEventListener('input',e=>{
  const el=e.target;if(!el.dataset.quick)return;
  const [w,k]=el.dataset.quick.split('.'),dest=w?data[w]:data;
  dest[k]=k==='delayed'?el.value==='true':k==='basis'?el.value:clean(el.value);
  if(w&&dest.source&&!dest.source.startsWith('Edited'))dest.source='Edited · '+dest.source;
  update();
 });
 root.addEventListener('change',e=>{
  const el=e.target,w=el.dataset.which;if(!w||el.value==='')return;
  const val=el.value==='clear'?blank(state.v):fromState(picks[+el.value]);
  if(!val){root.querySelector('[data-load-note]').textContent='Check the estimate for invalid terms or an expired incentive first.';el.value='';return}
  data[w]=val;draw();update();
 });
 let undo;
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-qcopy'))return copy(root.querySelector('[data-message]'),b);
  if(b.hasAttribute('data-undo')){data=undo;undo=null;draw();update();return}
  if(b.hasAttribute('data-demo')){
   const saved=practice;
   practice=saved?null:data;data=saved||demo();undo=null;draw();return;
  }
  if(!b.matches('[data-clear],[data-swap]'))return;
  undo=data;data=b.hasAttribute('data-swap')?structuredClone({...data,a:data.b,b:data.a}):fresh();draw();update();
  root.querySelector('.desk-flex').insertAdjacentHTML('beforeend','<button class="textbtn" data-undo>Undo</button>');
 });
 draw();
}
export function desk(opts,first='quick'){
 const {dialog,copy,state,saved}=opts;
 dialog('Negotiate a lease','<div id="desk"><div class="desk-tabs" role="group" aria-label="Negotiation steps">'+Object.entries(tabs).map(([k,t])=>'<button data-tab="'+k+'">'+t+'</button>').join('')+'</div><div id="desk-view"></div></div>');
 const root=document.getElementById('desk'),view=root.querySelector('#desk-view');
 const loaded=new Map();
 function show(tab){
  for(const b of root.querySelectorAll('.desk-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
  if(!loaded.has(tab)){
   const el=document.createElement('div');el.dataset.pane=tab;view.append(el);loaded.set(tab,el);
   if(tab==='contract')mountSignCheck(el,{state,saved,copy});
   else if(tab==='request')mountRequest(el,opts);
   else quickUI(el,opts);
  }
  for(const [id,el] of loaded)el.hidden=id!==tab;
  root.closest('dialog').scrollTop=0;
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(b?.dataset.tab)show(b.dataset.tab);
 });
 show(first);
}
