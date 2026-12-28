import {model,round} from './consumer.mjs';
import {dealerCosts,linkRate} from './economics.mjs';
// Alternatives replace the quoted cash and rate pair.
export function optimize(v,options={}){
 const cur=model(v),cushion=round(Number(options.cushion??0));
 if(!cur.valid||!cur.known||!Number.isFinite(cushion)||cushion<0)return {reason:!cur.known?'Enter a vehicle cost to estimate a floor.':'Check your inputs and dealer cushion.'};
 const ec=dealerCosts(v),threshold=round((options.noCredits?ec.before:ec.effective)+cushion);
 if(threshold<=0)return {reason:'Review credits. The modeled dealer cost is zero or negative.'};
 if(threshold>Number(v.price))return {reason:'The asking price is already below this floor. Ask the dealer which credits support the quote.',threshold};
 const programs=[{label:'Current terms',cash:+v.rebates,mf:+v.mf,keep:true},...(options.programs||[])];
 const candidates=[];
 for(const p of programs){
  if(p.credit&&v.creditUsed)continue;
  if(!Number.isFinite(p.cash)||!Number.isFinite(p.mf)||p.cash<0||p.mf<0||p.mf>.1)continue;
  for(const remove of (options.allowRemoval&&v.maintenance>0?[false,true]:[false])){
   const a={...v,mf:p.mf,rebates:p.cash,quote:'',...remove?{maintenance:0,serviceCost:0}:{}};
   if(+a.mf!==+v.mf)linkRate(a);
   if(!p.keep)a.creditUsed=p.credit||null;
   // Match paymentAt in lease-engine.mjs when a half-cent falls just below its binary representation.
   const minPayment=2*cur.residual*a.mf*(1+(a.taxMode==='monthly'?a.taxRate/100:0));
   const firstMin=a.delayed?0:Math.round(minPayment*100+1e-8)/100;
   const feasible=round(cur.residual+a.rebates+Number(a.trade)-a.maintenance-a.financedFees+Math.max(0,round(v.due-cur.upfront-firstMin)));
   a.price=Math.max(threshold,feasible);
   if(a.price>v.price)continue;
   const r=model(a);
   if(!r.valid||r.allIn>cur.allIn+.0001)continue;
   candidates.push({deal:a,result:r,program:p.label,remove,threshold,savings:round(cur.allIn-r.allIn),monthlySavings:round(cur.payment-r.payment),discount:round(v.price-a.price),cushion:round(a.price-(options.noCredits?ec.before:ec.effective))});
  }
 }
 candidates.sort((a,b)=>a.result.allIn-b.result.allIn||a.deal.price-b.deal.price);
 return candidates.length?{...candidates[0],candidates}:{reason:'No improvement fits this cash budget and cost floor.',threshold};
}
export function adCost(ad){return round((+ad.due+ad.monthly*(ad.term-(ad.includesFirst===false?0:1)))/ad.term)}
export function localDate(date=new Date()){
 const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const m=Object.fromEntries(d.map(x=>[x.type,x.value]));
 return [m.year,m.month,m.day].join('-');
}
