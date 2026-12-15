(function(){
'use strict';
var root=document.documentElement;
var REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEXT={
  de:{title:'Ristorante Don Giovanni Leipzig · Italienische Küche seit 1994',desc:'Römische Steinofenpizza mit 48 Stunden Teigruhe, Pasta nach Familienrezepten und Nonna Lucias Tiramisu. Ristorante Don Giovanni, Schwartzestraße 1–3, 04229 Leipzig.',lang:'Sprache'},
  en:{title:'Ristorante Don Giovanni Leipzig · Italian cooking since 1994',desc:'Roman stone-oven pizza with a 48-hour dough, pasta from family recipes and Nonna Lucia’s tiramisù. Ristorante Don Giovanni, Schwartzestraße 1–3, 04229 Leipzig.',lang:'Language'}
};

// ---------- language ----------
document.querySelectorAll('[data-alt-en]').forEach(function(el){el.dataset.altDe=el.getAttribute('alt')});
document.querySelectorAll('[data-label-en]').forEach(function(el){el.dataset.labelDe=el.getAttribute('aria-label')});
function setLang(l,save){
  if(l!=='de'&&l!=='en')return;
  root.dataset.lang=l;root.lang=l;
  var h1s=document.querySelector('.h1s [data-l="'+l+'"]');
  document.title=h1s?h1s.textContent+' · Ristorante Don Giovanni Leipzig':TEXT[l].title;
  var m=document.querySelector('meta[name=description]');if(m)m.setAttribute('content',TEXT[l].desc);
  document.querySelectorAll('[data-alt-en]').forEach(function(el){el.setAttribute('alt',l==='en'?el.dataset.altEn:el.dataset.altDe)});
  document.querySelectorAll('[data-label-en]').forEach(function(el){el.setAttribute('aria-label',l==='en'?el.dataset.labelEn:el.dataset.labelDe)});
  var g=document.querySelector('.lang');if(g)g.setAttribute('aria-label',TEXT[l].lang);
  document.querySelectorAll('.lang button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.set===l))});
  if(save){try{localStorage.setItem('dg-lang',l)}catch(e){}}
  if(typeof measure==='function')measure();
}
document.querySelectorAll('.lang button').forEach(function(b){b.addEventListener('click',function(){setLang(b.dataset.set,true)})});

// ---------- opening hours (Leipzig time, not the visitor's) ----------
var parts={};
try{new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(function(p){parts[p.type]=p.value})}catch(e){}
var DOW={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
var day=parts.weekday in DOW?DOW[parts.weekday]:new Date().getDay();
var iso=parts.year?parts.year+'-'+parts.month+'-'+parts.day:new Date().toISOString().slice(0,10);
var th=document.getElementById('todayHours');if(th)th.textContent=(day===0||day===6)?'12:00 – 22:00':'16:00 – 22:00';
document.querySelectorAll('#hours tr[data-d]').forEach(function(r){r.classList.toggle('now',r.dataset.d.split(',').indexOf(String(day))>-1)});
var season=document.getElementById('season');if(season&&season.dataset.until&&iso>=season.dataset.until)season.hidden=true;

// ---------- text helpers ----------
// Wrap every word of el's text nodes (nested language spans included) in spans; returns the word spans.
function words(el,cls,inner){
  var out=[],walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[],n;
  while((n=walk.nextNode()))nodes.push(n);
  nodes.forEach(function(t){
    var frag=document.createDocumentFragment();
    t.nodeValue.split(/(\s+)/).forEach(function(w){
      if(!w)return;
      if(/^\s+$/.test(w)){frag.appendChild(document.createTextNode(w));return}
      var s=document.createElement('span');s.className=cls;
      if(inner){var i=document.createElement('span');i.textContent=w;s.appendChild(i)}else s.textContent=w;
      frag.appendChild(s);out.push(s);
    });
    t.parentNode.replaceChild(frag,t);
  });
  return out;
}
// Buttons and nav links: the label rolls up on hover.
document.querySelectorAll('[data-roll]').forEach(function(a){
  a.querySelectorAll('[data-l]').forEach(function(l){
    var r=document.createElement('span');r.className='roll';
    var x=document.createElement('span');x.textContent=l.textContent;
    var y=document.createElement('span');y.textContent=l.textContent;y.setAttribute('aria-hidden','true');
    r.appendChild(x);r.appendChild(y);l.textContent='';l.appendChild(r);
  });
});
// Headings rise word by word.
document.querySelectorAll('.split').forEach(function(h){
  var ws=words(h,'wd',true);
  // stagger per language so both start at 0
  h.querySelectorAll('[data-l]').forEach(function(l){l.querySelectorAll('.wd').forEach(function(w,i){w.style.setProperty('--i',i)})});
  if(!h.querySelector('[data-l]'))ws.forEach(function(w,i){w.style.setProperty('--i',i)});
});
// Statement: words light up with scroll.
var say=document.querySelector('.say'),sayWords=[];


// ---------- reveals ----------
var revealEls=document.querySelectorAll('[data-r],.split');
if('IntersectionObserver' in window&&!REDUCE){
  var rio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');rio.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px'});
  revealEls.forEach(function(el){rio.observe(el)});
}else revealEls.forEach(function(el){el.classList.add('in')});

// ---------- smooth scroll ----------
var lenis=null;
if(!REDUCE&&window.Lenis){
  lenis=new window.Lenis({lerp:.085,wheelMultiplier:1,smoothWheel:true});
  (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(performance.now());
  if(root.classList.contains('boot'))lenis.stop();
}
function goTo(target){
  // take-away chapters sit under the header and the sticky chapter bar
  var off=target.classList.contains('ocat')?-(document.getElementById('top').offsetHeight+66):-8;
  if(lenis)lenis.scrollTo(target,{offset:off,duration:1.6});
  else target.scrollIntoView({behavior:REDUCE?'auto':'smooth'});
}
document.querySelectorAll('a[href^="#"]').forEach(function(a){
  a.addEventListener('click',function(e){
    if(a.hasAttribute('data-open'))return;
    var id=a.getAttribute('href').slice(1);if(!id)return;
    if(a.closest('.sheet')){var c=document.getElementById(id);if(c){e.preventDefault();sheetTo(c,true)}return}
    var t=document.getElementById(id);if(!t)return;
    e.preventDefault();closeMenu(false);goTo(t);history.pushState(null,'','#'+id);
    if(id==='main'){var m=document.getElementById('main');m.setAttribute('tabindex','-1');m.focus({preventScroll:true})}
  });
});

// ---------- header ----------
var hdr=document.getElementById('top'),hero=document.querySelector('.hero'),nav=document.getElementById('mainnav'),mb=hdr&&hdr.querySelector('.menu-btn');
function closeMenu(focusBtn){if(!hdr||!hdr.classList.contains('open'))return;hdr.classList.remove('open');document.body.classList.remove('nav-open');mb.setAttribute('aria-expanded','false');if(lenis)lenis.start();if(focusBtn)mb.focus()}
if(mb){
  mb.addEventListener('click',function(){var o=!hdr.classList.contains('open');hdr.classList.toggle('open',o);document.body.classList.toggle('nav-open',o);mb.setAttribute('aria-expanded',String(o));
    if(lenis){o?lenis.stop():lenis.start()}if(o){var a=nav.querySelector('a');if(a)a.focus()}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu(true)});
  matchMedia('(min-width:1041px)').addEventListener('change',function(q){if(q.matches)closeMenu(false)});
}

// ---------- scroll-driven bits ----------
var zoom=document.querySelector('.zoom'),zimg=zoom&&zoom.querySelector('.zimg');
var pars=[].slice.call(document.querySelectorAll('[data-par]'));
var mq=document.getElementById('mq'),mqW=0,mqX=0,mqOn=false,lastY=scrollY,vel=0;
function measure(){
  if(mq){
    // fill the marquee with enough copies to cover twice the screen width
    var unit=mq.firstElementChild;while(mq.children.length>1)mq.removeChild(mq.lastChild);
    mqW=unit.getBoundingClientRect().width||1;
    var need=Math.ceil(innerWidth*2/mqW)+1;
    for(var i=1;i<need;i++){var c=unit.cloneNode(true);mq.appendChild(c)}
  }
}
var clamp=function(v,a,b){return v<a?a:v>b?b:v};
var ease=function(t){return 1-Math.pow(1-t,3)};
function onScroll(){
  var y=scrollY,vh=innerHeight;
  vel=y-lastY;
  // header: solid past the hero, hidden while scrolling down, back on the way up
  if(hdr&&hero){
    var past=y>hero.offsetHeight-90;
    hdr.classList.toggle('solid',past||hdr.classList.contains('open'));
    if(!hdr.classList.contains('open')){
      hdr.classList.remove('hide');
    }
    root.classList.toggle('hdr',!hdr.classList.contains('hide'));
  }
  lastY=y;
  if(REDUCE)return;
  // hero: "Don" slides out left, "Giovanni" right, the photo leans in
  if(hero&&y<hero.offsetHeight*1.1){
    heroP=clamp(y/hero.offsetHeight,0,1);heroPaint();
  }
  // statement words
  if(sayWords.length){
    var r=say.getBoundingClientRect(),p=clamp((-r.top+vh*.15)/(r.height-vh*.9),0,1);
    var vis=sayWords.filter(function(w){return w.offsetParent!==null});
    var lit=Math.round(p*vis.length*1.05);
    vis.forEach(function(w,i){w.classList.toggle('on',i<lit)});
  }
  // pizza photo grows to full bleed
  if(zoom){
    var zr=zoom.getBoundingClientRect(),zp=clamp(-zr.top/(zr.height-vh)/.7,0,1);
    zimg.style.setProperty('--e',ease(zp).toFixed(4));
  }
  if(sera)seraPaint();
  if(stage)stagePaint();
  // light parallax on photos
  pars.forEach(function(img){
    var b=img.parentNode.getBoundingClientRect();if(b.bottom<0||b.top>vh)return;
    var d=(b.top+b.height/2-vh/2)/vh,f=parseFloat(img.dataset.par)||.06;
    img.style.transform='translate3d(0,'+(d*f*-100).toFixed(2)+'%,0) scale('+(1+f*1.6)+')';
  });
}
var heroP=0,mx=0,my=0,wEls=document.querySelectorAll('.wm .w'),hMedia=document.querySelector('.hero .media'),hUi=document.querySelectorAll('.hero .low,.hero .info');
function heroPaint(){
  if(REDUCE||!wEls.length)return;
  var e=heroP*heroP*(3-2*heroP),sx=e*Math.min(innerWidth*.55,900);
  wEls[0].style.translate=(-sx+mx*-14).toFixed(1)+'px '+(my*-8).toFixed(1)+'px';
  wEls[1].style.translate=(sx+mx*14).toFixed(1)+'px '+(my*8).toFixed(1)+'px';
  if(hMedia)hMedia.style.scale=String(1+e*.08);
  hUi.forEach(function(el){el.style.opacity=heroP>0?String(1-clamp(heroP*2.2,0,1)):''});  // '' leaves the preloader's fade alone
}
if(!REDUCE&&hero&&matchMedia('(pointer:fine)').matches){
  var tx=0,ty=0,raf=0;
  hero.addEventListener('pointermove',function(e){tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;if(!raf)raf=requestAnimationFrame(drift)});
  hero.addEventListener('pointerleave',function(){tx=0;ty=0;if(!raf)raf=requestAnimationFrame(drift)});
  function drift(){mx+=(tx-mx)*.08;my+=(ty-my)*.08;heroPaint();raf=(Math.abs(tx-mx)+Math.abs(ty-my)>.002)?requestAnimationFrame(drift):0}
}

// ---------- menu stage ----------
// Pinned section. Scroll position -> p in [0,5]: picture p travels up into the main slot on the right, the one
// before it shrinks to a faded thumbnail at the bottom, and the chapter text on the left switches to match.
// Each step has a short rest at both ends so a picture holds still before the next arrives.
var stage=document.getElementById('speisekarte'),mright=document.getElementById('mright'),
    mis=mright?[].slice.call(mright.querySelectorAll('.mi')):[],mcs=[].slice.call(document.querySelectorAll('.mc')),
    mdots=[].slice.call(document.querySelectorAll('#mdots li')),stageCur=-1;
if(!mis.length)stage=null;
var stageP=0,stageAim=0,stageRaf=0;
function stagePaint(){
  var r=stage.getBoundingClientRect(),vh=innerHeight,n=mis.length-1;
  if(r.bottom<-vh||r.top>vh*2)return;
  var raw=clamp(-r.top/Math.max(1,r.height-vh),0,1)*n,k=Math.min(Math.floor(raw),n-1),f=raw-k,
      g=clamp((f-.1)/.8,0,1);
  stageAim=Math.max(0,k)+g*g*g*(g*(g*6-15)+10);  // smootherstep: gentle start and landing
  if(!stageRaf)stageRaf=requestAnimationFrame(stageTick);
}
function stageTick(){
  var d=stageAim-stageP;stageP=Math.abs(d)<.001?stageAim:stageP+d*(REDUCE?1:LITE?.2:.085);
  stageDraw(stageP);stageRaf=Math.abs(stageAim-stageP)>.001?requestAnimationFrame(stageTick):0;
}
// phones: no per-frame colour filters (the fade is opacity only), quicker follow, far pictures skipped entirely
var LITE=matchMedia('(max-width: 820px), (pointer: coarse)').matches,stageR=0,stageLast=[];
function stageSize(){var ph=mis[0].offsetHeight,STEP=.62;stageR=(ph+28)/(2*Math.sin(STEP/2));stageLast=[]}
addEventListener('resize',function(){stageSize();stageDraw(stageP)});
function stageDraw(p){
  // the drum: pictures sit on a cylinder that rolls toward the viewer. The current one faces front; the one
  // before has rolled up and away (smaller, darker), the next waits below. Rectangles stay square-on.
  if(!stageR)stageSize();
  var R=stageR,STEP=.62;
  mis.forEach(function(el,i){
    var d=p-i,ad=Math.abs(d);
    if(ad>=2){if(stageLast[i]!=='off'){el.style.visibility='hidden';stageLast[i]='off'}return}
    var a=d*STEP,op=ad<1?1-.78*ad:.22*(2-ad),sc=1-.22*Math.min(1,ad),
        t='translateZ('+(-R).toFixed(1)+'px) rotateX('+(a*57.2958).toFixed(2)+'deg) translateZ('+R.toFixed(1)+'px) scale('+sc.toFixed(3)+')',
        o=op.toFixed(3),key=t+o;
    if(stageLast[i]===key)return;
    stageLast[i]=key;el.style.visibility='';el.style.transform=t;el.style.opacity=o;
    if(!LITE)el.style.filter=ad>.05?'brightness('+(1-.5*Math.min(1,ad)).toFixed(2)+') saturate('+(1-.5*Math.min(1,ad)).toFixed(2)+')':'';
    el.style.zIndex=String(100-Math.round(ad*10));
  });
  var cur=Math.round(p);
  if(cur!==stageCur){
    stageCur=cur;
    mcs.forEach(function(c,i){c.classList.toggle('on',i===cur)});
    mdots.forEach(function(d,i){d.classList.toggle('on',i===cur)});
    mis.forEach(function(m,i){m.classList.toggle('cur',i===cur)});
  }
}


// ---------- home: Mehrweg statt Einweg ----------
var rvis=document.getElementById('rvis');
if(rvis){
  var rbtn=[].slice.call(document.querySelectorAll('.rseg [data-box]'));
  rbtn.forEach(function(b){b.addEventListener('click',function(){rbtn.forEach(function(x){x.setAttribute('aria-checked',String(x===b))});rvis.dataset.box=b.dataset.box;try{localStorage.setItem('dg-box',b.dataset.box)}catch(e){}})});
  if('IntersectionObserver' in window&&!REDUCE){var vio=new IntersectionObserver(function(e){if(e[0].isIntersecting){rvis.classList.add('in');vio.disconnect()}},{threshold:.4});vio.observe(rvis)}else rvis.classList.add('in');
}

// ---------- take-away: cart ----------
// Concept only: the cart lives in this browser (localStorage) and is never sent anywhere. "Complete order"
// shows the summary with the restaurant's phone number and its existing online ordering.
var omenu=document.getElementById('omenu');
if(omenu){
  var cartEl=document.getElementById('cart'),list=document.getElementById('cartList'),empty=document.getElementById('cartEmpty'),
      go=document.getElementById('cartGo'),done=document.getElementById('cartDone'),bar=document.getElementById('cartBar'),
      pick=document.getElementById('pickTime'),BOX=200,GF=500,cart={},dishes={};
  var euro=function(c){return (c/100).toFixed(2).replace('.',',')+' €'};
  var L=function(de,en){return root.dataset.lang==='en'?en:de};
  [].slice.call(omenu.querySelectorAll('.od')).forEach(function(li){
    dishes[li.dataset.id]={el:li,name:li.dataset.name,price:+li.dataset.price,gf:li.dataset.gf==='1'};
    li.querySelector('.plus').addEventListener('click',function(){add(li.dataset.id,1)});
    li.querySelector('.minus').addEventListener('click',function(){add(li.dataset.id,-1)});
  });
  try{var saved=JSON.parse(localStorage.getItem('dg-cart')||'{}');Object.keys(saved).forEach(function(k){if(dishes[k]&&saved[k].q>0)cart[k]={q:Math.min(99,saved[k].q|0),gf:!!saved[k].gf&&dishes[k].gf}})}catch(e){}
  try{var bx=localStorage.getItem('dg-box');if(bx){var r=cartEl.querySelector('input[name=box][value="'+bx+'"]');if(r)r.checked=true}}catch(e){}
  function add(id,n){
    var c=cart[id]||{q:0,gf:false};c.q=Math.max(0,Math.min(99,c.q+n));
    if(c.q)cart[id]=c;else delete cart[id];
    var li=dishes[id].el;li.classList.remove('bump');void li.offsetWidth;if(n>0)li.classList.add('bump');
    done.hidden=true;render();
  }
  function render(){
    var ids=Object.keys(cart),count=0,sub=0;
    Object.keys(dishes).forEach(function(id){var c=cart[id],li=dishes[id].el;li.classList.toggle('has',!!c);li.querySelector('.q').textContent=c?c.q:0});
    list.textContent='';
    ids.forEach(function(id){
      var d=dishes[id],c=cart[id],line=c.q*(d.price+(c.gf?GF:0));count+=c.q;sub+=line;
      var li=document.createElement('li');li.className='cl';
      var n=document.createElement('span');n.className='n';n.textContent=c.q+' × '+d.name;n.setAttribute('translate','no');
      var p=document.createElement('span');p.className='p';p.textContent=euro(line);
      var row=document.createElement('div');row.className='row2';
      var st=document.createElement('div');st.className='step';
      var mi=document.createElement('button');mi.type='button';mi.textContent='−';mi.setAttribute('aria-label',d.name+': '+L('eins weniger','one less'));mi.addEventListener('click',function(){add(id,-1)});
      var q=document.createElement('output');q.className='q';q.textContent=c.q;
      var pl=document.createElement('button');pl.type='button';pl.textContent='+';pl.setAttribute('aria-label',d.name+': '+L('eins mehr','one more'));pl.addEventListener('click',function(){add(id,1)});
      st.appendChild(mi);st.appendChild(q);st.appendChild(pl);row.appendChild(st);
      if(d.gf){var lb=document.createElement('label'),cb=document.createElement('input');cb.type='checkbox';cb.checked=c.gf;
        cb.addEventListener('change',function(){cart[id].gf=cb.checked;render()});lb.appendChild(cb);lb.appendChild(document.createTextNode(L('glutenfrei +5 €','gluten-free +€5')));row.appendChild(lb)}
      li.appendChild(n);li.appendChild(p);li.appendChild(row);list.appendChild(li);
    });
    var boxes=count*BOX,once=(cartEl.querySelector('input[name=box]:checked')||{}).value==='once';
    empty.hidden=ids.length>0;go.disabled=!ids.length;
    document.getElementById('sumDishes').textContent=euro(sub);
    document.getElementById('sumBoxes').textContent=euro(boxes);
    document.getElementById('boxNote').textContent=count?'('+count+' × 2 €, '+(once?L('Einweg','single-use'):'Vytal')+')':'';
    document.getElementById('sumTotal').textContent=euro(sub+boxes);
    document.getElementById('barCount').textContent=count;document.getElementById('barTotal').textContent=euro(sub+boxes);
    bar.hidden=!count;
    try{localStorage.setItem('dg-cart',JSON.stringify(cart))}catch(e){}
  }
  cartEl.querySelectorAll('input[name=box]').forEach(function(r){r.addEventListener('change',function(){try{localStorage.setItem('dg-box',r.value)}catch(e){}render()})});
  // pick-up slots: today, every 15 minutes from 30 minutes from now until closing (Leipzig time)
  (function(){
    var now=new Date(),hm;try{hm=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hour12:false}).format(now).split(':')}catch(e){hm=[now.getHours(),now.getMinutes()]}
    var t=(+hm[0])*60+(+hm[1])+30,open=(day===0||day===6)?12*60:16*60,close=22*60,start=Math.max(open+30,Math.ceil(t/15)*15);
    pick.textContent='';
    if(start>close-15){var o=document.createElement('option');o.textContent=L('Heute keine Abholung mehr möglich','No more pick-ups today');o.value='';pick.appendChild(o);pick.disabled=true;return}
    var a=document.createElement('option');a.value='asap';a.textContent=L('So bald wie möglich','As soon as possible');pick.appendChild(a);
    for(var m=start;m<=close-15;m+=15){var op=document.createElement('option');op.value=op.textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');pick.appendChild(op)}
  })();
  go.addEventListener('click',function(){done.hidden=false;done.scrollIntoView({block:'nearest',behavior:REDUCE?'auto':'smooth'})});
  // phones: the cart is a sheet behind the bottom bar
  function openCart(o){cartEl.classList.toggle('open',o);bar.setAttribute('aria-expanded',String(o));if(lenis){o?lenis.stop():lenis.start()}if(o)document.getElementById('cartClose').focus()}
  bar.addEventListener('click',function(){openCart(true)});
  document.getElementById('cartClose').addEventListener('click',function(){openCart(false);bar.focus()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&cartEl.classList.contains('open'))openCart(false)});
  cartEl.setAttribute('data-lenis-prevent','');
  // chapter tabs follow the list
  var oLinks=[].slice.call(document.querySelectorAll('#otoc a'));
  if('IntersectionObserver' in window){var oio=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;oLinks.forEach(function(a){var on=a.getAttribute('href')==='#'+e.target.id;a.classList.toggle('on',on);if(on)a.parentNode.scrollTo({left:a.offsetLeft-20,behavior:'smooth'})})})},{rootMargin:'-35% 0px -60% 0px'});
    document.querySelectorAll('.ocat').forEach(function(c){oio.observe(c)})}
  document.querySelectorAll('.lang button').forEach(function(b){b.addEventListener('click',render)});
  render();
}

