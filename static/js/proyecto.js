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
  const ALL = DATA.steps;
  // Servicios elegidos ("todo" equivale a web + vídeo + marketing)
  const chosen = () => {
    const v = answers.servicios || [];
    return v.includes('todo') ? [...new Set([...v, 'web', 'video', 'marketing'])] : v;
  };
  // Solo se muestran los pasos que tienen que ver con lo elegido
  let steps = ALL;
  const refreshSteps = () => { const c = chosen(); steps = ALL.filter(s => !s.when || s.when.some(w => c.includes(w))); };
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
  const sectorMap = { hosteleria: 'hosteleria', comercio: 'comercio', salud: 'salud', oficios: 'reformas', servicios: 'servicios', eventos: 'eventos', creativo: 'creativo', otro: 'otro' };
  if (sectorMap[params.get('sector')]) answers.sector = sectorMap[params.get('sector')];
  // Servicios que llegan por enlace (?servicios=video) o desde el recomendador (?rec=...)
  const REC_SERV = { landing: ['plantilla'], corporativa: ['web'], tienda: ['web'], app: ['app'], pack: ['web', 'app'], video: ['video'], marketing: ['marketing'], sinergia: ['todo'] };
  const pre = (params.get('servicios') || '').split(',').filter(x => ['web', 'plantilla', 'app', 'video', 'marketing', 'todo'].includes(x));
  if (pre.length) answers.servicios = pre;
  else if (REC_SERV[quickRec]) answers.servicios = REC_SERV[quickRec].slice();
  refreshSteps();

  const optLabel = (fieldId, v) => {
    for (const s of ALL) for (const f of s.fields) if (f.id === fieldId && f.options) {
      const o = f.options.find(x => x.v === v); if (o) return o.l;
    }
    return v;
  };

  function renderStep() {
    refreshSteps();
    if (step > steps.length - 1) step = steps.length - 1;
    rail.innerHTML = steps.map((st, i) => `<li data-i="${i}"><i>${i + 1}</i>${esc(st.title)}</li>`).join('');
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
            // "Todo junto" marca también web, vídeo y marketing
            if (f.id === 'servicios' && b.dataset.v === 'todo') ['web', 'video', 'marketing'].forEach(x => (set.has('todo') ? set.add(x) : set.delete(x)));
            if (f.id === 'servicios' && b.dataset.v !== 'todo' && !set.has(b.dataset.v)) set.delete('todo');
            answers[f.id] = [...set];
            $$('.wopt', q).forEach(x => x.setAttribute('aria-pressed', String(set.has(x.dataset.v))));
            if (f.id === 'servicios') { refreshSteps(); renderRail(); }
          } else {
            answers[f.id] = b.dataset.v;
            $$('.wopt', q).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          }
        }));
      }
    });
  }

  function renderRail() {
    rail.innerHTML = steps.map((st, i) => `<li data-i="${i}" class="${i < step ? 'is-done' : ''}${i === step ? ' is-current' : ''}"><i>${i + 1}</i>${esc(st.title)}</li>`).join('');
    count.textContent = ui.step.replace('{n}', step + 1).replace('{total}', steps.length);
    $('span', btnNext).textContent = step === steps.length - 1 ? ui.finish : ui.next;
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
  function webRec() {
    const obj = answers.objetivos || [], fun = answers.funciones || [], sec = answers.secciones || [], c = chosen();
    const wantsApp = c.includes('app') || fun.includes('app') || obj.includes('gestion');
    const wantsWeb = c.includes('web') || c.includes('plantilla');
    if (wantsApp && wantsWeb) return 'pack';
    if (wantsApp) return 'app';
    if (obj.includes('ventas') || sec.includes('catalogo') || fun.includes('pagos')) return 'tienda';
    if (c.includes('plantilla') && !c.includes('web')) return 'landing';
    if (sec.length <= 3 && (answers.plazo === 'ya' || quickRec === 'landing')) return 'landing';
    return 'corporativa';
  }
  // Devuelve la recomendación principal y las piezas que la forman
  function recommend() {
    const c = chosen(), parts = [];
    if (c.some(x => ['web', 'plantilla', 'app'].includes(x))) parts.push(webRec());
    if (c.includes('video')) parts.push('video');
    if (c.includes('marketing')) parts.push('marketing');
    if (!parts.length) parts.push('corporativa');
    const main = (c.includes('todo') || parts.length >= 3) ? 'sinergia' : parts[0];
    return { main, parts };
  }
  const hasWeb = () => chosen().some(x => ['web', 'plantilla'].includes(x));

  /* ------------------------------------------------------------ Configurador */
  // La vista previa es la plantilla real del sector, cargada dentro del portátil y del móvil.
  const LOOKS = {
    nocta: { dark: true, ac: '#B06CFF' }, brasa: { dark: true, ac: '#E8893B' }, lumen: { dark: false, ac: '#2BA3B8' },
    habitat: { dark: false, ac: '#E2A400' }, atelier: { dark: false, ac: '#B5786A' }, estudio: { dark: true, ac: '#FF6B3D' }
  };
  // Sectores sin plantilla propia usan "Estudio", que se rellena con los textos del cliente
  const SECTOR_LOOK = { hosteleria: 'brasa', ocio: 'nocta', eventos: 'nocta', salud: 'lumen', estetica: 'atelier', reformas: 'habitat', creativo: 'estudio', comercio: 'estudio', servicios: 'estudio', otro: 'estudio' };
  const STYLE_FONT = { elegante: 'elegante', atrevido: 'fuerte', tecnico: 'moderna' };
  const DEMOS = JSON.parse($('[data-demos]').textContent);
  const cfg = { name: '', look: 'lumen', accent: '', mode: 'claro', font: '', sections: [] };
  const panel = $('[data-config]');
  const openLinks = $$('[data-tlink-open]');
  const STORE_KEY = 'noba-proyecto';
  const save = () => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ answers, cfg })); } catch (e) { /* sin almacenamiento */ } };

  function texts() {
    const sector = answers.sector || 'otro';
    const label = optLabel('sector', sector).replace(/\s*\(.*\)\s*/, '');
    const ciudad = (answers.ciudad || '').trim();
    const frase = (answers.frase || '').trim();
    const actividad = (answers.actividad || '').trim();
    const obj = answers.objetivos || [];
    const cta = obj.includes('reservas') ? T('Reservar', 'Book now') : obj.includes('ventas') ? T('Comprar', 'Shop now') : T('Pedir presupuesto', 'Get a quote');
    const fields = {
      kicker: [sector !== 'otro' ? label : '', ciudad].filter(Boolean).join(' · ') || cfg.name,
      cta, ciudad, frase, actividad, lead: frase || actividad
    };
    if (cfg.name) { fields['about-title'] = T(`Sobre ${cfg.name}`, `About ${cfg.name}`); fields['cta-title'] = T('¿Hablamos?', "Let's talk?"); }
    const servicios = (answers.servicios_lista || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
    return { fields, lists: { servicios }, plain: sector !== 'creativo' };
  }
  const payload = () => ({ name: cfg.name, accent: cfg.accent, font: cfg.font, mode: cfg.mode, sections: cfg.sections, ...texts() });
  function demoURL() {
    const u = new URL(DEMOS[cfg.look].url, location.href);
    const back = new URL(location.pathname + '?vuelta=1#configurador', location.href);
    u.searchParams.set('preview', '1');
    u.searchParams.set('cfg', JSON.stringify(payload()));
    u.searchParams.set('back', back.pathname + back.search + back.hash);
    return u.href;
  }

  function paint() {
    const url = demoURL();
    const D = DEMOS[cfg.look];
    openLinks.forEach(l => { l.href = url; });
    const img = $('[data-tlink-img]');
    if (img.getAttribute('src') !== D.img) img.src = D.img;
    $('[data-tlink-sector]').textContent = D.sector;
    save();
    $('[data-cfg="name"]', panel).value = cfg.name;
    $$('[data-cfg-group="look"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.look)));
    $$('[data-cfg-group="accent"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v.toLowerCase() === (cfg.accent || '').toLowerCase())));
    $$('[data-cfg-group="mode"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.mode)));
    $$('[data-cfg-group="font"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.font)));
    $$('[data-cfg-group="sections"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(cfg.sections.includes(b.dataset.v))));
  }

  function setupPanel() {
    const secField = ALL.flatMap(s => s.fields).find(f => f.id === 'secciones');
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

  /* ------------------------------------------------------------- Final */
  function finish(keepCfg) {
    bar.style.width = '100%';
    $$('li', rail).forEach(li => { li.classList.add('is-done'); li.classList.remove('is-current'); });
    const { main, parts } = recommend();
    const rec = main;
    const R = RESULTS[main];
    const name = (answers.nombre_negocio || '').trim();
    const web = hasWeb();
    $('[data-prop-hello]').textContent = web
      ? (name ? T(`Así podría ser la web de ${name}.`, `This is how ${name}'s website could look.`) : T('Así podría ser tu web.', 'This is how your website could look.'))
      : (name ? T(`Nuestra propuesta para ${name}.`, `Our proposal for ${name}.`) : T('Nuestra propuesta para ti.', 'Our proposal for you.'));
    $('[data-prop-title]').textContent = R.title;
    $('[data-prop-desc]').textContent = R.desc;
    const items = parts.length > 1 ? parts.map(p => RESULTS[p].title) : R.list;
    $('[data-prop-list]').innerHTML = items.map(t => `<li><svg aria-hidden="true"><use href="#check"/></svg><span>${esc(t)}</span></li>`).join('');
    $('#configurador').hidden = !web;
    $$('[data-prop-area]').forEach(el => { el.hidden = !parts.includes(el.dataset.propArea); });
    if (!keepCfg) {
      cfg.name = name;
      cfg.look = SECTOR_LOOK[answers.sector] || 'estudio';
      cfg.font = STYLE_FONT[answers.estilo] || '';
      cfg.mode = answers.modo || (LOOKS[cfg.look].dark ? 'oscuro' : 'claro');
      cfg.accent = answers.color || '';
      cfg.sections = (answers.secciones || []).slice();
    }
    cfg.rec = rec;
    const sec = $('#propuesta');
    const first = sec.hidden;
    sec.hidden = false;
    if (first) { setupPanel(); if (window.Noba) window.Noba.observeReveals(sec); }
    if (web) paint(); else save();
    const target = keepCfg && web ? $('#configurador') : sec;
    requestAnimationFrame(() => { window.Noba ? window.Noba.scrollToEl(target) : target.scrollIntoView(); });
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
      if (hasWeb()) fields[T('Configuración elegida', 'Chosen setup')] = `${T('Plantilla', 'Template')}: ${cfg.look} · ${T('Color', 'Colour')}: ${cfg.accent || LOOKS[cfg.look].ac} · ${T('Fondo', 'Background')}: ${cfg.mode} · ${T('Letra', 'Type')}: ${cfg.font || 'original'} · ${T('Secciones', 'Sections')}: ${cfg.sections.map(s => optLabel('secciones', s)).join(', ')}`;
      fields.idioma = lang;
      const btn = $('[type="submit"]', sendForm);
      if (btn.disabled) return;
      btn.disabled = true; status.className = 'form__status'; status.textContent = T('Enviando…', 'Sending…');
      try {
        const how = N ? await N.sendForm(fields, T('Nuevo proyecto · ', 'New project · ') + (answers.nombre_negocio || d.get('nombre')), sendForm) : 'demo';
        status.className = 'form__status is-ok';
        status.textContent = how === 'mailto'
          ? T('¡Gracias! Se ha abierto tu correo con todo preparado.', 'Thanks! Your email app has opened with everything ready.')
          : T('¡Proyecto recibido! Te escribimos en menos de 48 horas.', 'Project received! We will write to you within 48 hours.');
      } catch (er) {
        status.className = 'form__status is-error';
        status.textContent = er && er.offline
          ? T('Parece que no tienes conexión. Revísala y vuelve a intentarlo.', 'You seem to be offline. Check your connection and try again.')
          : T('No se ha podido enviar. Inténtalo de nuevo o reserva una llamada.', 'It could not be sent. Please try again or book a call.');
      }
      btn.disabled = false;
    });
  }

  // Al volver desde la plantilla, se recupera la propuesta tal y como estaba
  let restored = false;
  if (params.get('vuelta')) {
    try {
      const st = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null');
      if (st && st.answers && typeof st.answers === 'object') {
        // Solo se recuperan respuestas conocidas y con el tipo esperado
        const known = new Set(ALL.flatMap(x => x.fields.map(f => f.id)));
        const okVal = (v) => (typeof v === 'string' && v.length <= 2000) || (Array.isArray(v) && v.length <= 30 && v.every(x => typeof x === 'string' && x.length <= 40));
        Object.keys(st.answers).forEach((k) => { if (known.has(k) && okVal(st.answers[k])) answers[k] = st.answers[k]; });
        const c = st.cfg || {};
        if (typeof c.name === 'string') cfg.name = c.name.slice(0, 60);
        if (LOOKS[c.look]) cfg.look = c.look;
        if (/^#[0-9a-f]{6}$/i.test(c.accent || '')) cfg.accent = c.accent;
        if (c.mode === 'oscuro' || c.mode === 'claro') cfg.mode = c.mode;
        if (typeof c.font === 'string' && /^[a-z]{0,20}$/.test(c.font)) cfg.font = c.font;
        if (Array.isArray(c.sections)) cfg.sections = c.sections.filter(x => typeof x === 'string').slice(0, 12);
        refreshSteps();
        step = steps.length - 1;
        renderStep();
        finish(true);
        restored = true;
      }
    } catch (e) { /* nada */ }
  }
  if (!restored) renderStep();
})();
