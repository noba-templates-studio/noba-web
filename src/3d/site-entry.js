// Punto de entrada 3D de la web de Noba: arranca cada escena según el lienzo que haya en la página.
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
if (hasWebGL()) {
  document.querySelectorAll('canvas[data-scene]').forEach((c) => {
    const fn = SCENES[c.dataset.scene];
    if (fn) { try { fn(c); } catch (e) { console.warn('3D:', e); } }
  });
}
