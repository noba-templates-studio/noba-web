// Portátil y móvil en 3D con una plantilla; se giran arrastrando.
import { THREE, createStage, roomEnv, radialTexture, lerp, clamp } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';


function roundedRectGeo(w, h, r, seg = 10) {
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

export function initDevices(canvas, base) {
  const S = createStage(canvas, { fov: 30, exposure: 1.0 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.06);
  const stage = canvas.closest('[data-devices-stage]') || canvas.parentElement;

  const id = canvas.dataset.template || 'estudio';
  const loader = new THREE.TextureLoader();
  const load = (src) => { const t = loader.load(src, () => { if (S.reduced) S.render(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const desk = load(`${base}assets/demos/${id}-desktop.jpg`);
  const mob = load(`${base}assets/demos/${id}-mobile.jpg`);

  const alu = new THREE.MeshPhysicalMaterial({ color: 0xC7C8CC, metalness: 1, roughness: 0.32, clearcoat: 0.3, envMapIntensity: 1.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0B0B0C, metalness: 0.2, roughness: 0.4 });
  const keysMat = new THREE.MeshStandardMaterial({ color: 0x1C1C1F, metalness: 0.1, roughness: 0.7 });
  const padMat = new THREE.MeshPhysicalMaterial({ color: 0xB9BAC0, metalness: 1, roughness: 0.45 });
  const titan = new THREE.MeshPhysicalMaterial({ color: 0x2A2B2F, metalness: 1, roughness: 0.28, clearcoat: 1, envMapIntensity: 1.3 });
  const screenMat = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });

  // Portátil (abierto)
  const laptop = new THREE.Group();
  const W = 3.4, D = 2.3;
  const baseMesh = new THREE.Mesh(new RoundedBoxGeometry(W, 0.12, D, 4, 0.05), alu);
  baseMesh.position.y = 0.06;
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.86, D * 0.4), keysMat);
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.121, -D * 0.12);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.32, D * 0.3), padMat);
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.122, D * 0.28);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.12, -D / 2 + 0.02);
  hinge.rotation.x = -0.22;
  const LH = 2.22;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W, LH, 0.07, 4, 0.04), alu);
  lid.position.set(0, LH / 2, -0.035);
  const bezel = new THREE.Mesh(roundedRectGeo(W - 0.04, LH - 0.04, 0.06), dark);
  bezel.position.set(0, LH / 2, 0.002);
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.26, (W - 0.26) / 1.6), screenMat(desk));
  lapScreen.position.set(0, LH / 2 + 0.03, 0.004);
  hinge.add(lid, bezel, lapScreen);
  laptop.add(baseMesh, keys, pad, hinge);

  // Móvil
  const phone = new THREE.Group();
  const PW = 0.86, PH = 1.82;
  const body = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.09, 8, 0.13), titan);
  const front = new THREE.Mesh(roundedRectGeo(PW - 0.03, PH - 0.03, 0.12), dark);
  front.position.z = 0.046;
  const phScreen = new THREE.Mesh(roundedRectGeo(PW - 0.08, PH - 0.08, 0.1, 12), screenMat(mob));
  phScreen.position.z = 0.047;
  const island = new THREE.Mesh(roundedRectGeo(0.24, 0.07, 0.035), dark);
  island.position.set(0, PH / 2 - 0.12, 0.048);
  phone.add(body, front, phScreen, island);
  phone.position.set(2.05, 0.92, 0.95);
  phone.rotation.set(-0.06, -0.42, 0.02);

  // Brillo y sombra en el suelo
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(59,130,246,0.35)', 'rgba(34,197,94,0)'), transparent: true, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.01;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.6), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002;

  // El conjunto gira sobre su centro
  const inner = new THREE.Group();
  inner.add(glow, shadow, laptop, phone);
  inner.position.set(-0.55, 0, -0.1);
  const rig = new THREE.Group();
  rig.add(inner);
  scene.add(rig);

  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 6, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-4, 3, -5); scene.add(fill);
  const rimG = new THREE.PointLight(0x22C55E, 30, 20, 2); rimG.position.set(-4, 2, -3); scene.add(rimG);
  const rimB = new THREE.PointLight(0x3B82F6, 36, 20, 2); rimB.position.set(4, 3, -3); scene.add(rimB);

  let dist = 11;
  S.onResize((st) => { dist = st.aspect < 0.8 ? 14.5 : st.aspect < 1.2 ? 12 : 9.8; });

  // Girar arrastrando (ratón o dedo), con inercia
  const BASE_YAW = -0.25, BASE_PITCH = 0.16;
  const rot = { yaw: BASE_YAW, pitch: BASE_PITCH, vy: 0, vp: 0 };
  let drag = null, lastTouch = -1e9, t = 0;
  const kickRender = () => { if (S.reduced) { frame(t, false); S.render(); } };
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    rot.vy = rot.vp = 0;
    canvas.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    rot.vy = dx * 0.009; rot.vp = e.pointerType === 'touch' ? 0 : dy * 0.006;
    rot.yaw += rot.vy; rot.pitch = clamp(rot.pitch + rot.vp, -0.2, 0.6);
    lastTouch = t;
    stage.classList.add('is-touched');
    kickRender();
  });
  const end = () => { drag = null; lastTouch = t; stage.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('dblclick', () => { rot.yaw = BASE_YAW + Math.round((rot.yaw - BASE_YAW) / (Math.PI * 2)) * Math.PI * 2; rot.pitch = BASE_PITCH; kickRender(); });

  function frame(time, still) {
    t = time;
    if (!drag && !still) {
      rot.yaw += rot.vy; rot.pitch = clamp(rot.pitch + rot.vp, -0.2, 0.6);
      rot.vy *= 0.94; rot.vp *= 0.9;
      // Si nadie lo toca, vuelve poco a poco a un balanceo suave
      if (time - lastTouch > 3) {
        const turns = Math.round((rot.yaw - BASE_YAW) / (Math.PI * 2)) * Math.PI * 2;
        rot.yaw = lerp(rot.yaw, BASE_YAW + turns + Math.sin(time * 0.35) * 0.35, 0.012);
        rot.pitch = lerp(rot.pitch, BASE_PITCH, 0.02);
      }
    }
    rig.rotation.set(0, rot.yaw, 0);
    const cp = rot.pitch;
    camera.position.set(0, 0.9 + Math.sin(cp) * dist, Math.cos(cp) * dist);
    camera.lookAt(0, 0.85, 0);
    rimG.intensity = 30 + Math.sin(time) * 6;
  }
  S.start(frame);
  stage.classList.add('is-3d');
  return S;
}
