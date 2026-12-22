/* ==========================================================================
   Noba — interacciones comunes (sin dependencias)
   Transiciones entre páginas, scroll con inercia, animaciones, formularios.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const html = document.documentElement;
  const body = document.body;
  const lang = html.lang || 'es';
  const T = (es, en) => (lang === 'es' ? es : en);
  const CONFIG = (() => { try { return JSON.parse($('#noba-config').textContent); } catch (e) { return {}; } })();

  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
  const desktopMQ = matchMedia('(min-width: 901px)');
  let reduced = reduceMQ.matches;

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } }
  };

  /* ------------------------------------------------ Transiciones entre páginas */
  const curtain = $('.curtain');
  function enterPage() {
    if (!curtain) return;
    if (html.classList.contains('is-entering')) {
      store.del('noba-nav');
      requestAnimationFrame(() => {
        curtain.classList.add('is-out');
        html.classList.remove('is-entering');
        setTimeout(() => curtain.classList.remove('is-out'), 900);
      });
    }
  }
  function isInternal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (url.pathname === location.pathname && url.hash) return false;
    return true;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href') || '';
    // Anclas de la misma página: scroll suave
    const url = href ? new URL(a.href, location.href) : null;
    if (url && url.pathname === location.pathname && url.hash && url.origin === location.origin) {
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) { e.preventDefault(); scrollToEl(target); history.replaceState(null, '', url.hash); }
      return;
    }
    if (!isInternal(a) || !curtain || reduced) return;
    e.preventDefault();
    store.set('noba-nav', '1');
    curtain.classList.remove('is-out');
    curtain.classList.add('is-in');
    setTimeout(() => { location.href = a.href; }, 560);
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted && curtain) { curtain.classList.remove('is-in', 'is-out'); html.classList.remove('is-entering'); }
  });

  /* ------------------------------------------------------- Scroll con inercia */
  const smooth = (() => {
    if (!fineMQ.matches || reduced) return null;
    html.style.scrollBehavior = 'auto';
    let target = scrollY, current = scrollY, running = false, locked = false;
    const max = () => document.documentElement.scrollHeight - innerHeight;
    const nativeScrollable = (el, dy) => {
      while (el && el !== body && el !== html) {
        if (el.hasAttribute && el.hasAttribute('data-native-scroll')) return true;
        const st = getComputedStyle(el);
        if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) {
          if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
        }
        el = el.parentElement;
      }
      return false;
    };
    const tick = () => {
      current = lerp(current, target, 0.095);
      if (Math.abs(target - current) < 0.4) { current = target; running = false; }
      window.scrollTo(0, current);
      if (running) requestAnimationFrame(tick);
    };
    const run = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
    addEventListener('wheel', (e) => {
      if (locked || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (nativeScrollable(e.target, e.deltaY)) return;
      e.preventDefault();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 40; else if (e.deltaMode === 2) d *= innerHeight;
      if (!running) current = scrollY;
      target = clamp(target + d, 0, max());
      run();
    }, { passive: false });
    addEventListener('scroll', () => { if (!running) target = current = scrollY; }, { passive: true });
    return {
      to(y) { if (!running) current = scrollY; target = clamp(y, 0, max()); run(); },
      lock(v) { locked = v; if (v) { running = false; target = current = scrollY; } }
    };
  })();
  function scrollToEl(el) {
    const y = el.getBoundingClientRect().top + scrollY - (el.id === 'main' ? 0 : 0);
    if (smooth) smooth.to(y);
    else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* ---------------------------------------------------------------- Precarga */
  const loader = $('.loader');
  const counter = $('[data-count]');
  function ready() {
    body.classList.add('is-loaded');
    requestAnimationFrame(() => body.classList.add('is-ready'));
    if (loader) setTimeout(() => loader.classList.add('is-gone'), 1100);
    document.dispatchEvent(new CustomEvent('noba:ready'));
  }
  function runLoader() {
    if (!loader || reduced || store.get('noba-intro') || html.classList.contains('is-entering')) {
      if (loader) loader.classList.add('is-gone');
      ready();
      return;
    }
    store.set('noba-intro', '1');
    const t0 = performance.now();
    const tick = (now) => {
      const p = clamp((now - t0) / 1500);
      if (counter) counter.textContent = Math.round((1 - Math.pow(1 - p, 3)) * 100);
      if (p < 1) requestAnimationFrame(tick); else setTimeout(ready, 200);
    };
    requestAnimationFrame(tick);
  }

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
    const cur = $('.cursor');
    if (!cur || !fineMQ.matches || reduced) return;
    html.classList.add('has-cursor');
    const dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    let x = -100, y = -100, rx = -100, ry = -100;
    let looping = false;
    const loop = () => {
      rx = lerp(rx, x, 0.18); ry = lerp(ry, y, 0.18);
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      if (Math.abs(rx - x) + Math.abs(ry - y) > 0.3) requestAnimationFrame(loop); else looping = false;
    };
    addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`;
      if (!looping) { looping = true; requestAnimationFrame(loop); }
    }, { passive: true });
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const v = e.target.closest('[data-cursor]');
      const h = e.target.closest('a, button, summary, .svc, .chip, label, [data-stage]');
      cur.classList.toggle('is-view', !!v);
      if (v) label.textContent = v.dataset.cursor;
      cur.classList.toggle('is-hover', !!h && !v);
    });
  })();

  /* ---------------------------------------------------------------- Magnético */
  if (fineMQ.matches && !reduced) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.25}px, ${(e.clientY - (r.top + r.height / 2)) * 0.35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ----------------------------------------------------------------- Revelados */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  function observeReveals(root = document) {
    $$('[data-reveal]', root).forEach((el) => {
      const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
      const idx = sibs.indexOf(el);
      if (idx > 0) el.style.setProperty('--d', `${Math.min(idx, 5) * 0.08}s`);
      io.observe(el);
    });
  }
  observeReveals();
  // El diagrama de las tres áreas se junta al entrar en pantalla
  $$('[data-venn]').forEach((el) => io.observe(el));

  /* -------------------------------------------- Textos que se iluminan con el scroll */
  const wordBlocks = $$('[data-words]').map((el) => {
    const keys = (el.dataset.keys || '').split('|');
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(/\s+/).forEach((w, i, arr) => {
      const s = document.createElement('span');
      s.className = 'w' + (keys.includes(w) ? ' is-key' : '');
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      el.appendChild(s);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return { el, words: $$('.w', el) };
  });

  $$('[data-split]').forEach((el) => {
    const t = el.textContent; el.textContent = '';
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', t);
    [...t].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.style.setProperty('--i', i); s.textContent = c; s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    });
    io.observe(el);
  });

  /* ---------------------------------------------------- Vista previa servicios */
  (() => {
    const list = $('.svc-list'), pv = $('.svc-preview');
    if (!list || !pv || !fineMQ.matches) return;
    const cards = $$('.pv', pv);
    let x = 0, y = 0, px = 0, py = 0, on = false;
    list.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; });
    $$('.svc', list).forEach((row) => row.addEventListener('pointerenter', (e) => {
      if (!on) { px = x = e.clientX; py = y = e.clientY; }
      on = true; pv.classList.add('is-on');
      cards.forEach(c => c.classList.toggle('is-on', c.classList.contains('pv--' + row.dataset.preview)));
    }));
    list.addEventListener('pointerleave', () => { on = false; pv.classList.remove('is-on'); });
    let looping = false;
    const loop = () => {
      if (!on) { looping = false; return; }
      px = lerp(px, x, reduced ? 1 : 0.14); py = lerp(py, y, reduced ? 1 : 0.14);
      pv.style.left = px + 'px'; pv.style.top = py + 'px';
      pv.style.rotate = (reduced ? 0 : clamp((x - px) * 0.08, -12, 12)) + 'deg';
      requestAnimationFrame(loop);
    };
    list.addEventListener('pointerover', () => { if (on && !looping) { looping = true; requestAnimationFrame(loop); } });
  })();

  /* ---------------------------------------------- Todo lo que depende del scroll */
  const nav = $('.nav');
  const progress = $('.progress');
  const marquee = $('.marquee__track');
  const proc = $('.process');
  const procSticky = proc ? $('.process__sticky', proc) : null;
  const track = proc ? $('.process__track', proc) : null;
  const procBar = proc ? $('.process__bar', proc) : null;
  const footerWord = $('.footer__word');
  const trio = $('[data-trio]');
  const themed = $$('[data-theme]').filter(el => el !== nav);
  const navLinks = $$('.nav__links a').filter(a => a.hash);
  let lastY = scrollY, mVel = 0, procDist = 0, vh = innerHeight;

  function layout() {
    vh = innerHeight;
    if (proc && track && procSticky) {
      if (desktopMQ.matches) {
        procDist = Math.max(0, track.scrollWidth - innerWidth);
        proc.style.height = (procSticky.offsetHeight + procDist) + 'px';
      } else { procDist = 0; proc.style.height = ''; track.style.transform = ''; }
    }
    onScroll();
  }

  // Primero se leen todas las medidas y después se escribe: así el navegador
  // no tiene que recalcular el diseño varias veces en cada fotograma.
  function onScroll() {
    /* --- Lectura --- */
    const y = scrollY;
    const dy = y - lastY; lastY = y;
    const docH = document.documentElement.scrollHeight - vh;
    let underTheme = 'dark', current = null;
    if (nav) {
      const under = themed.find(el => { const r = el.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
      if (under) underTheme = under.dataset.theme;
      navLinks.forEach(a => {
        if (a.pathname !== location.pathname) return;
        const sec = document.getElementById(a.hash.slice(1)); if (!sec) return;
        const r = sec.getBoundingClientRect();
        if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) current = a;
      });
    }
    const words = wordBlocks.map(({ el, words: w }) => {
      const r = el.getBoundingClientRect();
      const p = reduced ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      return Math.round(p * w.length);
    });
    const procP = (proc && track && procDist > 0) ? clamp(-proc.getBoundingClientRect().top / procDist) : null;
    const trioT = trio ? (reduced ? 1 : clamp((vh - trio.getBoundingClientRect().top) / (vh * 0.8))) : null;
    let footP = null;
    if (footerWord) { const r = footerWord.getBoundingClientRect(); footP = reduced ? 1 : clamp((vh - r.top) / (r.height * 1.1)); }

    /* --- Escritura --- */
    if (progress) progress.style.transform = `scaleX(${docH > 0 ? y / docH : 0})`;
    mVel += dy * 0.06;
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 20);
      if (!body.classList.contains('menu-open')) {
        if (dy > 4 && y > 240) nav.classList.add('is-hidden');
        else if (dy < -4) nav.classList.remove('is-hidden');
      }
      if (nav.dataset.theme !== underTheme) nav.dataset.theme = underTheme;
      navLinks.forEach(a => a.classList.toggle('is-current', a === current));
    }
    wordBlocks.forEach(({ words: w }, k) => {
      const n = words[k];
      for (let i = 0; i < w.length; i++) w[i].classList.toggle('is-on', i < n);
    });
    if (procP !== null) {
      track.style.transform = `translate3d(${-procP * procDist}px,0,0)`;
      if (procBar) procBar.style.setProperty('--p', procP.toFixed(4));
    }
    if (trioT !== null) trio.style.setProperty('--t', trioT.toFixed(3));
    if (footP !== null) footerWord.style.setProperty('--p', footP.toFixed(4));
  }

  let ticking = false;
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); }
  }, { passive: true });
  addEventListener('resize', layout);
  desktopMQ.addEventListener('change', layout);
  addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  // Marquesina con la inercia del scroll
  (() => {
    if (!marquee) return;
    if (reduced) return;
    let last = 0, visible = false, pos = 0, half = 0, looping = false;
    const measure = () => { half = marquee.scrollWidth / 2; };
    measure();
    addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    const loop = (now) => {
      if (!visible || document.hidden) { looping = false; return; }
      const dt = last ? Math.min(64, now - last) : 16; last = now;
      mVel *= 0.9;
      pos -= (0.06 + Math.abs(mVel) * 0.02) * dt * (mVel < -0.5 ? -1 : 1);
      if (half > 0) { if (pos <= -half) pos += half; if (pos > 0) pos -= half; }
      marquee.style.transform = `translate3d(${pos}px,0,0)`;
      requestAnimationFrame(loop);
    };
    const kick = () => { if (visible && !looping && !document.hidden) { looping = true; last = 0; requestAnimationFrame(loop); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(marquee);
    document.addEventListener('visibilitychange', kick);
  })();

  // Piezas de la cabecera de "Sobre Noba" que siguen al ratón
  (() => {
    const art = $('.ahero__art');
    if (!art || reduced || !fineMQ.matches) return;
    addEventListener('pointermove', (e) => {
      art.style.setProperty('--mx', ((e.clientX / innerWidth) - 0.5).toFixed(3));
      art.style.setProperty('--my', ((e.clientY / innerHeight) - 0.5).toFixed(3));
    }, { passive: true });
  })();

  /* -------------------------------------------------------------- Menú móvil */
  (() => {
    const btn = $('.nav__burger'), menu = $('#menu');
    if (!btn || !menu) return;
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? T('Cerrar menú', 'Close menu') : T('Abrir menú', 'Open menu'));
      menu.hidden = !open;
      body.classList.toggle('menu-open', open);
      body.style.overflow = open ? 'hidden' : '';
      if (smooth) smooth.lock(open);
      if (open && nav) nav.classList.remove('is-hidden');
    };
    btn.addEventListener('click', () => set(menu.hidden));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
    desktopMQ.addEventListener('change', () => set(false));
  })();

  /* ------------------------------------------------------------- Reloj y arriba */
  (() => {
    const el = $('[data-clock]');
    if (el) {
      const f = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
      const tick = () => { el.textContent = f.format(new Date()); };
      tick(); setInterval(tick, 15000);
    }
    const top = $('.totop');
    if (top) top.addEventListener('click', () => { if (smooth) smooth.to(0); else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); });
  })();

  /* -------------------------------------------------------- Datos de contacto */
  (() => {
    const email = (CONFIG.email || '').trim();
    const wa = (CONFIG.whatsapp || '').replace(/\D/g, '');
    const booking = (CONFIG.bookingUrl || '').trim();
    const hide = (a, cls) => { (a.closest(cls) || a).hidden = true; };
    $$('[data-mail]').forEach((a) => {
      if (!email) return hide(a, '.contact__link');
      a.href = 'mailto:' + email;
      $$('[data-mail-text]', a).forEach(s => { s.textContent = email; });
    });
    $$('[data-whatsapp]').forEach((a) => {
      if (!wa) return hide(a, '.contact__link');
      a.href = `https://wa.me/${wa}?text=${encodeURIComponent(T('Hola Noba, me gustaría pedir información para un proyecto.', 'Hi Noba, I would like some information about a project.'))}`;
    });
    $$('[data-booking]').forEach((a) => {
      if (booking) { a.href = booking; return; }
      // Sin calendario configurado: el botón lleva al formulario de contacto
      a.removeAttribute('target');
      a.href = $('#contacto') ? '#contacto' : (document.querySelector('.nav__cta') || {}).href || '#';
      if (a.closest('.footer__col')) a.hidden = true;
    });
  })();

  /* ------------------------------------------------------- Envío de formularios */
  // Envía un formulario. Protegido contra bots (campo trampa), envíos dobles,
  // falta de conexión y esperas infinitas.
  let sending = false;
  async function sendForm(fields, subject, form) {
    const key = (CONFIG.web3formsKey || '').trim();
    const email = (CONFIG.email || '').trim();
    const trap = form && form.querySelector('[name="botcheck"]');
    if (trap && trap.checked) return 'sent'; // un robot ha marcado el campo oculto: no se envía nada
    if (sending) throw new Error('busy');
    // Textos limpios y con longitud máxima
    const clean = {};
    Object.entries(fields).forEach(([k, v]) => { clean[k] = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, 5000); });
    subject = String(subject).replace(/[\r\n]+/g, ' ').slice(0, 150);
    if (key) {
      if (navigator.onLine === false) { const er = new Error('offline'); er.offline = true; throw er; }
      sending = true;
      const ctrl = 'AbortController' in window ? new AbortController() : null;
      const timer = setTimeout(() => ctrl && ctrl.abort(), 20000);
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: key, subject, from_name: 'Web de Noba', botcheck: '', ...clean }),
          signal: ctrl ? ctrl.signal : undefined,
          referrerPolicy: 'strict-origin-when-cross-origin'
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) throw new Error(data.message || 'Error');
        return 'sent';
      } finally { clearTimeout(timer); sending = false; }
    }
    if (email) {
      const text = Object.entries(clean).map(([k, v]) => `${k}: ${v}`).join('\n').slice(0, 1800);
      location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      return 'mailto';
    }
    console.warn('Noba: añade web3formsKey o email en config.json para recibir los formularios.');
    return 'demo';
  }

  function validate(form) {
    let ok = true;
    $$('.field', form).forEach(f => f.classList.remove('is-error'));
    $$('[required]', form).forEach((inp) => {
      const bad = inp.type === 'checkbox' ? !inp.checked : !inp.value.trim() || (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(inp.value));
      if (bad) { ok = false; const f = inp.closest('.field'); if (f) f.classList.add('is-error'); }
    });
    return ok;
  }

  $$('.form__chips').forEach((set) => {
    $$('.chip', set).forEach(c => c.addEventListener('click', () => c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'))));
  });
  // Los botones de los planes rellenan "¿Qué necesitas?"
  $$('[data-type]').forEach(a => a.addEventListener('click', () => {
    $$('.form__chips .chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.chip === a.dataset.type)));
  }));

  const contactForm = $('form[data-form="contacto"]');
  if (contactForm) {
    const status = $('.form__status', contactForm);
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate(contactForm)) {
        status.className = 'form__status is-error';
        status.textContent = T('Revisa los campos marcados y acepta la política de privacidad.', 'Check the highlighted fields and accept the privacy policy.');
        return;
      }
      const d = new FormData(contactForm);
      const chips = $$('.chip[aria-pressed="true"]', contactForm).map(c => c.dataset.chip).join(', ') || '-';
      const nombre = String(d.get('nombre')).trim();
      const btn = $('[type="submit"]', contactForm);
      if (btn.disabled) return;
      btn.disabled = true;
      status.className = 'form__status';
      status.textContent = T('Enviando…', 'Sending…');
      try {
        const how = await sendForm({ name: nombre, email: d.get('email'), replyto: d.get('email'), negocio: d.get('negocio') || '-', necesita: chips, mensaje: d.get('mensaje'), idioma: lang }, T('Nuevo contacto · ', 'New contact · ') + nombre, contactForm);
        status.className = 'form__status is-ok';
        status.textContent = how === 'mailto'
          ? T(`¡Gracias, ${nombre}! Se ha abierto tu correo con el mensaje preparado.`, `Thanks, ${nombre}! Your email app has opened with the message ready.`)
          : T(`¡Gracias, ${nombre}! Te responderemos muy pronto.`, `Thanks, ${nombre}! We'll get back to you very soon.`);
        contactForm.reset();
        $$('.chip', contactForm).forEach(c => c.setAttribute('aria-pressed', 'false'));
      } catch (err) {
        status.className = 'form__status is-error';
        status.textContent = err && err.offline
          ? T('Parece que no tienes conexión. Revísala y vuelve a intentarlo.', 'You seem to be offline. Check your connection and try again.')
          : T('No se ha podido enviar. Inténtalo de nuevo o escríbenos por WhatsApp.', 'It could not be sent. Please try again or message us on WhatsApp.');
      }
      btn.disabled = false;
    });
  }

  /* ------------------------------------------------------- Recomendador rápido */
  (() => {
    const box = $('[data-finder]');
    if (!box) return;
    const data = JSON.parse($('[data-finder-data]', box).textContent);
    const stage = $('.finder__stage', box);
    const bar = $('.finder__progress span', box);
    const back = $('[data-finder-back]', box);
    const count = $('[data-finder-count]', box);
    const tpl = $('[data-finder-result]', box);
    const total = data.questions.length;
    let i = 0;
    const answers = [];

    function render() {
      bar.style.width = (i / total * 100) + '%';
      back.hidden = i === 0;
      if (i >= total) return result();
      const q = data.questions[i];
      count.textContent = data.counter.replace('{n}', i + 1).replace('{total}', total);
      stage.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'slide-in';
      const h = document.createElement('h3');
      h.className = 'finder__q'; h.textContent = q.q; h.tabIndex = -1;
      const opts = document.createElement('div');
      opts.className = 'finder__opts';
      q.options.forEach((o, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt' + (answers[i] === k ? ' is-picked' : '');
        b.innerHTML = `<span class="opt__k">${String.fromCharCode(65 + k)}</span><span></span>`;
        b.lastChild.textContent = o.label;
        b.addEventListener('click', () => {
          answers[i] = k;
          $$('.opt', opts).forEach(x => x.classList.toggle('is-picked', x === b));
          setTimeout(() => { i++; render(); }, reduced ? 0 : 320);
        });
        opts.appendChild(b);
      });
      wrap.append(h, opts);
      stage.appendChild(wrap);
      if (box.dataset.started) h.focus({ preventScroll: true });
      box.dataset.started = '1';
    }

    function result() {
      const score = {};
      data.questions.forEach((q, k) => {
        const o = q.options[answers[k]];
        if (o) Object.entries(o.score).forEach(([key, v]) => { score[key] = (score[key] || 0) + v; });
      });
      const order = ['sinergia', 'corporativa', 'landing', 'tienda', 'app', 'pack', 'video', 'marketing'];
      const best = order.reduce((a, b) => ((score[b] || 0) > (score[a] || 0) ? b : a), order[0]);
      const r = data.results[best];
      count.textContent = '';
      stage.innerHTML = '';
      const node = tpl.content.cloneNode(true);
      $('[data-rec-title]', node).textContent = r.title;
      $('[data-rec-desc]', node).textContent = r.desc;
      const ul = $('[data-rec-list]', node);
      r.list.forEach(t => { const li = document.createElement('li'); li.innerHTML = '<svg aria-hidden="true"><use href="#check"/></svg><span></span>'; li.lastChild.textContent = t; ul.appendChild(li); });
      const link = $('[data-rec-link]', node);
      const sector = data.questions[0].options[answers[0]];
      link.href = link.getAttribute('href') + `?rec=${best}&sector=${sector ? sector.value : ''}`;
      $('[data-finder-restart]', node).addEventListener('click', () => { i = 0; answers.length = 0; render(); });
      const wrap = document.createElement('div'); wrap.className = 'slide-in'; wrap.appendChild(node);
      stage.appendChild(wrap);
      bar.style.width = '100%';
    }

    back.addEventListener('click', () => { if (i > 0) { i--; render(); } });
    render();
  })();

  /* Utilidades para otras páginas (cuestionario completo) */
  window.Noba = { lang, T, config: CONFIG, sendForm, validate, observeReveals, scrollToEl, reduced: () => reduced };

  reduceMQ.addEventListener('change', () => { reduced = reduceMQ.matches; onScroll(); });

  enterPage();
  layout();
  runLoader();
})();
