// Punto de entrada 3D de la portada.
import { hasWebGL } from './common.js';
import { initHero } from './hero.js';
import { initDevices } from './devices.js';
import { initMap } from './map.js';

const root = new URL('../../', import.meta.url).href;
if (hasWebGL()) {
  const run = (sel, fn) => { const c = document.querySelector(sel); if (c) { try { fn(c); } catch (e) { console.warn('3D:', e); } } };
  run('canvas[data-scene="hero"]', initHero);
  run('canvas[data-scene="devices"]', (c) => initDevices(c, root));
  run('canvas[data-scene="map"]', initMap);
}
