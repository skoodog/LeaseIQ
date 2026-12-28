import {model} from './consumer.mjs';

const storageKey='leasedial-signing-v1';
const labels={
 payment:'Monthly payment', due:'Cash at signing', term:'Term (months)', delayed:'First payment',
 trade:'Net trade equity', disposition:'Return fee', miles:'Miles per year', perMile:'Excess mile fee',
 price:'Selling price', rebates:'Customer rebates', fees:'Upfront fees', financedFees:'Financed fees',
 maintenance:'Financed add-ons', cap:'Adjusted cap cost', residual:'Residual value', mf:'Money factor'
};
const keys=Object.keys(labels);
const timing=['At signing','In month 1'];
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd=n=>dollars.format(n);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cents=n=>Math.round(n*100);
const precision=k=>k==='mf'?8:k==='perMile'?4:k==='term'||k==='miles'?0:2;
const fmt=(k,n)=>k==='term'?n+' mo':k==='miles'?n.toLocaleString('en-US')+' mi/yr':k==='delayed'?timing[n]:
 k==='mf'?n.toFixed(8).replace(/(\.\d{5}\d*?)0+$/,'$1'):k==='perMile'?'$'+n.toFixed(4).replace(/(\.\d\d\d*?)0+$/,'$1')+'/mi':usd(n);
const taxText={monthly:'Includes monthly tax',upfront:'Tax paid upfront',none:'Tax excluded'};
const inputText=(k,value)=>k==='mf'&&typeof value==='number'?fmt(k,value):String(value);

function parse(k,raw){
 if(raw==null||String(raw).trim()==='')return null;
 if(typeof raw!=='number'&&typeof raw!=='string')return NaN;
 if(k==='delayed')return ['0','1'].includes(String(raw))?+raw:NaN;
 const s=inputText(k,raw).trim().replace('−','-');
 if(!/^-?\$?(?:\d{1,3}(?:,\d{3})+|\d+|(?=\.\d))(?:\.\d+)?$/.test(s))return NaN;
 if(['mf','term','miles'].includes(k)&&s.includes('$'))return NaN;
 const n=Number(s.replace(/[$,]/g,''));
 if((s.split('.')[1]?.length||0)>precision(k)||n<0&&k!=='trade'||Math.abs(n)>1e9)return NaN;
 if(k==='term'&&(n<2||n>120)||k==='miles'&&n>1e7||k==='mf'&&n>.1||k==='perMile'&&n>100)return NaN;
 return n;
}

// Store only the comparison fields. A later edit or deletion of a saved deal
// must never modify the independent baseline.
export function signSnapshot(deal,quoted=false){
 if(!deal?.v||!deal.vehicle)return null;
 const {v,vehicle:car}=deal;
 const r=model(v);
 if(!r.valid||!Number.isInteger(+v.miles)||quoted&&!Number.isFinite(parse('payment',v.quote)))return null;
 const data={...v,payment:quoted?parse('payment',v.quote):r.payment,delayed:v.delayed?1:0,residual:r.residual,cap:r.cap};
 const values=Object.fromEntries(keys.map(k=>[k,Number((+data[k]).toFixed(precision(k)))]));
 if(!validValues(values))return null;
 return {values,vehicle:[car.year,car.make,car.model,car.trim].filter(Boolean).join(' '),
  name:String(deal.name||'Current deal'),tax:v.taxMode,example:!!deal.isExample,quoted,
  quoteGap:quoted?(cents(values.payment)-cents(r.payment))/100:0};
}
function validValues(values){
 return values&&keys.every(k=>Number.isFinite(values[k])&&Number.isFinite(parse(k,values[k])));
}
function totals(data){
 const {due,payment,term,delayed,trade,disposition}=data;
 if(![due,payment,term,delayed].every(Number.isFinite))return {};
 const remaining=term-1+delayed;
 const cash=cents(due)+remaining*cents(payment);
 const cost=[trade,disposition].every(Number.isFinite)?(cash+Math.max(0,cents(trade))+cents(disposition))/100:null;
 return {cash:cash/100,cost,remaining};
}
function delta(a,b){return b==null?null:(cents(b)-cents(a))/100}
function movement(n){return n===0?'No change':usd(Math.abs(n))+(n>0?' more':' less')}

