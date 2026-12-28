import assert from 'node:assert/strict';
import {calculate,defaults} from '../dist/lease-engine.mjs';
let checks = 0;
function near(actual,expected,eps=1e-6) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual-expected)<eps,`${actual} expected ${expected}`);
  checks++;
}
function valid(input={}) {
  const v = {...defaults,...input};
  const r = calculate(input);
  assert.ok(r.valid,r.errors.join(' '));
  near(v.due,r.payment+r.upfront+r.down);
  near(r.total,v.due+(v.term-1)*r.payment);
  near(r.cap,v.price+v.maintenance+v.financedFees-v.rebates-v.trade-r.down);
  near(r.depreciation,(r.cap-r.residual)/v.term);
  near(r.rent,(r.cap+r.residual)*v.mf);
  near(r.payment,r.pretax+r.tax);
  near(r.dealer.profit,v.price-v.cost+v.maintenance-v.serviceCost+v.incentives-v.expenses+v.reserve);
  near(r.lessor.profit,v.market+v.term*r.pretax-r.cap-v.reserve);
  near(r.combined.npv,r.dealer.npv+r.lessor.npv);
  near(r.combined.profit,r.dealer.profit+r.lessor.profit);
  near(r.combined.revenue,r.total-r.totalTax-v.fees+v.incentives+v.rebates+Math.max(v.trade,0)+v.market);
  near(r.combined.cost,v.cost+v.expenses+v.financedFees+v.serviceCost+Math.max(-v.trade,0));
  for (const p of [r.dealer,r.lessor,r.combined]) {
    assert.equal(p.rows.length,v.term+1);
    const monthly = (1+v.rate/100)**(1/12);
    const flow = p.rows.reduce((acc,row) => acc+row.cash/Math.pow(monthly,row.month),0);
    near(p.npv,flow);
    if (p.revenue) {
      near(p.margin,p.npv/p.pvRevenue*100);
      near(p.nominalMargin,p.profit/p.revenue*100);
      near(p.rows.at(-1).progressMargin,p.margin);
    }
    if(v.rate===0) near(p.profit,p.npv);
  }
  for (let m=0;m<=v.term;m++) {
    near(r.combined.rows[m].cash,r.dealer.rows[m].cash+r.lessor.rows[m].cash);
    near(r.combined.rows[m].npv,r.dealer.rows[m].npv+r.lessor.rows[m].npv);
  }
  return r;
}
// Southeast Toyota Finance worked example https://www.setf.com/leasing/leasing-calculations
const setf=valid({msrp:25000,price:23500,cost:21800,mf:.00125,term:36,res:58,market:14500,
  fees:0,financedFees:1000,due:1784.58,rebates:500,taxMode:'monthly',taxRate:6});
for(const [k,n] of Object.entries({residual:14500,down:1500,cap:22500,payment:284.58,pretax:268.47,rent:46.25,tax:16.11}))near(setf[k],n);
const base=valid();near(base.payment,553.37);near(base.down,1446.63);
near(base.dealer.npv,3000);
near(valid({market:Number(base.exitBreakEven.toFixed(2))}).lessor.npv,0,.006);
near(valid({market:Number(base.combinedExitBreakEven.toFixed(2))}).combined.npv,0,.006);
near(valid({due:base.minimumDue}).down,0);
near(valid({due:base.maximumDue}).cap,base.residual,.011);
near(valid({taxMode:'upfront',upfrontTax:2000,due:5000}).payment,base.payment);
near(valid({reserve:555}).combined.npv,base.combined.npv);
near(valid({market:46000}).dealer.npv,base.dealer.npv);
near(valid({rate:0}).combined.margin,base.combined.nominalMargin);
const noPay = valid({res:92,market:0,mf:0,due:1000,rate:0});
assert.equal(noPay.lessor.margin,null);
let seed=37323312;
const random = n => {seed=(1664525*seed+1013904223)>>>0;return Math.floor(n*seed/4294967296);};
for(let i=0;i<1500;i++){
  const scenario = {msrp:52500,price:49825,cost:48020.5, trade:random(9000)-5000,
    fees:random(100000)/100, financedFees:random(8000)/10, maintenance:random(2000),
    rebates:random(1200),reserve:random(360),expenses:random(2000),
    term:random(70)+2,res:random(7000)/100,mf:random(9900)/100000,
    market:random(48000),serviceCost:random(160000)/100,incentives:random(500),
    rate:i%2?0:random(1800)/100,taxMode:['none','monthly','upfront'][i%3],
    taxRate:random(5000)/100,upfrontTax:random(46000)/10};
  const {minimumDue,maximumDue} = calculate(scenario);
  scenario.due = (Math.round(minimumDue*100)+random(Math.round((maximumDue-minimumDue)*100+1)))/100;
  valid(scenario);
}
for (const bad of [{msrp:0},{price:0},{term:0},{term:27.5},{mf:-.00001},{res:101},
  {price:10000},{taxMode:'default'},{due:12},{due:base.maximumDue+.01},{rate:NaN},
  {cost:null},{upfrontTax:'',taxMode:'upfront'},{trade:Infinity},{maintenance:-5},{price:''}]) {
  assert.equal(calculate(bad).valid,false);
}
console.log(checks+' reconciliation checks passed including 1,500 randomized leases, SETF benchmark, discounting, corner cases and validation.');
