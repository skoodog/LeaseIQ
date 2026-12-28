import assert from 'node:assert/strict';
import {quoteRequest,mountRequest} from '../dist/request.mjs';

const vehicle={year:2027,make:'Kia',model:'Telluride Hybrid',trim:'AWD X-Line SX 4dr SUV',invoice:54127};
const v={term:36,miles:10000,due:3982,trade:7788,cost:54127,price:55100,target:777,quote:690,mf:0.00346};
const base={vehicle,...v};
const minimal=quoteRequest(base).text;
assert.equal(minimal,quoteRequest({vehicle,term:36,miles:10000}).text);
assert.match(minimal,/First payment \+ required fees and tax only at signing/);
assert.doesNotMatch(minimal,/ZIP|undefined|null|stock|\$/);
for(const email of [true,false]){
 const {text}=quoteRequest({...base,email,zip:'02109',stock:'#A-0012',miles:'12,000'});
 for(const phrase of ['2027 Kia Telluride Hybrid AWD X-Line SX 4dr SUV','36 months','12,000 miles/year',
    '02109','A-0012','VIN','MSRP',email?'who qualifies':'eligibility','money factors','residual','fees','tax','expir','optional add-ons']){
   assert.ok(text.includes(phrase),phrase);
 }
 assert.doesNotMatch(text,/3982|7788|54127|55100|777|690|0\.00346|trade|budget|markup|invoice/i);
 assert.equal(text.includes('•'),email);
 const cash=quoteRequest({...base,email,exact:true,due:'$1,234.05'}).text;
 assert.match(cash,/\$1,234\.05 total.*at signing/);
 assert.doesNotMatch(cash,/no cash down/i);
 assert.match(quoteRequest({...base,email,exact:true,due:0}).text,/\$0 total/);
}
for(const invalid of [{vehicle:{}},{term:''},{term:'-2'},{term:121},{term:'35.5'},{miles:'1,,500'},
  {miles:0},{zip:'1234'},{zip:'1234A'},{stock:'<iframe>'},{exact:true,due:''},{exact:true,due:-1},
  {exact:true,due:'$1,23.50'},{exact:true,due:'2.345'}]){
 const result=quoteRequest({...base,...invalid});
 assert.ok(result.error&&!result.text);
}

// Exercise the live form and clipboard-denied path without browser permissions.
const controls={};
const root={
 set innerHTML(html){
  for(const [,name,value] of html.matchAll(/data-request="(\w+)"(?:[^>]*? value="([^"]*)")?/g)){
   controls[name]={value:value??'',isConnected:true,setAttribute(k,v){this[k]=v},
    focus(){this.focused=true},select(){this.selected=true}};
  }
 },
 querySelector(key){return controls[key.split('"')[1]]}
};
mountRequest(root,{state:{vehicle,v},ico:()=>'',esc:String});
const c=controls;
assert.equal(c.preview.textContent,minimal);
assert.equal(c.due.value,'');
c.mode.value='exact';
c.mode.onchange();
assert.ok(c.copy.disabled&&!c.error.hidden&&c.preview.hidden);
c.due.value='350';
c.due.oninput();
assert.ok(!c.copy.disabled&&c.error.hidden);
assert.match(c.preview.textContent,/\$350 total/);
c.long.onclick();
assert.equal(c.long['aria-pressed'],'true');
assert.match(c.preview.textContent,/worksheet/);
await c.copy.onclick();
assert.equal(c.manual.value,c.preview.textContent);
assert.ok(c.manual.selected&&!c.manual.hidden);
c.mode.value='minimum';
c.mode.onchange();
assert.ok(c.manual.hidden);
assert.doesNotMatch(c.preview.textContent,/\$350/);
assert.equal(v.due,3982);
console.log('Quote requests passed for text, email, private fields, cash timing, validation and manual copy.');
