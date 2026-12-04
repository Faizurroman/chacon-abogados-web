/* Libro de Reclamaciones: validación, envío a /api/reclamo y hoja de constancia imprimible. */
(() => {
  'use strict';
  const form = document.getElementById('reclamo-form');
  if (!form) return;
  const ok = document.getElementById('reclamo-ok');
  const status = document.getElementById('r-status');
  const t0 = Date.now();
  const menor = form.elements.menor_de_edad;
  const apodField = document.getElementById('r-apod-field');
  menor.addEventListener('change', () => { apodField.hidden = !menor.checked; form.elements.apoderado.required = menor.checked; });
  form.elements.celular.addEventListener('input', e => {
    let d = e.target.value.replace(/\D/g, '');
    if (d.length > 9 && d.startsWith('51')) d = d.slice(2);
    e.target.value = d.slice(0, 9);
  });

  const checks = {
    nombre: v => v.trim().length >= 3,
    numero_documento: v => v.trim().length >= 8,
    domicilio: v => v.trim().length >= 5,
    celular: v => /^9\d{8}$/.test(v),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    descripcion_bien: v => v.trim().length >= 5,
    detalle: v => v.trim().length >= 10,
    pedido: v => v.trim().length >= 5
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.textContent = '';
    const f = form.elements;
    let first = null;
    Object.entries(checks).forEach(([k, fn]) => {
      const bad = !fn(f[k].value);
      f[k].setAttribute('aria-invalid', String(bad));
      f[k].closest('.field').classList.toggle('invalid', bad);
      if (bad && !first) first = f[k];
    });
    if (menor.checked && !f.apoderado.value.trim()) { f.apoderado.closest('.field').classList.add('invalid'); first = first || f.apoderado; }
    if (!f.acepta.checked) { first = first || f.acepta; }
    if (first) { status.textContent = 'Revisa los campos marcados en rojo.'; first.focus(); return; }

    const payload = {
      nombre: f.nombre.value, tipo_documento: f.tipo_documento.value, numero_documento: f.numero_documento.value,
      domicilio: f.domicilio.value, celular: f.celular.value, email: f.email.value,
      menor_de_edad: menor.checked, apoderado: f.apoderado.value,
      tipo_bien: f.tipo_bien.value, monto: f.monto.value, descripcion_bien: f.descripcion_bien.value,
      tipo: form.querySelector('input[name="tipo"]:checked').value, detalle: f.detalle.value, pedido: f.pedido.value,
      acepta: f.acepta.checked, website: f.website.value, t: Date.now() - t0
    };
    form.classList.add('sending');
    try {
      const demo = location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname);
      const res = demo ? { ok: true, status: 200 } : await fetch('/api/reclamo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const data = demo ? { codigo: 'DEMO-' + new Date().getFullYear(), fecha: new Date().toISOString() } : await res.json().catch(() => ({}));
      form.classList.remove('sending');
      if (!res.ok) { status.textContent = res.status === 429 ? 'Ya recibimos varios envíos desde tu conexión. Intenta más tarde.' : 'No pudimos registrar tu hoja. Escríbenos a estudio@chaconabogados.pe.'; return; }

      const fecha = new Date(data.fecha || Date.now()).toLocaleString('es-PE', { timeZone: 'America/Lima' });
      const el = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; };
      const dl = document.createElement('dl');
      [['Código', data.codigo], ['Fecha', fecha], ['Tipo', payload.tipo === 'queja' ? 'Queja' : 'Reclamo'], ['Consumidor', payload.nombre],
        ['Documento', payload.tipo_documento + ' ' + payload.numero_documento], ['Correo', payload.email], ['Detalle', payload.detalle], ['Pedido', payload.pedido]]
        .forEach(([k, v]) => { dl.append(el('dt', k), el('dd', v)); });
      const print = el('button', 'Imprimir o guardar en PDF', 'btn btn-outline no-print');
      print.type = 'button';
      print.addEventListener('click', () => window.print());
      ok.replaceChildren(
        el('h2', 'Recibimos tu hoja de reclamación', 'h3'),
        el('p', 'Guarda esta constancia. Te responderemos al correo que registraste en un plazo máximo de 15 días hábiles.'),
        dl, print
      );
      form.hidden = true;
      ok.hidden = false;
      ok.focus();
    } catch {
      form.classList.remove('sending');
      status.textContent = 'Sin conexión. Intenta de nuevo en unos minutos.';
    }
  });
})();
