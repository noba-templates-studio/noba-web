// Punto de entrada 3D de las plantillas de sector.
import { hasWebGL } from './common.js';
import { initDemo } from './demos.js';
if (hasWebGL()) document.querySelectorAll('canvas[data-scene]').forEach((c) => { try { initDemo(c); } catch (e) { console.warn('3D:', e); } });
