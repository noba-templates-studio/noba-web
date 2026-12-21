// Equipo audiovisual en 3D: cámara de cine profesional y dron compacto.
// Modelos genéricos hechos a mano (sin logotipos de marca); se giran arrastrando.
import { THREE, createStage, roomEnv, orbitDrag, floor, brandLights, roundedRectGeo } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ----------------------------------------------------------------- Materiales */
function materials() {
  return {
    body: new THREE.MeshPhysicalMaterial({ color: 0x141416, metalness: 0.35, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.6, envMapIntensity: 1.1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0D0D0E, metalness: 0, roughness: 0.92 }),
    metal: new THREE.MeshPhysicalMaterial({ color: 0x9A9CA1, metalness: 1, roughness: 0.3, envMapIntensity: 1.3 }),
    darkMetal: new THREE.MeshPhysicalMaterial({ color: 0x2B2C30, metalness: 1, roughness: 0.38, envMapIntensity: 1.2 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x06070A, metalness: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.35, envMapIntensity: 2.2 }),
    red: new THREE.MeshStandardMaterial({ color: 0xE5322D, roughness: 0.4, emissive: 0x5a0605, emissiveIntensity: 0.6 }),
    white: new THREE.MeshStandardMaterial({ color: 0xE9E9EA, roughness: 0.5 }),
    shell: new THREE.MeshPhysicalMaterial({ color: 0xD9DADD, metalness: 0.05, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35, envMapIntensity: 1.1 }),
    shellDark: new THREE.MeshPhysicalMaterial({ color: 0x3A3B3F, metalness: 0.2, roughness: 0.5 }),
  };
}

