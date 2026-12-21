// Marketing en 3D: un móvil con un perfil de redes genérico, iconos de interacción
// flotando alrededor y una gráfica de crecimiento. Se gira arrastrando.
import { THREE, createStage, roomEnv, orbitDrag, floor, brandLights, roundedRectGeo } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

/** Pantalla con un perfil de redes sociales genérico (sin marcas). */
function profileTexture() {
  const W = 540, H = 1140;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0E0E0F'; g.fillRect(0, 0, W, H);
  const grad = (x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  // Barra superior
  g.fillStyle = '#FAF4ED'; rr(g, 36, 70, 190, 22, 11); g.fill();
  g.fillStyle = '#3A3A3D'; rr(g, 440, 68, 64, 26, 13); g.fill();
  // Avatar con aro verde-azul
  g.lineWidth = 8; g.strokeStyle = grad(40, 130, 200, 290, '#22C55E', '#3B82F6');
  g.beginPath(); g.arc(112, 210, 70, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#FAF4ED'; g.beginPath(); g.arc(112, 210, 58, 0, Math.PI * 2); g.fill();
  // Símbolo sencillo dentro del avatar
  g.fillStyle = '#0A0A0A'; g.beginPath(); g.moveTo(84, 180); g.lineTo(140, 180); g.lineTo(140, 232); g.quadraticCurveTo(100, 230, 84, 186); g.fill();
  // Contadores (barras, sin cifras)
  [0, 1, 2].forEach(i => {
    const x = 230 + i * 100;
    g.fillStyle = '#FAF4ED'; rr(g, x, 186, 62, 22, 8); g.fill();
    g.fillStyle = '#5C5C60'; rr(g, x - 4, 222, 70, 14, 7); g.fill();
  });
  // Nombre y descripción
  g.fillStyle = '#FAF4ED'; rr(g, 36, 308, 220, 20, 10); g.fill();
  g.fillStyle = '#6B6B70'; rr(g, 36, 342, 420, 14, 7); g.fill(); rr(g, 36, 366, 330, 14, 7); g.fill();
  // Botones
  g.fillStyle = grad(36, 0, 330, 0, '#22C55E', '#3B82F6'); rr(g, 36, 404, 300, 54, 14); g.fill();
  g.fillStyle = '#26262A'; rr(g, 348, 404, 156, 54, 14); g.fill();
  // Historias destacadas
  const hl = [['#22C55E', '#14532D'], ['#3B82F6', '#1E3A8A'], ['#FAF4ED', '#B9AE9E'], ['#E8893B', '#7C2D12'], ['#B06CFF', '#4C1D95']];
  hl.forEach(([a, b], i) => {
    const x = 74 + i * 98;
    g.strokeStyle = '#3A3A3D'; g.lineWidth = 3; g.beginPath(); g.arc(x, 520, 38, 0, Math.PI * 2); g.stroke();
    g.fillStyle = grad(x - 30, 490, x + 30, 550, a, b); g.beginPath(); g.arc(x, 520, 32, 0, Math.PI * 2); g.fill();
  });
  // Pestañas
  g.fillStyle = '#FAF4ED'; rr(g, 36, 600, 140, 4, 2); g.fill();
  g.fillStyle = '#2A2A2D'; g.fillRect(0, 610, W, 2);
  // Cuadrícula de publicaciones
  const tiles = [
    ['#22C55E', '#0B3B20'], ['#1B1B1E', '#3B82F6'], ['#FAF4ED', '#C9BBA6'],
    ['#E8893B', '#3A1607'], ['#3B82F6', '#0B1B3F'], ['#121214', '#22C55E'],
    ['#B06CFF', '#2A0F4D'], ['#F1EADF', '#22C55E'], ['#2BA3B8', '#0B2B33'],
    ['#0E0E0F', '#E8893B'], ['#3B82F6', '#22C55E'], ['#1A1A1C', '#FAF4ED'],
  ];
  const s = (W - 8) / 3;
  tiles.forEach(([a, b], i) => {
    const x = (i % 3) * (s + 4), y = 616 + Math.floor(i / 3) * (s + 4);
    g.fillStyle = grad(x, y, x + s, y + s, a, b); g.fillRect(x, y, s, s);
    if (i % 4 === 1) { // icono de vídeo
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(x + s - 40, y + 18); g.lineTo(x + s - 18, y + 30); g.lineTo(x + s - 40, y + 42); g.fill();
    }
    if (i % 3 === 2) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.22, 0, Math.PI * 2); g.fill(); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.08, -0.32, -0.5, -0.08, -0.5, 0.16);
  s.bezierCurveTo(-0.5, 0.4, -0.3, 0.5, -0.2, 0.5);
  s.bezierCurveTo(-0.08, 0.5, 0, 0.42, 0, 0.32);
  s.bezierCurveTo(0, 0.42, 0.08, 0.5, 0.2, 0.5);
  s.bezierCurveTo(0.3, 0.5, 0.5, 0.4, 0.5, 0.16);
  s.bezierCurveTo(0.5, -0.08, 0.08, -0.32, 0, -0.42);
  return s;
}
function bubbleShape() {
  const s = new THREE.Shape();
  const w = 0.9, h = 0.66, r = 0.2, x = -w / 2, y = -h / 2 + 0.08;
  s.moveTo(x + r, y); s.lineTo(x + 0.34, y); s.lineTo(x + 0.18, y - 0.2); s.lineTo(x + 0.5, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function arrowShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.12, -0.45); s.lineTo(0.12, -0.45); s.lineTo(0.12, 0.05); s.lineTo(0.32, 0.05);
  s.lineTo(0, 0.45); s.lineTo(-0.32, 0.05); s.lineTo(-0.12, 0.05); s.lineTo(-0.12, -0.45);
  return s;
}
function bellShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.4, -0.2); s.quadraticCurveTo(-0.3, -0.1, -0.3, 0.1); s.quadraticCurveTo(-0.3, 0.42, 0, 0.44);
  s.quadraticCurveTo(0.3, 0.42, 0.3, 0.1); s.quadraticCurveTo(0.3, -0.1, 0.4, -0.2); s.lineTo(-0.4, -0.2);
  return s;
}
const extrude = (shape, depth = 0.16) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 6, curveSegments: 32 });
  g.center();
  return g;
};

