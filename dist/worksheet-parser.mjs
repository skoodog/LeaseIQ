// Local, conservative US lease worksheet reader. Return only labeled, numeric
// candidates for review. Never infer a missing tax, buy rate, or drive-off.
const labels = [
  ['msrp', /(?:total |vehicle |full )?msrp(?: \((?:sticker|incl(?:uding)?\.? destination)\))?|(?:window )?sticker(?: price)?|manufacturer'?s suggested retail price/],
  ['price', /(?:(?:vehicle|agreed|negotiated|adjusted|total) )?(?:selling|sale|sales|agreed|negotiated) price(?: of (?:the )?vehicle)?|agreed upon price|agreed(?: upon)? value of (?:the )?vehicle/],
  ['due', /(?:(?:total|net) )?(?:(?:amount|cash|cash amount) )?due (?:at|on|upon) (?:lease )?(?:signing(?: or delivery)?|delivery|inception)|(?:total )?drive[ -]?off(?: (?:costs?|amount))?|(?:total )?cash at signing/],
  ['term', /(?:lease )?term(?: (?:in )?\(?(?:months?|mos?\.?)\)?)?|(?:total number|number|no\.?) of (?:monthly )?payments/],
  ['miles', /(?:annual|yearly) (?:mileage|miles)(?: (?:allowance|limit))?|(?:mileage|miles?|mi)(?: allowance)?(?: per | *\/ *)(?:year|yr|annum)|allowed miles per year/],
  ['annualOnly', /(?:lease )?(?:mileage|miles)(?: (?:allowance|limit))?/],
  ['grossCap', /gross cap(?:italized)?(?:\.)?(?: cost)?/],
  ['cap', /(?:adjusted|adj\.?|net) cap(?:italized)?\.?(?: cost| amount)?/],
  ['res', /(?:residual(?: value)?|rv) *(?:%|pct\.?|percentage|percent|rate|\(%\))/],
  ['residual', /(?:contractual |contract |lease )?(?:residual(?: value| amount)?|rv)(?: \(\$\))?/],
  ['totalRent', /(?:total (?:lease )?)?rent charges?(?: (?:for|over) (?:the )?(?:lease )?term| \(total\))?/],
  ['mf', /(?:lease |quoted |contract )?money ?factor(?: \(mf\))?|mf|lease factor/],
  ['monthlyTax', /monthly (?:sales |use |lease )?tax(?:es)?|(?:sales )?tax(?:es)? (?:per month|monthly)|(?:sales )?tax *\/ *mo/],
  ['pretax', /base (?:monthly |periodic )?payment|(?:pre[ -]?tax|before tax) (?:monthly )?(?:payment|pmt)|(?:monthly (?:payment|pmt)|base payment) (?:\(?(?:pre[ -]?tax|before tax|excl(?:uding)?\.? tax|without tax|w\/o tax)(?:es)?\)?)/],
  ['quote', /(?:total |quoted |estimated )?(?:monthly|mo\.?) (?:lease )?(?:payment|pmt|pymt)(?: \(?(?:incl(?:uding)?\.? tax|with tax|w\/tax|after tax|tax included)\)?)?|(?:lease )?payment (?:per month|including tax|with tax)|(?:monthly payment|payment) \(incl\. tax\)|total monthly lease payment|payment *\/ *mo/],
  ['rebates', /(?:(?:total|customer|manufacturer|factory|lease) ){0,2}rebates?(?: (?:and|&) incentives)?|lease cash|customer cash/],
  ['disposition', /(?:lease[ -]end )?(?:disposition|turn[ -]?in) fee(?: \(if returned\))?/],
  ['buyFee', /(?:lease[ -]end )?(?:purchase[ -]option|buy[ -]?out) fee(?: at (?:the )?end of (?:the )?lease)?/]
].map(([key,re])=>[key,new RegExp('^(?:'+re.source+')(?=$|[\\s:=#$…(.–—-])','i')]);

const clean = s=>s.trim().replace(/^(?:[:=#…]+|\.(?: *\.)+|[-–—](?=\s))\s*/,'');
const number = /^(?:USD\s*)?(\$?)\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)(%|\s+%|k\b)?/i;
const month = /^\s*(?:(?:per\s+|\/\s*)?(?:months?|mos?\.?|mths?)\b\.?)/i;
const annual = /^\s*(?:(?:mi(?:les?)?\.?)\s*)?(?:per\s+|\/\s*|a\s+)(?:year|yr|annum)\b\.?/i;
const dollars = new Set(['msrp','price','quote','pretax','monthlyTax','due','grossCap','cap','totalRent','buyFee','disposition','rebates']);
function start(s){
 for(const [key,re] of labels){
  const m=re.exec(s);
  if(m)return [key,clean(s.slice(m[0].length))];
 }
 return null;
}
function amount(key,s){
 // A rebate is sometimes displayed as a subtraction.
 if(key==='rebates')s=s.replace(/^[-−]\s*/,'');
 const bracket=s.startsWith('(');
 if(bracket&&!['rebates','residual','res'].includes(key))return null;
 if(bracket)s=s.slice(1).trimStart();
 const m=number.exec(s);
 if(!m)return null;
 let rest=s.slice(m[0].length);
 const unit=(m[3]||'').trim().toLowerCase();
 if(bracket){
  if(!/^\s*\)/.test(rest))return null;
  rest=rest.replace(/^\s*\)/,'');
 }
 const n=Number(m[2].replaceAll(',',''));
 if(!Number.isFinite(n)||n>1e8)return null;
 if(key==='residual'&&unit==='%')key='res';
 if(unit==='%'&&key!=='res'||unit==='k'&&!['miles','annualOnly'].includes(key))return null;
 if(m[1]&&!dollars.has(key)&&key!=='residual')return null;
 if(dollars.has(key)||key==='residual'){
  if(/\.\d{3}/.test(m[2]))return null;
  if(key==='residual'&&!m[1]&&n<=100)return null;
  if(['msrp','price','cap','grossCap'].includes(key)&&n===0)return null;
  if(['quote','pretax','monthlyTax'].includes(key))rest=rest.replace(month,'');
 }else if(key==='mf'){
  if(n>0.1)return null;
 }else if(key==='term'){
  if(!Number.isInteger(n)||n<2||n>120)return null;
  rest=rest.replace(month,'');
 }else if(key==='res'){
  if(n>100||(!unit&&n>0&&n<=1))return null;
 }else if(key==='miles'||key==='annualOnly'){
  if(key==='annualOnly'&&!annual.test(rest))return null;
  rest=rest.replace(annual,'').replace(/^\s*(?:mi|miles?)\b\.?/i,'');
  const miles=n*(unit==='k'?1000:1);
  if(!Number.isInteger(miles)||miles<=0||miles>200000)return null;
  return ['miles',miles,rest];
 }
 return [key,n,rest];
}

export function parseWorksheet(text){
 if(typeof text!=='string'||text.length>120000)return {};
 const rows=text.normalize('NFKC').replace(/[’‘]/g,"'").split(/[\r\n|;•]+/)
  .map(s=>s.trim().replace(/^(?:\([a-z]\)|[a-z0-9]{1,2}[.)])\s+/i,'').replace(/\s+/g,' ')).filter(Boolean);
 const found=new Map();
 const add=([key,n])=>{
  if(!found.has(key))found.set(key,n);
  else if(found.get(key)!==n)found.set(key,null); // Conflicting quotes require a choice.
 };
 for(let i=0;i<rows.length;i++){
  let s=rows[i];
  if(s.length>4096)continue;
  // Unlabeled term/mileage shorthand must include both units.
  if(/^\d{1,3} *(?:months?|mos?\.?)\b/i.test(s))s='Term '+s;
  let part=start(s);
  if(part&&!part[1]&&rows[i+1]){
   // iPhone text selection can separate a label from its value. Never
   // silently pair the last heading in a column with the first amount.
   if(i&&start(rows[i-1])?.[1]==='')continue;
   if(/^[-−($\d.]|^USD\b/i.test(rows[i+1]))part[1]=rows[++i];
  }
  const accepted=[];
  while(part){
   const [key,raw]=part;
   const item=amount(key,raw);
   if(!item)break;
   let rest=item[2];
   const pending=[item];
   if(['residual','res'].includes(item[0])){
    const second=amount(item[0]==='res'?'residual':'res',rest.replace(/^\s*\/?\s*/,''));
    if(second&&item[0]!==second[0]&&(second[0]!=='res'||rest.includes('%'))){pending.push(second);rest=second[2]}
   }
   if(item[0]==='term'&&/^\s*[/,·-]?\s*\d/i.test(rest)){
    const miles=amount('annualOnly',rest.replace(/^\s*[/,·-]?\s*/, ''));
    if(miles){pending.push(miles);rest=miles[2]}
   }
   if(item[0]==='quote'&&/^\s+(?:\(?(?:including tax|incl\.? tax|with tax|after tax|tax included)\)?)$/i.test(rest))rest='';
   if(item[0]==='due'&&/^\s+\(?(?:incl\.?|including|includes) (?:the )?(?:1st|first) (?:monthly )?payment\)?$/i.test(rest))rest='';
   if(!rest.trim()||/^\s*\.$/.test(rest)){accepted.push(...pending);break}
   // Only consume a trailing column when it starts with a recognized label.
   if(!/^[\s,·]/.test(rest))break;
   part=start(rest.replace(/^[\s,·]+/,''));
   if(!part)break;
   accepted.push(...pending);
  }
  accepted.forEach(add);
 }
 return Object.fromEntries([...found].filter(([,v])=>v!=null));
}
