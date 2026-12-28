import assert from 'node:assert/strict';
import {example,model,round} from '../dist/consumer.mjs';
import {assistance,dealerCosts,depreciation,prepare,rule} from '../dist/economics.mjs';
import {adCost,localDate,optimize} from '../dist/optimizer.mjs';

const car={make:'Ford',msrp:50000,invoice:45500,destination:1500};
const base=prepare(example(car),car,{resale5:.61});
assert.equal(assistance,531.84);
assert.equal(base.creditMode,'benchmark');
assert.equal(base.stockAid,assistance);
assert.equal(base.retain5,.61);
assert.equal(depreciation({...base,term:60}).end,30500);
assert.equal(depreciation({...base,term:60}).month,325);
assert.equal(depreciation({...base,term:30}).end,round(50000*Math.sqrt(.61)));
assert.equal(depreciation({...base,retain5:undefined}).retention,.582);
assert.equal(model({...base,retain5:.4}).payment,model(base).payment);
assert.equal(model({...base,market:0}).residual,30000);

// Existing saved deals must retain their original assumptions and cash flows.
const legacy=example(car);
const restored=prepare(legacy,car,null,true);
assert.equal(restored.creditMode,'manual');
assert.equal(restored.estimatedMarket,false);
assert.equal(restored.stockDays,0);
assert.deepEqual(model(restored).dealer,model(legacy).dealer);
assert.deepEqual(model(prepare(base,car,null,true)).dealer,model(base).dealer);

const v=Object.freeze({...base,stockDays:73,stockApr:5,financedShare:80,stockAid:350,
 extraCredit:75,incentives:300,expenses:250,maintenance:1100,serviceCost:530,
 reserve:200,rebates:500,price:48000,quote:625});
const q=model(v);
assert.ok(q.valid,q.errors.join(' '));
// $45,500 × 80% × 5% × 73/365 = $364. Destination is excluded from holdback.
assert.deepEqual(q.econ,{
 principal:36400,perMonth:151.67,carry:364,holdback:1455,base:48500,
 aid:350,other:75,bonus:300,credits:2180,effective:43934,before:46114,
 net:4066,preProfit:1886,estimated:1805
});
assert.equal(q.dealer.profit,4066+1100-530+200);
assert.equal(q.frontGross,2500);
assert.equal(dealerCosts({...v,financedShare:0}).perMonth,0);
assert.equal(dealerCosts({...v,stockDays:0}).carry,0);
assert.equal(dealerCosts({...v,stockApr:0}).carry,0);
assert.equal(dealerCosts({...v,creditMode:'manual'}).credits,375);
assert.equal(dealerCosts({...v,rebates:2000}).effective,43934);
for(const [make,expected] of [['Toyota',970],['Kia',1320],['Nissan',920],
 ['FoRd',1515],['BMW',0],['Unlisted',0]]){
 const [holdbackBase,holdbackRate]=rule(make);
 assert.equal(dealerCosts({...v,msrp:52000,cost:47500,holdbackBase,holdbackRate}).holdback,expected,make);
}

// Dealer-side assumptions cannot change what the consumer pays or the lessor receives.
for(const edits of [{creditMode:'manual'},{stockDays:0,financedShare:0},
 {cost:41000},{expenses:2000,stockAid:0,extraCredit:0,incentives:0,holdbackRate:0}]){
 const other=model({...v,...edits});
 assert.deepEqual(other.customer,q.customer);
 assert.deepEqual(other.lessor,q.lessor);
 assert.equal(other.payment,q.payment);
 assert.notEqual(other.dealer.profit,q.dealer.profit);
}
const unknown={...car,make:'Tesla',invoice:null};
const blank=prepare(example(unknown),unknown);
assert.equal(blank.creditMode,'manual');
assert.equal(blank.stockAid,0);
assert.equal(model(blank).valid,true);
assert.equal(model(blank).known,false);
assert.ok(optimize(blank).reason);
assert.equal(optimize(blank).deal,undefined);
assert.ok(optimize({...v,cost:''}).reason);
assert.deepEqual(model({...v,cost:''}).customer,q.customer);
for(const bad of [{stockDays:-1},{stockApr:''},{stockAid:Infinity},{extraCredit:-1},
 {holdbackRate:101},{financedShare:100.01},{incentives:-10}]){
 assert.equal(model({...v,...bad}).valid,false,JSON.stringify(bad));
 assert.ok(optimize({...v,...bad}).reason);
}

