// Exploded 3D pizza for the "Pizza romana" section (test.html).
// The model is built in Blender (source/blender/pizza_build.py) from the restaurant's own photo, split into layers by
// source/photo3d.py: real crust, cheese sheet, cut-out rocket leaves, parmesan shavings and tomatoes, with baked
// ambient occlusion. The photo layers are its textures, so seen from above it matches the photo;
// as it opens, the camera drops and the layers separate in depth. Each layer and tomato is a damped spring, so they
// lag, overshoot, settle, get flung by fast scrolling and float while open. Pointer/device tilt orbits the camera.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector3, Color, Box3,
  MeshStandardMaterial, MeshPhysicalMaterial, Texture, SRGBColorSpace, NoColorSpace,
  DirectionalLight, HemisphereLight, PMREMGenerator, PCFShadowMap, NoToneMapping, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Build the 3D scene only when the section comes near, so it never slows the first load or the menu.
const fig = document.getElementById('explode');
if (fig) {
  // Reserve the pinned scroll length at load, so the page below never jumps when the 3D view starts.
  const sec0 = fig.closest('.pizza'), wide0 = matchMedia('(min-width:1041px)').matches;
  if (window.WebGLRenderingContext && !matchMedia('(prefers-reduced-motion: reduce)').matches) sec0.classList.add(wide0 ? 'pin' : 'pin-m');
  // start once the page has been still for a moment, so building never lands in the middle of a scroll or a menu jump
  let done = false, quiet = 0; const go = () => { if (done) return; clearTimeout(quiet); quiet = setTimeout(() => { done = true; io && io.disconnect(); start(fig); }, 250); };
  addEventListener('scroll', () => { if (quiet && !done) go(); }, { passive: true });
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) (window.requestIdleCallback || setTimeout)(go, { timeout: 300 }); }, { rootMargin: '120% 0px' }) : null;
  if (io) io.observe(fig.closest('.pizza')); else go();
}

function start(fig) {
  const sec = fig.closest('.pizza'), canvas = fig.querySelector('.xp-gl');
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { sec.classList.remove('pin', 'pin-m'); return; }   // no WebGL: the photo and the plain label list stay
  if (!renderer.getContext()) { sec.classList.remove('pin', 'pin-m'); return; }

  // ---------- the photo layers (inlined by build.py from source/photo3d.py) ----------
  const tpl = document.getElementById('xp-tex'); if (!tpl) { sec.classList.remove('pin', 'pin-m'); return; }
  const srcs = [...tpl.content.querySelectorAll('img')].map(i => ({ k: i.dataset.k, d: i.dataset, src: i.getAttribute('src') }));
  const glb = document.getElementById('xp-glb'); if (!glb) { sec.classList.remove('pin', 'pin-m'); return; }
  const bin = Uint8Array.from(atob(glb.textContent.trim()), c => c.charCodeAt(0)).buffer;
  const model = new Promise((ok, no) => new GLTFLoader().parse(bin, '', ok, no));
  Promise.all(srcs.map(s => { const im = new Image(); im.src = s.src; s.img = im; return (im.decode ? im.decode() : new Promise(r => im.onload = r)).catch(() => {}); }))
    .then(() => model).then(gltf => buildScene(fig, srcs, renderer, gltf.scene)).catch(err => { console.warn(err); sec.classList.remove('pin', 'pin-m'); });
}

