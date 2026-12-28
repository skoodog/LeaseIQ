import {advice,chapters,steps,scenes,shortcuts,links,simulate} from './guide-data.mjs';
import {intent} from './intents.mjs';

// A selector points at a live control. Screens are opened by the same functions as the app buttons.
export const screens=['negotiate','signCheck','request','audit','vehicle','offers','incentives','optimizer','compare','dealer','saved','sources'];
export const targets={
 strategy:['#monthlyImpact'],swap:['#swap'],early:['#longPlan'],loans:['#loanShop'],waterfall:['#waterfall'],resale:['#endSummary'],
 worksheet:['#metrics'],price:['#dial-price','.dial'],signing:['#dial-due','.dial'],factor:['#dial-mf','.dial'],
 term:['#f-msrp','.pair'],residual:['#f-res','label'],fees:['#f-fees','.pair'],taxes:['[data-key="taxMode"]','.pair'],
 trade:['#f-trade','label'],maintenance:['#f-maintenance','.pair'],mileage:['#f-driving','.pair'],return:['#f-disposition','.pair'],
 payment:['#f-quote','.full'],chart:['#chart'],discount:['.financebar'],invoice:['#benchmarks'],inventory:['#f-stockDays','.pair'],
 holdback:['[data-key="creditMode"]','details'],depreciation:['.deploss'],counter:['#offields'],budget:['#f-budget','label'],
 profits:['#insightdata'],final:['#ledger'],breakdown:['#ledger'],export:['#analysis details.flat']
};
const topics={negotiate:'Quick quotes',request:'Get quotes',signCheck:'At signing',strategy:'Effective payment',swap:'Rate vs. price',early:'Buyout timing',loans:'Bank vs. dealer',resale:'Lease-end value',audit:'Check worksheet',waterfall:'Profit waterfall',profits:'Dealer profit',price:'Selling price',signing:'Cash at signing',factor:'Money factor',discount:'Discount rate',holdback:'Dealer credits',invoice:'Invoice',budget:'My budget',inventory:'Inventory cost',worksheet:'Quote checklist',chart:'Charts',term:'Terms',fees:'Fees',payment:'Check payment',counter:'Counteroffer',optimizer:'Deal optimizer',prepare:'What to ask',good:'Check my deal',dealer:'Dealer view',compare:'Compare',saved:'Saved deals',monthlyPitch:'Talking price',final:'Final checks',breakdown:'Full cost',vehicle:'Find a car',depreciation:'Depreciation',incentives:'Incentives',return:'Return costs',trade:'Trade equity',residual:'Residual',mileage:'Mileage',offers:'Lease ads',sources:'Sources',taxes:'Taxes',savings:'Find savings',export:'Export'};
const progressKey='leasedial-walk-v1';
export function mountGuide({context,ico,esc,openScreen}){
 const id=k=>document.getElementById(k),guide=id('guide'),app=id('dialog'),walk=id('walk'),ring=id('g-ring');
 const face=`<span class="g-face" aria-hidden="true">${ico('coach',23)}</span>`;
 document.querySelector('.g-launch .g-face').innerHTML=ico('coach',22);
 const button=(k,label,c='',attrs='')=>`<button type="button" class="${c}" data-help="${k}" ${attrs}>${label}</button>`;
 const named=(k,label,aria,c='')=>button(k,label,c,'aria-label="'+esc(aria)+'"');
 let progress=-1,last='',history=[],sessionKey='',view='ask',draft='',active=null,queued=false,finish=false;
 try{const n=steps.indexOf(localStorage.getItem(progressKey));if(n!==-1)progress=n}catch{}
 function savePlace(n){
  progress=n;
  try{if(n<0)localStorage.removeItem(progressKey);else localStorage.setItem(progressKey,steps[n])}catch{}
 }
 function syncContext(){
  const c=context(),sig=JSON.stringify([c.car,c.v,c.offer,c.opt?.deal,c.saved]);
  if(sig!==sessionKey){history=[];last='';sessionKey=sig}
  return c;
 }
 function sourceList(){
  return '<details class="g-links"><summary>Consumer guides and disclosures</summary>'+links.map(([t,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join('')+'</details>';
 }
 function script(a){
  return a.script?`<div class="g-line"><div><b>What to say</b>${named('copy',ico('copy',15)+' Copy','Copy dealer script','g-copy')}</div><blockquote>${esc(a.script)}</blockquote></div>`:'';
 }
 function welcome(c){
  const paused=progress>=0;
  const tip=c.r.valid?(c.example?'The numbers on screen are an example. Replace them with a written quote when you’re ready.':'I’ll use the numbers on your dashboard. Ask me to test a change or help you answer the salesperson.'):'Your lease needs a correction. Ask me to check the payment or start the tour.';
  return `<div class="g-intro"><h3>${finish?'You’re ready to compare quotes.':'How can I help with this lease?'}</h3><p>${esc(finish?'Keep a copy of each offer. You can return to any part of the tour or practice a response below.':tip)}</p></div>
   <div class="g-banner"><div><b>${paused?'Continue the tour':'Guided walkthrough'}</b><small>${paused?'Step '+(progress+1)+' of '+steps.length+' · '+esc(advice(steps[progress],c).title):'From first quote to signing'}</small></div>
   ${button('start',ico('play',17)+(paused?'Resume':'Start tour'),'g-white')}</div>
   <p class="g-kicker">Try asking</p>
   <div class="g-starters">${[['prepare','What should I ask first?'],['good','Is this a good deal?'],['audit','Can I check my worksheet?'],['strategy','What does signing cash add per month?'],['swap','Should I accept a higher money factor?'],['early','Could I refinance later?'],['whatif','What if I get $1,000 off?'],['monthlyPitch','They only want to talk monthly payments.']].map(([k,t])=>button('ask/'+k,t)).join('')}</div>`;
 }
 function tourMap(c){
  const item=(k,i)=>button((i==null?'locate/':'step/')+k,`<span>${i==null?ico('map',16):String(i+1).padStart(2,'0')}</span><b>${esc(advice(k,c).title)}</b>${i!=null&&progress===i?'<small>Resume</small>':''}`,'g-topic');
  return `<div class="g-intro"><h3>Choose a starting point</h3><p>Each step opens the real screen. The tour leaves your numbers alone unless you edit them.</p></div>
   <div class="g-controls">${button('start',progress>=0?'Resume tour':'Start tour','primary')}${progress>=0?button('restart','Start over','textbtn'):''}</div>`+
   chapters.map(([name,ks])=>'<h3 class="g-kicker">'+name+'</h3>'+ks.map(k=>item(k,steps.indexOf(k))).join('')).join('')+
   '<h3 class="g-kicker">More tools and details</h3>'+shortcuts.map(k=>item(k)).join('')+sourceList();
 }
 function dealerTalk(c){
  return '<div class="g-intro"><h3>What did the dealer say?</h3><p>Pick a situation for a reply you can use out loud or copy. Nothing is sent for you.</p></div><div class="g-starters">'+scenes.map(([k,t])=>button('ask/'+k,t)).join('')+'</div>'+sourceList();
 }
 function exchange(item,index){
  const a=item.a,latest=index===history.length-1;
  return `<article class="g-turn"><div class="g-user">${esc(item.q)}</div><div class="g-answer"><h3>${esc(a.title)}</h3><p>${esc(a.detail)}</p>${script(a)}
  <div class="g-actions">${button('locate/'+a.target,ico('target',16)+'Show me','textbtn')}
  ${latest&&a.related.map(k=>button('ask/'+k,esc(topics[k]||k),'g-related')).join('')||''}</div></div></article>`;
 }
 function render(tab='ask',where=''){
  const c=syncContext();
  view=tab;
  const vehicle=[c.car.year,c.car.make,c.car.model].join(' ');
  const subtitle=vehicle+' · '+(c.example?'Example':'Your inputs');
  const tabs=[['ask','Ask'],['map','Tour map'],['talk','Dealer talk']];
  const body=tab==='map'?tourMap(c):tab==='talk'?dealerTalk(c):history.length?history.map(exchange).join(''):welcome(c);
  guide.innerHTML=`<div class="g-head">${face}<div><h2 id="g-name">Lease Coach</h2><div class="g-sub">${esc(subtitle)}</div></div>${named('close',ico('close',21),'Close coach','g-icon')}</div>
   <div class="g-tabs" role="group" aria-label="Coach tools">${tabs.map(([k,t])=>button('tab/'+k,t,'','aria-pressed="'+(k===view)+'"')).join('')}</div>
   ${tab==='ask'&&history.length?'<div class="g-chatbar">'+(progress>=0?button('start','Resume tour · '+(progress+1)+'/'+steps.length,'textbtn'):button('start','Start tour','textbtn'))+button('clear','Clear chat','textbtn')+'</div>':''}
   <div class="g-scroll" tabindex="0" aria-label="Coach content">${body}</div>
   <div class="g-foot"><form id="g-form"><input type="text" id="g-question" aria-label="Ask about your lease" maxlength="360" autocomplete="off" enterkeyhint="send" placeholder="Ask about your lease…" value="${esc(draft)}"><button class="primary" type="submit" aria-label="Send question">${ico('send',20)}</button></form><div class="g-private">On-device guide · Answers use your current inputs</div></div>
   <div role="status" class="g-sr" id="g-status"></div>`;
  if(!guide.open)guide.showModal();
  const scroll=guide.querySelector('.g-scroll');
  if(where==='latest'||(view==='ask'&&history.length)){
   const turn=scroll.querySelector('.g-turn:last-of-type');
   if(turn)scroll.scrollTop=turn.offsetTop-10;
   if(history.length)id('g-status').textContent=history.at(-1).a.title+'. '+history.at(-1).a.detail;
  }
  id('g-question').oninput=e=>draft=e.target.value;
  id('g-form').onsubmit=e=>{e.preventDefault();const q=draft.trim();if(!q){id('g-question').focus();return}draft='';ask(q)};
  if(where==='keyboard')id('g-question').focus({preventScroll:true});
  else if(where==='latest')scroll.focus({preventScroll:true});
  else guide.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 function ask(q,topic){
  const c=syncContext();
  const calc=!topic||topic==='whatif'?simulate(q,c):null;
  const key=calc?.target||(topic==='whatif'?'payment':topic)||intent(q,last);
  if(key==='tour'){start(progress<0?0:progress);return}
  if(key==='map'){render('map');return}
  if(!topic&&/^(show me|where is (it|that)|take me there|open it)[ ?.!]*$/i.test(q)&&history.length){locate(history.at(-1).a.target);return}
  const a=calc||advice(key,c);
  if(!calc&&last===key&&/^(what (do|should) i (ask|say)|how (do|should) i ask|what should i say to them)/i.test(q))a.detail='Try the wording below, then ask for the revised figures in writing.';
  if(key!=='unknown')last=key;
  history.push({q,a});history=history.slice(-18);finish=false;
  render('ask','latest');
 }
 function contextTopic(){
  const name=id('dialogtitle').textContent;
  if(id('desk'))return ({request:'request',quick:'negotiate',contract:'signCheck'})[id('desk').querySelector('.desk-tabs [aria-pressed=true]')?.dataset.tab]||'negotiate';
  if(id('browseCredits')?.getAttribute('aria-pressed')==='true')return 'incentives';
  if(/check a worksheet/i.test(name))return 'audit';
  if(/effective monthly/i.test(name))return 'strategy';
  if(/expired incentive/i.test(name))return 'incentives';
  if(/counteroffer/i.test(name))return 'counter';
  if(/optimizer/i.test(name))return 'optimizer';
  if(/dealer view/i.test(name))return 'dealer';
  if(/advertised|lease offers/i.test(name))return 'offers';
  if(/compar/i.test(name))return 'compare';
  if(/save|delete/i.test(name))return 'saved';
  if(/assumptions|photo credits/i.test(name))return 'sources';
  if(/payment|cash/i.test(name))return 'payment';
  if(/signing/i.test(name))return 'signing';
  if(/total lease/i.test(name))return 'breakdown';
  if(/margin/i.test(name))return 'profits';
  if(/reset|^LeaseDial$/.test(name))return 'start';
  return 'vehicle';
 }
 function copy(b){
  const line=b.closest('.g-line').querySelector('blockquote');
  const fallback=()=>{
   const range=document.createRange();range.selectNodeContents(line);
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   b.textContent='Select & copy';
  };
  if(!navigator.clipboard?.writeText){fallback();return}
  navigator.clipboard.writeText(line.textContent).then(()=>{b.innerHTML=ico('check',15)+' Copied'},fallback);
 }

 // Keep the control available for editing. The outline never intercepts input.
 const small=()=>matchMedia('(max-width: 900px)').matches;
 function targetFor(k){
  const [selector,group]=targets[k]||[];
  let el=selector?document.querySelector(selector):null;
  if(!el||el.closest('[hidden]'))el=id('status').hidden?id('metrics'):id('status');
  if(group)el=el.closest(group)||el;
  return el;
 }
 function position(center=false){
  if(!active)return;
  const h=Math.ceil(walk.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--walk-height',h+'px');
  if(active.screen){ring.hidden=true;walk.classList.remove('w-left');return}
  const t=targetFor(active.key);
  let rect=t.getBoundingClientRect();
  const onLeft=!small()&&rect.left+rect.width/2>innerWidth*.56;
  walk.classList.toggle('w-left',onLeft);
  const wb=walk.getBoundingClientRect(),overlap=rect.right>wb.left-20&&rect.left<wb.right+20;
  const room=(overlap?wb.top:innerHeight)-32;
  if(center){
   const y=Math.max(18,Math.min((room-rect.height)/2+12,innerHeight*.28));
   window.scrollBy(0,rect.top-y);
   rect=t.getBoundingClientRect();
  }
  const gap=Math.min(7,Math.max(1,rect.left-3));
  Object.assign(ring.style,{top:(rect.top-gap)+'px',left:(rect.left-gap)+'px',width:(rect.width+2*gap)+'px',height:(rect.height+2*gap)+'px'});
  ring.hidden=false;
 }
 function follow(){
  if(!active||queued)return;queued=true;requestAnimationFrame(()=>{queued=false;position()});
 }
 new ResizeObserver(follow).observe(walk);
 window.addEventListener('scroll',follow,{passive:true});
 window.addEventListener('resize',()=>{if(active)position(true)});
 function detach(restore){
  const old=active;active=null;
  walk.hidden=true;ring.hidden=true;
  document.body.classList.remove('g-walking');
  app.classList.remove('g-host');
  if(walk.parentElement!==document.body)document.body.append(walk);
  if(restore&&old?.expanded&&old.expanded.isConnected)old.expanded.open=false;
  document.documentElement.style.removeProperty('--walk-height');
 }
 function end({dismiss=false}={}){
  const was=active;
  detach(dismiss);
  if(dismiss&&app.open)app.close();
  if(was?.screen&&app.open)app.querySelector('[data-do=close]')?.focus({preventScroll:true});
  else if(was&&!dismiss)document.querySelector('.g-launch')?.focus({preventScroll:true});
 }
 function start(i){if(i>=0&&i<steps.length)locate(steps[i],i)}
 function locate(key,i=-1){
  if(guide.open)guide.close();
  // Help opened from the audit should preserve the numbers already entered.
  const reuse=app.open&&((key==='audit'&&!!id('sheet'))||(!!id('desk')&&key===contextTopic()));
  end({dismiss:!reuse});
  const screen=screens.includes(key);
  if(screen&&!reuse)openScreen(key);
  const a=advice(key,context());
  active={key,i,screen,expanded:null};
  if(i>=0)savePlace(i);
  if(screen){
   app.classList.add('g-host');
   app.append(walk);app.scrollTop=0;
  }else{
   const d=targetFor(key).closest('details');
   if(d&&!d.open){d.open=true;active.expanded=d}
  }
  const phase=chapters.find(([,ks])=>ks.includes(key))?.[0]||'Lease Coach';
  const num=i<0?'Quick guide':(i+1)+' of '+steps.length+' · '+phase;
  walk.innerHTML=`<div class="w-header">${face}<span>${esc(num)}</span>${named('map',ico('map',19),'Tour map','g-icon')}${named('pause',ico('close',20),i<0?'Close guide':'Pause tour','g-icon')}</div>
    ${i>=0?'<progress value="'+(i+1)+'" max="'+steps.length+'" aria-label="Tour progress"></progress>':''}
    <div class="w-main" tabindex="0"><h2 id="w-title" tabindex="-1">${esc(a.title)}</h2><p id="w-copy">${esc(a.detail)}</p>
    <div id="w-script">${script(a)}</div></div>
    <div class="w-nav">${button('askHere',ico('coach',18)+'Ask coach','textbtn')}
    ${i<0?button('done','Done','primary'):(i>0?button('prev','Back','secondary'):'')+button('next',i===steps.length-1?'Finish':'Next','primary')}</div>`;
  document.body.classList.add('g-walking');
  walk.hidden=false;
  position(true);
  id('w-title').focus({preventScroll:true});
  requestAnimationFrame(()=>{if(active?.key===key)position(true)});
 }
 function pauseForChat(mode){
  const key=active?.key;
  end();
  if(mode==='map')render('map');
  else if(key)ask('Help with '+advice(key,context()).title.toLowerCase(),key);
  else render();
 }
 function refreshStep(){
  if(!active)return;
  const a=advice(active.key,context());
  if(id('w-copy').textContent!==a.detail)id('w-copy').textContent=a.detail;
  if(walk.querySelector('blockquote')?.textContent!==a.script)id('w-script').innerHTML=script(a);
  follow();
 }
 document.addEventListener('input',()=>{if(active)requestAnimationFrame(refreshStep)});
 document.addEventListener('change',()=>{if(active)requestAnimationFrame(refreshStep)});
 app.addEventListener('close',()=>{if(!app.open&&active?.screen)end()});
 new MutationObserver(()=>{
  if(!active)return;
  if(app.open!==active.screen)end();else follow();
 }).observe(app,{attributes:true,attributeFilter:['open']});
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!active||guide.open)return;
  e.preventDefault();end();
 },true);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(!b.dataset.help){
   if(active&&b.dataset.do&&!['stepDown','stepUp','mindue','average','invoice','unknown','restoreMarket','budget','csv'].includes(b.dataset.do)){
    end();
   }
   if(active)requestAnimationFrame(refreshStep);
   return;
  }
  e.preventDefault();
  const [op,key]=b.dataset.help.split('/');
  switch(op){
   case 'open':if(active){pauseForChat('ask');break}render('ask');break;
   case 'context':if(active)end();ask('How do I use this screen?',contextTopic());break;
   case 'close':guide.close();break;
   case 'tab':render(key);break;
   case 'clear':history=[];last='';draft='';finish=false;render();break;
   case 'ask':ask(b.textContent.trim(),key);break;
   case 'copy':copy(b);break;
   case 'start':start(progress>=0?progress:0);break;
   case 'restart':start(0);break;
   case 'step':start(steps.indexOf(key));break;
   case 'locate':locate(key);break;
   case 'map':pauseForChat('map');break;
   case 'askHere':pauseForChat('ask');break;
   case 'pause':end();break;
   case 'done':end();break;
   case 'prev':if(active)start(active.i-1);break;
   case 'next':
    if(!active)break;
    if(active.i+1<steps.length)start(active.i+1);
    else{end({dismiss:true});savePlace(-1);history=[];last='';finish=true;render()}
    break;
  }
 });
 guide.addEventListener('click',e=>{
  if(e.target===guide){
   const r=guide.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();
  }
 });
}
