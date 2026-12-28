import {model,budgetPrice,round} from './consumer.mjs';
import {exitValue} from './end-value.mjs';

const df=(rate,t)=>(1+rate/100)**(-t/12);
// Compare scheduled cash alone when the ad does not disclose trade or return costs.
export function cashOffer({term,due,payment,delayed=false},rate){
 // Rank offers on a common month-start basis. Discount actual cash flows
 // on their own dates and preserve each offer's schedule for the dashboard.
 let startWeight=0;
 for(let j=0;j<term;j++)startWeight+=df(rate,j);
 const weight=delayed?startWeight-1+df(rate,term):startWeight;
 const extra=+due-(delayed?0:payment);
 const pv=extra+payment*weight;
 return {pv,equivalent:pv/weight,extra,weight,startWeight,startEquivalent:pv/startWeight};
}
export function monthlyImpact(v,r){
 const months=+v.term;
 const {weight,startWeight,extra}=cashOffer({term:months,due:v.due,payment:r.payment,delayed:!!v.delayed},v.rate);
 const signing=round(extra),trade=Math.max(+v.trade,0);
 return {signing,weight,trade,signingPer:signing/weight,tradePer:trade/weight,
  endPer:r.end*df(v.rate,months)/weight,equivalent:r.customer.npv/weight,
  startSigningPer:signing/startWeight,startEquivalent:r.customer.npv/startWeight};
}
export function noCashDown(v,r){
 if(!r.valid||!r.down)return null;
 const alt={...v,due:r.minimumDue,quote:''},q=model(alt);
 if(!q.valid||q.down!==0)return null;
 return {alt,q,freed:round(v.due-alt.due),delta:round(q.payment-r.payment),pv:r.customer.npv-q.customer.npv};
}
export function concession(v,r,{mf,due,target}){
 if(!r.valid||![mf,due,target].every(Number.isFinite)||mf<0||mf>.1||due<0||target<=0)return null;
 // Keep the same discount rate on both sides when testing different money factors.
 const alt={...v,mf,due,quote:'',rateLinked:false};
 const cap=budgetPrice(alt,target);
 const count=+v.term-1+Number(!!v.delayed),w=monthlyImpact(v,r).weight-(v.delayed?0:1);
 const economicLimit=Math.floor((r.payment+(v.due-due)/w)*100+1e-6)/100;
 const pvPrice=budgetPrice(alt,economicLimit);
 if(cap==null||pvPrice==null)return null;
 const price=Math.min(cap,pvPrice,+v.price);
 const q=model({...alt,price});
 if(!q.valid)return null;
 const rateOnly=model({...v,mf});
 return {alt:{...alt,price},q,cap,pvPrice,cut:round(v.price-price),rateCost:rateOnly.valid?round((rateOnly.payment-r.payment)*count):null,save:r.customer.npv-q.customer.npv};
}
// Present value per dollar financed. At the ownership horizon, settle the unpaid
// balance in addition to the regular payments made so far.
export function loanPV(apr,months,start,horizon,discount){
 const i=apr/1200,payment=i?i/(-Math.expm1(-months*Math.log1p(i))):1/months;
 const paid=Math.min(months,horizon-start);
 let balance=1,pv=0;
 for(let n=1;n<=paid;n++){
  balance=balance*(1+i)-payment;
  pv+=payment*df(discount,start+n);
 }
 balance=paid===months?0:Math.max(0,balance);
 return {pv:pv+balance*df(discount,horizon),balance,payment};
}
export function purchasePaths(v,r,{early,horizon,apr,laterApr,months,payoff,atEnd}){
 if(!r.valid||v.noBuy||![early,horizon,months].every(Number.isInteger)||early<1||early>=v.term||horizon<v.term||horizon>360||months<1||months>120||
 ![apr,laterApr].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||!Number.isFinite(atEnd)||atEnd<=0||atEnd>1e8||(payoff!=null&&(!Number.isFinite(payoff)||payoff<=0||payoff>1e8)))return null;
 const first=Number(!!v.delayed);
 const earlyLoan=loanPV(apr,months,early,horizon,v.rate);
 const lateLoan=loanPV(laterApr,months,+v.term,horizon,v.rate);
 let common=+v.due+Math.max(+v.trade,0),remaining=0;
 for(let i=1-first;i<v.term;i++){
  const pv=r.payment*df(v.rate,i+first);
  if(i<early)common+=pv;else remaining+=pv;
 }
 const lateCost=common+remaining+atEnd*lateLoan.pv;
 const earlyCost=payoff==null?null:common+payoff*earlyLoan.pv;
 return {common,remaining,earlyLoan,lateLoan,lateCost,earlyCost,threshold:(lateCost-common)/earlyLoan.pv,save:earlyCost==null?null:lateCost-earlyCost};
}

