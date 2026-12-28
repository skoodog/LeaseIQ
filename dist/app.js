import {desk} from './desk.mjs';
import {drawBridge} from './waterfall.mjs';
import {linkRate,vsSticker,defaultCar} from './economics.mjs';
import {mountStrategy,monthlyImpact,cashOffer} from './strategy.mjs';
let plan;
import {exitValue} from './end-value.mjs';
import {valuePanel} from './value-panel.mjs';
import {showWorksheet} from './sheet-view.mjs';
let exitPanel,annualMode=false;
import {mountGuide} from './guide.mjs';
import {prepare,rule,assistance,depreciation} from './economics.mjs';
import {adCost,optimize,localDate} from './optimizer.mjs';
import {definitions} from './lease-engine.mjs';
import {model,budgetPrice,counter,searchIndex,example,round} from './consumer.mjs';
import {drawChart} from './chart.js';
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=(n,d=0)=>n==null||!isFinite(n)?'—':(Number(n)||0).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:d,maximumFractionDigits:d});
const usd=n=>cash(n,2),num=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:5}),pct=n=>n==null?'—':n.toFixed(2)+'%',dash='—';
const paths={
 coach:'M20.5 13.5c0 3-2.5 5.5-5.5 5.5H9l-5 3v-5a5.5 5.5 0 0 1-1-3.5V8.7A5.7 5.7 0 0 1 8.7 3h6.1a5.7 5.7 0 0 1 5.7 5.7zM8 10v1m7-1v1m-5 3q1.5 1.2 3 0',
 play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8l6 4-6 4z',
 send:'M12 20V4m-7 7 7-7 7 7',
 map:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',

 print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
 bookmark:'M6 3h12v18l-6-4-6 4z',menu:'M3 6h18M3 12h18M3 18h18',
 car:'M3 11l2.5-6h13l2.5 6v7H3zM3 11h18M6 14h2m8 0h2M5 18v2m14-2v2M2 9l2 1m18-1-2 1',
 info:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 11v6m0-10v.5',
 sliders:'M3 6h4m4 0h10M7 4h4v4H7zM3 12h11m4 0h3M14 10h4v4h-4zM3 18h4m4 0h10M7 16h4v4H7z',
 reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
 tag:'M4 3h8l10 10-9 9L3 12V4zM8 8h.1',
 target:'M22 12a10 10 0 1 1-10-10m6 10a6 6 0 1 1-6-6m0 6 7-7m-2-1 3-3v3h3l-3 3h-3z',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3',receipt:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 9h6m-6 4h6',
 close:'M6 6l12 12M18 6 6 18',compare:'M3 4h7v16H3zM14 4h7v16h-7z',chart:'M3 3v18h18M6 15l4-5 4 2 6-8',check:'M4 13l5 5L20 5',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
const ico=(name,size=18)=>'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
$$('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',ico(e.dataset.icon)));
const link=(url,t)=>'<a rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+esc(t)+'</a>';
const row=(a,b,strong=false)=>'<div class="row'+(strong?' strong':'')+'"><span>'+a+'</span><b>'+b+'</b></div>';
const btn=(a,t,c='secondary',extra='')=>'<button data-do="'+a+'" class="'+c+'" '+extra+'>'+t+'</button>';
const more=(a,s,opened=false)=>'<details '+(opened?'open':'')+'><summary>'+a+'</summary>'+s+'</details>';
const pair=s=>'<div class="pair">'+s+'</div>';
const storeGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
function persist(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
let toastTimer;
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2800)}
function dialog(title,html,wide=false){
 $('dialog').classList.toggle('wide',!!wide);$('dialogtitle').textContent=title;$('dbody').innerHTML=html;
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;
}
const close=()=>$('dialog').close();
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.clientX<$('dialog').getBoundingClientRect().left)close()};
const [prices,photos,retentions,programs,ads,specials,brandData]=await Promise.all(['prices','images','retention','programs','offers','specials','brand-retention'].map(x=>fetch('./'+x+'.json').then(r=>r.json()))).catch(()=>{
 $('status').hidden=false;$('status').textContent='The vehicle data could not load. Please reconnect and refresh.';return [[],[]]});