export function signReview(pin,entries){
 const before=pin.values,actual={},invalid=[],missing=[],changed=[];
 for(const k of keys){
  const value=parse(k,entries[k]);
  if(value===null)missing.push(k);
  else if(!Number.isFinite(value))invalid.push(k);
  else {
   actual[k]=value;
   if(value!==before[k])changed.push(k);
  }
 }
 const offer=totals(before),contract=totals(actual);
 const cashDelta=delta(offer.cash,contract.cash),costDelta=delta(offer.cost,contract.cost);
 const changedAny=(...fields)=>fields.some(k=>changed.includes(k));
 const warnings=[];
 if(changedAny('term','miles'))warnings.push('The length or miles changed. Compare the same months and mileage before judging the price.');
 if(actual.miles<before.miles&&actual.term&&actual.perMile>0){
  const excess=Math.round((before.miles-actual.miles)*actual.term/12);
  warnings.push('Driving the pinned '+fmt('miles',before.miles)+' on the new terms could add '+usd(excess*actual.perMile)+' for '+excess.toLocaleString('en-US')+' excess miles. This estimate is separate from the totals.');
 }
 if(actual.delayed===0&&actual.payment>actual.due)warnings.push('Cash at signing is below one payment. Check how the first payment is covered and how many remain.');
 if(actual.payment<before.payment&&(costDelta??cashDelta??0)>0)warnings.push('The monthly bill fell, but the total rose. Check upfront charges, trade equity, the return fee and extra months.');
 if(actual.trade<0)warnings.push('Check that any previous loan shortfall is included once in the payments.');
 const asks=[];
 if(changed.length){
  const changes=changed.map(k=>labels[k]+' changed from '+fmt(k,before[k])+' to '+fmt(k,actual[k])+'.').join(' ');
  asks.push('Could we review the differences between my figures and the contract? '+changes);
  if(costDelta)asks.push('I calculate '+movement(costDelta)+' including positive trade equity and the return fee.');
  if(changedAny('term','miles','perMile'))asks.push('Can you quote the original '+before.term+' months and '+fmt('miles',before.miles)+' with '+fmt('perMile',before.perMile)+' for excess miles?');
  if(changedAny('mf','residual'))asks.push('Please show the lender’s base money factor and residual for this term and mileage.');
  if(changedAny('fees','financedFees','maintenance','disposition','cap','price','rebates'))asks.push('Please itemize fees, rebates and add-ons and remove any extras I didn’t request.');
  if(changedAny('trade'))asks.push('Can you show the trade allowance and payoff separately?');
  if(changedAny('payment','due','delayed'))asks.push('Please show what is due today including tax and how many payments remain.');
  if(pin.tax==='none'&&!pin.quoted)asks.push('I used pre-tax figures. Please separate out the tax.');
 }else{
  asks.push('Can you confirm the VIN, cash due, payment schedule, tax and every optional product in writing before I sign?');
 }
 const open=[...invalid,...missing];
 if(open.length)asks.push('I still need to check '+open.slice(0,4).map(k=>labels[k].toLowerCase()).join(', ')+(open.length>4?' and the other open items':'')+'.');
 asks.push('Please send the final itemized worksheet and contract for review.');
 return {actual,offer,contract,changed,invalid,missing,cashDelta,costDelta,warnings,question:asks.join(' ')};
}

const button=(key,text,style='textbtn')=>'<button type="button" class="'+style+'" data-sign-action="'+key+'">'+text+'</button>';
const row=(a,b,strong=false)=>'<div class="row'+(strong?' strong':'')+'"><span>'+a+'</span><b>'+b+'</b></div>';
function field(k,before){
 const label=labels[k],tag='aria-label="Contract '+label.toLowerCase()+'" data-sign-value="'+k+'" aria-describedby="sign-delta-'+k+'"';
 const mode=k==='trade'?'text':precision(k)?'decimal':'numeric';
 const prefix=['term','miles','mf'].includes(k)?'':'<span>$</span>';
 const control=k==='delayed'?'<select '+tag+'><option value="">Choose</option><option value="0">At signing</option><option value="1">In month 1</option></select>':
  '<span class="numberbox">'+prefix+'<input '+tag+' autocomplete="off" inputmode="'+mode+'" maxlength="24" placeholder="Enter"></span>';
 return '<div class="sign-field"><label>'+label+control+'</label>'+
  '<button type="button" class="textbtn" data-sign-match="'+k+'" aria-label="Confirm '+label.toLowerCase()+' matches '+fmt(k,before)+'">Same · '+fmt(k,before)+'</button>'+
  '<div class="sign-delta sub" id="sign-delta-'+k+'"></div></div>';
}

