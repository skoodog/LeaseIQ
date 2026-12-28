import {round,model,example} from './consumer.mjs';
import {prepare,depreciation,linkRate} from './economics.mjs';
import {present} from './end-value.mjs';

// Use full-precision values for checks. Display rounding never changes the inferred terms.
export function review(s){
 const invalid=error=>({error});
 if(Object.entries(s).some(([key,n])=>!Number.isFinite(n)||Math.abs(n)>1e8||(key!=='trade'&&n<0)))return invalid('Use numeric amounts. Only net trade equity may be negative.');
 const {term,cap,msrp,res,totalRent,quote,monthlyTax,base,mf}=s;
 if(!Number.isInteger(term)||term<2||term>120)return invalid('Enter the number of monthly payments on the worksheet.');
 if(!cap)return invalid('Enter the adjusted (net) capitalized cost after reductions.');
 const residual=s.residual??(msrp&&present(res)?round(msrp*res/100):null);
 if(!present(residual))return invalid('Enter the residual in dollars, or provide both MSRP and residual percent below.');
 if(residual>cap||res>100||present(msrp)&&msrp<residual)return invalid('Check residual, MSRP and adjusted cost. The residual exceeds another amount.');
 if([mf,base].some(f=>present(f)&&f>.1))return invalid('Enter a money factor as a decimal, such as 0.00200.');
 const monthly=s.pretax??(present(quote)&&present(monthlyTax)?round(quote-monthlyTax):null);
 const depreciation=cap-residual,weight=cap+residual;
 const rent=totalRent??(present(monthly)?round(monthly*term-depreciation):present(mf)?round(weight*term*mf):null);
 if(rent==null)return invalid('Add total rent or the pre-tax monthly payment. You can also enter a stated factor or a payment with monthly tax broken out.');
 if(rent<-.0051*term)return invalid('Rent would be negative. Check the term, residual and payment before tax.');
 const implied=Math.max(0,rent)/(term*weight);
 if(implied>.1)return invalid('Check the rent charge. Enter dollars for the entire lease.');
 const factor=present(totalRent)||present(monthly)?implied:mf;
 const pretax=round(depreciation/term+factor*weight),warnings=[];
 if(present(res)&&msrp&&Math.abs(msrp*res/100-residual)>.51)warnings.push('Residual dollars and percentage differ. Confirm which MSRP the lender used.');
 if(present(mf)&&Math.abs((mf-factor)*weight)>.02)warnings.push('The stated money factor and implied rent differ. Check the lender’s formula.');
 if(present(monthly)&&Math.abs(pretax-monthly)>.011)warnings.push('The pre-tax payment does not match the rent charge.');
 if(present(quote)&&present(monthlyTax)&&Math.abs(quote-monthlyTax-pretax)>.011)warnings.push('The total payment does not reconcile with the monthly tax.');
 if(present(quote)&&quote<pretax-.011)warnings.push('Quoted payment is less than the calculated base payment.');
 if(present(s.grossCap)&&s.grossCap<cap)warnings.push('Gross cost is below adjusted cost. Check the labels.');
 const gap=present(base)?(factor-base)*weight:null;
 const difference=gap==null?null:round(gap*term);
 const equivalent=gap==null?null:round(gap/(1/term+factor));
 const effective=present(s.due)&&present(quote)?round((s.due+quote*(term-1)+Math.max(0,s.trade||0))/term):null;
 return {factor,source:present(totalRent)?'Total rent':present(s.pretax)?'Base payment':present(monthly)?'Payment less tax':'Stated factor',rent:Math.max(0,rent),depreciation,residual,pretax,annual:factor*2400,warnings,
  gap:gap==null?null:round(gap),difference,equivalent,effective,
  monthlyAtBase:gap==null?null:round(depreciation/term+base*weight),
  added:present(s.grossCap)&&s.price?round(s.grossCap-s.price-Math.max(0,-(s.trade||0))):null};
}
// Only rebuild a standard monthly lease when both signing and payment math reconcile.
// Never mix the current draft's add-ons, credits or optional costs into a new worksheet.
export function reconstruct(s,a,car,stat){
 const refuse=reason=>({reason});
 if(a.error||a.warnings.length)return refuse('Resolve the discrepancies before loading this quote.');
 if(!s.msrp||!s.price||!s.miles||![s.due,s.quote,s.grossCap].every(present))return refuse('For a full comparison add MSRP, selling price, gross cap cost, miles, cash due and monthly payment.');
 if(!present(s.monthlyTax)&&round(s.quote-a.pretax)!==0)return refuse('Confirm monthly tax in dollars to reconcile the quoted payment.');
 const tax=s.monthlyTax??0;
 if(a.pretax<=0||tax>a.pretax*.5)return refuse('Check the monthly tax and base payment.');
 const trade=s.trade||0,rebates=s.rebates||0,down=round(s.grossCap-s.cap-rebates-Math.max(0,trade));
 const fees=round(s.due-s.quote-down);
 if(fees<0||down<0||a.added<0)return refuse('Cash, rebates and trade do not reconcile. Check fees, credits and whether the first payment is included.');
 const exactBase=(s.cap-a.residual)/s.term+a.factor*(s.cap+a.residual);
 const v=prepare({...example(car),stockAid:0,msrp:s.msrp,price:s.price,res:a.residual/s.msrp*100,term:s.term,miles:s.miles,driving:s.miles,mf:a.factor,quote:s.quote,due:s.due,fees,trade,rebates,financedFees:a.added,disposition:s.disposition||0,buyFee:s.buyFee??'',taxMode:tax?'monthly':'none',taxRate:tax?(s.quote/exactBase-1)*100:0,estimatedMarket:true},car,stat);
 linkRate(v);
 v.market=depreciation(v).end;
 const r=model(v);
 if(!r.valid||Math.abs(r.cap-s.cap)>.011||Math.abs(r.payment-s.quote)>.011)return refuse('This lease does not fit the standard first-payment and tax calculation. Check it manually.');
 return {v,r};
}