if(!prices.length)throw Error('No pricing data.');
const catalog=searchIndex(prices,photos),findModel=v=>catalog.find(m=>m.make===v.make&&m.model===v.model&&v.year===m.year);
const fullName=v=>v.year+' '+v.make+' '+v.model;
const flagship=defaultCar(prices);
const isHybrid=c=>c.year===flagship.year&&c.model===flagship.model&&c.trim===flagship.trim&&c.make===flagship.make;
function seed(vehicle){
 const terms=example(vehicle);
 terms.stockAid=0;
 if(isHybrid(vehicle)){
  Object.assign(terms,{miles:10000,driving:10000,res:71,term:36});
  linkRate(terms,.00246);
 }
 return {vehicle,v:terms,isExample:true};
}
const sticker=(price,msrp)=>{
 const d=vsSticker(price,msrp);
 return !d?'—':!d.off?'At MSRP':cash(Math.abs(d.off),Number.isInteger(d.off)?0:2)+' ('+Math.abs(d.percent).toFixed(2)+'%) '+(d.off>0?'under':'over')+' MSRP';
};
const refKia='https://forums.edmunds.com/discussion/comment/6626761#:~:text=2027%20Telluride%20Hybrid%20X%2DLine%20SX%20AWD';
const griffin='https://www.griffinkia.com/offerdetails-Symphony-Meadville-Pennsylvania-2027-Kia-Telluride-Hybrid-X-Line-SX-1985286';
const secURL='https://www.sec.gov/Archives/edgar/data/350698/000162828026068579/an-20260930.htm';
const jdURL='https://www.jdpower.com/business/press-releases/jd-power-globaldata-automotive-forecast-december-2026';
const holdURL='https://www.edmunds.com/car-buying/dealer-holdback/';
const statFor=car=>retentions.find(a=>a.make===car.make&&a.model===car.model&&a.year===car.year) || (brandData[car.make]?.retained?.[1]?{basis:car.make+' brand average',curve:brandData[car.make],resale5:brandData[car.make].retained[5],source:brandData[car.make].source}:null);
const key='leasedial-saved-v3',draft='leasedial-draft-v3';
function initialDraft(){
 const previous=storeGet(draft,null);
 if(!previous||previous.isExample&&!previous.id&&previous.vehicle?.model==='5 Series'&&previous.vehicle?.trim==='530i')return seed(flagship);
 return previous;
}
let saved=storeGet(key,[]),state=initialDraft(),v=state.v,car=state.vehicle,current,vehicleModel;
let mode='cost',perspective='lessor',repaint,settings,editedTarget=false,quoteText='',desired=[],searchQ='',filterMake='',lastDialog='',currentOffer;
function displayValue(k,a){
 if(a===''||a==null)return '';
 if(k==='mf'&&annualMode)return (a*2400).toFixed(3).replace(/0$/,'');
 if(k==='mf'||k==='factor')return Number(a).toFixed(6).replace(/0$/,'');
 return num(a);
}
function field(k,title,prefix='$',suffix='',value=v[k],hint=''){
 return '<label for="f-'+k+'">'+title+'<span class="numberbox">'+(prefix?'<span>'+prefix+'</span>':'')+'<input id="f-'+k+'" data-field="'+k+'" aria-label="'+title+'" inputmode="'+(k==='trade'||k==='tradeGain'?'text':'decimal')+'" autocomplete="off" placeholder="'+(k==='cost'?'Unknown':k==='quote'||k==='factor'||k==='holdbackCash'?'Optional':'0')+'" value="'+displayValue(k,value)+'">'+(suffix?'<span>'+suffix+'</span>':'')+'</span>'+(hint?'<span class="sub">'+hint+'</span>':'')+'</label>';
}
const list=(k,t,options)=>'<label>'+t+'<select data-key="'+k+'">'+options.map(([n,a])=>'<option value="'+n+'" '+(String(v[k])===String(n)?'selected':'')+'>'+a+'</option>').join('')+'</select></label>';
function setfield(k,val){if($('f-'+k))$('f-'+k).value=displayValue(k,val)}
const tick=(k,t,b)=>'<label class="check"><input type="checkbox" id="'+k+'" '+(b?'checked':'')+'>'+t+'</label>';
function fields(){
 v=prepare(v,car,statFor(car),!!state.id);
 state.v=v;
 if(v.estimatedMarket)v.market=depreciation(v).end;
 annualMode=false;
 setupDials();
 exitPanel?.stop();
 exitPanel=valuePanel({root:$('exit'),car,v,brandData,stat:statFor(car),esc,cash,usd,row,field,more,link,btn,tick,ico});
 optPrefs={cushion:0,noCredits:true,allowRemoval:false,programs:[]};

 vehicleModel=findModel(car);
 const photo=vehicleModel?.photo;
 $('hero').style.setProperty('--vehicle',photo?'url(media/'+photo.file+')':'none');
 $('name').textContent=fullName(car);
 $('hero').classList.toggle('other',!photo||photo.file!=='bmw-5-series.jpg');
 $('photo').hidden=!photo;
 if(photo){$('photo').src='media/'+(photo.file==='bmw-5-series.jpg'?'530i.webp':photo.file);$('photo').alt=photo.file==='bmw-5-series.jpg'?'Illustration of a silver BMW 5 Series':photo.description}
 $('fields').innerHTML=pair(
 field('msrp','MSRP')+
 list('term','Lease term',[...new Set([12,18,24,27,30,33,36,39,42,48,54,60,+v.term])].sort((a,b)=>a-b).map(m=>[m,m+' months']))+
 field('res','Residual value','','%',v.res,'<span id="reshelp"></span>')+
 field('miles','Miles per year','','mi')+'<div class="full">'+field('quote','Payment quoted by dealer','$','/mo')+'</div>'
 )+'<div id="quotecheck"></div>'+
 more('Signing, fees &amp; taxes',pair(field('fees','Upfront fees')+field('financedFees','Financed fees')+field('trade','Net trade equity')+field('rebates','Customer rebates'))+
 '<div id="creditNote"></div><p class="note">Enter negative trade equity with a minus sign. Separate cash fees from amounts rolled into the lease.</p>'+
 pair(list('taxMode','Taxes',[['none','Excluded'],['monthly','Monthly rate'],['upfront','Upfront amount']])+
 '<div id="taxMonthly">'+field('taxRate','Tax rate','','%')+'</div><div id="taxUpfront">'+field('upfrontTax','Tax at signing')+'</div>')+
 '<p class="note">Use the tax treatment on your quote. Monthly tax applies to the entire base payment. Tax rules vary by location.</p>'+
 tick('delayed','First payment due in month 1',v.delayed)+
 '<p id="cashnote" class="small"></p>'+btn('mindue','Use minimum due','textbtn'))+
 more('Maintenance &amp; add-ons',pair(field('maintenance','Financed package')+field('serviceCost','Est. dealer cost'))+
 '<p class="note">Enter the full package price and the estimated cost to provide it over the lease. The cost estimate affects dealer profit only.</p><div id="packageeffect"></div>')+
 more('Mileage &amp; lease return',pair(field('driving','Expected mi/year','','mi')+field('perMile','Excess mile fee','$','/mi')+field('disposition','Disposition fee')+field('wear','Expected wear fees')+'<div class="full">'+field('market','Estimated resale at return')+btn('restoreMarket','Use depreciation estimate','textbtn')+'</div>')+
 '<p class="note">The model assumes you return the vehicle. Net resale proceeds affect the lease owner’s profit. Wear, mileage and disposition fees affect your cost.</p>')+
 '<p class="note" id="assumptions"></p>';
 $('dealerFields').innerHTML=field('cost','Vehicle cost before credits')+
 '<div class="actions">'+(car.invoice?btn('invoice','Use trim invoice','textbtn')+btn('average','Use model average','textbtn'):'')+btn('unknown','Cost unknown','textbtn')+'</div>'+
 '<p class="note">Invoice is a benchmark. Holdback, incentives and other credits can change the dealer’s true cost.</p>'+
 more('Interest while the car sits on the lot','<p class="note">Dealers often borrow to buy inventory. This loan is called a floorplan. Interest accumulates until the car sells. It is a dealer cost, separate from your lease.</p>'+pair(field('stockDays','Days on lot','','days')+field('stockApr','Annual floorplan rate','','%')+field('financedShare','Share financed','','%')+field('expenses','Direct expenses'))+'<div id="lotSummary"></div><p class="note">Defaults use '+link(secURL,'AutoNation’s 5.4% rate')+' on new inventory at Sept 30, 2026 and '+link(jdURL,'J.D. Power’s 56 days')+' to sell in December 2026. We assume 100% financed. A specific store can differ. Enter actual lot age if known.</p>'+btn('lotDefaults','Restore benchmarks','textbtn'))+
 more('Holdback &amp; other credits','<p class="note">A manufacturer may pay the dealer back part of the invoice. This is holdback. It can leave room to negotiate even at invoice. Compare actual quotes before relying on it.</p>'+
 list('creditMode','Dealer credit assumptions',[['benchmark','Include holdback and inventory support'],['manual','Exclude both estimates']])+
 '<div id="assumedFields">'+pair(field('holdbackRate','Holdback rate','','%')+field('holdbackCash','Dollar override'))+
 '<p class="note" id="holdbase"></p>'+field('stockAid','Manufacturer inventory support')+
 '<p class="note">Starts at zero on new quotes. '+link(secURL,'AutoNation’s Q3 report')+' implies $531.84 per new sale ($34M ÷ 63,929). Use that only as a what-if. Avoid counting overlapping programs twice.</p>'+btn('testAid','Test $531.84 in support','textbtn')+'</div>'+
 '<p class="note">Enter factory cash or other credits only if they go to the dealer and are separate from customer rebates. Finance reserve is a potential payment from the lender. Ask about the base money factor.</p>'+
 pair(field('incentives','Dealer cash')+field('extraCredit','Other credits')+field('reserve','Finance reserve')+field('feeKept','Fees kept by store')+field('tradeGain','Trade gain or loss'))+
 '<p class="note">Fees kept must already appear in the upfront or financed fees. Enter the dealer’s estimated trade margin separately from your trade equity. Unknown amounts start at zero.</p>'+btn('resetCredits','Reset credits to benchmarks','textbtn')+btn('research','Research &amp; assumptions','textbtn'))+
 '<div id="dealerdata"></div>';
 $('rate').value=v.rate;
 $('rateRef').innerHTML=isHybrid(car)?'<b>Hybrid X-Line SX examples</b> · '+link(griffin,'Griffin Kia, PA')+' implies ≈0.00246 and 71% for 36 months, 10,000 mi/yr. '+link(refKia,'Edmunds, NY')+' reported 0.00249 and 68% for 15,000 mi/yr. December 2026 examples only. Verify your local rate and credit tier. Presets change your allowance and keep expected driving fixed.'+'<details><summary>How the 10k estimate works</summary><p class="note">Griffin’s ad lists a $55,965 adjusted cost, a $40,346 purchase option and 36 payments of $671 before taxes. Using the purchase option as the residual, the rent works out to $8,537. Divide by 36 and by $96,311 (cost plus residual) for ≈0.002462. The residual is about 71% of that car’s $56,825 MSRP. Only the rate and residual percentage carry over to this example. Neither proves the lender’s base rate.</p>'+(ads.some(a=>a.source===griffin&&isCurrent(a,localDate()))?btn('griffinAd','See the $671 ad','textbtn'):'')+'</details><div class="actions">'+btn('kiaTerms','36 mo · 10k miles','secondary')+btn('kiaMore','36 mo · 15k miles','secondary')+'</div>':'Money factors and residuals are examples. Ask for the lender’s rate on this exact term and mileage.';
 plan=mountStrategy({root:$('strategy'),v,usd,cash,esc,link,btn,row,savePlan:alt=>quickSave(alt,'Rate trade-off'),comparePlan:(alt,name='Rate trade-off')=>compare([{...state,name:'Current deal'},{vehicle:car,v:alt,name}]),copy:copyLine});

 settings={target:defaultTarget(),factor:'',budget:'',removePackage:false};
 editedTarget=false;
 $('offields').innerHTML=field('target','Your selling price','$','',settings.target)+field('factor','Lender base factor','','','');
 $('budgetbox').innerHTML=more('Find a price from my monthly budget',field('budget','Maximum monthly payment','$','/mo','')+'<div id="afford"></div>');
 $('offeroptions').innerHTML=tick('removePackage','Remove financed package',false);
 $('slider').value=settings.target;
 update();
}
function defaultTarget(){
 if(+v.price<=0)return 0;
 const midpoint=v.cost!==''&&+v.price>+v.cost?(+v.cost + +v.price)/2:+v.price*.98;
 return Math.max(1,Math.round(midpoint/25)*25)
}
function update(){
 if(v.estimatedMarket&&+v.term>0){v.market=depreciation(v).end;setfield('market',v.market)}
 state.v=v;state.vehicle=car;persist(draft,state);
 $('count').textContent=saved.length?' ('+saved.length+')':'';
 $('trim').textContent=[car.trim,v.term+' months',num(v.miles)+' mi/yr'].filter(Boolean).join('  ·  ');
 $('taxMonthly').hidden=v.taxMode!=='monthly';$('taxUpfront').hidden=v.taxMode!=='upfront';
 $('mfhelp').textContent=v.mf===''?'':annualMode?'MF '+displayValue('factor',v.mf):'≈ '+(v.mf*2400).toFixed(2)+'% annually';
 $('reshelp').textContent=v.res===''?'':cash(v.msrp*v.res/100)+' at return';
 $('assumptions').textContent=(state.isExample?'Example deal. ':'')+'Confirm the money factor, mileage and residual with the lender. Changing the term or mileage keeps the rates you entered.';
 current=model(v);
 const r=current,ok=r.valid;
 $('waterfall').innerHTML=drawBridge(v,r,{cash,usd,row,btn});
 $('rateBinding').innerHTML=v.rateLinked?'Linked to the approximate annual lease rate. Edit to override.':'Custom rate · Changing the money factor relinks it. '+btn('syncRate','Use APR equivalent','textbtn');
 plan.update(r);
 const monthly=ok?monthlyImpact(v,r):null;
 $('mobileprice').innerHTML=ok?'<span>'+usd(r.payment)+' / mo</span><span>'+usd(r.perMonth)+' effective</span>':'Check lease terms';
 $('example').textContent=state.isExample?'Example lease':'Your estimate';
 const metric=(a,b,c,detail='')=>'<div class="metric"><span>'+a+(detail?' <button data-do="'+detail+'" aria-label="About '+a+'">'+ico('info',14)+'</button>':'')+'</span><strong>'+b+'</strong><small>'+c+'</small></div>';
 $('metrics').innerHTML=metric('Monthly payment',ok?usd(r.payment):dash,v.taxMode==='monthly'?'Including monthly tax':v.taxMode==='upfront'?'Tax paid upfront':'Before tax','payment')+
 metric('Effective monthly',ok?usd(r.perMonth):dash,ok?'PV equivalent '+usd(monthly.equivalent):'Including cash due','effective')+
 metric('Due at signing',v.due!==''?usd(v.due):dash,v.delayed?'First payment in month 1':'Includes first payment','signing')+
 metric('Total lease cost',ok?usd(r.allIn):dash,ok?usd(r.customer.npv)+' today':'Check lease inputs','total');
 $('status').hidden=ok;
 $('status').innerHTML=r.errors.map(esc).join(' ')+(r.minimumDue!=null?btn('mindue','Use '+usd(r.minimumDue)+' at signing','textbtn'):'');
 $('quotecheck').innerHTML='';$('termcompare').disabled=!ok;
 if(ok&&v.quote!==''&&+v.quote>=0){
  const diff=round(v.quote-r.payment);
  $('quotecheck').innerHTML='<div class="'+(Math.abs(diff)<.02?'good':'insight')+'">'+(Math.abs(diff)<.02?'The quoted payment matches.':'The quoted payment is '+usd(Math.abs(diff))+' '+(diff>0?'above':'below')+' your estimate. Check included fees, tax, add-ons and the lender’s money factor on the same terms.')+'</div>'
 }
 $('cashnote').textContent=v.delayed?'Only use this for a delayed first installment. The last payment falls at return.':'The first installment comes out of cash due at signing. The rest covers cash fees, upfront tax and down payment.';
 $('creditNote').innerHTML=v.creditUsed?'<p class="note">Includes '+usd(v.creditUsed.amount)+' · '+esc(v.creditUsed.name)+' through '+datestr(v.creditUsed.expires)+'. '+link(v.creditUsed.source,'Check terms')+'</p>':'';
 if(v.creditUsed&&v.creditUsed.expires<localDate()){$('status').hidden=false;$('status').innerHTML+=' Saved incentive expired. Update customer rebates before using this estimate.'}
 $('packageeffect').innerHTML='';
 if(ok&&+v.maintenance){const alt=model({...v,maintenance:0,serviceCost:0});if(alt.valid)$('packageeffect').innerHTML=row('Package impact',usd(r.payment-alt.payment)+'/mo')+row('Total including finance',usd(r.allIn-alt.allIn),true)}
 $('benchmarks').innerHTML=car.invoice?row('Published trim invoice',cash(car.invoice))+row('Average of '+vehicleModel.listed+' configurations',usd(vehicleModel.avg))+row('Selling price vs. invoice',cash(v.price-car.invoice),true)+'<p class="small">Includes '+cash(car.destination)+' destination. '+link(car.source,'View pricing table')+'</p>':'<p class="small">No invoice benchmark. Leave cost blank if unknown. '+(car.source?link(car.source,'View listed MSRP'):'')+'</p>';
 dashboard(r);exitPanel.update(r);
 if(r.warnings.length)$('dealerdata').innerHTML+='<div class="caution">'+r.warnings.map(esc).join(' ')+'</div>';
 if(!editedTarget){settings.target=defaultTarget();setfield('target',settings.target)}
 updateOffer();chart();ledger();
}
function updateBudget(){
 const out=$('afford');if(!out)return;
 const limit=settings.budget;
 if(limit===''||!current.valid){out.innerHTML='<p class="note">Uses your entered term, tax treatment, cash due and counteroffer settings.</p>';return}
 const top=budgetPrice({...currentOffer,price:v.price},limit);
 if(!top){out.innerHTML='<p class="caution">That payment is outside the range for this lease. Check the residual, money factor and signing amount.</p>';return}
 const trial=model({...currentOffer,price:top});
 out.innerHTML=row('Highest selling price',usd(top),true)+row('Estimated payment',usd(trial.payment))+row('Total through return',usd(trial.allIn))+
 '<p class="small">'+(trial.payment<limit-.01?'The cash due limits the first payment. ':'')+(top>=v.price?'Your current asking price fits this budget with these settings.':'This needs '+usd(v.price-top)+' off the current asking price.')+' Assumes unchanged rebates and fees.</p>'+
 (top<v.price?btn('budget','Set as my counteroffer','textbtn','data-price="'+top+'"'):'');
}
function ledger(){
 const r=current;
 if(!r.valid){$('ledger').innerHTML='<p class="note">Check the lease terms above.</p>';return}
 const cashRow=(a,b,c=false)=>row(a,usd(b),c);
 $('ledger').innerHTML='<h3>At signing</h3>'+cashRow('First payment',v.delayed?0:r.payment)+cashRow('Cash fees and upfront tax',r.upfront)+cashRow('Cash down payment',r.down)+cashRow('Total due',v.due,true)+
 '<h3>Monthly payment</h3>'+cashRow('Depreciation and amortization',r.depreciation)+cashRow('Rent charge',r.rent)+cashRow('Monthly tax',r.tax)+(round(r.payment-round(r.depreciation)-round(r.rent)-r.tax)!==0?cashRow('Component rounding',round(r.payment-round(r.depreciation)-round(r.rent)-r.tax)):'')+cashRow('Payment',r.payment,true)+
 more('How the payment is calculated',cashRow('Negotiated price',v.price)+cashRow('Package and financed fees',+v.maintenance + +v.financedFees)+cashRow('Prior debt rolled in',Math.max(0,-v.trade))+cashRow('Cash, rebates and trade',-r.totalReduction)+cashRow('Adjusted capitalized cost',r.cap,true)+cashRow('Contract residual',r.residual)+cashRow('Depreciation and amortization over term',r.cap-r.residual)+cashRow('Total rent charge before rounding',r.totalRent)+cashRow('Included taxes',r.totalTax)+'<p class="note">'+definitions.monthly+' Figures are rounded to cents.</p>')+
 '<h3>Through return</h3>'+cashRow('Cash at signing',v.due)+cashRow((v.term-1+Number(v.delayed))+' remaining payments',r.total-v.due)+cashRow('Positive trade equity used',Math.max(+v.trade,0))+cashRow('Disposition and wear',+v.disposition + +v.wear)+cashRow(num(r.excess)+' excess miles',r.overage)+cashRow('Total cost',r.allIn,true)+cashRow('Effective monthly cost',r.perMonth)+
 '<h3>Vehicle value</h3>'+cashRow('Contract residual',r.residual)+cashRow('Projected market value',v.market)+cashRow('Projected depreciation from MSRP',v.msrp-v.market)+cashRow('Owner selling expenses',-(+v.saleCost||0))+cashRow('Net resale less residual',r.marketDelta,true)+'<p class="small">For a closed-end return, this difference generally belongs to the lease owner. Your payment uses the contractual residual.</p>';
}
function updateOffer(){
 const r=current;
 $('removePackage').parentElement.hidden=!(+v.maintenance>0);
 if(!+v.maintenance){settings.removePackage=false;$('removePackage').checked=false}
 const floor=Math.max(1,Math.floor(Math.min(v.price*.90,v.cost?v.cost*.985:Infinity)/100)*100),ceil=Math.max(1,Math.ceil(v.price));
 const sl=$('slider');sl.min=floor;sl.max=ceil;sl.value=settings.target;
 $('rangeEnds').innerHTML='<span>'+cash(floor)+'</span><span>Asking '+cash(v.price)+'</span>';
 const a=counter(v,settings),q=model(a);
 currentOffer=a;quoteText='';updateBudget();
 $('offer').querySelector('[data-do=copy]').disabled=!r.valid||!q.valid;
 if(!r.valid||!q.valid){$('counter').innerHTML='<div class="caution">'+(r.valid?q.errors.map(esc).join(' '):'Check the lease terms first.')+'</div>';return}
 const gain=r.allIn-q.allIn;
 const effect=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';

 const priceDiff=+settings.target-car.invoice;
 const priceOnly=model({...v,price:a.price}),factorOnly=model({...v,price:a.price,mf:a.mf});
 const deltaRows=priceOnly.valid&&factorOnly.valid?row('Selling price savings',usd(r.allIn-priceOnly.allIn))+row('Money factor savings',usd(priceOnly.allIn-factorOnly.allIn))+row('Package savings',usd(factorOnly.allIn-q.allIn)):'';
 const notice=sticker(a.price,v.msrp)+'. '+(car.invoice?'Your offer is '+cash(Math.abs(priceDiff))+(priceDiff>=0?' above':' below')+' the published trim invoice. ':'');
 $('counter').innerHTML='<div class="results">'+effect('New payment',usd(q.payment))+effect(gain>=0?'Total savings':'Added cost',usd(Math.abs(gain)))+effect('Est. dealer gross',q.known?cash(q.frontGross):dash)+'</div>'+
 '<p class="small">'+notice+(q.known?'Estimated vehicle margin at that price is '+pct(q.frontMargin)+'. ':'')+'Cash due stays at '+usd(v.due)+'.</p>'+
 row('Monthly change',usd(q.payment-r.payment))+row('New lease cost',usd(q.allIn))+(deltaRows?more('What changes the total?',deltaRows+'<p class="small">Changes apply in this order, holding cash at signing fixed. Negative savings increase cost.</p>'):'')+
 '<div class="actions">'+btn('useOffer','Use counteroffer','primary')+btn('compareOffer','Compare both')+btn('manualOfferSave','Save comparable','textbtn')+'</div>'+
 more('What to ask the salesperson','<div class="info"><p id="words"></p><p>Request an itemized lease worksheet with gross and adjusted capitalized costs. Check that rebates, trade credit, add-ons and taxes appear only once.</p></div>');
 quoteText='For the '+fullName(car)+' '+car.trim+', can you do '+usd(a.price)+' before rebates, with '+usd(v.due)+' total cash due at signing, '+v.term+' months and '+num(v.miles)+' miles per year? '+(settings.removePackage?'Please remove the maintenance package. ':'')+'I get '+usd(q.payment)+' per month '+(v.taxMode==='none'?'before tax':v.taxMode==='monthly'?'including monthly tax':'with the tax paid upfront')+' using a '+(+a.mf).toFixed(5)+' money factor and '+v.res+'% residual. Please confirm the lender’s base money factor, residual and available incentives, and send the itemized fees and total cost through return.';
 $('words').textContent=quoteText;
}
const parties={dealer:'Selling dealer',lessor:'Lease owner',combined:'Dealer owns lease'};
function chart(){
 const r=current,customer=mode==='cost',margin=mode==='margin';
 $('charttitle').textContent=customer?'Cost over time':margin?'Margin over time':'Profit over time';
 $$('[data-mode]').forEach(b=>{b.classList.toggle('on',mode===b.dataset.mode);b.setAttribute('aria-pressed',mode===b.dataset.mode)});
 $('perspective').hidden=customer;
 const S=customer?r.customer:r[perspective],fmt=margin?pct:usd;
 const labels=customer?['Total cost','Present value']:['Nominal','Discounted'];
 $('legend').innerHTML=labels.map(t=>'<span>'+t+'</span>').join('');
 const missing=!r.known&&!customer&&perspective!=='lessor';
 const points=!r.valid||missing?[]:S.rows.map(a=>margin?[a.nominalProgressMargin,a.progressMargin]:[a.cumulative,a.npv]);
 if(!points.length||points.some(p=>!p.every(Number.isFinite))){
  repaint=null;$('chart').onpointermove=$('chart').onpointerdown=$('chart').onkeydown=null;$('chart').innerHTML='<div class="empty">'+(!r.valid?'Check the lease inputs to see this chart.':missing?'Enter a dealer cost estimate under Invoice &amp; dealer cost.':'Margin is undefined with no receipts.')+'</div>';
  for(const k of ['pv','chartnote','flows'])$(k).innerHTML='';return;
 }
 repaint=drawChart($('chart'),points,fmt,labels,margin);
 $('pv').innerHTML=(customer?'Present value':margin?'Discounted margin':'Net present value')+' <b>'+fmt(points.at(-1)[1])+'</b>';
 let note=customer?'Includes signing cash, positive trade equity, installments and estimated return fees.':margin?'Cumulative profit divided by full-term receipts, with both amounts discounted for the present-value line.':'Net receipts less costs through each month, including the cash at signing.';
 if(!customer&&perspective==='dealer')note+=+v.serviceCost?' Service costs accrue monthly.':' All modeled dealer earnings are at signing, so both lines coincide.';
 if(!customer&&perspective!=='dealer')note+=' Resale proceeds enter at return. Earlier cash deficits exclude the value of the vehicle still held.';
 $('chartnote').textContent=note;
 const table='<div class="scroller"><table><thead><tr><th>Month</th><th>'+(customer?'Outlay':'Net cash')+'</th><th>PV of cash</th><th>'+labels[0]+'</th><th>'+labels[1]+'</th></tr></thead><tbody>'+S.rows.map((a,i)=>'<tr><td>'+(i||'Signing')+'</td><td>'+usd(a.cash)+'</td><td>'+usd(a.pv)+'</td><td>'+fmt(points[i][0])+'</td><td>'+fmt(points[i][1])+'</td></tr>').join('')+'</tbody></table></div>';
 const method=customer?'The discount rate represents what your money could earn elsewhere. Compare offers at the same rate.':definitions[perspective].replace('at signing and in months 1 through term minus one',v.delayed?'in months 1 through the final month':'at signing and in months 1 through term minus one').replace('positive trade equity, incentives, base payments and net resale proceeds','positive trade equity, incentives, scheduled base payments and net resale proceeds');
 $('flows').innerHTML='<div class="info"><p>'+method+' '+definitions.discount+'</p><p>'+(customer?'Present value measures the cost in today’s dollars.':definitions.margin+' Taxes and return charges are treated as pass-through amounts.')+'</p></div>'+
 (customer?row('Total less present value',usd(r.allIn-r.customer.npv)):row('Nominal profit',usd(S.profit))+row('Discounted receipts',usd(S.pvRevenue))+row('Discounted costs',usd(S.pvCost))+row('Net present value',usd(S.npv),true)+row('Discounted margin',pct(S.margin))+(perspective==='dealer'?'':row('Resale for zero NPV',usd(perspective==='lessor'?r.exitBreakEven:r.combinedExitBreakEven))+row('Sustained break-even',S.breakEvenMonth==null?'Not reached':S.breakEvenMonth?'Month '+S.breakEvenMonth:'At signing')))+
 table+btn('csv','Export cash flows');
}
new ResizeObserver(()=>repaint?.()).observe($('chart'));
document.fonts.ready.then(()=>repaint?.());
function exportCSV(){
 const k=mode==='cost'?'customer':perspective;
 const lines=['Month,Net cash or customer outlay,PV of flow,Cumulative,Discounted cumulative,Nominal margin contribution pct,Discounted margin contribution pct',...current[k].rows.map(row=>[row.month,...['cash','pv','cumulative','npv','nominalProgressMargin','progressMargin'].map(key=>row[key]==null?'':row[key].toFixed(4))].join(','))];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));a.download='LeaseDial-'+k+'-'+v.term+'mo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function vehiclePicker(){
 maxCards=30;filterYear='';
 dialog('Choose your vehicle',btn('showDefault','Default · Telluride Hybrid AWD X-Line SX','textbtn')+'<div class="tools catalogtools"><input type="search" id="search"  autocomplete="off" aria-label="Search vehicles" placeholder="Search vehicles" value="'+esc(searchQ)+'"><select id="makes" aria-label="Make"><option value="">Makes</option>'+[...new Set(prices.map(p=>p.make))].sort().map(m=>'<option '+(m===filterMake?'selected':'')+'>'+esc(m)+'</option>').join('')+'</select><select aria-label="Model year" id="yearFilter"><option value="">Years</option><option>2027</option><option>2026</option></select></div><div id="matched"></div><div class="actions">'+btn('custom','Look up another vehicle')+btn('credits','Photo credits','textbtn')+'</div>',true);
 $('yearFilter').onchange=e=>{filterYear=e.target.value;drawGrid()};
 $('search').oninput=e=>{searchQ=e.target.value;drawGrid()};
 $('makes').onchange=e=>{filterMake=e.target.value;drawGrid()};drawGrid();
}
function norm(t){return String(t).toLowerCase().replace(/[^a-z0-9]/g,'')}
function drawGrid(){
 let indexes=catalog.map((m,i)=>({m,i})).filter(({m})=>(!filterYear||m.year==filterYear)&&(!filterMake||m.make===filterMake)&&searchQ.trim().split(/\s+/).every(a=>norm(fullName(m)+' '+m.trims.map(t=>t.trim).join(' ')).includes(norm(a))));
 $('matched').innerHTML='<div class="small">'+indexes.length+' model '+(indexes.length===1?'year':'years')+' · '+num(indexes.reduce((n,a)=>n+a.m.trims.length,0))+' configurations with pricing · Representative photos</div>'+(indexes.length?'<div class="grid">'+indexes.slice(0,maxCards).map(({m,i})=>'<button class="vehicle" data-do="trims" data-i="'+i+'">'+carThumb(m)+'<b>'+esc(fullName(m))+'</b><small>From '+cash(m.low)+' MSRP</small></button>').join('')+'</div>'+(indexes.length>maxCards?btn('nextBatch','Show more vehicles'):''):'<p class="empty">No match in the priced catalog. Look up a U.S. model by make and year or enter your vehicle manually.</p>');
}
function credit(p){
 if(!p)return '<p class="small">Photo unavailable for this model.</p>';
 return '<div class="small">'+esc(p.description)+'. '+link(p.source,p.credit)+' · '+link(p.licenseUrl,p.license)+(p.original?' · '+link(p.original,'Original'):'')+'</div>';
}
function showTrims(i){
 const m=catalog[i];dialog(fullName(m),btn('vehicle','All vehicles','textbtn')+'<div class="item">'+carThumb(m)+''+credit(m.photo)+'</div>'+row('Average listed invoice',usd(m.avg),true)+'<p class="note">Select a trim to start a new example. Prices include destination. Save your current deal first if you want to keep it.</p>'+
 m.trims.map((p,j)=>btn('choose','<div>'+esc(p.trim)+'<span>'+cash(p.msrp)+' MSRP</span></div><div>'+cash(p.invoice)+'<span>Invoice</span></div>','item','data-i="'+i+'" data-j="'+j+'"')).join('')+'<p class="note">'+link(m.trims[0].source,'View pricing source')+'</p>');
}
function custom(){
 dialog('Other vehicle','<form id="customForm">'+pair('<label>Model year<select id="cyear">'+[2027,2026,2025,2024,2023,2022,2021,2020].map(y=>'<option '+(y===2026?'selected':'')+'>'+y+'</option>').join('')+'</select></label><label>Make<input type="text" id="cmake" required maxlength="45" placeholder="e.g. Ford"></label>')+
 '<div class="actions">'+btn('nhtsa','Find models with NHTSA','textbtn')+'</div><p id="api" class="small" role="status"></p><div id="results"></div>'+
 '<div class="pair" style="margin-top:12px"><label>Model<input type="text" required maxlength="60" id="cmodel"></label><label>Trim<input type="text" maxlength="80" id="ctrim"></label><label>MSRP ($)<input id="cmsrp" type="text" required inputmode="decimal"></label><label>Selling price ($)<input id="cprice" type="text" required inputmode="decimal"></label></div>'+
 '<p class="note">The '+link('https://vpic.nhtsa.dot.gov/api/','NHTSA model lookup')+' sends only make and model year. Enter your own prices. Cost and margin will be blank until you provide an estimate.</p><div class="actions"><button type="submit" class="primary">Start lease</button><button type="button" class="secondary" data-do="vehicle">Back to catalog</button></div></form>');
 $('customForm').querySelector('[data-do=nhtsa]').type='button';
 $('customForm').onsubmit=e=>{
 e.preventDefault();const vehicle={year:+$('cyear').value,make:$('cmake').value.trim(),model:$('cmodel').value.trim(),trim:$('ctrim').value.trim(),msrp:parseAmount($('cmsrp').value),invoice:''};
 const price=parseAmount($('cprice').value);
 if(!(vehicle.make&&vehicle.model&&vehicle.msrp>0&&price>0)){$('api').textContent='Enter the make, model, MSRP and price.';return}
 loadState({vehicle,v:{...example(vehicle),price,cost:''},isExample:true});};
 $('cmake').oninput=$('cyear').onchange=()=>{$('results').innerHTML='';$('api').textContent=''};
}
async function nhtsa(){
 const make=$('cmake').value.trim(),year=$('cyear').value,api=$('api');
 if(!make){api.textContent='Enter a make first.';return}
 api.textContent='Looking up models…';$('results').innerHTML='';
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),11000);
 try{
 const response=await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/'+encodeURIComponent(make)+'/modelyear/'+year+'?format=json',{signal:controller.signal,referrerPolicy:'no-referrer'});
 const data=await response.json();const names=[...new Set(data.Results.map(a=>a.Model_Name).filter(Boolean))].sort();
 if(!api.isConnected||$('cmake').value.trim()!==make||$('cyear').value!==year)return;
 if(!names.length){api.textContent='No models returned. You can type a model below.';return}
 api.textContent=names.length+' models returned by NHTSA.';
 $('results').innerHTML='<select id="found" aria-label="Select a model"><option value="">Select a model</option>'+names.map(a=>'<option>'+esc(a)+'</option>').join('')+'</select>';
 $('found').onchange=()=>{$('cmodel').value=$('found').value};
 }catch{api.textContent='Model lookup is unavailable. Enter your vehicle below.'}finally{clearTimeout(timer)}
}
function loadState(s){
 state=structuredClone(s);car=state.vehicle;v=state.v;close();fields();window.scrollTo(0,0);
}
function sources(){
 const t=car.invoice?'<h3>'+esc(fullName(car)+' '+car.trim)+'</h3>'+row('Base MSRP',cash(car.msrp-car.destination))+row('Base invoice',cash(car.invoice-car.destination))+row('Destination',cash(car.destination))+row('Delivered invoice',cash(car.invoice),true)+row('Mean of '+vehicleModel.listed+' listed invoices',usd(vehicleModel.avg))+'<p>'+link(car.source,car.source.includes('carquotes')?'CarQuotes':'iSeeCars')+' · U.S. pricing snapshot, Dec 26, 2026. Destination is included once in both prices. The average weights every listed configuration equally, regardless of sales volume. Extra options, incentives and dealer-specific adjustments can change actual cost.</p>':car.source?'<p>'+link(car.source,'Published MSRP')+' · No usable invoice was available.</p>':'<p>Custom vehicle. Prices are manually entered.</p>';
 dialog('Sources & assumptions','<div class="info">'+t+btn('research','Dealer credits, depreciation and inventory research','textbtn')+
 '<h3>Vehicle images</h3>'+(vehicleModel?.photo?(vehicleModel.photo.file==='bmw-5-series.jpg'?'<p>The cover is an AI illustration of a BMW 5 Series. The catalog photo is credited below.</p>':'')+credit(vehicleModel.photo):'<p>No catalog photo for this vehicle.</p>')+
 '<p>Images represent the model. Actual year, equipment, trim and market can differ.</p>'+btn('credits','All photo credits','textbtn')+
 '<h3>What the estimate includes</h3><p>The priced catalog has '+prices.length+' configurations of '+catalog.length+' model years. Other models can be looked up with '+link('https://vpic.nhtsa.dot.gov/api/','NHTSA vPIC')+'.</p>'+
 '<p>For a catalog selection, the illustrative selling price starts halfway between sticker and invoice, rounded to $50. Example terms use 36 months, 10,000 miles per year, 60% residual, model-based projected resale, a 0.002 money factor, $3,000 cash at signing (or the required minimum if higher) and $850 upfront fees. Taxes start excluded. The discount rate starts at the APR equivalent. The Telluride Hybrid AWD X-Line SX example uses 71% and a 0.00246 factor instead. Its resale uses the Kia brand curve.</p>'+
 '<p>Replace the example terms with your quote. No live lender rates or incentive programs are assumed. Lease-end value compares estimated model resale with separate brand benchmarks. Open Annual data &amp; sources in that panel for the selected sources. The counteroffer starts halfway between your price and estimated cost, rounded to $25, or about 2% below your price when cost is unknown or higher. It is an editable scenario, not a prediction of dealer acceptance.</p>'+
 '<h3>Calculation methods</h3><p>'+definitions.monthly+' The money factor times 2,400 is a rough annual rate equivalent. It is not a disclosed APR.</p><p>'+definitions.discount+' The annual discount rate is separate from lease financing. Estimated resale proceeds enter at return. Dealer costs are paid at signing except monthly service costs.</p>'+
 '<p>'+link('https://www.setf.com/leasing/leasing-calculations','Lease calculation example')+' · '+link('https://www.federalreserve.gov/pubs/leasing/resource/consider/ongoing_info6.htm','Federal Reserve rent charges')+' · '+link('https://support.microsoft.com/en-us/excel/functions/npv-function','Present value method')+'</p>'+
 '<p>Your drafts, worksheet checks and saved deals stay in this browser. Worksheet text is processed locally and never saved. Clearing site data removes them.</p></div>');
}
function credits(){
 dialog('Vehicle photo credits','<p class="small">Representative exterior photos from Wikimedia Commons, displayed as thumbnails. The BMW 5 Series cover is an AI illustration.</p>'+photos.map(p=>'<div class="item"><img src="media/'+p.file+'" loading="lazy" alt=""><div><b>'+esc(p.make+' '+p.model)+'</b>'+credit(p)+'</div></div>').join(''));
}
function save(){
 if(!current.valid){$('status').scrollIntoView();return}
 dialog('Save this deal','<form id="saveform"><label>Deal name<input type="text" id="dealName" required maxlength="68" value="'+esc(car.make+' '+car.model+' · '+v.term+' mo · '+usd(current.payment))+'"></label><p class="note">Saved on this device in this browser.</p><div class="actions"><button class="primary">Save deal</button><button type="button" data-do="close" class="secondary">Cancel</button></div></form>');
 $('saveform').onsubmit=e=>{e.preventDefault();const name=$('dealName').value.trim();if(!name)return;
 const copy={...structuredClone(state),id:Date.now(),name};const next=[copy,...saved];if(!persist(key,next)){$('dbody').insertAdjacentHTML('beforeend','<p>Could not save. Check your browser storage.</p>');return}
 saved=next;$('count').textContent=' ('+saved.length+')';close();toast('Deal saved on this device')};
}
function savedList(){
 dialog('Saved deals','<p class="small">Stored in this browser. Opening a deal replaces the current draft.</p>'+
 (saved.length?saved.map((a,i)=>'<div class="item"><div><b>'+esc(a.name)+'</b><span>'+esc(fullName(a.vehicle))+' · '+usd(model(a.v).payment)+'/mo</span></div>'+btn('open','Open','textbtn','data-i="'+i+'"')+btn('delete',ico('trash'),'iconbtn','aria-label="Delete deal" data-i="'+i+'"')+'</div>').join(''):'<p class="empty">Save a deal to revisit its terms here.</p>')+
 '<div class="actions">'+btn('save','Save current deal','primary')+btn('compare','Compare')+btn('signCheck','Check the contract','textbtn')+'</div>');
}
function comparePick(){
 const base=current.valid?[{...state,name:'Current deal'}]:[];
 const offer=current.valid&&model(currentOffer).valid?[{...state,v:currentOffer,name:'Counteroffer'}]:[];
 const opts=[...base,...saved,...offer];
 dialog('Compare deals','<div class="actions desk-shortcuts">'+btn('negotiate','Compare quick quotes')+btn('signCheck','Check the contract','textbtn')+'</div><p class="small">Select two to four scenarios. The counteroffer uses the price and package choices in the negotiation panel.</p>'+
 opts.map((a,i)=>'<label class="item"><input type="checkbox" name="cbox" value="'+i+'" '+(i<2?'checked':'')+'><div><b>'+esc(a.name)+'</b><span>'+esc(fullName(a.vehicle))+' · '+a.v.term+' mo</span></div><b>'+usd(model(a.v).payment)+'</b></label>').join('')+'<div class="actions"><button class="primary" id="go">Compare selected</button>'+btn('close','Cancel')+'</div><p class="note" id="compareError"></p>');
 $('go').onclick=()=>{const picks=$$('[name=cbox]:checked').map(box=>opts[+box.value]);if(picks.length<2||picks.length>4){$('compareError').textContent='Choose two to four deals.';return}compare(picks)};
}
function compare(picks,terms=false){
 const commonRate=Number.isFinite(+v.rate)&&v.rate!==''&&v.rate>=0&&v.rate<=1000?+v.rate:+picks[0].v.rate;
 const data=picks.map(a=>{
  const v={...a.v,rate:commonRate};
  if(terms)v.quote='';
  return {a,v,r:model(v)};
 });
 if(data.some(t=>!t.r.valid))return dialog('Side-by-side comparison','<p class="note">Open the saved estimates and check their lease inputs before comparing them.</p>');
 const mismatches=data.filter(({r})=>r.quoteMismatch||r.invalidQuote);
 const caution=mismatches.length?'<div class="caution"><b>Check the dealer payment</b><br>'+
  mismatches.map(({a,r})=>esc(a.name)+' · '+(r.invalidQuote?'Check the amount entered':usd(r.quotedPayment)+' quoted')+', '+usd(r.payment)+' calculated.').join('<br>')+
  '<br>Totals use calculated payments. Check tax, fees and add-ons on the worksheet before choosing.</div>':'';
 const line=(label,get,fmt=usd,best=false)=>{
  const vals=data.map(({r,v,a})=>get(r,v,a));
  return '<tr><td>'+label+'</td>'+vals.map(s=>'<td class="'+(best&&!mismatches.length&&s===Math.min(...vals)&&s<Math.max(...vals)?'low':'')+'">'+(s==null?dash:fmt(s))+'</td>').join('')+'</tr>'
 };
 const same=new Set(data.map(({v})=>[v.term,v.taxMode,v.taxMode==='monthly'?v.taxRate:v.taxMode==='upfront'?v.upfrontTax:0,v.miles,v.rate,v.driving].join('-'))).size===1;
 dialog('Side-by-side comparison',caution+(terms?'<p class="small">Illustration only. These examples hold the residual percentage and money factor fixed. Get a separate lender quote for each term. Cash due adjusts only if outside the permitted range.</p>':'')+'<div class="'+(same?'small':'caution')+'">'+(same?'Compare the complete cost, including cash at signing and trade equity.':'These scenarios use different terms, mileage or taxes. Check those differences before choosing.')+'</div><p class="small">We discount each bill on its due date at '+num(commonRate)+'% annually. Monthly PV uses equal payments starting at signing for every offer. Saved rates are unchanged.</p><div class="scroller" style="max-height:59svh"><table><thead><tr><th>Terms</th>'+data.map(({a})=>'<th>'+esc(a.name)+'</th>').join('')+'</tr></thead><tbody>'+
 line('Vehicle',(r,v,a)=>fullName(a.vehicle),esc)+line('Trim',(r,v,a)=>a.vehicle.trim,esc)+line('Term',(r,v)=>v.term,m=>m+' mo')+line('Miles per year',(r,v)=>v.miles,num)+line('Selling price',(r,v)=>v.price)+line('Vs. MSRP',(r,v)=>sticker(v.price,v.msrp),esc)+
 line('First payment',(r,v)=>v.delayed?'Month 1':'At signing',esc)+
 line('Cash due',(r,v)=>v.due)+line('Extra signing cash / mo · PV',(r,v)=>monthlyImpact(v,r).startSigningPer)+
 (data.some(({r})=>r.quotedPayment!=null)?line('Dealer quote / mo',r=>r.quotedPayment):'')+
 line('Calculated payment',r=>r.payment,usd,same)+line('Effective / mo',r=>r.perMonth,usd,same)+
 line('PV equivalent / mo',(r,v)=>monthlyImpact(v,r).startEquivalent,usd,same)+line('Through return',r=>r.allIn,usd,same)+line('Cost today',r=>r.customer.npv,usd,same)+line('Common discount rate',(r,v)=>v.rate,pct)+line('Money factor',(r,v)=>v.mf,a=>(+a).toFixed(5))+line('Taxes',(r,v)=>v.taxMode==='none'?'Excluded':v.taxMode==='monthly'?v.taxRate+'% monthly':usd(v.upfrontTax)+' upfront',esc)+line('Trade equity',(r,v)=>v.trade)+line('Rebates',(r,v)=>v.rebates)+line('Package',(r,v)=>v.maintenance)+line('Extra at return',r=>r.end)+line('Residual',r=>r.residual)+line('Projected value',(r,v)=>v.market)+line('Value retained',(r,v)=>v.market/v.msrp*100,pct)+line('Owner net resale',(r,v)=>exitValue(v,r)?.ownerNet)+line('Net vs. residual',r=>r.marketDelta)+line('Buy & sell net¹',(r,v)=>exitValue(v,r)?.net)+line('Dealer gross',r=>r.known?r.frontGross:null)+line('Vehicle margin',r=>r.known?r.frontMargin:null,pct)+line('Monthly financing',r=>r.known?r.econ.perMonth:null)+line('Inventory to date',r=>r.known?r.econ.carry:null)+line('Before credits',r=>r.known?r.econ.preProfit:null)+line('Dealer credits',r=>r.known?r.econ.credits:null)+line('Effective dealer cost',r=>r.known?r.econ.effective:null)+line('After credits',r=>r.known?r.econ.net:null)+line('Estimated loss / mo',r=>r.depreciationEstimate.month)+line('Dealer NPV',r=>r.known?r.dealer.npv:null)+line('Owner NPV',r=>r.lessor.npv)+
 '</tbody></table></div><p class="small">¹ Uses resale and residual as proxies unless you enter a bid and purchase price. Blank costs count as zero. No purchase option is shown as a dash.</p><div class="actions">'+btn('compare','Choose deals')+btn('close','Done','primary')+'</div>',true)
}
function parseAmount(text){
 const value=text.replace(/[$,%\s]/g,'').replace('−','-');return !value||!Number.isFinite(Number(value))?'':+value
}
function edit(k,z){
 if(k==='budget'){settings.budget=z;updateBudget();return}
 if(k==='target'||k==='factor'){
  if(k==='target')editedTarget=true;
  settings[k]=z;updateOffer();return
 }
 if(k==='market')v.estimatedMarket=false;
 if(k==='rate')v.rateLinked=false;
 if(k==='mf'&&z!==''&&(v.mf===''||+z!==+v.mf)){linkRate(v,z);$('rate').value=v.rate}
 if(k==='holdbackRate'){v.holdbackCash='';setfield('holdbackCash','')}
 if(k==='rebates'&&z!==v.rebates){delete v.creditUsed;for(const key in optPrefs)if(key.startsWith('qualify'))delete optPrefs[key]}
 v[k]=z;state.isExample=false;update();
}
document.addEventListener('focusin',e=>{const k=e.target.dataset.field;if(k){e.target.value=e.target.value.replace(/,/g,'');e.target.select()}});
document.addEventListener('focusout',e=>{const k=e.target.dataset.field;if(!k)return;
 if(e.target.value.trim()===''&&!['holdbackCash','buyPrice','buyFee','buyTaxes','sellFee','bid','avoided','msrp','price','factor','target','budget','cost','quote','mf','res'].includes(k)){edit(k,0)}
 e.target.value=displayValue(k,k==='target'||k==='factor'||k==='budget'?settings[k]:v[k])
});
document.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.field;if(k){const z=parseAmount(el.value);edit(k,k==='mf'&&annualMode&&z!==''?z/2400:z)}
 if(el.id==='rate')edit('rate',parseAmount(el.value));
 if(el.id==='slider'){setfield('target',+el.value);edit('target',+el.value)}
});
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.key;if(k)edit(k,k==='term'?+el.value:el.value);
 if(el.id==='perspective'){perspective=el.value;chart()}
 if(el.id==='noBuy')edit('noBuy',el.checked);
 if(el.id==='delayed')edit('delayed',el.checked);
 if(el.id==='removePackage'){settings.removePackage=el.checked;updateOffer()}
});
const explain={
 effective:['Effective monthly cost','Divide all payments, cash due, positive trade equity and expected return costs by the lease months. The PV equivalent turns the discounted total into equal payments on the same schedule. Open Payment strategy to isolate signing cash.'],
 payment:['Monthly payment','Each payment covers the adjusted capitalized cost less the residual, spread over the term, plus the rent charge and any monthly tax. A financed package increases both depreciation and rent.'],
 signing:['Due at signing','Enter the total cash you hand over at signing. This usually includes your first payment. Cash fees and upfront tax come out next. Only the remainder reduces the amount financed. Rebates and trade equity are counted separately.'],
 total:['Total lease cost','Total cash at signing, all remaining payments, positive trade equity and modeled return charges. Effective monthly cost divides this total by the term. Taxes are included only if entered. Insurance, fuel, unentered fees and a purchase at return are excluded.'],
 gross:['Estimated dealer margin','The vehicle gross is your negotiated price less the estimated vehicle cost. Divide that gross by the selling price for the vehicle margin. Published invoice is a proxy. Dealer incentives, reserve, package profit and expenses are modeled separately in the profit chart.']
};
const applyField=(k,a)=>{setfield(k,a);edit(k,a)};
async function copyLine(el,b){
 try{await navigator.clipboard.writeText(el.textContent);b.textContent='Copied';setTimeout(()=>{if(b.isConnected)b.innerHTML=ico('copy',16)+' Copy question'},1600)}
 catch{const range=document.createRange();range.selectNodeContents(el);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);b.textContent='Select & copy'}
}
function audit(){
 showWorksheet({car,v,r:current,stat:statFor(car),esc,usd,row,btn,ico,dialog,read:storeGet,persist,toast,copy:copyLine,exampleDeal:state.isExample,
  load:(values,rateOnly)=>{
   const prev=structuredClone(state);
   if(rateOnly){close();applyField('mf',values.mf);$('dials').scrollIntoView({block:'center'})}
   else loadState({vehicle:car,v:values,isExample:false});
   clearTimeout(toastTimer);$('toast').hidden=false;
   $('toast').innerHTML=(rateOnly?'Money factor updated':'Worksheet loaded')+' <button style="color:white;text-decoration:underline" id="undo">Undo</button>';
   $('undo').onclick=()=>{loadState(prev);$('toast').hidden=true};
   toastTimer=setTimeout(()=>$('toast').hidden=true,9000)
  }});
}
function kiaRates(high){
 const m=high?15000:10000;
 linkRate(v,high ? .00249 : .00246);
 Object.assign(v,{term:36,res:high?68:71,miles:m});
 for(const k of ['mf','res','miles'])setfield(k,v[k]);
 document.querySelector('[data-key="term"]').value=36;
 $('rate').value=v.rate;update();
 toast('Expected driving unchanged at '+num(v.driving)+' mi/yr'+(current.valid&&current.excess?' · '+usd(current.overage)+' estimated excess mileage':''));
}
function changeInputs(changes){
 for(const [k,z] of Object.entries(changes)){v[k]=z;setfield(k,z)}
 if(changes.creditMode)document.querySelector('[data-key="creditMode"]').value=v.creditMode;
 state.isExample=false;update()
}
function negotiate(tab){
 desk({state,saved,esc,ico,persist,read:storeGet,copy:copyLine,dialog},tab);
}
const actions={
 negotiate:()=>negotiate('quick'),request:()=>negotiate('request'),signCheck:()=>negotiate('contract'),
 griffinAd:()=>offerDetails(ads.findIndex(a=>a.source===griffin)),
 showDefault:()=>loadState(seed(flagship)),kiaTerms:()=>kiaRates(false),kiaMore:()=>kiaRates(true),
 syncRate:()=>{linkRate(v);$('rate').value=v.rate;update()},
 goWater:()=>{close();$('waterPanel').scrollIntoView()},
 goPlan:()=>{close();$('strategy').scrollIntoView()},
 editCredits:()=>{close();const el=document.querySelector('[data-key="creditMode"]').closest('details');el.open=true;el.scrollIntoView()},
 switchCredits:()=>changeInputs({creditMode:v.creditMode==='manual'?'benchmark':'manual'}),
 lotDefaults:()=>changeInputs({stockDays:56,stockApr:5.4,financedShare:100}),
 testAid:()=>changeInputs({stockAid:assistance}),
 resetCredits:()=>changeInputs({holdbackCash:'',holdbackRate:car.invoice?rule(car.make)[1]:0,stockAid:0,extraCredit:0,incentives:0,creditMode:'benchmark'}),

 audit,goValue:()=>{close();$('exit').scrollIntoView({block:'start'})},
 exitCoach:()=>$('exitChoices').scrollIntoView({block:'start'}),
 marketEdit:()=>{const el=$('f-market');el.closest('details').open=true;el.scrollIntoView({block:'center'});el.focus({preventScroll:true})},
 copyExit:b=>copyLine($('endAsk'),b),
 toggleFactor:b=>{
  annualMode=!annualMode;
  const label=annualMode?'Annual rate %':'Money factor';
  $('dial-mf').previousElementSibling.textContent=label;
  $('f-mf').setAttribute('aria-label',label);b.textContent=annualMode?'Enter factor':'Enter as %';
  setfield('mf',v.mf);update();
 },

 editStock:()=>{close();const details=$('f-stockDays').closest('details');details.open=true;details.scrollIntoView({block:'center'});$('f-stockDays').focus({preventScroll:true})},
 stepDown:b=>$("dial-"+b.dataset.k).bump(-1),stepUp:b=>$("dial-"+b.dataset.k).bump(1),
 offers:()=>offerPicker(),dealer:()=>dealerSheet(v),optimizer:optimizerDialog,comparable:()=>quickSave(v,'Scenario'), research,restoreMarket:()=>{v.estimatedMarket=true;update()},
 programDetails:b=>offerDetails(+b.dataset.i),backAds:()=>offerPicker(true),useAd:b=>compareAd(+b.dataset.i),
 adModel:b=>showTrims(+b.dataset.i), quickOffers:()=>offerPicker(false,true),
 optimizerSave:()=>quickSave(best.deal,'Optimized'),optCompare:()=>compare([{...state,name:'Your quote'},{vehicle:car,v:best.deal,name:'Optimized'}]),
 optDealer:()=>dealerSheet(best.deal,true),optApply:()=>{loadState({vehicle:car,v:best.deal,isExample:false});toast('Optimized terms applied')},
 printSheet:()=>window.print(),showNegotiation:()=>{close();$('offer').scrollIntoView()},
 manualOfferSave:()=>quickSave(currentOffer,'Counteroffer'),editEconomics:()=>{close();$('pricing').scrollIntoView()},
 moreAds:()=>{adLimit+=24;drawAds()},nextBatch:()=>{maxCards+=30;drawGrid()},optReturn:()=>optimizerDialog(),

 termsCompare:()=>{if(!current.valid)return;compare([24,36,48].map(term=>{let a={...v,term};if(a.estimatedMarket)a.market=depreciation(a).end;let r=model(a);if(!r.valid&&r.minimumDue!=null){a.due=Math.min(Math.max(+a.due,r.minimumDue),r.maximumDue);r=model(a)}return {...state,name:term+' months',v:a}}).filter(a=>model(a.v).valid),true)},
 top:()=>window.scrollTo(0,0),print:()=>{close();window.print()},close,vehicle:()=>{searchQ='';filterMake='';vehiclePicker()},
 menu:()=>dialog('LeaseDial',Object.entries({request:'Request a written quote',negotiate:'Compare quick quotes',signCheck:'Check the contract',goPlan:'Payment strategy',goWater:'Dealer profit waterfall',showDefault:'Default · Telluride Hybrid X-Line SX',audit:'Check worksheet',goValue:'Lease-end value',offers:'Lease offers',optimizer:'Deal optimizer',dealer:'Dealer view',showNegotiation:'Manual counteroffer',saved:'Saved deals',compare:'Compare deals',vehicle:'Change vehicle',sources:'Sources & assumptions',print:'Print deal'}).map(([k,t])=>btn(k,t,'block')).join('')),
 save,saved:savedList,compare:comparePick,custom,nhtsa,sources,credits,csv:exportCSV,
 trims:b=>showTrims(+b.dataset.i),choose:b=>loadState(seed(catalog[+b.dataset.i].trims[+b.dataset.j])),
 open:b=>loadState(structuredClone(saved[+b.dataset.i])),
 delete:b=>{const i=+b.dataset.i;dialog('Delete saved deal?','<p>'+esc(saved[i].name)+'</p><div class="actions">'+btn('confirmDelete','Delete deal','primary','data-i="'+i+'"')+btn('saved','Cancel')+'</div>')},
 confirmDelete:b=>{const a=saved.filter((_,i)=>i!==+b.dataset.i);if(persist(key,a)){saved=a;$('count').textContent=saved.length?' ('+saved.length+')':'';savedList()}else $('dbody').textContent='Unable to update saved deals.'},
 budget:b=>applyField('target',+b.dataset.price),
 invoice:()=>applyField('cost',car.invoice),average:()=>applyField('cost',vehicleModel.avg),unknown:()=>applyField('cost',''),
 mindue:()=>{if(current.minimumDue!=null)applyField('due',current.minimumDue)},
 reset:()=>dialog('Reset lease terms?','<p class="small">Restore the example terms for this vehicle. Your saved deals will stay in this browser.</p><div class="actions">'+btn('doReset','Reset terms','primary')+btn('close','Cancel')+'</div>'),
 doReset:()=>{let s=seed(car);if(!car.invoice)s.v.price=car.msrp;loadState(s)},
 useOffer:()=>{const prev=structuredClone(state);loadState({...state,v:{...currentOffer,quote:''},isExample:false});$('toast').innerHTML='Counteroffer applied. <button style="color:white;text-decoration:underline" id="undo">Undo</button>';$('toast').hidden=false;clearTimeout(toastTimer);$('undo').onclick=()=>{loadState(prev);$('toast').hidden=true};toastTimer=setTimeout(()=>$('toast').hidden=true,7000)},
 compareOffer:()=>compare([{...state,name:'Current deal'},{...state,v:currentOffer,name:'Counteroffer'}]),
 copy:async()=>{try{await navigator.clipboard.writeText(quoteText);toast('Counteroffer copied')}catch{dialog('Copy your counteroffer','<textarea readonly id="copytext">'+esc(quoteText)+'</textarea>');$('copytext').select()}}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.mode){mode=b.dataset.mode;chart();return}
 const k=b.dataset.do;
 if(Object.hasOwn(explain,k)){dialog(explain[k][0],'<div class="info"><p>'+explain[k][1]+'</p></div>'+btn('sources','Sources & assumptions','textbtn'));return}
 if(k&&Object.hasOwn(actions,k)){e.preventDefault();actions[k](b)}
});
const sections=['terms','analysis','offer','breakdown'];
function nav(){$('mobileprice').hidden=$('metrics').getBoundingClientRect().bottom>8;const k=sections.filter(a=>$(a).getBoundingClientRect().top<=innerHeight*.39).at(-1)||'terms';$$('.bottom a').forEach(el=>el.classList.toggle('on',el.hash==='#'+k))}
window.addEventListener('scroll',nav,{passive:true});
let showCredits=false,filterYear='',maxCards=30,optPrefs,best,offerTerms='',offerMarket='all',offerMake='',offerOrder='cost',adLimit=24;
setupTip();
fields();nav();
mountGuide({
 ico,esc,
 context:()=>({v,r:current,car,example:state.isExample,offer:currentOffer,saved:saved.length,adCount:matchedAds().length,
  opt:$('dialog').open&&$('recommend')&&$('dialogtitle').textContent==='Deal optimizer'?best:null}),
 openScreen(k){
  if(k==='audit')audit();
  else if(['negotiate','signCheck','request'].includes(k))actions[k]();
  else if(k==='incentives'){offerPicker();$('browseCredits').click()}
  else if(k==='compare')comparePick();
  else if(k==='saved')savedList();
  else if(k==='optimizer')optimizerDialog();
  else if(k==='dealer')dealerSheet(v);
  else if(k==='offers')offerPicker();
  else if(k==='sources')sources();
  else if(k==='vehicle')actions.vehicle();
 }
});
if('serviceWorker' in navigator && !location.hostname.includes('localhost') && location.protocol==='https:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
}

