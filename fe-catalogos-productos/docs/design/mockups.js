// Mock del Catálogo UPC: datos reales de data/productos.csv después de la carga.
(function () {
  'use strict';

  const CATS = [
    { code: 'BEB', subs: [['BEB-AGU', 10], ['BEB-ENE', 7], ['BEB-GAS', 10], ['BEB-JUG', 11]] },
    { code: 'LAC', subs: [['LAC-LEC', 10], ['LAC-QUE', 8], ['LAC-YOG', 10]] },
    { code: 'SNK', subs: [['SNK-DUL', 4], ['SNK-GAL', 6], ['SNK-NUE', 4], ['SNK-PAP', 4]] },
    { code: 'LIM', subs: [['LIM-DES', 4], ['LIM-DET', 6], ['LIM-PAP', 5]] },
    { code: 'PAN', subs: [['PAN-DUL', 5], ['PAN-MOL', 4], ['PAN-TOR', 3]] },
  ];
  const total = (c) => c.subs.reduce((n, s) => n + s[1], 0);

  // [id, descripción, UPC, alta]
  const JUG = [
    [9, 'Jugo de Naranja 1L Pack 6', '731135748917', '2025-11-07T14:51:29Z'],
    [20, 'Jugo de Uva 1L', '705515362024', '2025-06-14T14:03:01Z'],
    [29, 'Néctar de Mango 1L Pack 6', '762082634527', '2025-06-06T11:43:16Z'],
    [38, 'Jugo de Manzana 1L', '760214654191', '2025-08-11T16:29:08Z'],
    [54, 'Néctar de Mango 1L', '725025486911', '2025-09-16T15:08:18Z'],
    [58, 'Jugo de Naranja 1L', '742004056101', '2026-02-08T11:14:33Z'],
    [76, 'Néctar de Durazno 330ml', '745843352106', '2026-05-22T17:44:25Z'],
    [50, 'Té Helado Limón 500ml', '641395376723', '2026-03-10T15:20:00Z'],
    [83, 'Jugo de Uva 1L Pack 6', '799392187931', '2025-10-03T09:40:35Z'],
    [84, 'Néctar de Durazno 330ml Pack 6', '794583988427', '2025-04-29T17:38:15Z'],
    [87, 'Jugo de Manzana 1L Pack 6', '728795486099', '2026-05-07T14:24:22Z'],
  ].sort((a, b) => a[1].localeCompare(b[1], 'es'));

  // [id, descripción, UPC, categoría, subcategoría, alta, modificación]
  const PRODUCTS = [
    [1, 'Bebida Energizante Sin Azúcar 473ml Pack 6', '795106933306', 'BEB', 'BEB-ENE', '2025-11-26T17:03:38Z', '2025-11-30T17:03:38Z'],
    [2, 'Leche Entera 1L', '778100434956', 'LAC', 'LAC-LEC', '2026-01-19T13:52:50Z', '2026-01-31T14:36:50Z'],
    [3, 'Galletas Rellenas Vainilla 120g', '762389568662', 'SNK', 'SNK-GAL', '2026-05-01T15:26:47Z', '2026-08-17T22:46:47Z'],
    [4, 'Jabón en Barra Lavandería 350g', '791510590692', 'LIM', 'LIM-DET', '2026-03-30T16:10:26Z', '2026-04-20T00:34:26Z'],
    [5, 'Leche Saborizada Chocolate 250ml', '759238827452', 'LAC', 'LAC-LEC', '2025-03-05T14:37:15Z', '2025-05-06T22:24:15Z'],
    [6, 'Muffin de Arándano 2u', '779350570180', 'PAN', 'PAN-DUL', '2025-06-14T17:16:30Z', '2025-09-16T22:08:30Z'],
    [7, 'Papas Fritas Limón 45g', '780209475501', 'SNK', 'SNK-PAP', '2025-04-07T13:38:53Z', '2025-07-17T19:22:53Z'],
    [8, 'Papas Onduladas Queso 120g', '772361862176', 'SNK', 'SNK-PAP', '2026-05-12T11:25:53Z', '2026-05-21T13:39:53Z'],
    [9, 'Jugo de Naranja 1L Pack 6', '731135748917', 'BEB', 'BEB-JUG', '2025-11-07T14:51:29Z', '2026-02-10T20:23:29Z'],
    [10, 'Suavizante de Telas 1L', '749585628192', 'LIM', 'LIM-DET', '2025-04-07T08:21:32Z', '2025-06-13T11:21:32Z'],
    [111, null, '276483503059', 'SNK', 'SNK-NUE', '2026-03-10T15:20:00Z', '2026-04-02T18:45:00Z'],
  ];

  // Resultado real de buscar «jugo» en el listado cargado.
  const JUGO = [
    [9, 'Jugo de Naranja 1L Pack 6', '731135748917', 'BEB', 'BEB-JUG', '2025-11-07T14:51:29Z', '2026-02-10T20:23:29Z'],
    [20, 'Jugo de Uva 1L', '705515362024', 'BEB', 'BEB-JUG', '2025-06-14T14:03:01Z', '2025-06-21T17:14:01Z'],
    [38, 'Jugo de Manzana 1L', '760214654191', 'BEB', 'BEB-JUG', '2025-08-11T16:29:08Z', '2025-11-17T21:43:08Z'],
    [58, 'Jugo de Naranja 1L', '742004056101', 'BEB', 'BEB-JUG', '2026-02-08T11:14:33Z', '2026-04-17T12:19:33Z'],
    [83, 'Jugo de Uva 1L Pack 6', '799392187931', 'BEB', 'BEB-JUG', '2025-10-03T09:40:35Z', '2025-10-29T18:27:35Z'],
    [87, 'Jugo de Manzana 1L Pack 6', '728795486099', 'BEB', 'BEB-JUG', '2026-05-07T14:24:22Z', '2026-07-30T19:28:22Z'],
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const grp = (u) => `${u[0]} ${u.slice(1, 6)} ${u.slice(6, 11)} ${u[11]}`;
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (iso) => {
    const d = new Date(iso);
    return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  };
  const day = (iso) => fmt(iso).slice(0, 10);
  const icon = (id) => `<svg class="i" aria-hidden="true"><use href="#i-${id}" /></svg>`;
  const aisle = (c) => `<span class="aisle" style="--c: var(--aisle-${c})">${c}</span>`;
  const desc = (d) => (d ? d : '<span class="null">Sin descripción</span>');

  // ---------- Código de barras UPC-A ----------
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const R = L.map((s) => [...s].map((b) => (b === '1' ? '0' : '1')).join(''));

  function barcode(upc, m) {
    const d = [...upc].map(Number);
    const bits = '101' + d.slice(0, 6).map((x) => L[x]).join('') + '01010' + d.slice(6).map((x) => R[x]).join('') + '101';
    const q = 9;
    const hb = 26 * m;
    const W = (95 + 2 * q) * m;
    const H = hb + 8 * m;
    const fs = 6.4 * m;
    let rects = '';
    for (let i = 0; i < 95; i++) {
      if (bits[i] !== '1') continue;
      let w = 1;
      while (bits[i + w] === '1') w++;
      const long = i < 10 || (i >= 45 && i < 50) || i >= 85;
      rects += `<rect x="${(q + i) * m}" y="0" width="${w * m}" height="${long ? hb + 4.5 * m : hb}" />`;
      i += w - 1;
    }
    const y = hb + 6.9 * m;
    const t = (x, s, anchor, len) =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}"${len ? ` textLength="${len}" lengthAdjust="spacing"` : ''}>${s}</text>`;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Código de barras ${grp(upc)}">
      <g fill="#1a2138">${rects}</g>
      <g fill="#1a2138" font-family="Archivo, sans-serif" font-size="${fs}" font-weight="550" style="font-variant-numeric: tabular-nums">
        ${t((q - 1.5) * m, d[0], 'end')}
        ${t((q + 27.5) * m, upc.slice(1, 6), 'middle', 27 * m)}
        ${t((q + 67.5) * m, upc.slice(6, 11), 'middle', 27 * m)}
        ${t((q + 96.5) * m, d[11], 'start')}
      </g></svg>`;
  }

  // Marca: mini código de barras sobre el riel amarillo.
  function mark(s, dark) {
    const [bg, fg] = dark ? ['#fff', '#1a2138'] : ['#1a2138', '#fff'];
    const bars = [[5, 2], [9, 1], [12, 3], [17, 1], [20, 2], [24, 1], [27, 2]];
    const r = bars.map(([x, w]) => `<rect x="${x}" y="6" width="${w}" height="16" fill="${fg}" />`).join('');
    return `<svg width="${s}" height="${s}" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="7" fill="${bg}" />${r}
      <rect x="5" y="25" width="24" height="3" rx="1" fill="#ffd23f" /></svg>`;
  }

  // ---------- Barra lateral ----------
  function sidebar(current, role, collapsed) {
    const items = [
      ['catalog', 'Catálogo', 'cols'],
      ['products', 'Productos', 'list'],
    ];
    if (role === 'admin') items.push(['users', 'Usuarios', 'users']);
    const nav = items
      .map(
        ([k, label, ic]) =>
          `<a href="#"${k === current ? ' aria-current="page"' : ''}${collapsed ? ` title="${label}"` : ''}>${icon(ic)}<span class="lbl">${label}</span></a>`,
      )
      .join('');
    const toggle = collapsed ? 'Expandir menú' : 'Contraer menú';
    return `<aside class="side${collapsed ? ' is-collapsed' : ''}" aria-label="Navegación">
      <div class="side-head">
        <a class="brand side-brand" href="#" aria-label="Catálogo UPC, ir al catálogo">${mark(28, true)}<span class="wordmark">Catálogo UPC</span></a>
        <button class="side-toggle" aria-label="${toggle}" title="${toggle}" aria-expanded="${collapsed ? 'false' : 'true'}">${icon('panel')}</button>
      </div>
      <nav class="side-nav" aria-label="Principal">${nav}</nav>
    </aside>`;
  }

  // ---------- Encabezado: buscador y menú de usuario ----------
  // El botón ya dice quién es; el menú solo agrega lo que falta: rol y salida.
  let menuCount = 0;
  function appbar(role, open, q) {
    const email = role === 'admin' ? 'admin@prueba.local' : 'manager@prueba.local';
    const [user, domain] = email.split('@');
    const badge =
      role === 'admin'
        ? '<span class="role role-admin">Administrador</span>'
        : '<span class="role role-manager">Manager</span>';
    const id = `um-${++menuCount}`;
    const menu = open
      ? `<div class="user-menu" id="${id}" role="menu">
          <div class="um-role"><span>Rol</span>${badge}</div>
          <button class="um-logout" role="menuitem">${icon('logout')}Cerrar sesión</button>
        </div>`
      : '';
    return `<header class="appbar">
      <div class="search" role="search">
        ${icon('search')}
        <input class="input" type="search" placeholder="Buscar productos por descripción o UPC" aria-label="Buscar productos" value="${q}" />
        ${q ? '' : '<span class="kbd" aria-hidden="true">/</span>'}
      </div>
      <div class="acct">
        <button class="acct-btn" aria-haspopup="menu" aria-expanded="${open ? 'true' : 'false'}" aria-controls="${id}" aria-label="Cuenta de ${email}">
          <span class="avatar">${user[0].toUpperCase()}</span>
          <span class="acct-text"><span class="acct-name">${user}</span><span class="acct-domain">@${domain}</span></span>
          <svg class="i acct-chev" aria-hidden="true"><use href="#i-chev" /></svg>
        </button>${menu}
      </div>
    </header>`;
  }

  // ---------- Columnas del catálogo ----------
  function miller() {
    const row = (code, n, c, sel) =>
      `<a class="m-row" href="#" style="--c: var(--aisle-${c})"${sel ? ' aria-selected="true"' : ''}>
        <span class="bar"></span><span class="code">${code}</span><span class="num">${n}</span>${icon('chev')}</a>`;
    const col1 = CATS.map((c) => row(c.code, total(c), c.code, c.code === 'BEB')).join('');
    const col2 = CATS[0].subs.map(([s, n]) => row(s, n, 'BEB', s === 'BEB-JUG')).join('');
    const col3 = JUG.map(
      ([, d, u, a]) =>
        `<a class="p-row" href="#"><b>${d}</b><span class="upc">${grp(u)}</span><span class="date num">Alta ${day(a)}</span></a>`,
    ).join('');
    return `
      <div class="m-col" role="listbox" aria-label="Categorías"><div class="m-col-head"><span>Categorías</span><span class="num">5</span></div>${col1}</div>
      <div class="m-col" role="listbox" aria-label="Subcategorías de BEB"><div class="m-col-head"><span>Subcategorías de BEB</span><span class="num">4</span></div>${col2}</div>
      <div class="m-col"><div class="m-col-head"><span>Productos en BEB-JUG</span><span class="num">11</span></div>${col3}</div>`;
  }

  // ---------- Tabla de productos ----------
  function productTable(role, rows) {
    const head = `<thead><tr><th>Descripción</th><th>UPC</th><th>Categoría</th><th>Subcategoría</th><th>Alta (UTC)</th><th>Modificación (UTC)</th><th class="actions"><span class="sr-only">Acciones</span></th></tr></thead>`;
    const body = rows
      .map(([id, d, u, c, s, a, m]) => {
        const name = d || `producto ${id}`;
        const acts =
          role === 'admin'
            ? `<a class="btn btn-ghost btn-icon" href="#" aria-label="Ver ${name}" title="Ver">${icon('eye')}</a><a class="btn btn-ghost btn-icon" href="#" aria-label="Editar ${name}" title="Editar">${icon('pencil')}</a><button class="btn btn-ghost btn-icon btn-danger-outline" aria-label="Eliminar ${name}" title="Eliminar">${icon('trash')}</button>`
            : `<a class="btn btn-ghost btn-sm" href="#">${icon('eye')}Ver</a>`;
        return `<tr><td class="desc">${desc(d)}</td><td><span class="upc">${grp(u)}</span></td><td>${aisle(c)}</td><td>${s}</td><td class="date">${fmt(a)}</td><td class="date">${fmt(m)}</td><td class="actions">${acts}</td></tr>`;
      })
      .join('');
    return head + `<tbody>${body}</tbody>`;
  }

  // ---------- Línea gráfica: colores con su contraste real ----------
  function lum(hex) {
    const c = hex.match(/\w\w/g).map((h) => {
      const v = parseInt(h, 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return ((x + 0.05) / (y + 0.05)).toFixed(1);
  };
  function swatch([name, hex, use, against]) {
    const vs = against ? `${ratio(hex, against[1])}:1 ${against[0]}` : '';
    return `<div class="swatch"><div class="chip" style="background:${hex}"></div><div class="meta"><b>${name}</b><span>${hex}, ${use}</span>${vs ? `<br /><span>${vs}</span>` : ''}</div></div>`;
  }
  const BASE = [
    ['Tinta', '#1a2138', 'texto y botón principal', ['sobre papel', '#f2f4f7']],
    ['Grafito', '#586176', 'texto secundario', ['sobre blanco', '#ffffff']],
    ['Línea', '#d8dde6', 'bordes y divisiones'],
    ['Papel', '#f2f4f7', 'fondo de la aplicación'],
    ['Superficie', '#ffffff', 'paneles y tablas'],
    ['Señal', '#ffd23f', 'dónde estás', ['con tinta', '#1a2138']],
  ];
  const STATE = [
    ['Error', '#b42318', 'mensajes y borrar', ['sobre blanco', '#ffffff']],
    ['Error suave', '#fdecea', 'fondo de error'],
    ['Éxito', '#1c7c54', 'confirmaciones', ['sobre blanco', '#ffffff']],
    ['Aviso', '#8a5100', 'sesión vencida', ['sobre aviso suave', '#fff4e0']],
    ['Señal suave', '#fff3bf', 'fila elegida'],
    ['Tinta 2', '#2b3352', 'botón al pasar el cursor', ['sobre blanco', '#ffffff']],
  ];
  const AISLE_HEX = { BEB: '#2563c9', LAC: '#6e56cf', SNK: '#d2602a', LIM: '#13896f', PAN: '#9a6a14' };

  // ---------- Montaje ----------
  function render() {
    $('#swatches').innerHTML = BASE.map(swatch).join('');
    $('#swatches-state').innerHTML = STATE.map(swatch).join('');
    $('#aisles').innerHTML = CATS.map(
      (c) =>
        `<div class="aisle-card" style="--c:${AISLE_HEX[c.code]}"><b>${c.code}</b><p class="note">${total(c)} productos, ${c.subs.length} subcategorías</p><p class="note">${AISLE_HEX[c.code]}, ${ratio(AISLE_HEX[c.code], '#ffffff')}:1 sobre blanco</p></div>`,
    ).join('');

    $$('[data-topbar]').forEach((el) => {
      const frame = el.parentElement;
      const collapsed = el.dataset.collapsed === 'true';
      frame.classList.add('has-side');
      if (collapsed) frame.classList.add('is-collapsed');
      const page = frame.querySelector(':scope > .page');
      const main = document.createElement('div');
      main.className = 'main';
      main.innerHTML = appbar(el.dataset.role, el.dataset.open === 'true', el.dataset.q || '');
      frame.insertBefore(main, page);
      main.appendChild(page);
      el.outerHTML = sidebar(el.dataset.topbar, el.dataset.role, collapsed);
    });
    $$('[data-mark]').forEach((el) => (el.outerHTML = mark(Number(el.dataset.mark))));
    $$('[data-barcode]').forEach((el) => (el.innerHTML = barcode(el.dataset.barcode, Number(el.dataset.m))));

    $('#miller').innerHTML = miller();
    $('#t-admin').innerHTML = productTable('admin', PRODUCTS);
    $('#t-mgr').innerHTML = productTable('manager', JUGO);
    $('#t-del').innerHTML = productTable('admin', PRODUCTS.slice(4, 10));

    $('#sk-body').innerHTML = [62, 48, 70, 54, 66]
      .map(
        (w) =>
          `<tr><td><span class="sk" style="width:${w}%"></span></td><td><span class="sk" style="width:110px"></span></td><td><span class="sk" style="width:48px"></span></td><td><span class="sk" style="width:96px"></span></td></tr>`,
      )
      .join('');

    $('#m-subs').innerHTML = CATS[0].subs
      .map(
        ([s, n]) =>
          `<a class="m-row" href="#" style="--c: var(--aisle-BEB)"><span class="bar"></span><span class="code">${s}</span><span class="num">${n}</span>${icon('chev')}</a>`,
      )
      .join('');
    $('#m-cards').innerHTML = PRODUCTS.slice(0, 7)
      .map(
        ([, d, u, c, s]) =>
          `<li><a class="m-card" href="#"><b>${desc(d)}</b><span class="row">${aisle(c)}<span class="muted">${s}</span><span class="upc">${grp(u)}</span></span></a></li>`,
      )
      .join('');
  }

  // #solo=<id>: deja visible un solo bloque, para capturas.
  function solo() {
    const m = location.hash.match(/solo=([\w-]+)/);
    if (!m) return;
    const target = document.getElementById(m[1]);
    if (!target) return;
    document.body.classList.add('solo');
    const section = target.closest('.board-section');
    $$('.board > *').forEach((el) => el !== section && el.classList.add('solo-hide'));
    if (target !== section) {
      [...section.children].forEach((el) => el !== target && el.classList.add('solo-hide'));
    }
  }

  render();
  solo();
})();
