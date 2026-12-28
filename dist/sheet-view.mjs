import {parseWorksheet} from './worksheet-parser.mjs';
import {review,reconstruct} from './worksheet.mjs';
import {present} from './end-value.mjs';

const core={term:'Lease term (months)',cap:'Adjusted cap cost',residual:'Residual in dollars',totalRent:'Total rent charge',pretax:'Base payment / mo',base:'Lender base factor'};
const extra={msrp:'MSRP',price:'Price before rebates',grossCap:'Gross cap cost',res:'Residual (%)',quote:'Total payment / mo',monthlyTax:'Monthly tax ($)',mf:'Stated money factor',due:'Cash at signing',miles:'Annual miles',rebates:'Customer rebates',trade:'Net trade equity',disposition:'Return fee',buyFee:'Purchase fee'};
const labels={...core,...extra},noCurrency=['term','base','res','mf','miles'];
const factor=n=>n.toFixed(6).replace(/0$/,'');
const key='leasedial-sheet-checks-v1';
export function showWorksheet({car,v,r,stat,esc,usd,row,btn,ico,dialog,load,copy,read,persist,toast,exampleDeal}){
 const q=id=>document.getElementById(id);
 const name=car.year+' '+car.make+' '+car.model+' '+(car.trim||'');
 const inputs=group=>Object.entries(group).map(([k,title])=>`<label>${title}<span class="numberbox">${noCurrency.includes(k)?'':'<span>$</span>'}<input aria-label="${title}" id="sheet-${k}" autocomplete="off" inputmode="${k==='trade'?'text':'decimal'}" placeholder="${({term:'36',base:'Optional',mf:'0.00200',pretax:'Or use rent',totalRent:'Or use base'})[k]||'—'}"></span></label>`).join('');
 dialog('Check a worksheet',`<div id="sheet">
 <p class="small">${esc(name)} · Standard U.S. monthly lease</p>
 <div class="sheet-intro"><h3>Find the rate in the paperwork</h3><p>Paste labeled numbers from a PDF or copy text from a photo. On iPhone, select the numbers and labels in Photos with Live Text. Leave personal details out.</p>
 <textarea id="sheetText" aria-label="Lease worksheet text" spellcheck="false" autocomplete="off" placeholder="Adjusted cap cost $42,500&#10;Residual value $28,000&#10;Lease term 36 months&#10;Total rent charge $4,568.40" maxlength="120000"></textarea>
 <div class="actions">${btn('readSheet','Read numbers','primary')+btn('trySheet','Use dashboard numbers','textbtn')}</div>
 <div class="small" id="parseNote" role="status">Processed on this device. Pasted text is never saved.</div></div>
 <div class="sheet-title"><h3>Check the numbers</h3>${btn('resetSheet','Clear','textbtn')}</div>
 <p class="note">Enter the term, adjusted cost and residual, then <b>either</b> total rent for the whole lease <b>or</b> one payment before tax. If you have both, I’ll check that they agree.</p>
 <div class="pair">${inputs(core)}</div>
 <p class="note">Ask the lender for its unmarked rate on the same vehicle, term, date and credit tier. Only enter that decimal as the base factor if you can verify it.</p>
 <details id="sheetMore"><summary>Other figures from the worksheet</summary><div class="pair">${inputs(extra)}</div><p class="note">Enter monthly tax as a dollar amount. Use negative trade equity if you owe more than the allowance. A residual percentage requires MSRP.</p></details>
 <div id="auditResult" role="status"></div>
 <details id="sheetSaved"><summary id="checkCount">Saved worksheet checks</summary><div id="pastChecks"></div></details>
 </div>`);
 const root=q('sheet'),entry=k=>q('sheet-'+k);
 let saved=read(key,[]),s={},a,rebuilt,script='',selectedName=name;
 const drawSaved=()=>{
  q('checkCount').textContent='Saved worksheet checks ('+saved.length+')';
  q('pastChecks').innerHTML=(saved.map((it,i)=>`<div class="past-check"><span>${esc(it.name)}<small>${esc(it.date)} · ${it.s.term} mo · ${usd(it.s.cap)} adjusted</small></span>${btn('reviewSheet','Open','textbtn','data-index="'+i+'"')+btn('dropSheet','Remove','textbtn','data-index="'+i+'"')}</div>`).join('')||'<p class="note">Save a past lease here to look up its terms during a negotiation. Only numbers, the selected car and the date are saved in this browser.</p>');
 };
 drawSaved();
 function update(){
  s={};
  for(const k of Object.keys(labels)){
   const val=entry(k).value.trim();
   if(val)s[k]=Number(val.replace(/[$%,\s]/g,'').replace('−','-'));
  }
  a=review(s);
  const out=q('auditResult');
  if(a.error){out.innerHTML='<p class="note">'+esc(a.error)+'</p>';return}
  rebuilt=selectedName===name?reconstruct(s,a,car,stat):{reason:'Select '+selectedName+' on the dashboard before loading this saved quote.'};
  const fmt=(label,value,bold=false)=>row(label,usd(value),bold);
  const exact=a.warnings.length===0;
  script=`Can you show me the lender’s base money factor for this ${s.term}-month lease and the factor in your quote? ${a.source==='Stated factor'?'The worksheet lists ':'I calculate about '}${factor(a.factor)}. `;
  if(!exact)script+='Please reconcile the adjusted cost, residual, rent charge, tax and monthly total line by line.';
  else if(a.difference>.5)script+=`Could you use ${factor(s.base)}, or reduce the vehicle price by about ${usd(a.equivalent)} for a similar pre-tax payment? Keep the same term, mileage, cash reduction and rebates.`;
  else script+='Please quote the best price before rebates with the same term, mileage and cash at signing, and itemize all financed extras.';
  if(a.added>0)script+=' Can you itemize the '+usd(a.added)+' added to the vehicle price?';
  const compare=!exact?'':a.difference==null?'<p class="note">The lender’s base rate is unknown. You can check the financing math, but this alone cannot establish a markup.</p>':
   `<div class="audit-gap"><h3>${a.difference>.5?usd(a.difference)+' above base':a.difference<-.5?usd(-a.difference)+' below base':'Close to the base rate'}</h3>
   <p class="note">Across ${s.term} months before tax, at the same adjusted cost and residual. Verify eligibility and any change in incentives.</p>
   ${fmt('Monthly payment at base',a.monthlyAtBase)+fmt('Monthly difference',a.gap)}
   ${a.difference>.5?fmt('Equivalent price cut',a.equivalent,true)+'<p class="small">Two ways to ask for the same payment. Use the base rate or lower the selling price at the quoted rate. This holds the cash down payment fixed.</p>':''}</div>`;
  out.innerHTML=`<div class="insightPair audit-pair"><div><span>${a.source==='Stated factor'?'Stated':'Implied'} money factor</span><b>${factor(a.factor)}</b><small>≈ ${a.annual.toFixed(2)}% annual rate</small></div>
   <div><span>Base payment</span><b>${usd(a.pretax)}</b><small>Per month before tax</small></div></div>
   ${a.warnings.map(w=>'<p class="caution">'+esc(w)+'</p>').join('')}
   ${fmt('Depreciation over term',a.depreciation)+fmt('Rent over term',a.rent)+fmt('Residual',a.residual)}
   ${a.added==null?'':fmt('Gross cost above price, excluding prior debt',a.added)}
   ${a.effective==null?'':fmt('Effective monthly cost before return fees',a.effective,true)+'<p class="small">Includes cash due, positive trade equity and remaining payments. Assumes the first payment is included at signing.</p>'}
   <details><summary>How did you get the rate?</summary><p class="note">${a.source} used. For a standard lease, divide total rent by the number of payments, then divide by adjusted cost plus residual. If only the base payment is provided, subtract depreciation from total pre-tax payments to find rent. Multiplying the factor by 2,400 gives a rough annual comparison. Monthly rounding can affect the last digits.</p><a class="small" href="https://www.federalreserve.gov/pubs/leasing/resource/consider/ongoing_info6.htm" target="_blank" rel="noopener noreferrer">Federal Reserve · Rent charges</a></details>
   ${compare}
   <div class="end-ask"><b>What to say</b><p id="sheetScript">${esc(script)}</p>${btn('copySheet',ico('copy',16)+' Copy question','textbtn')}</div>
   ${rebuilt.reason?'<p class="note">'+esc(rebuilt.reason)+'</p>':`<p class="note">Ready to load for <b>${esc(name)}</b>. The first payment is included. Other upfront fees and taxes total ${usd(rebuilt.v.fees)}. Financed extras total ${usd(rebuilt.v.financedFees)}. Check these figures before replacing the draft. Review the estimated vehicle cost, lot interest and holdback separately. Unverified extra dealer credits start at zero.</p>`}
   <div class="actions">${rebuilt.v?btn('useSheet','Load as my quote','primary'):''}${btn('saveSheet','Save check','secondary')}${btn('justRate','Use factor only','textbtn')}</div>
   <p class="small">Save a check to keep these numbers locally. Applying only the factor changes the current quote’s rate and leaves the other inputs untouched.</p>`;
 }
 function fill(data,note){
  q('sheetText').value='';
  for(const k of Object.keys(labels))entry(k).value=data[k]??'';
  q('parseNote').textContent=note;
  q('sheetMore').open=false;
  update();
 }
 root.oninput=e=>{if(e.target.id.startsWith('sheet-')){update()}};
 root.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const k=b.dataset.do,i=+b.dataset.index;
  if(k==='readSheet'){
   const data=parseWorksheet(q('sheetText').value);
   const count=Object.keys(data).length;
   if(!count){q('parseNote').textContent='No clear matches. Paste labels and amounts together or enter them below.';return}
   selectedName=name;
   fill(data,'Found '+count+' figures. Check each against the original, including Other figures. Unclear values are blank.');
   q('sheetMore').open=Object.keys(extra).some(k=>present(data[k]));
   q('parseNote').scrollIntoView({block:'center'});
  }
  if(k==='trySheet'){
   if(!r.valid){q('parseNote').textContent='Correct the dashboard inputs or enter the numbers below.';return}
   selectedName=name;
   fill({term:v.term,msrp:v.msrp,price:v.price,due:v.delayed?'':v.due,miles:v.miles,quote:r.payment,monthlyTax:r.tax,trade:v.trade,rebates:v.rebates,disposition:v.disposition,cap:r.cap,residual:r.residual,grossCap:r.grossCap,totalRent:r.totalRent,pretax:r.pretax,mf:v.mf},'Using '+(exampleDeal?'illustrative':'current dashboard')+' values. '+(v.delayed?'Cash due omitted because the first payment is deferred. Use the dashboard for this schedule.':'Replace these with your worksheet figures.'));
   q('parseNote').scrollIntoView({block:'center'});
  }
  if(k==='resetSheet'){selectedName=name;fill({},'Enter a fresh quote. Saved checks are unchanged.')}
  if(k==='copySheet')copy(q('sheetScript'),b);
  if(k==='reviewSheet'){
   const it=saved[i];selectedName=it.name;
   fill(it.s,'Saved for '+it.name+' · '+it.date+'. Check the selected vehicle before loading.');
   q('parseNote').scrollIntoView({block:'center'});
  }
  if(k==='saveSheet'||k==='dropSheet'){
   const next=k==='saveSheet'?[{s,name:selectedName,date:new Date().toLocaleDateString('en-US')},...saved]:saved.filter((_,n)=>n!==i);
   if(!persist(key,next)){q('parseNote').textContent='Unable to save in this browser.';return}
   saved=next;drawSaved();
   if(k==='saveSheet'){b.textContent='Saved';b.disabled=true;q('sheetSaved').open=true}
  }
  if(k==='justRate'&&a&&!a.error)load({mf:a.factor},true);
  if(k==='useSheet'&&rebuilt?.v)load(rebuilt.v,false);
 };
 update();
}
