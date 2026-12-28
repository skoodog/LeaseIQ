import assert from 'node:assert/strict';
import {example,model,counter,searchIndex,budgetPrice,round} from '../dist/consumer.mjs';
import {prepare} from '../dist/economics.mjs';
import prices from '../dist/prices.json' with {type:'json'};
import photos from '../dist/images.json' with {type:'json'};
import retention from '../dist/retention.json' with {type:'json'};
import {existsSync} from 'node:fs';

const id=p=>[p.year,p.make,p.model].join('/');
const db=searchIndex(prices,photos);
assert.equal(db.length,455);
assert.equal(new Set(db.map(p=>p.make)).size,30);
assert.equal(new Set(db.map(p=>p.make+'/'+p.model)).size,272);
assert.equal(prices.length,3326);
assert.equal(prices.filter(p=>p.invoice>0).length,3108);
assert.equal(new Set(prices.map(p=>id(p)+'/'+p.trim)).size,prices.length);
const resale=new Map(retention.map(s=>[id(s),s]));
assert.equal(resale.size,retention.length);
assert.equal(db.filter(m=>resale.has(id(m))).length,448);
for(const s of resale.values()){
 assert.ok(s.resale5>0&&s.resale5<1&&s.source.startsWith('https://'),id(s));
}
for(const m of db){
 assert.ok(m.trims.length>0);
 assert.ok(m.trims.every(t=>id(t)===id(m)));
 assert.equal(m.low,Math.min(...m.trims.map(t=>t.msrp)));
 const invoices=m.trims.map(t=>t.invoice).filter(n=>n>0);
 assert.equal(m.listed,invoices.length);
 assert.equal(m.avg,invoices.length?round(invoices.reduce((a,b)=>a+b)/invoices.length):null);
 assert.equal(m.photo?.make,m.make);
 assert.equal(m.photo?.model,m.model);
 assert.ok(existsSync(new URL('../dist/media/'+m.photo.file,import.meta.url)),id(m));
 assert.ok(m.photo.credit&&m.photo.license&&m.photo.source,id(m));
}

let count=0;
for(const car of prices){
 const name=id(car)+'/'+car.trim;
 const base=prepare(example(car),car,resale.get(id(car)));
 const initial=model(base);
 assert.equal(initial.valid,true,name+' '+initial.errors.join(' '));
 assert.equal(initial.known,car.invoice!==null,name);
 assert.equal(base.due,Math.max(3000,initial.minimumDue),name);
 assert.ok(car.msrp>0&&car.source.startsWith('https://'),name);
 assert.ok(car.invoice===null||car.invoice>0&&car.msrp>=car.invoice,name);
 assert.ok(car.destination>=0&&car.destination<car.msrp,name);
 for(const term of [24,36,48]){
  for(const delayed of [true,false]){
   const v={...base,term,delayed,fees:450,taxMode:'monthly',taxRate:7.5,driving:11500,disposition:395,trade:1800,rebates:500,maintenance:1100,serviceCost:530,financedFees:600};
   let r=model(v);
   // A shorter term or monthly tax can raise the first installment above the example budget.
   if(!r.valid&&v.due<r.minimumDue){
    v.due=r.minimumDue;
    r=model(v);
   }
   assert.equal(r.valid,true,name+' '+r.errors.join(' '));
   assert.equal(r.allIn,r.customer.rows.at(-1).cumulative);
   assert.equal(r.end,395+term/12*1500*.25);
   assert.equal(r.customer.rows[0].cash,round(v.due+v.trade));
   assert.equal(r.customer.rows.at(-1).cash,round(r.end+(delayed?r.payment:0)));
   assert.ok(Math.abs(r.dealer.npv+r.lessor.npv-r.combined.npv)<0.00001);
   assert.ok(r.allIn>r.customer.npv);
   assert.equal(round(model({...v,rate:0}).customer.npv),r.allIn);
   assert.equal(model({...v,cost:''}).known,false);
   const target=round(r.payment-20);
   const price=budgetPrice(v,target);
   assert.ok(price!==null,name);
   assert.equal(model({...v,price}).payment,target,name);
   const above=model({...v,price:round(price+.01)});
   assert.ok(!above.valid||above.payment>target,name);
   count++;
  }
 }
}
const bmw=db.find(m=>id(m)==='2026/BMW/5 Series');
assert.equal(bmw.avg,63911.25);
const a=example(bmw.trims.find(t=>t.trim==='530i'));
assert.equal(model({...a,delayed:true,due:0,fees:0}).valid,true);
assert.equal(model({...a,due:0,fees:0}).valid,false);
assert.equal(model(counter(a,{target:59150,factor:'',removePackage:false})).allIn,29665.1);
console.log(prices.length+' trims, '+db.length+' model-years, '+photos.length+' photos, '+count+' tested cost, payment cap and NPV scenarios');