function carThumb(m){
 return m?.photo?.file?'<img loading="lazy" alt="" src="media/'+esc(m.photo.file)+'">':'<div class="noimage">'+ico('car',42)+'<span>No photo</span></div>';
}
function setupTip(){
 const b=$('helpRate'),tip=$('rateTip');
 let lock=false;
 const show=on=>{tip.hidden=!on;b.setAttribute('aria-expanded',String(on))};
 b.addEventListener('click',()=>{lock=!lock;show(lock)});
 b.addEventListener('mouseenter',()=>show(true));b.addEventListener('mouseleave',()=>{if(!lock)show(false)});
 b.onfocus=()=>show(true);b.onblur=()=>{if(!lock)show(false)};
 document.addEventListener('pointerdown',e=>{if(!b.contains(e.target)&&!tip.contains(e.target)){lock=false;show(false)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Tab'){lock=false;show(false)}});
}
function setupDials(){
 const defs=[['price','Selling price','$','#225de5',50],['due','Due at signing','$','#07847b',100],['mf','Money factor','','#7654d8',.00005]];
 $('dials').innerHTML=defs.map(([k,t,p,color])=>'<div class="dial" style="--dial:'+color+'"><div class="dialname">'+t+'</div><div class="dialcontrol" id="dial-'+k+'" role="slider" aria-label="Adjust '+t.toLowerCase()+'" tabindex="0"><canvas width="304" height="194"></canvas></div>'+field(k,t,p).replace('>'+t+'<span','><span')+'<div class="bump">'+btn('stepDown','−','','aria-label="Decrease '+t.toLowerCase()+'" data-k="'+k+'"')+btn('stepUp','+','','aria-label="Increase '+t.toLowerCase()+'" data-k="'+k+'"')+'</div></div>').join('')+'<div class="dialmeta"><span id="pricediff"></span><span id="mfhelp"></span></div><div class="mf-actions">'+btn('audit','Find my money factor','textbtn')+btn('toggleFactor','Enter as %','textbtn')+'</div>';
 for(const [k,t,p,color,step] of defs){
  const el=$('dial-'+k),cv=el.firstElementChild;
  const scale=()=>k==='price'?[Math.max(1,Math.round(+v.msrp*.72)),Math.max(1000,Math.ceil(+v.msrp*1.05))]:k==='due'?[Math.max(0,current?.minimumDue||0),Math.max((current?.minimumDue||0)+1000,Math.min(current?.maximumDue||15000,Math.max(7500,Math.round(v.msrp*.18))))]:[0,.005];
  el.repaint=()=>{
   const [min,max]=scale(),value=+v[k],portion=Math.max(0,Math.min(1,(value-min)/(max-min)));
   el.setAttribute('aria-valuemin',Math.min(min,value));el.setAttribute('aria-valuemax',Math.max(max,value));
   el.setAttribute('aria-valuenow',value);el.setAttribute('aria-valuetext',k==='mf'?value.toFixed(5):usd(value));
   const ctx=cv.getContext('2d');ctx.clearRect(0,0,304,194);ctx.save();ctx.scale(2,2);ctx.translate(76,75);
   const start=Math.PI*.94,sweep=Math.PI*1.12,ang=start+sweep*portion;
   const arc=(to,c)=>{ctx.beginPath();ctx.lineWidth=8;ctx.strokeStyle=c;ctx.lineCap='round';ctx.arc(0,0,62,start,to);ctx.stroke()};
   arc(start+sweep,'#e5ebf4');if(portion>0)arc(ang,color);
   for(let i=0;i<=24;i++){const a=start+sweep*i/24;ctx.beginPath();ctx.lineWidth=i%4?1.2:1.8;ctx.strokeStyle=i/24<=portion?color:'#bbc8d9';ctx.moveTo(Math.cos(a)*51,Math.sin(a)*51);ctx.lineTo(Math.cos(a)*(i%4?48:44),Math.sin(a)*(i%4?48:44));ctx.stroke()}
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=3.5;ctx.moveTo(0,0);ctx.lineTo(Math.cos(ang)*40,Math.sin(ang)*40);ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
   ctx.beginPath();ctx.arc(Math.cos(ang)*62,Math.sin(ang)*62,6,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=3;ctx.stroke();ctx.restore();
  };
  function change(x){applyField(k,+Math.max(k==='price'?1:0,Math.min(k==='mf'?.1:1e9,x)).toFixed(6))}
  function move(e){
   const box=cv.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*152-76,y=(e.clientY-box.top)/box.height*97-75;
   let angle=Math.atan2(y,x);if(angle<Math.PI/2)angle+=2*Math.PI;
   const part=Math.min(1,Math.max(0,(angle-.94*Math.PI)/(1.12*Math.PI)));
   const [min,max]=scale();change(Math.max(min,Math.min(max,Math.round((min+(max-min)*part)/step)*step)));
  }
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);move(e)};
  el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))move(e)};
  el.onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const [min,max]=scale();change(e.key==='Home'?min:e.key==='End'?max:+v[k]+(['ArrowUp','ArrowRight'].includes(e.key)?step:-step))};
  el.bump=d=>change(Math.max(k==='due'?Math.min(+v.due,current.minimumDue||0):0,+v[k]+d*step));
 }
}
function quickSave(deal,label){
 const r=model(deal);if(!r.valid){toast('Check the lease inputs.');return}
 const copy={vehicle:structuredClone(car),v:structuredClone(deal),name:label+' · '+car.model+' '+usd(r.payment),id:Date.now(),isExample:state.isExample};
 const next=[copy,...saved];if(!persist(key,next)){toast('Browser storage unavailable.');return}
 saved=next;$('count').textContent=' ('+saved.length+')';close();
 if(deal===v&&saved.length===1){toast('Comparable saved. Adjust the dials, then tap Compare.');return}
 compare([{...state,name:'Current deal'},deal===v?saved[1]:copy]);
}
function dashboard(r){
 for(const dial of $$('.dialcontrol'))dial.repaint();
 $('pricediff').textContent=sticker(v.price,v.msrp);
 $('rateExample').textContent=r.valid?'At '+num(v.rate)+'%, $1,000 paid a year from now is worth '+usd(1000/(1+v.rate/100))+' today. Your projected total of '+usd(r.allIn)+' is '+usd(r.customer.npv)+' in today’s dollars.':'Enter a valid quote to see an example.';
 const e=r.econ,d=r.depreciationEstimate,known=r.valid&&r.known;
 $('assumedFields').hidden=v.creditMode!=='benchmark';
 $('holdbase').innerHTML='Historical '+link(holdURL,'Edmunds table (2013)')+' · '+esc(car.make)+' '+rule(car.make)[1]+'%. '+(known?(v.holdbackCash!==''?'Using your dollar override. Editing the percentage clears it.':num(v.holdbackRate)+'% × '+usd(e.base)+' ('+esc(v.holdbackBase==='unknown'||v.holdbackBase==='no standard holdback'?'MSRP':v.holdbackBase)+', excluding destination) = <b>'+usd(e.holdback)+'</b>.'):'Enter a vehicle cost.')+' Actual program unverified.';
 $('lotSummary').innerHTML=known?row('Monthly interest estimate',usd(e.perMonth))+row(num(v.stockDays)+' days of interest',usd(e.carry),true)+'<p class="small">'+usd(e.principal)+' financed × '+num(v.stockApr)+'% × '+num(v.stockDays)+' ÷ 365</p>':'';
 $('savingsTip').innerHTML=btn('goWater',ico('chart',16)+' Profit waterfall','textbtn');
 $('dealerdata').innerHTML=known?row('Vehicle gross',usd(r.frontGross))+row('Inventory interest · '+num(v.stockDays)+' days','−'+usd(e.carry))+row('Direct costs','−'+usd(v.expenses))+row('Before credits',usd(e.preProfit),true)+
 (v.creditMode==='benchmark'?row('Estimated holdback',usd(e.holdback))+row('Inventory assistance',usd(e.aid)):'')+
 row('Dealer cash and other credits',usd(e.bonus+e.other))+row('Estimated effective cost',usd(e.effective),true)+row('Vehicle profit after credits',usd(e.net))+row('Package profit and reserve',usd(v.maintenance-v.serviceCost+Number(v.reserve)))+row('Fees kept and trade margin',usd(+v.feeKept + +v.tradeGain))+row('Estimated deal profit',usd(r.dealer.profit),true)+row('Profit in today’s dollars',usd(r.dealer.npv))+row('Discounted margin',pct(r.dealer.margin)):'';
 const stats=statFor(car);
 const summary=(a,b,c)=>'<div><span>'+a+'</span><b>'+b+'</b><small>'+c+'</small></div>';
 const part=known?'<div class="insightPair">'+summary('Before credits',usd(e.preProfit),'After inventory and costs')+summary('After credits',usd(e.net),usd(e.credits)+' in credits')+'</div>'+row('Dealer’s effective vehicle cost',usd(e.effective))+row('Monthly inventory interest',usd(e.perMonth))+
 '<p class="small">At '+num(v.stockApr)+'% on '+num(v.financedShare)+'% of cost, '+num(v.stockDays)+' days in stock adds '+usd(e.carry)+'.</p>'+btn('editStock','Adjust inventory cost','textbtn'):'<p class="note">Add the dealer cost for a profit estimate.</p>';
 const ad=matchedAds().length;
 $('insightdata').innerHTML=r.valid?part+
 '<div class="deploss"><div class="twos"><b>Estimated depreciation</b><b>'+usd(d.month)+'/mo</b></div><div class="remain"><i style="width:'+Math.min(100,d.lossPct)+'%"></i></div><div class="twos small"><span>'+cash(d.total)+' lost</span><span>'+cash(d.end)+' retained</span></div><p class="note">'+(stats?v.brandCurve?'Kia'===car.make?'Uses the Kia brand curve.':esc(car.make)+' brand average.':'Based on '+esc(stats.basis)+' resale data.':'Based on the U.S. five-year average.')+' Average loss over '+v.term+' months. '+(v.estimatedMarket?'':'Your manual resale value drives the profit chart.')+'</p></div>'+
 '<div class="actions">'+btn('goValue','Compare retention')+btn('dealer','Dealer view')+btn('quickOffers',ad?ad+' matching lease ads':'Check brand offers','textbtn')+'</div>':'<p class="small">Check lease terms.</p>';
}
function research(){
 const rt=statFor(car);
 dialog('Data & assumptions','<div class="info"><h3>Holdback</h3><p>'+esc(car.make)+' · '+rule(car.make)[1]+'% · '+esc(rule(car.make)[0])+'. See the '+link('https://www.edmunds.com/car-buying/dealer-holdback/','2013 make table')+' and '+link('https://www.autocheatsheet.com/new-car/dealer-holdback.html','manufacturer guide')+'. Excludes destination. Base amounts use the listed trim before optional extras. Unknown programs start at zero. Terms vary by region and dealer.</p>'+
 '<h3>Inventory financing</h3><p>The dealer may borrow to stock the lot. The longer a car sits, the more interest the dealer pays. Older stock may give you leverage. This cost does not belong on your lease as a new fee. '+link('https://vpic.nhtsa.dot.gov/api/','NHTSA vehicle data')+' helps identify models. Here we use reported borrowing costs and market-wide selling times.</p><p>'+link('https://www.sec.gov/Archives/edgar/data/350698/000162828026068579/an-20260930.htm','AutoNation Q3 2026')+' reported 5.4% on new inventory and $34 million in manufacturer assistance across 63,929 new retail units. The resulting '+usd(assistance)+' per sale is a proxy from one dealer group. Check whether this overlaps with holdback.</p><p>Monthly interest = pre-credit cost × financed share × annual rate ÷ 12. Interest to date uses days ÷ 365. The starting assumption is full financing and 56 days in stock.</p>'+
 '<h3>Manufacturer incentives</h3><p>'+link('https://www.jdpower.com/business/press-releases/jd-power-globaldata-automotive-forecast-december-2026/','J.D. Power’s December 2026 forecast')+' estimates 56 days to sell and total incentive spending of 6.8% of MSRP, or roughly '+cash(v.msrp*.068)+' scaled to this sticker. This includes different forms of support. It is not a rebate or proof of dealer cash.</p><p>'+link('https://www.edmunds.com/car-buying/what-is-dealer-holdback.html','Dealer-specific bonuses')+' can depend on volume. Unverified cash starts at $0. Only add amounts that are incremental to the quoted price and available on your lease.</p>'+
 '<h3>Resale and depreciation</h3><p>'+link(rt?.source||'https://www.iseecars.com/cars-that-hold-their-value-study',rt?.basis||'U.S. average from iSeeCars')+' · '+pct(v.retain5*100)+' retained after five years. Model estimates use MSRP × retention raised to the term divided by 60. Where only brand data is available, we interpolate by vehicle age between annual brand points. Actual resale varies with mileage, condition and market. The lender’s residual remains separate.</p>'+
 '<h3>Timing</h3><p>Dealer estimates include inventory cost and model credits at signing. Actual reimbursements can arrive later. No unentered overhead or commissions are assumed. The optimizer excludes service and finance profits from its vehicle cost floor.</p></div>'+btn('editEconomics','Edit dealer estimates','primary'));
}
function dealerSheet(deal,isOptimized=false){
 const r=model(deal),e=r.econ;
 if(!r.valid)return dialog('Dealer view','Check your lease terms first.');
 dialog('Dealer view','<div class="worksheet"><div class="workTitle">'+esc(fullName(car)+' · '+car.trim)+'</div><div class="note">'+deal.term+' months · '+num(deal.miles)+' mi/yr · '+(isOptimized?'Counteroffer':'Current terms')+'</div>'+
 '<div class="insightPair">'+miniMetric('Monthly payment',usd(r.payment))+miniMetric('Cash due at signing',usd(deal.due))+'</div>'+
 row('Selling price',usd(deal.price))+row('Vs. MSRP',sticker(deal.price,deal.msrp))+row('Customer rebates',usd(deal.rebates))+row('Money factor',(+deal.mf).toFixed(5))+row('Adjusted capitalized cost',usd(r.cap))+row('Residual',usd(r.residual))+
 row('Financed package and fees',usd(deal.maintenance+deal.financedFees))+row('Tax treatment',deal.taxMode==='monthly'?num(deal.taxRate)+'% monthly':deal.taxMode==='upfront'?usd(deal.upfrontTax)+' at signing':'Excluded')+
 '<h3>Vehicle economics before credits</h3>'+
 (r.known?row('Vehicle cost estimate',usd(deal.cost))+row('Vehicle gross',usd(r.frontGross))+row('Gross margin',pct(r.frontMargin))+row('Inventory interest · '+num(deal.stockDays)+' days',usd(e.carry))+row('Direct expenses',usd(deal.expenses))+row('Vehicle profit before credits',usd(e.preProfit),true)+row('Margin before credits',pct(e.preProfit/deal.price*100)):
 '<p class="small">Supply vehicle cost to see the estimated margin.</p>')+
 '<p class="note">Excludes holdback, manufacturer incentives, financing assistance, other credits, package earnings and finance reserve. Inventory interest assumes '+num(deal.stockApr)+'% annually on '+num(deal.financedShare)+'% of cost.</p>'+
 '<div class="actions">'+btn('printSheet','Print worksheet','primary')+(isOptimized?btn('optReturn','Back to optimizer'):btn('editEconomics','Edit cost'))+'</div></div>');
}
function miniMetric(a,b){return '<div><span>'+a+'</span><b>'+b+'</b></div>'}

