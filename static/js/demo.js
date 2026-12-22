/* Interacciones de las plantillas de sector (pestañas, selección, formularios de ejemplo). */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];


  /* ------------------------------------------------------------------
     Modo vista previa: el configurador de "Tu proyecto" carga esta
     plantilla dentro del portátil y del móvil y le pasa nombre, color,
     letra, fondo y secciones (por la URL y luego con postMessage).
     ------------------------------------------------------------------ */
  const params = new URLSearchParams(location.search);
  if (params.has('preview')) {
    const root = document.documentElement, body = document.body;
    root.classList.add('is-preview');
    // Botón fijo para volver a la propuesta en la web de Noba
    const badge = $('.noba-badge');
    // Solo se acepta una dirección de esta misma web (evita redirigir a sitios externos)
    let back = '';
    try {
      const raw = params.get('back') || '';
      const u = new URL(raw, location.origin);
      if (/^\/(?![\/\\])/.test(raw) && u.origin === location.origin) back = u.pathname + u.search + u.hash;
    } catch (e) { back = ''; }
    if (badge && back) {
      badge.href = back;
      badge.classList.add('noba-badge--back');
      badge.setAttribute('aria-label', 'Volver a Noba');
      const txt = $('span', badge);
      if (txt) txt.innerHTML = '<b>Tu plantilla personalizada · </b>Volver a Noba';
    }
    const FONTS = {
      moderna: ['Manrope:wght@500;700;800', "'Manrope', sans-serif"],
      elegante: ['Cormorant+Garamond:ital,wght@0,500;0,600;1,500', "'Cormorant Garamond', serif"],
      fuerte: ['Unbounded:wght@700;900', "'Unbounded', sans-serif"]
    };
    const PALETTE = {
      oscuro: { '--bg': '#0B0B0D', '--bg2': '#151518', '--fg': '#F5F5F5', '--mut': '#A3A3A3', '--line': '#2A2A2E' },
      claro: { '--bg': '#FFFFFF', '--bg2': '#F5F5F5', '--fg': '#111111', '--mut': '#666666', '--line': '#E5E5E5' }
    };
    const bg = getComputedStyle(body).getPropertyValue('--bg').trim() || '#ffffff';
    const n = parseInt(bg.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
    const isDark = ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) < 110;
    const brands = $$('[data-brand]').map(el => ({ el, html: el.innerHTML }));
    const fieldEls = $$('[data-field]').map(el => ({ el, key: el.dataset.field, html: el.innerHTML }));
    const lists = $$('[data-list]').map(el => ({ el, key: el.dataset.list, html: el.innerHTML }));
    const works = $$('[data-work]').map(el => ({ el, html: el.innerHTML }));
    const loaded = new Set();
    // Limpia lo que llega por la URL: solo textos cortos, colores #RRGGBB y valores conocidos
    const str = (v, max = 120) => (typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max) : '');
    const clean = (c) => {
      if (!c || typeof c !== 'object' || Array.isArray(c)) return {};
      const out = {
        name: str(c.name, 60),
        accent: /^#[0-9a-f]{6}$/i.test(c.accent || '') ? c.accent : '',
        font: Object.prototype.hasOwnProperty.call(FONTS, c.font) ? c.font : '',
        mode: c.mode === 'oscuro' || c.mode === 'claro' ? c.mode : '',
        plain: c.plain === true,
        sections: Array.isArray(c.sections) ? c.sections.filter(x => typeof x === 'string' && /^[a-z]{2,20}$/.test(x)).slice(0, 12) : [],
        fields: {}, lists: {},
      };
      if (c.fields && typeof c.fields === 'object') {
        Object.keys(c.fields).slice(0, 20).forEach((k) => { if (/^[a-z-]{2,20}$/.test(k)) { const v = str(c.fields[k], 220); if (v) out.fields[k] = v; } });
      }
      if (c.lists && typeof c.lists === 'object' && Array.isArray(c.lists.servicios)) {
        out.lists.servicios = c.lists.servicios.map(x => str(x, 60)).filter(Boolean).slice(0, 8);
      }
      return out;
    };
    const apply = (raw = {}) => {
      const c = clean(raw);
      brands.forEach(({ el, html }) => { if (c.name) el.textContent = c.name; else el.innerHTML = html; });
      if (c.accent) body.style.setProperty('--ac', c.accent); else body.style.removeProperty('--ac');
      // Textos del cliente (frase, actividad, ciudad, llamada a la acción…)
      const F = c.fields || {};
      fieldEls.forEach(({ el, key, html }) => { if (F[key]) el.textContent = F[key]; else el.innerHTML = html; });
      lists.forEach(({ el, key, html }) => {
        const items = (c.lists || {})[key];
        el.innerHTML = html;
        if (!items || !items.length) return;
        const tpl = el.firstElementChild;
        el.innerHTML = '';
        items.slice(0, 8).forEach((txt) => {
          const li = tpl.cloneNode(true);
          const h = li.querySelector('h3, h4, b') || li;
          h.textContent = txt;
          el.appendChild(li);
        });
      });
      works.forEach(({ el, html }, i) => { el.textContent = c.name ? `Proyecto ${String(i + 1).padStart(2, '0')}` : ''; if (!c.name) el.innerHTML = html; });
      body.classList.toggle('is-plain', !!c.plain);
      if (c.font && FONTS[c.font]) {
        if (!loaded.has(c.font)) {
          const l = document.createElement('link'); l.rel = 'stylesheet';
          l.href = `https://fonts.googleapis.com/css2?family=${FONTS[c.font][0]}&display=swap`;
          document.head.appendChild(l); loaded.add(c.font);
        }
        body.style.setProperty('--fd', FONTS[c.font][1]);
      } else body.style.removeProperty('--fd');
      const P = c.mode && (c.mode === 'oscuro') !== isDark ? PALETTE[c.mode] : null;
      ['--bg', '--bg2', '--fg', '--mut', '--line'].forEach(k => (P ? body.style.setProperty(k, P[k]) : body.style.removeProperty(k)));
      const secs = c.sections || [];
      $$('[data-sec]').forEach(el => { el.hidden = secs.length > 0 && !secs.includes(el.dataset.sec); });
      $$('.d-links a').forEach(a => { const tg = a.hash && document.querySelector(a.hash); a.hidden = !!(tg && tg.hidden); });
      dispatchEvent(new Event('resize'));
    };
    let first = {};
    try { first = JSON.parse(params.get('cfg') || '{}'); } catch (e) { first = {}; }
    apply(first);
    addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.type === 'noba-preview') apply(e.data.cfg); });
    // Dentro de la vista previa no se sale a otras páginas
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      const href = a && a.getAttribute('href');
      if (href && !href.startsWith('#') && !a.classList.contains('noba-badge')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  // Navegación: fondo al hacer scroll, ocultar al bajar y menú móvil
  const nav = $('.d-nav');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 20);
      if (!nav.classList.contains('is-open')) {
        if (y - lastY > 4 && y > 300) nav.classList.add('is-hidden');
        else if (y - lastY < -4) nav.classList.remove('is-hidden');
      }
    }
    lastY = y;
  }, { passive: true });
  const burger = $('.d-burger');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
    });
    $$('.d-links a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }));
  }

  // Pestañas
  $$('[data-tabs]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
    }));
  });

  // Grupos de selección única
  $$('[data-pick-group]').forEach((g) => {
    $$('[data-pick]', g).forEach((b) => b.addEventListener('click', () => {
      $$('[data-pick]', g).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  });

  // Contador de personas
  $$('[data-stepper]').forEach((s) => {
    const out = $('output', s);
    let v = parseInt(out.textContent, 10) || 2;
    const set = (n) => { v = Math.max(1, Math.min(20, n)); out.textContent = v; };
    $('[data-dec]', s).addEventListener('click', () => set(v - 1));
    $('[data-inc]', s).addEventListener('click', () => set(v + 1));
  });

  // Barra de superficie
  $$('[data-range]').forEach((r) => {
    const inp = $('input', r), out = $('output', r);
    const upd = () => { out.textContent = inp.value + ' m²'; };
    inp.addEventListener('input', upd); upd();
  });

  // Antes y después
  $$('[data-ba]').forEach((ba) => {
    const inp = $('input', ba);
    const upd = () => ba.style.setProperty('--p', inp.value + '%');
    inp.addEventListener('input', upd); upd();
  });

  // Avisos: es una demo
  const toast = document.createElement('div');
  toast.className = 'd-toast'; toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let tt;
  const say = (msg) => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('is-on'), 3200); };
  $$('[data-demo-form]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    say('Esto es una plantilla de ejemplo: en tu web, esta reserva te llegaría al momento.');
  }));
  $$('[data-demo-toast]').forEach((b) => b.addEventListener('click', () => say('Plantilla de ejemplo: aquí se abriría la compra.')));

  // Medidor de la obra (Hábitat)
  const pin = $('[data-pin]');
  const marks = $$('.h-meter span');
  if (pin && marks.length) {
    addEventListener('scroll', () => {
      const r = pin.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (pin.offsetHeight - innerHeight)));
      const n = Math.min(marks.length - 1, Math.floor(p * marks.length));
      marks.forEach((m, i) => m.classList.toggle('is-on', i <= n));
    }, { passive: true });
  }
})();
