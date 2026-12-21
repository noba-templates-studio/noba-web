/* ==========================================================================
   Noba — "Tu proyecto": cuestionario completo, recomendación y configurador
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lang = document.documentElement.lang || 'es';
  const T = (es, en) => (lang === 'es' ? es : en);

  const box = $('[data-wizard]');
  if (!box) return;
  const DATA = JSON.parse($('[data-wizard-data]', box).textContent);
  const RESULTS = JSON.parse($('[data-wizard-results]', box).textContent);
  const steps = DATA.steps;
  const ui = DATA.ui;
  const form = $('[data-wizard-form]', box);
  const rail = $('[data-wizard-rail]', box);
  const count = $('[data-wizard-count]', box);
  const bar = $('.wizard__progress span', box);
  const err = $('[data-wizard-error]', box);
  const btnBack = $('[data-wizard-back]', box);
  const btnNext = $('[data-wizard-next]', box);
  const answers = {};
  let step = 0;

  // Datos que llegan del recomendador rápido
  const params = new URLSearchParams(location.search);
  const quickRec = params.get('rec');
  const sectorMap = { hosteleria: 'hosteleria', comercio: 'comercio', salud: 'salud', oficios: 'reformas', servicios: 'servicios', otro: 'otro' };
  if (sectorMap[params.get('sector')]) answers.sector = sectorMap[params.get('sector')];

  const optLabel = (fieldId, v) => {
    for (const s of steps) for (const f of s.fields) if (f.id === fieldId && f.options) {
      const o = f.options.find(x => x.v === v); if (o) return o.l;
    }
    return v;
  };

  rail.innerHTML = steps.map((s, i) => `<li data-i="${i}"><i>${i + 1}</i>${esc(s.title)}</li>`).join('');

  function renderStep() {
    const s = steps[step];
    count.textContent = ui.step.replace('{n}', step + 1).replace('{total}', steps.length);
    bar.style.width = (step / steps.length * 100) + '%';
    $$('li', rail).forEach((li, i) => { li.classList.toggle('is-done', i < step); li.classList.toggle('is-current', i === step); });
    btnBack.hidden = step === 0;
    $('span', btnNext).textContent = step === steps.length - 1 ? ui.finish : ui.next;
    err.textContent = '';
    let h = `<div class="slide-in"><h2 class="wizard__title" tabindex="-1">${esc(s.title)}</h2><p class="wizard__intro">${esc(s.intro)}</p>`;
    s.fields.forEach((f) => {
      const req = f.required ? '<span class="wq__req" aria-hidden="true">*</span>' : '';
      if (f.type === 'text') {
        h += `<div class="wq" data-q="${f.id}"><label class="wq__label" for="w-${f.id}">${esc(f.label)}${req}</label><input class="wq__text" id="w-${f.id}" type="text" placeholder="${esc(f.placeholder || '')}" value="${esc(answers[f.id] || '')}" ${f.required ? 'required aria-required="true"' : ''}></div>`;
      } else if (f.type === 'color') {
        const cur = answers[f.id] || '';
        h += `<fieldset class="wq" data-q="${f.id}"><legend>${esc(f.label)}</legend><div class="wq__swatches">` +
          f.options.map(c => `<button type="button" class="swatch" style="--c:${c}" data-v="${c}" aria-pressed="${cur === c}" aria-label="${esc(f.label)} ${c}"></button>`).join('') +
          `<label class="swatch swatch--custom" aria-label="${esc(ui.custom)}"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#22C55E'}"></label></div></fieldset>`;
      } else {
        const cur = answers[f.id] || (f.type === 'multi' ? [] : '');
        h += `<fieldset class="wq" data-q="${f.id}" data-type="${f.type}"><legend>${esc(f.label)}${req}</legend><div class="wq__opts">` +
          f.options.map(o => `<button type="button" class="wopt" data-v="${esc(o.v)}" aria-pressed="${f.type === 'multi' ? cur.includes(o.v) : cur === o.v}">${esc(o.l)}</button>`).join('') + '</div></fieldset>';
      }
    });
    form.innerHTML = h + '</div>';

    // Eventos de este paso
    s.fields.forEach((f) => {
      const q = $(`[data-q="${f.id}"]`, form);
      if (f.type === 'text') {
        $('input', q).addEventListener('input', (e) => { answers[f.id] = e.target.value; q.classList.remove('is-error'); });
      } else if (f.type === 'color') {
        $$('.swatch[data-v]', q).forEach(b => b.addEventListener('click', () => {
          answers[f.id] = b.dataset.v;
          $$('.swatch[data-v]', q).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        }));
        $('input[type="color"]', q).addEventListener('input', (e) => {
          answers[f.id] = e.target.value;
          $$('.swatch[data-v]', q).forEach(x => x.setAttribute('aria-pressed', 'false'));
        });
      } else {
        $$('.wopt', q).forEach(b => b.addEventListener('click', () => {
          q.classList.remove('is-error');
          if (f.type === 'multi') {
            const set = new Set(answers[f.id] || []);
            set.has(b.dataset.v) ? set.delete(b.dataset.v) : set.add(b.dataset.v);
            answers[f.id] = [...set];
            b.setAttribute('aria-pressed', String(set.has(b.dataset.v)));
          } else {
            answers[f.id] = b.dataset.v;
            $$('.wopt', q).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          }
        }));
      }
    });
  }

  function validStep() {
    let ok = true;
    steps[step].fields.forEach((f) => {
      if (!f.required) return;
      const v = answers[f.id];
      const empty = Array.isArray(v) ? v.length === 0 : !String(v || '').trim();
      if (empty) { ok = false; const q = $(`[data-q="${f.id}"]`, form); if (q) q.classList.add('is-error'); }
    });
    err.textContent = ok ? '' : ui.required;
    return ok;
  }

  function go(n) {
    step = n;
    renderStep();
    const top = box.getBoundingClientRect().top + scrollY - 100;
    if (Math.abs(top - scrollY) > 200) window.Noba ? window.Noba.scrollToEl(box) : box.scrollIntoView();
    const t = $('.wizard__title', form); if (t) t.focus({ preventScroll: true });
  }

  btnNext.addEventListener('click', () => {
    if (!validStep()) return;
    if (step < steps.length - 1) go(step + 1);
    else finish();
  });
  btnBack.addEventListener('click', () => { if (step > 0) go(step - 1); });

  /* --------------------------------------------------------- Recomendación */
  function recommend() {
    const obj = answers.objetivos || [], fun = answers.funciones || [], sec = answers.secciones || [];
    const wantsApp = fun.includes('app') || obj.includes('gestion');
    const wantsWeb = obj.some(o => ['llamadas', 'reservas', 'trabajos', 'confianza', 'ventas'].includes(o));
    if (wantsApp && wantsWeb) return 'pack';
    if (wantsApp) return 'app';
    if (obj.includes('ventas') || sec.includes('catalogo') || fun.includes('pagos')) return 'tienda';
    if (sec.length <= 3 && (answers.plazo === 'ya' || quickRec === 'landing')) return 'landing';
    if (quickRec && RESULTS[quickRec] && sec.length === 0) return quickRec;
    return 'corporativa';
  }

  /* ------------------------------------------------------------ Configurador */
  const LOOKS = {
    nocta: { bg: '#07060B', fg: '#F4F1FF', mut: '#A9A3BF', card: '#151221', line: '#25212F', ac: '#B06CFF', fd: "'Unbounded', sans-serif", fb: "'Inter', sans-serif", r: '18px', dark: true },
    brasa: { bg: '#1C1511', fg: '#F6EBDD', mut: '#BBA894', card: '#2A2019', line: '#3A2D24', ac: '#E8893B', fd: "'Fraunces', serif", fb: "'Inter', sans-serif", r: '22px', dark: true },
    lumen: { bg: '#F4F8FA', fg: '#0E2230', mut: '#557080', card: '#FFFFFF', line: '#DCE7EC', ac: '#2BA3B8', fd: "'Manrope', sans-serif", fb: "'Inter', sans-serif", r: '28px', dark: false },
    habitat: { bg: '#EDEBE6', fg: '#1B1B1B', mut: '#666159', card: '#F7F6F2', line: '#D3CFC6', ac: '#E2A400', fd: "'Space Grotesk', sans-serif", fb: "'Inter', sans-serif", r: '4px', dark: false },
    atelier: { bg: '#F3E9E2', fg: '#2A1D1A', mut: '#7D6660', card: '#FBF6F2', line: '#E2D3C9', ac: '#B5786A', fd: "'Cormorant Garamond', serif", fb: "'Inter', sans-serif", r: '26px', dark: false },
    noba: { bg: '#FAF4ED', fg: '#0A0A0A', mut: '#5C564E', card: '#FFFFFF', line: '#DDD3C4', ac: '#2563EB', fd: "'Manrope', sans-serif", fb: "'Inter', sans-serif", r: '20px', dark: false }
  };
  const FONTS = { moderna: "'Manrope', sans-serif", elegante: "'Cormorant Garamond', serif", fuerte: "'Unbounded', sans-serif" };
  const SECTOR_LOOK = { hosteleria: 'brasa', ocio: 'nocta', salud: 'lumen', estetica: 'atelier', reformas: 'habitat', comercio: 'noba', servicios: 'noba', otro: 'noba' };
  const STYLE_FONT = { minimal: 'moderna', elegante: 'elegante', atrevido: 'fuerte', calido: 'elegante', tecnico: 'moderna' };
  const HEAD = {
    hosteleria: T('Ven a probar lo nuestro.', 'Come and taste it.'), ocio: T('La noche empieza aquí.', 'The night starts here.'),
    salud: T('Cuidamos de tu salud.', 'We look after your health.'), estetica: T('Tu momento de cuidarte.', 'Your time to unwind.'),
    reformas: T('Tu casa, como la imaginas.', 'Your home, as you imagine it.'), comercio: T('Lo mejor, a un clic.', 'The best, one click away.'),
    servicios: T('Soluciones claras para tu día a día.', 'Clear solutions for every day.'), otro: T('Lo hacemos fácil.', 'We make it easy.')
  };
  const SEC_DESC = {
    servicios: T('Todo lo que ofrecemos', 'Everything we offer'), carta: T('Platos y bebidas de temporada', 'Seasonal food and drinks'),
    catalogo: T('Compra online con envío', 'Shop online with delivery'), galeria: T('Nuestros últimos trabajos', 'Our latest work'),
    reservas: T('Elige día y hora', 'Pick a day and time'), equipo: T('Las personas detrás', 'The people behind it'),
    opiniones: T('Lo que dicen de nosotros', 'What people say'), blog: T('Noticias y consejos', 'News and tips'),
    faq: T('Resolvemos tus dudas', 'Your questions answered'), contacto: T('Llámanos o ven a vernos', 'Call us or visit')
  };
  const cfg = { name: '', look: 'noba', accent: '', mode: 'claro', font: 'moderna', sections: [] };
  const frames = $$('.site-frame');
  const panel = $('[data-config]');

  function colors() {
    const L = LOOKS[cfg.look];
    let c = { ...L };
    const wantDark = cfg.mode === 'oscuro';
    if (wantDark !== L.dark) {
      c = wantDark ? { ...L, bg: '#0B0B0D', fg: '#F5F5F5', mut: '#A3A3A3', card: '#17171A', line: '#2A2A2E' }
        : { ...L, bg: '#FFFFFF', fg: '#111111', mut: '#666666', card: '#F4F4F5', line: '#E5E5E5' };
    }
    c.ac = cfg.accent || L.ac;
    c.fd = FONTS[cfg.font] || L.fd;
    return c;
  }
  function onColor(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 165 ? '#111111' : '#FFFFFF';
  }

  function siteHTML(mobile) {
    const sector = answers.sector || 'otro';
    const name = cfg.name || T('Tu negocio', 'Your business');
    const secs = cfg.sections.filter(s => s !== 'contacto');
    const obj = answers.objetivos || [];
    const cta = obj.includes('reservas') ? T('Reservar', 'Book now') : obj.includes('ventas') ? T('Comprar', 'Shop now') : T('Contactar', 'Get in touch');
    const lead = answers.frase || (answers.ciudad ? T(`En ${answers.ciudad}.`, `In ${answers.ciudad}.`) + ' ' : '') + T('Descubre lo que podemos hacer por ti.', 'Discover what we can do for you.');
    const links = cfg.sections.slice(0, 4).map(s => `<span>${esc(optLabel('secciones', s))}</span>`).join('');
    const cards = (secs.length ? secs : ['servicios', 'galeria', 'reservas']).slice(0, 3)
      .map(s => `<div class="ms__card"><i></i><div><b>${esc(optLabel('secciones', s))}</b><br><span>${esc(SEC_DESC[s] || '')}</span></div></div>`).join('');
    const kick = optLabel('sector', sector) + (answers.ciudad ? ' · ' + answers.ciudad : '');
    return `<div class="ms ${mobile ? 'ms--mobile' : ''}"><div class="ms__nav"><span class="ms__logo"><i></i>${esc(name)}</span><span class="ms__links">${links}</span><span class="ms__btn">${esc(cta)}</span></div>` +
      `<div class="ms__hero"><div><p class="ms__kick">${esc(kick)}</p><h3 class="ms__h1">${esc(HEAD[sector] || HEAD.otro)}</h3><p class="ms__p">${esc(lead)}</p><span class="ms__btn">${esc(cta)} →</span></div><div class="ms__art"></div></div>` +
      `<div class="ms__secs">${cards}</div></div>`;
  }

  function paint() {
    const c = colors();
    frames.forEach((f) => {
      f.innerHTML = siteHTML(f.dataset.frame === 'mobile');
      const ms = $('.ms', f);
      Object.entries({ '--ms-bg': c.bg, '--ms-fg': c.fg, '--ms-mut': c.mut, '--ms-card': c.card, '--ms-line': c.line, '--ms-ac': c.ac, '--ms-on': onColor(c.ac), '--ms-fd': c.fd, '--ms-fb': c.fb, '--ms-r': c.r })
        .forEach(([k, v]) => ms.style.setProperty(k, v));
      if (cfg.font === 'fuerte') $$('.ms__h1', ms).forEach(h => { h.style.textTransform = 'uppercase'; h.style.letterSpacing = '-.02em'; });
    });
    fit();
    // Estado de los controles
    $('[data-cfg="name"]', panel).value = cfg.name;
    $$('[data-cfg-group="look"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.look)));
    $$('[data-cfg-group="accent"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v.toLowerCase() === (cfg.accent || '').toLowerCase())));
    $$('[data-cfg-group="mode"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.mode)));
    $$('[data-cfg-group="font"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.font)));
    $$('[data-cfg-group="sections"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(cfg.sections.includes(b.dataset.v))));
  }

  function fit() {
    frames.forEach((f) => {
      const scr = f.parentElement;
      const w = f.dataset.frame === 'mobile' ? 390 : 1280;
      const s = scr.clientWidth / w;
      f.style.transform = `scale(${s})`;
      f.style.height = (scr.clientHeight / s) + 'px';
    });
  }

  function setupPanel() {
    const secField = steps.flatMap(s => s.fields).find(f => f.id === 'secciones');
    $('[data-cfg-group="sections"]', panel).innerHTML = secField.options.map(o => `<button type="button" class="chip chip--sm" aria-pressed="false" data-v="${esc(o.v)}">${esc(o.l)}</button>`).join('');
    $('[data-cfg="name"]', panel).addEventListener('input', (e) => { cfg.name = e.target.value; paint(); });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const g = b.closest('[data-cfg-group]'); if (!g) return;
      const key = g.dataset.cfgGroup;
      if (key === 'sections') {
        const set = new Set(cfg.sections);
        set.has(b.dataset.v) ? set.delete(b.dataset.v) : set.add(b.dataset.v);
        cfg.sections = secField.options.map(o => o.v).filter(v => set.has(v));
      } else if (key === 'look') {
        cfg.look = b.dataset.v; cfg.accent = ''; cfg.mode = LOOKS[cfg.look].dark ? 'oscuro' : 'claro';
      } else cfg[key] = b.dataset.v;
      paint();
    });
    $('[data-cfg="accent-custom"]', panel).addEventListener('input', (e) => { cfg.accent = e.target.value; paint(); });
  }

  // Dispositivos en 3D: arrastrar para girar
  function setupStage() {
    const stage = $('[data-stage]'), s3 = $('[data-stage3d]');
    let ry = -16, rx = -20, drag = false, sx = 0, sy = 0, bry = 0, brx = 0, idle = true;
    const apply = () => { s3.style.setProperty('--ry', ry.toFixed(2) + 'deg'); s3.style.setProperty('--rx', rx.toFixed(2) + 'deg'); };
    stage.addEventListener('pointerdown', (e) => { drag = true; idle = false; sx = e.clientX; sy = e.clientY; bry = ry; brx = rx; stage.classList.add('is-drag'); stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', (e) => {
      if (drag) { ry = clamp(bry + (e.clientX - sx) * 0.25, -55, 40); rx = clamp(brx - (e.clientY - sy) * 0.15, -40, -4); apply(); }
    });
    const end = () => { drag = false; stage.classList.remove('is-drag'); };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    const reduced = window.Noba && window.Noba.reduced();
    if (!reduced) {
      const t0 = performance.now();
      const loop = (now) => { if (idle) { ry = -16 + Math.sin((now - t0) / 2600) * 8; apply(); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    apply();
    // La tapa del portátil se abre al aparecer
    s3.style.setProperty('--lid', '-88deg');
    setTimeout(() => s3.style.setProperty('--lid', '0deg'), reduced ? 0 : 400);
    new ResizeObserver(fit).observe(stage);
  }

  /* ------------------------------------------------------------- Final */
  function finish() {
    bar.style.width = '100%';
    $$('li', rail).forEach(li => { li.classList.add('is-done'); li.classList.remove('is-current'); });
    const rec = recommend();
    const R = RESULTS[rec];
    const name = (answers.nombre_negocio || '').trim();
    $('[data-prop-hello]').textContent = name ? T(`Así podría ser la web de ${name}.`, `This is how ${name}'s website could look.`) : T('Así podría ser tu web.', 'This is how your website could look.');
    $('[data-prop-title]').textContent = R.title;
    $('[data-prop-desc]').textContent = R.desc;
    $('[data-prop-list]').innerHTML = R.list.map(t => `<li><svg aria-hidden="true"><use href="#check"/></svg><span>${esc(t)}</span></li>`).join('');
    cfg.name = name;
    cfg.look = SECTOR_LOOK[answers.sector] || 'noba';
    cfg.font = STYLE_FONT[answers.estilo] || 'moderna';
    cfg.mode = answers.modo || (LOOKS[cfg.look].dark ? 'oscuro' : 'claro');
    cfg.accent = answers.color || '';
    cfg.sections = (answers.secciones || []).slice();
    cfg.rec = rec;
    const sec = $('#propuesta');
    const first = sec.hidden;
    sec.hidden = false;
    if (first) { setupPanel(); setupStage(); if (window.Noba) window.Noba.observeReveals(sec); }
    paint();
    requestAnimationFrame(() => { window.Noba ? window.Noba.scrollToEl(sec) : sec.scrollIntoView(); });
    dispatchEvent(new Event('resize'));
  }

  /* ---------------------------------------------------------------- Envío */
  const sendForm = $('form[data-form="proyecto"]');
  if (sendForm) {
    const status = $('.form__status', sendForm);
    sendForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const N = window.Noba;
      if (N && !N.validate(sendForm)) {
        status.className = 'form__status is-error';
        status.textContent = T('Revisa los campos marcados y acepta la política de privacidad.', 'Check the highlighted fields and accept the privacy policy.');
        return;
      }
      const d = new FormData(sendForm);
      const fields = { name: d.get('nombre'), email: d.get('email'), replyto: d.get('email'), telefono: d.get('telefono') || '-', contacto_preferido: d.get('preferencia'), comentarios: d.get('comentarios') || '-' };
      steps.forEach((s) => s.fields.forEach((f) => {
        const v = answers[f.id];
        if (v == null || (Array.isArray(v) && !v.length) || v === '') return;
        fields[f.label] = Array.isArray(v) ? v.map(x => optLabel(f.id, x)).join(', ') : (f.options && f.type !== 'color' ? optLabel(f.id, v) : v);
      }));
      fields[T('Recomendación', 'Recommendation')] = RESULTS[cfg.rec] ? RESULTS[cfg.rec].title : '-';
      fields[T('Configuración elegida', 'Chosen setup')] = `${T('Ambiente', 'Look')}: ${cfg.look} · ${T('Color', 'Colour')}: ${cfg.accent || LOOKS[cfg.look].ac} · ${T('Fondo', 'Background')}: ${cfg.mode} · ${T('Letra', 'Type')}: ${cfg.font} · ${T('Secciones', 'Sections')}: ${cfg.sections.map(s => optLabel('secciones', s)).join(', ')}`;
      fields.idioma = lang;
      const btn = $('[type="submit"]', sendForm);
      btn.disabled = true; status.className = 'form__status'; status.textContent = T('Enviando…', 'Sending…');
      try {
        const how = N ? await N.sendForm(fields, T('Nuevo proyecto · ', 'New project · ') + (answers.nombre_negocio || d.get('nombre'))) : 'demo';
        status.className = 'form__status is-ok';
        status.textContent = how === 'mailto'
          ? T('¡Gracias! Se ha abierto tu correo con todo preparado.', 'Thanks! Your email app has opened with everything ready.')
          : T('¡Proyecto recibido! Te escribimos en menos de 48 horas.', 'Project received! We will write to you within 48 hours.');
      } catch (er) {
        status.className = 'form__status is-error';
        status.textContent = T('No se ha podido enviar. Inténtalo de nuevo o reserva una llamada.', 'It could not be sent. Please try again or book a call.');
      }
      btn.disabled = false;
    });
  }

  renderStep();
})();