/** Anillo estriado (enfoque / zoom) a lo largo del eje Y. */
function ribbedRing(r, len, ribs, depth) {
  const g = new THREE.CylinderGeometry(r, r, len, ribs * 4, 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = Math.sin(a * ribs) > 0 ? 1 : 1 - depth / r;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Pequeña pantalla trasera con una interfaz de grabación genérica. */
function lcdTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 512, 300);
  bg.addColorStop(0, '#1d2b3a'); bg.addColorStop(0.55, '#3a2f2a'); bg.addColorStop(1, '#0e1116');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 300);
  // Silueta de horizonte para que parezca una imagen
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.beginPath(); g.moveTo(0, 220); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 200 + Math.sin(x * 0.03) * 18 + Math.cos(x * 0.011) * 12); g.lineTo(512, 300); g.lineTo(0, 300); g.fill();
  // Marcas de encuadre
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3;
  const k = 26;
  [[24, 24, 1, 1], [488, 24, -1, 1], [24, 276, 1, -1], [488, 276, -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x, y + k * sy); g.lineTo(x, y); g.lineTo(x + k * sx, y); g.stroke(); });
  g.fillStyle = '#E5322D'; g.beginPath(); g.arc(44, 46, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = '600 22px Inter, system-ui, sans-serif'; g.fillText('REC', 60, 54);
  g.font = '500 20px Inter, system-ui, sans-serif'; g.textAlign = 'right'; g.fillText('4K · 25p', 470, 54);
  // Barras de audio en verde y azul
  for (let i = 0; i < 2; i++) { const gr = g.createLinearGradient(40, 0, 220, 0); gr.addColorStop(0, '#22C55E'); gr.addColorStop(1, '#3B82F6'); g.fillStyle = gr; g.fillRect(40, 244 + i * 14, 120 + i * 40, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------- Cámara */
export function buildCamera(M = materials()) {
  const cam = new THREE.Group();
  const W = 1.3, H = 0.78, D = 0.62;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.07), M.body);
  cam.add(body);
  // Empuñadura (lado derecho del operador)
  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.82, 0.56, 6, 0.14), M.rubber);
  grip.position.set(-W / 2 + 0.1, -0.01, 0.12); cam.add(grip);
  // Placa superior, rejillas de ventilación y zapata
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.07, 0.5, 3, 0.03), M.body);
  top.position.set(0.08, H / 2 + 0.02, -0.02); cam.add(top);
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.34), M.rubber);
    v.position.set(0.18 + i * 0.07, H / 2 + 0.06, -0.02); cam.add(v);
  }
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.2), M.metal);
  shoe.position.set(-0.12, H / 2 + 0.07, -0.04); cam.add(shoe);
  // Botón de grabar y diales
  const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 32), M.red);
  rec.position.set(-W / 2 + 0.1, H / 2 + 0.03, 0.2); cam.add(rec);
  const dial = new THREE.Mesh(ribbedRing(0.1, 0.07, 28, 0.008), M.darkMetal);
  dial.position.set(-W / 2 + 0.14, H / 2 + 0.05, -0.12); cam.add(dial);
  const dialTop = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 32), M.darkMetal);
  dialTop.position.set(-W / 2 + 0.14, H / 2 + 0.085, -0.12); cam.add(dialTop);
  // Piloto de grabación delante
  const tally = new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 12), M.red);
  tally.position.set(0.5, 0.28, D / 2 + 0.005); cam.add(tally);
  // Tapa lateral de conectores y enganches de correa
  const flap = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.42, 0.36, 3, 0.02), M.rubber);
  flap.position.set(W / 2 + 0.005, -0.04, 0); cam.add(flap);
  [-1, 1].forEach(s => {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 20), M.metal);
    lug.position.set(s * (W / 2 + 0.01), 0.26, 0.05); lug.rotation.y = Math.PI / 2; cam.add(lug);
  });
  // Pantalla trasera
  const lcdFrame = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.46, 0.04, 3, 0.02), M.rubber);
  lcdFrame.position.set(0.12, 0.02, -D / 2 - 0.02); cam.add(lcdFrame);
  const lcd = new THREE.Mesh(roundedRectGeo(0.68, 0.4, 0.02), new THREE.MeshBasicMaterial({ map: lcdTexture(), toneMapped: false }));
  lcd.position.set(0.12, 0.02, -D / 2 - 0.042); lcd.rotation.y = Math.PI; cam.add(lcd);

  // Objetivo (apunta hacia +Z)
  const lens = new THREE.Group();
  lens.position.set(0.12, -0.02, D / 2);
  const along = (mesh, z0, len) => { mesh.rotation.x = Math.PI / 2; mesh.position.z = z0 + len / 2; lens.add(mesh); return z0 + len; };
  let z = 0;
  z = along(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 64), M.metal), z, 0.05);
  z = along(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.16, 64), M.body), z, 0.16);
  z = along(new THREE.Mesh(ribbedRing(0.35, 0.24, 60, 0.012), M.rubber), z, 0.24);
  z = along(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.012, 64), M.white), z, 0.012);
  z = along(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 64), M.body), z, 0.12);
  z = along(new THREE.Mesh(ribbedRing(0.345, 0.2, 60, 0.012), M.rubber), z, 0.2);
  z = along(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.34, 0.1, 64), M.body), z, 0.1);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 12, 64), M.darkMetal);
  rim.position.z = z; lens.add(rim);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.31, 48, 24, 0, Math.PI * 2, 0, 0.55), M.glass);
  glass.rotation.x = Math.PI / 2; glass.scale.set(1, 0.42, 1); glass.position.z = z - 0.07; lens.add(glass);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 8, 48), M.darkMetal);
  inner.position.z = z - 0.03; lens.add(inner);
  cam.add(lens);
  cam.userData = { lensLength: z };
  return cam;
}

