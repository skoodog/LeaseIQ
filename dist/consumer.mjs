import {dealerCosts,extraErrors,depreciation,linkRate} from './economics.mjs';
import {calculate,defaults} from './lease-engine.mjs';
export const extras={miles:10000,driving:10000,perMile:0.25,disposition:0,wear:0,quote:'',delayed:false};
export const round=value=>Math.round(value*100)/100;
export function example(vehicle){
 const {msrp,invoice}=vehicle;
 const quote={...defaults,...extras,msrp,cost:invoice||'',price:invoice?Math.round((msrp+invoice)/2/50)*50:msrp,
 due:3000,fees:850,market:Math.round(msrp*.58),maintenance:0,serviceCost:0};
 const preview=calculate({...quote,cost:invoice||msrp});
 if(preview.minimumDue>quote.due)quote.due=preview.minimumDue;
 return linkRate(quote);
}
export function model(v){
 const known=v.cost!==''&&v.cost!=null;
 const econ=dealerCosts(v);
 const saleCost=Number(v.saleCost||0);
 const r=calculate({...v,market:v.market===''?'':round(v.market-saleCost),cost:known?v.cost:v.price,incentives:econ.credits,expenses:round(+v.expenses+econ.carry)});
 if(!Number.isFinite(saleCost)||saleCost<0||saleCost>+v.market)r.errors.unshift('Lease owner’s selling costs must be between zero and projected resale.');
 if(v.expenses==='')r.errors.push('Enter direct expenses.');
 if(v.incentives===''||+v.incentives<0)r.errors.push('Dealer cash must be a nonnegative amount.');
 r.errors.push(...extraErrors(v));
 if(r.errors.length)r.valid=false;
 r.econ=econ;
 r.depreciationEstimate=depreciation(v);
 r.known=known;
 for(const [key,name] of Object.entries({driving:'expected mileage',miles:'annual allowance',perMile:'per-mile charge',disposition:'return fee',wear:'wear expenses'})){
  if(v[key]===''||!Number.isFinite(+v[key])||+v[key]<0||+v[key]>(key==='perMile'?100:1e7)){r.errors.push('Check '+name+'.');r.valid=false}
 }
 if(!r.valid)return r;
 const excess=Math.max(0,Math.round((v.driving-v.miles)*v.term/12));
 const overage=round(excess*v.perMile);
 const end=round(overage+Number(v.disposition)+Number(v.wear));
 const allIn=round(r.totalWithTrade+end);
 let cum=0,pv=0;
 const rows=r.dealer.rows.map(({month,factor})=>{
   const cash=month===0?round(Number(v.due)+Math.max(v.trade,0)):
   month===+v.term?round(end+(v.delayed?r.payment:0)):r.payment;
   cum=round(cum+cash);pv+=factor*cash;
   return {month,cash,cumulative:cum,pv:factor*cash,npv:pv};
 });
 // The dealer's bill is a separate observation. It must never alter the
 // model's payment schedule or become a quote for a hypothetical offer.
 const hasQuote=v.quote!=null&&String(v.quote).trim()!=='';
 const invalidQuote=hasQuote&&(!Number.isFinite(+v.quote)||+v.quote<0||+v.quote>1e9);
 const quotedPayment=hasQuote&&!invalidQuote?round(+v.quote):null;
 const quoteMismatch=quotedPayment!==null&&Math.abs(round(quotedPayment-r.payment))>=.02;
 return {...r,allIn,overage,excess,end,perMonth:allIn/v.term,customer:{rows,npv:pv,profit:allIn},
  quotedPayment,quoteMismatch,invalidQuote};
}
export function counter(v,settings){
 const next={...v,quote:'',price:settings.target,mf:settings.factor===''?v.mf:settings.factor,
 ...(settings.removePackage?{maintenance:0,serviceCost:0}:{})};
 return +next.mf!==+v.mf?linkRate(next):next;
}
export function searchIndex(priceList,photos){
 const sets=new Map();
 for(const p of priceList){
  const key=[p.year,p.make,p.model].join('|');
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(p);
 }
 return [...sets.values()].map(trims=>{
  const {year,make,model}=trims[0];
  const photo=photos.find(p=>p.make===make&&p.model===model&&(!p.year||p.year===year))||photos.find(p=>p.make===make&&p.model===model);
  const listed=trims.filter(t=>t.invoice>0);return {photo,trims,year,make,model,listed:listed.length,avg:listed.length?round(listed.reduce((n,p)=>n+p.invoice,0)/listed.length):null,low:Math.min(...trims.map(p=>p.msrp))};
 });
}
// Invert the payment model with a fixed signing budget. The first installment
// and the cap reduction share the same cash envelope. Use cents to retain
// the highest cap consistent with the rounded advertised payment.
export function budgetPrice(v,desired){
 const amount=round(Number(desired));
 if(!Number.isFinite(amount)||amount<0||amount>1e7||desired==='')return null;
 const upfront=round(+v.fees + (v.taxMode==='upfront'? +v.upfrontTax:0));
 const room=round(+v.due-upfront);
 const paymentLimit=v.delayed?amount:Math.min(room,amount);
 const rate=v.taxMode==='monthly'?1+Number(v.taxRate)/100:1;
 const residual=round(v.msrp*v.res/100);
 if(room<0||paymentLimit<round(2*residual*v.mf*rate))return null;
 const limit=round(((paymentLimit+.005)/rate+residual*(1/v.term-v.mf))/(1/v.term + Number(v.mf)));
 const price=round(limit+room-(v.delayed?0:paymentLimit)+Number(v.rebates)+Number(v.trade)-Number(v.maintenance)-Number(v.financedFees));
 for(let cents=2;cents>=-3;cents--){
  const out=round(price+cents/100);
  const trial=model({...v,price:out});
  if(trial.valid&&trial.payment<=amount)return out;
 }
 return null;
}
