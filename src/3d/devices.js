// Portátil y móvil en 3D que muestran las plantillas mientras haces scroll.
import { THREE, createStage, roomEnv, radialTexture, pointer, lerp, clamp, ease, easeIO, range } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const SCREEN_FRAG = /* glsl */`
  uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform float uShift; uniform float uOn;
  varying vec2 vUv;
  void main(){
    float wave = smoothstep(uMix - .15, uMix + .15, vUv.y + (1. - vUv.x) * .15 - .075);
    vec2 uv = vUv; uv.y = uv.y * (1. - uShift) + uShift;
    vec3 a = texture2D(uA, uv).rgb; vec3 b = texture2D(uB, uv).rgb;
    vec3 col = mix(b, a, wave);
    float edge = 1. - smoothstep(0., .02, abs(wave - .5) - .48);
    col = mix(col, vec3(.13,.77,.37) * .5 + vec3(.23,.51,.97) * .5, edge * .0);
    gl_FragColor = vec4(col * uOn, 1.);
  }`;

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
  camera.position.set(0, 1.2, 11);

  const ids = ['nocta', 'brasa', 'lumen', 'habitat', 'atelier', 'estudio'];
  const loader = new THREE.TextureLoader();
  const load = (src) => { const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; };
  const desk = ids.map(id => load(`${base}assets/demos/${id}-desktop.jpg`));
  const mob = ids.map(id => load(`${base}assets/demos/${id}-mobile.jpg`));

  const alu = new THREE.MeshPhysicalMaterial({ color: 0xC7C8CC, metalness: 1, roughness: 0.32, clearcoat: 0.3, envMapIntensity: 1.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0B0B0C, metalness: 0.2, roughness: 0.4 });
  const keysMat = new THREE.MeshStandardMaterial({ color: 0x1C1C1F, metalness: 0.1, roughness: 0.7 });
  const padMat = new THREE.MeshPhysicalMaterial({ color: 0xB9BAC0, metalness: 1, roughness: 0.45 });
  const titan = new THREE.MeshPhysicalMaterial({ color: 0x2A2B2F, metalness: 1, roughness: 0.28, clearcoat: 1, envMapIntensity: 1.3 });

  const makeScreen = (texs, shift) => new THREE.ShaderMaterial({
    uniforms: { uA: { value: texs[0] }, uB: { value: texs[1] }, uMix: { value: 1.2 }, uShift: { value: shift }, uOn: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: SCREEN_FRAG, toneMapped: false
  });

  // Portátil
  const laptop = new THREE.Group();
  const W = 3.4, D = 2.3;
  const baseMesh = new THREE.Mesh(new RoundedBoxGeometry(W, 0.12, D, 4, 0.05), alu);
  baseMesh.position.y = 0.06;
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.86, D * 0.4), keysMat);
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.121, -D * 0.12);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.32, D * 0.3), padMat);
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.122, D * 0.28);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.12, -D / 2 + 0.02);
  const LH = 2.22;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W, LH, 0.07, 4, 0.04), alu);
  lid.position.set(0, LH / 2, -0.035);
  const bezel = new THREE.Mesh(roundedRectGeo(W - 0.04, LH - 0.04, 0.06), dark);
  bezel.position.set(0, LH / 2, 0.002);
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.26, (W - 0.26) / 1.6), makeScreen(desk, 0));
  lapScreen.position.set(0, LH / 2 + 0.03, 0.004);
  hinge.add(lid, bezel, lapScreen);
  laptop.add(baseMesh, keys, pad, hinge);

  // Móvil
  const phone = new THREE.Group();
  const PW = 0.86, PH = 1.82;
  const body = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.09, 8, 0.13), titan);
  const front = new THREE.Mesh(roundedRectGeo(PW - 0.03, PH - 0.03, 0.12), dark);
  front.position.z = 0.046;
  const phScreen = new THREE.Mesh(roundedRectGeo(PW - 0.08, PH - 0.08, 0.1, 12), makeScreen(mob, 0));
  phScreen.position.z = 0.047;
  const island = new THREE.Mesh(roundedRectGeo(0.24, 0.07, 0.035), dark);
  island.position.set(0, PH / 2 - 0.12, 0.048);
  phone.add(body, front, phScreen, island);

  // Brillo en el suelo
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(59,130,246,0.35)', 'rgba(34,197,94,0)'), transparent: true, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.01;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.6), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002;

  const rig = new THREE.Group();
  rig.add(glow, shadow, laptop, phone);
  scene.add(rig);

  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 6, 5); scene.add(key);
  const rimG = new THREE.PointLight(0x22C55E, 30, 20, 2); rimG.position.set(-4, 2, -3); scene.add(rimG);
  const rimB = new THREE.PointLight(0x3B82F6, 36, 20, 2); rimB.position.set(4, 3, -3); scene.add(rimB);

  const ptr = pointer();
  let layout = { x: 1.8, y: -1.2, s: 1, mobile: false };
  S.onResize((st) => {
    if (st.aspect < 0.9) layout = { x: 0, y: 0.15, s: 0.6, mobile: true };
    else if (st.aspect < 1.35) layout = { x: 1.2, y: -1.1, s: 0.78, mobile: false };
    else layout = { x: 1.9, y: -1.25, s: 1, mobile: false };
  });

  let cur = 0, mixV = 1.2, lastIdx = 0;
  S.start((t, still) => {
    ptr.update(0.05);
    const p = still ? 0.3 : (window.__nobaDevices || 0);
    // Apertura de la tapa
    const open = easeIO(range(p, 0, 0.14));
    hinge.rotation.x = lerp(Math.PI / 2 - 0.02, -0.22, open);
    lapScreen.material.uniforms.uOn.value = lerp(0, 1, range(p, 0.06, 0.14));
    // Móvil que entra desde la derecha
    const ph = ease(range(p, 0.08, 0.24));
    phone.position.set(lerp(4.5, 2.05, ph), lerp(0.5, 0.92, ph), lerp(1.2, 0.95, ph));
    phone.rotation.set(-0.06, lerp(-1.2, -0.42, ph) + Math.sin(t * 0.7) * 0.03, lerp(0.3, 0.02, ph));
    // Plantilla activa
    const seg = clamp((p - 0.12) / 0.86);
    const idx = Math.min(ids.length - 1, Math.floor(seg * ids.length));
    if (idx !== lastIdx) {
      [lapScreen, phScreen].forEach((m, k) => {
        const texs = k === 0 ? desk : mob;
        m.material.uniforms.uB.value = texs[lastIdx];
        m.material.uniforms.uA.value = texs[idx];
      });
      mixV = -0.2; lastIdx = idx;
    }
    mixV = still ? 1.2 : Math.min(1.2, mixV + 0.025);
    lapScreen.material.uniforms.uMix.value = mixV;
    phScreen.material.uniforms.uMix.value = mixV;
    // Desplazamiento suave de la pantalla dentro de cada plantilla
    const local = (seg * ids.length) % 1;
    lapScreen.material.uniforms.uShift.value = 0;
    phScreen.material.uniforms.uShift.value = 0;
    cur = lerp(cur, p, 0.1);
    // Cámara y conjunto
    rig.position.set(layout.x, layout.y, 0);
    rig.scale.setScalar(layout.s);
    rig.rotation.y = lerp(rig.rotation.y, lerp(0.7, -0.22, ease(range(cur, 0, 0.3))) + ptr.x * 0.12 + Math.sin(local * Math.PI) * 0.04, 0.08);
    rig.rotation.x = lerp(rig.rotation.x, 0.08 - ptr.y * 0.05, 0.08);
    camera.position.y = lerp(2.6, 1.2, ease(range(cur, 0, 0.25)));
    camera.lookAt(layout.mobile ? 0 : 0.6, layout.mobile ? 0.6 : 0.4, 0);
    rimG.intensity = 30 + Math.sin(t) * 6;
  });
  return S;
}
