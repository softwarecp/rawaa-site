/* Rawaa native layer: springs, haptics, bottom sheets, skeletons, pull-to-refresh, page transitions.
   No dependencies. Exposes window.RWN; app/index.html decides when to use each piece. Styles: native.css */
(function(){
'use strict';
const root=document.documentElement;
const mqRM=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const calm=()=>mqRM.matches;
const rtl=()=>root.dir==='rtl';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* ---------- springs ----------
   One table drives both worlds: CSS gets each spring as --sp-NAME (easing) + --sp-NAME-d (duration),
   gestures use the same numbers through spring() so they can start from the finger's velocity. */
const SP={
 press :{stiffness:600,damping:30,mass:1},   // finger down / up on buttons and cards
 snappy:{stiffness:420,damping:34,mass:1},   // toggles, chips, progress bars
 bouncy:{stiffness:380,damping:20,mass:1},   // small confirmations: heart, badge, tick
 sheet :{stiffness:320,damping:32,mass:1},   // bottom sheets, toast
 page  :{stiffness:300,damping:33,mass:1}    // screen changes
};
/* displacement of a unit spring at rest target 1, starting at 0, after t seconds */
function curve(p){const w=Math.sqrt(p.stiffness/p.mass),z=p.damping/(2*Math.sqrt(p.stiffness*p.mass));
 if(z<1){const wd=w*Math.sqrt(1-z*z);return t=>1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))}
 return t=>1-Math.exp(-w*t)*(1+w*t)}
function settle(p){const f=curve(p);let last=0;for(let t=0;t<3;t+=1/120)if(Math.abs(1-f(t))>.002)last=t;return last+1/120}
const EASE={};
(function(){const lin=window.CSS&&CSS.supports&&CSS.supports('transition-timing-function','linear(0,1)');
 Object.keys(SP).forEach(k=>{const p=SP[k],d=settle(p),f=curve(p),n=32;let e='cubic-bezier(.22,1.2,.36,1)';
  if(lin){const s=[];for(let i=0;i<=n;i++)s.push(i===n?1:+f(d*i/n).toFixed(4));e='linear('+s.join(',')+')'}
  EASE[k]={easing:e,duration:Math.round(d*1000)};
  root.style.setProperty('--sp-'+k,e);root.style.setProperty('--sp-'+k+'-d',EASE[k].duration+'ms')})})();
/* interruptible spring for gestures: returns {stop,value,velocity} */
function spring(o){const p=SP[o.type||'sheet'],to=o.to;let x=o.from,v=o.velocity||0,raf=0,last=0,dead=false;
 const done=()=>{dead=true;x=to;o.update(to);if(o.rest)o.rest()};
 if(calm()||document.hidden){done();return{stop(){},get value(){return x},get velocity(){return 0}}}
 const step=now=>{if(dead)return;let dt=last?Math.min((now-last)/1000,.064):1/60;last=now;
  for(;dt>0;dt-=1/240){const h=Math.min(dt,1/240);v+=(-p.stiffness*(x-to)-p.damping*v)/p.mass*h;x+=v*h}
  if((o.clamp&&((o.from<to&&x>=to)||(o.from>to&&x<=to)))||(Math.abs(x-to)<.4&&Math.abs(v)<12)){done();return}
  o.update(x);raf=requestAnimationFrame(step)};
 raf=requestAnimationFrame(step);
 return{stop(){dead=true;cancelAnimationFrame(raf)},get value(){return x},get velocity(){return v}}}
function anim(el,frames,type,extra){if(!el||!el.animate||calm())return null;try{return el.animate(frames,Object.assign({},EASE[type||'snappy'],extra||{}))}catch(e){return null}}

/* ---------- haptics ----------
   Android browsers: Vibration API. iPhone: Safari has no Vibration API, but flipping a hidden
   <input type=checkbox switch> taps the Taptic Engine on some iOS versions; elsewhere it does nothing. */
