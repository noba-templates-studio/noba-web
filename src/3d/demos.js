// Elementos 3D de las plantillas de sector.
import { THREE, createStage, roomEnv, pointer, lerp, clamp, ease, easeIO, range, makeNoise, radialTexture } from './common.js';

/* NOCTA: bola de espejos con focos y haces de luz */
function nocta(canvas) {
  const S = createStage(canvas, { fov: 35, exposure: 1.1 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.01);
  camera.position.set(0, 0, 9);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 3), new THREE.MeshStandardMaterial({ color: 0x9a9aa8, metalness: 1, roughness: 0.08, flatShading: true, envMapIntensity: 0.6 }));
  const holder = new THREE.Group(); holder.add(ball); scene.add(holder);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0x333333 }));
  cord.position.y = 4.6; holder.add(cord);
  const lights = [0xB06CFF, 0x3DF5FF, 0xFF5FA2].map((c, i) => { const l = new THREE.PointLight(c, 40, 20, 2); scene.add(l); return l; });
  // Haces de luz
  const beamMat = (c) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uC; varying vec2 vUv; void main(){ float a=(1.-vUv.y)*.35*smoothstep(0.,.5,1.-abs(vUv.x-.5)*2.); gl_FragColor=vec4(uC*a,a); }'
  });
  const beams = [];
  [0xB06CFF, 0x3DF5FF, 0xB06CFF, 0x3DF5FF, 0xFF5FA2].forEach((c, i) => {
    const g = new THREE.ConeGeometry(1.2, 14, 24, 1, true); g.translate(0, -7, 0);
    const m = new THREE.Mesh(g, beamMat(c)); m.position.set((i - 2) * 2.4, 6, -3); scene.add(m); beams.push(m);
  });
  // Polvo en el aire
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 20; pos[i * 3 + 1] = (Math.random() - 0.5) * 12; pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xC9B8FF, size: 0.035, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);
  const ptr = pointer();
  S.onResize((st) => { holder.position.set(st.aspect < 0.9 ? 0 : 2.6, st.aspect < 0.9 ? 1.4 : 0.6, 0); holder.scale.setScalar(st.aspect < 0.9 ? 0.75 : 1); });
  S.start((t) => {
    ptr.update();
    ball.rotation.y = t * 0.35; ball.rotation.x = Math.sin(t * 0.3) * 0.1 + ptr.y * 0.2;
    holder.rotation.z = Math.sin(t * 0.7) * 0.03;
    lights.forEach((l, i) => { const a = t * (0.6 + i * 0.2) + i * 2.1; l.position.set(Math.cos(a) * 4 + holder.position.x, Math.sin(a * 1.3) * 3, Math.sin(a) * 3 + 2); });
    beams.forEach((b, i) => { b.rotation.z = Math.sin(t * (0.5 + i * 0.13) + i) * 0.6 + ptr.x * 0.2; b.rotation.x = Math.cos(t * 0.4 + i) * 0.2; });
    dust.rotation.y = t * 0.02;
  });
}

/* BRASA: copa de vino con brasas que suben */
function brasa(canvas) {
  const S = createStage(canvas, { fov: 30, exposure: 1.05 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.04);
  camera.position.set(0, 0.6, 9);
  const prof = [[0.0, -2.1], [0.95, -2.08], [1.0, -2.02], [0.95, -1.98], [0.14, -1.9], [0.08, -1.6], [0.07, -0.4], [0.12, -0.18], [0.45, 0.02], [0.82, 0.35], [1.02, 0.85], [1.05, 1.35], [0.98, 1.85], [0.9, 2.15], [0.88, 2.17]];
  const glassGeo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 96);
  const glass = new THREE.Mesh(glassGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.25, ior: 1.5, transparent: true, side: THREE.DoubleSide, envMapIntensity: 1.3, specularIntensity: 1 }));
  const liq = [[0, 0.05], [0.4, 0.1], [0.74, 0.38], [0.93, 0.8], [0.96, 1.0], [0, 1.0]];
  const wine = new THREE.Mesh(new THREE.LatheGeometry(liq.map(([x, y]) => new THREE.Vector2(x, y)), 96), new THREE.MeshPhysicalMaterial({ color: 0x7A0F1E, roughness: 0.1, transmission: 0.35, thickness: 1, clearcoat: 1, emissive: 0x2a0308, emissiveIntensity: 0.6 }));
  const cup = new THREE.Group(); cup.add(glass, wine); scene.add(cup);
  const warm = new THREE.PointLight(0xE8893B, 60, 20, 2); warm.position.set(-3, -1, 3); scene.add(warm);
  const key = new THREE.DirectionalLight(0xfff1e0, 2); key.position.set(4, 5, 5); scene.add(key);
  const n = 260, pos = new Float32Array(n * 3), spd = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 7; pos[i * 3 + 1] = Math.random() * 8 - 4; pos[i * 3 + 2] = (Math.random() - 0.5) * 4; spd[i] = 0.3 + Math.random() * 0.8; }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xFF9A4A, size: 0.06, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, map: radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64) }));
  scene.add(embers);
  const ptr = pointer();
  S.onResize((st) => { cup.scale.setScalar(st.aspect < 0.9 ? 0.7 : 1); });
  let last = 0;
  S.start((t) => {
    const dt = Math.min(0.05, t - last); last = t;
    ptr.update();
    cup.rotation.y = t * 0.25 + ptr.x * 0.4; cup.rotation.z = Math.sin(t * 0.6) * 0.04 - ptr.x * 0.06; cup.rotation.x = ptr.y * 0.08;
    cup.position.y = Math.sin(t * 0.9) * 0.08;
    const a = eg.attributes.position.array;
    for (let i = 0; i < n; i++) { a[i * 3 + 1] += spd[i] * dt; a[i * 3] += Math.sin(t + i) * 0.002; if (a[i * 3 + 1] > 4.5) a[i * 3 + 1] = -4; }
    eg.attributes.position.needsUpdate = true;
    warm.intensity = 55 + Math.sin(t * 7) * 6 + Math.sin(t * 13) * 4;
  });
}