function isCurrent(a,today){return (!a.starts||a.starts<=today)&&a.expires>=today}
function modelCode(x){
 let m=norm(x.model).replace('pluginhybrid','phev');
 if(m==='mazda3')m+=norm((x.trim||'').match(/(Hatchback|Sedan)$/i)?.[0]||'');
 return m;
}
function sameModel(x,y){
 if(x.year!=y.year||norm(x.make)!==norm(y.make))return false;
 return modelCode(x)===modelCode(y)||Boolean(y.trims?.some(t=>modelCode(t)===modelCode(x)));
}
function matchedAds(){
 const today=localDate();
 return ads.filter(a=>isCurrent(a,today)&&sameModel(a,car));
}
function datestr(s){return new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})}
function brandLink(m){
 const p=programs.find(a=>norm(a.make)===norm(m));
 return p?link(p.url,'Check '+m+' offers by ZIP ↗'):'';
}
function offerPicker(restore=false,match=false){
 if(!restore){showCredits=false;offerTerms=match?car.year+' '+modelCode(car):'';offerMake=match?car.make:'';offerMarket='all';offerOrder='cost';adLimit=24}
 const opts=(values,val)=>values.map(([k,t])=>'<option value="'+esc(k)+'" '+(val===k?'selected':'')+'>'+esc(t)+'</option>').join('');
 const makes=[...new Set([...programs,...ads,car].map(a=>a.make))].sort();
 dialog('Lease offers','<div class="switch offermodes"><button id="browseAds">Lease ads</button><button id="browseCredits">Incentives</button></div><div class="offerfilters"><input type="search" id="adSearch" aria-label="Search offers" placeholder="Search model, trim, year" value="'+esc(offerTerms)+'"><select id="adBrand" aria-label="Brand">'+opts([['','All brands'],...makes.map(m=>[m,m])],offerMake)+'</select>'+
 '<select id="adArea" aria-label="Market">'+opts([['all','All markets'],...Array.from(new Set([...ads,...specials].map(a=>a.region))).map(t=>[t,t==='US'?'National':t])],offerMarket)+'</select>'+
 '<select id="adSort" aria-label="Sort by">'+opts([['cost','Effective cost'],['monthly','Payment'],['due','Cash due'],['expires','Expiration']],offerOrder)+'</select></div>'+
 '<div id="adSummary"></div><div id="adRows"></div>'+
 more('All '+programs.length+' brand offer pages','<div class="brandlinks">'+programs.map(p=>link(p.url,p.make+' ↗')).join('')+'</div>')+
 '<p class="note">Advertised terms checked Dec 26, 2026. Inventory, taxes, fees, region and eligibility vary. Confirm today’s programs directly with the brand and dealer.</p>',true);
 $('browseCredits').onclick=()=>{showCredits=true;offerMarket='all';$('adArea').value='all';adLimit=24;drawAds()};
 $('browseAds').onclick=()=>{showCredits=false;offerMarket='all';$('adArea').value='all';adLimit=24;drawAds()};
 $('adSearch').oninput=e=>{offerTerms=e.target.value;adLimit=24;drawAds()};
 $('adArea').onchange=e=>{offerMarket=e.target.value;adLimit=24;drawAds()};
 $('adBrand').onchange=e=>{offerMake=e.target.value;offerTerms='';$('adSearch').value='';adLimit=24;drawAds()};
 $('adSort').onchange=e=>{offerOrder=e.target.value;adLimit=24;drawAds()};
 drawAds();
}
function drawAds(){
 const today=localDate(),words=offerTerms.trim().split(/\s+/).map(norm);
 $('browseAds').classList.toggle('on',!showCredits);$('browseCredits').classList.toggle('on',showCredits);
 $('browseAds').setAttribute('aria-pressed',String(!showCredits));$('browseCredits').setAttribute('aria-pressed',String(showCredits));
 $('adSort').hidden=showCredits;
 if(showCredits){
  const matches=specials.filter(a=>!a.included&&!/retail only/i.test(a.eligibility+' '+a.stacking)&&isCurrent(a,today)&&(!offerMake||a.make===offerMake)&&(offerMarket==='all'||a.region===offerMarket)&&words.every(x=>norm(fullName(a)+(a.trim||'')+a.name+modelCode(a)).includes(x))).sort((a,b)=>b.amount-a.amount);
  $('adSummary').innerHTML='<div class="twos"><b>'+matches.length+' conditional incentives</b><span class="small">'+brandLink(offerMake||car.make)+'</span></div><p class="note">Check your trim, location, eligibility and whether the dealer already included the incentive. Amounts below are separate programs.</p>';
  $('adRows').innerHTML=matches.length?matches.slice(0,adLimit).map(a=>{
   const compatible=car.year==a.year&&norm(car.make)===norm(a.make)&&(a.model==='*'||sameModel(a,car));
   const modelIndex=catalog.findIndex(m=>sameModel(a,m));
   return '<div class="program"><div class="twos"><b>'+esc(a.year+' '+a.make+' '+(a.model==='*'?'· Select models':a.model)+' '+(a.trim||''))+'</b><b>'+cash(a.amount)+'</b></div><div class="small">'+esc(a.name+' · '+a.region)+' · Ends '+datestr(a.expires)+'</div><p class="note">'+esc(a.eligibility+' '+a.stacking)+'</p><div class="twos small">'+link(a.source,'Check eligibility ↗')+(compatible&&a.appliesTo!=='due'?btn('optimizer','Open optimizer','textbtn'):modelIndex>=0?btn('adModel','See trims','textbtn','data-i="'+modelIndex+'"'):'')+'</div></div>';
  }).join('')+(matches.length>adLimit?btn('moreAds','Show more incentives'):''):'<div class="empty">No eligible programs in this snapshot for those filters. Check the brand’s site by ZIP.</div>'+btn('offers','View all lease ads','textbtn');
  return;
 }
 const matches=ads.map((a,i)=>({a,i,cost:adCost(a)})).filter(({a})=>isCurrent(a,today)&&(!offerMake||a.make===offerMake)&&(offerMarket==='all'||offerMarket===a.region)&&words.every(x=>norm(fullName(a)+(a.trim||'')+modelCode(a)).includes(x)));
 const val=x=>offerOrder==='cost'?x.cost:x.a[offerOrder];
 matches.sort((a,b)=>val(a)>val(b)?1:val(a)<val(b)?-1:0);
 $('adSummary').innerHTML='<div class="twos"><b>'+matches.length+' unexpired ads</b><span class="small">'+brandLink(offerMake||car.make)+'</span></div><p class="note">Effective monthly cost spreads the cash due and remaining payments over the term. Check each ad for excluded expenses.</p>';
 $('adRows').innerHTML=matches.length?'<div class="adGrid">'+matches.slice(0,adLimit).map(({a,i,cost})=>'<button class="adCard" data-do="programDetails" data-i="'+i+'"><div class="twos"><span>'+esc(a.region)+'</span><span>Ends '+datestr(a.expires)+'</span></div><b>'+esc(fullName(a))+'</b><small>'+esc(a.trim||'Check trim with dealer')+'</small><div class="adPrice"><strong>'+usd(cost)+'</strong> / mo effective</div><div class="small">'+cash(a.monthly)+'/mo × '+a.term+' · '+cash(a.due)+' due</div></button>').join('')+'</div>'+(matches.length>adLimit?btn('moreAds','Show more offers'):''):'<div class="empty">No unexpired ads match these filters. Check the manufacturer for local offers, or change the search.</div>'+btn('offers','Clear filters','textbtn');
}
function adName(a){return '<div class="workTitle">'+esc(fullName(a))+'</div><p class="small">'+esc([a.trim,a.region].filter(Boolean).join(' · '))+' · Through '+datestr(a.expires)+'</p>'}
function adTerms(a){
 return '<p class="note">'+esc(a.eligibility)+'</p><p class="small">'+(a.includesFirst===false?'Assumes all installments are still owed. Confirm the first payment.':'Assumes the first payment is included at signing. Confirm with the dealer.')+' Check taxes, acquisition, registration, return and wear fees. '+link(a.source,'View ad source ↗')+' · Checked '+datestr(a.checked)+'</p>';
}
function offerDetails(i){
 const a=ads[i],idx=catalog.findIndex(m=>sameModel(a,m)),extra='data-i="'+i+'"';
 const facts=[['Annual mileage',a.miles,x=>num(x)+' mi'],['MSRP',a.msrp],['Buyout',a.buyout],['Return fee',a.disposition],['Lease cash already included',a.leaseCash],['Suggested dealer contribution',a.dealerContribution],['First payment credit up to',a.firstPaymentCap]];
 dialog('Advertised terms',btn('backAds','← All results','textbtn')+adName(a)+
 '<div class="insightPair">'+miniMetric('Advertised / mo',usd(a.monthly))+miniMetric('Effective / mo',usd(adCost(a)))+'</div>'+
 row('Due at signing',usd(a.due))+row('Lease term',a.term+' months')+row('Cash due + remaining payments',usd(a.due+a.monthly*(a.term-(a.includesFirst===false?0:1))),true)+facts.filter(f=>f[1]!=null).map(([k,n,fmt=usd])=>row(k,fmt(n))).join('')+
 adTerms(a)+'<div class="actions">'+(current.valid?btn('useAd','Compare with my quote','primary',extra):'')+(idx>=0?btn('adModel','View priced trims','secondary','data-i="'+idx+'"'):'')+'</div><p class="note">'+brandLink(a.make)+'</p><p class="small">Catalog examples use illustrative terms. A payment ad alone does not reveal the lender’s residual, rate or negotiated vehicle price.</p>');
}
function compareAd(i){
 const a=ads[i],monthly=adCost(a),payment=current.quotedPayment??current.payment;
 if(current.invalidQuote||(!v.delayed&&payment>+v.due))return dialog('Check the quoted payment','<p class="caution">'+
  (current.invalidQuote?'Enter a valid monthly payment or clear the dealer quote to compare against the calculated amount.':'Cash due at signing must cover the quoted first payment. Verify cash due or choose a first payment in month 1.')+
  '</p>'+btn('close','Review lease terms','primary'));
 const q=round((+v.due+payment*(v.term-1+Number(v.delayed)))/v.term);
 const adPV=cashOffer({term:a.term,due:a.due,payment:a.monthly,delayed:a.includesFirst===false},v.rate);
 const quotePV=cashOffer({term:v.term,due:v.due,payment,delayed:v.delayed},v.rate);
 const line=(t,l,r)=>'<tr><td>'+t+'</td><td>'+l+'</td><td>'+r+'</td></tr>';
 const caution=current.quoteMismatch?'<p class="caution">This ad comparison uses the dealer’s '+usd(payment)+' payment. Your calculated payment is '+usd(current.payment)+'. Check the worksheet for differences in tax, fees and add-ons.</p>':'';
 dialog('Advertised vs. quoted',adName(a)+caution+'<div class="scroller"><table><thead><tr><th>Cash outlay</th><th>Ad</th><th>My quote</th></tr></thead><tbody>'+
 line('Term',a.term+' mo',v.term+' mo')+line('Miles / year',a.miles?num(a.miles):dash,num(v.miles))+
 line('First payment',a.includesFirst===false?'Month 1':'At signing',v.delayed?'Month 1':'At signing')+
 line('Due',usd(a.due),usd(v.due))+line('Payment',usd(a.monthly),usd(payment))+line('Effective / mo',usd(monthly),usd(q))+
 line('PV equivalent / mo',usd(adPV.startEquivalent),usd(quotePV.startEquivalent))+line('Total in today’s dollars',usd(adPV.pv),usd(quotePV.pv))+
 '</tbody></table></div><p class="insight">The ad '+(monthly===q?'matches your monthly cash cost':('is '+usd(Math.abs(monthly-q))+(monthly<q?' lower':' higher')+' per month'))+' compared with the '+(current.quotedPayment==null?'calculated payment':'entered quote')+' for your '+esc(fullName(car))+'.</p><p class="note">We discount each bill on its due date at '+num(v.rate)+'% annually. Monthly PV uses equal payments starting at signing for both offers. Only cash due and remaining payments are included. Check vehicle, term, mileage, taxes, trade equity and fees before comparing.</p>'+adTerms(a)+'<div class="actions">'+btn('programDetails','View terms','secondary','data-i="'+i+'"')+btn('backAds','More offers','primary')+'</div>');
}