/* --------------------------------------------------------------------- Dron */
export function buildDrone(M = materials()) {
  const drone = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.2, 0.96, 6, 0.09), M.shell);
  drone.add(body);
  const hump = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.1, 0.6, 5, 0.05), M.shell);
  hump.position.set(0, 0.1, -0.04); drone.add(hump);
  const vent = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.02, 0.18, 2, 0.008), M.shellDark);
  vent.position.set(0, 0.155, -0.18); drone.add(vent);
  // Sensores frontales
  [-1, 1].forEach(s => {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), M.glass);
    eye.position.set(s * 0.09, 0.03, 0.482); drone.add(eye);
  });
  // Cardán con la cámara
  const gimbal = new THREE.Group(); gimbal.position.set(0, -0.06, 0.5);
  const yoke = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.06, 0.1, 3, 0.02), M.shellDark);
  yoke.position.set(0, 0.02, -0.02); gimbal.add(yoke);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.13, 0.13, 4, 0.04), M.shellDark);
  head.position.set(0, -0.06, 0.03); gimbal.add(head);
  const lensD = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 32), M.darkMetal);
  lensD.rotation.x = Math.PI / 2; lensD.position.set(0, -0.06, 0.11); gimbal.add(lensD);
  const lensG = new THREE.Mesh(new THREE.CircleGeometry(0.038, 32), M.glass);
  lensG.position.set(0, -0.06, 0.131); gimbal.add(lensG);
  drone.add(gimbal);

  // Brazos, motores y hélices
  const props = [];
  const blurMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
  const ledG = new THREE.MeshBasicMaterial({ color: 0x22C55E });
  const ledB = new THREE.MeshBasicMaterial({ color: 0x3B82F6 });
  const spots = [
    { from: [0.2, 0.03, 0.3], to: [0.66, 0.06, 0.52], dir: 1 },
    { from: [-0.2, 0.03, 0.3], to: [-0.66, 0.06, 0.52], dir: -1 },
    { from: [0.2, -0.04, -0.3], to: [0.64, -0.01, -0.5], dir: -1 },
    { from: [-0.2, -0.04, -0.3], to: [-0.64, -0.01, -0.5], dir: 1 },
  ];
  spots.forEach((s, i) => {
    const a = new THREE.Vector3(...s.from), b = new THREE.Vector3(...s.to);
    const len = a.distanceTo(b);
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.05, len, 2, 0.02), M.shell);
    arm.position.copy(a).add(b).multiplyScalar(0.5);
    arm.lookAt(b); drone.add(arm);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.09, 32), M.shellDark);
    motor.position.copy(b).add(new THREE.Vector3(0, 0.03, 0)); drone.add(motor);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.03, 24), M.metal);
    cap.position.copy(b).add(new THREE.Vector3(0, 0.09, 0)); drone.add(cap);
    // Luz bajo cada brazo (verde delante, azul detrás)
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), i < 2 ? ledG : ledB);
    led.position.copy(b).add(new THREE.Vector3(0, -0.03, 0)); drone.add(led);
    // Hélice de dos palas y disco de giro
    const prop = new THREE.Group();
    prop.position.copy(b).add(new THREE.Vector3(0, 0.1, 0));
    for (let k = 0; k < 2; k++) {
      const blade = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.01, 0.055, 2, 0.004), M.shell);
      blade.position.x = (k ? -1 : 1) * 0.2; blade.rotation.x = (k ? -1 : 1) * 0.14;
      prop.add(blade);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), blurMat);
    disc.rotation.x = -Math.PI / 2; prop.add(disc);
    prop.userData.dir = s.dir;
    props.push(prop); drone.add(prop);
  });
  // Patas pequeñas
  [[0.62, 0.52], [-0.62, 0.52], [0.6, -0.5], [-0.6, -0.5]].forEach(([x, zz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.08, 10), M.shellDark);
    leg.position.set(x, -0.04, zz); drone.add(leg);
  });
  drone.userData = { props, gimbal };
  return drone;
}

function spinProps(drone, t, speed = 1) {
  drone.userData.props.forEach((p) => { p.rotation.y = t * 38 * speed * p.userData.dir; });
}

/* ----------------------------------------------------------------- Escenas */
function scene3d(canvas, opts) {
  const S = createStage(canvas, { fov: 30, exposure: 1.05 });
  S.scene.environment = roomEnv(S.renderer, 0.05);
  const lights = brandLights(S.scene, opts.light || 1);
  return { S, lights };
}

