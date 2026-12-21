// Mapa ilustrativo de Burgos en 3D: río Arlanzón, catedral, castillo y marcador de Noba.
import { THREE, createStage, markGeometries, pointer, lerp, makeNoise, radialTexture } from './common.js';

export function initMap(canvas) {
  const S = createStage(canvas, { fov: 32, exposure: 1.0 });
  const { scene, camera } = S;
  scene.fog = new THREE.Fog(0x0A0A0A, 18, 34);

  const world = new THREE.Group();
  scene.add(world);

  // Suelo
  const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  world.add(ground);
  const grid = new THREE.GridHelper(32, 64, 0x1d1d1d, 0x161616);
  grid.position.y = 0.005;
  world.add(grid);

  // Río Arlanzón (de oeste a este, atravesando la ciudad)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-15, 0, 2.6), new THREE.Vector3(-9, 0, 1.6), new THREE.Vector3(-5, 0, 2.2), new THREE.Vector3(-1.5, 0, 1.4),
    new THREE.Vector3(1.5, 0, 1.6), new THREE.Vector3(5, 0, 0.9), new THREE.Vector3(9, 0, 1.5), new THREE.Vector3(15, 0, 0.6)
  ]);
  const pts = curve.getSpacedPoints(300);
  const riverGeo = (() => {
    const pos = [], idx = [];
    const wv = 0.42;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const d = new THREE.Vector3().subVectors(b, a).normalize();
      const n = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(wv);
      pos.push(pts[i].x + n.x, 0.02, pts[i].z + n.z, pts[i].x - n.x, 0.02, pts[i].z - n.z);
      if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const riverMat = new THREE.MeshBasicMaterial({ color: 0x3B82F6 });
  world.add(new THREE.Mesh(riverGeo, riverMat));
  const riverGlow = new THREE.Mesh(riverGeo, new THREE.MeshBasicMaterial({ color: 0x3B82F6, transparent: true, opacity: 0.18, depthWrite: false }));
  riverGlow.scale.set(1, 1, 1); riverGlow.position.y = 0.01;
  world.add(riverGlow);
  const distRiver = (x, z) => { let m = 99; for (let i = 0; i < pts.length; i += 3) { const dx = pts[i].x - x, dz = pts[i].z - z; m = Math.min(m, dx * dx + dz * dz); } return Math.sqrt(m); };

  // Zonas verdes: paseo junto al río y cerro del castillo
  const castle = new THREE.Vector3(-3.6, 0, -2.6);
  const cathedral = new THREE.Vector3(-0.6, 0, -0.9);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(2.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x15803D, roughness: 0.9, flatShading: true }));
  hill.scale.set(1, 0.42, 0.85); hill.position.copy(castle);
  world.add(hill);
  const castleMat = new THREE.MeshStandardMaterial({ color: 0xEFE9E1, roughness: 0.6 });
  const keep = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), castleMat);
  keep.position.set(castle.x, 1.15, castle.z);
  world.add(keep);
  [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]].forEach(([dx, dz]) => {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.75, 10), castleMat);
    tw.position.set(castle.x + dx, 1.25, castle.z + dz); world.add(tw);
  });

  // Catedral (estilizada): naves en cruz, dos agujas en la fachada y cimborrio central
  const cat = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xF6F1EA, roughness: 0.5, emissive: 0x2a2620, emissiveIntensity: 0.25 });
  const nave = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.7), stone); nave.position.y = 0.3;
  const trans = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 1.8), stone); trans.position.set(0.2, 0.3, 0);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.6, 8), stone); lantern.position.set(0.2, 0.9, 0);
  const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 8), stone); lanternTop.position.set(0.2, 1.45, 0);
  cat.add(nave, trans, lantern, lanternTop);
  [-0.22, 0.22].forEach((dz) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.3, 0.32), stone); tower.position.set(-1.1, 0.65, dz);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 8), stone); spire.position.set(-1.1, 1.95, dz);
    cat.add(tower, spire);
  });
  [[-0.5, 0], [0.9, 0], [0.2, 0.75], [0.2, -0.75]].forEach(([dx, dz]) => {
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 6), stone); pin.position.set(dx, 0.8, dz); cat.add(pin);
  });
  cat.position.copy(cathedral);
  cat.rotation.y = 0.1;
  world.add(cat);

  // Manzanas de la ciudad
  const noise = makeNoise(7);
  const blocks = [];
  const step = 0.62;
  for (let gx = -12; gx <= 12; gx++) {
    for (let gz = -9; gz <= 9; gz++) {
      const x = gx * step + (gz % 2) * 0.12, z = gz * step;
      const r = Math.hypot(x * 0.8, z);
      if (r > 8.4 + noise(x * 0.4, 0, z * 0.4) * 1.2) continue;
      if (distRiver(x, z) < 0.85) continue;
      if (Math.hypot((x - castle.x) / 1.1, (z - castle.z) / 0.95) < 2.4) continue;
      if (Math.hypot(x - cathedral.x, z - cathedral.z) < 1.5) continue;
      const north = z < 1.2;
      const nz = noise(x * 0.5, 1, z * 0.5);
      if (nz < -0.45) continue; // plazas y huecos
      const h = 0.12 + Math.max(0, 0.55 - r * 0.045) + Math.abs(nz) * 0.35 + (north ? 0.08 : 0);
      blocks.push({ x, z, h, w: 0.38 + Math.abs(noise(x, 2, z)) * 0.14, d: 0.38 + Math.abs(noise(x, 3, z)) * 0.14 });
    }
  }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
  const blockMat = new THREE.MeshStandardMaterial({ color: 0xE9E3DA, roughness: 0.75 });
  const inst = new THREE.InstancedMesh(boxGeo, blockMat, blocks.length);
  const m4 = new THREE.Matrix4();
  blocks.forEach((b, i) => { m4.compose(new THREE.Vector3(b.x, 0, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d)); inst.setMatrixAt(i, m4); });
  world.add(inst);

  // Árboles del paseo junto al río
  const treeGeo = new THREE.ConeGeometry(0.12, 0.34, 6); treeGeo.translate(0, 0.17, 0);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.8, flatShading: true });
  const trees = [];
  for (let i = 30; i < pts.length - 30; i += 6) {
    const a = pts[i], b = pts[i + 1];
    const d = new THREE.Vector3().subVectors(b, a).normalize();
    const n = new THREE.Vector3(-d.z, 0, d.x);
    [0.62, -0.62].forEach(s => trees.push(a.clone().addScaledVector(n, s)));
  }
  const tInst = new THREE.InstancedMesh(treeGeo, treeMat, trees.length);
  trees.forEach((p, i) => { m4.makeTranslation(p.x, 0, p.z); tInst.setMatrixAt(i, m4); });
  world.add(tInst);

  // Marcador de Noba
  const [g1, g2] = markGeometries(18, 2.5);
  const markMat = new THREE.MeshStandardMaterial({ color: 0xFAF4ED, roughness: 0.3, metalness: 0.1, emissive: 0x222222 });
  const marker = new THREE.Group();
  const mk = new THREE.Group(); mk.add(new THREE.Mesh(g1, markMat), new THREE.Mesh(g2, markMat)); mk.scale.setScalar(0.009);
  marker.add(mk);
  const spot = new THREE.Vector3(1.2, 0, -0.2);
  marker.position.set(spot.x, 2.1, spot.z);
  world.add(marker);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x22C55E, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 48), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.set(spot.x, 0.03, spot.z);
  world.add(ring);
  const ring2 = ring.clone(); ring2.material = ringMat.clone(); ring2.material.color.set(0x3B82F6); world.add(ring2);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.7, 6), new THREE.MeshBasicMaterial({ color: 0xFAF4ED, transparent: true, opacity: 0.5 }));
  beam.position.set(spot.x, 0.95, spot.z); world.add(beam);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(34,197,94,0.35)', 'rgba(59,130,246,0)'), transparent: true, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.set(spot.x, 0.015, spot.z); world.add(halo);

  // Luces
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0a0a0a, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-6, 10, 6); scene.add(sun);
  const fill = new THREE.PointLight(0x3B82F6, 25, 18, 2); fill.position.set(4, 3, 4); scene.add(fill);

  const ptr = pointer();
  let offsetX = 0;
  S.onResize((st) => { offsetX = st.aspect < 0.9 ? 0 : st.aspect < 1.3 ? 1.5 : 3.2; camera.zoom = st.aspect < 0.9 ? 0.8 : 1; camera.updateProjectionMatrix(); });

  S.start((t, still) => {
    ptr.update(0.04);
    const ang = still ? 0.5 : 0.5 + Math.sin(t * 0.08) * 0.35 + ptr.x * 0.25;
    const R = 15;
    camera.position.set(Math.sin(ang) * R - offsetX * 0.3, 9.5 - ptr.y * 1.2, Math.cos(ang) * R);
    camera.lookAt(-offsetX * 0.35 + 0.6, 0, 0);
    world.position.x = offsetX;
    marker.position.y = 2.1 + (still ? 0 : Math.sin(t * 2) * 0.12);
    marker.rotation.y = still ? 0.6 : t * 0.8;
    const k = (t * 0.6) % 1, k2 = (t * 0.6 + 0.5) % 1;
    ring.scale.setScalar(1 + k * 3); ring.material.opacity = 0.8 * (1 - k);
    ring2.scale.setScalar(1 + k2 * 3); ring2.material.opacity = 0.8 * (1 - k2);
  });
  return S;
}