/* LUMEN: diente estilizado con anillos */
function lumen(canvas) {
  const S = createStage(canvas, { fov: 30, exposure: 1.1 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.05);
  camera.position.set(0, 0, 9);
  const toothMat = new THREE.MeshPhysicalMaterial({ color: 0xFFFFFF, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: new THREE.Color(0xC9F1F7), envMapIntensity: 1.1 });
  // Corona con cúspides
  const cg = new THREE.SphereGeometry(1, 128, 96);
  const cp = cg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < cp.count; i++) {
    v.fromBufferAttribute(cp, i);
    const ang = Math.atan2(v.z, v.x);
    const top = Math.max(0, v.y);
    const cusp = Math.pow(Math.abs(Math.cos(ang * 2)), 2.5) * Math.pow(top, 3) * 0.22;
    v.set(v.x * 1.15, (v.y > 0 ? v.y * 0.62 + cusp : v.y * 0.55), v.z * 1.0);
    cp.setXYZ(i, v.x, v.y, v.z);
  }
  cg.computeVertexNormals();
  const tooth = new THREE.Group();
  tooth.add(new THREE.Mesh(cg, toothMat));
  // Dos raíces
  const rootProf = [];
  for (let i = 0; i <= 24; i++) { const k = i / 24; rootProf.push(new THREE.Vector2(0.02 + 0.5 * Math.pow(Math.sin((1 - k) * Math.PI / 2), 0.8), -k * 1.7)); }
  const rg = new THREE.LatheGeometry(rootProf, 64);
  [-1, 1].forEach((sd) => { const r = new THREE.Mesh(rg, toothMat); r.position.set(sd * 0.46, -0.2, 0); r.rotation.z = sd * 0.16; r.scale.set(1, 1, 0.85); tooth.add(r); });
  tooth.position.y = 0.4;
  const holder = new THREE.Group(); holder.add(tooth); scene.add(holder);
  const rings = [1.9, 2.4].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: i ? 0x7FD6E3 : 0x2BA3B8, transparent: true, opacity: 0.6 }));
    m.rotation.x = Math.PI / 2.3; holder.add(m); return m;
  });
  const dots = [0, 1, 2].map((i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), new THREE.MeshBasicMaterial({ color: 0x2BA3B8 })); holder.add(d); return d; });
  const teal = new THREE.PointLight(0x2BA3B8, 30, 15, 2); teal.position.set(-3, 1, 2); scene.add(teal);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const ptr = pointer();
  S.onResize((st) => { holder.scale.setScalar(st.aspect < 0.9 ? 0.8 : 1); });
  S.start((t) => {
    ptr.update();
    tooth.rotation.y = Math.sin(t * 0.45) * 0.7 + ptr.x * 0.5; tooth.rotation.z = 0.12 + Math.sin(t * 0.5) * 0.05; tooth.rotation.x = -ptr.y * 0.2;
    holder.position.y = Math.sin(t * 0.8) * 0.1;
    rings[0].rotation.z = t * 0.3; rings[1].rotation.z = -t * 0.2;
    dots.forEach((d, i) => { const a = t * (0.6 + i * 0.15) + i * 2.1, r = i ? 2.4 : 1.9; d.position.set(Math.cos(a) * r, Math.sin(a) * r * Math.cos(Math.PI / 2.3), Math.sin(a) * r * Math.sin(Math.PI / 2.3) * -1); });
  });
}

