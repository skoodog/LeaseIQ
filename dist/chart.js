const blue='#225de5',green='#008575',ink='#526682';
export function drawChart(el,points,fmt,labels,isPct){
 const cv=document.createElement('canvas'),tip=document.createElement('div');
 tip.className='tip';tip.hidden=true;el.replaceChildren(cv,tip);
 const ctx=cv.getContext('2d'),n=points.length-1;
 el.setAttribute('aria-valuemax',n);el.setAttribute('aria-valuenow',n);
 let active=null,lo,hi,x,y,l,w,h,top,bottom;
 const short=v=>isPct?+(v.toFixed(3))+'%':(v<0?'−':'')+'$'+(Math.abs(v)>=1000?+(Math.abs(v)/1000).toFixed(2)+'k':Math.abs(v).toFixed(0));
 const line=(a,b,c,d,color,dash=[])=>{ctx.beginPath();ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.lineWidth=1;ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();ctx.setLineDash([])};
 const dot=(m,v,color,rad=4.5)=>{ctx.beginPath();ctx.arc(x(m),y(v),rad,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()};
 function paint(){
  const d=Math.max(1,window.devicePixelRatio||1);w=el.clientWidth;h=el.clientHeight;
  if(w<20)return;
  cv.width=w*d;cv.height=h*d;ctx.scale(d,d);
  ctx.font='12px Inter,system-ui';ctx.lineCap='round';ctx.lineJoin='round';
  let all=points.flat().filter(Number.isFinite);
  lo=Math.min(...all);hi=Math.max(...all);
  if(!isPct||lo<0){lo=Math.min(0,lo);hi=Math.max(0,hi)}
  if(hi-lo<.00001){hi+=1;lo-=1}
  let step=(hi-lo)/4,exp=10**Math.floor(Math.log10(step));
  step=([1,1.25,1.5,2,2.5,3,4,5,6,7.5,8,10].find(v=>v>=step/exp)||10)*exp;
  lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
  const count=Math.round((hi-lo)/step);
  const ticks=Array.from({length:count+1},(_,i)=>Number((lo+step*i).toPrecision(9)));
  l=Math.max(...ticks.map(v=>ctx.measureText(short(v)).width))+13;
  top=14;bottom=h-31;
  x=i=>l+i/n*(w-l-21);y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
  ctx.textBaseline='middle';ctx.textAlign='right';ctx.fillStyle=ink;
  for(const t of ticks){line(l,y(t),w-20,y(t),t===0?'#cdd8e8':'#dce4ef',t===0?[]:[3,4]);ctx.fillText(short(t),l-10,y(t))}
  ctx.textAlign='center';
  const segments=Math.min(n,w<390?4:6);
  for(let i=0;i<=segments;i++){
   const m=Math.round(i*n/segments);
   ctx.fillText(m===0?'Start':m+(w<390?'m':' mo'),x(m),h-10);
  }
  const curve=(j)=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(x(i),y(p[j])):ctx.moveTo(x(i),y(p[j])))};
  curve(0);ctx.lineTo(x(n),bottom);ctx.lineTo(x(0),bottom);ctx.closePath();
  const g=ctx.createLinearGradient(0,top,0,bottom);g.addColorStop(0,'#286afa30');g.addColorStop(1,'#286afa03');ctx.fillStyle=g;ctx.fill();
  curve(0);ctx.strokeStyle=blue;ctx.lineWidth=2.8;ctx.stroke();
  curve(1);ctx.strokeStyle=green;ctx.lineWidth=2.3;ctx.setLineDash([6,5]);ctx.stroke();ctx.setLineDash([]);
  const m=active??n;
  if(active!==null)line(x(m),top,x(m),bottom,'#a1b2ca',[3,4]);
  dot(m,points[m][0],blue,5);dot(m,points[m][1],green);
  const title=m===0?'At signing':m===n?'Month '+m+' · Return':'Month '+m;
  el.setAttribute('aria-valuenow',m);el.setAttribute('aria-valuetext',title+', '+labels.map((a,i)=>a+' '+fmt(points[m][i])).join(', '));
  tip.hidden=active===null;
  if(active!==null){
   tip.innerHTML='<b>'+title+'</b>'+labels.map((a,i)=>'<div>'+a+' <strong>'+fmt(points[m][i])+'</strong></div>').join('');
   tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(m)+(x(m)>w/2?-tip.offsetWidth-12:12)))+'px';
   tip.style.top=(y(points[m][0])<h*.48?h-tip.offsetHeight-28:4)+'px';
  }
 }
 const where=e=>{const rel=e.clientX-el.getBoundingClientRect().left;active=Math.max(0,Math.min(n,Math.round(n*(rel-l)/(w-l-21))));paint()};
 el.onpointermove=el.onpointerdown=where;
 el.onpointerleave=e=>{if(e.pointerType==='mouse'){active=null;paint()}};
 el.onblur=()=>{active=null;paint()};
 el.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End','Escape'].includes(e.key))return;e.preventDefault();
 active=e.key==='Escape'?null:e.key==='Home'?0:e.key==='End'?n:Math.min(n,Math.max(0,(active??n)+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)));paint()};
 paint();return paint;
}
