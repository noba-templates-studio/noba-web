// Punto de entrada 3D de "Sobre Noba" (mapa de Burgos).
import { hasWebGL } from './common.js';
import { initMap } from './map.js';
if (hasWebGL()) { const c = document.querySelector('canvas[data-scene="map"]'); if (c) { try { initMap(c); } catch (e) { console.warn('3D:', e); } } }
