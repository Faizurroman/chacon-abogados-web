/* Panel de leads: login, filtros, cambio de estado, notas y exportación CSV.
   Todo el contenido de los leads se inserta con textContent (nunca innerHTML): viene de visitantes. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const KEY = 'chacon_admin_token';
  const PAGE = 50;
  const AREAS = { corporativo: 'Corporativo', laboral: 'Laboral', litigios: 'Litigios', seguros: 'Seguros y accidentes', 'no-seguro': 'No está seguro' };
  const ESTADOS = { nuevo: 'Nuevo', contactado: 'Contactado', en_proceso: 'En proceso', cliente: 'Cliente', descartado: 'Descartado' };
  let offset = 0;
  let total = 0;

  const token = () => sessionStorage.getItem(KEY) || '';
  const h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    }
    kids.flat().forEach(c => c != null && el.append(c instanceof Node ? c : document.createTextNode(String(c))));
    return el;
  };

  function show(view) {
    $('#login-view').hidden = view !== 'login';
    $('#app-view').hidden = view !== 'app';
    $('#logout').hidden = view !== 'app';
    if (view === 'login') setTimeout(() => $('#password').focus(), 50);
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, { ...opts, headers: { accept: 'application/json', authorization: 'Bearer ' + token(), ...(opts.headers || {}) } });
    if (res.status === 401) { sessionStorage.removeItem(KEY); show('login'); throw new Error('401'); }
    return res;
  }

  /* ---- login ---- */
  $('#login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const st = $('#login-status');
    st.textContent = '';
    const password = $('#password').value;
    if (!password) { st.textContent = 'Escribe la contraseña.'; return; }
    try {
      const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { st.textContent = data.error || 'No se pudo ingresar.'; return; }
      sessionStorage.setItem(KEY, data.token);
      $('#password').value = '';
      show('app');
      load();
    } catch { st.textContent = 'Sin conexión con el servidor.'; }
  });
  $('#logout').addEventListener('click', () => { sessionStorage.removeItem(KEY); show('login'); });

  /* ---- filtros ---- */
  const filters = $('#filters');
  const params = () => {
    const p = new URLSearchParams();
    new FormData(filters).forEach((v, k) => { if (String(v).trim()) p.set(k, String(v).trim()); });
    return p;
  };
  let debounce;
  filters.addEventListener('input', e => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { offset = 0; load(); }, e.target.type === 'search' ? 350 : 0);
  });
  filters.addEventListener('submit', e => e.preventDefault());
  $('#reload').addEventListener('click', () => load());
  $('#prev').addEventListener('click', () => { offset = Math.max(0, offset - PAGE); load(); });
  $('#next').addEventListener('click', () => { if (offset + PAGE < total) { offset += PAGE; load(); } });

  /* ---- export CSV ---- */
  $('#export').addEventListener('click', async () => {
    const p = params(); p.set('format', 'csv');
    try {
      const res = await api('/api/admin/leads?' + p);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const a = h('a', { href: URL.createObjectURL(blob), download: 'leads-chacon-' + new Date().toISOString().slice(0, 10) + '.csv' });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (err) { if (err.message !== '401') alert('No se pudo exportar el CSV.'); }
  });

  /* ---- listado ---- */
  const fmtDate = iso => new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  function renderChips(counts) {
    const ul = $('#chips');
    ul.replaceChildren();
    const current = filters.estado.value;
    const all = Object.values(counts || {}).reduce((a, b) => a + b, 0);
    [['', 'Todos', all], ...Object.entries(ESTADOS).map(([k, v]) => [k, v, (counts || {})[k] || 0])].forEach(([k, label, n]) => {
      ul.append(h('li', {}, h('button', { type: 'button', 'aria-pressed': String(current === k), onclick: () => { filters.estado.value = k; offset = 0; load(); } }, label, ' ', h('b', { text: String(n) }))));
    });
  }

  async function patch(id, body, savedEl) {
    try {
      const res = await api('/api/admin/leads?id=' + encodeURIComponent(id), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      savedEl.textContent = 'Guardado';
      setTimeout(() => { savedEl.textContent = ''; }, 1800);
      return true;
    } catch (err) {
      if (err.message !== '401') savedEl.textContent = 'Error al guardar';
      return false;
    }
  }

  function row(l) {
    const tel = '+51' + l.celular;
    const waText = `Hola ${l.nombre.split(' ')[0]}, te escribimos de Chacón-Año & Cía Abogados por tu consulta en la web.`;
    const savedE = h('span', { class: 'saved', 'aria-live': 'polite' });
    const savedN = h('span', { class: 'saved', 'aria-live': 'polite' });
    const sel = h('select', { 'aria-label': 'Estado de ' + l.nombre }, Object.entries(ESTADOS).map(([k, v]) => h('option', { value: k, selected: l.estado === k ? '' : null, text: v })));
    const tr = h('tr', { class: 'is-' + l.estado });
    sel.addEventListener('change', async () => { if (await patch(l.id, { estado: sel.value }, savedE)) { tr.className = 'is-' + sel.value; } });
    const notas = h('textarea', { 'aria-label': 'Notas sobre ' + l.nombre, placeholder: 'Notas internas' });
    notas.value = l.notas || '';
    notas.addEventListener('change', () => patch(l.id, { notas: notas.value }, savedN));
    const utm = [l.origen === 'popup' ? 'popup' : 'formulario', l.utm_source, l.utm_medium, l.utm_campaign].filter(Boolean);

    tr.append(
      h('td', {}, fmtDate(l.created_at)),
      h('td', {}, h('strong', { text: l.nombre }), h('span', { class: 'sub', text: l.tipo_cliente === 'empresa' ? 'Empresa · RUC ' + (l.ruc || '') : 'Persona' })),
      h('td', {},
        h('a', { href: 'https://wa.me/' + tel.replace('+', '') + '?text=' + encodeURIComponent(waText), target: '_blank', rel: 'noopener', text: tel }),
        h('span', { class: 'sub' }, h('a', { href: 'mailto:' + l.email, text: l.email }))),
      h('td', {}, AREAS[l.area] || 'Sin especificar', h('span', { class: 'sub', text: l.ciudad || '' })),
      h('td', {}, h('div', { class: 'msg', text: l.mensaje || 'Registro rápido desde el popup (sin mensaje).' }), utm.map(t => h('span', { class: 'tag', text: t }))),
      h('td', {}, sel, savedE),
      h('td', {}, notas, savedN)
    );
    return tr;
  }

  async function load() {
    const p = params(); p.set('limit', PAGE); p.set('offset', offset);
    const tbody = $('#rows');
    $('#count').textContent = 'Cargando…';
    try {
      const res = await api('/api/admin/leads?' + p);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      total = data.total;
      renderChips(data.counts);
      tbody.replaceChildren(...(data.rows.length ? data.rows.map(row) : [h('tr', {}, h('td', { class: 'empty', colspan: '7', text: 'No hay consultas con estos filtros.' }))]));
      const from = total ? offset + 1 : 0;
      $('#count').textContent = `${total} consulta${total === 1 ? '' : 's'} · mostrando ${from} a ${Math.min(offset + PAGE, total)}`;
      $('#page').textContent = `Página ${Math.floor(offset / PAGE) + 1} de ${Math.max(1, Math.ceil(total / PAGE))}`;
      $('#prev').disabled = offset === 0;
      $('#next').disabled = offset + PAGE >= total;
    } catch (err) {
      if (err.message !== '401') $('#count').textContent = 'No se pudo cargar: ' + err.message;
    }
  }

  if (location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname)) {
    show('login');
    $('#login-status').textContent = 'Versión de demostración: el panel funciona cuando el sitio está publicado en Vercel y conectado a Supabase.';
    $('#login-form button').disabled = true;
    return;
  }
  if (token()) { show('app'); load(); } else show('login');
})();
