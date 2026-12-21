/* Interacciones de las plantillas de sector (pestañas, selección, formularios de ejemplo). */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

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
