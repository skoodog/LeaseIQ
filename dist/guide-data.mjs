import {monthlyImpact,concession} from './strategy.mjs';
import {exitValue} from './end-value.mjs';
import {model,round,budgetPrice} from './consumer.mjs';
import {optimize,localDate} from './optimizer.mjs';

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const $=n=>money.format(+n), num=n=>Number(n).toLocaleString('en-US');
const pair=(target,title,detail,script,related=[])=>({target,title,detail,script,related});

// Each stop maps to a real control, group or modal. No demo quote replaces the user's draft.
export const chapters=[
 ['Get a quote',['vehicle','offers','incentives','worksheet','audit']],
 ['Rebuild the payment',['price','signing','factor','term','fees','maintenance','mileage','payment','strategy']],
 ['Read the economics',['chart','discount','invoice','inventory','holdback','waterfall','depreciation','resale']],
 ['Negotiate and verify',['optimizer','counter','compare','dealer','final']]
];
export const steps=chapters.flatMap(([,topics])=>topics);
export const shortcuts=['request','negotiate','signCheck','swap','early','loans','residual','taxes','trade','return','budget','saved','breakdown','profits','export','sources'];
export const scenes=[
 ['prepare','I’m heading to the dealership'],
 ['monthlyPitch','“What payment can you afford?”'],
 ['signing','“We can lower it if you put more down.”'],
 ['factor','“That’s the rate we have.”'],
 ['swap','“A higher rate gets you a lower price.”'],
 ['early','“You can always refinance later.”'],
 ['resale','“We can roll your equity into another lease.”'],
 ['required','“The package is mandatory.”'],
 ['incentives','“We included every discount.”'],
 ['pressure','“This price is only good today.”'],
 ['counter','I’m ready to make a counteroffer'],
 ['final','They handed me the contract']
];
export const links=[
 ['Federal Reserve · Negotiating a lease','https://www.federalreserve.gov/pubs/leasing/resource/negotiate/what.htm'],
 ['Federal Reserve · Lease rates','https://www.federalreserve.gov/pubs/leasing/resource/different/rate.htm'],
 ['Federal Reserve · Rent charges','https://www.federalreserve.gov/pubs/leasing/resource/consider/ongoing_info6.htm'],
 ['Federal Reserve · Early termination','https://www.federalreserve.gov/pubs/leasing/resource/different/early.htm'],
 ['Texas Comptroller · Lease buyout tax','https://comptroller.texas.gov/taxes/publications/96-254/leases.php'],
 ['FTC · Reading dealer promotions','https://consumer.ftc.gov/articles/car-dealer-ads-and-promotions-know-you-go'],
 ['Regulation M · Lease disclosures','https://www.ecfr.gov/current/title-12/chapter-X/part-1013/section-1013.4']
];
export function advice(key,ctx){
 const {v,r,car,saved=0,adCount=0,offer,example=false}=ctx;
 const vehicle=[car.year,car.make,car.model,car.trim].filter(Boolean).join(' ');
 const expired=v.creditUsed?.expires<localDate();
 const ok=r.valid&&!expired,known=ok&&r.known;
 const terms=+v.term>=2&&v.miles!==''&&+v.miles>=0?`${v.term} months and ${num(v.miles)} miles a year`:'the same term and annual mileage';
 const cash=ok?$(v.due):'the same amount';
 const tax=v.taxMode==='none'?'before tax':v.taxMode==='monthly'?'with monthly tax':'with tax upfront';
 const issue=ok?'':expired?'This saved rebate expired. Update customer rebates before using this estimate.':`Check your inputs first. ${r.errors?.[0]||'Some lease terms are missing.'}`;
 const quoted=v.quote!==''&&v.quote!=null&&+v.quote>=0;
 const delta=quoted&&ok?round(+v.quote-r.payment):0;
 const difference=!quoted?'Enter the dealer’s payment to check it.':!delta?'The entered payment matches to the cent.':`The dealer’s payment is ${$(Math.abs(delta))} ${delta>0?'higher':'lower'} per month. Compare tax, fees, rebates and financing line by line.`;
 const first=`Could I get a written lease worksheet for the ${vehicle} at ${terms}? Please separate selling price, rebates, fees, taxes, cash due, residual and rent charge.`;
 const protection='Keep this estimate private. The dealer’s actual costs can differ.';
 const e=r.econ;
 switch(key){
 case 'request':return pair('request','Get matching written quotes',
  'Start with one vehicle, the same term and mileage. Ask several dealers for the same cash due. Copy the text or email and check the VIN, fees and eligibility before you send it.',
  first,['negotiate','audit']);
 case 'negotiate':return pair('negotiate','Compare two quick quotes',
  'Enter both bills and signing totals, or load a saved deal. Confirm tax and first-payment timing. Set your annual driving, add return costs and compare the full cost. Pick a lower payment or less cash due to update the request.',
  'Could you beat the competing quote without adding cash at signing, changing the term or cutting the mileage?',['request','signCheck','counter']);
 case 'signCheck':return pair('signCheck','Check the agreement you’re about to sign',
  'Pin a written offer from a saved deal or the dashboard. Check the same VIN and tax basis. Enter the actual contract figures or confirm each match. Resolve every changed and unchecked line before signing.',
  'Could we reconcile these changes with the written offer before I sign?',['breakdown','audit']);
 case 'vehicle':return pair('vehicle','Choose the exact vehicle',
  'Use Change vehicle to match the year, model and trim. Check the sticker against the listing. Save your current deal before selecting a different car. You can enter a missing model manually.',
  'Is this exact vehicle in stock? Could you send me the window sticker, VIN and installed options?',['sources','saved']);
 case 'offers':return pair('offers','Look past the advertised payment',
  'Filter the ads by market and model. Effective monthly cost spreads the signing cash and remaining payments over the term. Open an ad for its dates and exclusions.'+(adCount?' There '+(adCount===1?'is one matching ad.':'are '+adCount+' model-year matches.'):' Check the brand’s ZIP search for local terms.'),
  'Can you match this offer on the same trim and mileage? What would I pay at signing and each month including taxes and fees?',['incentives','signing']);
 case 'incentives':return pair('incentives','Verify each incentive',
  (expired?'Your saved rebate has expired. Update it before comparing quotes. ':'')+'Check the dates, ZIP, lender and household rules. Confirm that credits can be combined. Only enter a rebate once, even if it appears in both an ad and the worksheet.',
  'Can you list each incentive I qualify for and show which ones are already in the price? Does taking the rebate change my rate?',['offers','optimizer']);
 case 'worksheet':case 'prepare':case 'start':case 'greeting':return pair('worksheet','Get the numbers in writing',
  `Start with an itemized lease worksheet. Match the vehicle, ${terms}. ${example?'These are example figures. Replace them with the written offer.':'Check the payment, cash due and full cost together.'}`,first,['audit','payment']);
 case 'audit':return pair('audit','Find the rate on your worksheet',
  'Paste labeled numbers without personal details and tap Read numbers, or type the term, adjusted cost, residual and total rent or pre-tax payment. Verify the entries. An implied rate can show a markup only if you also confirm the lender’s base factor.',
  'Could you show the adjusted capitalized cost, residual in dollars, total rent charge, and lender’s base factor for my tier?',['factor','swap']);
 case 'strategy':{
  const x=ok&&monthlyImpact(v,r);
  return pair('strategy','See what signing cash adds',
   ok?`The bill is ${$(r.payment)} per month ${tax}. ${v.delayed?'The first payment comes later.':'The first payment counts once.'} Extra signing cash of ${$(x.signing)} adds ${$(x.signingPer)} per month at ${num(v.rate)}%. Including any trade equity and return costs, the monthly average is ${$(r.perMonth)}. Equal payments with the same present value would be ${$(x.equivalent)}.`:issue,
   'Please show all the cash due today, which payment it covers, and the payment schedule with no down payment.',['signing','discount','swap']);
 }
 case 'swap':{
  const mf=Number((+v.mf+.0004).toFixed(6));
  const deal=ok&&concession(v,r,{mf,due:+v.due,target:r.payment});
  const test=deal?`For example, a factor of ${mf.toFixed(6).replace(/0$/,'')} needs a price cut of ${$(deal.cut)} to keep the current bill and cash due. `:'';
  return pair('swap','Trade a higher rate for a price cut',
   ok?test+'Enter the actual offer in Payment strategy. Keep term, mileage, fees and rebates fixed. Check that the bill fits and that discounted cost holds up for the full lease even if you never refinance.':issue,
   `Can you show me the best vehicle price at the lender’s base factor and at the proposed factor, both with ${cash} due at signing and ${terms}? Please list any changes in rebates.`,['factor','early','strategy']);
 }
 case 'early':return pair('early','Check the cost of buying early',
  v.noBuy?'You marked this lease as having no purchase option. Ask the lender what exits are allowed before planning to buy.':'The lease factor usually stays fixed. An early buyout needs a payoff quote including fees and tax. A dealer’s purchase rate can be subsidized or marked up. Compare it with a bank preapproval for the same term and check both paths including any unpaid balance.',
  'Is early purchase allowed? Please show the full payoff including taxes, fees and any credit for unearned rent, plus the price if I wait until maturity.',['swap','resale','loans']);
 case 'loans':return pair('loans','Get the financing offer in writing',
  'A bank or credit union preapproval gives you a benchmark. The dealer may have a promotion or add a markup. Compare the same loan amount and term, including any fees or rebates tied to the rate. Use this for a purchase or buyout. A loan APR alone cannot tell you the cost of a lease.',
  'Please quote the price with and without your financing. Show the APR, term, amount financed, any required extras and total of payments on each offer.',['early','swap','factor']);
 case 'waterfall':return pair('waterfall','Trace the dealer’s estimated profit',
  !ok?issue:!known?'Enter a vehicle cost to estimate earnings. Unknown amounts start at zero.':`Start with ${$(r.frontGross)} in vehicle gross. Deduct interest and direct costs, then add dealer credits. The last bar includes add-ons, retained fees, trade gains or losses and lender compensation. It estimates ${$(r.dealer.profit)} before unentered overhead and tax. ${protection}`,
  'Which fees and add-ons are optional? Please quote the vehicle separately from my trade and any extras.',['holdback','inventory','dealer']);
 case 'resale':{
  const a=ok&&exitValue(v,r);
  const gap=a&&a.grossGap;
  return pair('resale','Compare returning with buying',
   !ok?issue:a.error||`Resale is estimated at ${$(a.value)}, ${$(Math.abs(gap))} ${gap<0?'below':'above'} the residual. ${v.estimatedMarket&&v.brandCurve?'This uses a brand average. ':''}Use Compare brand to test retention at the same age. A normal return gives you no automatic resale credit. ${a.canBuy?'Enter a written bid, buyout, taxes and fees to see what you could keep.':'This lease has no purchase option selected.'}`,
   'Please show the full purchase price, any waived return charges and a separate written offer for my vehicle before we discuss another lease.',['depreciation','early','return']);
 }
 case 'price':return pair('price','Negotiate the vehicle price',
  'Turn the blue dial, tap + or −, or type a price. Use the price before customer rebates. Leave cash due and the rate fixed to isolate the effect.'+(ok?+v.price===+v.msrp?' The price matches MSRP.':` The price is ${$(Math.abs(v.msrp-v.price))} (${(100*Math.abs(v.msrp-v.price)/v.msrp).toFixed(2)}%) ${v.price<=v.msrp?'below':'above'} sticker.`:''),
  'Before we discuss payments or my trade, what’s your best selling price before rebates?',['invoice','savings']);
 case 'signing':return pair('signing','Separate cash due from cash down',
  ok?`Of ${$(v.due)} due, ${$(r.down)} reduces the financed amount. ${v.delayed?'The first installment comes later.':'The first payment is included.'} Enter trade and rebates separately. Keep refundable deposits outside this cost estimate.`:issue,
  'Can you break out the first payment, fees, tax, deposits and down payment? Please quote it again with no cash down and the same vehicle price.',['fees','trade']);
 case 'factor':return pair('factor','Check the money factor',
  ok?`The lender sets a base factor for the vehicle, term, mileage and credit tier. A dealer may mark it up. Enter your quoted decimal or check a worksheet. ${(+v.mf).toFixed(6).replace(/0$/,'')} × 2,400 is about ${(v.mf*2400).toFixed(2)}% annually. Your monthly rent charge is ${$(r.rent)}.`:issue,
  'What is the lender’s base money factor for my credit tier? Is there any markup? Can I see the total rent charge?',['audit','swap','discount']);
 case 'term':return pair('term','Match term, miles and residual',
  `Use the lender’s terms for this exact quote. At ${terms}, check the residual percentage against the worksheet. Request new rates and residuals whenever you change term or mileage.`,
  'Which residual and money factor apply to this exact trim, term and mileage allowance?',['residual','mileage']);
 case 'residual':return pair('residual','Check the lease-end value',
  ok?`The lender’s ${num(v.res)}% residual equals ${$(r.residual)} of the ${$(v.msrp)} sticker. This contract value affects the payment. Projected resale is a separate estimate.`:issue,
  'Please confirm the residual in dollars and as a percentage. What extra fees or taxes would I owe if I bought the car?',['depreciation','return']);
 case 'fees':return pair('fees','Trace fees, taxes and trade',
  'List fees paid at signing separately from fees rolled into the lease. Check the tax setting, then enter rebates and net trade equity. Avoid counting the same charge twice.',
  'Which charges are government fees, which come from the lender and which are yours? Please mark what I pay now and what I finance.',['taxes','trade']);
 case 'trade':return pair('trade','Keep the trade separate',
  'Subtract the payoff from your trade allowance. Enter that net amount, including a minus sign if you owe more. Positive equity counts toward your full cost even though it reduces the payment.',
  'Please show the trade allowance and loan payoff separately. What would the lease cost without the trade?',['signing','breakdown']);
 case 'taxes':return pair('taxes','Match the tax treatment',
  `This calculation is ${tax}. Choose the monthly rate or upfront dollar amount from the lease worksheet. Local rules vary. Check whether the dealer has already rolled any tax into the price.`,
  'Can you show the taxable amount, any tax credits, the tax due now and the tax included in each payment?',['fees','payment']);
 case 'maintenance':case 'required':{
  const without=ok&&+v.maintenance>0?model({...v,maintenance:0,serviceCost:0}):null;
  return pair('maintenance','Price extras separately',
   without?.valid?`Removing the ${$(v.maintenance)} package saves ${$(r.payment-without.payment)} per month and ${$(r.allIn-without.allIn)} through return at the same signing cash. Ask what is covered.`:'Enter the full financed package price to see the impact with financing. Ask for written terms and a quote without the product. Dealer fulfillment cost affects the profit estimate only.',
   'Is this required by the lender or the dealership? Please show me that requirement in writing and quote the same lease without optional extras.',['counter','fees']);
 }
 case 'mileage':return pair('mileage','Plan for your actual driving',
  ok?`You expect ${num(v.driving)} miles a year against ${num(v.miles)} allowed. The estimate adds ${$(r.overage)} for ${num(r.excess)} excess miles. Check the per-mile fee and return charges.`:issue,
  'Could you quote my expected annual mileage and show me the cost of buying extra miles now versus at return?',['return','term']);
 case 'return':return pair('return','Budget for handback',
  ok?`The estimate includes ${$(r.end)} in return costs for mileage, wear and disposition. This assumes you return the vehicle. Ask separately about a buyout, an early exit or a waiver.`:issue,
  'What would I owe at return? Please show me the disposition fee, wear guidelines, mileage charges and any waiver conditions.',['residual','breakdown']);
 case 'payment':return pair('payment','Reconcile the monthly quote',
  ok?`LeaseDial calculates ${$(r.payment)} a month ${tax}. ${difference} The payment includes depreciation and rent, plus any monthly tax you entered.`:issue,
  'Can we reconcile the payment using the adjusted capitalized cost, residual, term, total rent charge and tax?',['factor','breakdown']);
 case 'chart':return pair('chart','Read the cash flows',
  'Drag over the chart to read each month. Your cost tracks what you pay. Profit and Margin separate the selling dealer from the lease owner. The owner’s estimated resale proceeds arrive at return.',
  'Who will own the lease, and which fees are charged by the lender?',['discount','export']);
 case 'discount':return pair('discount','Compare costs in today’s dollars',
  ok?`At ${num(v.rate)}%, ${$(r.allIn)} through return is worth ${$(r.customer.npv)} today. This rate only changes present values. Changing the money factor resets it to the annual equivalent. For comparison, enter the same after-tax return on cash for both offers.`:issue,
  'Please show both versions with the same term and mileage so I can compare paying now versus paying later.',['chart','factor']);
 case 'invoice':return pair('invoice','Use invoice as a reference',
  (car.invoice?`The selected trim lists at ${$(car.invoice)} invoice. A model average also includes other trims. `:'No invoice is published for this trim. Leave cost blank if you lack a reliable benchmark. ')+protection,
  'Can we compare your pre-rebate price with another written offer on the same trim and options?',['holdback','sources']);
 case 'inventory':return pair('inventory','Estimate inventory interest',
  known?`Dealers often borrow to stock the lot. They pay the interest. At ${num(v.stockApr)}% on ${num(v.financedShare)}% of cost, the dealer could pay ${$(e.perMonth)} a month. The ${num(v.stockDays)} days entered add ${$(e.carry)}. Benchmarks use AutoNation’s rate and J.D. Power’s days to sell. Replace them if known.`:'Enter a vehicle cost before estimating inventory interest. The financing rate and days in stock are adjustable assumptions.',
  'How long has this particular vehicle been on the lot? Is there more flexibility on a similar car already in stock?',['invoice','holdback']);
 case 'holdback':return pair('holdback','Keep dealer credits private',
  (known?`The estimate includes ${$(e.credits)} in dealer credits. `:'')+'The manufacturer may pay the dealer back part of the vehicle price. Edit the historical percentage or enter a dollar amount. Turn estimates off to test the deal without holdback and inventory support. Keep customer rebates separate.',
  'Are there any factory programs that would let you improve the vehicle price before my rebates?',['profits','optimizer']);
 case 'depreciation':return pair('depreciation','Separate resale from residual',
  ok?`Expected market loss averages ${$(r.depreciationEstimate.month)} a month from MSRP. The lender’s contract residual drives your payment. The lease owner generally bears resale risk in a closed-end return.`:issue,
  'Is this a closed-end lease? If I return the vehicle on schedule, what would I be responsible for beyond mileage, wear and return fees?',['residual','chart']);
 case 'optimizer':{
  const b=ok&&known?(ctx.opt||optimize(v,{noCredits:true})):{reason:issue};
  return pair('optimizer','Set a negotiation target',
   !ok?issue:!known?'The optimizer needs a cost estimate. You can still propose your own price in Build a counteroffer.':b.reason||`This scenario targets ${$(b.deal.price)} before rebates, or ${$(b.result.payment)} a month ${tax}. Adjust the profit slider and test confirmed rebates. It’s a negotiation estimate, never a guaranteed minimum.`,
   b.deal?`Could you do ${$(b.deal.price)} before rebates, with ${cash} due at signing, ${terms}? Please confirm any conditions.${b.remove?' Leave out the maintenance package.':''}`:'Which rate and rebate combinations are available with this same term and cash due?',['counter','incentives']);
 }
 case 'counter':{
  const q=offer&&model(offer),ready=ok&&q?.valid;
  return pair('counter','Make a specific counteroffer',
   ready?`At ${$(offer.price)} before rebates, the counteroffer is ${$(q.payment)} a month ${tax}. It ${r.allIn>=q.allIn?'saves':'adds'} ${$(Math.abs(r.allIn-q.allIn))} through return. Compare both versions before applying it.`:issue||'Enter a valid target price, then use Compare both to see how the proposed terms affect total cost.',
   ready?`Could you do ${$(offer.price)} before rebates at ${(+offer.mf).toFixed(5)} with ${cash} due at signing, ${terms}?${v.maintenance&&!offer.maintenance?' Please remove the package.':''} I get ${$(q.payment)} a month ${tax}. Can you send an itemized quote?`:first,['optimizer','budget']);
 }
 case 'budget':return pair('budget','Work back from your budget',
  'Enter your maximum monthly payment. LeaseDial solves for the highest vehicle price that fits your signing cash and counteroffer settings. Check total cost before sharing a number.',
  `Keeping ${terms} and ${cash} due at signing, how far can you come down on the selling price?`,['counter','monthlyPitch']);
 case 'saved':return pair('saved','Save each written offer',
  `You have ${saved} saved ${saved===1?'deal':'deals'} in this browser. Use Save deal and name the dealer and date. Save before opening another quote, since it replaces the current draft.`,
  'Could you include the stock number and expiration date with this offer so I can reference it later?',['compare','export']);
 case 'compare':return pair('compare','Compare matching quotes',
  'Use Save deal for a named quote or Save comparable for a quick snapshot. Compare two to four deals. Match term, miles, trade, taxes and cash due. Check cost through return and cost today.',
  'Can you match the other quote’s term, annual miles and cash due, then show the total cost including all fees?',['saved','discount']);
 case 'profits':return pair('profits','Estimate dealer profit',
  !ok?issue:!known?'Enter a vehicle cost to estimate dealer profit. Check invoice, inventory interest and direct costs first.':`Estimated vehicle profit is ${$(e.preProfit)} before dealer credits and ${$(e.net)} after. Including extras, retained fees, trade margin and finance reserve, the deal earns an estimated ${$(r.dealer.profit)}${r.dealer.margin==null?'':' with a discounted margin of '+r.dealer.margin.toFixed(1)+'%'}. ${protection}`,
  'How much flexibility do you have on the selling price before any customer rebates?',['waterfall','dealer']);
 case 'dealer':return pair('dealer','Show only the dealer worksheet',
  'Open Dealer view to show the terms and vehicle economics before dealer credits. Close the tour before handing over your phone. Print the worksheet to share just this view. Cost and profit remain estimates.',
  'Here are the figures I used. Which line differs from your worksheet, and can we reconcile the difference?',['invoice','final']);
 case 'breakdown':return pair('breakdown','Follow the money',
  ok?`Gross capitalized cost is ${$(r.grossCap)} including financed extras. Subtract ${$(r.totalReduction)} in cash down, rebates and positive trade equity to get ${$(r.cap)} adjusted cost. Each month covers about ${$(r.depreciation)} of depreciation and ${$(r.rent)} of rent${v.taxMode==='monthly'?', plus '+$(r.tax)+' of tax':''}. The forecast through return is ${$(r.allIn)}.`:issue,
  'Could you itemize everything in the gross capitalized cost and show each reduction, the payment calculation and the total due over the lease?',['payment','final']);
 case 'final':return pair('signCheck','Check the contract line by line',
  ok?`Pin a written offer. Confirm ${cash} in cash, ${v.delayed?v.term:v.term-1} remaining payments of ${$(r.payment)} and the residual. The ${$(r.allIn)} forecast includes positive trade equity and estimated return charges, so compare each line to the contract.`:issue,
  'Before I sign, can we reconcile the cash due, adjusted capitalized cost, residual, rent charge, payment schedule and fees with the written quote?',['return','dealer']);
 case 'export':return pair('export','Keep your own record',
  'Choose Your cost, Profit or Margin first. Expand Monthly cash flows & method and use Export cash flows to download that view as a CSV. Print deal includes private estimates. Use Dealer view for sharing.',
  'Could I keep a copy of the itemized quote and payment schedule for my records?',['chart','dealer']);
 case 'sources':return pair('sources','Check the assumptions',
  'Vehicle sources links to published prices, photo credits and research. Catalog data and offers are dated snapshots. Confirm prices, eligibility and lease inputs against current written terms.',
  'Which lender, program dates, trim and credit tier did you use for this quote?',['vehicle','invoice']);
 case 'pressure':return pair('saved','Ask for the deadline in writing',
  'Save the offer with the dealer and date. Check the program expiration and exact stock number before deciding. A new payment or fee is a reason to review the worksheet again.',
  'I need to review the complete numbers. Can you put the expiration date, VIN and every condition in writing?',['final','compare']);
 case 'monthlyPitch':return pair('price','Keep the discussion on price',
  'A longer term, more cash upfront or fewer miles can lower the payment while changing the deal. Fix those terms first. Ask for the price before rebates and compare the total.',
  `Let’s keep ${terms} and ${cash} due at signing. What’s your best selling price before rebates, and how much will I pay over the whole lease?`,['budget','counter']);
 case 'savings':case 'good':{
  if(!ok)return pair('payment','Check the inputs',issue,first,['fees','signing']);
  const alt=model({...v,price:round(v.price-1000)});
  return pair('compare','Check the true cost',
   `${example?'This example':'Your estimate'} works out to ${$(r.perMonth)} per month including signing cash, positive trade equity and modeled return costs, ${tax}. ${quoted?difference+' ':''}${alt.valid?'A $1,000 price cut would save '+$(r.allIn-alt.allIn)+' in total. ':''}You need a comparable quote to judge competitiveness.`,
   `Please quote your best price with ${terms} and ${cash} due, without any optional products. Can I see the total through return?`,['optimizer','compare']);
 }
 default:return pair('worksheet','I can help with the lease worksheet',
  'I can explain LeaseDial, run a price or payment scenario, and suggest a dealer reply. Try “What’s my money factor?” or “What if I get $500 off?” I can’t verify a dealer’s private costs or approve financing.',
  '', ['prepare','good']);
 }
}