const HP={select:8,light:10,medium:18,snap:12,success:[12,60,22],warn:[20,50,20],error:[28,50,28,50,28]};
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let hLast=0,hOn=true,sw=null;
try{hOn=localStorage.getItem('rwhaptic')!=='0'}catch(e){}
function iosTap(){if(!sw){const i=document.createElement('input');i.type='checkbox';if(!('switch' in i))return;i.setAttribute('switch','');i.tabIndex=-1;
  sw=document.createElement('label');sw.setAttribute('aria-hidden','true');sw.style.cssText='position:fixed;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;bottom:0;left:0';
  sw.appendChild(i);sw.addEventListener('click',e=>e.stopPropagation());document.body.appendChild(sw)}
 const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;   // never disturb the keyboard
 sw.click()}
function haptic(kind){const now=Date.now(),strong=Array.isArray(HP[kind]);if(!hOn||(now-hLast<50&&!strong))return;
 if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;hLast=now;
 try{if(navigator.vibrate)navigator.vibrate(HP[kind]||HP.light);else if(ios)iosTap()}catch(e){}}
const hapticsOn=v=>{if(v!==undefined){hOn=!!v;try{localStorage.setItem('rwhaptic',hOn?'1':'0')}catch(e){}if(hOn)haptic('light')}return hOn};
const canHaptic=()=>!!navigator.vibrate||ios;

/* ---------- bottom sheet ---------- */
let CUR=null;
const FOCUS='button:not([disabled]),a[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
function sheet(o){
 if(CUR)CUR.close('replaced');
 const host=document.getElementById('scr')||document.body,back=document.activeElement;
 const el=document.createElement('div');el.className='nsh'+(o.cls?' '+o.cls:'');if(o.id)el.id=o.id;
 el.innerHTML='<div class="nsh-bd"></div><div class="nsh-p" role="dialog" aria-modal="true" tabindex="-1"><div class="nsh-h" aria-hidden="true"></div><div class="nsh-b"></div></div>';
 const bd=el.children[0],pn=el.children[1],body=pn.children[1];
 if(o.label)pn.setAttribute('aria-label',o.label);
 body.innerHTML=o.html||'';host.appendChild(el);
 let y=0,sp=null,closed=false;
 const H=()=>pn.offsetHeight||1;
 const set=v=>{y=v;pn.style.transform='translate3d(0,'+v.toFixed(2)+'px,0)';bd.style.opacity=clamp(1-v/H(),0,1)};
 const run=(to,velocity,rest,clampIt)=>{if(sp)sp.stop();sp=spring({type:'sheet',from:y,to,velocity,update:set,rest,clamp:clampIt})};
 const api={el,body,
  update(html){const t=body.scrollTop;body.innerHTML=html;body.scrollTop=t},
  close(why,velocity){if(closed)return;closed=true;if(CUR===api)CUR=null;el.classList.add('out');document.removeEventListener('keydown',key,true);
   if(pn.contains(document.activeElement)&&back&&back.isConnected&&back.focus)back.focus({preventScroll:true});
   run(H()+24,velocity||0,()=>el.remove(),true);if(o.onClose)o.onClose(why||'close')}};
 const key=e=>{if(CUR!==api)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();api.close('dismiss')}
  else if(e.key==='Tab'){const f=[...pn.querySelectorAll(FOCUS)].filter(n=>n.offsetParent!==null);if(!f.length){e.preventDefault();return}
   const a=document.activeElement,i=f.indexOf(a);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===f.length-1||i<0)){e.preventDefault();f[0].focus()}}};
 document.addEventListener('keydown',key,true);
 bd.addEventListener('click',()=>api.close('dismiss'));
 /* drag: from anywhere on the panel while its content is at the top */
 let d=null;
 const start=(cy,cx,t)=>{d={y0:cy,x0:cx,base:0,on:false,no:!!(t.closest&&t.closest('input[type=range]')),handle:!!(t.closest&&t.closest('.nsh-h')),tr:[],past:false}};
 const move=(cy,cx,e)=>{if(!d||d.no||closed)return;const dy=cy-d.y0;
  if(!d.on){if(Math.abs(dy)<6&&Math.abs(cx-d.x0)<6)return;
   if(Math.abs(cx-d.x0)>Math.abs(dy)||(!d.handle&&(dy<0||body.scrollTop>0))){d.no=true;return}
   d.on=true;if(sp)sp.stop();d.base=y;d.y0=cy;el.classList.add('drag')}
  if(e&&e.cancelable)e.preventDefault();
  const raw=d.base+cy-d.y0;set(raw<0?-Math.pow(-raw,.7):raw);
  const now=performance.now();d.tr.push([now,cy]);while(d.tr.length>2&&now-d.tr[0][0]>90)d.tr.shift();
  const past=y>H()*.4;if(past!==d.past){d.past=past;haptic('snap')}};
 const end=()=>{const g=d;d=null;if(!g||!g.on||closed)return;el.classList.remove('drag');
  const a=g.tr[0],b=g.tr[g.tr.length-1],still=performance.now()-(b?b[0]:0)>90,v=a&&b&&b[0]>a[0]&&!still?(b[1]-a[1])/(b[0]-a[0])*1000:0;
  if(v>700||(y>H()*.4&&v>-300)){if(!g.past)haptic('snap');api.close('dismiss',Math.max(v,0))}
  else run(0,v,()=>haptic('select'))};
 pn.addEventListener('touchstart',e=>{if(e.touches.length===1)start(e.touches[0].clientY,e.touches[0].clientX,e.target);else end()},{passive:true});
 pn.addEventListener('touchmove',e=>move(e.touches[0].clientY,e.touches[0].clientX,e),{passive:false});
 pn.addEventListener('touchend',end);pn.addEventListener('touchcancel',end);
 pn.children[0].addEventListener('mousedown',e=>{start(e.clientY,e.clientX,e.target);const mv=x=>move(x.clientY,x.clientX,x),up=()=>{end();removeEventListener('mousemove',mv);removeEventListener('mouseup',up)};addEventListener('mousemove',mv);addEventListener('mouseup',up)});
 CUR=api;set(H()+24);run(0,0);haptic(o.haptic||'light');pn.focus({preventScroll:true});
 return api}
