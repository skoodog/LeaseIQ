import {modelRatio} from './end-value.mjs';
const money=x=>Math.round((x+1e-9)*100)/100;
export const assistance=money(34000000/63929);
const groups=[
 ['total MSRP',3,['buick','cadillac','chevrolet','chrysler','dodge','fiat','ford','gmc','hyundai','jeep','ram']],
 ['base MSRP',2,['acura','honda','lexus','mitsubishi','toyota','volkswagen']],
 ['base MSRP',1.5,['infiniti']],['base MSRP',1,['mazda','volvo']],
 ['total MSRP',1,['mercedes-benz']],['total MSRP',2,['subaru']],
 ['base invoice',3,['kia']],['total invoice',2,['nissan']],
 ['no standard holdback',0,['audi','bmw','jaguar','land rover','lincoln','mini','porsche']]
];
export function rule(make){return groups.find(([,k,brands])=>brands.includes(make.toLowerCase()))||['unknown',0,[]]}
export function depreciation(v){
 const retention=v.retain5||.582;
 const ratio=modelRatio(v,+v.term),end=money(v.msrp*ratio);
 return {end,total:money(v.msrp-end),lossPct:100*(1-ratio),month:money((v.msrp-end)/v.term),retention};
}
export function prepare(v,car,stats,saved=false){
 const [basis,percent]=rule(car.make);
 const franchise=!!car.invoice&&!['tesla','rivian','lucid'].includes(car.make.toLowerCase());
 return {feeKept:0,tradeGain:0,holdbackCash:'',brandCurve:stats?.curve||null,buyPrice:'',buyFee:'',buyTaxes:'',bid:'',sellFee:'',avoided:'',saleCost:0,noBuy:false,
   stockDays:franchise&&!saved?56:0,stockApr:5.4,financedShare:100,
   creditMode:franchise&&!saved?'benchmark':'manual',holdbackRate:percent,holdbackBase:basis,
   stockAid:franchise&&!saved?assistance:0,extraCredit:0,stockMSRP:car.msrp,stockInvoice:car.invoice||0,
   destinationCharge:car.destination||0,retain5:stats?.resale5||.582,estimatedMarket:!saved&&v.market===Math.round(v.msrp*.58),...v};
}
export function dealerCosts(v){
 const basis=v.holdbackBase||'unknown',dest=+v.destinationCharge||0;
 const base=Math.max(0,(({'base invoice':+v.stockInvoice,'total invoice':+v.cost,'base MSRP':+v.stockMSRP,'total MSRP':+v.msrp})[basis]??+v.msrp)-dest);
 const custom=v.holdbackCash!=null&&v.holdbackCash!=='';
 const holdback=money(custom?+v.holdbackCash:base*(+v.holdbackRate||0)/100);
 const principal=money(+v.cost*(v.financedShare??100)/100);
 const perMonth=money(principal*(+v.stockApr||0)/1200);
 const carry=money(principal*(+v.stockApr||0)/100*(+v.stockDays||0)/365);
 const aid=+v.stockAid||0,other=+v.extraCredit||0,bonus=+v.incentives||0;
 const estimated=v.creditMode==='benchmark'?money(aid+holdback):0;
 const credits=money(estimated+other+bonus);
 const before=money(+v.cost+carry+(+v.expenses||0));
 const effective=money(before-credits);
 const preProfit=money(v.price-before),net=money(v.price-effective);
 return {principal,perMonth,carry,holdback,base,aid,other,bonus,credits,effective,before,net,preProfit,estimated};
}
export function extraErrors(v){
 let errors=[];
 if(v.holdbackCash!=null&&v.holdbackCash!==''&&(!Number.isFinite(+v.holdbackCash)||v.holdbackCash<0||v.holdbackCash>1e7))errors.push('Check the holdback dollar amount.');
 for(const [name,key,limit] of [['Lot days','stockDays',3650],['Inventory rate','stockApr',100],['Financed portion','financedShare',100],['Holdback rate','holdbackRate',100],['Financing assistance','stockAid',1e7],['Other dealer credits','extraCredit',1e7]]){
  if(v[key]!==undefined&&(v[key]===''||!Number.isFinite(+v[key])||+v[key]<0||+v[key]>limit))errors.push(name+' must be between 0 and '+limit+'.');
 }
 return errors;
}

export const annualRate=mf=>Math.round(Number(mf)*2400*1e6)/1e6;
export function linkRate(v,mf=v.mf){
 v.rateLinked=true;
 v.mf=mf;
 v.rate=annualRate(mf);
 return v;
}
export function vsSticker(price,msrp){
 if(!(msrp>0)||!(price>0))return null;
 const off=money(msrp-price);
 return {off,percent:100*off/msrp};
}
export function defaultCar(prices){
 return prices.find(p=>p.make==='Kia'&&p.model==='Telluride Hybrid'&&p.year===2027&&p.trim==='AWD X-Line SX 4dr SUV');
}
