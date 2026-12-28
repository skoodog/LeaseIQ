import assert from 'node:assert/strict';
import {counter,example,model,round} from '../dist/consumer.mjs';
import {defaultCar,linkRate,prepare} from '../dist/economics.mjs';
import {optimize} from '../dist/optimizer.mjs';
import {cashOffer,concession,monthlyImpact,noCashDown} from '../dist/strategy.mjs';
import prices from '../dist/prices.json' with {type:'json'};

const car=defaultCar(prices);
const base=Object.freeze(prepare(linkRate({...example(car),stockAid:0,res:71,quote:700},.00246),car));
const r=model(base);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs. '+b);

// A dealer quote serves as a discrepancy check. It is not the model's bill.
assert.equal(r.payment,612.34);
assert.equal(r.quotedPayment,700);
assert.equal(r.quoteMismatch,true);
for(const [quote,quotedPayment,invalidQuote,quoteMismatch] of [
  ['',null,false,false],[undefined,null,false,false],[null,null,false,false],
  ['   ',null,false,false],[0,0,false,true],['612.34',612.34,false,false],
  [612.35,612.35,false,false],[612.36,612.36,false,true],[612.32,612.32,false,true],
  [612.33,612.33,false,false],[-1,null,true,false],[Infinity,null,true,false],
  [NaN,null,true,false],[1e12,null,true,false]
]){
  const q=model({...base,quote});
  assert.deepEqual(q.customer,r.customer);
  assert.deepEqual([q.quotedPayment,q.invalidQuote,q.quoteMismatch],[quotedPayment,invalidQuote,quoteMismatch]);
}
const next=counter(base,{target:base.price-1000,factor:'',removePackage:false});
assert.equal(model(next).payment,581.16);
const optimized=optimize(base,{noCredits:true});
assert.equal(optimized.savings,round(r.allIn-optimized.result.allIn));
for(const a of [
  next, counter({...base,maintenance:500},{target:base.price,factor:.00223,removePackage:true}),
  optimized.deal, noCashDown(base,r).alt,concession(base,r,{mf:.00286,due:3000,target:r.payment}).alt
]){
  const saved=JSON.parse(JSON.stringify(a));
  assert.equal(saved.quote,'');
  assert.equal(model(saved).quotedPayment,null);
  assert.equal(model(saved).quoteMismatch,false);
}
assert.equal(base.quote,700);

// The dashboard preserves each contract's payment timing. Only side-by-side
// comparisons normalize PV to equal payments starting at signing.
const deferred={...base,delayed:true},d=model(deferred);
const x=monthlyImpact(base,r),y=monthlyImpact(deferred,d);
assert.equal(round(r.customer.npv),22687.84);
assert.equal(round(d.customer.npv),22592.66);
assert.equal(round(x.equivalent),684.36);
assert.equal(round(y.equivalent),684.76);
assert.equal(round(y.startEquivalent),681.49);
assert.ok(y.startEquivalent<x.startEquivalent);

// Discount every individual charge independently of cashOffer and model.
let count=0;
for(const term of [12,24,33,36,39,48,60,120])for(const rate of [0,.001,5.904,11,100,1000]){
  const discount=m=>Math.pow(1+rate/100,-m/12);
  let basis=0;
  for(let i=0;i<term;i++)basis+=discount(i);
  for(const delayed of [false,true])for(const trade of [-1000,0,1100]){
    const v={...base,term,rate,trade,delayed,taxMode:'monthly',taxRate:7.75,
      disposition:399,driving:12750,wear:210};
    const q=model(v);
    assert.ok(q.valid,q.errors.join(' '));
    const impact=monthlyImpact(v,q);
    const ad=cashOffer({...v,payment:q.payment},rate);
    let bills=v.due;
    for(let m=1;m<=(delayed?term:term-1);m++)bills+=q.payment*discount(m);
    const all=bills+Math.max(0,trade)+discount(term)*q.end;
    close(q.customer.npv,all);
    close(ad.pv,bills);
    close(ad.startWeight,basis);
    close(ad.startEquivalent,bills/basis);
    close(impact.startSigningPer,(v.due-(delayed?0:q.payment))/basis);
    close(impact.startEquivalent,all/basis);
    close(impact.equivalent,all/(basis*discount(Number(delayed))));
    if(!rate)close(impact.startEquivalent,q.perMonth);
    count++;
  }
}
console.log('Dealer quote checks, counteroffer isolation and '+count+' timing comparisons passed.');
