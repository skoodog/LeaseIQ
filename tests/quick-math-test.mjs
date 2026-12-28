import assert from 'node:assert/strict';
import {compareQuick} from '../dist/quick-math.mjs';
import {model,extras} from '../dist/consumer.mjs';
import {defaults} from '../dist/lease-engine.mjs';

const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,`${a} expected ${b}`);
const offer={payment:500,due:500,miles:12000,term:36};
const basis={rate:0,driving:12000};
const same=compareQuick(offer,offer,basis);
assert.ok(same.valid);
assert.deepEqual(same.errors,[]);
assert.deepEqual(same.warnings,[]);
assert.deepEqual(same.a,{remaining:35,signing:500,excess:0,overage:0,end:0,total:18000,
  npv:18000,perMonth:500,pvMonthly:500});
assert.equal(same.gap,0);
assert.equal(same.monthlyGap,0);
assert.equal(same.ceiling,500);

// Lower advertised monthly bill costs $400 more because of the extra upfront payment.
const lower={...offer,payment:'440',due:'3000.00',deposit:'',trade:''};
const reversal=compareQuick(offer,lower,basis);
assert.equal(reversal.b.total,18400);
assert.equal(reversal.gap,400);
near(reversal.monthlyGap,400/36);
assert.equal(reversal.ceiling,428.57);

// Deferring the first payment shifts all 36 bills, including one to maturity.
const later={...offer,delayed:true,due:0};
const mixed=compareQuick(offer,later,{...basis,rate:'6'});
near(mixed.b.npv,mixed.a.npv*1.06**(-1/12));
near(mixed.b.pvMonthly,500*1.06**(-1/12));
near(mixed.b.total,mixed.a.total);
assert.equal(mixed.b.remaining,36);
assert.ok(mixed.gap<0&&mixed.ceiling>500);

// Deposit fully refunded at return. Only its opportunity cost remains.
const deposit=compareQuick(offer,{...offer,due:2000,deposit:1500},{...basis,rate:6});
near(deposit.gap,1500-1500/1.06**3);
assert.equal(deposit.b.total,deposit.a.total);
assert.equal(deposit.b.end,-1500);
assert.ok(deposit.ceiling<500);

const shortMiles={...offer,trade:2150.37,disposition:495,miles:10000};
const incomplete=compareQuick(offer,shortMiles,basis);
assert.ok(incomplete.valid&&incomplete.warnings.length>=1);
assert.equal(incomplete.b.excess,6000);
assert.equal(incomplete.b.overage,null);
assert.equal(incomplete.b.total,20645.37);
assert.equal(incomplete.gap,null);
assert.equal(incomplete.monthlyGap,null);
assert.equal(incomplete.ceiling,null);
const miles=compareQuick(offer,{...shortMiles,perMile:'.25'},basis);
assert.equal(miles.b.overage,1500);
assert.equal(miles.b.total,22145.37);
assert.equal(miles.gap,4145.37);
assert.equal(miles.b.signing,2650.37);
assert.equal(miles.b.end,1995);
assert.equal(compareQuick(offer,{...shortMiles,perMile:0},basis).b.overage,0);
const unmatched=compareQuick(offer,{...offer,term:39},basis);
assert.equal(unmatched.b.total,19500);
assert.ok(unmatched.valid&&unmatched.warnings.length);
assert.equal(unmatched.gap,null);
assert.equal(unmatched.ceiling,null);
const impossible=compareQuick(offer,{...offer,due:18000.01},basis);
assert.ok(impossible.warnings.length);
assert.equal(impossible.ceiling,null);
assert.equal(compareQuick(offer,{...offer,due:18000},basis).ceiling,0);
const cashLimited=compareQuick(offer,{...offer,due:1000,deposit:600,payment:400},basis);
assert.equal(cashLimited.ceiling,400);
assert.ok(cashLimited.warnings.length);

for(const broken of [{term:1},{term:36.5},{term:121},{payment:''},{payment:-1},{payment:null},{payment:3.009},
  {deposit:1},{deposit:501,delayed:true},{trade:-10},{due:0},{due:'  '},{miles:NaN},{miles:-1},
  {perMile:-1},{perMile:'bad'},{delayed:'false'},{disposition:Infinity}]){
  const r=compareQuick({...offer,...broken},offer,basis);
  assert.ok(!r.valid&&r.errors.length&&r.a===null&&r.gap===null);
}
for(const invalid of [{rate:' '},{rate:-1},{rate:1001},{driving:-1},{driving:undefined}]){
  assert.equal(compareQuick(offer,offer,{...basis,...invalid}).valid,false);
}
assert.equal(compareQuick().valid,false);

// Independent reconciliation with the full worksheet, then test the boundary
// by adding one cent to each returned ceiling under mixed payment timings.
let checks=0;
for(const rate of [0,0.001,5.904,25,100]){
  for(const delayed of [false,true]){
    for(const term of [24,27,36,39,48,60]){
      const v={...defaults,...extras,rate,delayed,term,trade:399.99,disposition:395,
        miles:10000,driving:12200,perMile:0.22};
      const full=model(v);
      assert.equal(full.valid,true);
      const a={...v,payment:full.payment};
      for(const b of [{...a,delayed:!delayed,due:3221.56,deposit:700},{...a,due:2700.57},a]){
        const basis={rate,driving:v.driving};
        const r=compareQuick(a,b,basis);
        assert.ok(r.valid&&r.ceiling!==null);
        near(r.a.total,full.allIn);
        near(r.a.npv,full.customer.npv);
        near(r.a.perMonth,full.perMonth);
        if(a===b)assert.equal(r.ceiling,a.payment);
        const gap=payment=>compareQuick(a,{...b,payment},basis).gap;
        assert.ok(gap(r.ceiling)<=1e-7);
        assert.ok(gap(r.ceiling+0.01)>0);
        checks++;
      }
    }
  }
}
console.log(`Quick quotes passed, including ${checks} discounted payment boundary checks.`);
