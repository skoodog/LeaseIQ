import assert from 'node:assert/strict';
import {monthlyImpact,concession,loanPV,purchasePaths,compareLoans,noCashDown,cashOffer} from '../dist/strategy.mjs';
import {example,model,round} from '../dist/consumer.mjs';
import {defaultCar,prepare,depreciation,vsSticker,linkRate} from '../dist/economics.mjs';
import {review,reconstruct} from '../dist/worksheet.mjs';
import {bridge} from '../dist/waterfall.mjs';
import {brandRatio,exitValue} from '../dist/end-value.mjs';
import prices from '../dist/prices.json' with {type:'json'};
import brands from '../dist/brand-retention.json' with {type:'json'};
const car=defaultCar(prices),stat={curve:brands.Kia,resale5:brands.Kia.retained[5]};
const v=prepare(linkRate({...example(car),stockAid:0,res:71},.00246),car,stat);
v.market=depreciation(v).end;
const r=model(v);
const sheet={term:36,miles:10000,cap:55965,residual:40346,pretax:671,msrp:56825,price:56825,grossCap:57965,due:2671,quote:671,monthlyTax:0};

function near(actual,expected,tolerance=1e-7){
 assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<tolerance,actual+' expected '+expected);
}
function matches(actual,expected){
 for(const [key,value] of Object.entries(expected))assert.equal(actual[key],value,key);
}

// Price and resale come from different sources. Don't apply the gas model's history.
matches(car,{year:2027,make:'Kia',model:'Telluride Hybrid',trim:'AWD X-Line SX 4dr SUV',destination:1545});
matches(v,{msrp:56035,cost:54127,price:55100,term:36,miles:10000,due:3000,fees:850,market:35358.09,rate:5.904,rateLinked:true});
matches(r,{valid:true,payment:612.34,down:1537.66,cap:53562.34,residual:39784.85,allIn:24431.90,frontGross:973});
assert.equal(round(r.perMonth),678.66);
assert.equal(round(r.customer.npv),22687.84);
assert.equal(round(vsSticker(55100,56035).percent),1.67);
assert.equal(vsSticker(55100,56035).off,935);
assert.equal(vsSticker(57035,56035).off,-1000);
assert.equal(vsSticker(55100,0),null);
matches(linkRate({...v,rateLinked:false,rate:3.5},.00251),{rate:6.024,rateLinked:true});
near(brandRatio(brands.Kia,0),1);
near(brandRatio(brands.Kia,30),(.701+.631)/2);
near(brandRatio(brands.Kia,36),.631);
near(brandRatio(brands.Toyota,36),.723);
assert.equal(brandRatio(brands.Kia,61),null);
matches(r.econ,{perMonth:243.57,carry:448.44,base:52582,holdback:1577.46,preProfit:524.56,net:2102.02});
matches(exitValue(v,r),{ownerGap:-4426.76,net:-4426.76,estimated:true,returnTotal:24431.90});
const payment=monthlyImpact(v,r);
near(payment.signing,2387.66);
near(round(payment.signingPer),72.02);
near(round(payment.equivalent),684.36);

// Hold the discount rate fixed when repricing. A higher signing budget can
// protect the bill but still cost more in present dollars.
const request={mf:.00286,due:3000,target:r.payment};
const swap=concession(v,r,request);
matches(swap,{rateCost:1348.20,cut:1218.64,cap:53881.36,pvPrice:53881.36,save:0});
matches(swap.alt,{rate:5.904,price:53881.36,rateLinked:false});
assert.equal(swap.q.payment,r.payment);
const more=concession(v,r,{...request,due:5000});
assert.ok(more.pvPrice<more.cap);
assert.equal(more.alt.price,more.pvPrice);
assert.ok(more.q.payment<r.payment&&more.save>=0);
assert.ok(model({...more.alt,price:more.cap}).customer.npv>r.customer.npv);
const less=concession(v,r,{...request,due:2000});
near(less.save,1000);
assert.equal(less.q.payment,r.payment);
assert.equal(concession(v,r,{...request,due:800}),null);
assert.equal(concession(v,r,{...request,mf:-.001}),null);

const extras={...v,stockAid:300,extraCredit:50,holdbackCash:1000,incentives:800,expenses:200,
 feeKept:249.99,tradeGain:-349.95,maintenance:750.01,serviceCost:200.02,reserve:123.45,
 trade:2000,rebates:1000,financedFees:500,disposition:400,wear:99.99,driving:12000,
 avoided:1200,buyFee:400,buyTaxes:2500,bid:43000,sellFee:200,buyPrice:39600,saleCost:250};
