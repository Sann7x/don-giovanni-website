const {chromium}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');
const SITE='/mnt/project-files/don-giovanni';
const types={'.html':'text/html; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(SITE,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(SITE)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(8137);
const axeSrc=fs.readFileSync('node_modules/axe-core/axe.min.js','utf8');
const results=[];const ok=(c,m)=>{results.push((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();
for(const [label,url] of [['production','http://127.0.0.1:8137/test.html'],['preview','file:///mnt/project-files/don-giovanni/test.html']]){
  const ctx=await b.newContext({viewport:{width:1440,height:900}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||/Content Security Policy/.test(m.text()))errs.push(m.text())});
  const failed=[];p.on('requestfailed',r=>{if(!/^https?:\/\/(?!127)/.test(r.url()))failed.push(r.url())});
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  await p.goto(url);await p.waitForTimeout(600);
  // force lazy images
  const imgs=await p.evaluate(async()=>{const a=[...document.images];a.forEach(i=>i.loading='eager');await Promise.all(a.map(i=>i.decode().catch(()=>{})));return {n:a.length,broken:a.filter(i=>!i.naturalWidth).map(i=>i.currentSrc.slice(0,60)),noDims:a.filter(i=>!i.getAttribute('width')).length,noAlt:a.filter(i=>!i.hasAttribute('alt')).length}});
  ok(imgs.broken.length===0,`${label}: ${imgs.n} images load (broken: ${imgs.broken})`);
  ok(imgs.noDims===0&&imgs.noAlt===0,`${label}: every image has width/height and alt`);
  const fonts=await p.evaluate(async()=>{await document.fonts.ready;return ['Bodoni Moda','Hanken Grotesk'].map(f=>document.fonts.check(`20px "${f}"`))});
  ok(fonts.every(Boolean),`${label}: both fonts load from the page itself`);
  const anchors=await p.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h!=='#'&&!document.getElementById(h.slice(1))));
  ok(anchors.length===0,`${label}: every in-page link has a target ${anchors}`);
  const ext=await p.evaluate(()=>[...document.querySelectorAll('a[target=_blank]')].filter(a=>!/noopener/.test(a.rel)||!/noreferrer/.test(a.rel)).length);
  ok(ext===0,`${label}: every new-tab link has rel="noopener noreferrer"`);
  const content=await p.evaluate(()=>({dishes:document.querySelectorAll('.dish').length,cats:[...document.querySelectorAll('.cat h3')].map(h=>h.textContent).join(', '),toc:document.querySelectorAll('#toc a').length}));
  ok(content.dishes===56&&content.toc===6,`${label}: menu has 56 dishes in 6 sections without JavaScript (${content.cats})`);
  // language
  await p.click('.lang button[data-set=en]');
  const en=await p.evaluate(()=>({lang:document.documentElement.lang,title:document.title,alt:document.querySelector('.hero img').alt,vis:[...document.querySelectorAll('[data-l=de]')].filter(e=>e.offsetParent).length,pressed:document.querySelector('.lang button[data-set=en]').getAttribute('aria-pressed')}));
  ok(en.lang==='en'&&/since 1994/.test(en.title)&&/courtyard/.test(en.alt)&&en.vis===0&&en.pressed==='true',`${label}: EN switch sets lang, title, alt text, hides all German (${JSON.stringify(en)})`);
  await p.reload();await p.waitForTimeout(300);
  ok(await p.evaluate(()=>document.documentElement.lang==='en'&&document.querySelector('.lang button[data-set=en]').getAttribute('aria-pressed')==='true'),`${label}: language choice survives a reload`);
  await p.click('.lang button[data-set=de]');
  ok(await p.evaluate(()=>document.documentElement.lang==='de'&&[...document.querySelectorAll('[data-l=en]')].filter(e=>e.offsetParent).length===0),`${label}: DE switch hides all English`);
  // header + toc
  await p.evaluate(()=>scrollTo(0,1400));await p.waitForTimeout(300);
  ok(await p.evaluate(()=>document.getElementById('top').classList.contains('solid')),`${label}: header turns solid after the hero`);
  await p.click('#toc a[href="#m-pasta"]');await p.waitForTimeout(3000);
  ok(await p.evaluate(()=>{const r=document.getElementById('m-pasta').getBoundingClientRect();const tb=document.getElementById("toc").getBoundingClientRect().bottom;return r.top>=tb&&r.top<tb+80}),`${label}: menu index jumps to Pasta, below the sticky index`);
  ok(await p.evaluate(()=>document.querySelector('#toc a.on')?.getAttribute('href')==='#m-pasta'),`${label}: menu index highlights the section in view`);
  // menu photo follows the section; events photo follows hover
  await p.evaluate(()=>document.getElementById('m-dolci').scrollIntoView());await p.waitForTimeout(900);
  ok(await p.evaluate(()=>document.querySelector('.pics img.on')?.dataset.for==='m-dolci'),`${label}: menu photo switches to the section in view`);
  await p.evaluate(()=>document.getElementById('feiern').scrollIntoView());await p.waitForTimeout(300);
  await p.locator('.ev:nth-child(3) a').scrollIntoViewIfNeeded();await p.hover('.ev:nth-child(3) h3');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>[...document.querySelectorAll('.ev-pics img')].findIndex(i=>i.classList.contains('on'))===2),`${label}: events photo follows the hovered item`);
  await p.focus('.ev:nth-child(4) a');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.ev-pics img')].findIndex(i=>i.classList.contains('on'))===3),`${label}: events photo follows keyboard focus`);
  ok(errs.length===0,`${label}: no console errors or CSP violations at 1440 ${errs.join(' | ').slice(0,300)}`);
  // axe desktop + phone, both languages
  for(const [w,h] of [[1440,900],[390,844]]){for(const lang of ['de','en']){const qc=await b.newContext({bypassCSP:true});const q=await qc.newPage();await q.setViewportSize({width:w,height:h});await q.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await q.goto(url);
    await q.evaluate(l=>document.querySelector(`.lang button[data-set=${l}]`).click(),lang);await q.waitForTimeout(2500);
    await q.evaluate(src=>{const s=document.createElement('script');s.textContent=src;document.head.append(s)},axeSrc).catch(()=>{});
    const has=await q.evaluate(()=>typeof axe!=='undefined');
    if(!has){await q.addScriptTag({content:axeSrc}).catch(()=>{});}
    const v=await q.evaluate(async()=>typeof axe==='undefined'?['axe blocked by CSP']:(await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']})).violations.map(v=>v.id+' x'+v.nodes.length+' '+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | ')));
    ok(v.length===0,`${label}: axe WCAG 2.2 AA + best practice, ${w}px ${lang}: ${v.join('; ')||'0 violations'}`);await qc.close()}}
  await ctx.close();
  if(label==='production')ok(failed.length===0,`production: no failed local requests ${failed}`);
}
// responsive + mobile menu on production
for(const [w,h] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900]]){const p=await b.newPage({viewport:{width:w,height:h}});await p.goto('http://127.0.0.1:8137/test.html');await p.waitForTimeout(300);
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(sw<=w,`${w}px: no sideways scroll (scrollWidth ${sw})`);
  const small=await p.evaluate(()=>[...document.querySelectorAll('a,button')].filter(e=>e.offsetParent&&!e.closest('p,td,.lines')).map(e=>e.getBoundingClientRect()).filter(r=>r.width>0&&(r.height<24||r.width<24)).length);
  ok(small===0,`${w}px: every standalone link/button is at least 24×24 px (WCAG 2.5.8) — ${small} too small`);
  await p.screenshot({path:`shot_${w}.png`,fullPage:false});
  if(w<=768){await p.click('.menu-btn');await p.waitForTimeout(200);
    const o=await p.evaluate(()=>({exp:document.querySelector('.menu-btn').getAttribute('aria-expanded'),vis:getComputedStyle(document.getElementById('mainnav')).display!=='none',focus:document.activeElement.closest('#mainnav')!==null,lock:document.body.classList.contains('nav-open')}));
    await p.screenshot({path:`menu_${w}.png`});await p.keyboard.press('Escape');
    const c=await p.evaluate(()=>({exp:document.querySelector('.menu-btn').getAttribute('aria-expanded'),vis:getComputedStyle(document.getElementById('mainnav')).display!=='none',focusBtn:document.activeElement.classList.contains('menu-btn')}));
    ok(o.exp==='true'&&o.vis&&o.focus&&o.lock&&c.exp==='false'&&!c.vis&&c.focusBtn,`${w}px: phone menu opens, moves focus in, Esc closes and returns focus`);
    await p.click('.menu-btn');await p.click('#mainnav a[href="#besuch"]');await p.waitForTimeout(2500);
    ok(await p.evaluate(()=>!document.getElementById('top').classList.contains('open')&&Math.abs(document.getElementById('besuch').getBoundingClientRect().top)<160),`${w}px: menu link jumps to Besuch and closes the menu`);}
  await p.close()}