// Run supported, explicitly named scenarios against a copy. Never write to the calculator.
export function simulate(text,{r,v}){
 const s=text.toLowerCase().replace(/,/g,'').replace(/\s+/g,' ').trim();
 if(v.creditUsed?.expires<localDate()&&/\d/.test(s))return pair('fees','Review the saved rebate','This rebate has expired. Update customer rebates before testing a change.','Which current rebates apply to this exact quote?',['incentives']);
 if(!r.valid&&/\d/.test(s))return pair('payment','Check the quote first',r.errors?.[0]||'Correct the highlighted terms before modeling a change.','Can you confirm the lease inputs on an itemized worksheet?',['signing','fees']);
 if(!/\d/.test(s)||/[%]|apr|refinanc|buy[ -]?out|early payoff|worksheet|effective monthly|signing cash|per mile|tax|negative|trade|fee|rebate|residual|months? longer|[0-9]\s*-\s*[0-9]/.test(s))return null;
 const figures=[...s.matchAll(/\$?\s*(?:\d+(?:\.\d+)?|\.\d+)\s*k?\b/g)];
 if(figures.length!==1)return null;
 const f=figures[0][0].replace(/[\s$]/g,''),amount=Number(f.replace(/k$/,''))*(f.endsWith('k')?1000:1);
 if(!Number.isFinite(amount)||amount<0||amount>1e8||/[-−]\s*\$?\d/.test(s))return null;
 let a={...v},label='',target,ask,description;
 if(/\b(money factor|mf)\b/.test(s)){
  if(amount>.1||/\b(by|more|less|increase|decrease)\b/.test(s))return null;
  a.mf=amount;label='Change the money factor';target='factor';ask=`Can you quote a money factor of ${amount.toFixed(5)} and confirm the total rent charge?`;
 }else if(/\b(?:price|selling price) (?:to|is|of|at)\b/.test(s)&&amount>0){
  a.price=amount;label='Selling price of '+$(amount);target='price';
 }else if(/\bdas\b|down|due at signing|drive.off|up ?front|at signing|out of pocket/.test(s)){
  target='signing';
  const down=/\bdown\b/.test(s)&&!/(at signing|drive.off|up ?front)/.test(s);
  if(/more|less|extra|additional|increase|decrease|another|lower|raise|reduce|knock|bring .*down by/.test(s))return null;
  if(down){
   const trial=model({...v,price:round(+v.price-amount)});
   if(trial.minimumDue==null)return pair(target,'Review the down payment','That reduction may put the adjusted cost below the residual. Try a smaller amount.','',['signing']);
   a.due=round(amount+trial.minimumDue);label='Down payment of '+$(amount);
  }else{a.due=round(amount);label='Cash at signing of '+$(amount)}
  ask=`What would my payment be if I bring ${$(a.due)} total at signing and leave all other terms unchanged?`;
 }else if(/\boff\b|price cut|knock|discount|(?:reduce|drop|cut|lower) (?:the )?(?:selling )?price|less on (?:the )?(?:car|price)/.test(s)&&!/(per month|a month|monthly|\/mo|discount rate)/.test(s)){
  a.price=round(v.price-amount);label=$(amount)+' off the vehicle';target='price';
 }else if(/selling price|vehicle price|priced at|price (?:is|was|were|of|to|at)|car costs/.test(s)&&amount>0){
  a.price=amount;label='Selling price of '+$(amount);target='price';
 }else if(/monthly|a month|per month|\/mo|budget|payment/.test(s)){
  if(/less|more|cut|save|reduce|higher|lower by|\boff\b/.test(s))return null;
  if(/\b(quoted|quoting|offered|offering|wants|says|asking|quoted me)\b/.test(s)){
   const delta=round(amount-r.payment);
   return pair('payment','Check a quoted payment',`${$(amount)} is ${delta===0?'equal to':$(Math.abs(delta))+(delta>0?' above':' below')} the calculated ${$(r.payment)} a month. If everything else is identical, the difference over the remaining payments is ${$(Math.abs(delta)*(v.term-(v.delayed?0:1)))}. Confirm the signing cash and taxes match.`,'Could you show the adjusted cost, payment schedule, monthly tax and total rent charge so I can reconcile the payment?',['fees','factor']);
  }
  const top=budgetPrice(v,amount);
  if(top==null)return pair('budget','Review this budget','That target doesn’t fit your current signing cash, rate and residual. Check the worksheet and try a different budget.','',['signing','factor']);
  a.price=top;label='Budget of '+$(amount)+' a month';target='budget';description='The highest modeled selling price that fits is '+$(top)+'. ';
  if(top>=v.price)description='The current payment already fits. The modeled ceiling is '+$(top)+'. ';
 }else return null;
 const q=model(a);
 if(!q.valid)return pair(target,label,q.errors[0]||'This combination falls outside the lease limits.','',['payment','signing']);
 const diff=round(r.allIn-q.allIn);
 if(target==='factor'&&amount>v.mf){
  const test=concession(v,r,{mf:amount,due:+v.due,target:r.payment});
  if(test){
   description=`To hold the current bill with the same cash due, ask for ${$(test.cut)} off. `;
   ask=`At ${amount.toFixed(6).replace(/0$/,'')}, could you do ${$(test.alt.price)} before rebates with ${$(v.due)} due and the same term, miles, fees and rebates?`;
  }
 }
 if(target==='signing'){
  const x=monthlyImpact(a,q);
  description=`Extra signing cash of ${$(x.signing)} adds ${$(x.signingPer)} monthly in present-value terms. `;
 }
 const reply=ask||`Could you do ${$(Math.min(a.price,v.price))} before rebates at the same rate, ${v.term} months, ${num(v.miles)} miles a year and ${$(v.due)} total due?`;
 return pair(target,label,`${description||''}At ${$(a.price)} before rebates with ${$(a.due)} due, the payment would be ${$(q.payment)} per month. That’s ${$(q.allIn)} through return, ${diff===0?'the same total':$(Math.abs(diff))+(diff>0?' less':' more')}. I’ve left your quote unchanged.`,reply,target==='factor'?['swap','early']:target==='signing'?['strategy','compare']:['counter','compare']);
}