export function initSocial(canvas) {
  const S = createStage(canvas, { fov: 30, exposure: 1.05 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.05);
  const lights = brandLights(scene);

  const dark = new THREE.MeshStandardMaterial({ color: 0x0B0B0C, metalness: 0.2, roughness: 0.4 });
  const titan = new THREE.MeshPhysicalMaterial({ color: 0x2A2B2F, metalness: 1, roughness: 0.28, clearcoat: 1, envMapIntensity: 1.3 });
  const green = new THREE.MeshPhysicalMaterial({ color: 0x22C55E, metalness: 0.1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.2 });
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x3B82F6, metalness: 0.1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.2 });
  const cream = new THREE.MeshPhysicalMaterial({ color: 0xFAF4ED, metalness: 0, roughness: 0.35, clearcoat: 0.8, envMapIntensity: 1 });
  const glassy = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.08, transmission: 0.9, thickness: 0.4, ior: 1.4, iridescence: 0.6, envMapIntensity: 1.4 });

  // Móvil
  const phone = new THREE.Group();
  const PW = 1.3, PH = 2.75;
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.12, 8, 0.19), titan));
  const front = new THREE.Mesh(roundedRectGeo(PW - 0.04, PH - 0.04, 0.17), dark); front.position.z = 0.061; phone.add(front);
  const screen = new THREE.Mesh(roundedRectGeo(PW - 0.12, PH - 0.12, 0.14, 12), new THREE.MeshBasicMaterial({ map: profileTexture(), toneMapped: false }));
  screen.position.z = 0.062; phone.add(screen);
  const island = new THREE.Mesh(roundedRectGeo(0.34, 0.1, 0.05), dark); island.position.set(0, PH / 2 - 0.17, 0.063); phone.add(island);
  phone.position.set(0, 1.55, 0); phone.rotation.set(-0.05, 0, 0);

  // Iconos flotantes
  const icons = [
    { mesh: new THREE.Mesh(extrude(heartShape()), green), pos: [-1.35, 2.35, 0.5], s: 0.75 },
    { mesh: new THREE.Mesh(extrude(bubbleShape()), cream), pos: [1.35, 2.6, 0.3], s: 0.7 },
    { mesh: new THREE.Mesh(extrude(arrowShape()), blue), pos: [1.4, 1.1, 0.6], s: 0.85 },
    { mesh: new THREE.Mesh(extrude(bellShape()), glassy), pos: [-1.3, 0.95, 0.7], s: 0.6 },
  ];
  icons.forEach((ic, i) => { ic.mesh.scale.setScalar(ic.s); ic.mesh.position.set(...ic.pos); ic.phase = i * 1.7; });

  // Gráfica de crecimiento en el suelo
  const bars = new THREE.Group();
  const barMats = [cream, cream, blue, green];
  const heights = [0.35, 0.55, 0.85, 1.25];
  heights.forEach((h, i) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.26, 1, 0.26, 3, 0.05), barMats[i]);
    b.position.set(-0.5 + i * 0.34, h / 2, 0); b.scale.y = h; b.userData.h = h;
    bars.add(b);
  });
  bars.position.set(1.0, 0, 0.95); bars.rotation.y = -0.3;

  const fl = floor(8, 5);
  const rig = new THREE.Group();
  rig.add(fl, phone, bars, ...icons.map(i => i.mesh));
  scene.add(rig);

  let dist = 9;
  S.onResize((st) => { dist = st.aspect < 0.8 ? 12.5 : st.aspect < 1.2 ? 10.5 : 9; });
  const orbit = orbitDrag(S, canvas, { yaw: -0.3, pitch: 0.14, sway: 0.35, onRedraw: () => { frame(0, true); S.render(); } });
  function frame(t, still) {
    const r = orbit.update(t, still);
    rig.rotation.y = r.yaw;
    phone.position.y = 1.55 + (still ? 0 : Math.sin(t * 0.9) * 0.05);
    icons.forEach((ic) => {
      const k = still ? 0 : t;
      ic.mesh.position.y = ic.pos[1] + Math.sin(k * 1.1 + ic.phase) * 0.12;
      ic.mesh.rotation.set(Math.sin(k * 0.7 + ic.phase) * 0.25, Math.sin(k * 0.5 + ic.phase) * 0.5 - r.yaw * 0.3, Math.cos(k * 0.6 + ic.phase) * 0.12);
    });
    // Las barras crecen en bucle
    const cyc = still ? 1 : Math.min(1, ((t * 0.25) % 1.4));
    bars.children.forEach((b, i) => {
      const p = Math.max(0, Math.min(1, cyc * 1.6 - i * 0.18));
      const e = 1 - Math.pow(1 - p, 3);
      const h = Math.max(0.04, b.userData.h * e);
      b.scale.y = h; b.position.y = h / 2;
    });
    orbit.place(camera, dist, { x: 0, y: 1.45, z: 0 });
    lights.rimG.intensity = 30 + Math.sin(t) * 6;
  }
  S.start(frame);
  (canvas.closest('[data-orbit]') || canvas.parentElement).classList.add('is-3d');
  return S;
}
