import {intent} from '../dist/intents.mjs';
import assert from 'node:assert/strict';
const examples={
 tour:['Give me a tour','Walk me through the app','Can you show me around?','guided walkthrough'],
 map:['Site map','What can I ask?','Show all sections','What can you do?'],
 prepare:['What should I say to the dealer?', 'I’m at the dealership', 'Before I go to the dealer'],
 vehicle:['Change vehicle','How do I pick a car?','Find my vehicle','My car is not listed','How can I add a custom model?'],
 offers:['Browse lease offers','Find deals in my ZIP','Where are the advertised deals?','Lease ads'],
 incentives:['How do incentives work?','Can I stack a rebate?','Am I eligible for loyalty cash?','Customer rebates'],
 audit:['Check worksheet','Can I paste a PDF of my lease worksheet?', 'Find my money factor', 'What’s the implied rate?'],
 loans:['Dealer financing vs a bank','Is dealer financing better than my bank?', 'Can a credit union beat a dealer loan?'],
 early:['Can I refinance?', 'Would buying early save me money on a buyout loan?', 'Buy early or wait?', 'How long should I keep the car?'],
 swap:['Can I accept a higher money factor?', 'Trade a higher rate for a lower price', 'price vs money factor'],
 strategy:['What does signing cash add per month?', 'Effective monthly cost', 'What is the NPV of my DAS?', 'PV equivalent per month'],
 waterfall:['Profit waterfall chart','Dealer profit breakdown','Dealer profit model'],
 resale:['Lease-end value', 'Return or buy?', 'Net resale value', 'Brand retention trends', 'Compare brands'],
 payment:['Check my payment','The monthly payment doesn’t match','How is the monthly payment calculated?'],
 price:['What is MSRP?', 'selling price','price discount'],
 signing:['What’s due at signing?','Is the first payment included?', 'Should I put money down?', 'Drive-off costs'],
 factor:['Where does the money factor come from?', 'Can I get a better rate?', 'Money factor','0.002 MF to APR?', 'What’s the buy rate?', 'How do they calculate the rent charge?','Is the dealer marking up my money factor?'],
 residual:['Residual value','How do I find the residual?','RV'],
 term:['How long should I lease?','36 months','What lease term should I choose?'],
 taxes:['Do these offers include tax?', 'Sales tax','Is my lease taxed upfront?'],
 fees:['Acquisition fee','Can I remove dealer fees?','How much are doc fees?'],
 trade:['What if my trade-in has negative equity?','I owe more on my car','Should I trade in my car?'],
 maintenance:['Maintenance and add-ons','What does the service package cost?','Is an extended warranty worth it?'],
 mileage:['Excess mileage charges','How many miles?','What if I go over?'],
 return:['Disposition fee','Return the car','Lease end','Excess wear','Buyout'],
 budget:['What can I afford?','How do I stay under $500 a month?','My monthly budget is $650','Can I get to 500?'],
 chart:['How do I read the graph?','Margin over time','What is a lessor?','Where are the cash flows?'],
 discount:['Time value of money','What discount rate should I use?','What is PV?','Present value of my payment'],
 dealer:['What should I show the dealer?','How do I share my quote?', 'Dealer view','Profit before credits'],
 profits:['What are the dealer’s economics?', 'How much does the dealer make?','Estimated margin'],
 invoice:['Find dealer invoice','How much did they pay?','Dealer cost'],
 holdback:['Dealer incentives','Holdback','What happens after credits?'],
 inventory:['What is floorplan interest?','Inventory costs','Days on the lot'],
 depreciation:['How much will the car depreciate?', 'Resale value','Estimated market value'],
 optimizer:['Deal optimizer','What is my price floor?','How to optimize my deal?'],
 counter:['Make me a counteroffer','What should I offer?', 'How can I make an offer?','Counter offer'],
 worksheet:['Can I get an itemized quote?', 'What numbers do I need?', 'What do I ask for?'],
 savings:['How do I save $100?', 'How can I save money?', 'How can I lower my payment?','How can I get a better deal?'],
 compare:['Compare deals','Compare 24 vs 36 months','Which quote is cheaper?'],
 saved:['How do I save a counteroffer?', 'Saved deals','Save comparable','How do I save my lease?','Where are my saved deals?'],
 breakdown:['What is gross cap cost?','adjusted cap cost','Where does my money go?', 'Payment breakdown', 'What is my total lease cost?'],
 sources:['Where do your numbers come from?', 'How current is the invoice data?', 'View sources','Image credits'],
 export:['Export my cash flows','Print my deal','CSV'],
 start:['How does a lease work?', 'Where do I start?', 'How do I use LeaseDial?','Help'],
 pressure:['Dealer says the offer expires today','They won’t give me the itemized quote', 'They are pressuring me to sign', 'They said no'],
 monthlyPitch:['dealer asks how much I can afford', 'He only wants to talk about the monthly payment','They keep asking for my budget','What monthly payment are you looking for?','Should I tell them my monthly budget?'],
 required:['Is this maintenance package required?','Dealer says the protection is mandatory','They won’t remove the add-ons'],
 final:['What should I check before I sign?', 'Final checklist','Ready to sign'],
 good:['Is this a good deal?', 'Does this seem fair?', 'Am I overpaying?'],
 greeting:['Hi','Hi there!', 'hello','thanks','good evening'],
 unknown:['','fish sticks','x'.repeat(5000),null]
};
const bad=[];
let count=0;
for (const [expected,phrases] of Object.entries(examples)) for (const question of phrases){
 count++; const actual=intent(question);
 if(actual!==expected)bad.push({expected,actual,question});
}
assert.deepEqual(bad,[]);
assert.equal(intent('What does that mean?', 'factor'),'factor');
assert.equal(intent('Can you explain that?', 'residual'),'residual');
assert.equal(intent('And how?', 'inventory'),'inventory');
assert.equal(intent('What if they refuse?', 'invoice'),'pressure');
assert.equal(intent('What about the residual?', 'invoice'),'residual');
assert.equal(intent('Why?', 'untrustedTopic'),'unknown');
console.log(count,'sample questions plus six follow-ups passed across',Object.keys(examples).length,'topics.');
