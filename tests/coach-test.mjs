import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advice,simulate,steps,scenes,shortcuts} from '../dist/guide-data.mjs';
import {screens,targets} from '../dist/guide.mjs';
import {example,model} from '../dist/consumer.mjs';
import {prepare} from '../dist/economics.mjs';
import prices from '../dist/prices.json' with {type:'json'};

const car=prices[0],v=prepare(example(car),car);
function context(overrides={}){
 const deal={...v,...overrides};
 return {car,v:deal,r:model(deal),offer:{...deal,price:deal.price-500},example:true};
}
const ctx=context(), copy=structuredClone(ctx);
const unknown=context({cost:''}),bad=context({due:0}),expired=context({creditUsed:{expires:'2000-01-01'}});
const screensAndControls=new Set([...screens,...Object.keys(targets)]);
assert.equal(new Set(steps).size,27);
assert.equal(scenes.length,12);
assert(!unknown.r.known&&unknown.r.valid);
assert(!bad.r.valid);
for(const key of [...steps,...shortcuts]){
 assert(screensAndControls.has(key),'Unmapped stop '+key);
}
const topics=new Set([...steps,...shortcuts,...scenes.map(([key])=>key),'good','start','savings','unknown']);
for(const c of [ctx,unknown,bad,expired,context({maintenance:950,serviceCost:500}),context({term:'',miles:''}),context({quote:845,delayed:true,taxMode:'monthly',taxRate:7})]){
 for(const key of topics){
  const a=advice(key,c);
  assert(a.title&&a.detail&&screensAndControls.has(a.target),key);
  assert.doesNotMatch(JSON.stringify(a),/NaN|Infinity|undefined/,key);
  if(key!=='unknown')assert(a.script,key);
  assert.doesNotMatch(a.script,/holdback|effective cost|profit margin|credit estimate|\$1,934\.53|\$1,402\.69/i,key);
  for(const related of a.related)topics.add(related);
 }
}
assert.match(advice('strategy',ctx).detail,/first payment counts once/);
assert.match(advice('strategy',context({delayed:true})).detail,/first payment comes later/);
assert.match(advice('early',context({noBuy:true})).detail,/no purchase option/);
assert.match(advice('swap',ctx).detail,/price cut/);
assert.match(advice('waterfall',unknown).detail,/Enter a vehicle cost/);
assert(advice('optimizer',ctx).detail.includes(ctx.r.econ.before.toLocaleString('en-US')));
assert.match(advice('profits',ctx).detail,/\$1,402\.69 before dealer credits and \$1,934\.53 after/);
assert.doesNotMatch(advice('dealer',ctx).detail,/\$1,934\.53/);
assert.match(advice('profits',unknown).detail,/Enter a vehicle cost/);
assert.match(advice('optimizer',expired).detail,/expired/);
assert.doesNotMatch(advice('optimizer',expired).script,/\$/);
assert.match(advice('breakdown',ctx).detail,/\$58,741\.02 adjusted cost/);
assert.match(advice('counter',ctx).detail,/\$537\.25/);
assert.match(advice('maintenance',context({maintenance:1050})).detail,/saves/);
const scenarios=[
 ['What if I get $1,000 off?','$760.33','$1,074.15 less'],
 ['What if $1000 down?','$2,651.71 due','$801.71'],
 ['$2000 DAS', 'signing cash', '$821.71'],
 ['$2,000 at signing','$2,000.00 due','$821.71'],
 ['$699 a month','$57,102.05','$699.00 per month'],
 ['MF .0015','$741.62'],
 ['What if MF .0024?', 'hold the current bill'],
 ['They offered $810 a month','$18.98 above'],
 ['Can you reduce the price to $59,100?','$760.33'],
 ['lower the selling price by 1k','$760.33'],
 ['What if $800 due at signing?','Minimum'],
];
for(const [q,...expect] of scenarios){
 const a=simulate(q,ctx);
 assert(a&&screensAndControls.has(a.target),q);
 for(const s of expect)assert(a.detail.includes(s),q+' '+a.detail);
}
for(const q of ['refinance after 12 payments', 'buyout loan $600 a month', 'discount rate 5%','$1000 off and $2000 down','take $100 off a month','MF 0.001 more','My budget','-$20 down','trade $5000','a $1,000 rebate']){
 assert.equal(simulate(q,ctx),null,q);
}
assert.match(simulate('$1000 off',bad).title,/Check/);
assert.match(simulate('$1000 off',expired).detail,/expired/);
assert.deepEqual(ctx,copy);
const sw=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
for(const f of ['guide-data.mjs','guide.mjs','guide.css','intents.mjs'])assert(sw.includes('./'+f));
console.log(steps.length,'tour stops,',shortcuts.length,'shortcuts,',scenes.length,'dealer situations and quote simulations passed.');

