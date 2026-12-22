// Punto de entrada 3D de la web de Noba.
// Cada escena se crea solo cuando está a punto de verse y se libera cuando queda lejos,
// para no tener muchos contextos WebGL abiertos a la vez (en móviles es lo que más memoria gasta).
import { hasWebGL } from './common.js';
import { initHero } from './hero.js';
import { initDevices } from './devices.js';
import { initMap } from './map.js';
import { initCamera, initDrone, initGear } from './gear.js';
import { initSocial } from './social.js';

const root = new URL('../../', import.meta.url).href;
const SCENES = {
  hero: initHero,
  devices: (c) => initDevices(c, root),
  map: initMap,
  camera: initCamera,
  drone: initDrone,
  gear: initGear,
  social: initSocial,
};
const coarse = matchMedia('(pointer: coarse)').matches;
const MAX_LIVE = coarse ? 2 : 4;     // escenas vivas a la vez como máximo
const MAX_FAILS = 2;                 // si una escena falla dos veces, se queda la imagen fija

const items = [...document.querySelectorAll('canvas[data-scene]')]
  .filter(c => SCENES[c.dataset.scene])
  .map((c, i) => ({ c, i, S: null, near: false, fails: 0, used: 0 }));

function freeSlot(except) {
  const live = items.filter(it => it.S && it !== except);
  if (live.length < MAX_LIVE) return;
  // Se libera la escena viva más lejana de la pantalla
  const far = live.filter(it => !it.near).sort((a, b) => a.used - b.used)[0];
  if (far) stop(far);
}
function start(it) {
  if (it.S || it.fails >= MAX_FAILS) return;
  freeSlot(it);
  try {
    it.S = SCENES[it.c.dataset.scene](it.c);
    it.used = performance.now();
    if (it.S && it.S.onLost) it.S.onLost(() => { it.fails++; setTimeout(() => { stop(it); if (it.near) start(it); }, 300); });
  } catch (e) {
    it.fails++;
    console.warn('3D:', e);
    stop(it);
  }
}
function stop(it) {
  if (it.S && it.S.dispose) { try { it.S.dispose(); } catch (e) { /* nada */ } }
  it.S = null;
  // Un lienzo nuevo, porque el anterior ya no puede volver a usarse
  const fresh = it.c.cloneNode(false);
  io.unobserve(it.c);
  it.c.replaceWith(fresh);
  it.c = fresh;
  io.observe(fresh);
  const stage = fresh.closest('[data-orbit]');
  if (stage) stage.classList.remove('is-3d', 'is-dragging');
}
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    const it = items.find(x => x.c === e.target);
    if (!it) return;
    it.near = e.isIntersecting;
    if (it.near) { it.used = performance.now(); start(it); }
    // Al alejarse, se libera si ya hay demasiadas escenas vivas
    else if (it.S && items.filter(x => x.S).length > MAX_LIVE) stop(it);
  });
}, { rootMargin: '80% 0px' });

if (hasWebGL()) items.forEach(it => io.observe(it.c));
// Para pruebas: cuántas escenas hay vivas ahora mismo
window.__noba3d = () => items.filter(it => it.S).map(it => it.c.dataset.scene);
