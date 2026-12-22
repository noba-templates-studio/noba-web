// Utilidades 3D compartidas por todas las escenas de la web (Three.js).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };

export const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const range = (p, a, b) => clamp((p - a) / (b - a));

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    // Se libera enseguida: esta comprobación no debe ocupar un contexto WebGL
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) { return false; }
}

/**
 * Prepara un lienzo: renderizador, escena, cámara, tamaño y bucle de animación.
 * El bucle se detiene solo cuando el lienzo no se ve o la pestaña está oculta.
 */
export function createStage(canvas, opts = {}) {
  // En móviles y tabletas la resolución se limita para ahorrar memoria y batería
  const coarse = matchMedia('(pointer: coarse)').matches;
  const maxDpr = Math.min(opts.dpr || 2, coarse ? 1.5 : 2);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !coarse || (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(maxDpr, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure || 1;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov || 35, 1, 0.1, 200);
  const state = { w: 1, h: 1, aspect: 1 };
  let onFrame = null, onResize = null, running = false, visible = true, disposed = false, lost = false;
  const t0 = performance.now();
  const reduced = prefersReduced();
  const lostHandlers = [];

  function resize() {
    if (disposed || lost) return;
    const r = canvas.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    state.w = r.width; state.h = r.height; state.aspect = state.w / state.h;
    renderer.setSize(state.w, state.h, false);
    camera.aspect = state.aspect; camera.updateProjectionMatrix();
    if (onResize) onResize(state);
    if (reduced && onFrame) draw(60, true);
  }
  function draw(t, still) {
    try { onFrame(t, still); renderer.render(scene, camera); }
    catch (e) { running = false; console.warn('3D:', e); }
  }
  function loop(now) {
    if (!running || disposed || lost) { running = false; return; }
    if (!visible || document.hidden) { running = false; return; }
    draw((now - t0) / 1000, false);
    if (running) requestAnimationFrame(loop);
  }
  function kick() {
    if (disposed || lost || reduced || running || !onFrame || !visible || document.hidden) return;
    running = true; requestAnimationFrame(loop);
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: '200px' });
  io.observe(canvas);
  document.addEventListener('visibilitychange', kick);
  // Si el sistema recupera la memoria de la tarjeta gráfica, la escena se para sin romper la página
  const onLost = (e) => { e.preventDefault(); lost = true; running = false; lostHandlers.forEach(fn => fn()); };
  canvas.addEventListener('webglcontextlost', onLost);

  function dispose() {
    if (disposed) return;
    disposed = true; running = false;
    ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick);
    canvas.removeEventListener('webglcontextlost', onLost);
    const seen = new Set();
    const freeMat = (m) => {
      if (!m || seen.has(m)) return; seen.add(m);
      Object.values(m).forEach(v => { if (v && v.isTexture) v.dispose(); });
      m.dispose();
    };
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(freeMat);
    });
    if (scene.environment && scene.environment.dispose) scene.environment.dispose();
    renderer.dispose();
    if (!lost) renderer.forceContextLoss();
  }

  return {
    renderer, scene, camera, state, reduced,
    onResize(fn) { onResize = fn; resize(); },
    start(fn) { onFrame = fn; resize(); if (reduced) draw(60, true); kick(); },
    render() { if (!disposed && !lost) renderer.render(scene, camera); },
    onLost(fn) { lostHandlers.push(fn); },
    dispose,
  };
}

/** Mapa de entorno suave para reflejos realistas. */
export function roomEnv(renderer, blur = 0.04) {
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(new RoomEnvironment(), blur).texture;
  pm.dispose();
  return tex;
}

