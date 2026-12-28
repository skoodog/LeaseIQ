// LeaseDial • A cash-flow scenario model. All dollar inputs are in USD.
// Lease calculation: https://www.setf.com/leasing/leasing-calculations
// https://www.federalreserve.gov/pubs/leasing/resource/consider/ongoing_info6.htm
// Period 0 is undiscounted, per https://support.microsoft.com/en-us/excel/functions/npv-function
export const defaults = Object.freeze({
  msrp: 50000, price: 46000, cost: 43000, due: 3000, fees: 1000,
  financedFees: 0, rebates: 0, trade: 0, maintenance: 0, serviceCost: 0,
  taxMode: 'none', taxRate: 0, upfrontTax: 0, mf: .002, term: 36, res: 60,
  feeKept:0,tradeGain:0,market: 28000, reserve: 0, incentives: 0, expenses: 0, rate: 6
});

export const definitions = Object.freeze({
  due: 'Cash paid at signing includes the first installment, cash fees and any upfront tax. Rebates and trade equity apply separately.',
  monthly: 'Adjusted cost less residual, divided by months, plus the sum of adjusted cost and residual times the money factor. Monthly tax applies to this subtotal when selected.',
  dealer: 'At signing the dealer receives the negotiated price, package price, finance reserve and dealer incentives, then pays vehicle cost and direct expenses. Modeled service costs accrue evenly in months 1 through expiry.',
  lessor: 'The lease owner advances adjusted cost and the reserve at signing. Payments before tax arrive at signing and in months 1 through term minus one. Net resale proceeds arrive at expiry.',
  combined: 'A dealer keeping the lease incurs vehicle cost, expenses, financed fees and any prior negative equity. It collects cash reductions, rebates, positive trade equity, incentives, base payments and net resale proceeds. Internal payments cancel.',
  discount: 'Discount each month’s net cash by (1 + annual discount rate) raised to the month divided by 12. Signing cash has full value.',
  margin: 'Discounted margin is net present value divided by the present value of cash receipts. This is a cash-flow estimate before income tax, overhead and default losses.',
  progressMargin: 'Cumulative discounted net cash through each month divided by all projected discounted receipts for the term. Resale proceeds enter cash flow at expiry.',
  timing: 'The first payment is included once at signing. Lease-end market value is net resale proceeds. A return and resale are assumed, with no purchase option exercise.',
  fees: 'Taxes and cash fees pass through. Enter only externally paid fees in financed fees. Dealer incentives are incremental amounts excluded from vehicle cost.'
});
const fields = {
  msrp:'MSRP',price:'Selling price',cost:'Dealer cost',due:'Cash due at signing',
  fees:'Cash fees', financedFees:'Financed fees', rebates:'Customer rebates',
  trade:'Trade equity',maintenance:'Package price',serviceCost:'Service cost',
  taxRate:'Monthly tax rate',upfrontTax:'Upfront tax',mf:'Money factor',
  term:'Lease term',res:'Residual percentage',market:'Expected resale proceeds',
  reserve:'Finance reserve',incentives:'Dealer incentives',expenses:'Dealer expenses',
  feeKept:'Dealer fees kept',tradeGain:'Trade profit or loss',rate:'Discount rate'
};
const cents = x => Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-8);
const money = x => cents(x) / 100;
const pct = (a,b) => b > 0 ? 100*a/b : null;
const ratios = ['rate','term','taxRate','mf','res'];

function schedule(term,rate,flows) {
  let revenue = 0, pvRevenue = 0, cost = 0, pvCost = 0;
  const rows = [];
  for (let month=0; month<=term; month++) {
    const [inflow,outflow] = flows(month).map(money);
    const factor = (1+rate/100)**(-month/12);
    const cash = money(inflow-outflow);
    const pv = cash*factor;
    revenue = money(revenue + inflow);
    cost = money(cost + outflow);
    pvRevenue += inflow*factor;
    pvCost += outflow*factor;
    const cumulative = money(revenue-cost);
    const npv = pvRevenue-pvCost;
    rows.push({month,inflow,outflow,cash,pv,factor,revenue,cost,pvRevenue,pvCost,
      cumulative,npv,margin:pct(npv,pvRevenue),nominalMargin:pct(cumulative,revenue)});
  }
  for (const row of rows) {
    row.progressMargin = pct(row.npv,pvRevenue);
    row.nominalProgressMargin = pct(row.cumulative,revenue);
  }
  const result = rows[term];
  // The first month after which the balance remains nonnegative through exit.
  const lastNegative = rows.reduce((i,row) => row.npv < -1e-7 ? row.month : i,-1);
  const breakEvenMonth = lastNegative === term ? null : lastNegative+1;
  return { rows, npv: result.npv, profit: result.cumulative, margin: result.margin,
    nominalMargin: result.nominalMargin, revenue, pvRevenue, cost, pvCost, breakEvenMonth };
}