// ---------- una sera: an evening in nine frames ----------
// The strip moves sideways while the section passes (no pinning, so no extra page length) and can be dragged
// or stepped with the arrows. Its position is the "time": the clock reads it and the sky goes from gold to night.
var sera=document.getElementById('sera'),strip=document.getElementById('strip'),track=document.getElementById('track'),
    clockEl=document.getElementById('clock'),frs=track?[].slice.call(track.children):[],seraMax=0,seraOff=0,seraX=0,seraAim=0,seraRaf=0,lastOn=-1;
function seraMeasure(){if(!sera)return;seraMax=Math.max(0,track.scrollWidth-strip.clientWidth);if(!REDUCE)sera.style.setProperty('--run',seraMax+'px')}
function seraTime(t){var m=16*60+Math.round(t*360/15)*15;return String(Math.floor(m/60))+':'+String(m%60).padStart(2,'0')}
function seraApply(x){
  seraX=x;track.style.transform='translate3d('+(-x).toFixed(1)+'px,0,0)';
  var t=seraMax?x/seraMax:0;sera.style.setProperty('--t',t.toFixed(3));if(clockEl)clockEl.textContent=seraTime(t);
  // the frame nearest the strip's middle is "now"
  var mid=strip.getBoundingClientRect().left+strip.clientWidth*(.25+.5*t),best=0,bd=1e9;
  frs.forEach(function(fr,i){var b=fr.getBoundingClientRect(),d=Math.abs(b.left+b.width/2-mid);if(d<bd){bd=d;best=i}});
  if(best!==lastOn){frs.forEach(function(fr,i){fr.classList.toggle('on',i===best)});lastOn=best}
}
function seraBase(){var r=sera.getBoundingClientRect(),run=r.height-innerHeight;return run>0?clamp(-r.top/run,0,1)*seraMax:0}
function seraPaint(){seraAim=seraBase();if(!seraRaf)seraRaf=requestAnimationFrame(seraTick)}
function seraTick(){var d=seraAim-seraX;seraApply(Math.abs(d)<.5?seraAim:seraX+d*.14);seraRaf=Math.abs(seraAim-seraX)>.5?requestAnimationFrame(seraTick):0}
if(sera&&track){
  seraMeasure();
  if(REDUCE){  // no motion: a plain horizontal scroller; the clock still follows it
    strip.addEventListener('scroll',function(){var t=seraMax?strip.scrollLeft/seraMax:0;sera.style.setProperty('--t',t.toFixed(3));clockEl.textContent=seraTime(t)},{passive:true});
    frs.forEach(function(fr){fr.classList.add('on')});
  }else{
    var step=function(dir){var w=(frs[0]?frs[0].offsetWidth:300)+20,top=sera.getBoundingClientRect().top+scrollY,
          run=Math.max(1,sera.offsetHeight-innerHeight),y=top+clamp(seraX+dir*w,0,seraMax)/Math.max(1,seraMax)*run;
      if(lenis)lenis.scrollTo(y,{duration:1});else scrollTo({top:y,behavior:'smooth'})};
    document.getElementById('seraPrev').addEventListener('click',function(){step(-1)});
    document.getElementById('seraNext').addEventListener('click',function(){step(1)});
    strip.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();step(1)}else if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}});
    seraApply(0);
  }
  addEventListener('resize',function(){seraMeasure();if(!REDUCE)seraPaint()});
}
if(lenis)lenis.on('scroll',onScroll);else addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',function(){measure();onScroll()});

