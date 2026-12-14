(function(){
'use strict';
var root=document.documentElement;
var TEXT={
  de:{title:'Ristorante Don Giovanni Leipzig · Italienische Küche seit 1994',desc:'Römische Steinofenpizza mit 48 Stunden Teigruhe, Pasta nach Familienrezepten und Nonna Lucias Tiramisu. Ristorante Don Giovanni, Schwartzestraße 1–3, 04229 Leipzig.',lang:'Sprache'},
  en:{title:'Ristorante Don Giovanni Leipzig · Italian cooking since 1994',desc:'Roman stone-oven pizza with a 48-hour dough, pasta from family recipes and Nonna Lucia’s tiramisù. Ristorante Don Giovanni, Schwartzestraße 1–3, 04229 Leipzig.',lang:'Language'}
};
// Remember German text of translatable attributes once.
document.querySelectorAll('[data-alt-en]').forEach(function(el){el.dataset.altDe=el.getAttribute('alt')});
document.querySelectorAll('[data-label-en]').forEach(function(el){el.dataset.labelDe=el.getAttribute('aria-label')});
function setLang(l,save){
  if(l!=='de'&&l!=='en')return;
  root.dataset.lang=l;root.lang=l;
  document.title=TEXT[l].title;
  var m=document.querySelector('meta[name=description]');if(m)m.setAttribute('content',TEXT[l].desc);
  document.querySelectorAll('[data-alt-en]').forEach(function(el){el.setAttribute('alt',l==='en'?el.dataset.altEn:el.dataset.altDe)});
  document.querySelectorAll('[data-label-en]').forEach(function(el){el.setAttribute('aria-label',l==='en'?el.dataset.labelEn:el.dataset.labelDe)});
  var g=document.querySelector('.lang');if(g)g.setAttribute('aria-label',TEXT[l].lang);
  document.querySelectorAll('.lang button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.set===l))});
  if(save){try{localStorage.setItem('dg-lang',l)}catch(e){}}
}
document.querySelectorAll('.lang button').forEach(function(b){b.addEventListener('click',function(){setLang(b.dataset.set,true)})});
setLang(root.dataset.lang==='en'?'en':'de',false);

// Opening hours are the restaurant's, so use Leipzig time, not the visitor's.
var parts={};
try{new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(function(p){parts[p.type]=p.value})}catch(e){}
var DOW={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
var day=parts.weekday in DOW?DOW[parts.weekday]:new Date().getDay();
var iso=parts.year?parts.year+'-'+parts.month+'-'+parts.day:new Date().toISOString().slice(0,10);
var th=document.getElementById('todayHours');if(th)th.textContent=(day===0||day===6)?'12:00 – 22:00':'16:00 – 22:00';
document.querySelectorAll('#hours tr[data-d]').forEach(function(r){r.classList.toggle('now',r.dataset.d.split(',').indexOf(String(day))>-1)});
// Seasonal strip hides itself once the season is over.
var season=document.getElementById('season');if(season&&season.dataset.until&&iso>=season.dataset.until)season.hidden=true;

// Header turns solid once the hero is behind it.
var hdr=document.getElementById('top'),hero=document.querySelector('.hero'),nav=document.getElementById('mainnav'),mb=hdr&&hdr.querySelector('.menu-btn');
if(hdr&&hero&&'IntersectionObserver' in window){new IntersectionObserver(function(e){hdr.classList.toggle('solid',!e[0].isIntersecting||hdr.classList.contains('open'))},{rootMargin:'-76px 0px 0px 0px'}).observe(hero)}
else if(hdr){hdr.classList.add('solid')}
function closeMenu(focusBtn){if(!hdr.classList.contains('open'))return;hdr.classList.remove('open');document.body.classList.remove('nav-open');mb.setAttribute('aria-expanded','false');if(focusBtn)mb.focus()}
if(mb){
  mb.addEventListener('click',function(){var o=!hdr.classList.contains('open');hdr.classList.toggle('open',o);hdr.classList.add('solid');document.body.classList.toggle('nav-open',o);mb.setAttribute('aria-expanded',String(o));if(o){var a=nav.querySelector('a');if(a)a.focus()}});
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(e){
    if(!hdr.classList.contains('open'))return;
    // Unlock scrolling first, then jump; jumping while the page is locked lands in the wrong place.
    var t=document.getElementById(a.getAttribute('href').slice(1));e.preventDefault();closeMenu(false);
    if(t){t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});history.pushState(null,'',a.getAttribute('href'))}
  })});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu(true)});
  matchMedia('(min-width:1041px)').addEventListener('change',function(q){if(q.matches)closeMenu(false)});
}

// Side index of the menu follows the category in view.
var toc=document.getElementById('toc');
if(toc&&'IntersectionObserver' in window){
  var links=toc.querySelectorAll('a');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;links.forEach(function(a){var on=a.getAttribute('href')==='#'+e.target.id;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})})},{rootMargin:'-40% 0px -55% 0px'});
  var pics=document.querySelectorAll('.pics img');
  var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;pics.forEach(function(i){i.classList.toggle('on',i.dataset.for===e.target.id)})})},{rootMargin:'-45% 0px -50% 0px'});
  document.querySelectorAll('.cat').forEach(function(c){io.observe(c);io2.observe(c)});
}
// Events list: the picture on the right follows the item under the pointer or keyboard focus.
var evs=document.querySelectorAll('.ev'),evp=document.querySelectorAll('.ev-pics img');
evs.forEach(function(li,i){function on(){evs.forEach(function(x){x.classList.toggle('on',x===li)});evp.forEach(function(im,j){im.classList.toggle('on',j===i)})}
  li.addEventListener('mouseenter',on);li.addEventListener('focusin',on)});
})();
