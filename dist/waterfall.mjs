// Nominal contribution to the selling dealer, before unallocated overhead and tax.
const fix=n=>Math.round(n*100)/100;
export function bridge(v,r){
 if(!r.valid||!r.known)return [];
 const rows=[],e=r.econ,enabled=v.creditMode==='benchmark';
 let sum=0;
 function add(label,amount,total=false){
  const start=total?0:sum;
  if(!total)sum=fix(sum+fix(amount));
  rows.push({label,amount:total?sum:fix(amount),start,end:sum,total});
 }
 add('Vehicle gross',r.frontGross);
 add('Interest on stock',-e.carry);
 add('Direct costs',-v.expenses);
 add('Before credits',0,true);
 add('Holdback',enabled?e.holdback:0);
 add('Inventory support',enabled?e.aid:0);
 add('Dealer cash',e.bonus);
 add('Other credits',e.other);
 add('Vehicle profit',0,true);
 add('Add-on sales',+v.maintenance);
 add('Add-on costs',-v.serviceCost);
 add('Fees kept',+(v.feeKept||0));
 add('Trade gain / loss',+(v.tradeGain||0));
 add('Finance reserve',+v.reserve);
 add('Est. deal profit',0,true);
 return rows;
}
export function drawBridge(v,r,{cash,usd,row,btn}){
 const data=bridge(v,r);
 if(!data.length)return '<p class="note">Enter a valid quote and a vehicle cost to see dealer profit.</p>'+btn('editEconomics','Review dealer cost','textbtn');
 const low=Math.min(0,...data.map(d=>d.end)),high=Math.max(0,...data.map(d=>d.end));
 const x=n=>3+94*(n-low)/(high-low||1);
 const html=data.map((d,i)=>{
  const a=x(d.start),b=x(d.end),amt=(d.amount>0&&!d.total?'+':'')+usd(d.amount);
  return `<div class="wf-row ${d.total?'wf-total':d.amount<0?'wf-minus':d.amount===0?'wf-flat':''}">
    <span>${d.label}</span>
    <div class="wf-track" aria-hidden="true" style="--end:${b}%"><i style="left:${Math.min(a,b)}%;width:${Math.abs(b-a)}%"></i></div>
    <b>${amt}</b></div>`;
 }).join('');
 const e=r.econ;
 return `<div class="water-prices"><div><span>Selling price</span><b>${usd(v.price)}</b></div><span>−</span><div><span>Est. cost</span><b>${usd(v.cost)}</b></div><span>=</span><div><span>Vehicle gross</span><b>${usd(r.frontGross)}</b></div></div>
 <div class="wf-key"><span>Income</span><span>Cost</span><span>Balance</span></div>
 <div class="wf-grid" style="--zero:${x(0)}%">${html}</div>
 <div class="wf-foot"><span>In today’s dollars</span><b>${usd(r.dealer.npv)}</b></div>
 <p class="note">${e.estimated?'Includes '+usd(e.estimated)+' in estimated or edited holdback and inventory support.':'No estimated holdback or inventory support included.'} Without those two items the deal would show <b>${usd(r.dealer.profit-e.estimated)}</b>. Blank or unknown earnings start at zero.</p>
 <div class="actions">${btn('switchCredits',v.creditMode==='benchmark'?'Exclude estimates':'Include estimates','secondary')+btn('editStock','Edit inventory cost','textbtn')}</div>
 <details><summary>What does the dealer keep?</summary>
 <p class="note">Vehicle gross is selling price before customer rebates less estimated vehicle cost. Direct costs can include delivery prep and commissions. Dealer credits may arrive later. Ask for the best pre-rebate price, then check customer rebates separately.</p>
 <p class="note">Fees kept are a share of fees already in the quote. Trade gain is the estimated resale profit on a trade, separate from your equity. Finance reserve is compensation the lender pays the dealer. The lender usually receives the rent charge and the returned vehicle.</p>
 <p class="note">This is a scenario before unentered overhead and tax. Zero means no amount modeled. The profit chart discounts the timing of these flows. Dealer view excludes private estimates of credits and add-on earnings.</p></details>`;
}
