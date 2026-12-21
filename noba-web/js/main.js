/* ==========================================================================
   Noba — interacciones (sin dependencias)
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const CONFIG = window.NOBA || {};
  const html = document.documentElement;
  const body = document.body;

  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
  const desktopMQ = matchMedia('(min-width: 901px)');
  let reduced = reduceMQ.matches;

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
  };

  /* ---------------------------------------------------------------- Precarga */
  const loader = $('.loader');
  const counter = $('[data-count]');

  function revealPage() {
    body.classList.add('is-loaded');
    requestAnimationFrame(() => body.classList.add('is-ready'));
    setTimeout(() => loader && loader.classList.add('is-gone'), 1100);
    field.start();
  }

  function runLoader() {
    if (!loader || reduced || store.get('noba-intro')) {
      if (loader) loader.classList.add('is-gone');
      revealPage();
      return;
    }
    store.set('noba-intro', '1');
    const t0 = performance.now();
    const dur = 1500;
    const tick = (now) => {
      const p = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      if (counter) counter.textContent = Math.round(e * 100);
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(revealPage, 220);
    };
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------- Campo de partículas (hero) */
  const field = (() => {
    const hero = $('.hero');
    const canvas = $('.hero__field');
    const slot = $('.hero__slot');
    if (!hero || !canvas || !slot) return { start() {} };
    const ctx = canvas.getContext('2d');
    const BIG = new Path2D('M0 0H100V96H88A88 86 0 0 1 0 10Z');
    const SMALL = new Path2D('M0 75A41 38 0 0 1 41 113H0Z');
    let W = 0, H = 0, dpr = 1, P = [], grid = null, started = false, running = false, visible = true;
    let mx = -9999, my = -9999, gx = -9999, gy = -9999, startAt = 0, box = { x: 0, y: 0, w: 0, h: 0 };

    function build() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const hr = hero.getBoundingClientRect();
      const r = slot.getBoundingClientRect();
      box = { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height };

      // Rejilla de puntos de fondo (se dibuja una vez)
      grid = document.createElement('canvas');
      grid.width = canvas.width; grid.height = canvas.height;
      const g = grid.getContext('2d');
      g.scale(dpr, dpr);
      g.fillStyle = 'rgba(250,244,237,0.07)';
      const s = W < 700 ? 26 : 34;
      for (let y = s / 2; y < H; y += s) for (let x = s / 2; x < W; x += s) g.fillRect(x, y, 1.2, 1.2);

      // Puntos que forman el logo
      const off = document.createElement('canvas');
      const ow = Math.max(1, Math.ceil(box.w)), oh = Math.max(1, Math.ceil(box.h));
      off.width = ow; off.height = oh;
      const o = off.getContext('2d');
      o.scale(ow / 100, oh / 113); o.fill(BIG); o.fill(SMALL);
      const data = o.getImageData(0, 0, ow, oh).data;
      const gap = box.w > 320 ? 7 : box.w > 200 ? 6 : 5;
      const targets = [];
      for (let y = 0; y < oh; y += gap) for (let x = 0; x < ow; x += gap) {
        if (data[(y * ow + x) * 4 + 3] > 128) targets.push([box.x + x, box.y + y]);
      }
      const old = P;
      P = targets.map((t, i) => {
        const prev = old[i];
        return {
          tx: t[0], ty: t[1],
          x: prev ? prev.x : Math.random() * W,
          y: prev ? prev.y : Math.random() * H,
          vx: 0, vy: 0,
          ph: Math.random() * Math.PI * 2
        };
      });
      if (reduced) { P.forEach(p => { p.x = p.tx; p.y = p.ty; }); draw(0); }
    }

    function draw(t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(grid, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Halo de luz que sigue al puntero
      if (gx > -1000) {
        const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 340);
        rg.addColorStop(0, 'rgba(34,197,94,0.10)');
        rg.addColorStop(0.45, 'rgba(59,130,246,0.06)');
        rg.addColorStop(1, 'rgba(59,130,246,0)');
        ctx.fillStyle = rg; ctx.fillRect(gx - 340, gy - 340, 680, 680);
      }

      const cream = [], green = [], blue = [];
      const cx = box.x + box.w / 2;
      for (const p of P) {
        const d = Math.abs(p.x - p.tx) + Math.abs(p.y - p.ty);
        (d > 5 ? (p.x < cx ? green : blue) : cream).push(p);
      }
      const sz = box.w > 200 ? 2.2 : 1.8;
      ctx.fillStyle = 'rgba(250,244,237,0.92)'; for (const p of cream) ctx.fillRect(p.x, p.y, sz, sz);
      ctx.fillStyle = '#22C55E'; for (const p of green) ctx.fillRect(p.x, p.y, sz, sz);
      ctx.fillStyle = '#3B82F6'; for (const p of blue) ctx.fillRect(p.x, p.y, sz, sz);
    }

    function step(now) {
      if (!running) return;
      const t = (now - startAt) / 1000;
      const k = lerp(0.008, 0.07, clamp(t / 1.8));
      const R = box.w > 200 ? 120 : 80, R2 = R * R;
      gx = lerp(gx, mx, 0.12); gy = lerp(gy, my, 0.12);
      for (const p of P) {
        const bx = Math.sin(t * 1.4 + p.ph) * 0.8;
        p.vx += (p.tx + bx - p.x) * k;
        p.vy += (p.ty + Math.cos(t * 1.2 + p.ph) * 0.8 - p.y) * k;
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 6;
          p.vx += (dx / d) * f; p.vy += (dy / d) * f;
        }
        p.vx *= 0.82; p.vy *= 0.82;
        p.x += p.vx; p.y += p.vy;
      }
      draw(t);
      requestAnimationFrame(step);
    }

    function setRunning() {
      const should = started && visible && !reduced && !document.hidden;
      if (should && !running) { running = true; requestAnimationFrame(step); }
      if (!should) running = false;
    }

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if (gx < -1000) { gx = mx; gy = my; }
    });
    hero.addEventListener('pointerleave', () => { mx = my = -9999; });
    hero.addEventListener('pointerdown', (e) => {
      if (reduced) return;
      const r = hero.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      for (const p of P) {
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
        if (d < 260) { const f = (1 - d / 260) * 28; p.vx += dx / d * f; p.vy += dy / d * f; }
      }
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(); }).observe(hero);
    document.addEventListener('visibilitychange', setRunning);
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (!running && !reduced) draw(0); }, 150); });
    reduceMQ.addEventListener('change', () => { reduced = reduceMQ.matches; build(); setRunning(); });

    build();
    draw(0);
    return {
      start() { started = true; startAt = performance.now(); setRunning(); if (reduced) build(); }
    };
  })();

  /* --------------------------------------------------------- Palabra rotatoria */
  (() => {
    const words = $$('.rotator__word');
    const sr = $('.hero__title .sr-only');
    if (words.length < 2) return;
    let i = 0, timer = null;
    const next = () => {
      const cur = words[i];
      cur.classList.remove('is-active'); cur.classList.add('is-out');
      setTimeout(() => cur.classList.remove('is-out'), 700);
      i = (i + 1) % words.length;
      words[i].classList.add('is-active');
      if (sr) sr.textContent = words[i].textContent;
    };
    const run = () => { clearInterval(timer); if (!reduced) timer = setInterval(next, 2600); };
    reduceMQ.addEventListener('change', run);
    run();
  })();

  /* ------------------------------------------------------------------ Cursor */
  (() => {
    if (!fineMQ.matches || reduced) return;
    html.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    let x = -100, y = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; }, { passive: true });
    window.addEventListener('pointerdown', () => cur.classList.add('is-down'));
    window.addEventListener('pointerup', () => cur.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const v = e.target.closest('[data-cursor]');
      const h = e.target.closest('a, button, summary, .svc, .chip, label');
      cur.classList.toggle('is-view', !!v);
      if (v) label.textContent = v.dataset.cursor;
      cur.classList.toggle('is-hover', !!h && !v);
    });
    document.addEventListener('pointerleave', () => { x = y = -100; });
    const loop = () => {
      rx = lerp(rx, x, 0.18); ry = lerp(ry, y, 0.18);
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  })();

  /* ---------------------------------------------------------------- Magnético */
  if (fineMQ.matches && !reduced) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ----------------------------------------------------------------- Revelados */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal]').forEach((el) => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    const idx = sibs.indexOf(el);
    if (idx > 0) el.style.setProperty('--d', `${Math.min(idx, 5) * 0.08}s`);
    io.observe(el);
  });

  /* -------------------------------------------------- Manifiesto palabra a palabra */
  const manifesto = $('[data-words]');
  let words = [];
  if (manifesto) {
    const keys = ['detalles.', 'sencillas,', 'rápidas', 'bonitas,'];
    const text = manifesto.textContent.trim();
    manifesto.setAttribute('aria-label', text);
    manifesto.textContent = '';
    text.split(/\s+/).forEach((w, i, arr) => {
      const s = document.createElement('span');
      s.className = 'w' + (keys.includes(w) ? ' is-key' : '');
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      manifesto.appendChild(s);
      if (i < arr.length - 1) manifesto.appendChild(document.createTextNode(' '));
    });
    words = $$('.w', manifesto);
  }

  /* ------------------------------------------------------ "¿Hablamos?" en letras */
  $$('[data-split]').forEach((el) => {
    const t = el.textContent; el.textContent = '';
    [...t].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.style.setProperty('--i', i); s.textContent = c; s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    });
    el.dataset.cursor = 'Hola';
    io.observe(el);
  });

  /* ---------------------------------------------------- Vista previa servicios */
  (() => {
    const list = $('.svc-list'), pv = $('.svc-preview');
    if (!list || !pv || !fineMQ.matches) return;
    const cards = $$('.pv', pv);
    let x = 0, y = 0, px = 0, py = 0, on = false;
    list.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; });
    $$('.svc', list).forEach((row) => {
      row.addEventListener('pointerenter', (e) => {
        if (!on) { px = x = e.clientX; py = y = e.clientY; }
        on = true; pv.classList.add('is-on');
        cards.forEach(c => c.classList.toggle('is-on', c.classList.contains('pv--' + row.dataset.preview)));
      });
    });
    list.addEventListener('pointerleave', () => { on = false; pv.classList.remove('is-on'); });
    const loop = () => {
      px = lerp(px, x, reduced ? 1 : 0.14); py = lerp(py, y, reduced ? 1 : 0.14);
      const rot = reduced ? 0 : clamp((x - px) * 0.08, -12, 12);
      pv.style.left = px + 'px'; pv.style.top = py + 'px';
      pv.style.rotate = rot + 'deg';
      requestAnimationFrame(loop);
    };
    loop();
  })();

  /* --------------------------------------------------------- Tarjetas de precio */
  (() => {
    const wrap = $('.plans'); if (!wrap) return;
    wrap.addEventListener('pointermove', (e) => {
      $$('.plan', wrap).forEach((c) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${e.clientX - r.left}px`);
        c.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  })();

  /* ---------------------------------------------- Todo lo que depende del scroll */
  const nav = $('.nav');
  const progress = $('.progress');
  const marquee = $('.marquee__track');
  const caseEl = $('.case');
  const caseSteps = caseEl ? $$('.case__steps li', caseEl) : [];
  const caseBar = caseEl ? $('.case__bar', caseEl) : null;
  const proc = $('.process');
  const procSticky = proc ? $('.process__sticky', proc) : null;
  const track = proc ? $('.process__track', proc) : null;
  const procBar = proc ? $('.process__bar', proc) : null;
  const footer = $('.footer__word');
  const themed = $$('[data-theme]').filter(el => el !== nav);
  const navLinks = $$('.nav__links a');
  let lastY = window.scrollY, mPos = 0, mVel = 0, procDist = 0, vh = window.innerHeight;

  function layout() {
    vh = window.innerHeight;
    if (proc && track && procSticky) {
      if (desktopMQ.matches) {
        procDist = Math.max(0, track.scrollWidth - window.innerWidth);
        proc.style.height = (procSticky.offsetHeight + procDist) + 'px';
      } else {
        procDist = 0; proc.style.height = ''; track.style.transform = '';
      }
    }
    onScroll();
  }

  function onScroll() {
    const y = window.scrollY;
    const dy = y - lastY; lastY = y;
    const docH = document.documentElement.scrollHeight - vh;
    if (progress) progress.style.transform = `scaleX(${docH > 0 ? y / docH : 0})`;

    // Navegación
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 20);
      if (!body.classList.contains('menu-open')) {
        if (dy > 4 && y > 240) nav.classList.add('is-hidden');
        else if (dy < -4) nav.classList.remove('is-hidden');
      }
      const probe = 36;
      const under = themed.find(el => { const r = el.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
      nav.dataset.theme = under ? under.dataset.theme : 'dark';
      let current = null;
      navLinks.forEach(a => {
        const s = $(a.getAttribute('href')); if (!s) return;
        const r = s.getBoundingClientRect();
        if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) current = a;
      });
      navLinks.forEach(a => a.classList.toggle('is-current', a === current));
    }

    mVel += dy * 0.06;

    // Manifiesto
    if (manifesto && words.length) {
      const r = manifesto.getBoundingClientRect();
      const p = reduced ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.round(p * words.length);
      for (let i = 0; i < words.length; i++) words[i].classList.toggle('is-on', i < n);
    }

    // Caso NobaVolt
    if (caseEl) {
      const r = caseEl.getBoundingClientRect();
      const total = caseEl.offsetHeight - vh;
      const p = clamp(-r.top / total);
      const s = Math.min(2, Math.floor(p * 3));
      caseEl.style.setProperty('--p', p.toFixed(4));
      if (caseEl.dataset.step !== String(s)) {
        caseEl.dataset.step = s;
        caseSteps.forEach((li, i) => li.classList.toggle('is-active', i === s));
      }
      if (caseBar) caseBar.style.setProperty('--p', p.toFixed(4));
    }

    // Proceso horizontal
    if (proc && track && procDist > 0) {
      const r = proc.getBoundingClientRect();
      const p = clamp(-r.top / procDist);
      track.style.transform = `translate3d(${-p * procDist}px,0,0)`;
      if (procBar) procBar.style.setProperty('--p', p.toFixed(4));
    }

    // Pie
    if (footer) {
      const r = footer.getBoundingClientRect();
      const p = reduced ? 1 : clamp((vh - r.top) / (r.height * 1.1));
      footer.style.setProperty('--p', p.toFixed(4));
    }
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); }
  }, { passive: true });
  window.addEventListener('resize', layout);
  desktopMQ.addEventListener('change', layout);
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  // Marquesina con inercia del scroll
  (() => {
    if (!marquee) return;
    let last = performance.now(), visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(marquee);
    const loop = (now) => {
      const dt = Math.min(64, now - last); last = now;
      if (visible && !reduced) {
        const half = marquee.scrollWidth / 2;
        mVel *= 0.9;
        mPos -= (0.06 + Math.abs(mVel) * 0.02) * dt * (mVel < -0.5 ? -1 : 1);
        if (mPos <= -half) mPos += half;
        if (mPos > 0) mPos -= half;
        marquee.style.transform = `translate3d(${mPos}px,0,0)`;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  })();

  /* -------------------------------------------------------------- Menú móvil */
  (() => {
    const btn = $('.nav__burger'), menu = $('#menu');
    if (!btn || !menu) return;
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.hidden = !open;
      body.classList.toggle('menu-open', open);
      body.style.overflow = open ? 'hidden' : '';
      if (open) nav.classList.remove('is-hidden');
    };
    btn.addEventListener('click', () => set(menu.hidden));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
    desktopMQ.addEventListener('change', () => set(false));
  })();

  /* --------------------------------------------------------- Reloj y año */
  (() => {
    const el = $('[data-clock]');
    if (el) {
      const f = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
      const tick = () => { el.textContent = f.format(new Date()); };
      tick(); setInterval(tick, 15000);
    }
    $$('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
  })();

  /* -------------------------------------------------- Contacto y formulario */
  (() => {
    const email = (CONFIG.email || '').trim();
    const wa = (CONFIG.whatsapp || '').replace(/\D/g, '');
    $$('[data-mail]').forEach((a) => {
      if (!email) { (a.closest('.contact__link') || a).hidden = true; return; }
      a.href = 'mailto:' + email;
      $$('[data-mail-text]', a).forEach(s => { s.textContent = email; });
    });
    $$('[data-whatsapp]').forEach((a) => {
      if (!wa) { (a.closest('.contact__link') || a).hidden = true; return; }
      a.href = `https://wa.me/${wa}?text=${encodeURIComponent(CONFIG.whatsappTexto || '')}`;
    });

    $$('.footer__col').forEach((col) => { if (!$$('a', col).some(a => !a.hidden)) col.hidden = true; });

    const chips = $$('.chip');
    chips.forEach(c => c.addEventListener('click', () => c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'))));
    $$('[data-type]').forEach(a => a.addEventListener('click', () => {
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.chip === a.dataset.type)));
    }));

    const form = $('.form'); if (!form) return;
    const status = $('.form__status', form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      $$('.field', form).forEach(f => f.classList.remove('is-error'));
      $$('[required]', form).forEach((inp) => {
        const bad = inp.type === 'checkbox' ? !inp.checked : !inp.value.trim() || (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(inp.value));
        if (bad) { ok = false; const f = inp.closest('.field'); if (f) f.classList.add('is-error'); }
      });
      if (!ok) {
        status.className = 'form__status is-error';
        status.textContent = 'Revisa los campos marcados y acepta la política de privacidad.';
        return;
      }
      const d = new FormData(form);
      const tipos = chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.chip).join(', ') || 'Sin indicar';
      const nombre = String(d.get('nombre')).trim();
      if (email) {
        const bodyTxt = `Nombre: ${nombre}\nEmail: ${d.get('email')}\nNegocio: ${d.get('negocio') || '-'}\nNecesita: ${tipos}\n\n${d.get('mensaje')}`;
        window.location.href = `mailto:${email}?subject=${encodeURIComponent('Nuevo proyecto · ' + nombre)}&body=${encodeURIComponent(bodyTxt)}`;
        status.className = 'form__status is-ok';
        status.textContent = `¡Gracias, ${nombre}! Se ha abierto tu correo con el mensaje preparado.`;
      } else {
        console.warn('Noba: configura el email en js/config.js para recibir los mensajes del formulario.');
        status.className = 'form__status is-ok';
        status.textContent = `¡Gracias, ${nombre}! Te responderemos muy pronto.`;
      }
      form.reset();
      chips.forEach(c => c.setAttribute('aria-pressed', 'false'));
    });
  })();

  /* ------------------------------------------------------------ Volver arriba */
  const top = $('.totop');
  if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));

  reduceMQ.addEventListener('change', () => { reduced = reduceMQ.matches; onScroll(); });

  layout();
  runLoader();
})();
