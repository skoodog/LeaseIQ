import assert from 'node:assert/strict';
import {parseWorksheet} from '../dist/worksheet-parser.mjs';
let count=0;
const check=(s,obj)=>{assert.deepEqual(parseWorksheet(s),obj,String(s).slice(0,150));count++};
check(`2026 Example 5 Series   VIN: 12345678901234567
MSRP: $61,950.00
Negotiated price $60,100
Gross Capitalized Cost .......... 60,100
Adjusted Capitalized Cost: $58,741.02
Residual Value (60%) $37,170
Due at signing $3,000.00
Term (months) 36
Mileage: 10,000 miles per year
Money Factor .00200
Total Rent Charge $6,905.59
Base Monthly Payment: $791.02
Monthly Sales Tax: $47.46
Total monthly payment $838.48
Disposition fee $350
Purchase option fee: $300
Customer rebates ($1,000.00)`,{
 msrp:61950,price:60100,grossCap:60100,cap:58741.02,
 residual:37170,res:60,due:3000,term:36,miles:10000,mf:.002,totalRent:6905.59,
 pretax:791.02,monthlyTax:47.46,quote:838.48,disposition:350,buyFee:300,rebates:1000
});
check('MSRP:\n$39,888\nNet cap cost\n33,987.51\nResidual value\n$20,588.14 (51.25%)\nMF\n0.00156',
 {msrp:39888,cap:33987.51,residual:20588.14,res:51.25,mf:.00156});
check('MSRP\t$51,000.00\tSelling Price\t$48,500.25\tTerm\t36 months\tMF: .00134',
 {msrp:51000,price:48500.25,term:36,mf:.00134});
check('A. Gross cap cost\t$48,900 | (c) Adj. cap cost $47,201 ; RV 59.5% / $27,880 • Lease Term: 39 mos.',
 {grossCap:48900,cap:47201,res:59.5,residual:27880,term:39});
check('36 months / 12k miles per year',{term:36,miles:12000});
check('Total amount due at lease signing or delivery: $3,990 (including first payment)',{due:3990});
check('Total drive-off: 2300\nBase Payment 445.25\nPayment / mo 477.90 incl. tax',{due:2300,pretax:445.25,quote:477.90});
check('Annual mileage: 12K\nMonthly Payment (pre-tax) $499.00 / mo',{miles:12000,pretax:499});
check('Lease cash: −$1,200.00\nAnnual Mileage Allowance: 15,000 mi/yr',{rebates:1200,miles:15000});
check('Residual percentage: 60.5\nRV: $35,500.35\nLease Factor: .00007',{res:60.5,residual:35500.35,mf:.00007});
check('1. Purchase Option Fee at End of Lease: $280\nRent charge (total) $6,780',{buyFee:280,totalRent:6780});
check('Monthly payment $525\nMonthly payment $450\nMF: 0.001\nMF .002\nMF .002\nMSRP $40,000\nMSRP $40,000',{msrp:40000});
check('Monthly payment $550.10\nMonthly payment $550.10',{quote:550.10});
check('Total Cash Due at Signing: $0\nSales tax: 6.25%\nMonthly Tax: $0\nMoney Factor: 0.00000',{due:0,monthlyTax:0,mf:0});
check('MSRP\nGross cap cost\nNet cap cost\n$45,000\n$44,000\n$40,000',{});
check('Annual miles 13000\nMileage @ Lease End $0.25 per mi\nMileage allowance 39000',{miles:13000});
for(const bad of [null,42,{},'','x'.repeat(120001),'MF: 12','MF: 0.003%','MF: 0.004 to .006',
 'MSRP: $60,00','Net cap cost reduction: 4500','Capitalized cost reduction $9,000','Purchase Option Price $42,201',
 'Monthly Rent Charge $180','Rent Charge $180/mo','Residual Value: 59','Monthly Payment: $350 + tax',
 'Total payments $54,000','35 remaining at $540','Down Payment $6,000','Monthly Tax 7.25%',
 'Term: 22.5','Monthly Payment: $200 / $300','Monthly Payment $200 + 10 fees',
 'Security deposit due at signing $300','Cash down: $3,000','Base money factor .0018',
 'Dealer cash 850','Monthly payment 4,500.50.31','Residual Value: $65%','Lease mileage 45000',
 'Monthly payment $350 or $400','Monthly Tax -20','<b>CAP COST $45,000</b>'])check(bad,{});
console.log(count,'worksheet reader checks passed.');