export function mountSignCheck(root,{state,saved=[],copy}){
 const picks=[];
 for(const [index,deal] of [state,...saved].entries()){
  const offer=signSnapshot(deal);
  if(!offer)continue;
  if(!index)offer.name='Current dashboard';
  const quoted=Number.isFinite(parse('payment',deal.v.quote))&&signSnapshot(deal,true);
  if(quoted&&quoted.quoteGap)picks.push({...quoted,name:offer.name});
  picks.push(offer);
 }
 let pin=null,entries={},note='';
 try{
  const old=JSON.parse(localStorage.getItem(storageKey));
  if(validValues(old?.pin?.values)&&Object.hasOwn(taxText,old.pin.tax)&&Number.isFinite(old.pin.time)){
   pin=old.pin;
   for(const k of keys){
    const n=parse(k,old.entries?.[k]);
    if(Number.isFinite(n))entries[k]=n;
   }
  }
 }catch{note='Browser storage is unavailable. Keep this check open.'}
 const q=s=>root.querySelector(s);
 function persist(){
  try{
   if(!pin)localStorage.removeItem(storageKey);
   else localStorage.setItem(storageKey,JSON.stringify({pin,entries}));
   note='';
  }catch{note='Could not update this browser’s saved check. Keep this window open.'}
  q('[data-sign-storage]').textContent=note;
  q('[data-sign-storage]').hidden=!note;
 }
 const source=p=>p.quoted?'Dealer payment':'Calculated payment';
 const summary=p=>'<p class="note"><b>'+esc(p.vehicle)+'</b><br>'+esc(p.name)+' · '+source(p)+' · '+(p.quoted?'Verify tax basis':esc(taxText[p.tax]))+'</p>'+
  '<div class="row"><span>'+fmt('term',p.values.term)+' · '+fmt('miles',p.values.miles)+'</span><b>'+usd(p.values.payment)+'/mo</b></div>'+
  row('Cash at signing',usd(p.values.due))+
  (p.example?'<p class="caution">Example figures. Pin your written terms for a real check.</p>':'')+
  (p.quoteGap?'<p class="caution">The dealer payment differs from the model by '+usd(Math.abs(p.quoteGap))+'. Confirm tax and fees. Other figures, including adjusted cost, come from the model.</p>':'');
 function render(){
  const picker=picks.length?'<label>Offer to pin<select data-sign-pick>'+picks.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+' · '+usd(p.values.payment)+' · '+source(p)+'</option>').join('')+'</select></label>'+
   '<div data-sign-preview>'+summary(picks[0])+'</div>'+button('pin',pin?'Replace pin & clear entries':'Pin this offer','primary'):
   '<p class="note">Check your dashboard figures or open a valid saved deal first.</p>';
  let html='<p class="caution" data-sign-storage role="status" '+(note?'':'hidden')+'>'+esc(note)+'</p>';
  if(!pin){
   html+='<p class="note">Pin a copy of an offer. Enter the contract figures to catch changes before signing. The pin and the numbers you check stay in this browser.</p>'+picker;
  }else{
   html+='<div class="small">Pinned '+esc(new Date(pin.time).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}))+'</div>'+summary(pin)+
    '<details><summary>Change or remove pin</summary>'+picker+'<div class="actions">'+button('forget','Remove pin & entries')+'</div></details>'+
    '<p class="note"><b>Check the same VIN and tax basis.</b> Enter each contract figure or tap <b>Same</b> if it matches the amount shown. Blank fields stay open.</p>'+
    '<p class="small">Include cash already paid toward signing. Exclude refundable deposits, rebates and trade from cash. Use a minus sign for negative equity.</p>'+
    '<div class="pair">'+keys.slice(0,8).map(k=>field(k,pin.values[k])).join('')+'</div>'+
    '<div data-sign-totals aria-live="polite"></div>'+
    '<details><summary data-sign-extra>Price, fees &amp; rate</summary><p class="note">Use the price before rebates. Adjusted cap cost is the amount financed. Enter a decimal like 0.00246 for the money factor. Ask for missing details.</p>'+
    '<div class="pair">'+keys.slice(8).map(k=>field(k,pin.values[k])).join('')+'</div></details>'+
    '<div class="end-ask"><b>Before you sign</b><p data-sign-script></p>'+button('copy','Copy question')+'</div>'+
    '<p class="small">Check the purchase option, early exit terms and wear rules separately. This compares only the figures you confirm. Entries stay in this browser.</p>';
  }
  root.innerHTML='<div class="sign-check">'+html+'</div>';
  if(pin){
   for(const k of keys)q('[data-sign-value="'+k+'"]').value=inputText(k,entries[k]??'');
   update();
  }
 }
 function update(){
  const raw=Object.fromEntries(keys.map(k=>[k,q('[data-sign-value="'+k+'"]').value]));
  const r=signReview(pin,raw);
  entries=r.actual;
  for(const k of keys){
   const field=q('[data-sign-value="'+k+'"]'),status=q('#sign-delta-'+k);
   const bad=r.invalid.includes(k),changed=r.changed.includes(k);
   field.setAttribute('aria-invalid',String(bad));
   status.textContent=bad?(k==='term'?'Use 2–120 months':k==='mf'?'Use a decimal':'Check number'):
    changed?(k==='delayed'?'Timing changed':(entries[k]>pin.values[k]?'+':'−')+fmt(k,Math.abs(entries[k]-pin.values[k]))):
    r.missing.includes(k)?'Unchecked':'Matches';
   status.style.color=bad||changed?'#934106':r.missing.includes(k)?'':'#006c5b';
  }
  q('[data-sign-extra]').textContent='Price, fees & rate · '+keys.slice(8).filter(k=>Object.hasOwn(entries,k)).length+'/8';
  const {offer,contract}=r;
  let text=row(Object.keys(entries).length+'/'+keys.length+' checked',r.changed.length+' changed',true);
  if(r.invalid.length)text+='<p class="caution">Check '+r.invalid.map(k=>labels[k].toLowerCase()).join(', ')+'.</p>';
  if(r.cashDelta==null)text+='<p class="note">Confirm payment, signing cash, months and first payment timing for the full payment total.</p>';
  else{
   text+=row('Pinned cash total',usd(offer.cash))+row('Contract cash total',usd(contract.cash))+row('Cash difference',movement(r.cashDelta),true)+
    '<p class="small">Signing cash plus '+contract.remaining+' remaining payments. Fees included in those amounts count once.</p>';
   if(r.costDelta!=null)text+=row('Pinned cost through return',usd(offer.cost))+row('Contract cost through return',usd(contract.cost))+row('Difference through return',movement(r.costDelta),true)+
    '<p class="small">Adds positive trade equity and the return fee. Excludes additional mileage, wear, a buyout and the time value of money.</p>';
   else text+='<p class="note">Confirm net trade equity and return fee for the cost through return. Enter zero only if verified.</p>';
  }
  q('[data-sign-totals]').innerHTML=text+r.warnings.map(w=>'<p class="caution">'+esc(w)+'</p>').join('');
  q('[data-sign-script]').textContent=r.question;
 }
 root.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const action=b.dataset.signAction,k=b.dataset.signMatch;
  if(action==='pin'||action==='forget'){
   pin=action==='pin'?{...picks[+q('[data-sign-pick]').value],time:Date.now()}:null;
   entries={};persist();render();
  }else if(k&&Object.hasOwn(labels,k)){
   q('[data-sign-value="'+k+'"]').value=inputText(k,pin.values[k]);
   update();persist();
  }else if(action==='copy')copy(q('[data-sign-script]'),b);
 };
 root.oninput=e=>{
  if(e.target.hasAttribute('data-sign-value')&&e.target.tagName==='INPUT'){update();persist()}
 };
 root.onchange=e=>{
  if(e.target.hasAttribute('data-sign-pick'))q('[data-sign-preview]').innerHTML=summary(picks[+e.target.value]);
  else if(e.target.hasAttribute('data-sign-value')&&e.target.tagName==='SELECT'){update();persist()}
 };
 render();
}
