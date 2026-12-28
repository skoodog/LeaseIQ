// Explicit allowlist. A request never inherits the buyer’s private targets,
// quote, dealer estimates, trade details or signing budget from the dashboard.
export function quoteRequest({vehicle,term,miles,stock='',zip='',exact=false,due='',email=false}){
 const clean=x=>String(x??'').replace(/\s+/g,' ').trim();
 const name=[vehicle?.year,vehicle?.make,vehicle?.model,vehicle?.trim].map(clean).filter(Boolean).join(' ');
 const number=x=>/^\d+$|^\d{1,3}(?:,\d{3})+$/.test(clean(x))?Number(clean(x).replace(/,/g,'')):NaN;
 const months=number(term),annual=number(miles);
 zip=clean(zip);
 stock=clean(stock).replace(/^#\s*/,'');
 if(!clean(vehicle?.make)||!clean(vehicle?.model))return {error:'Choose a vehicle first.'};
 if(!(months>=2&&months<=120))return {error:'Enter a term of 2–120 whole months.'};
 if(!(annual>0&&annual<=1e7))return {error:'Enter the number of miles allowed each year.'};
 if(zip&&!/^\d{5}$/.test(zip))return {error:'Enter a five-digit ZIP code or leave it blank.'};
 if(stock&&!/^[A-Za-z0-9][A-Za-z0-9 ./_-]{0,31}$/.test(stock))return {error:'Check the stock number or VIN, or leave it blank.'};
 const vehicleText=name+(stock?' ('+stock+')':'');
 const terms=months+' months, '+annual.toLocaleString('en-US')+' miles/year'+(zip?', ZIP '+zip:'');
 let signing='Only the first payment and required fees and taxes at signing, with no cash down.';
 let brief='First payment + required fees and tax only at signing.';
 if(exact){
  const amount=clean(due);
  if(!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(amount))return {error:'Enter the total cash due at signing in dollars and cents.'};
  const cash=Number(amount.replace(/[$,]/g,''));
  if(cash>1e9)return {error:'Check the cash due at signing.'};
  const usd=cash.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:cash%1?2:0});
  signing='Please quote '+usd+' total due at signing, including any first payment, fees and taxes due then.';
  brief=usd+' total at signing including any first payment.';
 }
 const opening='Hi, could you send a written lease quote for the '+vehicleText+'?';
 if(!email)return {text:'Hi, please quote a lease on the '+vehicleText+', '+terms+'. '+brief+' No optional add-ons. Please send VIN, MSRP, pre-rebate price, rebate eligibility, base and quoted money factors, residual, fees, cash due, monthly with tax and expiry. Thanks!'};
 return {text:[
  opening,
  'I’m comparing offers for '+terms+'. '+signing+' Please exclude all optional add-ons.',
  'Please include these items on the worksheet.\n'+
  '• VIN, window sticker and availability\n'+
  '• MSRP and selling price before rebates\n'+
  '• Each incentive, who qualifies and which ones can be combined\n'+
  '• Lender, assumed credit tier, base and quoted money factors, total rent charge and residual in dollars and percent\n'+
  '• Adjusted capitalized cost, itemized fees and taxes, and which charges are rolled into the lease\n'+
  '• Total cash due at signing with a breakdown, including any refundable deposit\n'+
  '• Monthly payment including tax, first payment date and number of payments\n'+
  '• Excess mileage rate, return and purchase fees, and quote expiration date',
  'Please flag any differences from the requested terms. Thank you!'
 ].join('\n\n')};
}

export function mountRequest(root,{state,ico,esc}){
 const {vehicle,v}=state;
 const name=[vehicle.year,vehicle.make,vehicle.model,vehicle.trim].filter(Boolean).join(' ');
 const q=k=>root.querySelector('[data-request="'+k+'"]');
 const field=(key,title,mode,value='',hint='',extra='')=>
  `<label>${title}<input data-request="${key}" type="text" inputmode="${mode}" value="${esc(value)}" placeholder="${hint}" autocomplete="off" ${extra}></label>`;
 root.innerHTML=`
  <div class="desk-flex"><strong style="overflow-wrap:anywhere">${esc(name)}</strong><button type="button" class="textbtn" data-do="vehicle">Change vehicle</button></div>
  <p class="small">Ask several dealers for the same terms. Keep your target payment and trade separate.</p>
  <div class="pair">
   ${field('term','Months','numeric',v.term)+field('miles','Miles per year','numeric',v.miles)}
   ${field('zip','Registration ZIP','numeric','','Optional')+field('stock','Stock # or VIN','text','','Optional','maxlength="32"')}
   <label class="full">Cash at signing<select data-request="mode"><option value="minimum">First payment + fees and tax</option><option value="exact">Specify total cash due</option></select></label>
   <div class="full" data-request="amount" hidden>${field('due','Total cash due at signing ($)','decimal','','Include any first payment')}<small>This amount appears in your request.</small></div>
  </div>
  <div role="group" aria-label="Message format" class="desk-switch" style="margin-top:16px">
   <button type="button" data-request="short" aria-pressed="true">Short text</button>
   <button type="button" data-request="long" aria-pressed="false">Detailed email</button>
  </div>
  <div class="desk-out">
   <div data-request="preview" role="region" aria-label="Message preview" style="white-space:pre-wrap;overflow-wrap:anywhere"></div>
   <p data-request="error" role="alert" class="caution" hidden></p>
   <textarea readonly data-request="manual" aria-label="Message to copy manually" hidden></textarea>
   <div class="actions"><button type="button" class="primary" data-request="copy">${ico('copy',16)} Copy message</button>
    <span data-request="status" role="status" class="small"></span></div>
  </div>
  <div class="actions"><button type="button" data-tab="quick" class="secondary">Compare replies</button><button type="button" data-do="audit" class="textbtn">Check a worksheet</button></div>`;
 let email=false;
 function update(){
  const exact=q('mode').value==='exact';
  q('amount').hidden=!exact;
  const {text,error}=quoteRequest({vehicle,term:q('term').value,miles:q('miles').value,zip:q('zip').value,
    stock:q('stock').value,exact,due:q('due').value,email});
  q('short').setAttribute('aria-pressed',String(!email));
  q('long').setAttribute('aria-pressed',String(email));
  q('error').hidden=!error;
  q('error').textContent=error||'';
  q('preview').textContent=text||'';
  q('preview').hidden=!!error;
  q('manual').hidden=true;
  q('manual').value='';
  q('copy').disabled=!!error;
  q('status').textContent='Nothing is sent automatically.';
 }
 q('short').onclick=()=>{email=false;update()};
 q('long').onclick=()=>{email=true;update()};
 q('mode').onchange=update;
 for(const key of ['term','miles','zip','stock','due'])q(key).oninput=update;
 q('copy').onclick=async()=>{
  const preview=q('preview'),text=preview.textContent;
  if(!text)return;
  try{
   await navigator.clipboard.writeText(text);
   if(preview.isConnected&&preview.textContent===text)q('status').textContent='Copied. Paste into your message.';
  }catch{
   if(!preview.isConnected||preview.textContent!==text)return;
   const box=q('manual');
   preview.hidden=true;
   box.hidden=false;
   box.value=text;
   box.focus();
   box.select();
   q('status').textContent='Select the message above and choose Copy.';
  }
 };
 update();
}