const e=model(extras);
matches(exitValue(extras,e),{ownerNet:35108.09,ownerGap:-4676.76,grossGap:-4426.76,estimated:false,
 returnFees:1999.99,cost:42500,threshold:42700,net:300,advantage:1500,breakEven:41500,
 returnTotal:26522.29,buyAndSellTotal:25022.29,buyKeepTotal:67822.29});
assert.ok(exitValue({...extras,avoided:2000},e).error);
assert.ok(exitValue({...extras,buyFee:-100},e).error);
assert.equal(exitValue({...extras,noBuy:true},e).advantage,undefined);
assert.equal(model({...extras,feeKept:1400}).valid,false);
assert.equal(model({...extras,saleCost:40000}).valid,false);
assert.equal(model({...extras,feeKept:0,tradeGain:0}).payment,e.payment);
assert.deepEqual(bridge({...v,cost:''},model({...v,cost:''})),[]);
for(const creditMode of ['benchmark','manual']){
 const t={...extras,creditMode},q=model(t),rows=bridge(t,q);
 assert.equal(rows.at(-1).end,creditMode==='benchmark'?3048.04:1748.04);
 assert.equal(rows.at(-1).end,q.dealer.profit);
 near(q.dealer.npv+q.lessor.npv,q.combined.npv);
 let sum=0;
 for(const row of rows){
  if(row.total){near(row.amount,sum);assert.equal(row.start,0)}
  else {near(row.start,sum);sum+=row.amount}
  near(row.end,sum);
 }
}

// Discount the actual installments independently. Return fees hit month 36
// and positive trade counts at signing even if the first bill is delayed.
for(const delayed of [true,false])for(const rate of [0,5.904,10])for(const trade of [-500,0,2000]){
 const t={...extras,rate,delayed,trade,taxMode:'monthly',taxRate:7.25},q=model(t),x=monthlyImpact(t,q);
 assert.ok(q.valid,q.errors.join(' '));
 const df=m=>Math.pow(1+rate/100,-m/12);
 const first=delayed?0:q.payment,up=t.due+Math.max(0,trade)-first;
 let pv=up+q.end*df(t.term);
 for(let i=0;i<t.term;i++)pv+=q.payment*df(i+Number(delayed));
 near(x.signing,t.due-first);
 near(pv,q.customer.npv);
 near(x.equivalent,q.payment+x.signingPer+x.tradePer+x.endPer);
 near(x.equivalent*x.weight,pv);
 if(!rate)near(x.equivalent,q.perMonth);
 const b=concession(t,q,{...request,due:4500,target:q.payment});
 assert.ok(b.save>=-1e-7&&b.q.payment<=q.payment);
}

// Buying early can leave a substantial loan at the common horizon.
// Validate against a closed-form outstanding balance, not iterative amortization.
const plan={early:12,horizon:60,months:60,apr:11.16,laterApr:11.16,payoff:48000,atEnd:r.residual};
const paths=purchasePaths(v,r,plan);
const i=plan.apr/1200,f=(n)=>(1-(1+i)**(-n))/i;
near(paths.earlyLoan.balance,f(12)/f(60));
near(paths.lateLoan.balance,f(36)/f(60));
near(round(paths.threshold),46430.97);
near(round(paths.save),-1673.97);
near(purchasePaths(v,r,{...plan,payoff:paths.threshold}).save,0);
assert.equal(purchasePaths(v,r,{...plan,payoff:null}).save,null);
assert.equal(purchasePaths(v,r,{...plan,horizon:35}),null);
assert.equal(purchasePaths({...v,noBuy:true},r,plan),null);
assert.equal(loanPV(9,48,12,60,7).balance,0);
near(loanPV(0,60,12,36,0).balance,.6);
near(loanPV(0,60,12,36,0).pv,1);
for(const delayed of [true,false])for(const early of [1,12,35])for(const horizon of [36,60,120]){
 const t={...v,rate:0,delayed,trade:500},q=model(t);
 const payoff=r.residual+q.payment*(36-early);
 const p=purchasePaths(t,q,{...plan,early,horizon,apr:0,laterApr:0,payoff});
 near(p.threshold,payoff);
 near(p.save,0);
 near(p.lateCost,q.allIn+r.residual);
 near(p.common,t.due+t.trade+(early-(delayed?0:1))*q.payment);
}

