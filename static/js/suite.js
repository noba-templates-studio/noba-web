/* ==========================================================================
   Noba — Mesa de edición interactiva (página Audiovisual)
   Planos de ejemplo dibujados en tiempo real, línea de tiempo con cabezal,
   comparación antes/después, estilos de color e histograma.
   ========================================================================== */
(() => {
  'use strict';
  const root = document.querySelector('[data-suite]');
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const lang = document.documentElement.lang || 'es';
  const T = (es, en) => (lang === 'es' ? es : en);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }

  const graded = $('[data-suite-graded]');
  const raw = $('[data-suite-raw]');
  const screen = $('[data-suite-screen]');
  const split = $('[data-suite-split]');
  const scope = $('[data-suite-scope]');
  const head = $('[data-suite-head]');
  const tl = $('[data-suite-tl]');
  const tcEl = $('[data-suite-tc]');
  const clipEl = $('[data-suite-clip]');
  const playBtn = $('[data-suite-play]');
  const g = graded.getContext('2d');
  const r = raw.getContext('2d');
  const sg = scope.getContext('2d');
  // Tamaño lógico fijo (960×540); en móviles se dibuja a menor resolución y a 30 fps
  const coarse = matchMedia('(pointer: coarse)').matches;
  const SCALE = coarse ? 2 / 3 : 1;
  const W = 960, H = 540;
  graded.width = raw.width = Math.round(W * SCALE);
  graded.height = raw.height = Math.round(H * SCALE);
  const minFrame = coarse ? 1000 / 31 : 0;
  const DUR = 30, FPS = 25;

  /* ----------------------------------------------------------- Utilidades */
  const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const lin = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const rad = (x, y, r0, r1, stops) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const circle = (x, y, rr) => { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); };

  /* ------------------------------------------------------- Planos de ejemplo */
  // Cada función dibuja un plano en el instante "t" (segundos desde el inicio del clip).
  const R1 = rnd(7), stars = Array.from({ length: 70 }, () => [R1() * W, R1() * H * 0.5, R1()]);
  const R2 = rnd(11), bokeh = Array.from({ length: 36 }, () => [R2() * W, R2() * H, 8 + R2() * 34, R2(), R2()]);
  const R3 = rnd(23), crowd = Array.from({ length: 46 }, (_, i) => [i / 45 * W + (R3() - 0.5) * 20, 18 + R3() * 16, R3()]);
  const R4 = rnd(31), buildings = Array.from({ length: 26 }, (_, i) => [i * 40 + R4() * 10, 120 + R4() * 220, 30 + R4() * 16, R4()]);

  function hills(y, amp, freq, phase, color) {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.4);
    g.lineTo(W, H); g.fill();
  }
  function crowdLine(yBase, t, color) {
    g.fillStyle = color;
    crowd.forEach(([x, rr, k], i) => {
      const bob = Math.sin(t * 6 + i) * 4 * k;
      circle(x, yBase - rr * 1.6 + bob, rr);
      g.fillRect(x - rr * 1.3, yBase - rr * 0.9 + bob, rr * 2.6, H);
      if (k > 0.7) { g.save(); g.translate(x + rr, yBase - rr + bob); g.rotate(-0.4 + Math.sin(t * 5 + i) * 0.3); g.fillRect(0, -rr * 3.2, 5, rr * 3.2); g.restore(); }
    });
  }

  const SHOTS = [
    { id: 'dron', name: T('Dron · amanecer', 'Drone · sunrise'), gear: T('Dron DJI compacto', 'Compact DJI drone'), work: T('Estabilización y color cálido', 'Stabilisation and warm grade'),
      draw(t) {
        const s = 1 + t * 0.012;
        g.save(); g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
        g.fillStyle = lin(0, 0, 0, H, [[0, '#2c4a7a'], [0.45, '#e9935a'], [0.7, '#f6c27a'], [1, '#f2d9a6']]); g.fillRect(0, 0, W, H);
        g.fillStyle = rad(W * 0.62, H * 0.6, 10, 260, [[0, 'rgba(255,240,200,1)'], [0.12, 'rgba(255,214,150,.9)'], [1, 'rgba(255,190,120,0)']]); g.fillRect(0, 0, W, H);
        hills(H * 0.62, 26, 0.006, t * 0.05, 'rgba(120,70,80,.55)');
        hills(H * 0.7, 30, 0.009, 1 + t * 0.09, 'rgba(70,45,60,.75)');
        hills(H * 0.8, 22, 0.012, 2 + t * 0.15, '#2a1d2b');
        // Río que serpentea
        g.strokeStyle = 'rgba(255,220,170,.55)'; g.lineWidth = 7; g.beginPath();
        for (let y = H * 0.82; y <= H; y += 8) g.lineTo(W * 0.45 + Math.sin(y * 0.05 + t * 0.2) * 40 + (y - H * 0.82) * 1.2, y);
        g.stroke();
        g.restore();
      } },
    { id: 'fiesta', name: T('Fiesta · pista', 'Party · dance floor'), gear: T('Cámara de cine, poca luz', 'Cinema camera, low light'), work: T('Ritmo al compás y color de noche', 'Cut to the beat and night grade'),
      draw(t) {
        g.fillStyle = '#0b0618'; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        [['#22C55E', -0.6], ['#3B82F6', 0.2], ['#B06CFF', 0.9], ['#22C55E', 1.6]].forEach(([c, ph], i) => {
          const a = Math.sin(t * 1.3 + ph) * 0.5 + (i - 1.5) * 0.25;
          g.save(); g.translate(W * (0.2 + i * 0.2), -10); g.rotate(a);
          g.fillStyle = lin(0, 0, 0, H * 1.1, [[0, c], [1, 'rgba(0,0,0,0)']]); g.globalAlpha = 0.45;
          g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.lineTo(120, H * 1.2); g.lineTo(-120, H * 1.2); g.fill(); g.restore();
        });
        g.globalAlpha = 1;
        bokeh.forEach(([x, y, rr, k, c]) => {
          const xx = (x + t * 20 * (k - 0.5)) % W, yy = (y + Math.sin(t + k * 6) * 12);
          g.fillStyle = rad(xx, yy, 0, rr, [[0, c > 0.5 ? 'rgba(80,140,255,.35)' : 'rgba(60,220,120,.3)'], [1, 'rgba(0,0,0,0)']]);
          circle(xx, yy, rr);
        });
        g.globalCompositeOperation = 'source-over';
        crowdLine(H * 0.86, t, '#05030a');
        // Destellos estroboscópicos
        if (Math.sin(t * 9) > 0.96) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, W, H); }
      } },
    { id: 'evento', name: T('Evento · escenario', 'Event · stage'), gear: T('Cámara de cine en trípode', 'Cinema camera on tripod'), work: T('Montaje con entrevistas', 'Cut with interviews'),
      draw(t) {
        const pan = Math.sin(t * 0.25) * 40;
        g.fillStyle = '#0d0f16'; g.fillRect(0, 0, W, H);
        g.save(); g.translate(pan, 0);
        // Pantalla del fondo
        g.fillStyle = lin(W * 0.2, 0, W * 0.8, 0, [[0, '#1d4ed8'], [1, '#15803d']]); g.fillRect(W * 0.22, H * 0.12, W * 0.56, H * 0.42);
        g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(W * 0.32, H * 0.28, W * 0.36, 16); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(W * 0.38, H * 0.36, W * 0.24, 10);
        // Escenario y ponente
        g.fillStyle = '#1b1e28'; g.fillRect(-60, H * 0.62, W + 120, H * 0.08);
        g.fillStyle = '#07080c'; circle(W * 0.5, H * 0.45, 18); g.fillRect(W * 0.5 - 22, H * 0.47, 44, 70);
        g.fillStyle = '#2b2f3c'; g.fillRect(W * 0.58, H * 0.5, 34, 50);
        g.restore();
        // Focos
        g.globalCompositeOperation = 'lighter';
        [0.3, 0.5, 0.7].forEach((x, i) => {
          g.fillStyle = lin(0, 0, 0, H * 0.7, [[0, 'rgba(255,240,210,.5)'], [1, 'rgba(255,240,210,0)']]);
          const sw = Math.sin(t * 0.8 + i * 2) * 30;
          g.beginPath(); g.moveTo(W * x + pan - 8, 0); g.lineTo(W * x + pan + 8, 0); g.lineTo(W * 0.5 + pan + 70 + sw, H * 0.66); g.lineTo(W * 0.5 + pan - 70 + sw, H * 0.66); g.fill();
        });
        g.globalCompositeOperation = 'source-over';
        crowdLine(H * 1.02, t * 0.3, '#020204');
      } },
    { id: 'producto', name: T('Spot · producto', 'Spot · product'), gear: T('Cámara de cine y luz de estudio', 'Cinema camera and studio light'), work: T('Movimiento de cámara y títulos', 'Camera move and titles'),
      draw(t) {
        g.fillStyle = lin(0, 0, 0, H, [[0, '#191b20'], [1, '#2a2d35']]); g.fillRect(0, 0, W, H);
        g.fillStyle = rad(W / 2, H * 0.42, 20, 360, [[0, 'rgba(59,130,246,.35)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H);
        const x = W / 2 + Math.sin(t * 0.4) * 30, y = H * 0.5, bw = 90, bh = 220;
        // Reflejo
        g.save(); g.globalAlpha = 0.18; g.translate(0, (y + bh / 2) * 2 + 4); g.scale(1, -1);
        g.fillStyle = '#e9e4dc'; g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 26); g.fill(); g.restore();
        // Botella
        g.fillStyle = lin(x - bw / 2, 0, x + bw / 2, 0, [[0, '#b9b2a6'], [0.35, '#faf4ed'], [0.6, '#ddd5c8'], [1, '#8f877b']]);
        g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 26); g.fill();
        g.fillStyle = '#0a0a0a'; g.beginPath(); g.roundRect(x - 22, y - bh / 2 - 46, 44, 50, 8); g.fill();
        g.fillStyle = lin(x - bw / 2, 0, x + bw / 2, 0, [[0, '#22C55E'], [1, '#3B82F6']]); g.fillRect(x - bw / 2, y - 10, bw, 46);
        // Barrido de luz
        const sx = ((t * 0.6) % 1.6 - 0.3) * W;
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = lin(sx - 60, 0, sx + 60, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]);
        g.fillRect(x - bw / 2, y - bh / 2, bw, bh);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#16181d'; g.fillRect(0, y + bh / 2 + 2, W, 2);
      } },
    { id: 'ciudad', name: T('Ciudad · noche', 'City · night'), gear: T('Dron y cámara de cine', 'Drone and cinema camera'), work: T('Cámara rápida y color de noche', 'Time-lapse and night grade'),
      draw(t) {
        g.fillStyle = lin(0, 0, 0, H, [[0, '#060a18'], [0.7, '#1b2140'], [1, '#2a2240']]); g.fillRect(0, 0, W, H);
        stars.forEach(([x, y, k]) => { g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t * 2 + k * 10))})`; g.fillRect(x, y, 2, 2); });
        g.fillStyle = 'rgba(250,244,237,.9)'; circle(W * 0.8, H * 0.18, 22);
        buildings.forEach(([x, h, w, k]) => {
          g.fillStyle = '#0a0c16'; g.fillRect(x, H * 0.78 - h, w, h);
          for (let yy = H * 0.78 - h + 8; yy < H * 0.76; yy += 14) for (let xx = x + 5; xx < x + w - 5; xx += 9) {
            const on = Math.sin(xx * 3.1 + yy * 7.7 + Math.floor(t * 2) * k) > 0.35;
            if (on) { g.fillStyle = k > 0.5 ? 'rgba(255,214,140,.85)' : 'rgba(170,200,255,.8)'; g.fillRect(xx, yy, 4, 6); }
          }
        });
        g.fillStyle = '#05060b'; g.fillRect(0, H * 0.78, W, H * 0.22);
        // Estelas de coches
        g.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          const p = ((t * 0.5 + i / 9) % 1), x0 = p * W * 1.4 - W * 0.2;
          g.strokeStyle = i % 2 ? 'rgba(255,70,60,.9)' : 'rgba(255,240,200,.9)'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x0, H * (0.84 + (i % 3) * 0.04)); g.lineTo(x0 + (i % 2 ? -1 : 1) * 120, H * (0.84 + (i % 3) * 0.04)); g.stroke();
        }
      } },
  ];

  // Línea de tiempo (segundos)
  const V1 = [
    { s: 0, e: 6.5, shot: 0 }, { s: 6.5, e: 12.5, shot: 1 }, { s: 12.5, e: 18.5, shot: 2 },
    { s: 18.5, e: 24, shot: 3 }, { s: 24, e: 30, shot: 4 },
  ];
  const V2 = [
    { s: 1.2, e: 5.4, text: T('VERANO EN BURGOS', 'SUMMER IN BURGOS'), sub: T('Aftermovie', 'Aftermovie') },
    { s: 19.5, e: 23.4, text: T('TU MARCA, AQUÍ', 'YOUR BRAND, HERE'), sub: T('Spot de 20 segundos', '20-second spot') },
  ];
  const clipAt = (time) => V1.find(c => time >= c.s && time < c.e) || V1[V1.length - 1];

  /* ---------------------------------------------------- Pistas de la línea */
  const lanes = {};
  root.querySelectorAll('[data-lane]').forEach(l => { lanes[l.dataset.lane] = l; });
  const pct = (sec) => (sec / DUR * 100) + '%';
  V1.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'tl__clip tl__clip--v1 tl__clip--' + SHOTS[c.shot].id;
    el.style.left = pct(c.s); el.style.width = pct(c.e - c.s);
    el.innerHTML = `<span>${SHOTS[c.shot].name}</span>`;
    lanes.v1.appendChild(el);
    c.el = el;
  });
  V2.forEach((c) => {
    const el = document.createElement('div');
    el.className = 'tl__clip tl__clip--v2'; el.style.left = pct(c.s); el.style.width = pct(c.e - c.s);
    el.innerHTML = `<span>T · ${c.text}</span>`; lanes.v2.appendChild(el);
  });
  // Formas de onda de audio
  function wave(lane, seed, amp, cls) {
    const R = rnd(seed), n = 220; let d = '';
    for (let i = 0; i < n; i++) {
      const x = (i / n) * 1000, beat = (i % 11 === 0) ? 1 : 0.55;
      const h = Math.max(0.08, R() * amp * beat + (Math.sin(i * 0.18) * 0.2 + 0.2) * amp);
      d += `M${x.toFixed(1)} ${(50 - h * 46).toFixed(1)}V${(50 + h * 46).toFixed(1)}`;
    }
    const el = document.createElement('div');
    el.className = 'tl__clip tl__clip--' + cls; el.style.left = '0%'; el.style.width = '100%';
    el.innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${d}"/></svg><span>${cls === 'a1' ? T('Música', 'Music') : T('Ambiente', 'Ambience')}</span>`;
    lane.appendChild(el);
  }
  wave(lanes.a1, 5, 1, 'a1');
  wave(lanes.a2, 9, 0.45, 'a2');
  // Regla con segundos
  const ruler = $('[data-suite-ruler]');
  for (let s = 0; s <= DUR; s += 1) {
    const tick = document.createElement('i');
    tick.style.left = pct(s);
    if (s % 5 === 0) { tick.className = 'is-major'; tick.dataset.t = '00:' + String(s).padStart(2, '0'); }
    ruler.appendChild(tick);
  }

  /* ----------------------------------------------------------- Reproducción */
  let time = 0, playing = !reduced, last = 0, frame = 0, visible = false;
  const tc = (sec) => {
    const f = Math.floor(sec * FPS);
    const ff = f % FPS, ss = Math.floor(f / FPS) % 60, mm = Math.floor(f / FPS / 60);
    return `00:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
  };
  const lblName = $('[data-suite-name]'), lblGear = $('[data-suite-gear]'), lblWork = $('[data-suite-work]');
  let shownShot = -1;

  function render() {
    const c = clipAt(time);
    const local = time - c.s;
    const shot = SHOTS[c.shot];
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    g.save(); shot.draw(local); g.restore();
    // Fundido corto en los cortes
    const edge = Math.min(local, c.e - time);
    if (edge < 0.25) { g.fillStyle = `rgba(0,0,0,${(1 - edge / 0.25) * 0.6})`; g.fillRect(0, 0, W, H); }
    // Títulos (pista V2)
    const tt = V2.find(x => time >= x.s && time < x.e);
    if (tt) {
      const k = Math.min(1, (time - tt.s) / 0.5, (tt.e - time) / 0.5);
      g.save(); g.globalAlpha = k; g.textAlign = 'center';
      g.fillStyle = '#FAF4ED'; g.font = `800 ${Math.round(W * 0.06)}px Manrope, Inter, system-ui, sans-serif`;
      g.fillText(tt.text, W / 2, H * 0.5 + (1 - k) * 12);
      g.font = `500 ${Math.round(W * 0.022)}px Inter, system-ui, sans-serif`; g.fillStyle = 'rgba(250,244,237,.8)';
      g.fillText(tt.sub.toUpperCase(), W / 2, H * 0.5 + W * 0.045);
      g.fillStyle = lin(W / 2 - 60, 0, W / 2 + 60, 0, [[0, '#22C55E'], [1, '#3B82F6']]); g.fillRect(W / 2 - 60, H * 0.5 + W * 0.06, 120 * k, 3);
      g.restore();
    }
    // Copia para la mitad "antes"
    r.drawImage(graded, 0, 0);
    // Interfaz
    head.style.setProperty('--p', (time / DUR).toFixed(5));
    head.setAttribute('aria-valuenow', time.toFixed(1));
    tcEl.textContent = tc(time);
    if (c.shot !== shownShot) {
      shownShot = c.shot;
      V1.forEach(x => x.el.classList.toggle('is-on', x === c));
      clipEl.textContent = shot.name;
      lblName.textContent = shot.name; lblGear.textContent = shot.gear; lblWork.textContent = shot.work;
    }
    if (frame % 4 === 0) drawScope();
    frame++;
  }

  // Histograma RGB a partir de una copia pequeña del fotograma
  const tiny = document.createElement('canvas'); tiny.width = 96; tiny.height = 54;
  const tg = tiny.getContext('2d', { willReadFrequently: true });
  function drawScope() {
    tg.drawImage(graded, 0, 0, 96, 54);
    let d; try { d = tg.getImageData(0, 0, 96, 54).data; } catch (e) { return; }
    const bins = 48, hr = new Float32Array(bins), hg = new Float32Array(bins), hb = new Float32Array(bins);
    for (let i = 0; i < d.length; i += 4) { hr[d[i] * bins >> 8]++; hg[d[i + 1] * bins >> 8]++; hb[d[i + 2] * bins >> 8]++; }
    const max = Math.max(...hr, ...hg, ...hb) || 1;
    const sw = scope.width, sh = scope.height;
    sg.clearRect(0, 0, sw, sh);
    sg.globalCompositeOperation = 'lighter';
    [[hr, 'rgba(229,80,70,.75)'], [hg, 'rgba(34,197,94,.75)'], [hb, 'rgba(59,130,246,.8)']].forEach(([h, col]) => {
      sg.fillStyle = col; sg.beginPath(); sg.moveTo(0, sh);
      for (let i = 0; i < bins; i++) sg.lineTo(i / (bins - 1) * sw, sh - Math.sqrt(h[i] / max) * (sh - 6));
      sg.lineTo(sw, sh); sg.fill();
    });
    sg.globalCompositeOperation = 'source-over';
  }

  let lastDraw = 0;
  function loop(now) {
    if (!visible || document.hidden) { last = 0; running = false; return; }
    requestAnimationFrame(loop);
    if (now - lastDraw < minFrame) return;
    lastDraw = now;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (playing) { time += dt; if (time >= DUR) time = 0; }
    try { render(); } catch (e) { running = false; visible = false; console.warn('Edición:', e); }
  }
  let running = false;
  const kick = () => { if (visible && !running && !document.hidden) { running = true; requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: '100px' }).observe(root);
  document.addEventListener('visibilitychange', kick);

  function setPlaying(v) { playing = v; root.classList.toggle('is-playing', v); }
  setPlaying(playing);
  playBtn.addEventListener('click', () => setPlaying(!playing));

  /* ------------------------------------------------- Cabezal y búsqueda */
  function seek(sec) { time = Math.max(0, Math.min(DUR - 0.001, sec)); if (!visible || reduced) render(); }
  const laneBox = () => lanes.v1.getBoundingClientRect();
  function seekFromX(x) { const b = laneBox(); seek((x - b.left) / b.width * DUR); }
  let scrub = null;
  tl.addEventListener('pointerdown', (e) => {
    scrub = { id: e.pointerId, was: playing }; setPlaying(false);
    try { tl.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
    seekFromX(e.clientX);
  });
  tl.addEventListener('pointermove', (e) => { if (scrub && e.pointerId === scrub.id) seekFromX(e.clientX); });
  const endScrub = () => { if (scrub) { setPlaying(scrub.was); scrub = null; } };
  tl.addEventListener('pointerup', endScrub); tl.addEventListener('pointercancel', endScrub);
  head.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setPlaying(false); seek(time + (e.key === 'ArrowRight' ? 1 : -1) / (e.shiftKey ? 1 : 5)); }
    if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
  });

  /* --------------------------------------------- Comparación antes/después */
  let splitX = 0.5;
  function setSplit(v) {
    splitX = Math.max(0, Math.min(1, v));
    raw.style.clipPath = `inset(0 ${(1 - splitX) * 100}% 0 0)`;
    split.style.left = (splitX * 100) + '%';
  }
  setSplit(0.5);
  let sdrag = null;
  screen.addEventListener('pointerdown', (e) => {
    sdrag = e.pointerId;
    try { screen.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
    const b = screen.getBoundingClientRect(); setSplit((e.clientX - b.left) / b.width);
    screen.classList.add('is-dragging');
  });
  screen.addEventListener('pointermove', (e) => { if (sdrag === e.pointerId) { const b = screen.getBoundingClientRect(); setSplit((e.clientX - b.left) / b.width); } });
  const endS = () => { sdrag = null; screen.classList.remove('is-dragging'); };
  screen.addEventListener('pointerup', endS); screen.addEventListener('pointercancel', endS);

  /* --------------------------------------------------------- Estilos de color */
  root.querySelectorAll('[data-lut]').forEach(b => b.addEventListener('click', () => {
    root.querySelectorAll('[data-lut]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    graded.dataset.lut = b.dataset.lut;
    if (!visible || reduced) render();
  }));
  graded.dataset.lut = 'natural';

  render();

  /* -------------------------------------- Contador REC de la portada */
  const rec = document.querySelector('[data-rec-clock]');
  if (rec && !reduced) {
    // Solo cuenta mientras se ve, para no gastar batería
    const t0 = performance.now(); let timer = null;
    const run = (on) => { clearInterval(timer); timer = on ? setInterval(() => { rec.textContent = tc((performance.now() - t0) / 1000); }, 40) : null; };
    new IntersectionObserver(([e]) => run(e.isIntersecting && !document.hidden)).observe(rec);
    document.addEventListener('visibilitychange', () => run(!document.hidden && rec.getBoundingClientRect().bottom > 0));
  }
})();