export function calculate(input={}) {
  const v = {...defaults,...input};
  const errors = [], warnings = [];
  const result = {valid:false,errors,warnings};
  if (!['none','monthly','upfront'].includes(v.taxMode)) errors.push('Select a tax method.');
  if (v.taxMode !== 'monthly') v.taxRate=0;
  if (v.taxMode !== 'upfront') v.upfrontTax=0;
  for (const [key,label] of Object.entries(fields)) {
    let value = v[key];
    if (typeof value === 'string') value = value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(value)) {errors.push('Enter a number for '+label+'.');continue;}
    if (key!=='trade' && key!=='tradeGain' && value<0) errors.push(label+' cannot be negative.');
    if (!ratios.includes(key) && Math.abs(value)>1e9) errors.push('Check the amount for '+label+'.');
    v[key] = ratios.includes(key) ? value : money(value);
  }
  if (errors.length) return result;
  if (!v.msrp || !v.price || !v.cost) errors.push('Enter a positive MSRP, selling price and dealer cost.');
  if (v.res>100) errors.push('Residual cannot exceed 100% of MSRP.');
  if (!Number.isInteger(v.term) || v.term<2 || v.term>120) errors.push('Use a whole number of months between 2 and 120.');
  if (v.taxRate > 50) errors.push('Check the monthly tax percentage. This model supports up to 50%.');
  if (v.rate > 1000) errors.push('Check the annual discount rate. This model supports up to 1,000%.');
  if (v.mf>.1) errors.push('Enter a decimal money factor such as 0.00200.');
  if (errors.length) return result;
  if(v.feeKept>money(v.fees+v.financedFees)){errors.push('Fees kept cannot exceed upfront and financed fees.');return result;}
  const n = v.term;
  const grossCap = money(v.price + v.maintenance + v.financedFees + Math.max(-v.trade,0));
  const noncash = money(v.rebates + Math.max(v.trade,0));
  const base = money(grossCap - noncash);
  const residual = money(v.msrp * v.res / 100);
  if (base<residual) {
    errors.push('Adjusted cost is already below residual. Review price, residual, rebates and trade equity.');
    return result;
  }
  const upfront = money(v.fees+v.upfrontTax);
  const paymentAt = (cap) => money(((cap-residual)/n + (cap+residual)*v.mf)*(1 + v.taxRate/100));
  const delayed = v.delayed === true;
  const minimumDue = money(upfront+(delayed ? 0 : paymentAt(base)));
  const maximumDue = money(upfront+(delayed ? 0 : paymentAt(residual))+base-residual);
  Object.assign(result,{minimumDue,maximumDue,grossCap,residual,upfront});
  if (v.due<minimumDue) errors.push('Cash due at signing must cover fees, upfront tax and the first payment. Minimum $'+minimumDue.toFixed(2)+'.');
  if (v.due>maximumDue) errors.push('That much cash would put adjusted cost below residual. Maximum $'+maximumDue.toFixed(2)+'.');
  if (errors.length) return result;

  // Solve down + P(base - down) = due - upfront for a cash reduction in cents.
  // Every extra cent of reduction offsets less than one cent of the first payment.
  // Search in integers so payment + down + upfront always reconciles to the penny.
  const target = cents(v.due) - cents(upfront);
  let low=0, high=cents(base)-cents(residual);
  while (low<high) {
    const mid = Math.floor((low+high)/2);
    const first = delayed ? 0 : cents(paymentAt((cents(base)-mid)/100));
    if (mid+first<target) low=mid+1;
    else high=mid;
  }
  const down = low/100;
  const cap = money(base-down);
  const depreciation = (cap-residual)/n;
  const rent = (cap+residual)*v.mf;
  const payment = paymentAt(cap);
  const pretax = money(depreciation+rent);
  const tax = money(payment-pretax);
  const total = money(v.due + payment*(n-1+Number(delayed)));
  const frontGross = money(v.price-v.cost);
  const totalWithTrade = money(total + Math.max(0,v.trade));
  const marketDelta = money(v.market-residual);
  const monthlyRate = (1+v.rate/100)**(1/12)-1;
  // Allocate every cent of the service estimate once, over months 1..n.
  const service = m => !m ? 0 : (Math.round(cents(v.serviceCost)*m/n) - Math.round(cents(v.serviceCost)*(m-1)/n))/100;
  const receipt = m => ((delayed ? m>0 : m<n) ? pretax : 0) + (m===n ? v.market : 0);
  const extraIncome=v.feeKept+Math.max(v.tradeGain,0),tradeLoss=Math.max(0,-v.tradeGain);
  const dealer = schedule(n,v.rate,m => m===0
    ? [v.price+v.maintenance+v.reserve+v.incentives+extraIncome, v.cost+v.expenses+tradeLoss]
    : [0,service(m)]);
  const lessor = schedule(n,v.rate,m => [receipt(m), m===0 ? cap+v.reserve : 0]);
  const combined = schedule(n,v.rate,m => m===0
    ? [down+noncash+v.incentives+receipt(0)+extraIncome, v.cost+v.expenses+tradeLoss+v.financedFees+Math.max(0,-v.trade)]
    : [receipt(m),service(m)]);
  const exitBreakEven = Math.max(0,v.market-lessor.npv*(1+v.rate/100)**(n/12));
  const combinedExitBreakEven = Math.max(0,v.market-combined.npv*(1+v.rate/100)**(n/12));
  if (v.maintenance>0 && v.serviceCost===0) warnings.push('Package cost is set to zero. Enter fulfillment cost to avoid overstating dealer profit.');
  if (v.mf>.01) warnings.push('Check the money factor. Enter a decimal such as 0.00200.');
  if (v.trade<0) warnings.push('Prior negative equity is financed in adjusted cost.');
  if (v.market>v.msrp) warnings.push('Projected resale exceeds the original MSRP.');
  return Object.assign(result,{valid:true,payment,pretax,tax,depreciation,rent,cap,down,
    total,effective:total/n,totalWithTrade,totalReduction:money(down+noncash),
    frontGross,frontMargin:pct(frontGross,v.price),totalRent:money(rent*n),
    totalTax:money(v.upfrontTax+tax*n),marketDelta,monthlyRate,exitBreakEven,
    combinedExitBreakEven,dealer,lessor,combined});
}
