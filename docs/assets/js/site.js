/* Chacón-Año & Cía Abogados · interacción del sitio (sin dependencias) */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;
  const WA_NUMBER = '51964903838';
  const KEY_CLOSED = 'chacon_popup_cerrado';
  const KEY_LEAD = 'chacon_lead_registrado';
  const KEY_UTM = 'chacon_utm';
  const POPUP_DELAY = 1500;
  const POPUP_SNOOZE_DAYS = 7;
  const AREAS = {
    corporativo: 'Corporativo y Societario',
    laboral: 'Laboral Empresarial',
    litigios: 'Litigios y Solución de Controversias',
    seguros: 'Seguros, Responsabilidad Civil y Accidentes de Tránsito',
    'no-seguro': 'mi caso (aún no sé el área)'
  };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } }
  };

  // Demo sin servidor (GitHub Pages o archivo local): el formulario muestra el flujo completo pero no guarda.
  const DEMO = location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname) || root.dataset.demo === 'true';
  // En la demo el popup vuelve a salir en cada visita nueva (se recuerda solo mientras la pestaña esté abierta),
  // para poder mostrárselo al cliente. En producción: 7 días si se cierra, nunca más si se registra.
  const memo = DEMO
    ? { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } }
    : store;

  /* ---------- movimiento reducido (en vivo) ---------- */
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mqReduce.matches;
  const onReduceChange = () => {
    reduce = mqReduce.matches;
    if (reduce) $$('.reveal, .tilde, .problem-grid').forEach(el => el.classList.add('in', 'done'));
    updateSteps();
  };
  mqReduce.addEventListener ? mqReduce.addEventListener('change', onReduceChange) : mqReduce.addListener(onReduceChange);

  /* ---------- pestaña oculta: pausar animaciones ---------- */
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

  /* ---------- año ---------- */
  $$('.js-year').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- UTM ---------- */
  const utm = (() => {
    const p = new URLSearchParams(location.search);
    const fresh = {};
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(k => { const v = p.get(k); if (v) fresh[k] = v.slice(0, 120); });
    if (Object.keys(fresh).length) { try { sessionStorage.setItem(KEY_UTM, JSON.stringify(fresh)); } catch { } return fresh; }
    try { return JSON.parse(sessionStorage.getItem(KEY_UTM) || '{}'); } catch { return {}; }
  })();

  /* ---------- header y barra móvil ---------- */
  const header = $('.site-header');
  const mobileCta = $('.mobile-cta');
  const hero = $('#inicio');
  const booking = $('#asesoria');
  let bookingVisible = false;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 24);
    if (mobileCta) {
      const pastHero = hero ? y > hero.offsetHeight * 0.6 : y > 400;
      mobileCta.classList.toggle('show', pastHero && !bookingVisible);
    }
    updateSteps();
  };
  if (booking && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { bookingVisible = e.isIntersecting; onScroll(); }, { threshold: 0.08 }).observe(booking);
  }

  /* ---------- menú móvil ---------- */
  const toggle = $('.nav-toggle');
  const navList = $('#nav-list');
  const setNav = open => {
    toggle.setAttribute('aria-expanded', String(open));
    navList.classList.toggle('open', open);
    $('.sr', toggle).textContent = open ? 'Cerrar menú' : 'Abrir menú';
  };
  if (toggle && navList) {
    toggle.addEventListener('click', () => setNav(toggle.getAttribute('aria-expanded') !== 'true'));
    navList.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && navList.classList.contains('open')) { setNav(false); toggle.focus(); } });
    document.addEventListener('click', e => { if (navList.classList.contains('open') && !e.target.closest('.nav')) setNav(false); });
  }

  /* ---------- entradas al hacer scroll ---------- */
  $$('.section-head').forEach(head => {
    let i = 0;
    $$(':scope > *, :scope > div > *', head).forEach(el => {
      if (el.matches('div') || el.matches('svg.tilde')) return;
      el.classList.add('reveal');
      el.style.setProperty('--d', (i++ * 0.08) + 's');
    });
  });
  ['.area-grid', '.sector-grid', '.plan-grid', '.team-grid', '.gallery-grid', '.quotes'].forEach(sel => {
    $$(sel + ' > .reveal').forEach((el, i) => el.style.setProperty('--d', (i % 3) * 0.09 + 's'));
  });
  $$('.problem-grid li').forEach((el, i) => el.style.setProperty('--d', (i * 0.07) + 's'));
  $$('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', (0.1 + i * 0.12) + 's'));

  const revealTargets = $$('.reveal, .tilde, .problem-grid');
  if (reduce || !('IntersectionObserver' in window)) {
    revealTargets.forEach(el => el.classList.add('in', 'done'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add('in');
        io.unobserve(el);
        // quitar el retraso tras la entrada para que hover y foco respondan al instante
        setTimeout(() => el.classList.add('done'), 1600);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealTargets.forEach(el => io.observe(el));
  }

  // foto del hero: entra cuando la imagen ya cargó
  const heroImg = $('.hero-photo img');
  const heroLoaded = () => hero && hero.classList.add('loaded');
  if (heroImg) { heroImg.complete ? heroLoaded() : (heroImg.addEventListener('load', heroLoaded), heroImg.addEventListener('error', heroLoaded)); }

  /* ---------- línea dorada de los 4 pasos ---------- */
  const steps = $('.steps');
  const stepsLine = $('.steps-line');
  function updateSteps() {
    if (!steps || !stepsLine) return;
    if (reduce) { stepsLine.style.setProperty('--p', 1); return; }
    const r = steps.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height * 0.9)));
    stepsLine.style.setProperty('--p', p.toFixed(3));
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', updateSteps, { passive: true });
  onScroll();

  /* ---------- franja de logos ---------- */
  const marquee = $('.marquee');
  if (marquee) {
    const track = $('.marquee-track', marquee);
    Array.from(track.children).forEach(li => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      $$('img', c).forEach(img => { img.alt = ''; });
      track.appendChild(c);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => marquee.classList.toggle('on', e.isIntersecting)).observe(marquee);
    } else marquee.classList.add('on');
  }

  /* ---------- mapa (carga diferida) ---------- */
  const map = $('.map[data-map-src]');
  if (map) {
    const loadMap = () => {
      if (map.dataset.loaded) return;
      map.dataset.loaded = '1';
      const f = document.createElement('iframe');
      f.src = map.dataset.mapSrc;
      f.title = 'Mapa: Av. Sánchez Cerro 1119, Piura';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      map.appendChild(f);
    };
    if ('IntersectionObserver' in window) {
      const mo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { loadMap(); mo.disconnect(); } }, { rootMargin: '400px 0px' });
      mo.observe(map);
    } else loadMap();
  }

  /* ---------- enlaces pendientes (EDITAR) ---------- */
  $$('[data-placeholder-link]').forEach(a => {
    a.setAttribute('title', 'Enlace pendiente: ' + a.dataset.placeholderLink);
    a.addEventListener('click', e => e.preventDefault());
  });

  /* ---------- analítica (GA4 + Meta Pixel, IDs desde /api/config) ---------- */
  const analytics = { ready: false, ga4: null, pixel: null };
  function track(event, params = {}) {
    if (window.gtag && analytics.ga4) window.gtag('event', event, params);
  }
  function trackLead(params) {
    if (window.gtag && analytics.ga4) window.gtag('event', 'generate_lead', params);
    if (window.fbq && analytics.pixel) window.fbq('track', 'Lead', { content_category: params.area || '' });
  }
  function loadScript(src) { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  function initAnalytics(cfg) {
    if (cfg.ga4 && /^G-[A-Z0-9]+$/i.test(cfg.ga4)) {
      analytics.ga4 = cfg.ga4;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', cfg.ga4, { anonymize_ip: true });
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4));
    }
    if (cfg.pixel && /^\d{6,20}$/.test(cfg.pixel)) {
      analytics.pixel = cfg.pixel;
      /* eslint-disable */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
      window.fbq('init', cfg.pixel);
      window.fbq('track', 'PageView');
    }
    analytics.ready = true;
  }
  const startAnalytics = () => {
    fetch('/api/config', { headers: { accept: 'application/json' } })
      .then(r => (r.ok ? r.json() : {}))
      .then(initAnalytics)
      .catch(() => { analytics.ready = true; });
  };
  if (location.protocol.startsWith('http') && !DEMO) {
    ('requestIdleCallback' in window) ? requestIdleCallback(startAnalytics, { timeout: 3000 }) : setTimeout(startAnalytics, 1200);
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cta]');
    if (a) track('cta_click', { cta: a.dataset.cta });
    const wa = e.target.closest('.js-wa, .js-success-wa');
    if (wa) {
      track('whatsapp_click', { cta: wa.dataset.cta || 'success' });
      if (window.fbq && analytics.pixel) window.fbq('track', 'Contact');
    }
  });

  /* ---------- modales ---------- */
  let lastFocus = null;
  function openDialog(d, trigger) {
    if (!d || d.open) return;
    lastFocus = trigger || document.activeElement;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    document.body.classList.add('modal-open');
  }
  function closeDialog(d) {
    if (!d || !d.open) return;
    if (typeof d.close === 'function') d.close(); else { d.removeAttribute('open'); d.dispatchEvent(new Event('close')); }
  }
  $$('dialog.modal').forEach(d => {
    d.addEventListener('close', () => {
      if (!$$('dialog.modal').some(x => x.open)) document.body.classList.remove('modal-open');
      if (lastFocus && document.contains(lastFocus) && !d.dataset.navigating) lastFocus.focus({ preventScroll: true });
      delete d.dataset.navigating;
    });
    // clic en el fondo cierra
    d.addEventListener('click', e => {
      if (e.target === d) { closeDialog(d); return; }
      const c = e.target.closest('[data-close]');
      if (!c) return;
      if (c.tagName === 'A' && c.getAttribute('href').startsWith('#')) d.dataset.navigating = '1';
      closeDialog(d);
    });
  });
  $$('[data-bio]').forEach(btn => btn.addEventListener('click', () => openDialog(document.getElementById(btn.dataset.bio), btn)));

  /* ---------- formularios de registro ---------- */
  const mainCard = $('#form-card');
  const mainForm = $('#lead-form');

  const RX = {
    celular: /^9\d{8}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    ruc: /^(10|15|16|17|20)\d{9}$/
  };

  function fieldErr(form, name) {
    const input = form.elements[name];
    const el = input && (input.length && !input.tagName ? input[0] : input);
    return el ? form.querySelector('#' + CSS.escape(el.id) + '-err') : null;
  }

  function validate(form, name) {
    const f = form.elements;
    const v = k => (f[k] && f[k].value ? f[k].value.trim() : '');
    const tipo = (form.querySelector('input[name="tipo_cliente"]:checked') || {}).value || 'persona';
    switch (name) {
      case 'nombre': return v('nombre').length < 3 || !/[a-záéíóúñ]{2,}/i.test(v('nombre')) ? 'Escribe tu nombre completo.' : '';
      case 'celular': return !RX.celular.test(v('celular')) ? 'Ingresa un celular de 9 dígitos que empiece con 9.' : '';
      case 'email': return !RX.email.test(v('email')) ? 'Ingresa un correo válido, por ejemplo nombre@empresa.com.' : '';
      case 'ruc': return tipo === 'empresa' && !RX.ruc.test(v('ruc')) ? 'Ingresa un RUC válido de 11 dígitos.' : '';
      case 'area': return !v('area') ? 'Elige un área o marca "No estoy seguro".' : '';
      case 'ciudad': return v('ciudad').length < 2 ? 'Indica tu ciudad.' : '';
      case 'mensaje': return v('mensaje').length < 10 ? 'Cuéntanos un poco más (mínimo 10 caracteres).' : '';
      case 'privacidad': return !f.privacidad.checked ? 'Necesitamos tu autorización para contactarte.' : '';
      default: return '';
    }
  }
  const FIELDS = ['nombre', 'celular', 'email', 'ruc', 'area', 'ciudad', 'mensaje', 'privacidad'];

  function showErr(form, name, msg) {
    const input = form.elements[name];
    if (!input) return;
    const wrap = input.closest('.field');
    const err = fieldErr(form, name);
    if (err) err.textContent = msg;
    if (wrap) wrap.classList.toggle('invalid', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) {
      const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).filter(id => id !== err.id);
      if (msg) ids.push(err.id);
      ids.length ? input.setAttribute('aria-describedby', ids.join(' ')) : input.removeAttribute('aria-describedby');
    }
  }

  function waLink(text) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text); }

  function initForm(form, success) {
    if (!form || form.dataset.ready) return;
    form.dataset.ready = '1';
    form._t0 = Date.now();
    const touched = new Set();
    const rucField = form.querySelector('.field-ruc');
    const status = form.querySelector('.form-status');

    const syncRuc = () => {
      const empresa = (form.querySelector('input[name="tipo_cliente"]:checked') || {}).value === 'empresa';
      if (rucField) rucField.hidden = !empresa;
      if (form.elements.ruc) form.elements.ruc.required = empresa;
      if (!empresa) { showErr(form, 'ruc', ''); }
    };
    $$('input[name="tipo_cliente"]', form).forEach(r => r.addEventListener('change', syncRuc));
    syncRuc();

    // solo dígitos; acepta espacios, guiones y el prefijo +51 al pegar
    ['celular', 'ruc'].forEach(n => {
      const el = form.elements[n];
      el && el.addEventListener('input', () => {
        let d = el.value.replace(/\D+/g, '');
        if (n === 'celular' && d.length > 9 && d.startsWith('51')) d = d.slice(2);
        d = d.slice(0, n === 'celular' ? 9 : 11);
        if (d !== el.value) el.value = d;
      });
    });

    FIELDS.forEach(n => {
      const el = form.elements[n];
      if (!el) return;
      el.addEventListener('blur', () => { if (el.value || n === 'privacidad') { touched.add(n); showErr(form, n, validate(form, n)); } });
      el.addEventListener(n === 'privacidad' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
        if (touched.has(n)) showErr(form, n, validate(form, n));
        if (n === 'mensaje') delete el.dataset.auto;
      });
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.classList.contains('sending')) return;
      status.textContent = '';
      let first = null;
      FIELDS.forEach(n => {
        if (!form.elements[n]) return; // el popup solo pide nombre, correo y celular
        touched.add(n);
        const msg = validate(form, n);
        showErr(form, n, msg);
        if (msg && !first) first = form.elements[n];
      });
      if (first) { first.focus(); return; }

      const f = form.elements;
      const val = n => (f[n] && f[n].value ? f[n].value.trim() : '');
      const tipo = (form.querySelector('input[name="tipo_cliente"]:checked') || {}).value || 'persona';
      const payload = {
        nombre: val('nombre'),
        celular: val('celular'),
        email: val('email'),
        tipo_cliente: tipo,
        ruc: tipo === 'empresa' ? val('ruc') : '',
        area: val('area'),
        ciudad: val('ciudad'),
        mensaje: val('mensaje'),
        privacidad: f.privacidad.checked,
        website: f.website.value,
        origen: form.dataset.origin || 'seccion',
        utm_source: utm.utm_source || '',
        utm_medium: utm.utm_medium || '',
        utm_campaign: utm.utm_campaign || '',
        t: Date.now() - form._t0
      };

      form.classList.add('sending');
      form.setAttribute('aria-busy', 'true');
      let ok = false, code = 0;
      if (DEMO) {
        // demo sin servidor (GitHub Pages): no hay base de datos, se muestra el flujo y se avisa
        await new Promise(r => setTimeout(r, 700));
        ok = true;
      } else try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        const res = await fetch('/api/lead', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        code = res.status;
        ok = res.ok;
      } catch { ok = false; }
      form.classList.remove('sending');
      form.removeAttribute('aria-busy');

      if (!ok) {
        status.textContent = code === 429
          ? 'Recibimos varias consultas desde tu conexión. Espera unos minutos o escríbenos por WhatsApp.'
          : 'No pudimos enviar tu consulta. Inténtalo de nuevo o escríbenos por WhatsApp al +51 964 903 838.';
        return;
      }

      memo.set(KEY_LEAD, String(Date.now()));
      const nombreCorto = payload.nombre.split(/\s+/)[0];
      const waText = AREAS[payload.area]
        ? `Hola, soy ${payload.nombre}. Acabo de registrar mi consulta sobre ${AREAS[payload.area]} en la web.`
        : `Hola, soy ${payload.nombre}. Acabo de registrarme en la web para una asesoría gratuita.`;
      trackLead({ area: payload.area, origen: payload.origen, tipo_cliente: tipo });

      if (success) {
        const title = success.querySelector('.success-title');
        if (title) title.textContent = `Listo, ${nombreCorto}. Te contactaremos en menos de 24 h.`;
        const wa = success.querySelector('.js-success-wa');
        if (wa) wa.href = waLink(waText);
        if (DEMO && !success.querySelector('.demo-note')) {
          const note = document.createElement('p');
          note.className = 'demo-note';
          note.textContent = 'Versión de demostración: en la web publicada este registro se guarda en la base de datos y aparece en el panel del estudio.';
          success.appendChild(note);
        }
        form.hidden = true;
        success.hidden = false;
        success.focus();
      }
      // si se registró en el popup, el formulario de la sección queda listo con sus datos para que agregue detalles
      if (form !== mainForm && mainForm && !mainForm.hidden) {
        ['nombre', 'email', 'celular'].forEach(n => { if (mainForm.elements[n] && !mainForm.elements[n].value) mainForm.elements[n].value = payload[n]; });
      }
    });
  }
  initForm(mainForm, mainCard && mainCard.querySelector('.form-success'));

  /* ---------- prellenado desde problemas, áreas y planes ---------- */
  function prefill({ area, msg, empresa }) {
    if (!mainForm || mainForm.hidden) { booking && booking.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
    const f = mainForm.elements;
    if (area) { f.area.value = area; showErr(mainForm, 'area', ''); }
    if (msg && (!f.mensaje.value.trim() || f.mensaje.dataset.auto)) { f.mensaje.value = msg; f.mensaje.dataset.auto = '1'; showErr(mainForm, 'mensaje', ''); }
    if (empresa) {
      const r = mainForm.querySelector('#f-tipo-empresa');
      if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    booking.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => f.nombre.focus({ preventScroll: true }), reduce ? 0 : 650);
  }
  $$('.problem').forEach(btn => btn.addEventListener('click', () => {
    $$('.problem.is-picked').forEach(b => b.classList.remove('is-picked'));
    btn.classList.add('is-picked');
    track('problem_pick', { area: btn.dataset.area });
    prefill({ area: btn.dataset.area, msg: btn.dataset.msg });
  }));
  $$('[data-area-link]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    prefill({ area: a.dataset.areaLink });
  }));
  $$('.js-quote').forEach(b => b.addEventListener('click', () => {
    track('quote_click', { plan: b.dataset.plan });
    prefill({ area: 'no-seguro', msg: `Quiero una cotización del plan "${b.dataset.plan}" para mi empresa.`, empresa: true });
  }));

  /* ---------- popup de asesoría gratuita ---------- */
  const leadModal = $('#lead-modal');
  const popupForm = $('#lead-form-m');
  initForm(popupForm, leadModal && leadModal.querySelector('.form-success'));

  function popupAllowed() {
    if (!leadModal) return false;
    if (new URLSearchParams(location.search).has('popup')) return true; // ?popup fuerza la apertura
    if (memo.get(KEY_LEAD)) return false;
    const closed = Number(memo.get(KEY_CLOSED) || 0);
    if (closed && Date.now() - closed < POPUP_SNOOZE_DAYS * 864e5) return false;
    if (location.hash === '#asesoria') return false;
    return true;
  }
  if (leadModal) {
    leadModal.addEventListener('close', () => {
      if (!memo.get(KEY_LEAD)) memo.set(KEY_CLOSED, String(Date.now()));
    });
  }
  if (popupAllowed()) {
    setTimeout(() => {
      // no interrumpir si la persona ya está escribiendo en el formulario o tiene otro modal abierto
      if (mainForm && mainForm.contains(document.activeElement)) return;
      if ($$('dialog.modal').some(d => d.open)) return;
      if (popupForm) popupForm._t0 = Date.now();
      openDialog(leadModal);
      track('popup_open');
    }, POPUP_DELAY);
  }
})();