function optimizerDialog(){
 if(v.creditUsed&&v.creditUsed.expires<localDate())return dialog('Expired incentive','<p class="note">Update customer rebates under Signing, fees &amp; taxes before optimizing this saved quote.</p>'+btn('close','Review terms','primary'));
 if(!current.valid||!current.known)return dialog('Deal optimizer','<p class="note">'+(current.valid?'There is no dealer cost for this vehicle. Enter a cost estimate before calculating a price floor.':'Review the highlighted lease inputs before optimizing.')+'</p>'+btn(current.valid?'editEconomics':'close',current.valid?'Enter dealer cost':'Review inputs','primary'));
 const p=optPrefs,today=localDate();
 const available=specials.filter(a=>isCurrent(a,today)&&a.year==car.year&&norm(a.make)===norm(car.make)&&(a.model==='*'||sameModel(a,car))&&!/retail only/i.test(a.eligibility+' '+a.stacking));
 const adSupport=matchedAds().filter(a=>a.leaseCash||a.dealerContribution);
 const reference=adSupport.length?more('Support in '+adSupport.length+' matching '+(adSupport.length===1?'ad':'ads'),'<p class="note">These amounts are already reflected in the ads. Ask which offers apply to your exact trim. A suggested dealer contribution is a price reduction, not a reimbursement to the dealer.</p>'+adSupport.map(a=>'<div class="program"><b>'+esc(a.trim||a.model)+' · '+cash(a.monthly)+'/mo</b><p class="small">'+esc(a.region)+' · '+a.term+' mo · through '+datestr(a.expires)+'</p>'+(a.leaseCash?row('Included lease cash',usd(a.leaseCash)):'')+(a.dealerContribution?row('Suggested dealer contribution',usd(a.dealerContribution)):'')+btn('programDetails','See offer','textbtn','data-i="'+ads.indexOf(a)+'"')+'</div>').join('')):'';
 const terms=available.filter(a=>!a.included&&(!a.trim||norm(car.trim).includes(norm(a.trim)))).map(a=>{
  const i=specials.indexOf(a);
  const label=cash(a.amount)+' · '+a.name;
  return '<div class="program"><b>'+esc(label)+'</b><p class="small">'+esc([a.trim,a.region].filter(Boolean).join(' · '))+' · Ends '+datestr(a.expires)+' · '+link(a.source,'Terms ↗')+'</p><p class="note">'+esc(a.eligibility+' '+a.stacking)+'</p>'+
  (a.included||a.appliesTo==='due'?'<p class="small">For reference only. Excluded from the calculation.</p>':v.creditUsed?'<p class="good">'+esc(v.creditUsed.name)+' is already in the quoted rebate. Overwrite customer rebates to test a different credit.</p>':tick('qualify'+i,'I confirmed eligibility for my trim and ZIP, compatibility with this rate and that this credit is additional.',!!p['qualify'+i]))+'</div>'
 }).join('');
 const alt=[1,2].map(j=>'<h3>Alternative '+j+'</h3>'+pair('<label>Total customer rebates ($)<input inputmode="decimal" type="text" placeholder="0" id="optCash'+j+'" value="'+esc(p['cash'+j])+'"></label><label>Money factor<input type="text" inputmode="decimal" placeholder="0.00200" id="optMf'+j+'" value="'+esc(p['mf'+j])+'"></label>')).join('');
 const caution=current.quoteMismatch||current.invalidQuote?'<div class="caution">'+
  (current.invalidQuote?'Check the dealer payment you entered.':'The dealer quoted '+usd(current.quotedPayment)+'/mo.')+
  ' Savings use the calculated '+usd(current.payment)+'/mo. Verify taxes, fees and add-ons before negotiating. '+btn('audit','Check worksheet','textbtn')+'</div>':'';
 dialog('Deal optimizer','<div class="optvehicle">'+esc(fullName(car)+' · '+car.trim)+'</div>'+caution+'<div id="recommend" aria-live="polite"></div>'+
 '<div class="optAdjust"><div class="twos"><label for="optCushion">Dealer profit above cost</label><b id="cushionValue"></b></div><input type="range" min="0" max="4000" step="50" value="'+p.cushion+'" id="optCushion">'+
 tick('optBefore','Set the floor before dealer credits',p.noCredits)+(+v.maintenance?tick('optRemove','Also test removing the '+cash(v.maintenance)+' package',p.allowRemoval):'')+'</div>'+
 '<h3>Available incentives</h3>'+(terms||'<p class="note">No additional lease rebate verified for this model in the snapshot. Check your ZIP and request the lender’s rate and rebate options.</p>')+
 '<div class="twos small">'+btn('quickOffers','Find lease ads','textbtn')+brandLink(car.make)+'</div>'+reference+
 more('Compare other rate and rebate offers','<p class="small">Enter both values for each alternative. Each replaces the whole rebate and money factor combination. Use offers with the same residual, term, mileage and fees.</p>'+alt+'<p id="altNotice" class="note"></p>')+
 more('How the optimizer chooses','<p class="note">We test the lowest feasible selling price at the chosen dealer cost plus profit. For each eligible option, we keep your cash due, residual, mileage, term, trade and tax inputs fixed. We rank by total buyer cost through return. Each verified incentive is tested separately. Alternative rates and rebates never stack.</p><p class="note">Dealer credits and days on the lot are estimates. Confirm eligibility and ask for an itemized quote. The dealer may decline the modeled price.</p>'+btn('research','Review research','textbtn'))+
 '<div class="actions">'+btn('editEconomics','Edit dealer costs','textbtn')+btn('showNegotiation','Manual counteroffer','textbtn')+'</div>');
 function recalc(){
  p.cushion=+$('optCushion').value;p.noCredits=$('optBefore').checked;p.allowRemoval=!!$('optRemove')?.checked;
  $('cushionValue').textContent=cash(p.cushion);
  const options=[],warnings=[];
  available.forEach(a=>{
   const i=specials.indexOf(a);
   const field='qualify'+i;
   p[field]=!!$(field)?.checked;
   if(p[field]&&isCurrent(a,localDate()))options.push({label:a.name,cash:round(+v.rebates+a.amount),mf:+v.mf,credit:{name:a.name,amount:a.amount,expires:a.expires,source:a.source}});
  });
  for(const j of [1,2]){
   const c=p['cash'+j]=$('optCash'+j).value,m=p['mf'+j]=$('optMf'+j).value;
   if(!m.trim()&&!c.trim())continue;
   const cash=parseAmount(c),mf=parseAmount(m);
   if(cash===''||mf===''||cash<0||mf<0||mf>.1){warnings.push('Complete both fields for alternative '+j+'.');continue}
   options.push({label:'Alternative '+j,cash,mf});
  }
  $('altNotice').textContent=warnings.join(' ');
  p.programs=options;best=optimize(v,p);
  const e=current.econ;
  const floor=row(p.noCredits?'Cost before credits':'Estimated effective cost',usd(p.noCredits?e.before:e.effective))+row('Target selling price floor',usd(best.threshold),true);
  if(best.reason){$('recommend').innerHTML='<p class="caution">'+esc(best.reason)+'</p>'+floor+row('Current selling price',usd(v.price));return}
  const b=best,r=b.result;
  $('recommend').innerHTML='<div class="optSummary"><div><span>Target payment</span><strong>'+usd(r.payment)+'</strong><small>'+usd(v.due)+' due at signing</small></div><div><span>Potential savings</span><strong>'+usd(b.savings)+'</strong><small>'+usd(b.monthlySavings)+' / month</small></div></div>'+
  '<div class="twos optTarget"><span>Ask for this price</span><b>'+usd(b.deal.price)+'</b></div>'+
  '<div class="small">'+sticker(b.deal.price,v.msrp)+' · '+usd(b.discount)+' below this quote · '+esc(b.program)+(b.remove?' · Package removed':'')+'</div>'+
  '<div class="actions">'+btn('optimizerSave','Save comparable','primary')+btn('optDealer','Dealer view')+btn('optCompare','Compare','textbtn')+'</div>'+
  '<div class="optRows">'+row('Effective monthly',usd(r.perMonth))+row('Vehicle profit before credits',usd(r.econ.preProfit))+row('After estimated credits',usd(r.econ.net))+row('Total customer rebates',usd(b.deal.rebates))+row('Money factor',(+b.deal.mf).toFixed(5))+row('Cost through return',usd(r.allIn),true)+'</div>'+
  more('Check the cost floor and options',row('Invoice or entered cost',usd(v.cost))+row('Inventory interest and expenses',usd(e.carry+v.expenses))+row('Credits applied to floor',usd(p.noCredits?0:e.credits))+floor+
   row('Minimum profit requested',usd(p.cushion))+row('Price above floor',usd(b.deal.price-b.threshold))+'<p class="note">The residual can limit the price reduction. Options that exceed the cash budget or increase your cost are omitted.</p><h3>Buyer cost through return</h3>'+b.candidates.map(a=>row(esc(a.program)+(a.remove?' · No package':''),usd(a.result.allIn))).join(''))+
  '<div class="optBottom"><p class="small">Uses '+usd(p.noCredits?0:e.credits)+' in dealer credits. Confirm the estimate and lender terms.</p>'+btn('optApply','Apply terms','textbtn')+'</div>';
 }
 for(const el of $$('#dbody input'))el.oninput=recalc;
 recalc();
}