// Costs already due never get counted a second time. A no-down-payment
// comparison still pays cash fees and any required first installment.
const baseline=noCashDown(v,r);
matches(baseline,{freed:1491.16,delta:46.5});
matches(baseline.q,{down:0,payment:658.84});
near(baseline.alt.due,1508.84);
near(baseline.pv,-3.90,.005);
assert.equal(noCashDown(baseline.alt,baseline.q),null);
for(const delayed of [true,false]){
 const a={...v,delayed},b=model(a),x=noCashDown(a,b);
 assert.equal(x.q.down,0);
 assert.equal(x.alt.due,round(a.fees+(delayed?0:x.q.payment)));
 const c=cashOffer({...a,payment:b.payment},v.rate);
 near(c.pv,b.customer.npv);
 near(c.equivalent,monthlyImpact(a,b).equivalent);
}
near(cashOffer({term:36,due:2671,payment:671},0).pv,26156);

// Identical savings at the same loan amount and term, until conditional costs differ.
const finance={amount:40000,bank:6,store:6,months:60,discount:5.904};
near(compareLoans(finance).saving,0);
assert.equal(compareLoans(finance).required,0);
near(compareLoans({...finance,store:0,bank:0,extras:100,discount:0}).saving,-100);
assert.equal(compareLoans({...finance,bank:0,store:0,extras:100}).required,100);
assert.equal(compareLoans({...finance,store:0}).required,0);
const premium={...finance,store:8,extras:125};
const {required}=compareLoans(premium);
assert(required>125);
assert(compareLoans({...premium,credit:required}).saving>=-1e-7);
assert(compareLoans({...premium,credit:required-.01}).saving<0);
assert.equal(compareLoans({...finance,amount:0}),null);
assert.equal(compareLoans({...finance,bank:NaN}),null);
assert.equal(compareLoans({...finance,months:1.5}),null);
assert.equal(compareLoans({...finance,credit:50000}),null);

// A worksheet can imply the charged factor, but can't prove a markup by itself.
const a=review(sheet);
matches(a,{rent:8537,depreciation:15619,pretax:671,effective:726.56,added:1140,gap:null,difference:null});
near(a.factor,8537/36/(55965+40346));
const markup=review({...sheet,base:.002});
matches(markup,{gap:44.52,difference:1602.61,equivalent:1472.12,monthlyAtBase:626.48});
const built=reconstruct(sheet,a,car,stat);
assert.ok(built.v,built.reason);
matches(built.v,{msrp:56825,financedFees:1140,fees:0,rateLinked:true,stockAid:0});
matches(built.r,{cap:55965,payment:671,down:2000,residual:40346});
near(built.v.rate,a.annual,1e-6);
const taxed={...sheet,monthlyTax:41.94,due:2712.94,quote:712.94,trade:-1000};
const oldDebt=reconstruct(taxed,review(taxed),car,stat);
matches(oldDebt.v,{financedFees:140,fees:0,trade:-1000,taxMode:'monthly'});
matches(oldDebt.r,{cap:55965,payment:712.94,pretax:671,tax:41.94,down:2000});
// Divide tax by unrounded pretax when inferring a rate. A cent per month
// becomes a 35-cent discrepancy after the first installment at signing.
const centsCase={term:36,msrp:56035,price:55100,due:3697.69,miles:10000,quote:801.97,
 monthlyTax:38.05,trade:509.35,rebates:1262.33,cap:52431.25,residual:33251.17,
 grossCap:56248.65,totalRent:8321.21,pretax:763.92};
matches(reconstruct(centsCase,review(centsCase),car,stat).r,
 {cap:52431.25,payment:801.97,pretax:763.92,tax:38.05,allIn:round(3697.69+509.35+35*801.97)});
const conflict=review({...sheet,totalRent:8100});
assert.ok(conflict.warnings.length);
assert.ok(reconstruct(sheet,conflict,car,stat).reason);
assert.ok(reconstruct({...sheet,due:2000},a,car,stat).reason);
assert.ok(review({...sheet,residual:60000}).error);
assert.ok(review({...sheet,pretax:50}).error);
assert.ok(review({...sheet,mf:6}).error);
assert.ok(review({...sheet,quote:699}).warnings.length);
console.log('Passed Telluride pricing, discounting, rate trade-offs, buyout loans, resale, dealer waterfall and worksheet checks.');
