import {brandRatio,exitValue,explainExit,modelRatio,present} from './end-value.mjs';
const pct=n=>n==null?'—':(n*100).toFixed(1)+'%';
const shade=['#225de5','#007d76','#8654c9'];
const years=[0,12,24,36,48,60];
function plot(lines,month,term,width){
 const w=Math.max(260,Math.round(width)||500),h=w>420?185:160;
 const x=m=>40+(w-65)*m/60,y=n=>12+(h-42)*(1-n)/.9;
 let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Share of original value by vehicle age. Use the month slider or expand data below.">`;
 for(const p of [1,.8,.6,.4,.2]){
  svg+=`<path stroke="#e5eaf2" d="M40 ${y(p)} H${w-25}"/><text x="34" text-anchor="end" y="${y(p)+4}">${Math.round(p*100)}%</text>`;
 }
 for(const m of years)svg+=`<text x="${x(m)}" y="${h-7}" text-anchor="middle">${m?m/12+' yr':'New'}</text>`;
 if(term!==month&&term<=60)svg+=`<path d="M${x(term)} 10 V${h-30}" stroke="#7d8da2" stroke-dasharray="3 3"/>`;
 svg+=`<path d="M${x(month)} 9 V${h-29}" stroke="#51637d"/>`;
 for(const {fn,index:i} of lines){
  const data=Array.from({length:61},(_,m)=>fn(m));
  const path=data.map((n,m)=>n==null?'':(m&&data[m-1]!=null?'L':'M')+x(m).toFixed(2)+' '+y(n).toFixed(2)).join(' ');
  svg+=`<path d="${path}" stroke="${shade[i]}" stroke-width="${i?2.2:3}" fill="none" stroke-linecap="round" stroke-dasharray="${['none','7 4','2 4'][i]}"/>`;
  if(data[1]==null&&data[60]!=null)svg+=`<circle cx="${x(60)}" cy="${y(data[60])}" r="4" fill="${shade[i]}"/>`;
  if(data[month]!=null)svg+=`<circle cx="${x(month)}" cy="${y(data[month])}" r="4.6" fill="${shade[i]}" stroke="white" stroke-width="1.7"/>`;
 }
 return svg+'</svg>';
}
export function valuePanel({root,car,v,brandData,stat,esc,cash,usd,row,field,more,link,btn,tick,ico}){
 let current,month=Math.min(+v.term,60),term=+v.term,lines=[];
 const brands=Object.keys(brandData).sort(),make=brands.find(k=>k.toLowerCase()===car.make.toLowerCase());
 const brand=brandData[make],label=v.brandCurve?make+' average':stat?car.model:'US average';
 const options=brands.filter(k=>k!==make).map(k=>`<option>${esc(k)}</option>`).join('');
 const q=s=>root.querySelector('#'+s);
 const set=(k,s)=>q(k).innerHTML=s;
 const valField=(k,t)=>field(k,t).replace('placeholder="0"','placeholder="Optional"');
 const resource=k=>link(brandData[k].source,esc(k)+' · '+brandData[k].provider);
 root.innerHTML=`<div class="heading"><h2>${ico('car')}Lease-end value</h2>${btn('exitCoach','What to ask','textbtn')}</div>
  <div id="endSummary"></div>
  <div class="value-head"><h3>Value retained</h3><label><select aria-label="Compare another brand" id="peer"><option value="">Compare brand</option>${options}</select></label></div>
  <div id="valuePlot"></div>
  <div class="value-range"><b id="monthLabel"></b><input id="monthMarker" min="0" max="60" type="range" aria-label="Vehicle age in months"><button class="textbtn" id="atTerm">Lease end</button></div>
  <div id="seriesKeys" aria-live="polite"></div>
  ${more('Annual data & sources','<div id="annualData"></div>')}
  <div class="end-block" id="exitChoices">
   <h3>Return or buy?</h3>
   <div id="shopperValue"></div>
   ${more('Enter a buyout or resale bid',`<p class="note">Use end-of-term amounts. Leave the price blank to test the residual and the bid blank to test projected resale. Enter zero for confirmed free items.</p>
    ${tick('noBuy','My lease has no purchase option',v.noBuy)}
    <div id="buyFields"><div class="pair">${valField('buyPrice','Contract buyout')+valField('bid','Written resale bid')+valField('buyFee','Purchase fee')+valField('buyTaxes','Tax, title & registration')+valField('sellFee','Your selling costs')+valField('avoided','Return fees avoided')}</div>
    <p id="returnCeiling" class="small"></p><p class="note">Add only confirmed waivers. For an all-in payoff, omit charges already included. Check lender restrictions on third-party sales. Assumes a cash purchase and immediate resale at maturity.</p>
    <div id="purchaseDetails"></div></div>`)}
   ${more('Lease owner’s net resale',`<div id="ownerNumbers"></div>${field('saleCost','Reconditioning, transport & selling costs')}<p class="note">These costs reduce lease-owner proceeds and discounted profit. A selling dealer may have no stake in the returned car. Leave costs at zero for a net resale quote.</p>${btn('marketEdit','Edit market value and return fees','textbtn')}`)}
   <div class="end-ask"><b>For your next quote</b><p id="endAsk"></p>${btn('copyExit',ico('copy',16)+' Copy question','textbtn')}</div>
   <p class="small">Scheduled closed-end leases · ${link('https://www.federalreserve.gov/Pubs/leasing/resource/different/return.htm','Federal Reserve guidance')}</p>
  </div>`;
 function configure(){
  const peer=q('peer').value;
  lines=[{index:0,name:label,fn:m=>modelRatio(v,m)}];
  if(v.brandCurve)lines.push({index:1,name:'US estimate',fn:m=>.582**(m/60)});
  else if(brand)lines.push({index:1,name:make,fn:m=>brandRatio(brand,m)});
  if(peer)lines.push({index:2,name:peer,fn:m=>brandRatio(brandData[peer],m)});
  set('annualData',`<div class="scroller"><table><thead><tr><th>Age</th>${lines.map(l=>'<th>'+esc(l.name)+'</th>').join('')}</tr></thead><tbody>${years.slice(1).map(m=>'<tr><td>'+m/12+' yr</td>'+lines.map(l=>'<td>'+pct(l.fn(m))+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
   <p class="note">${v.brandCurve?'No model history. The '+esc(make)+' brand proxy':stat?link(stat.source,esc(stat.basis)+' · iSeeCars'):'No model figure. Using the '+link('https://www.iseecars.com/cars-that-hold-their-value-study','US average')} retains ${pct(v.retain5)} at five years. Model and ${link('https://www.iseecars.com/cars-that-hold-their-value-study','US')} estimates assume constant percentage loss from MSRP between new and year five. The estimates exclude individual mileage, condition, options and local demand.</p>
   ${[make,peer].filter(Boolean).map(k=>'<p class="note">'+resource(k)+' · '+esc(brandData[k].note)+'</p>').join('')}
   <p class="note">Data snapshot · Dec 27, 2026. Brand points represent different vehicles at each age. Straight lines connect reported years. A dash means unavailable. The comparison never changes your payment or residual.</p>`);
 }
 function redraw(){
  if(!current)return;
  set('valuePlot',plot(lines,month,term,q('valuePlot').clientWidth));
  q('monthMarker').value=month;q('monthMarker').setAttribute('aria-valuetext',month+' months');
  q('monthLabel').textContent='Month '+month;
  set('seriesKeys',lines.map(({name,index:i,fn})=>{
   const n=fn(month);
   return `<div class="series-row"><span><i style="--key:${shade[i]};border-style:${['solid','dashed','dotted'][i]}"></i>${esc(name)}${!i?' est.':''}</span><b>${pct(n)}</b><span>${n==null?'5 yr only':v.msrp>0?cash(n*v.msrp):'—'}</span></div>`;
  }).join('')+'<p class="small">All values use the same MSRP. Sliding only changes this chart.</p>');
 }
 configure();
 q('peer').onchange=()=>{configure();redraw()};
 q('monthMarker').oninput=e=>{month=+e.target.value;redraw()};
 q('atTerm').onclick=()=>{month=Math.min(term,60);redraw()};
 function point(e){
  const box=q('valuePlot').getBoundingClientRect();
  month=Math.round(Math.min(60,Math.max(0,60*(e.clientX-box.left-40)/(box.width-65))));
  redraw();
 }
 q('valuePlot').onpointerdown=e=>{q('valuePlot').setPointerCapture(e.pointerId);point(e)};
 q('valuePlot').onpointermove=e=>{if(q('valuePlot').hasPointerCapture(e.pointerId))point(e)};
 const ob=new ResizeObserver(redraw);
 ob.observe(q('valuePlot'));
 const statBox=(t,n,s)=>`<div><span>${t}</span><b>${n}</b><small>${s}</small></div>`;
 const diff=n=>n>0?'+'+usd(n):usd(n);
 const valueRow=(title,n,b=false)=>row(title,usd(n),b);
 function update(r){
  current=r;
  if(term!==+v.term)month=Math.min(60,term=+v.term);
  redraw();
  q('buyFields').hidden=!!v.noBuy;
  const a=exitValue(v,r);
  q('f-buyPrice').placeholder=r.valid?usd(r.residual):'Residual';
  q('f-bid').placeholder=r.valid?usd(a.value):'Market';
  if(!a){
   for(const k of ['endSummary','shopperValue','ownerNumbers','purchaseDetails','returnCeiling','endAsk'])set(k,'');
   set('endSummary','<p class="caution">Check your lease inputs. You can still compare retention curves.</p>');q('endAsk').parentElement.hidden=true;return;
  }
  q('endAsk').parentElement.hidden=false;
  const gap=brandRatio(brand,term);
  const d=modelRatio(v,term)-(gap??0);
  const versus=gap==null?'':` ${esc(label)} is modeled ${(Math.abs(d)*100).toFixed(1)} percentage points ${d<0?'below':'above'} the ${esc(make)} average.`;
  set('endSummary',`<div class="insightPair value-pair">${statBox(v.estimatedMarket?'Projected resale':'Your resale value',cash(a.value),pct(a.retained)+' of MSRP')+statBox('Contract residual',cash(r.residual),pct(r.residual/v.msrp)+' of MSRP')}</div>
   <p class="small"><b>${cash(Math.abs(a.grossGap))} ${a.grossGap>=0?'above':'below'} residual</b> at ${term} months.${v.estimatedMarket?v.brandCurve?' Using the '+esc(make)+' average. No specific resale history for this model.':stat?versus:' US average used.':' Your resale input is independent of the chart.'}</p>`);
  set('ownerNumbers',valueRow('Expected resale',a.value)+valueRow('Selling costs',-a.ownerCosts)+valueRow('Net to lease owner',a.ownerNet,true)+row('Net vs. residual',diff(a.ownerGap))+valueRow('Net resale in today’s dollars',a.ownerNet/(1+v.rate/100)**(term/12)));
  const action=explainExit(v,r);
  set('returnCeiling',`Your modeled return charges total ${usd(r.end)}.`);
  let result=`<p class="note">A standard return includes ${usd(a.returnFees)} in estimated fees. The lease owner keeps any resale gain and takes the market loss.</p>`;
  if(a.canBuy&&!a.error){
   const warn=a.estimated?'Illustration · Blank fees and taxes count as $0.':'Based on your entered costs.';
   const parts=[!present(v.bid)&&'projected resale',!present(v.buyPrice)&&'residual as buyout'].filter(Boolean);
   result+=`<div class="net-strip"><span>${a.net<0?'Buy & sell shortfall':'Potential buy & sell proceeds'}<small>${usd(a.bid)} bid less ${usd(a.threshold)} in costs</small></span><b>${diff(a.net)}</b></div>
    <p class="note">${parts.length?'Using '+parts.join(' and ')+'. ':''}${warn} ${action}</p>`;
   set('purchaseDetails',valueRow('Price including purchase costs',a.cost)+valueRow('Bid less selling expenses',a.bid-a.selling)+row('Net after purchase',diff(a.net),true)+valueRow('Confirmed avoided charges',a.avoided)+row('Advantage vs. returning',diff(a.advantage),true)+valueRow('Break-even bid vs. returning',a.breakEven)+valueRow('Total lease cost if returned',r.allIn)+valueRow('Total lease cost if bought & sold',a.buyAndSellTotal));
  }else{
   result+='<p class="note">'+esc(action)+'</p>';set('purchaseDetails','');
  }
  set('shopperValue',result);
  q('endAsk').textContent=v.noBuy?'Please quote the same vehicle at '+term+' months with a purchase option. Which return charges could be waived?':
   `At ${term} months, is the buyout fixed at ${usd(a.ask??r.residual)}? Please itemize the tax and fees, confirm which return charges are waived and show any offer for my car separately from my next lease.`;
 }
 return {update,stop:()=>ob.disconnect()};
}