/** Las dos piezas del símbolo de Noba como formas (unidades del SVG, eje Y hacia arriba, centradas). */
export function markShapes(steps = 64) {
  const cx = 50, cy = 56.5;
  const P = (x, y) => new THREE.Vector2(x - cx, -(y - cy));
  const big = new THREE.Shape();
  big.moveTo(...P(0, 0).toArray()); big.lineTo(...P(100, 0).toArray()); big.lineTo(...P(100, 96).toArray()); big.lineTo(...P(88, 96).toArray());
  for (let i = 1; i <= steps; i++) {
    const a = Math.PI / 2 + (Math.PI / 2) * (i / steps);
    big.lineTo(...P(88 + 88 * Math.cos(a), 10 + 86 * Math.sin(a)).toArray());
  }
  big.closePath();
  const small = new THREE.Shape();
  small.moveTo(...P(0, 75).toArray());
  for (let i = 1; i <= steps; i++) {
    const a = Math.PI * 1.5 + (Math.PI / 2) * (i / steps);
    small.lineTo(...P(41 * Math.cos(a), 113 + 38 * Math.sin(a)).toArray());
  }
  small.lineTo(...P(0, 113).toArray());
  small.closePath();
  return { big, small };
}

/** Geometrías extruidas del logo, centradas en Z. */
export function markGeometries(depth = 22, bevel = 3) {
  const { big, small } = markShapes();
  const o = { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 8, curveSegments: 64 };
  const g1 = new THREE.ExtrudeGeometry(big, o); g1.translate(0, 0, -depth / 2);
  const g2 = new THREE.ExtrudeGeometry(small, o); g2.translate(0, 0, -depth / 2);
  return [g1, g2];
}

/** Textura de degradado radial (para brillos y sombras suaves). */
export function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Posición del puntero normalizada (-1..1), suavizada. */
// Una sola escucha del ratón para todas las escenas (no se acumulan al recrearlas)
const sharedPtr = { tx: 0, ty: 0, on: false };
export function pointer() {
  if (!sharedPtr.on) {
    sharedPtr.on = true;
    addEventListener('pointermove', (e) => {
      sharedPtr.tx = (e.clientX / innerWidth) * 2 - 1; sharedPtr.ty = -((e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
  }
  const p = { x: 0, y: 0 };
  p.update = (k = 0.06) => { p.x = lerp(p.x, sharedPtr.tx, k); p.y = lerp(p.y, sharedPtr.ty, k); return p; };
  return p;
}

/** Ruido 3D (simplex simplificado) para formas orgánicas. */
export function makeNoise(seed = 1) {
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  let s = seed * 9301 + 49297;
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const g3 = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
  const F3 = 1 / 3, G3 = 1 / 6;
  return function noise3(xin, yin, zin) {
    let n0, n1, n2, n3;
    const s2 = (xin + yin + zin) * F3;
    const i = Math.floor(xin + s2), j = Math.floor(yin + s2), k = Math.floor(zin + s2);
    const t = (i + j + k) * G3;
    const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=1;k2=0; } else if (x0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=0;k2=1; } else { i1=0;j1=0;k1=1;i2=1;j2=0;k2=1; } }
    else { if (y0 < z0) { i1=0;j1=0;k1=1;i2=0;j2=1;k2=1; } else if (x0 < z0) { i1=0;j1=1;k1=0;i2=0;j2=1;k2=1; } else { i1=0;j1=1;k1=0;i2=1;j2=1;k2=0; } }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    const dot = (g, x, y, z) => g[0] * x + g[1] * y + g[2] * z;
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0; n0 = t0 < 0 ? 0 : (t0 *= t0, t0 * t0 * dot(g3[perm[ii + perm[jj + perm[kk]]] % 12], x0, y0, z0));
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1; n1 = t1 < 0 ? 0 : (t1 *= t1, t1 * t1 * dot(g3[perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]] % 12], x1, y1, z1));
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2; n2 = t2 < 0 ? 0 : (t2 *= t2, t2 * t2 * dot(g3[perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]] % 12], x2, y2, z2));
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3; n3 = t3 < 0 ? 0 : (t3 *= t3, t3 * t3 * dot(g3[perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]] % 12], x3, y3, z3));
    return 32 * (n0 + n1 + n2 + n3);
  };
}

