// Quick quotes use actual cash flows. Money factor, residual, rebates and taxes
// already reflected in the quoted amounts must never be applied a second time.
const blank=x=>x==null||typeof x==='string'&&!x.trim();
const cents=x=>Math.round(x*100+1e-8);
function number(x) {
  if(typeof x==='number')return x;
  if(typeof x!=='string'||!/^([0-9]+(\.[0-9]*)?|\.[0-9]+)$/.test(x.trim()))return NaN;
  return Number(x);
}

// Each offer is {payment,due,term,miles,delayed?,trade?,deposit?,disposition?,perMile?}.
// Signing cash includes any deposit and, unless delayed, the first installment.
// Trade is ONLY positive equity surrendered in addition to cash. "disposition"
// includes known non-mileage return costs. Rate is an effective annual percent.
export function compareQuick(a,b,options={}) {
  const errors=[],warnings=[];
  const rate=number(options?.rate),driving=number(options?.driving);
  const result={valid:false,errors,warnings,a:null,b:null,ceiling:null,gap:null,monthlyGap:null};
  if(!(rate>=0&&rate<=1000))errors.push('Enter an annual discount rate from 0 to 1,000%.');
  if(!(driving>=0&&driving<=1e7))errors.push('Enter expected miles per year.');
  function read(raw,label) {
    const q={term:number(raw?.term),miles:number(raw?.miles),delayed:raw?.delayed??false,
      perMile:blank(raw?.perMile)?null:number(raw.perMile)};
    const issue=message=>errors.push(label+' · '+message);
    if(!Number.isInteger(q.term)||q.term<2||q.term>120)issue('Enter a term of 2–120 whole months.');
    if(!(q.miles>=0&&q.miles<=1e7))issue('Enter the annual mileage allowance.');
    if(typeof q.delayed!=='boolean')issue('Check when the first payment is due.');
    if(q.perMile!==null&&!(q.perMile>=0&&q.perMile<=100))issue('Enter the excess charge in dollars per mile, such as 0.25.');
    for(const [key,name] of Object.entries({payment:'monthly payment',due:'cash due',trade:'trade equity used',deposit:'refundable deposit',disposition:'return costs'})){
      const value=raw?.[key];
      const n=blank(value)&&key!=='payment'&&key!=='due'?0:number(value);
      if(!(n>=0&&n<=1e9)||Math.abs(cents(n)-100*n)>1e-5)issue('Enter a nonnegative '+name+' in dollars and cents.');
      q[key]=cents(n);
    }
    if(q.deposit>q.due)issue('The deposit must be included in cash due at signing.');
    else if(!q.delayed&&q.payment+q.deposit>q.due)issue('Include the first payment and any deposit in cash due, or select first payment next month.');
    return q;
  }
  const left=read(a,'A'),right=read(b,'B');
  if(errors.length)return result;

  const discount=t=>(1+rate/100)**(-t/12);
  function cost(q,label) {
    const remaining=q.term-(q.delayed?0:1);
    const excess=Math.max(0,Math.round((driving-q.miles)*q.term/12));
    const overage=excess&&q.perMile===null?null:cents(excess*q.perMile);
    if(overage===null)warnings.push(label+' · Enter the excess mileage rate. Estimated extra miles are excluded until then.');
    const signing=q.due+q.trade;
    const end=q.disposition+(overage??0)-q.deposit;
    const total=signing+remaining*q.payment+end;
    // Normalize both offers to the same timing, including delayed offers.
    // This is the PV of $1 at each month start, from month 0 through month n−1.
    let weight=1;
    for(let month=1;month<q.term;month++)weight+=discount(month);
    const bills=weight-1+(q.delayed?discount(q.term):0);
    const fixed=signing+end*discount(q.term);
    const pv=fixed+q.payment*bills;
    return {bills,signing,end,weight,quote:{remaining,excess,overage:overage===null?null:overage/100,
      signing:signing/100,end:end/100,total:total/100,npv:pv/100,
      perMonth:total/(100*q.term),pvMonthly:pv/(100*weight)}};
  }
  const x=cost(left,'A'),y=cost(right,'B');
  Object.assign(result,{valid:true,a:x.quote,b:y.quote});
  if(left.term!==right.term)warnings.push('The terms differ. Get quotes for the same number of months before choosing a winner.');
  if(left.miles!==right.miles)warnings.push('The mileage allowances differ. Compare at your expected mileage and confirm both excess rates.');
  if(left.term!==right.term||x.quote.overage===null||y.quote.overage===null)return result;
  // Positive gap means B costs more. Keep B's total signing cash unchanged
  // and solve for its remaining payments. Round DOWN to a feasible cent.
  // Difference the cash flows before discounting so identical upfront cash
  // cancels exactly, even when the two quotes have a large trade or deposit.
  const room=x.signing-y.signing+(x.end-y.end)*discount(left.term)+left.payment*x.bills;
  result.gap=(right.payment*y.bills-room)/100;
  result.monthlyGap=result.gap/x.weight;
  const limit=Math.floor(room/y.bills+1e-7);
  if(limit<0)warnings.push('Even with no monthly bill, B costs more. Ask for less cash due or lower fees.');
  else if(!right.delayed&&limit>right.due-right.deposit){
    result.ceiling=(right.due-right.deposit)/100;
    warnings.push('B’s ceiling is limited by the cash available for its first payment after the deposit.');
  }else result.ceiling=limit/100;
  return result;
}