async function buildScene(fig, srcs, renderer, model) {
  const sec = fig.closest('.pizza'), track = sec.querySelector('.xp-track'), run = sec.querySelector('.xp-run');
  const canvas = fig.querySelector('.xp-gl'), notes = [...fig.querySelectorAll('.xp-notes li')], glow = fig.querySelector('.xp-glow');
  const still = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width:1041px)');
  const pause = () => new Promise(r => setTimeout(r, 0));
  const by = k => srcs.find(s => s.k === k);
  const texOf = im => { const t = new Texture(im); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t; };   // glTF UVs: v runs down
  const tex = k => texOf(by(k).img);

  // ---------- scene: lit so a flat, unshadowed surface shows the photo's own colour 1:1 ----------
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, .1, 50);
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const env = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;   // reflections on the tomatoes only
  const BAKED = .56, KEY = .32, FILL = .12;   // the photo already holds its light: keep most of it, add real light for depth and shadow
  const key = new DirectionalLight(0xfff4e6, KEY * Math.PI / Math.sin(MathUtils.degToRad(62))); key.position.set(-1.6, 4.4, -1.1); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: .5, far: 10 }); key.shadow.radius = 6; key.shadow.blurSamples = 16; key.shadow.bias = -.0004; key.shadow.normalBias = .01;
  scene.add(key, new HemisphereLight(0xffffff, 0xfff4e6, FILL * Math.PI));
  const pizza = new Group(); scene.add(pizza);
  const baked = [];   // materials whose built-in photo light fades a little as the pizza opens, so real light shapes the layers
  // ambient occlusion baked in Blender lives in the vertex colours; it fades in as the pizza opens (the photo already has its own)
  const uAo = { value: 0 };
  const withAo = m => { m.vertexColors = true; m.onBeforeCompile = sh => { sh.uniforms.uAo = uAo;
      sh.fragmentShader = 'uniform float uAo;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#if defined( USE_COLOR )\n vec3 aoF = mix( vec3( 1.0 ), vColor.rgb, uAo );\n diffuseColor.rgb *= aoF;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined( USE_COLOR )\n totalEmissiveRadiance *= aoF;\n#endif'); }; return m; };
  const photoMat = (map, extra = {}, Mat = MeshStandardMaterial) => {
    const m = new Mat(Object.assign({ map, emissiveMap: map, emissive: new Color(1, 1, 1), emissiveIntensity: BAKED, roughness: .8, metalness: 0 }, extra));
    m.envMapIntensity = 0; baked.push(m); return withAo(m); };
  // ---------- the model built in Blender (source/blender/pizza_build.py): dough, cheese, rocket, parm, tom1..7 ----------
  model.updateMatrixWorld(true);
  const part = name => { const o = model.getObjectByName(name); const g = new Group(); const box = new Box3().setFromObject(o);
    if (name.startsWith('tom')) box.getCenter(g.position); g.updateMatrixWorld(); g.attach(o); return g; };   // tomatoes pivot round their own centre
  const doughTex = tex('dough'), cheeseMat = photoMat(tex('cheese'), { roughness: .5 }, MeshPhysicalMaterial);
  const cn = by('cheese-n'); if (cn) { const t = tex('cheese-n'); t.colorSpace = NoColorSpace; cheeseMat.normalMap = t; cheeseMat.normalScale.set(1.2, -1.2); }   // relief from source/photo3d.py
  cheeseMat.sheen = .35; cheeseMat.sheenColor = new Color(0xfff3d0); cheeseMat.sheenRoughness = .5;
  const mats = { dough_top: photoMat(doughTex, { roughness: .86 }), dough_under: photoMat(doughTex, { roughness: .9, color: new Color(1, .96, .88) }),
    cheese: cheeseMat, rocket: photoMat(tex('rocket'), { roughness: .62, side: 2 }), parm: photoMat(tex('parm'), { roughness: .7 }) };
  const tomSrc = srcs.filter(s => s.k === 'tom');
  const dress = (g, i) => g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    const n = o.material && o.material.name;
    if (n === 'tomato') { const map = texOf(tomSrc[i].img); o.material = withAo(new MeshPhysicalMaterial({ map, emissiveMap: map, emissive: new Color(1, 1, 1), emissiveIntensity: BAKED * .9, roughness: .42,
        clearcoat: .3, clearcoatRoughness: .2, envMap: env, envMapIntensity: .22, color: new Color(.86, .86, .86) })); baked.push(o.material); }
    else o.material = mats[n] || mats.dough_top; });
  const [dough, cheese, rocket, parm] = ['dough', 'cheese', 'rocket', 'parm'].map(n => { const g = part(n); dress(g); return g; });
  const tomatoes = tomSrc.map((s, i) => { const g = part('tom' + (i + 1)); dress(g, i); return g; });
  await pause();

  // ---------- layers and pieces ----------
  const layers = [dough, cheese, rocket, parm].map((m, i) => { const g = new Group(); g.add(m); pizza.add(g); return { g, i }; });
  const tomLayer = new Group(); pizza.add(tomLayer); tomatoes.forEach(t => tomLayer.add(t)); layers.push({ g: tomLayer, i: 4 });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
  const S = (k, z) => ({ x: 0, v: 0, t: 0, k, c: 2 * Math.sqrt(k) * z });
  const step = (s, h) => { s.v += (s.k * (s.t - s.x) - s.c * s.v) * h; s.x += s.v * h; };
  layers.forEach(l => { l.y = S(70 - l.i * 6, .42); l.r = S(50, .5); });
  const pieces = tomatoes.map(t => { const base = t.position.clone(), d = Math.hypot(base.x, base.z) || .01, m = .6 + rnd() * .8;
    return { obj: t, base, ux: base.x / d, uz: base.z / d, d, m, spread: .16 * (.6 + rnd() * .8), lift: .08 + rnd() * .12, spin: (rnd() - .5) * 2.4, tum: (rnd() - .5) * 1.6,
      ph: rnd() * 6.28, fr: .7 + rnd() * .6, x: S(48 / m, .36), y: S(48 / m, .36), z: S(48 / m, .36), r: S(36 / m, .42), q: S(36 / m, .42) }; });

  const P = S(36, .95), az = S(40, .7), el = S(40, .7);
  const GAP = [0, .46, .92, 1.34, 1.76];           // how far each layer rises when open
  const clamp = x => Math.min(1, Math.max(0, x)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const layerE = (p, i) => ease(clamp((p - .04 - (4 - i) * .03) / .42));   // top layers lift first
  let openE = 0;
  function targets(p, time) {
    const e = ease(clamp((p - .04) / .5)), open = clamp((e - .6) / .4); openE = e;
    layers.forEach(l => { const ei = layerE(p, l.i); l.e = ei; l.y.t = GAP[l.i] * ei; l.r.t = (l.i - 2) * .1 * ei; });
    pieces.forEach(q => { const ei = layers[4].e, f = Math.sin(time * q.fr + q.ph) * open;
      q.x.t = q.ux * q.spread * ei + f * .012; q.z.t = q.uz * q.spread * ei + Math.cos(time * q.fr * .8 + q.ph) * open * .012;
      q.y.t = q.lift * ei * (.5 + q.d) + f * .03; q.r.t = q.spin * ei + f * .08; q.q.t = q.tum * ei + f * .06; });
    return e;
  }
  const tmpV = new Vector3(), right = new Vector3();
  function place(e) {
    pizza.rotation.y = P.x * .9;                  // closed: exactly the photo's orientation
    layers.forEach(l => { l.g.position.y = l.y.x; l.g.rotation.y = l.r.x; });
    pieces.forEach(q => { q.obj.position.set(q.base.x + q.x.x, q.base.y + q.y.x, q.base.z + q.z.x); q.obj.rotation.set(q.q.x, q.r.x, q.q.x * .5); });
    // camera: straight down like the photo when closed, low three-quarter view when open; tilt adds a little orbit
    const elev = MathUtils.lerp(89.5, 33, e) + el.x * e, azim = MathUtils.lerp(0, -18, e) + az.x, ty = MathUtils.lerp(.04, .86, e);
    const er = MathUtils.degToRad(Math.min(89.5, elev)), ar = MathUtils.degToRad(azim), dist = MathUtils.lerp(5.1, 6.7, e) * (wide.matches ? 1 : MathUtils.lerp(.84, 1.15, e));
    camera.position.set(Math.sin(ar) * Math.cos(er) * dist, ty + Math.sin(er) * dist, Math.cos(ar) * Math.cos(er) * dist); camera.lookAt(0, ty, 0);
    uAo.value = e; const k = 1 - .38 * e; baked.forEach(m => { m.emissiveIntensity = BAKED * (m === cheeseMat ? 1 - .58 * e : k) * (m.map && m.clearcoat ? .9 : 1); });   // cheese leans more on real light so its relief shows
    key.intensity = (KEY + BAKED * (1 - k) * .75) * Math.PI / Math.sin(MathUtils.degToRad(62));
    if (glow) { glow.style.opacity = (.35 + .65 * e).toFixed(3); glow.style.transform = 'scale(' + (.85 + .25 * e).toFixed(3) + ')'; }
  }
  // labels: project each layer's centre and right edge to the screen
  const RAD = [1, .86, .8, .7, .72];
  function labels() {
    const w = canvas.clientWidth, h = canvas.clientHeight, nx = fig.querySelector('.xp-notes').getBoundingClientRect().left - fig.getBoundingClientRect().left;
    camera.updateMatrixWorld(); right.setFromMatrixColumn(camera.matrixWorld, 0);
    const pos = notes.map((n, i) => { const l = layers[i], y = l.g.position.y + (i === 0 ? .1 : .08);
      tmpV.set(0, y, 0).applyMatrix4(pizza.matrixWorld).project(camera); const cy = (-tmpV.y * .5 + .5) * h;
      tmpV.set(0, y, 0).applyMatrix4(pizza.matrixWorld).addScaledVector(right, RAD[i]).project(camera);
      const ex = (tmpV.x * .5 + .5) * w;   // projection already includes the view offset
      return { n, i, y: cy - 23, edge: ex }; });
    pos.sort((a, b) => a.y - b.y); let floor = -1e9;
    pos.forEach(o => { const on = layers[o.i].e > .5, y = Math.max(o.y, floor); if (on) floor = y + o.n.offsetHeight + 8;
      o.n.style.transform = 'translateY(' + y.toFixed(1) + 'px)'; o.n.style.setProperty('--lead', Math.max(16, nx - 14 - o.edge).toFixed(0) + 'px'); o.n.classList.toggle('on', on || still.matches); });
  }

  // ---------- size: canvas covers the whole figure, pizza centred over the left part ----------
  function resize() {
    const w = fig.clientWidth, h = fig.clientHeight, small = !wide.matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; const cx = parseFloat(getComputedStyle(fig).getPropertyValue('--cx')) || .31;
    camera.setViewOffset(w, h, (.5 - cx) * w, 0, w, h); camera.updateProjectionMatrix();
  }

  // ---------- loop ----------
  let raf = 0, last = 0, visible = true, live = false, lastP = 0, lastT = 0;
  function target() {
    const vh = innerHeight;
    if (sec.classList.contains('pin')) { const r = track.getBoundingClientRect(); return clamp(-r.top / (r.height - vh)); }
    if (sec.classList.contains('pin-m')) { const rr = run.getBoundingClientRect(), fr = fig.getBoundingClientRect(); return clamp(1 - (rr.bottom - fr.bottom) / (rr.height - fr.height)); }
    return .8;
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; P.t = target(); let e = openE;
    for (let n = Math.max(1, Math.round(dt / .004)), h = dt / n, s = 0; s < n; s++) {
      step(P, h); step(az, h); step(el, h); e = targets(P.x, now / 1000);
      layers.forEach(l => { step(l.y, h); step(l.r, h); }); pieces.forEach(q => { step(q.x, h); step(q.y, h); step(q.z, h); step(q.r, h); step(q.q, h); });
    }
    place(e); renderer.render(scene, camera); labels();
    const moving = Math.abs(P.t - P.x) > .0004 || Math.abs(P.v) > .001 || layers.some(l => Math.abs(l.y.v) > .002) || Math.abs(az.v) + Math.abs(el.v) > .01;
    if (visible && live && (moving || e > .6)) raf = requestAnimationFrame(frame); else last = 0;
  }
  const wake = () => { if (!raf && live) raf = requestAnimationFrame(frame); };
  function snap(p) {   // jump straight to a state with nothing moving (load, resize, reduced motion)
    P.x = P.t = p; P.v = 0; az.x = az.t = el.x = el.t = az.v = el.v = 0; const e = targets(p, 0);
    layers.forEach(l => { l.y.x = l.y.t; l.r.x = l.r.t; l.y.v = l.r.v = 0; }); pieces.forEach(q => ['x', 'y', 'z', 'r', 'q'].forEach(k => { q[k].x = q[k].t; q[k].v = 0; }));
    place(e); renderer.render(scene, camera); labels();
  }
  function onScroll() {
    const now = performance.now(), p = target(), v = lastT ? (p - lastP) / Math.max(.008, (now - lastT) / 1000) : 0; lastP = p; lastT = now;
    if (Math.abs(v) > .2 && openE > .05) { const k = Math.max(-3, Math.min(3, v)); pieces.forEach(q => { q.y.v += k * .5 / q.m; q.r.v += k * q.spin * .5 / q.m; q.q.v += k * q.tum * .6 / q.m; }); layers.forEach(l => { l.y.v += k * .12 * l.i; }); }
    wake();
  }
  const onPointer = ev => { if (ev.pointerType === 'touch') return; const r = fig.getBoundingClientRect(); az.t = ((ev.clientX - r.left) / r.width - .5) * 16; el.t = -((ev.clientY - r.top) / r.height - .5) * 10; wake(); };
  const onLeave = () => { az.t = el.t = 0; wake(); };
  const onTilt = ev => { if (ev.gamma == null) return; az.t = Math.max(-12, Math.min(12, ev.gamma / 3)); el.t = Math.max(-8, Math.min(8, (ev.beta - 45) / 5)); wake(); };
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }, { rootMargin: '200px 0px' }).observe(sec);
  function setup() {
    fig.classList.add('live');
    removeEventListener('scroll', onScroll); removeEventListener('deviceorientation', onTilt);
    if (still.matches) { live = false; sec.classList.remove('pin', 'pin-m'); fig.classList.remove('js-xp'); resize(); snap(.8); return; }
    live = true; sec.classList.toggle('pin', wide.matches); sec.classList.toggle('pin-m', !wide.matches); fig.classList.add('js-xp');
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('deviceorientation', onTilt);
    resize(); snap(target()); wake();
  }
  fig.addEventListener('pointermove', onPointer); fig.addEventListener('pointerleave', onLeave);
  addEventListener('resize', () => { resize(); if (live) { last = 0; wake(); } else snap(.8); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fig.classList.remove('live'); });
  const ready = () => { setup(); still.addEventListener('change', setup); wide.addEventListener('change', setup); };
  // hand the textures to the GPU one at a time, with a breath between, instead of all in the first frame
  const all = new Set(); scene.traverse(o => { const m = o.material; if (m && m.map) all.add(m.map); });
  for (const t of all) { renderer.initTexture(t); await pause(); }
  resize(); await (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : 0); ready();
  window.__pizza3d = { snap, target, layers, renderer };   // used by the page checks
}