const closeSheet=why=>{if(!CUR)return false;CUR.close(why||'close');return true};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* list picker: the sheet that replaces <select>. items: {v,label,sub,icon,color,on} or {group} */
function pick(o){let i=-1;const vals=[];
 const s=sheet({id:o.id,label:o.title,html:'<h3 class="nsh-t">'+esc(o.title)+'</h3><div class="npk" role="listbox" aria-label="'+esc(o.title)+'">'+o.items.map(x=>{if(x.group)return '<p class="sh">'+esc(x.group)+'</p>';vals.push(x.v);i++;
  return '<button type="button" role="option" aria-selected="'+!!x.on+'" class="npo'+(x.on?' on':'')+'" data-npk="'+i+'">'+(x.icon?'<span class="npi"'+(x.color?' style="background:'+esc(x.color)+';color:#fff"':'')+'>'+esc(x.icon)+'</span>':'')+'<span class="npl">'+esc(x.label)+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</span><i class="npc" aria-hidden="true">✓</i></button>'}).join('')+'</div>'});
 s.body.addEventListener('click',e=>{const b=e.target.closest('[data-npk]');if(!b)return;haptic('select');s.close('done');o.onPick(vals[+b.dataset.npk])});
 const on=s.body.querySelector('.npo.on');if(on&&on.offsetTop>s.body.clientHeight-60)s.body.scrollTop=on.offsetTop-s.body.clientHeight/2;
 return s}

/* ---------- skeletons ---------- */
const ln=(w,h)=>'<span class="sk skl" style="width:'+(typeof w==='number'?w+'px':w)+';height:'+(h||12)+'px"></span>';
const box=(label,html,cls)=>'<div class="skw '+(cls||'')+'" role="status" aria-busy="true"><span class="sr-only">'+esc(label)+'</span>'+html+'</div>';
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const sk={line:ln,
 rows:(label,n)=>box(label,rep(n||3,i=>'<div class="skr"><span class="sk ska"></span><span class="skt">'+ln([62,48,70][i%3]+'%',13)+ln([40,55,34][i%3]+'%',10)+'</span></div>')),
 card:(label)=>box(label,'<div class="skr"><span class="sk skq"></span><span class="skt">'+ln('34%',10)+ln('58%',14)+ln('46%',10)+'</span></div>'),
 invoices:(label,n)=>box(label,rep(n||4,i=>'<div class="skr"><span class="skt">'+ln([52,44,58][i%3]+'%',14)+ln('70%',10)+ln('30%',10)+'</span><span class="skt ske">'+ln(56,14)+ln(44,14)+'</span></div>')),
 tiles:(label,n)=>box(label,rep(n||3,()=>'<div class="skc">'+ln('60%',10)+ln('40%',16)+'</div>'),'sk3'),
 chips:(label,n)=>box(label,rep(n||2,()=>'<span class="sk skp"></span>'),'skf'),
 chat:label=>box(label,[[58,40],[44,40,1],[70,58],[36,40,1],[52,40]].map(x=>'<span class="sk skb'+(x[2]?' me':'')+'" style="width:'+x[0]+'%;height:'+x[1]+'px"></span>').join(''),'skch')};
const dots='<span class="tdots" aria-hidden="true"><i></i><i></i><i></i></span>';
/* a button whose request is in flight; returns a function that puts it back */
function busy(b,label){if(!b)return()=>{};const h=b.innerHTML,d=b.disabled;b.disabled=true;b.classList.add('bsy');b.setAttribute('aria-busy','true');b.innerHTML=(label?'<span>'+esc(label)+'</span> ':'')+dots;
 return()=>{b.disabled=d;b.classList.remove('bsy');b.removeAttribute('aria-busy');b.innerHTML=h}}

/* ---------- screen changes ---------- */
function enter(el,kind){if(!el||kind==='none'||calm())return;const s=rtl()?-1:1;
 const f=kind==='push'?['translate3d('+44*s+'px,0,0)','none']:kind==='pop'?['translate3d('+-28*s+'px,0,0)','none']:kind==='up'?['translate3d(0,60px,0)','none']:['scale(.985)','none'];
 anim(el,[{transform:f[0]},{transform:f[1]}],'page');anim(el,[{opacity:kind==='pop'?.5:.2},{opacity:1}],'page',{duration:200,easing:'linear'})}

/* ---------- press + state continuity ----------
   Screens re-render with innerHTML, so the tapped node is often replaced by a new one. Find its twin and
   let the spring continue there; otherwise toggles and chips would just jump. */
const TOG='.sws,.sw,.chk19,.swr18';
const keyOf=b=>{const a=[...b.attributes].filter(x=>/^data-/.test(x.name)||x.name==='id');return a.length?b.tagName+a.map(x=>'['+x.name+'="'+CSS.escape(x.value)+'"]').join(''):''};
const knob=b=>{const c=getComputedStyle(b),k=getComputedStyle(b,'::after');return{bg:c.backgroundColor,at:k.insetInlineStart}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,[role=button],.npo');if(!b||b.disabled)return;
 const tog=b.matches(TOG),k=keyOf(b);
 if(tog)haptic('select');
 else if(b.matches('.sos,.sos17,.btn.red'))haptic('medium');
 else if(b.matches('.btn,.pbtn,.dng,.snd,.cb,#p10 [data-x]'))haptic('light');
 else if(b.matches('.nav button,.slot,.cd14:not(.sel),.chips14 button,.fc,.tg17 button,.mb17,.opt button,.pm,.seg button,.seg17 button,.sg17 button,.hwr,.stars button,.stars15 button,.fv17,.dcc22,.kp-pad15 button'))haptic('select');
 if(calm()||!k)return;
 const same=()=>[...document.querySelectorAll(k)],ix=same().indexOf(b),was=b.classList.contains('on'),sws=b.matches('.sws,.sw'),kn=sws?knob(b):null;
 requestAnimationFrame(()=>{const n=b.isConnected?b:same()[ix];if(!n||(n===b&&!b.isConnected))return;const on=n.classList.contains('on');
  if(sws){if(on!==was&&n!==b){const m=knob(n);anim(n,[{insetInlineStart:kn.at},{insetInlineStart:m.at}],'snappy',{pseudoElement:'::after'});anim(n,[{backgroundColor:kn.bg},{backgroundColor:m.bg}],'snappy',{duration:180,easing:'linear'})}return}
  if(n.matches('.nav button'))return;
  if(on!==was&&on)anim(n,[{transform:'scale(.9)'},{transform:'none'}],'bouncy');
  else if(n!==b)anim(n,[{transform:'scale(.97)'},{transform:'none'}],'press')})},true);
document.addEventListener('touchstart',()=>{},{passive:true});   // iOS only applies :active when a touch listener exists

/* ---------- pull to refresh ---------- */
function ptr(el,o){const host=el.parentElement;let ind=null,g=null,y=0,sp=null,lock=false;const T=70;
 const set=v=>{y=v;el.style.transform=v?'translate3d(0,'+v.toFixed(1)+'px,0)':'';el.style.clipPath=v>0?'inset(0 0 '+v.toFixed(1)+'px 0)':'';if(ind){ind.style.setProperty('--p',clamp(v/T,0,1));ind.style.opacity=clamp(v/40,0,1)}};
 const to=(v,rest)=>{if(sp)sp.stop();sp=spring({type:'sheet',from:y,to:v,update:set,rest})};
 el.addEventListener('touchstart',e=>{g=null;if(lock||e.touches.length!==1||el.scrollTop>0||!o.can())return;g={y:e.touches[0].clientY,x:e.touches[0].clientX,on:false,past:false}},{passive:true});
 el.addEventListener('touchmove',e=>{if(!g)return;const dy=e.touches[0].clientY-g.y,dx=e.touches[0].clientX-g.x;
  if(!g.on){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;if(dy<=0||Math.abs(dx)>dy||el.scrollTop>0||!e.cancelable){g=null;return}
   g.on=true;g.y=e.touches[0].clientY;if(sp)sp.stop();if(!ind){ind=document.createElement('div');ind.className='nptr';ind.setAttribute('aria-hidden','true');host.appendChild(ind)}ind.classList.remove('go')}
  if(e.cancelable)e.preventDefault();const r=Math.max(0,e.touches[0].clientY-g.y);set(r*.55/(1+r/520));
  const past=y>=T;if(past!==g.past){g.past=past;haptic(past?'medium':'select')}},{passive:false});
 const end=async()=>{const s=g;g=null;if(!s||!s.on)return;if(!s.past){to(0);return}
  lock=true;ind.classList.add('go');to(56);const t0=Date.now();let ok=true;try{ok=await o.refresh()!==false}catch(e){ok=false}
  await new Promise(r=>setTimeout(r,Math.max(0,500-(Date.now()-t0))));haptic(ok?'light':'error');to(0,()=>{lock=false;ind.classList.remove('go')})};
 el.addEventListener('touchend',end);el.addEventListener('touchcancel',()=>{if(g&&g.on)to(0);g=null})}

window.RWN={SP,spring,anim,haptic,hapticsOn,canHaptic,sheet,pick,closeSheet,sheetOpen:()=>!!CUR,sk,dots,busy,enter,ptr,calm};
})();
