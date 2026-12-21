/* ==========================================================================
   Noba — Página de Marketing: ciclo del método y plan de ejemplo
   ========================================================================== */
(() => {
  'use strict';
  const lang = document.documentElement.lang || 'es';
  const T = (es, en) => (lang === 'es' ? es : en);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------------------------------- Ciclo del método */
  const lp = document.querySelector('[data-loop]');
  if (lp) {
    const nodes = [...lp.querySelectorAll('[data-loop-i]')];
    const infos = [...lp.querySelectorAll('[data-loop-info]')];
    const prog = lp.querySelector('[data-loop-prog]');
    const C = 2 * Math.PI * 170;
    prog.style.strokeDasharray = C;
    let cur = 0, timer = null, seen = false;
    const set = (i) => {
      cur = i;
      nodes.forEach((n, k) => { n.setAttribute('aria-pressed', String(k === i)); n.classList.toggle('is-past', k < i); });
      infos.forEach((n, k) => n.classList.toggle('is-on', k === i));
      prog.style.strokeDashoffset = C * (1 - (i + 1) / nodes.length);
    };
    const auto = () => { clearInterval(timer); if (!reduced) timer = setInterval(() => set((cur + 1) % nodes.length), 2600); };
    nodes.forEach((n, i) => n.addEventListener('click', () => { set(i); auto(); }));
    set(0);
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; auto(); } else if (!e.isIntersecting) { clearInterval(timer); seen = false; } }).observe(lp);
  }

  /* ----------------------------------------------------- Plan de ejemplo */
  const pl = document.querySelector('[data-planner]');
  if (!pl) return;
  const TYPES = {
    reel: { l: 'Reel', c: 'g' },
    carrusel: { l: T('Carrusel', 'Carousel'), c: 'b' },
    historia: { l: T('Historia', 'Story'), c: 'c' },
    anuncio: { l: T('Anuncio', 'Ad'), c: 'k' },
    directo: { l: T('Directo', 'Live'), c: 'o' },
    google: { l: 'Google', c: 'w' },
    email: { l: 'Email', c: 'w' },
  };
  // Semana tipo de cada objetivo: [día (0=lunes), tipo]
  const PLANS = {
    local: {
      week: [[0, 'carrusel'], [1, 'historia'], [2, 'reel'], [3, 'google'], [4, 'reel'], [5, 'historia'], [3, 'historia']],
      boost: [[2, 'anuncio']],
      ch: ['Instagram', 'Facebook', T('Ficha de Google', 'Google profile')],
      kpi: [T('Llamadas y mensajes', 'Calls and messages'), T('Cómo llegar desde Google', 'Directions requests on Google'), T('Alcance en tu zona', 'Reach in your area'), T('Reseñas nuevas', 'New reviews')],
    },
    ventas: {
      week: [[0, 'reel'], [1, 'carrusel'], [2, 'historia'], [3, 'reel'], [4, 'carrusel'], [5, 'historia'], [6, 'email']],
      boost: [[0, 'anuncio'], [4, 'anuncio']],
      ch: ['Instagram', 'TikTok', 'Meta Ads', 'Email'],
      kpi: [T('Visitas a la tienda', 'Shop visits'), T('Ventas y valor medio', 'Sales and average order'), T('Coste por venta', 'Cost per sale'), T('Clientes que repiten', 'Returning customers')],
    },
    evento: {
      week: [[0, 'historia'], [1, 'reel'], [2, 'carrusel'], [3, 'historia'], [4, 'reel'], [5, 'directo'], [6, 'reel']],
      boost: [[3, 'anuncio']],
      ch: ['Instagram', 'TikTok', T('Historias', 'Stories')],
      kpi: [T('Reservas y entradas', 'Bookings and tickets'), T('Asistencia', 'Attendance'), T('Visualizaciones de reels', 'Reel views'), T('Menciones y etiquetas', 'Mentions and tags')],
    },
    marca: {
      week: [[0, 'reel'], [1, 'historia'], [2, 'carrusel'], [3, 'reel'], [4, 'historia'], [6, 'reel']],
      boost: [[1, 'anuncio']],
      ch: ['Instagram', 'TikTok', 'LinkedIn', 'YouTube'],
      kpi: [T('Alcance e impresiones', 'Reach and impressions'), T('Nuevos seguidores', 'New followers'), T('Interacción', 'Engagement'), T('Búsquedas de tu marca', 'Branded searches')],
    },
  };
  const DAYS = lang === 'es' ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const cal = pl.querySelector('[data-cal]');
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function render(goal) {
    const P = PLANS[goal];
    let h = '<div class="cal__row cal__row--head"><span></span>' + DAYS.map(d => `<span>${d}</span>`).join('') + '</div>';
    for (let w = 0; w < 4; w++) {
      h += `<div class="cal__row"><span class="cal__w">${T('Sem.', 'Wk')} ${w + 1}</span>`;
      for (let d = 0; d < 7; d++) {
        const items = P.week.filter(([dd], i) => dd === d && (w + i) % 5 !== 4).map(x => x[1]);
        if (w >= 1) P.boost.filter(([dd]) => dd === d).forEach(x => items.push(x[1]));
        h += '<span class="cal__d">' + items.map((k, i) => `<i class="post post--${TYPES[k].c}" style="--i:${w * 7 + d + i}">${esc(TYPES[k].l)}</i>`).join('') + '</span>';
      }
      h += '</div>';
    }
    cal.innerHTML = h;
    pl.querySelector('[data-plan-ch]').innerHTML = P.ch.map(c => `<li>${esc(c)}</li>`).join('');
    pl.querySelector('[data-plan-kpi]').innerHTML = P.kpi.map(c => `<li>${esc(c)}</li>`).join('');
    const used = [...new Set([...P.week, ...P.boost].map(x => x[1]))];
    pl.querySelector('[data-plan-legend]').innerHTML = used.map(k => `<li><i class="post post--${TYPES[k].c}">${esc(TYPES[k].l)}</i></li>`).join('');
  }
  pl.querySelectorAll('[data-goal]').forEach(b => b.addEventListener('click', () => {
    pl.querySelectorAll('[data-goal]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render(b.dataset.goal);
  }));
  render('local');
})();