// marquee: drifts on its own, speeds up with scroll velocity
if(mq&&!REDUCE){
  measure();
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){mqOn=e[0].isIntersecting}).observe(mq);else mqOn=true;
  (function tick(){
    if(mqOn){mqX-=.6+Math.min(Math.abs(vel),60)*.25;if(-mqX>=mqW)mqX+=mqW;mq.style.transform='translate3d('+mqX.toFixed(1)+'px,0,0)'}
    vel*=.9;requestAnimationFrame(tick);
  })();
}

// ---------- full menu sheet ----------
// The homepage shows category tiles; the whole menu opens as a sheet over the page (a modal <dialog>).
var sheet=document.getElementById('sheet'),body=document.getElementById('sheet-body'),toc=document.getElementById('toc'),opener=null;
function sheetTo(cat,smooth){if(!cat)return;body.scrollTo({top:cat.offsetTop-16,behavior:smooth&&!REDUCE?'smooth':'auto'})}
function openSheet(id,from){
  if(!sheet||sheet.open)return;
  opener=from||null;closeMenu(false);
  sheet.classList.remove('closing');sheet.showModal();document.body.classList.add('nav-open');if(lenis)lenis.stop();
  var cat=id&&document.getElementById(id);body.scrollTop=0;if(cat)sheetTo(cat,false);
}
function closeSheet(){
  if(!sheet||!sheet.open)return;
  var done=function(){sheet.classList.remove('closing');sheet.close();document.body.classList.remove('nav-open');if(lenis)lenis.start();if(opener)opener.focus({preventScroll:true})};
  if(REDUCE)return done();
  sheet.classList.add('closing');setTimeout(done,480);
}
document.querySelectorAll('[data-open]').forEach(function(a){a.addEventListener('click',function(e){if(!sheet)return;e.preventDefault();openSheet(a.dataset.open,a)})});
if(sheet){
  document.getElementById('sheet-x').addEventListener('click',closeSheet);
  sheet.addEventListener('cancel',function(e){e.preventDefault();closeSheet()});
  if('IntersectionObserver' in window){
    var links=toc.querySelectorAll('a');
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;
      links.forEach(function(a){var on=a.getAttribute('href')==='#'+e.target.id;a.classList.toggle('on',on);if(on){a.setAttribute('aria-current','true');if(toc.scrollWidth>toc.clientWidth)toc.scrollTo({left:a.offsetLeft-16,behavior:'smooth'})}else a.removeAttribute('aria-current')});
    })},{root:body,rootMargin:'-30% 0px -65% 0px'});
    document.querySelectorAll('.cat').forEach(function(c){io.observe(c)});
  }
}

