import assert from 'node:assert/strict';
import offers from '../dist/offers.json' with {type:'json'};
import programs from '../dist/programs.json' with {type:'json'};
import specials from '../dist/specials.json' with {type:'json'};
import vehicles from '../dist/prices.json' with {type:'json'};
import {adCost} from '../dist/optimizer.mjs';
const brands=new Set(programs.map(p=>p.make));
const seen=new Set();
for(const a of [...offers,...vehicles]){
 assert.ok(brands.has(a.make),a.make);
}
for(const p of programs)assert.equal(new URL(p.url).protocol,'https:');
for(const a of [...offers,...specials]){
 assert.ok(a.expires>=a.checked&&(!a.starts||a.starts<=a.expires));
 assert.ok(a.eligibility&&a.region&&a.make&&a.year&&a.model);
 assert.equal(new URL(a.source).protocol,'https:');
}
for(const a of offers){
 const key=[a.make,a.model,a.trim,a.year,a.monthly,a.due,a.term,a.region].join('|');
 assert.ok(!seen.has(key),key);
 seen.add(key);
 assert.ok(a.term>0&&Number.isInteger(a.term)&&a.monthly>0&&a.due>=0,key);
 if(a.due===0)assert.equal(a.includesFirst,false);
 assert.equal(adCost(a),Math.round(100*(a.monthly*(a.term-(a.includesFirst===false?0:1))+a.due)/a.term)/100);
}
for(const p of specials)assert.ok(p.name&&p.amount>0&&p.stacking&&typeof p.included==='boolean');
console.log(offers.length+' dated ads, '+specials.length+' incentive references and '+brands.size+' brand offer pages validated.');