/* HÁBITAT: casa que se construye con el scroll */
function habitat(canvas) {
  const S = createStage(canvas, { fov: 26, exposure: 1.0 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.05);
  const pin = canvas.closest('[data-pin]');
  const ink = 0x1B1B1B;
  const lineMat = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.85 });
  const withEdges = (mesh) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), lineMat); mesh.add(e); return mesh; };
  const concrete = new THREE.MeshStandardMaterial({ color: 0xDAD6CE, roughness: 0.9 });
  const white = new THREE.MeshStandardMaterial({ color: 0xFAF9F6, roughness: 0.7 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0x2A2A2A, roughness: 0.6 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xE2A400, roughness: 0.5 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xBFD8E6, roughness: 0.05, metalness: 0.1, transmission: 0.3, transparent: true, opacity: 0.85 });
  const house = new THREE.Group(); scene.add(house);
  const grid = new THREE.GridHelper(14, 28, 0xC8C3B8, 0xD9D5CC); house.add(grid);
  const slab = withEdges(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 3.4), concrete)); slab.position.y = 0.1; house.add(slab);
  const parts = [];
  const add = (mesh, from, k0, k1) => { house.add(mesh); parts.push({ mesh, to: mesh.position.clone(), from, k0, k1 }); return mesh; };
  const wall = (w, h, d, x, z) => { const m = withEdges(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), white)); m.position.set(x, 0.2 + h / 2, z); return m; };
  add(wall(4.0, 1.8, 0.14, 0, -1.43), new THREE.Vector3(0, -3, 0), 0.08, 0.3);
  add(wall(0.14, 1.8, 2.9, -1.93, 0), new THREE.Vector3(0, -3, 0), 0.12, 0.34);
  add(wall(0.14, 1.8, 2.9, 1.93, 0), new THREE.Vector3(0, -3, 0), 0.16, 0.38);
  add(wall(4.0, 1.8, 0.14, 0, 1.43), new THREE.Vector3(0, -3, 0), 0.2, 0.42);
  // Tejado a dos aguas
  const tri = new THREE.Shape(); tri.moveTo(-2.25, 0); tri.lineTo(2.25, 0); tri.lineTo(0, 1.3); tri.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: 3.4, bevelEnabled: false }); roofGeo.translate(0, 0, -1.7);
  const roof = withEdges(new THREE.Mesh(roofGeo, roofM)); roof.position.y = 2.0;
  add(roof, new THREE.Vector3(0, 4, 0), 0.42, 0.6);
  // Ventanas y puerta (acentos amarillos)
  const frame = (w, h, x, y, z) => { const g = new THREE.Group(); const f = withEdges(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), yellow)); const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), glassM); gl.position.z = 0.035; g.add(f, gl); g.position.set(x, y, z); return g; };
  add(frame(1.0, 0.8, -0.95, 1.2, 1.52), new THREE.Vector3(0, 0, 2), 0.6, 0.72);
  add(frame(1.0, 0.8, 0.95, 1.2, 1.52), new THREE.Vector3(0, 0, 2), 0.64, 0.76);
  const door = withEdges(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, 0.08), roofM)); door.position.set(0, 0.85, 1.52);
  add(door, new THREE.Vector3(0, 0, 2), 0.68, 0.8);
  const chim = withEdges(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.4), white)); chim.position.set(1.1, 2.9, -0.6);
  add(chim, new THREE.Vector3(0, 3, 0), 0.72, 0.84);
  // Árbol y camino
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 8), roofM); trunk.position.y = 0.35;
  const crown = withEdges(new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0x9DB88A, flatShading: true }))); crown.position.y = 1.05;
  tree.add(trunk, crown); tree.position.set(3.1, 0, 1.2);
  add(tree, new THREE.Vector3(0, -2, 0), 0.8, 0.92);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.2), concrete); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 2.8);
  add(path, new THREE.Vector3(0, 0, 3), 0.82, 0.95);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d5cc, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(5, 8, 6); scene.add(sun);
  const ptr = pointer();
  let off = 2.4, autoT0 = null;
  S.onResize((st) => { off = st.aspect < 0.9 ? 0 : 1.6; house.scale.setScalar(st.aspect < 0.9 ? 0.8 : 1); });
  S.start((t, still) => {
    ptr.update();
    let p;
    if (still) p = 1;
    else if (pin && innerWidth > 900) { const r = pin.getBoundingClientRect(); p = clamp(-r.top / (pin.offsetHeight - innerHeight) * 1.15); }
    else { if (autoT0 === null) autoT0 = t; p = clamp((t - autoT0) / 6); }
    parts.forEach(({ mesh, to, from, k0, k1 }) => {
      const k = easeIO(range(p, k0, k1));
      mesh.position.set(to.x + from.x * (1 - k), to.y + from.y * (1 - k), to.z + from.z * (1 - k));
      mesh.visible = k > 0.001;
      mesh.scale.setScalar(lerp(0.6, 1, k));
    });
    house.rotation.y = lerp(-0.9, -0.45, p) + ptr.x * 0.15 + (still ? 0 : Math.sin(t * 0.3) * 0.03);
    house.position.x = off;
    camera.position.set(off * 0.2 + 7, 6.2 - ptr.y * 0.4, 10);
    camera.lookAt(off * 0.75, 1.2, 0);
  });
}