// ---------- preloader (after Casa Momo) ----------
// Plays on every load, like Casa Momo. boot: dark screen. b1: the wordmark's letters fade in. b2: the photo appears as a framed card.
// b3: the frame opens to full bleed and the words travel to their corners. b4: header, hours and buttons arrive.
setLang(root.dataset.lang==='en'?'en':'de',false);
if(root.classList.contains('boot')){
  var ws=document.querySelectorAll('.wm .w'),himg=document.querySelector('.hero .media img');
  ws.forEach(function(w){
    var inEl=w.querySelector('.in'),txt=inEl.textContent,host=inEl.querySelector('i')||inEl,k=0;
    host.textContent='';
    txt.split('').forEach(function(c){var s=document.createElement('span');s.className='ch';s.textContent=c;s.style.setProperty('--i',k++ + (w.classList.contains('w2')?3:0));host.appendChild(s)});
    inEl.setAttribute('aria-hidden','true');var sr=document.createElement('span');sr.className='sr';sr.textContent=txt;w.appendChild(sr);
  });
  ws.forEach(function(w,i){var r=w.getBoundingClientRect(),cx=innerWidth/2,cy=innerHeight/2,off=r.height*.5*(i?1:-1),dx=innerWidth*.06*(i?1:-1);
    w.style.setProperty('--x',(cx+dx-(r.left+r.width/2)).toFixed(1)+'px');w.style.setProperty('--y',(cy+off-(r.top+r.height/2)).toFixed(1)+'px')});
  var ready=new Promise(function(res){if(!himg||himg.complete)return res();himg.addEventListener('load',res);himg.addEventListener('error',res)});
  var fonts=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
  var wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  scrollTo(0,0);
  Promise.race([fonts,wait(1200)]).then(function(){requestAnimationFrame(function(){root.classList.add('b1')});return Promise.all([wait(1100),Promise.race([ready,wait(2600)])])})
    .then(function(){root.classList.add('b2');return wait(1150)})
    .then(function(){root.classList.add('b3');return wait(1000)})
    .then(function(){root.classList.add('b4');if(lenis)lenis.start();return wait(1300)})
    .then(function(){root.classList.remove('boot','b1','b2','b3','b4')});
}
setTimeout(function(){if(lenis)lenis.start()},8200);  // matches the headjs fallback
onScroll();
})();
