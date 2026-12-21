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
  const sectorMap = { hosteleria: 'hosteleria', comercio: 'comercio', salud: 'salud', oficios: 'reformas', servicios: 'servicios', creativo: 'creativo', otro: 'otro' };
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
  // La vista previa es la plantilla real del sector, cargada dentro del portátil y del móvil.
  const LOOKS = {
    nocta: { dark: true, ac: '#B06CFF' }, brasa: { dark: true, ac: '#E8893B' }, lumen: { dark: false, ac: '#2BA3B8' },
    habitat: { dark: false, ac: '#E2A400' }, atelier: { dark: false, ac: '#B5786A' }, estudio: { dark: true, ac: '#FF6B3D' }
  };
  // Sectores sin plantilla propia usan "Estudio", que se rellena con los textos del cliente
  const SECTOR_LOOK = { hosteleria: 'brasa', ocio: 'nocta', salud: 'lumen', estetica: 'atelier', reformas: 'habitat', creativo: 'estudio', comercio: 'estudio', servicios: 'estudio', otro: 'estudio' };
  const STYLE_FONT = { elegante: 'elegante', atrevido: 'fuerte', tecnico: 'moderna' };
  const DEMO_URLS = JSON.parse($('[data-demo-urls]').textContent);
  const cfg = { name: '', look: 'lumen', accent: '', mode: 'claro', font: '', sections: [] };
  const frames = $$('.site-frame');
  const panel = $('[data-config]');
  const stage = $('[data-stage]'), s3 = $('[data-stage3d]');
  let shownLook = null;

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
    const u = new URL(DEMO_URLS[cfg.look], location.href);
    u.searchParams.set('preview', '1');
    u.searchParams.set('cfg', JSON.stringify(payload()));
    return u.href;
  }

  function paint() {
    if (cfg.look !== shownLook) {
      shownLook = cfg.look;
      const src = demoURL();
      frames.forEach(f => { f.src = src; });
    } else {
      frames.forEach(f => { try { f.contentWindow.postMessage({ type: 'noba-preview', cfg: payload() }, location.origin); } catch (e) { /* aún cargando */ } });
    }
    $('[data-cfg="name"]', panel).value = cfg.name;
    $$('[data-cfg-group="look"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.look)));
    $$('[data-cfg-group="accent"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v.toLowerCase() === (cfg.accent || '').toLowerCase())));
    $$('[data-cfg-group="mode"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.mode)));
    $$('[data-cfg-group="font"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg.font)));
    $$('[data-cfg-group="sections"] [data-v]', panel).forEach(b => b.setAttribute('aria-pressed', String(cfg.sections.includes(b.dataset.v))));
  }

  // Ajuste de la web al tamaño de cada pantalla y del conjunto al espacio disponible
  function fit() {
    frames.forEach((f) => {
      const scr = f.parentElement;
      const w = f.dataset.frame === 'mobile' ? 390 : 1280;
      const s = scr.clientWidth / w;
      f.style.width = w + 'px';
      f.style.height = (scr.clientHeight / s) + 'px';
      f.style.transform = `scale(${s})`;
    });
    const r = stage.getBoundingClientRect();
    const view = s3.dataset.view;
    const box = view === 'phone' ? [300, 480] : view === 'laptop' ? [800, 780] : [920, 800];
    const sc = Math.min(1.3, (r.width - 24) / box[0], (r.height - 90) / box[1]);
    s3.style.setProperty('--s', Math.max(0.2, sc).toFixed(3));
  }
  function setView(v) {
    s3.dataset.view = v;
    $$('[data-view]', stage).forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    fit();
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
    frames.forEach(f => f.addEventListener('load', () => { try { f.contentWindow.postMessage({ type: 'noba-preview', cfg: payload() }, location.origin); } catch (e) { /* nada */ } }));
  }

  // Girar los dispositivos arrastrando fuera de las pantallas
  function setupStage() {
    let ry = -16, rx = -20, drag = false, sx = 0, sy = 0, bry = 0, brx = 0, idle = true, hover = false;
    const apply = () => { s3.style.setProperty('--ry', ry.toFixed(2) + 'deg'); s3.style.setProperty('--rx', rx.toFixed(2) + 'deg'); };
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      drag = true; idle = false; sx = e.clientX; sy = e.clientY; bry = ry; brx = rx; stage.classList.add('is-drag'); stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (drag) { ry = clamp(bry + (e.clientX - sx) * 0.25, -55, 40); rx = clamp(brx - (e.clientY - sy) * 0.15, -40, -4); apply(); }
    });
    const end = () => { drag = false; stage.classList.remove('is-drag'); };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    $$('.lap__screen, .ph__screen', s3).forEach(el => { el.addEventListener('pointerenter', () => { hover = true; }); el.addEventListener('pointerleave', () => { hover = false; }); });
    $$('button[data-view]', stage).forEach(b => b.addEventListener('click', () => { setView(b.dataset.view); if (b.dataset.view !== 'both') { ry = -6; rx = -10; idle = false; apply(); } }));
    const reduced = window.Noba && window.Noba.reduced();
    if (!reduced) {
      const t0 = performance.now();
      const loop = (now) => { if (idle && !hover) { ry = -16 + Math.sin((now - t0) / 2600) * 8; apply(); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    apply();
    s3.style.setProperty('--lid', '-88deg');
    setTimeout(() => s3.style.setProperty('--lid', '0deg'), reduced ? 0 : 400);
    new ResizeObserver(fit).observe(stage);
    setView(stage.clientWidth < 640 ? 'phone' : 'both');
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
    cfg.look = SECTOR_LOOK[answers.sector] || 'estudio';
    cfg.font = STYLE_FONT[answers.estilo] || '';
    cfg.mode = answers.modo || (LOOKS[cfg.look].dark ? 'oscuro' : 'claro');
    cfg.accent = answers.color || '';
    cfg.sections = (answers.secciones || []).slice();
    cfg.rec = rec;
    const sec = $('#propuesta');
    const first = sec.hidden;
    sec.hidden = false;
    shownLook = null;
    if (first) { setupPanel(); setupStage(); if (window.Noba) window.Noba.observeReveals(sec); }
    paint();
    fit();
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
      fields[T('Configuración elegida', 'Chosen setup')] = `${T('Plantilla', 'Template')}: ${cfg.look} · ${T('Color', 'Colour')}: ${cfg.accent || LOOKS[cfg.look].ac} · ${T('Fondo', 'Background')}: ${cfg.mode} · ${T('Letra', 'Type')}: ${cfg.font || 'original'} · ${T('Secciones', 'Sections')}: ${cfg.sections.map(s => optLabel('secciones', s)).join(', ')}`;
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