const direct=optimize(v);
assert.equal(direct.deal.price,43934);
assert.equal(direct.result.econ.net,0);
assert.equal(direct.result.dealer.profit,770);
assert.equal(direct.deal.maintenance,v.maintenance);
assert.equal(direct.deal.serviceCost,v.serviceCost);
assert.equal(direct.deal.quote,'');
assert.equal(direct.discount,4066);
assert.equal(direct.savings,round(q.allIn-direct.result.allIn));
assert.equal(direct.monthlySavings,round(q.payment-direct.result.payment));
const conservative=optimize(v,{noCredits:true,cushion:400});
assert.equal(conservative.threshold,46514);
assert.equal(conservative.deal.price,46514);
assert.equal(conservative.cushion,400);
assert.equal(conservative.result.econ.preProfit,400);
assert.equal(conservative.deal.rebates,v.rebates);
assert.equal(optimize(v,{cushion:500}).deal.price,44434);
assert.ok(optimize({...v,price:44000},{noCredits:true}).reason);
assert.ok(optimize({...v,price:43000}).reason);
assert.ok(optimize({...v,incentives:99999}).reason);
for(const cushion of [-1,NaN,Infinity,9000])assert.ok(optimize(v,{cushion}).reason);

// Each alternative replaces the whole cash/rate pair. A larger rebate need not win.
const rate={label:'Low rate',cash:0,mf:.001};
const cash={label:'More cash',cash:2000,mf:.004};
const opt=optimize(v,{allowRemoval:true,programs:[rate,cash]});
assert.equal(opt.program,rate.label);
assert.equal(opt.remove,true);
assert.equal(opt.deal.mf,.001);
assert.equal(opt.deal.rebates,0);
assert.equal(opt.deal.maintenance,0);
assert.equal(opt.deal.serviceCost,0);
assert.equal(opt.deal.due,v.due);
assert.equal(opt.result.payment,410.94);
assert.equal(opt.result.allIn,17382.90);
assert.equal(opt.candidates.length,6);
for(const [i,c] of opt.candidates.entries()){
 assert.ok(c.deal.price>=c.threshold&&c.deal.price<=v.price);
 assert.ok(c.result.valid&&c.result.allIn<=q.allIn);
 assert.ok(i===0||opt.candidates[i-1].result.allIn<=c.result.allIn);
}
const bonus=optimize(v,{allowRemoval:true,programs:[rate,{...cash,cash:3500,mf:.002}]});
assert.equal(bonus.program,cash.label);
assert.equal(bonus.deal.rebates,3500);
assert.equal(bonus.result.payment,377.93);
assert.equal(optimize(v,{programs:[{cash:10,mf:-1},{cash:1,mf:.101},{cash:-1,mf:0},
 {cash:NaN,mf:0},{cash:1,mf:Infinity}]}).candidates.length,1);

// Large signing budgets can force the price above the dealer floor.
// Verify the boundary independently by lowering the selected price one cent.
for(const delayed of [false,true]){
 for(const trade of [-1200,1200]){
  const test={...v,cost:30000,due:7000,trade,delayed,taxMode:'monthly',taxRate:7.5,financedFees:400};
  const best=optimize(test);
  assert.ok(best.deal.price>best.threshold);
  assert.equal(best.result.cap,best.result.residual);
  assert.equal(best.result.maximumDue,test.due);
  assert.equal(model({...best.deal,price:round(best.deal.price-.01)}).valid,false);
 }
}
// The payment at residual is $81.135, represented as $81.13499999999999.
const halfCent={...example({msrp:30050,invoice:20000}),price:28547.50,mf:.00225};
const boundary=optimize(halfCent);
assert.equal(boundary.deal.price,20098.86);
assert.equal(boundary.result.payment,81.14);
assert.equal(boundary.result.maximumDue,halfCent.due);
assert.equal(model({...boundary.deal,price:20098.85}).valid,false);
assert.equal(optimize(boundary.deal).discount,0);

const ad={monthly:350,due:3000,term:36};
assert.equal(adCost(ad),423.61);
assert.equal(adCost({...ad,includesFirst:false}),433.33);
assert.equal(localDate(new Date('2026-12-27T05:59:00Z')),'2026-12-26');
assert.equal(localDate(new Date('2026-12-27T06:00:00Z')),'2026-12-27');
console.log('Dealer economics, buyer cash flows, residual limits, program alternatives and optimizer floor checks passed.');

// A saved customer credit cannot be added again by rerunning optimization.
const loyalty={label:'Loyalty',cash:v.rebates+500,mf:v.mf,credit:{name:'Loyalty',amount:500,expires:'2027-01-04'}};
const accepted=optimize(v,{programs:[loyalty]});
assert.equal(accepted.deal.rebates,1000);
assert.equal(accepted.deal.creditUsed.amount,500);
const reopened=optimize(accepted.deal,{programs:[{...loyalty,cash:1500}]});
assert.equal(reopened.deal.rebates,1000);
assert.equal(reopened.candidates.length,1);
const alt=optimize(accepted.deal,{programs:[{label:'Other lender',cash:1500,mf:0.001}]});
assert.equal(alt.deal.creditUsed,null);
assert.equal(alt.deal.rebates,1500);
