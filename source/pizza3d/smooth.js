// Liquid wheel/trackpad scrolling for test.html (Lenis). It eases toward the target position every frame at the
// display's own refresh rate (60, 120, 144, 240 Hz). Off for touch screens (their native scroll is already fluid)
// and for anyone who asks for reduced motion.
import Lenis from 'lenis';
const still = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
let lenis = null;
function toggle() {
  const on = fine.matches && !still.matches;
  if (on && !lenis) { lenis = new Lenis({ lerp: .085, wheelMultiplier: .95, smoothWheel: true, syncTouch: false, autoRaf: true, anchors: false }); window.__lenis = lenis; }
  else if (!on && lenis) { lenis.destroy(); lenis = window.__lenis = null; }
}
toggle(); still.addEventListener('change', toggle); fine.addEventListener('change', toggle);
// the open phone menu locks the page: hold Lenis still too
new MutationObserver(() => { if (lenis) document.body.classList.contains('nav-open') ? lenis.stop() : lenis.start(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
