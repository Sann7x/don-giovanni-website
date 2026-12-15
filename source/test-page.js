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
    if(t){if(window.__lenis)(window.__lenis.start(),window.__lenis.scrollTo(t,{duration:1.2,force:true}));else t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});history.pushState(null,'',a.getAttribute('href'))}
  })});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu(true)});
  matchMedia('(min-width:1041px)').addEventListener('change',function(q){if(q.matches)closeMenu(false)});
}

// Side index of the menu follows the category in view.
var toc=document.getElementById('toc');
var io,io2;
function watchMenu(){
  if(!toc||!('IntersectionObserver' in window))return;
  if(io){io.disconnect();io2.disconnect()}
  var links=toc.querySelectorAll('a'),pics=document.querySelectorAll('.pics img');
  io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;links.forEach(function(a){var on=a.getAttribute('href')==='#'+e.target.id;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})})},{rootMargin:'-40% 0px -55% 0px'});
  io2=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var has=[].some.call(pics,function(i){return i.dataset.for===e.target.id});if(has)pics.forEach(function(i){i.classList.toggle('on',i.dataset.for===e.target.id)})})},{rootMargin:'-45% 0px -50% 0px'});
  document.querySelectorAll('.cat').forEach(function(c){io.observe(c);io2.observe(c)});
}
watchMenu();

// Menu from a Google Sheet (published as CSV). The menu built into the page stays if the link is empty or anything fails.
var sheet=document.querySelector('meta[name=dg-menu-sheet]'),sheetUrl=sheet&&sheet.content.trim(),carta=document.getElementById('carta');
if(sheetUrl&&carta&&toc&&/^https:\/\/docs\.google\.com\/spreadsheets\//.test(sheetUrl)&&window.fetch){
  fetch(sheetUrl,{credentials:'omit',cache:'no-cache'}).then(function(r){if(!r.ok)throw r.status;return r.text()}).then(function(t){
    var rows=parseCsv(t),cats=buildMenu(rows);if(cats.length&&cats.reduce(function(n,c){return n+c.count},0)>=3)renderMenu(cats);
  }).catch(function(){});
}
function parseCsv(t){
  var rows=[],row=[],f='',q=false,i,c;t=t.replace(/^﻿/,'');
  for(i=0;i<t.length;i++){c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else if(c!=='\r')f+=c}
  if(f||row.length){row.push(f);rows.push(row)}
  return rows;
}
function buildMenu(rows){
  var h=(rows.shift()||[]).map(function(x){return x.trim().toLowerCase()}),col=function(n){return h.indexOf(n)};
  var K=col('kategorie'),GD=col('untergruppe (de)'),GE=col('untergruppe (en)'),N=col('gericht'),DD=col('beschreibung (de)'),DE=col('beschreibung (en)'),P=col('preis'),T=col('hinweis');
  if(K<0||N<0||P<0)return [];
  var cats=[],by={};
  rows.forEach(function(r){
    var v=function(i){return i<0?'':(r[i]||'').trim()},k=v(K);if(!k)return;
    var c=by[k];if(!c){c=by[k]={name:k,groups:[],extras:null,count:0};cats.push(c)}
    if(!v(N)){if(v(DD)||v(DE))c.extras=[v(DD),v(DE)||v(DD)];return}
    var gd=v(GD),g=c.groups[c.groups.length-1];
    if(!g||g.de!==gd){g={de:gd,en:v(GE)||gd,items:[]};c.groups.push(g)}
    g.items.push({n:v(N),de:v(DD),en:v(DE)||v(DD),p:price(v(P)),t:v(T)});c.count++;
  });
  return cats;
}
function price(p){var m=/^(\d+)(?:[.,](\d{1,2}))?$/.exec(p.replace(/\s|€/g,''));return m?m[1]+','+((m[2]||'')+'00').slice(0,2):p}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function both(de,en){return '<span data-l="de">'+esc(de)+'</span><span data-l="en">'+esc(en)+'</span>'}
var TAGS={'vegetarisch':'vegetarian','haus':'house','scharf':'spicy','marilùs empfehlung':'Marilù’s pick'};
function renderMenu(cats){
  var ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'],old={};
  carta.querySelectorAll('.cat').forEach(function(c){var n=c.querySelector('h3').textContent.trim(),note=c.querySelector('.note');old[n]={id:c.id,note:note?note.outerHTML:''}});
  var used={};
  var html=cats.map(function(c,i){
    var o=old[c.name]||{},id=o.id||('m-'+(c.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'k'+i));
    if(used[id])id+='-'+i;used[id]=1;c.id=id;
    return '<div class="cat" id="'+id+'"><header><span class="num" aria-hidden="true">'+(ROMAN[i]||'')+'</span><h3>'+esc(c.name)+'</h3>'+(o.note||'')+'</header>'+
      c.groups.map(function(g){return (g.de?'<h4 class="sub">'+both(g.de,g.en)+'</h4>':'')+'<ul class="dishes">'+g.items.map(function(d){
        var t=d.t.toLowerCase(),tag=d.t?'<em>'+both(d.t,TAGS[t]||d.t)+'</em>':'';
        return '<li class="dish"><div class="row"><b class="dn">'+esc(d.n)+tag+'</b><span class="dots" aria-hidden="true"></span><span class="pr">'+esc(d.p)+'</span></div>'+(d.de?'<p>'+both(d.de,d.en)+'</p>':'')+'</li>'}).join('')+'</ul>'}).join('')+
      (c.extras?'<p class="extras">'+both(c.extras[0],c.extras[1])+'</p>':'')+'</div>';
  }).join('');
  carta.innerHTML=html;
  toc.innerHTML=cats.map(function(c,i){return '<a href="#'+c.id+'"><span aria-hidden="true">'+(ROMAN[i]||'')+'</span>'+esc(c.name)+'</a>'}).join('');
  setLang(root.dataset.lang,false);watchMenu();
}
// Map: Google Maps is only contacted after the visitor clicks.
var mapBtn=document.getElementById('mapLoad');
if(mapBtn)mapBtn.addEventListener('click',function(){var m=document.getElementById('map'),f=document.createElement('iframe');
  f.src=m.dataset.src;f.title=root.dataset.lang==='en'?'Map: Ristorante Don Giovanni':'Karte: Ristorante Don Giovanni';f.setAttribute('referrerpolicy','strict-origin-when-cross-origin');f.setAttribute('allowfullscreen','');
  m.replaceChildren(f);f.focus()});
// Events list: the picture on the right follows the item under the pointer or keyboard focus.
var evs=document.querySelectorAll('.ev'),evp=document.querySelectorAll('.ev-pics img');
evs.forEach(function(li,i){function on(){evs.forEach(function(x){x.classList.toggle('on',x===li)});evp.forEach(function(im,j){im.classList.toggle('on',j===i)})}
  li.addEventListener('mouseenter',on);li.addEventListener('focusin',on)});

})();