/**
 * Girar un modelo arrastrando con el ratón o el dedo, con inercia.
 * En pantallas táctiles solo gira a los lados, para no bloquear el scroll de la página.
 * Si nadie lo toca, vuelve poco a poco a un balanceo suave.
 */
export function orbitDrag(S, canvas, opts = {}) {
  const o = Object.assign({ yaw: 0, pitch: 0.15, minP: -0.2, maxP: 0.6, sway: 0.35, swaySpeed: 0.35, idle: 3 }, opts);
  const stage = canvas.closest('[data-orbit]') || canvas.parentElement;
  const rot = { yaw: o.yaw, pitch: o.pitch, vy: 0, vp: 0 };
  let drag = null, last = -1e9, t = 0;
  const redraw = () => { if (S.reduced && o.onRedraw) o.onRedraw(); };
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    rot.vy = rot.vp = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
    stage.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    rot.vy = dx * 0.009; rot.vp = e.pointerType === 'touch' ? 0 : dy * 0.006;
    rot.yaw += rot.vy; rot.pitch = clamp(rot.pitch + rot.vp, o.minP, o.maxP);
    last = t;
    stage.classList.add('is-touched');
    redraw();
  });
  const end = () => { drag = null; last = t; stage.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('dblclick', () => {
    rot.yaw = o.yaw + Math.round((rot.yaw - o.yaw) / (Math.PI * 2)) * Math.PI * 2; rot.pitch = o.pitch; redraw();
  });
  return {
    rot,
    update(time, still) {
      t = time;
      if (!drag && !still) {
        rot.yaw += rot.vy; rot.pitch = clamp(rot.pitch + rot.vp, o.minP, o.maxP);
        rot.vy *= 0.94; rot.vp *= 0.9;
        if (time - last > o.idle) {
          const turns = Math.round((rot.yaw - o.yaw) / (Math.PI * 2)) * Math.PI * 2;
          rot.yaw = lerp(rot.yaw, o.yaw + turns + Math.sin(time * o.swaySpeed) * o.sway, 0.012);
          rot.pitch = lerp(rot.pitch, o.pitch, 0.02);
        }
      }
      return rot;
    },
    /** Coloca la cámara en órbita alrededor de "target" a la distancia indicada. */
    place(camera, dist, target = { x: 0, y: 0, z: 0 }) {
      camera.position.set(target.x, target.y + Math.sin(rot.pitch) * dist, target.z + Math.cos(rot.pitch) * dist);
      camera.lookAt(target.x, target.y, target.z);
    }
  };
}

/** Geometría de rectángulo redondeado plano, con UV de 0 a 1. */
export function roundedRectGeo(w, h, r, seg = 10) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, seg);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x) / w, (pos.getY(i) - y) / h);
  return g;
}

/** Brillo verde-azul y sombra suave para el suelo de una escena. */
export function floor(w = 9, h = 5) {
  const g = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(59,130,246,0.35)', 'rgba(34,197,94,0)'), transparent: true, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.01;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, h * 0.7), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002;
  g.add(glow, shadow);
  g.userData = { glow, shadow };
  return g;
}

/** Luces de la marca: principal blanca y contraluces verde y azul. */
export function brandLights(scene, k = 1) {
  const key = new THREE.DirectionalLight(0xffffff, 1.6 * k); key.position.set(3, 6, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5 * k); fill.position.set(-4, 3, -5); scene.add(fill);
  const rimG = new THREE.PointLight(0x22C55E, 30 * k, 20, 2); rimG.position.set(-4, 2, -3); scene.add(rimG);
  const rimB = new THREE.PointLight(0x3B82F6, 36 * k, 20, 2); rimB.position.set(4, 3, -3); scene.add(rimB);
  return { key, fill, rimG, rimB };
}