// Compare equal-term secured loans on the same purchase date. Discounts or fees
// that depend on the lender are part of the respective financed amount.
export function compareLoans({amount,bank,store,months,discount,extras=0,credit=0}){
 if(![amount,bank,store,months,discount,extras,credit].every(Number.isFinite)||
  !Number.isInteger(months)||months<1||months>120||Math.min(bank,store,discount,extras,credit)<0||
  bank>100||store>100||discount>1000||Math.max(amount,credit,extras)>1e8||amount<=0||amount+extras<=credit)return null;
 function quote(apr,principal){
  const u=loanPV(apr,months,0,months,discount),bill=u.payment*principal;
  return {principal,bill,total:bill*months,pv:u.pv*principal,interest:bill*months-principal};
 }
 const direct=quote(bank,amount),dealer=quote(store,amount+extras-credit);
 const required=Math.max(0,Math.ceil((amount+extras-direct.pv/loanPV(store,months,0,months,discount).pv)*100-1e-6)/100);
 return {direct,dealer,required,saving:direct.pv-dealer.pv};
}
export function mountStrategy({root,v,usd,cash,esc,link,btn,row,comparePlan,savePlan,copy}){
 const get=id=>root.querySelector('#'+id);
 const field=(k,t,prefix='$',val='')=>`<label>${t}<span class="numberbox">${prefix?'<span>'+prefix+'</span>':''}<input id="plan-${k}" inputmode="decimal" aria-label="${t}" value="${val}" autocomplete="off"></span></label>`;
 const box=k=>get('plan-'+k);
 const read=(k,fallback)=>{const t=box(k).value.trim();return t?Number(t.replace(/[, $%]/g,'')||NaN):fallback};
 const money=(label,val,b=false)=>row(label,usd(val),b);
 root.innerHTML=`<div class="heading"><h2>Payment strategy</h2>${btn('goWater','Dealer profit','textbtn')}</div>
 <div id="monthlyImpact"></div>
 <details id="swap"><summary>Trade a higher rate for a lower price</summary>
 <p class="note">Enter the proposed rate, your total signing budget and the monthly bill you want. We’ll solve for a price that also protects your current present-value cost.</p>
 <div class="pair">${field('mf','Proposed factor','')+field('due','Target cash due')+field('target','Monthly ceiling')}</div>
 <p class="note">Blank targets match the current deal. The suggested factor adds 0.00040 for a stress test only. Actual lender terms vary.</p>
 <div id="swapOutput"></div>
 </details>
 <details id="longPlan"><summary>Buy early or wait until lease end?</summary>
 <p class="note">Your lease rate generally stays fixed. An early buyout replaces the lease with a purchase. Ask for an all-in payoff after the chosen number of payments, including any unearned rent credit, tax and fees. Confirm that the lender permits it. Do not use the residual as today’s payoff.</p>
 <div class="pair">${field('early','Payments made','')+field('payoff','Early payoff, all-in')+field('end','All-in price at maturity')+field('hold','Months keeping car','')+field('apr','Buyout loan APR (%)','',11.16)+field('later','Later loan APR (%)','')+field('months','Loan months','',60)}</div>
 <p class="note">Count months from lease signing. The ${link('https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P1019VPM.TXT','EPA first-owner assumption')} of eight years is a planning example across vehicles. Enter your own horizon. We use the ${link('https://www.experian.com/blogs/insights/vehicle-financing-trends-continue-to-emphasize-the-growing-focus-on-affordability-and-savings/','Experian Q3 2026 used-loan average')} of 11.16%. These are used-car loans across credit tiers. Replace the example with a preapproval. Later APR defaults to the same rate.</p>
 <label>Try a used-car loan rate<select id="finBench"><option value="">Choose an example</option><option value="6.36">Super prime · 6.36%</option><option value="8.85">Prime · 8.85%</option><option value="13.95">Near prime · 13.95%</option><option value="19.04">Subprime · 19.04%</option><option value="21.54">Deep subprime · 21.54%</option><option value="11.16">All borrowers · 11.16%</option></select></label>
 <p class="small">${link('https://www.bankrate.com/loans/auto-loans/average-car-loan-interest-rates-by-credit-score/','Experian Q3 2026 via Bankrate')} · U.S. averages for sensitivity testing. Buyout offers depend on eligibility.</p>
 <div id="loanOutput"></div>
 <p class="note">Both paths end with the same vehicle, so its resale value cancels. Includes cash paid and any remaining loan balance settled at the horizon. Assumes the full purchase price is financed, no prepayment penalty, and no return charges on purchase.</p>
 <p class="small">${link('https://www.chase.com/personal/auto/education/leasing/can-you-refinance-a-car-lease','Lease buyouts')} · ${link('https://owners.kia.com/us/en/finance.html?page=fina','Kia Finance')} · ${link('https://comptroller.texas.gov/taxes/publications/96-254/leases.php','Texas lease buyout tax')} · ${link('https://www.federalreserve.gov/pubs/leasing/resource/different/early.htm','Early termination')}</p>
 </details>
 <details id="loanShop"><summary>Compare dealer and bank financing</summary>
 <p class="note">For a purchase or buyout, bring a preapproval and ask the dealer to beat it. A manufacturer may subsidize a rate. A dealer may also add a markup. Compare written offers with the same down payment, term and vehicle.</p>
 <div class="pair">${field('bank','Bank or credit union APR (%)','')+field('store','Dealer APR (%)','')+field('amount','Amount to finance')+field('duration','Loan term in months','',60)+field('extras','Extra dealer costs')+field('credit','Dealer discount')}</div>
 <p class="small">Use the bank offer’s financed amount after tax and down payment. Blank uses your lease-end purchase price plus entered charges. Include only financed differences here, such as added fees, lost rebates or discounts tied to dealer financing.</p>
 <div id="shoppingResults" aria-live="polite"></div>
 <p class="small">${link('https://www.consumerfinance.gov/ask-cfpb/what-is-the-difference-between-dealer-arranged-and-bank-financing-en-759/','CFPB · Dealer financing')} · ${link('https://www.consumerfinance.gov/ask-cfpb/how-do-i-qualify-for-an-advertised-0-auto-financing-en-781/','Manufacturer promotions')}</p>
 </details>`;
 let r,trade,noDown;
 function swap(){
  if(!r?.valid)return;
  const mf=read('mf',Number((+v.mf+.0004).toFixed(6))),due=read('due',+v.due),target=read('target',r.payment);
  trade=concession(v,r,{mf,due,target});
  const el=get('swapOutput');
  if(!trade){el.innerHTML='<p class="caution">This combination doesn’t fit. Check the signing fees, first payment, factor and target.</p>';return}
  const {q,alt,rateCost,save,cut,cap,pvPrice}=trade;
  const script=`With a ${mf.toFixed(6).replace(/0$/,'')} factor, can you do ${usd(alt.price)} before rebates, ${usd(due)} total at signing and ${usd(q.payment)} per month ${v.taxMode==='monthly'?'with tax':v.taxMode==='upfront'?'with tax paid upfront':'before tax'}? Please keep the ${v.term} months, ${(+v.miles).toLocaleString('en-US')} miles a year, rebates and fees unchanged.`;
  el.innerHTML=`<div class="net-strip"><span>Target selling price<small>${usd(cut)} below current price</small></span><b>${usd(alt.price)}</b></div>
   ${rateCost==null?'':money('Rate change alone, full lease',rateCost)}
   ${money('Price ceiling for monthly bill',cap)+money('Price ceiling for same PV cost',pvPrice)+money('New monthly bill',q.payment)+money('New effective monthly',q.perMonth)+money('Savings in today’s dollars',save,true)}
   <p class="note">Uses the same ${(+v.rate).toFixed(2)}% discount rate on both quotes and assumes the full term. Confirm that a rate change keeps the same incentives. Never count on refinancing to hit this target.</p>
   <div class="end-ask"><b>What to ask</b><p id="swapAsk">${esc(script)}</p>${btn('copySwap','Copy question','textbtn')}</div><div class="actions">${btn('compareSwap','Compare both','secondary')+btn('saveSwap','Save comparable','textbtn')}</div>`;
 }
 function loans(){
  if(!r?.valid)return;
  const a=exitValue(v,r),el=get('loanOutput');
  if(!a?.canBuy||a.error){el.innerHTML='<p class="caution">Check that your lease allows a buyout and review the end-of-lease inputs.</p>';return}
  box('end').placeholder=usd(a.cost);
  const early=read('early',Math.min(12,v.term-1)),horizon=read('hold',Math.max(96,v.term)),payoff=read('payoff',null),apr=read('apr',NaN),laterApr=read('later',apr),months=read('months',NaN),atEnd=read('end',a.cost);
  const path=purchasePaths(v,r,{early,horizon,payoff,apr,laterApr,months,atEnd});
  if(!path){el.innerHTML='<p class="caution">Choose a buyout before lease end, a holding period at least as long as the lease, positive loan months and valid prices and APRs.</p>';return}
  const {threshold,earlyCost,lateCost,earlyLoan,lateLoan,save}=path;
  el.innerHTML=`<div class="net-strip"><span>Break-even early payoff<small>After ${early} lease payments</small></span><b>${usd(threshold)}</b></div>
   <p class="note">${box('end').value.trim()?'Using your all-in maturity price.':'Maturity price uses the buyout or residual plus entered taxes and purchase fee. Blank fees and tax count as zero.'} In Texas an operating lease buyout is generally a new taxable sale. Include tax in both prices.</p>
   ${money('Wait and buy · PV',lateCost)}
   ${payoff==null?'<p class="note">Get a dated payoff below the break-even amount for buying early to cost less under these assumptions.</p>':
     money('Buy early · PV',earlyCost)+money('Early loan payment',earlyLoan.payment*payoff)+money('Later loan payment',lateLoan.payment*atEnd)+money('Early loan left at month '+horizon,earlyLoan.balance*payoff)+money('Later loan left at month '+horizon,lateLoan.balance*atEnd)+money(save>=0?'Buying early saves today':'Waiting saves today',Math.abs(save),true)}`;
 }
 function shop(){
  if(!r?.valid)return;
  const a=exitValue(v,r),el=get('shoppingResults'),base=a?.canBuy&&!a.error?a.cost:null;
  box('amount').placeholder=base?usd(base):'Required';
  const bank=read('bank',null),store=read('store',null),months=read('duration',60),credit=read('credit',0);
  if(bank==null||store==null){el.innerHTML='<p class="note">Enter both APRs to see how much of a discount would offset a higher rate.</p>';return}
  const q=compareLoans({bank,store,months,credit,extras:read('extras',0),amount:read('amount',base),discount:+v.rate});
  if(!q){el.innerHTML='<p class="caution">Check both rates, net loan amounts and the term (1–120 months).</p>';return}
  const {direct,dealer,saving,required}=q;
  const line=(label,k)=>`<tr><td>${label}</td><td>${usd(direct[k])}</td><td>${usd(dealer[k])}</td></tr>`;
  el.innerHTML=`<div class="net-strip"><span>${Math.abs(saving)<.005?'Same present cost':saving>0?'Dealer loan saves':'Bank loan saves'}<small>In dollars at the time of purchase</small></span><b>${usd(Math.abs(saving))}</b></div>
  <div class="scroller"><table><thead><tr><th>Loan</th><th>Bank</th><th>Dealer</th></tr></thead><tbody>${line('Financed','principal')+line('Monthly','bill')+line('Interest','interest')+line('Total paid','total')+line('Present value','pv')}</tbody></table></div>
  <p class="note">${required?'The dealer needs a total discount of '+usd(required)+' to match or beat the bank. '+(credit<required?'That’s '+usd(required-credit)+' more than entered.':'Your discount meets that threshold.'):'The dealer can match or beat the bank without another discount.'} Assumes fixed monthly payments through maturity at the stated rates, with ${(+v.rate).toFixed(2)}% annual discounting. Check for upfront fees separately.</p>`;
 }
 function update(result){
  r=result;
  const el=get('monthlyImpact');
  if(!r.valid){el.innerHTML='<p class="note">Correct lease terms to see payment strategy.</p>';get('shoppingResults').innerHTML=get('loanOutput').innerHTML=get('swapOutput').innerHTML='';trade=null;return}
  const x=monthlyImpact(v,r);
  noDown=noCashDown(v,r);
  el.innerHTML=`<div class="insightPair"><div><span>Monthly bill</span><b>${usd(r.payment)}</b><small>Regular payment</small></div><div><span>Effective monthly</span><b>${usd(r.perMonth)}</b><small>All in ÷ ${v.term} months</small></div></div>
   <p class="note">Of ${usd(v.due)} due at signing, ${usd(x.signing)} is extra cash beyond the payment schedule. That adds <b>${usd(x.signing/v.term)}/mo</b> when spread evenly.</p>
   ${money('PV of extra signing cash',x.signing)}
   ${money('Monthly equivalent of that cash',x.signingPer)}
   ${x.trade?money('Trade equity per month',x.tradePer):''}${r.end?money('Return fees per month',x.endPer):''}
   ${money('PV equivalent per month',x.equivalent,true)}
   <p class="small">Equal payments with the same present value at ${(+v.rate).toFixed(2)}% annually. The first payment counts once. Trade and return costs are included when entered.</p>
   ${noDown?`<details class="downTest"><summary>What if I put no cash down?</summary>
   <p class="note">Keep <b>${usd(noDown.freed)}</b> today and pay <b>${usd(noDown.q.payment)}/mo</b> instead. That raises the bill by ${usd(noDown.delta)}/mo.</p>
   ${money('Still due at signing',noDown.alt.due)+money('Effective monthly',noDown.q.perMonth)+money(Math.abs(noDown.pv)<.005?'Same present cost':noDown.pv>0?'Present value saved':'Extra cost in today’s dollars',Math.abs(noDown.pv),true)}
   <p class="small">Keeps required signing charges and the same trade, rebates and lease terms. The extra signing cash above includes fees. Only ${usd(r.down)} reduces the financed amount.</p>
   ${btn('compareDown','Compare with no cash down','textbtn')}</details>`:'<p class="small">No cash down payment is reducing this lease.</p>'}`;
  for(const [k,value] of Object.entries({mf:(+v.mf+.0004).toFixed(6).replace(/0$/,''),due:usd(v.due),target:usd(r.payment),early:Math.min(12,v.term-1),hold:Math.max(96,v.term),later:'Same APR'}))box(k).placeholder=value;
  if(get('swap').open)swap();
  if(get('longPlan').open)loans();
  if(get('loanShop').open)shop();
 }
 root.oninput=e=>{
  if(e.target.closest('#swap'))swap();
  else if(e.target.closest('#loanShop'))shop();
  else {if(e.target===box('apr'))get('finBench').value='';loans()}
 };
 get('finBench').onchange=e=>{if(e.target.value){box('apr').value=e.target.value;loans()}};
 get('loanShop').ontoggle=shop;
 get('longPlan').ontoggle=loans;get('swap').ontoggle=swap;
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.do==='compareDown'&&noDown&&r.valid)comparePlan(noDown.alt,'No cash down');
  if(b.dataset.do==='saveSwap'&&trade)savePlan(trade.alt);
  if(b.dataset.do==='compareSwap'&&trade)comparePlan(trade.alt);
  if(b.dataset.do==='copySwap')copy(get('swapAsk'),b)};
 return {update};
}
