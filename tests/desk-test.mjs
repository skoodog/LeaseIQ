import {matchTargets,fromState} from '../dist/desk.mjs';
import {compareQuick} from '../dist/quick-math.mjs';
import {intent} from '../dist/intents.mjs';
import {model,example} from '../dist/consumer.mjs';
import {prepare,defaultCar} from '../dist/economics.mjs';
import cars from '../dist/prices.json' with {type:'json'};
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const a={term:36,miles:12000,due:500,payment:500}, b={...a,payment:440,due:3000};
const zero={rate:0,driving:12000};
assert.equal(matchTargets(a,b,zero).bill,428.57);
assert.equal(matchTargets(b,a,zero).cash,2600);
assert.equal(matchTargets(b,a,zero).label,'A');
assert.equal(matchTargets(a,{...b,term:24},zero),null);
assert.equal(matchTargets(a,{...b,miles:10000},zero),null);
assert.equal(matchTargets(a,a,zero),null);
assert.equal(matchTargets(a,{...b,due:5000,payment:750,deposit:3500},zero).cash,null);
let checks=0;
for(const rate of [0,3.75,6.91,9])for(const term of [12,24,36,39,48,60])for(const delayed of [true,false])for(const amount of [350,450,510,700]){
 const base={...a,term},other={...b,term,delayed,payment:amount,deposit:500,trade:1200.11,disposition:400,miles:12500,perMile:.25};
 const common={rate,driving:13500};
 base.perMile=.29;
 const {label,offer,cash,bill}=matchTargets(base,other,common);
 const reference=label==='A'?other:base;
 for(const [k,val] of [['due',cash],['payment',bill]]){
  if(val==null)continue;
  const at=compareQuick(reference,{...offer,[k]:val},common);
  assert(at.valid&&at.gap<=1e-6);
  const above=compareQuick(reference,{...offer,[k]:val+.01},common);
  assert(!above.valid||above.gap>0);
  checks++;
 }
}
const vehicle=defaultCar(cars),v=prepare(example(vehicle),vehicle);
assert.equal(fromState({vehicle,v}).payment,model(v).payment);
assert.equal(fromState({vehicle,v:{...v,quote:725}}).payment,725);
assert.equal(fromState({vehicle,v:{...v,quote:725}}).basis,'unknown');
assert.equal(fromState({vehicle,v:{...v,creditUsed:{expires:'2000-01-01'}}}),null);
for(const [text,topic] of [['compare two quotes','negotiate'],['check on signing day','signCheck'],['get quotes','request']])assert.equal(intent(text),topic);
const app=readFileSync('dist/app.js','utf8');
const scope={v:{...v,driving:15000,perMile:.25},linkRate(){},setfield(){},document:{querySelector(){return {}}},$(){return {}},update(){scope.current=model(scope.v)},toast(){},num:String,usd:String};
runInNewContext(app.slice(app.indexOf('function kiaRates'),app.indexOf('function changeInputs'))+';kiaRates(false);',scope);
assert.equal(scope.v.driving,15000);
assert.equal(scope.current.overage,3750);
const assets=readFileSync('dist/sw.js','utf8').match(/const assets=\[([^\]]+)\]/)[1].split(',').map(a=>a.trim().replaceAll("'",""));
for(const file of assets)assert.ok(existsSync('dist/'+file),file);
for(const src of assets.filter(x=>x.endsWith('.js')||x.endsWith('.mjs'))){
 for(const [,file] of readFileSync('dist/'+src,'utf8').matchAll(/from ['"](\.\/[^'"]+)['"]/g))assert.ok(assets.includes(file),file);
}
console.log(checks+' cash or payment ceilings, imports, 15k-mile protection, coach topics and '+assets.length+' offline files passed.');