// reduced motion keeps everything visible
{const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});await p.goto('http://127.0.0.1:8137/test.html');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>[...document.querySelectorAll('.enter')].every(e=>getComputedStyle(e).opacity==='1')),'reduced motion: hero text is visible at once');await p.close()}
// keyboard: first Tab reaches skip link
{const p=await b.newPage({viewport:{width:1440,height:900}});await p.goto('http://127.0.0.1:8137/test.html');await p.keyboard.press('Tab');
 ok(await p.evaluate(()=>document.activeElement.classList.contains('skip')&&document.activeElement.getBoundingClientRect().left>=0),'keyboard: first Tab shows the skip link');await p.close()}
// seasonal strip hides after the season (simulated date)
{const c=await b.newContext({viewport:{width:1440,height:900}});await c.addInitScript(()=>{const D=Date;const t=new D('2027-01-02T12:00:00Z').getTime();globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}}});const p=await c.newPage();await p.goto('http://127.0.0.1:8137/test.html');
 ok(await p.evaluate(()=>document.getElementById('season').hidden),'seasonal strip hides itself from 1 January 2027 (simulated)');await c.close()}

// exploded pizza (3D): the section must render full width and tall, draw the pizza, start closed, open on scroll
for(const [w,h,rm] of [[1440,900,false],[390,844,false],[1440,900,true]]){const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:rm?'reduce':'no-preference'});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://127.0.0.1:8137/test.html');await p.evaluate(()=>document.getElementById('pizza').scrollIntoView({behavior:'instant'}));await p.waitForFunction(()=>window.__pizza3d&&document.getElementById('explode').classList.contains('live'),null,{timeout:20000}).catch(()=>{});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(600);await p.evaluate(()=>document.getElementById('pizza').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(400);
 const tag=w+'px'+(rm?' reduced motion':'');
 const drawn=()=>p.evaluate(()=>{const z=window.__pizza3d;if(!z)return -1;const g=z.renderer.getContext();z.renderer.render&&0;const c=z.renderer.domElement;const W=c.width,H=c.height;z.snap(z.__p??0);const px=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px);let n=0;for(let i=3;i<px.length;i+=4*16)if(px[i]>20)n++;return n/(W*H/16)});
 const base=await p.evaluate(()=>{const s=document.getElementById('pizza'),x=document.getElementById('explode');return {sw:s.offsetWidth,sh:s.offsetHeight,xw:x.offsetWidth,live:x.classList.contains('live'),layers:window.__pizza3d&&window.__pizza3d.layers.length,top:s.getBoundingClientRect().top+scrollY}});
 ok(base.sw===w&&base.live&&base.layers===5&&errs.length===0,`pizza ${tag}: section renders full width, 3D view running with ${base.layers} layers (section ${base.sw}px, figure ${base.xw}px) ${errs.join(' ')}`);
 if(!rm){ok(base.sh>h*1.4,`pizza ${tag}: section is tall enough to scroll the explode (${Math.round(base.sh)}px)`);
  const c0=await p.evaluate(()=>{const z=window.__pizza3d;z.__p=0;return z.layers.map(l=>+l.g.position.y.toFixed(3))});const cov=await drawn();
  ok(c0.every(y=>Math.abs(y)<.01)&&cov>.05,`pizza ${tag}: starts fully assembled (layer heights ${c0.join(',')}) and is drawn (${(cov*100).toFixed(0)}% of canvas)`);}
 await p.evaluate(([t,hh,vh])=>scrollTo(0,t+(hh-vh)*.8),[base.top,base.sh,h]);await p.waitForTimeout(rm?300:7000);
 const st=await p.evaluate(()=>{const x=document.getElementById('explode'),r=x.getBoundingClientRect(),z=window.__pizza3d;return {on:x.querySelectorAll('.xp-notes li.on').length,ys:z.layers.map(l=>+l.g.position.y.toFixed(2)),inView:r.top<innerHeight&&r.bottom>0}});
 const asc=st.ys.every((y,i)=>i===0||y>st.ys[i-1]+.2);
 ok(st.inView&&asc&&st.on===5,`pizza ${tag}: opens into 5 separated layers (heights ${st.ys.join(', ')}), ${st.on} labels shown`);
 await p.close()}
await b.close();srv.close();console.log(results.join('\n'));console.log(results.filter(r=>r.startsWith('FAIL')).length+' failed of '+results.length)})();