/* ATELIER: forma líquida nacarada que respira */
function atelier(canvas) {
  const S = createStage(canvas, { fov: 32, exposure: 1.05 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.03);
  camera.position.set(0, 0, 9);
  const geo = new THREE.IcosahedronGeometry(1.8, 40);
  const base = geo.attributes.position.array.slice();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xF6DCD2, roughness: 0.16, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.35, sheen: 0.6, sheenColor: new THREE.Color(0xB5786A), envMapIntensity: 1.2 });
  const blob = new THREE.Mesh(geo, mat); scene.add(blob);
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(3, 4, 5); scene.add(key);
  const rose = new THREE.PointLight(0xB5786A, 40, 20, 2); rose.position.set(-4, -2, 3); scene.add(rose);
  const noise = makeNoise(5);
  const ptr = pointer();
  const pos = geo.attributes.position;
  S.onResize((st) => { blob.scale.setScalar(st.aspect < 0.9 ? 0.72 : 1); blob.position.set(st.aspect < 0.9 ? 0 : 0.2, 0, -1); });
  let frame = 0;
  S.start((t, still) => {
    ptr.update();
    if (!still && frame++ % 2 === 0 || still) {
      const amp = 0.18 + Math.abs(ptr.x) * 0.08;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        const n = noise(x * 0.55 + t * 0.25, y * 0.55 + t * 0.18, z * 0.55);
        const s = 1 + n * amp;
        pos.setXYZ(i, x * s, y * s, z * s);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    blob.rotation.y = t * 0.12 + ptr.x * 0.3; blob.rotation.x = ptr.y * 0.2;
  });
}


/* ESTUDIO: formas abstractas en el color de acento (se adapta al color elegido) */
function estudio(canvas) {
  const S = createStage(canvas, { fov: 32, exposure: 1.05 });
  const { scene, camera, renderer } = S;
  scene.environment = roomEnv(renderer, 0.03);
  camera.position.set(0, 0, 9);
  const acc = () => (getComputedStyle(document.body).getPropertyValue('--ac').trim() || '#FF6B3D');
  const accent = new THREE.MeshPhysicalMaterial({ color: acc(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1 });
  const light = new THREE.MeshPhysicalMaterial({ color: 0xF3F1EC, roughness: 0.3, clearcoat: 1 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x1c1c1e, roughness: 0.25, metalness: 0.6, clearcoat: 1 });
  const g = new THREE.Group(); scene.add(g);
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.38, 48, 160), accent); g.add(torus);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 48), light); ball.position.set(1.9, 0.9, -0.6); g.add(ball);
  const pill = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 12, 32), dark); pill.position.set(-2.1, -0.7, 0.4); pill.rotation.z = 0.8; g.add(pill);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.012, 8, 200), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })); ring.rotation.x = 1.2; g.add(ring);
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.PointLight(0xffffff, 30, 20, 2); rim.position.set(-4, 2, -2); scene.add(rim);
  const ptr = pointer();
  let frame = 0;
  S.onResize((st) => { g.scale.setScalar(st.aspect < 1.1 ? 0.75 : 1); });
  S.start((t) => {
    ptr.update();
    if (frame++ % 30 === 0) accent.color.set(acc());
    torus.rotation.x = 0.6 + Math.sin(t * 0.5) * 0.3 + ptr.y * 0.3; torus.rotation.y = t * 0.4 + ptr.x * 0.4;
    ball.position.y = 0.9 + Math.sin(t * 1.1) * 0.25; pill.rotation.z = 0.8 + Math.sin(t * 0.7) * 0.25;
    g.rotation.y = ptr.x * 0.2; ring.rotation.z = t * 0.1;
  });
}

const SCENES = { nocta, brasa, lumen, habitat, atelier, estudio };
export function initDemo(canvas) { const fn = SCENES[canvas.dataset.scene]; if (fn) fn(canvas); }
