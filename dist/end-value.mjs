// The closed-end return, the lease owner's sale, and a customer's optional
// purchase and resale are mutually exclusive choices, not additive cash flows.
const cents=x=>Math.round(x*100)/100;
export const present=v=>v!==undefined&&v!==null&&v!=='';
export function brandRatio(record,month){
 if(!record||month<0||month>60)return null;
 if(!month)return 1;
 const t=month/12,y=Math.floor(t),z=Math.ceil(t);
 const a=y===0?1:record.retained[y],b=record.retained[z];
 if(a==null||b==null)return null;
 return a+(b-a)*(t-y);
}
export const modelRatio=(v,month)=>brandRatio(v.brandCurve,month)??(v.retain5||.582)**(month/60);
export function exitValue(v,r){
 if(!r.valid)return null;
 const value=+v.market, ownerCosts=+v.saleCost||0,ownerNet=cents(value-ownerCosts);
 const out={value,ownerNet,ownerCosts,ownerGap:cents(ownerNet-r.residual),grossGap:cents(value-r.residual),retained:value/v.msrp,
  returnFees:r.end,canBuy:!v.noBuy};
 if(!out.canBuy)return out;
 const ask=present(v.buyPrice)?+v.buyPrice:r.residual,bid=present(v.bid)?+v.bid:value;
 const fees=+v.buyFee||0,tax=+v.buyTaxes||0,selling=+v.sellFee||0,avoided=+v.avoided||0;
 if(![ask,bid,fees,tax,selling,avoided].every(x=>Number.isFinite(x)&&x>=0&&x<=1e9)||ask<=0)return {...out,error:'Check purchase price and costs. Use positive dollar amounts or leave optional costs blank.'};
 if(avoided>r.end)return {...out,error:'Avoided charges cannot exceed the return charges in this lease.'};
 const cost=cents(ask+fees+tax),threshold=cents(cost+selling),net=cents(bid-threshold);
 const estimated=['buyPrice','buyFee','buyTaxes','bid','sellFee'].some(k=>!present(v[k]));
 return {...out,ask,bid,cost,fees,tax,selling,avoided,threshold,net,estimated,
  advantage:cents(net+avoided),breakEven:cents(threshold-avoided),
  returnTotal:r.allIn,buyAndSellTotal:cents(r.allIn-net-avoided),buyKeepTotal:cents(r.allIn+cost-avoided)};
}
export function explainExit(v,r){
 const a=exitValue(v,r);
 if(!a)return 'Check the lease inputs first.';
 if(!a.canBuy)return 'Check the mileage, wear and disposition terms before returning the car. Ask the lender about any waivers.';
 if(a.error)return a.error;
 if(!present(v.buyPrice)||!present(v.bid))return 'Ask for an itemized buyout and a separate written bid. Compare them before rolling any value into a new lease.';
 return a.advantage>=0?'Confirm the offer, payoff deadline and transfer rules before counting on the difference.':'The estimated sale proceeds fall short. Ask which return charges the lender will waive.';
}