/** Cámara de cine sola (portada de la página audiovisual). */
export function initCamera(canvas) {
  const { S, lights } = scene3d(canvas, {});
  const M = materials();
  const cam = buildCamera(M);
  cam.position.set(0, 0.42, -0.35);
  const fl = floor(7, 4.5);
  const rig = new THREE.Group(); rig.add(fl, cam); S.scene.add(rig);
  let dist = 4.6;
  S.onResize((st) => { dist = st.aspect < 0.8 ? 7 : st.aspect < 1.2 ? 5.6 : 4.6; });
  const orbit = orbitDrag(S, canvas, { yaw: -0.65, pitch: 0.2, sway: 0.4, onRedraw: () => { frame(0, false); S.render(); } });
  function frame(t, still) {
    const r = orbit.update(t, still);
    rig.rotation.y = r.yaw;
    cam.position.y = 0.42 + (still ? 0 : Math.sin(t * 1.2) * 0.03);
    orbit.place(S.camera, dist, { x: 0, y: 0.45, z: 0 });
    lights.rimG.intensity = 30 + Math.sin(t) * 6;
  }
  S.start(frame);
  (canvas.closest('[data-orbit]') || canvas.parentElement).classList.add('is-3d');
  return S;
}

/** Dron en vuelo estacionario (sección del dron). */
export function initDrone(canvas) {
  const { S, lights } = scene3d(canvas, {});
  const M = materials();
  const drone = buildDrone(M);
  drone.scale.setScalar(1.6);
  const fl = floor(7, 4.5);
  const rig = new THREE.Group(); rig.add(fl, drone); S.scene.add(rig);
  let dist = 5.6;
  S.onResize((st) => { dist = st.aspect < 0.8 ? 8.4 : st.aspect < 1.2 ? 6.6 : 5.6; });
  const orbit = orbitDrag(S, canvas, { yaw: 0.5, pitch: 0.32, sway: 0.5, onRedraw: () => { frame(0, true); S.render(); } });
  function frame(t, still) {
    const r = orbit.update(t, still);
    rig.rotation.y = r.yaw;
    const h = 1.1 + (still ? 0 : Math.sin(t * 1.4) * 0.08);
    drone.position.y = h;
    drone.rotation.set(still ? 0 : Math.sin(t * 0.9) * 0.04, 0, still ? 0 : Math.cos(t * 1.1) * 0.05);
    spinProps(drone, still ? 0.3 : t);
    fl.userData.shadow.scale.setScalar(1.15 - (h - 1) * 0.6);
    orbit.place(S.camera, dist, { x: 0, y: 0.75, z: 0 });
    lights.rimB.intensity = 36 + Math.sin(t * 1.3) * 6;
  }
  S.start(frame);
  (canvas.closest('[data-orbit]') || canvas.parentElement).classList.add('is-3d');
  return S;
}

/** Cámara y dron juntos (sección audiovisual de la portada). */
export function initGear(canvas) {
  const { S, lights } = scene3d(canvas, {});
  const M = materials();
  const cam = buildCamera(M);
  cam.position.set(-0.75, 0.42, 0.1); cam.rotation.y = 0.35;
  const drone = buildDrone(M);
  drone.scale.setScalar(1.25); drone.rotation.y = -0.5;
  const fl = floor(9, 5);
  const rig = new THREE.Group(); rig.add(fl, cam, drone); S.scene.add(rig);
  let dist = 8.2;
  S.onResize((st) => { dist = st.aspect < 0.8 ? 12.8 : st.aspect < 1.2 ? 9.6 : 8.2; });
  const orbit = orbitDrag(S, canvas, { yaw: -0.35, pitch: 0.2, onRedraw: () => { frame(0, true); S.render(); } });
  function frame(t, still) {
    const r = orbit.update(t, still);
    rig.rotation.y = r.yaw;
    drone.position.set(1.05, 1.55 + (still ? 0 : Math.sin(t * 1.4) * 0.08), -0.35);
    drone.rotation.x = still ? 0 : Math.sin(t * 0.9) * 0.04;
    drone.rotation.z = still ? 0 : Math.cos(t * 1.1) * 0.05;
    spinProps(drone, still ? 0.3 : t);
    orbit.place(S.camera, dist, { x: 0.1, y: 0.8, z: 0 });
    lights.rimG.intensity = 30 + Math.sin(t) * 6;
  }
  S.start(frame);
  (canvas.closest('[data-orbit]') || canvas.parentElement).classList.add('is-3d');
  return S;
}
