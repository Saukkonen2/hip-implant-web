/*
 * Femur Implant Simulation: a página.
 * Estática linear de uma prótese femoral numa pelve real. Os resultados de cada combinação dos controles são a
 * soma ponderada de quatro casos unitários do Ansys (fêmur UX, UY, UZ = 1 mm e a gravidade). Duas alças cortam o
 * volume em geometria, malha e resultado. Os dados (data/model.bin) vêm de prep/build.py; os textos, de i18n/.
 */
(() => {
  'use strict';

  const LANGS = [['pt', 'Português', 'pt-BR'], ['en', 'English', 'en'], ['es', 'Español', 'es'], ['it', 'Italiano', 'it']];
  const BANDS = ['#0000FF', '#00B2FF', '#00FFFF', '#00FFB2', '#00FF00', '#B2FF00', '#FFFF00', '#FFB200', '#FF0000'];
  const BODY_COLORS = ['#D9C9A3', '#C2A878', '#8E9BAA', '#B9C8D6'];
  const IMPLANT = 3;
  const SEED = 0x5EED2026;
  const QR_LIBRARY = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  const QR_INTEGRITY = 'sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==';
  const LOADS = [['fx', 'femur.x', 'UX', 0], ['fy', 'femur.y', 'UY', 1], ['fz', 'femur.z', 'UZ', 2]];
  const RANGE = 20;
  const MODES = [['livre', 'mode.free', 'M7 11V7a5 5 0 0 1 9.6-2M5 11h14v10H5z'], ['travado', 'mode.locked', 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z'], ['movido', 'mode.moved', 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4']];
  const stroke = (d, size) => '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const ICON = {
    info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.2v.1"/></svg>',
    qr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6"/></svg>',
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    moon: stroke('M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'),
    globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    caret: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    close: stroke('M5 5l14 14M19 5L5 19', 20),
    u: stroke('M4 20L20 4M14 4h6v6'),
    vm: stroke('M4 20V10M10 20V4M16 20v-7M22 20H2'),
    all: stroke('M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4'),
    implant: stroke('M9 3h6l-1 8 2 10h-8l2-10z'),
    axis: stroke('M4 12h16M16 8l4 4-4 4'),
    deform: stroke('M4 18c4-12 12-12 16 0', 14),
    geometry: stroke('M12 3l8 4.5v9L12 21l-8-4.5v-9z', 14),
    mesh: stroke('M3 3h18v18H3zM3 12h18M12 3v18M3 3l18 18', 14),
    result: stroke('M4 20V10M10 20V4M16 20v-7M22 20H2', 14),
    gravity: stroke('M12 3v14M7 12l5 5 5-5M5 21h14'),
    restore: stroke('M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4')
  };

  // ---------------------------------------------------------------- estado
  const DEFAULTS = () => ({ qty: 'vm', scope: 0, axis: 0, a: 0.36, b: 0.64, gap: 12, scale: 1, grav: true, loads: { fx: ['livre', 0], fy: ['movido', 20], fz: ['movido', 10] } });
  const state = Object.assign({ panel: null, langOpen: false, share: false, failed: '' }, DEFAULTS());
  const stored = (key) => { try { return localStorage.getItem('fis.' + key); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem('fis.' + key, value); } catch (e) { /* sem armazenamento */ } };
  state.theme = stored('theme') === 'dark' ? 'dark' : 'light';
  const browser = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  state.lang = LANGS.some((l) => l[0] === stored('lang')) ? stored('lang') : (LANGS.some((l) => l[0] === browser) ? browser : 'en');

  const catalogs = {};
  let model = null;
  const home = () => ({ yaw: -0.55, pitch: 0.22, zoom: 1, px: 0, py: 0 });
  let view = home();
  const refs = {};
  let gl = null, glFailed = false, gpu = null, attrs = null, uniforms = null, dirty = true, pending = 0, dn = null, grabbed = null, qrLoading = null;
  const touches = new Map();
  let pinch = null;

  // ---------------------------------------------------------------- textos e números
  function t(key, vars) {
    const table = catalogs[state.lang] || {};
    let text = key in table ? table[key] : (catalogs.pt && key in catalogs.pt ? catalogs.pt[key] : key);
    if (vars) Object.keys(vars).forEach((k) => { text = text.split('{' + k + '}').join(vars[k]); });
    return text;
  }
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  function fmt(v) {
    if (v === 0) return '0';
    const a = Math.abs(v);
    return a >= 0.01 && a < 1e5 ? String(+v.toPrecision(5)) : v.toExponential(4);
  }
  const short = (v) => (Math.abs(v) < 1e-6 ? '0' : fmt(+v.toPrecision(4)));

  // ---------------------------------------------------------------- DOM
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    kids.flat(Infinity).forEach((k) => { if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k))); });
    return e;
  }
  const svg = (markup) => { const box = document.createElement('span'); box.innerHTML = markup; box.style.display = 'contents'; return box; };
  const html = (tag, attrs, markup) => h(tag, Object.assign({}, attrs, { html: markup }));

  function set(changes, how) {
    Object.assign(state, changes);
    if (how === 'light') { light(); return; }
    render();
  }

  function mode() {
    const w = window.innerWidth, ht = window.innerHeight;
    if (ht < 520 && w < 1100 && w > ht) return 'wide';
    return w < 700 ? 'tall' : 'desk';
  }

  // ---------------------------------------------------------------- dados
  function unscramble(bytes) {
    let x = SEED;
    for (let i = 0; i < bytes.length; i += 4) {
      x = (x ^ (x << 13)) >>> 0; x = (x ^ (x >>> 17)) >>> 0; x = (x ^ (x << 5)) >>> 0;
      bytes[i] ^= x & 255;
      if (i + 1 < bytes.length) bytes[i + 1] ^= (x >>> 8) & 255;
      if (i + 2 < bytes.length) bytes[i + 2] ^= (x >>> 16) & 255;
      if (i + 3 < bytes.length) bytes[i + 3] ^= x >>> 24;
    }
    return bytes;
  }

  function loadModel() {
    if (typeof DecompressionStream === 'undefined') { set({ failed: 'message.unpack' }); return; }
    fetch('data/model.bin').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((buffer) => new Response(new Blob([unscramble(new Uint8Array(buffer))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      .then((buffer) => { model = parse(buffer); render(); })
      .catch(() => set({ failed: 'message.load_failed' }));
  }

  function parse(buf) {
    const hl = new DataView(buf).getUint32(4, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    const kinds = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array, int16: Int16Array };
    const m = Object.assign({}, head);
    head.blocks.forEach((b) => { m[b[0]] = new kinds[b[1]](buf, 8 + hl + b[2], b[3]); });
    const n = head.nodes, nc = head.cases, T = m.tet;
    m.pos = new Float32Array(3 * n);
    for (let i = 0; i < 3 * n; i++) { const k = i % 3; m.pos[i] = head.lo[k] + (head.hi[k] - head.lo[k]) * m.pos16[i] / 65535; }
    m.cu = []; m.cs = [];
    for (let c = 0; c < nc; c++) {
      const a = new Float32Array(3 * n);
      for (let i = 0; i < 3 * n; i++) a[i] = m.uq[3 * c * n + i] * m.us[3 * c + i % 3];
      m.cu.push(a); m.cs.push(m.s.subarray(6 * c * n, 6 * (c + 1) * n));
    }
    const nb = new Uint8Array(n);
    for (let e = 0; e < head.tets; e++) for (let q = 0; q < 4; q++) nb[T[4 * e + q]] = m.tbody[e];
    const pairs = [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]], keys = new Float64Array(6 * head.tets);
    for (let e = 0; e < head.tets; e++) for (let q = 0; q < 6; q++) { const a = T[4 * e + pairs[q][0]], b = T[4 * e + pairs[q][1]]; keys[6 * e + q] = a < b ? a * n + b : b * n + a; }
    keys.sort();
    let ne = 0;
    for (let k = 0; k < keys.length; k++) if (k === 0 || keys[k] !== keys[k - 1]) keys[ne++] = keys[k];
    m.ea = new Uint32Array(ne); m.eb = new Uint32Array(ne);
    for (let k = 0; k < ne; k++) { m.ea[k] = Math.floor(keys[k] / n); m.eb[k] = keys[k] - m.ea[k] * n; }
    const node = new Float32Array(12 * n);
    for (let i = 0; i < n; i++) { const o = 12 * i; node[o] = m.pos[3 * i]; node[o + 1] = m.pos[3 * i + 1]; node[o + 2] = m.pos[3 * i + 2]; node[o + 8] = 1; node[o + 9] = nb[i]; }
    const surf = new Float32Array(12 * head.rv);
    for (let r = 0; r < head.rv; r++) {
      const i = m.rvnode[r], o = 12 * r;
      surf.set(node.subarray(12 * i, 12 * i + 12), o);
      surf[o + 6] = m.rvnorm[3 * r] / 127; surf[o + 7] = m.rvnorm[3 * r + 1] / 127; surf[o + 8] = m.rvnorm[3 * r + 2] / 127;
    }
    m.nb = nb; m.node = node; m.surf = surf;
    m.cur = { u: new Float32Array(3 * n), s: new Float32Array(6 * n), vm: new Float32Array(n), um: new Float32Array(n), key: '' };
    m.center = [0, 1, 2].map((k) => (head.lo[k] + head.hi[k]) / 2);
    m.radius = Math.hypot(head.hi[0] - head.lo[0], head.hi[1] - head.lo[1], head.hi[2] - head.lo[2]) / 2;
    return m;
  }

  // ---------------------------------------------------------------- superposição
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      const tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let v = M[r][n]; for (let k = r + 1; k < n; k++) v -= M[r][k] * x[k]; x[r] = v / M[r][r]; }
    return x;
  }

  // Pesos dos casos; numa direção livre, o peso zera a reação: Σ α_j R_ji + g R_gi = 0.
  function alphas() {
    const R = model.K, a = [0, 0, 0], g = state.grav ? 1 : 0, free = [];
    LOADS.forEach((l, i) => { const L = state.loads[l[0]]; if (L[0] === 'movido') a[i] = L[1]; else if (L[0] === 'livre') free.push(i); });
    if (free.length) {
      const fixed = [0, 1, 2].filter((j) => free.indexOf(j) < 0);
      const x = solve(free.map((i) => free.map((j) => R[j][i])), free.map((i) => -(g * model.rg[i] + fixed.reduce((s, j) => s + a[j] * R[j][i], 0))));
      free.forEach((i, k) => { a[i] = x[k]; });
    }
    return { a: a.concat([g]), react: [0, 1, 2].map((i) => a[0] * R[0][i] + a[1] * R[1][i] + a[2] * R[2][i] + g * model.rg[i]) };
  }

  // Soma dos casos e extremos como o Mechanical: von Mises das componentes médias nos cantos e, no meio de cada
  // aresta, das componentes médias dos dois cantos.
  function apply(al) {
    const M = model, C = M.cur, key = al.join(',');
    if (C.key === key) return C;
    const n = M.nodes, U = C.u, S = C.s;
    U.fill(0); S.fill(0);
    al.forEach((w, c) => {
      if (!w) return;
      const cu = M.cu[c], cs = M.cs[c];
      for (let i = 0; i < 3 * n; i++) U[i] += w * cu[i];
      for (let i = 0; i < 6 * n; i++) S[i] += w * cs[i];
    });
    const vmOf = (a, b) => {
      const sx = (S[6 * a] + S[6 * b]) / 2, sy = (S[6 * a + 1] + S[6 * b + 1]) / 2, sz = (S[6 * a + 2] + S[6 * b + 2]) / 2;
      const xy = (S[6 * a + 3] + S[6 * b + 3]) / 2, yz = (S[6 * a + 4] + S[6 * b + 4]) / 2, xz = (S[6 * a + 5] + S[6 * b + 5]) / 2;
      return Math.sqrt(0.5 * ((sx - sy) * (sx - sy) + (sy - sz) * (sy - sz) + (sz - sx) * (sz - sx)) + 3 * (xy * xy + yz * yz + xz * xz));
    };
    const st = [0, 1].map(() => ({ vmmin: Infinity, vmmax: -Infinity, umin: Infinity, umax: -Infinity }));
    const take = (r, v, w, at) => {
      if (v < r.vmmin) { r.vmmin = v; r.vmminAt = at; }
      if (v > r.vmmax) { r.vmmax = v; r.vmmaxAt = at; }
      if (w < r.umin) { r.umin = w; r.uminAt = at; }
      if (w > r.umax) { r.umax = w; r.umaxAt = at; }
    };
    for (let i = 0; i < n; i++) {
      const v = vmOf(i, i), w = Math.hypot(U[3 * i], U[3 * i + 1], U[3 * i + 2]);
      C.vm[i] = v; C.um[i] = w;
      take(st[0], v, w, [i, i]);
      if (M.nb[i] === IMPLANT) take(st[1], v, w, [i, i]);
    }
    for (let k = 0; k < M.ea.length; k++) {
      const a = M.ea[k], b = M.eb[k], v = vmOf(a, b);
      if (v < st[0].vmmin) { st[0].vmmin = v; st[0].vmminAt = [a, b]; }
      if (M.nb[a] === IMPLANT && v < st[1].vmmin) { st[1].vmmin = v; st[1].vmminAt = [a, b]; }
    }
    C.stats = st; C.key = key;
    for (let i = 0; i < n; i++) {
      const o = 12 * i;
      M.node[o + 3] = U[3 * i]; M.node[o + 4] = U[3 * i + 1]; M.node[o + 5] = U[3 * i + 2]; M.node[o + 10] = C.vm[i]; M.node[o + 11] = C.um[i];
    }
    for (let r = 0; r < M.rv; r++) {
      const o = 12 * r, p = 12 * M.rvnode[r];
      for (const k of [3, 4, 5, 10, 11]) M.surf[o + k] = M.node[p + k];
    }
    dirty = true;
    return C;
  }
  const current = () => apply(alphas().a);

  // ---------------------------------------------------------------- corte
  function cut(ax, c) {
    const M = model, P = M.pos, T = M.tet, B = M.tbody, n = M.nodes;
    if (!dn) dn = new Float32Array(n);
    for (let i = 0; i < n; i++) dn[i] = P[3 * i + ax] - c;
    const tri = { i: [], t: [], b: [] }, line = { i: [], t: [], b: [] }, pt = [];
    const put = (k, i, j) => { pt[2 * k] = i; pt[2 * k + 1] = j; };
    const emit = (o, ks, b) => { for (let r = 0; r < ks.length; r++) { const i = pt[2 * ks[r]], j = pt[2 * ks[r] + 1]; o.i.push(i, j); o.t.push(dn[i] / (dn[i] - dn[j])); o.b.push(b); } };
    const quadT = [0, 1, 2, 0, 2, 3], quadL = [0, 1, 1, 2, 2, 3, 3, 0], triT = [0, 1, 2], triL = [0, 1, 1, 2, 2, 0];
    const pos = [0, 0, 0, 0], neg = [0, 0, 0, 0];
    for (let e = 0; e < M.tets; e++) {
      let np = 0, nn = 0;
      for (let q = 0; q < 4; q++) { const i = T[4 * e + q]; if (dn[i] >= 0) pos[np++] = i; else neg[nn++] = i; }
      if (np === 0 || nn === 0) continue;
      if (np === 2) {
        put(0, pos[0], neg[0]); put(1, pos[0], neg[1]); put(2, pos[1], neg[1]); put(3, pos[1], neg[0]);
        emit(tri, quadT, B[e]); emit(line, quadL, B[e]);
      } else {
        const lone = np === 1 ? pos[0] : neg[0], rest = np === 1 ? neg : pos;
        put(0, lone, rest[0]); put(1, lone, rest[1]); put(2, lone, rest[2]);
        emit(tri, triT, B[e]); emit(line, triL, B[e]);
      }
    }
    const pack = (o) => ({ i: Uint32Array.from(o.i), t: Float32Array.from(o.t), b: Uint8Array.from(o.b) });
    return { tri: pack(tri), line: pack(line) };
  }
  function fillCut(g, ax) {
    const P = model.pos, C = model.cur, nv = g.t.length, out = new Float32Array(12 * nv);
    for (let v = 0; v < nv; v++) {
      const i = g.i[2 * v], j = g.i[2 * v + 1], s = g.t[v], o = 12 * v;
      for (let q = 0; q < 3; q++) { out[o + q] = P[3 * i + q] + s * (P[3 * j + q] - P[3 * i + q]); out[o + 3 + q] = C.u[3 * i + q] + s * (C.u[3 * j + q] - C.u[3 * i + q]); }
      out[o + 6 + ax] = 1; out[o + 9] = g.b[v];
      out[o + 10] = C.vm[i] + s * (C.vm[j] - C.vm[i]); out[o + 11] = C.um[i] + s * (C.um[j] - C.um[i]);
    }
    return out;
  }
  function planes() {
    const ax = state.axis, lo = model.lo[ax], hi = model.hi[ax];
    return { ax, ca: lo + state.a * (hi - lo), cb: lo + state.b * (hi - lo) };
  }

  // ---------------------------------------------------------------- barra
  function renderBar() {
    const bar = document.getElementById('bar');
    const langButton = h('button', {
      type: 'button', class: 'tool lang-button', 'aria-haspopup': 'menu', 'aria-expanded': String(state.langOpen), 'aria-label': t('bar.language'),
      title: t('bar.language_tip'), onclick: (e) => { e.stopPropagation(); set({ langOpen: !state.langOpen }); }
    }, svg(ICON.globe), state.lang.toUpperCase(), svg(ICON.caret));
    const menu = state.langOpen ? h('div', { class: 'lang-menu', role: 'menu', 'aria-label': t('bar.language') },
      LANGS.map((l) => h('button', { type: 'button', class: 'lang-item', role: 'menuitemradio', 'aria-checked': String(l[0] === state.lang), lang: l[2], onclick: () => chooseLanguage(l[0]) },
        h('b', null, l[0].toUpperCase()), l[1]))) : null;
    bar.replaceChildren(
      h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('strong', { class: 'brand' }, 'Femur Implant Simulation'),
      h('span', { class: 'case' }, t('case.name')),
      h('span', { class: 'spacer', style: { flex: '1 1 auto' } }),
      h('button', { type: 'button', class: 'tool', 'aria-label': t('bar.share'), title: t('bar.share_tip'), onclick: () => set({ share: true }) }, svg(ICON.qr)),
      h('button', {
        type: 'button', class: 'tool', role: 'switch', 'aria-checked': String(state.theme === 'dark'), 'aria-label': t('bar.dark'), title: t('bar.theme_tip'),
        onclick: () => { const theme = state.theme === 'dark' ? 'light' : 'dark'; store('theme', theme); set({ theme }); }
      }, svg(ICON.sun), h('span', { class: 'switch-track', 'aria-hidden': 'true' }, h('span', { class: 'switch-knob' })), svg(ICON.moon)),
      h('span', { class: 'lang' }, langButton, menu)
    );
  }
  function chooseLanguage(code) {
    store('lang', code);
    loadCatalog(code).then(() => set({ lang: code, langOpen: false }));
  }

  // ---------------------------------------------------------------- coluna
  const opt = (on, label, pick, attrs) => h('button', Object.assign({ type: 'button', class: 'opt', 'aria-pressed': String(on), onclick: pick }, attrs || {}), label);
  const groupHead = (title, note) => h('div', { class: 'group-head' }, h('span', { class: 'group-title' }, title), note || null);

  function renderColumn() {
    const column = document.getElementById('column'), s = state, kids = [];
    kids.push(h('div', { class: 'title-row' }, h('h1', null, t('main.title')), infoButton('desk')));
    kids.push(h('section', { class: 'group' }, groupHead(t('result.title')),
      h('div', { class: 'seg' },
        opt(s.qty === 'u', [svg(ICON.u), t('result.u')], () => set({ qty: 'u' }), { title: t('result.u_tip') }),
        opt(s.qty === 'vm', [svg(ICON.vm), t('result.vm')], () => set({ qty: 'vm' }), { title: t('result.vm_tip') })),
      h('div', { class: 'seg' },
        opt(s.scope === 0, [svg(ICON.all), t('scope.all')], () => set({ scope: 0 }), { title: t('scope.all_tip') }),
        opt(s.scope === IMPLANT, [svg(ICON.implant), t('scope.implant')], () => set({ scope: IMPLANT }), { title: t('scope.implant_tip') }))));

    refs.thumbA = h('button', { type: 'button', class: 'thumb', 'aria-label': t('cut.a'), title: t('cut.a_tip'), 'aria-valuetext': '', onkeydown: (e) => keySlide('a', e) }, h('span'));
    refs.thumbB = h('button', { type: 'button', class: 'thumb', 'aria-label': t('cut.b'), title: t('cut.b_tip'), onkeydown: (e) => keySlide('b', e) }, h('span'));
    refs.zGeo = h('span', { class: 'zone z-geo' }); refs.zMesh = h('span', { class: 'zone z-mesh' }); refs.zRes = h('span', { class: 'zone z-res' });
    refs.track = h('div', { class: 'track' }, refs.zGeo, refs.zMesh, refs.zRes, refs.thumbA, refs.thumbB);
    [['a', refs.thumbA], ['b', refs.thumbB]].forEach((q) => {
      q[1].addEventListener('pointerdown', (e) => { q[1].setPointerCapture(e.pointerId); grabbed = q[0]; slide(q[0], e.clientX); });
      q[1].addEventListener('pointermove', (e) => { if (grabbed === q[0]) slide(q[0], e.clientX); });
      ['pointerup', 'pointercancel'].forEach((type) => q[1].addEventListener(type, () => { grabbed = null; }));
    });
    refs.gapOut = h('output', null, s.gap + ' mm');
    kids.push(h('section', { class: 'group' }, groupHead(t('cut.title')),
      h('div', { class: 'seg' }, ['X', 'Y', 'Z'].map((name, i) => opt(s.axis === i, [svg(ICON.axis), name], () => set({ axis: i }), { title: t('cut.axis_tip', { axis: name }) }))),
      refs.track,
      h('div', { class: 'zones' }, h('span', null, svg(ICON.geometry), t('zone.geometry')), h('span', null, svg(ICON.mesh), t('zone.mesh')), h('span', null, svg(ICON.result), t('zone.result'))),
      h('label', { class: 'slider', title: t('cut.gap_tip') }, t('cut.gap'),
        h('input', { type: 'range', min: 0, max: 40, step: 1, value: s.gap, oninput: (e) => { set({ gap: Number(e.target.value) }, 'light'); } }), refs.gapOut)));
    placeThumbs();

    kids.push(h('section', { class: 'load deform' }, h('span', { class: 'group-title' }, t('deform.title')),
      h('div', { class: 'seg' }, [0, 1, 2, 5].map((k) => opt(s.scale === k, k === 0 ? t('deform.0') : k + '×', () => set({ scale: k }),
        { title: k === 0 ? t('deform.0_tip') : k === 1 ? t('deform.1_tip') : t('deform.k_tip', { k }) })))));

    refs.loadOut = {}; refs.freeOut = {};
    const rows = LOADS.map((l) => {
      const cur = s.loads[l[0]], change = (m, v, how) => set({ loads: Object.assign({}, state.loads, { [l[0]]: [m, v] }) }, how);
      const kids2 = [h('div', { class: 'load' }, h('span', { class: 'load-name' }, t(l[1])),
        h('div', { class: 'seg', role: 'radiogroup', 'aria-label': t(l[1]) }, MODES.map((m) => h('button', {
          type: 'button', class: 'opt', role: 'radio', 'aria-checked': String(cur[0] === m[0]), title: t(m[1] + '_tip'), onclick: () => change(m[0], state.loads[l[0]][1])
        }, svg(stroke(m[2], 14)), t(m[1])))))];
      if (cur[0] === 'movido') {
        refs.loadOut[l[0]] = h('output', null, cur[1].toFixed(1) + ' mm');
        kids2.push(h('label', { class: 'slider' }, l[2],
          h('input', { type: 'range', min: -RANGE, max: RANGE, step: 0.5, value: cur[1], 'aria-label': t(l[1]) + ' ' + l[2], oninput: (e) => change('movido', Number(e.target.value), 'light') }), refs.loadOut[l[0]]));
      }
      if (cur[0] === 'livre') {
        refs.freeOut[l[0]] = h('b', null, '');
        kids2.push(h('div', { class: 'free', title: t('femur.result_tip') }, h('span', null, l[2]), h('span', null, t('femur.result')), refs.freeOut[l[0]]));
      }
      return kids2;
    });
    refs.reacts = [0, 1, 2].map(() => h('b', null, ''));
    kids.push(h('section', { class: 'group' }, groupHead(t('femur.title'), h('span', { class: 'group-note', title: t('femur.fixed_tip') }, t('femur.fixed'))),
      rows,
      h('button', { type: 'button', class: 'toggle', role: 'switch', 'aria-checked': String(s.grav), title: t('gravity.tip'), onclick: () => set({ grav: !state.grav }) },
        svg(ICON.gravity), t('gravity.label'), h('span', { class: 'switch-track', 'aria-hidden': 'true' }, h('span', { class: 'switch-knob' }))),
      h('div', { class: 'reacts', title: t('reaction.tip') }, h('span', { class: 'muted' }, t('reaction.label')),
        ['Fx', 'Fy', 'Fz'].map((name, i) => h('span', null, h('span', { class: 'muted' }, name), refs.reacts[i])))));

    kids.push(h('div', { class: 'foot' }, h('button', { type: 'button', class: 'primary', title: t('common.restore_tip'), onclick: restore }, svg(ICON.restore), ' ', t('common.restore'))));
    column.replaceChildren(...kids);
  }

  function infoButton(where) {
    if ((where === 'desk') !== (mode() === 'desk')) return null;
    return h('button', { type: 'button', class: 'info', 'aria-label': t('info.open'), title: t('info.open'), onclick: () => set({ panel: 'done' }) }, svg(ICON.info));
  }

  function placeThumbs() {
    const s = state;
    refs.thumbA.style.left = (100 * s.a) + '%';
    refs.thumbB.style.left = (100 * s.b) + '%';
    refs.zGeo.style.left = '0'; refs.zGeo.style.width = (100 * s.a) + '%';
    refs.zMesh.style.left = (100 * s.a) + '%'; refs.zMesh.style.width = (100 * (s.b - s.a)) + '%';
    refs.zRes.style.left = (100 * s.b) + '%'; refs.zRes.style.width = (100 * (1 - s.b)) + '%';
    refs.thumbA.setAttribute('aria-valuetext', Math.round(100 * s.a) + ' %');
    refs.thumbB.setAttribute('aria-valuetext', Math.round(100 * s.b) + ' %');
  }
  function slide(which, x) {
    const r = refs.track.getBoundingClientRect();
    let v = Math.max(0, Math.min(1, (x - r.left) / r.width));
    v = which === 'a' ? Math.min(v, state.b) : Math.max(v, state.a);
    state[which] = Math.round(v * 1000) / 1000;
    placeThumbs();
    schedule();
  }
  function keySlide(which, e) {
    const step = { ArrowLeft: -0.01, ArrowDown: -0.01, ArrowRight: 0.01, ArrowUp: 0.01, PageDown: -0.1, PageUp: 0.1, Home: -1, End: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const v = state[which] + step;
    state[which] = which === 'a' ? Math.max(0, Math.min(state.b, v)) : Math.min(1, Math.max(state.a, v));
    placeThumbs();
    schedule();
  }

  function restore() {
    view = home();
    Object.assign(state, DEFAULTS(), { panel: null });
    render();
  }

  // ---------------------------------------------------------------- figura
  function renderFigure() {
    const figure = document.getElementById('figure');
    refs.scene.setAttribute('aria-label', t('aria.scene'));
    refs.recenter.textContent = t('common.recenter');
    const message = state.failed ? t(state.failed) : !model ? t('message.loading') : '';
    refs.status.textContent = message;
    refs.status.hidden = !message;
    refs.legendTitle = h('div', { style: { fontWeight: '700' } });
    refs.legendUnit = h('div', { class: 'unit' });
    refs.legendValues = Array.from({ length: 10 }, () => h('span', null));
    refs.legend.replaceChildren(refs.legendTitle, refs.legendUnit,
      h('div', { class: 'legend-scale' }, h('div', { class: 'legend-chips', 'aria-hidden': 'true' }, BANDS.slice().reverse().map((c) => h('span', { style: { background: c } }))),
        h('div', { class: 'legend-values' }, refs.legendValues)));
    refs.legend.hidden = !model;
    refs.bodies.replaceChildren(...BODY_COLORS.map((c, i) => h('span', null, h('i', { style: { background: c } }), t('body.' + (i + 1)))));
    refs.bodies.hidden = !model;
    const head = h('div', { class: 'figure-head' }, h('div', { class: 'title-row', style: { minWidth: 0 } }, h('h2', null, t('case.name')), infoButton('narrow')));
    figure.replaceChildren(mode() === 'desk' ? '' : head, refs.view);
  }

  // Atualização leve: textos que dependem dos controles, sem refazer a coluna (o controle arrastado continua vivo).
  function light() {
    if (refs.gapOut) refs.gapOut.textContent = state.gap + ' mm';
    LOADS.forEach((l) => { const out = refs.loadOut && refs.loadOut[l[0]]; if (out) out.textContent = state.loads[l[0]][1].toFixed(1) + ' mm'; });
    if (model) {
      const al = alphas(), C = apply(al.a);
      LOADS.forEach((l) => { const out = refs.freeOut && refs.freeOut[l[0]]; if (out) out.textContent = short(al.a[l[3]]) + ' mm'; });
      refs.reacts.forEach((r, i) => { r.textContent = short(al.react[i]); });
      const vm = state.qty === 'vm', st = C.stats[state.scope ? 1 : 0], top = vm ? st.vmmax : st.umax, low = vm ? st.vmmin : st.umin;
      refs.legendTitle.textContent = t(vm ? 'legend.vm' : 'legend.u') + (state.scope ? ' · ' + t('body.' + IMPLANT) : '');
      refs.legendUnit.textContent = t('legend.unit', { unit: vm ? 'MPa' : 'mm' }) + ' · ' + (state.scale === 0 ? t('legend.deform_0') : state.scale === 1 ? t('legend.deform_1') : t('legend.deform_k', { k: state.scale }));
      refs.legendValues.forEach((span, i) => {
        const k = 9 - i, v = low + (top - low) * k / 9, tag = k === 9 ? 'Max' : k === 0 ? 'Min' : '';
        span.replaceChildren(tag ? h('b', { class: k === 9 ? 'max' : 'min' }, tag) : '', fmt(v));
      });
    }
    schedule();
  }

  // ---------------------------------------------------------------- explicação
  function renderPanel() {
    const panel = document.getElementById('panel'), s = state;
    panel.hidden = !s.panel;
    if (!s.panel) { panel.replaceChildren(); return; }
    panel.setAttribute('aria-label', t('info.open'));
    const tab = (key) => opt(s.panel === key, t('info.tab_' + key), () => set({ panel: key }));
    const body = h('div', { class: 'panel-body' });
    if (!model) body.append(h('span', { class: 'muted' }, t('message.loading')));
    else if (s.panel === 'done') body.append(...panelDone());
    else if (s.panel === 'model') body.append(...panelModel());
    else body.append(...panelSum());
    panel.replaceChildren(h('div', { class: 'panel-head' }, h('div', { class: 'seg' }, tab('done'), tab('model'), tab('sum')),
      h('button', { type: 'button', class: 'close', 'aria-label': t('info.close'), onclick: () => set({ panel: null }) }, svg(ICON.close))), body);
  }
  function panelDone() {
    return [
      h('div', { class: 'kv' }, ['model', 'mesh', 'supports', 'solution', 'cases', 'screen', 'check'].map((k) => [
        h('span', { class: 'muted' }, t('done.' + k)), h('span', null, t('done.' + k + '_value', { tets: group(model.tets) }))])),
      h('span', { class: 'note' }, t('done.note'))
    ];
  }
  function panelModel() {
    const rows = [1, 2, 3, 4].map((b) => {
      const mat = model.material[b] || {};
      return [h('span', null, t('body.' + b)), h('span', { class: 'r' }, group(model.count[b])), h('span', { class: 'r' }, group(mat.E)), h('span', { class: 'r' }, (mat.nu || 0).toFixed(2))];
    });
    return [
      h('div', { class: 'grid4' }, h('b', null, t('model.body')), h('b', { class: 'r' }, t('model.elements')), h('b', { class: 'r' }, t('model.E')), h('b', { class: 'r' }, t('model.nu')), rows),
      h('span', { class: 'note' }, t('model.nodes', { nodes: group(model.nodes) })),
      h('span', null, t('model.zones'))
    ];
  }
  function panelSum() {
    const R = model.K, rows = R.map((r, j) => [h('span', null, t('sum.case') + ' ' + ['UX', 'UY', 'UZ'][j] + ' = 1 mm'), r.map((v) => h('span', { class: 'r' }, v.toFixed(1)))]);
    return [
      h('span', null, t('sum.lead')),
      html('div', { class: 'formula' }, '<div><b>u</b> = Σ<sub><i>k</i></sub> <i>α<sub>k</sub></i> <b>u</b><sub><i>k</i></sub></div><div><b>σ</b> = Σ<sub><i>k</i></sub> <i>α<sub>k</sub></i> <b>σ</b><sub><i>k</i></sub></div>' +
        '<div><i>σ</i><sub>vM</sub> = √(½[(<i>σ</i><sub>x</sub>−<i>σ</i><sub>y</sub>)² + (<i>σ</i><sub>y</sub>−<i>σ</i><sub>z</sub>)² + (<i>σ</i><sub>z</sub>−<i>σ</i><sub>x</sub>)²] + 3(<i>τ</i><sub>xy</sub>² + <i>τ</i><sub>yz</sub>² + <i>τ</i><sub>xz</sub>²))</div>'),
      html('span', { class: 'note' }, t('sum.weights')),
      h('span', null, t('sum.free')),
      html('div', { class: 'formula' }, 'Σ<sub><i>k</i></sub> <i>α<sub>k</sub></i> <i>R<sub>ik</sub></i> = 0'),
      h('h3', null, t('sum.table')),
      h('div', { class: 'grid4' }, h('span', null, ''), ['Fx', 'Fy', 'Fz'].map((n) => h('b', { class: 'r' }, n)), rows,
        h('span', null, t('sum.gravity')), model.rg.map((v) => h('span', { class: 'r' }, v.toFixed(3))))
    ];
  }

  // ---------------------------------------------------------------- QR code
  function qrLibrary() {
    if (window.QRCode) return Promise.resolve();
    if (!qrLoading) qrLoading = new Promise((resolve, reject) => {
      const script = h('script', { src: QR_LIBRARY, integrity: QR_INTEGRITY, crossorigin: 'anonymous', referrerpolicy: 'no-referrer' });
      script.onload = resolve;
      script.onerror = () => { qrLoading = null; reject(new Error('QR')); };
      document.head.append(script);
    });
    return qrLoading;
  }
  function renderShare() {
    const box = document.getElementById('share');
    box.hidden = !state.share;
    if (!state.share) { box.replaceChildren(); return; }
    const address = window.location.href.split('#')[0];
    const code = h('div', { class: 'qr', role: 'img', 'aria-label': t('share.qr_aria') });
    const copy = h('button', { type: 'button', class: 'quiet', onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(address).then(() => { copy.textContent = t('share.copied'); }, () => {}); } }, t('share.copy'));
    box.replaceChildren(h('div', { class: 'share-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('share.title') },
      h('h2', null, t('share.title')), h('p', null, t('share.lead')), code, h('p', { class: 'address' }, address),
      h('div', { class: 'share-row' }, copy, h('button', { type: 'button', class: 'primary', style: { flex: '0 0 auto', padding: '0 24px', fontSize: '14px' }, onclick: () => set({ share: false }) }, t('share.close')))));
    qrLibrary().then(() => { code.replaceChildren(); new window.QRCode(code, { text: address, width: 208, height: 208, colorDark: '#10151C', colorLight: '#FFFFFF', correctLevel: window.QRCode.CorrectLevel.M }); },
      () => { code.textContent = t('share.failed'); });
  }

  // ---------------------------------------------------------------- 3D
  function setupGl(context) {
    if (!context.getExtension('OES_element_index_uint')) return false;
    const compile = (type, src) => { const sh = context.createShader(type); context.shaderSource(sh, src); context.compileShader(sh); return sh; };
    const vs = 'attribute vec3 p;attribute vec3 d;attribute vec3 nr;attribute float b;attribute float vm;attribute float um;' +
      'uniform mat4 m;uniform mat3 rot;uniform float factor;uniform vec3 shift;uniform vec3 axis;uniform float which;uniform float vlo;uniform float vhi;uniform float lift;' +
      'uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;uniform vec3 c4;varying float vt;varying float dd;varying vec3 nv;varying vec3 base;varying float vb;' +
      'void main(){vec3 q=p+factor*d+shift;dd=dot(p,axis);vb=b;float v=mix(um,vm,which);vt=(v-vlo)/max(vhi-vlo,1e-30);nv=rot*nr;' +
      'vec3 c=b<1.5?c1:(b<2.5?c2:(b<3.5?c3:c4));base=mix(c,vec3(1.0),lift);gl_Position=m*vec4(q,1.0);}';
    // modos: 0 geometria, 1 malha, 2 resultado, 3 linha, 4 corpo transparente
    const fs = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'varying float vt;varying float dd;varying vec3 nv;varying vec3 base;varying float vb;uniform sampler2D bands;uniform float mode;uniform vec3 ink;uniform float lo;uniform float hi;uniform float keep;uniform float alpha;' +
      'void main(){if(dd<lo||dd>=hi)discard;if(keep>0.5&&abs(vb-keep)>0.5)discard;if(keep<-0.5&&abs(vb+keep)<0.5)discard;' +
      'if(mode>2.5&&mode<3.5){gl_FragColor=vec4(ink,1.0);return;}' +
      'vec3 c=mode>1.5&&mode<3.5?texture2D(bands,vec2((floor(clamp(vt,0.0,0.9999)*9.0)+0.5)/9.0,0.5)).rgb:base;' +
      'vec3 n=normalize(nv);vec3 L=normalize(vec3(-0.3,0.45,0.85));vec3 F=normalize(vec3(0.7,-0.25,0.65));' +
      'float df=abs(dot(n,L));float fl=abs(dot(n,F));vec3 H=normalize(L+vec3(0.0,0.0,1.0));float sp=pow(abs(dot(n,H)),40.0);' +
      'float k=mode>1.5&&mode<3.5?0.82:1.0;vec3 col=c*(0.30+0.58*df+0.14*fl)+vec3(0.30*k*sp);gl_FragColor=vec4(col,mode>3.5?alpha:1.0);}';
    const program = context.createProgram();
    context.attachShader(program, compile(context.VERTEX_SHADER, vs));
    context.attachShader(program, compile(context.FRAGMENT_SHADER, fs));
    context.linkProgram(program);
    if (!context.getProgramParameter(program, context.LINK_STATUS)) return false;
    context.useProgram(program);
    attrs = ['p', 'd', 'nr', 'b', 'vm', 'um'].map((n) => { const at = context.getAttribLocation(program, n); context.enableVertexAttribArray(at); return at; });
    uniforms = {};
    ['m', 'rot', 'factor', 'shift', 'axis', 'which', 'vlo', 'vhi', 'lift', 'c1', 'c2', 'c3', 'c4', 'mode', 'ink', 'lo', 'hi', 'keep', 'alpha'].forEach((k) => { uniforms[k] = context.getUniformLocation(program, k); });
    const colors = new Uint8Array(BANDS.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))));
    context.bindTexture(context.TEXTURE_2D, context.createTexture());
    context.pixelStorei(context.UNPACK_ALIGNMENT, 1);
    context.texImage2D(context.TEXTURE_2D, 0, context.RGB, 9, 1, 0, context.RGB, context.UNSIGNED_BYTE, colors);
    [[context.TEXTURE_MIN_FILTER, context.NEAREST], [context.TEXTURE_MAG_FILTER, context.NEAREST], [context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE], [context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE]].forEach((q) => context.texParameteri(context.TEXTURE_2D, q[0], q[1]));
    const make = (target, data, kind) => { const b = context.createBuffer(); context.bindBuffer(target, b); context.bufferData(target, data, kind || context.STATIC_DRAW); return b; };
    const M = model;
    gpu = {
      node: make(context.ARRAY_BUFFER, M.node, context.DYNAMIC_DRAW), surf: make(context.ARRAY_BUFFER, M.surf, context.DYNAMIC_DRAW),
      tri: make(context.ELEMENT_ARRAY_BUFFER, M.tri), nt: M.tri.length,
      feat: make(context.ELEMENT_ARRAY_BUFFER, M.feat), nf: M.feat.length,
      edges: make(context.ELEMENT_ARRAY_BUFFER, M.edges), ne: M.edges.length,
      capA: { tri: context.createBuffer(), line: context.createBuffer(), key: '' }, capB: { tri: context.createBuffer(), line: context.createBuffer(), key: '' },
      helper: context.createBuffer()
    };
    return true;
  }
  function bind(buffer) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36], [4, 1, 40], [5, 1, 44]].forEach((q) => gl.vertexAttribPointer(attrs[q[0]], q[1], gl.FLOAT, false, 48, q[2]));
  }
  function rotation() {
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const r0 = [cy, -sy, 0], r1 = [0, 0, 1], r2 = [-sy, -cy, 0];
    return [r0, r1.map((x, i) => cp * x - sp * r2[i]), r1.map((x, i) => sp * x + cp * r2[i])];
  }
  function camera(w, ht) {
    const R = rotation(), c = model.center, s = view.zoom * Math.min(w, ht) / (2.08 * model.radius);
    const S = [2 * s / w, 2 * s / ht, -1 / (2.6 * model.radius)], pan = [2 * view.px / w, 2 * view.py / ht, 0];
    const m = new Float32Array(16);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) m[4 * j + i] = S[i] * R[i][j];
      m[12 + i] = -S[i] * (R[i][0] * c[0] + R[i][1] * c[1] + R[i][2] * c[2]) + pan[i];
    }
    m[15] = 1;
    const project = (p) => {
      const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      return [w / 2 + s * (R[0][0] * q[0] + R[0][1] * q[1] + R[0][2] * q[2]) + view.px, ht / 2 - s * (R[1][0] * q[0] + R[1][1] * q[1] + R[1][2] * q[2]) - view.py];
    };
    return { m, R, s, project };
  }
  function capFor(slot, ax, c) {
    const g = gpu[slot], key = ax + ':' + c.toFixed(3), C = model.cur;
    if (g.key !== key) { g.geo = cut(ax, c); g.key = key; g.val = ''; }
    if (g.val !== C.key) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.tri); gl.bufferData(gl.ARRAY_BUFFER, fillCut(g.geo.tri, ax), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.line); gl.bufferData(gl.ARRAY_BUFFER, fillCut(g.geo.line, ax), gl.DYNAMIC_DRAW);
      g.nt = g.geo.tri.t.length; g.nl = g.geo.line.t.length; g.val = C.key;
    }
    return g;
  }
  function size(cv) {
    const w = cv.clientWidth, ht = cv.clientHeight, ratio = Math.min(3, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * ratio) || cv.height !== Math.round(ht * ratio)) { cv.width = Math.round(w * ratio); cv.height = Math.round(ht * ratio); }
    return { w, h: ht, ratio };
  }
  function schedule() {
    if (pending) return;
    pending = requestAnimationFrame(() => { pending = 0; draw(); });
  }

  function draw() {
    const cv = refs.scene;
    if (!model || !cv.clientWidth || glFailed) return;
    if (!gl) {
      gl = cv.getContext('webgl', { antialias: true, alpha: false });
      if (!gl || !setupGl(gl)) { gl = null; glFailed = true; set({ failed: 'message.webgl' }); return; }
    }
    const s = state, M = model, box = size(cv), f = camera(box.w, box.h), u = uniforms, g = gpu;
    const C = current();
    if (dirty) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.node); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.node);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.surf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.surf);
      dirty = false;
    }
    const pl = planes(), axis = [0, 0, 0];
    axis[pl.ax] = 1;
    const factor = s.scale, gap = s.gap, vm = s.qty === 'vm';
    const shift = (k) => axis.map((x) => x * gap * k);
    gl.viewport(0, 0, cv.width, cv.height);
    const bg = s.theme === 'dark' ? [0.106, 0.133, 0.169] : [1, 1, 1];
    gl.clearColor(bg[0], bg[1], bg[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(u.m, false, f.m);
    const R = f.R;
    gl.uniformMatrix3fv(u.rot, false, new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]));
    gl.uniform1f(u.factor, factor);
    gl.uniform3fv(u.axis, axis);
    gl.uniform1f(u.which, vm ? 1 : 0);
    const st = C.stats[s.scope ? 1 : 0], keepR = s.scope ? IMPLANT : 0;
    gl.uniform1f(u.vlo, vm ? st.vmmin : st.umin);
    gl.uniform1f(u.vhi, vm ? st.vmmax : st.umax);
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    BODY_COLORS.forEach((c, i) => gl.uniform3fv(u['c' + (i + 1)], rgb(c)));
    const ink = [0.07, 0.08, 0.09], big = 1e9;
    const pass = (buf, elems, count, prim, o) => {
      if (!count) return;
      bind(buf);
      gl.uniform3fv(u.shift, o.shift); gl.uniform1f(u.lo, o.lo); gl.uniform1f(u.hi, o.hi); gl.uniform1f(u.mode, o.mode); gl.uniform1f(u.lift, o.lift || 0);
      gl.uniform3fv(u.ink, o.ink || ink); gl.uniform1f(u.keep, o.keep || 0); gl.uniform1f(u.alpha, o.alpha || 1);
      if (elems) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elems); gl.drawElements(prim, count, gl.UNSIGNED_INT, 0); } else gl.drawArrays(prim, 0, count);
    };
    const A = capFor('capA', pl.ax, pl.ca), B = capFor('capB', pl.ax, pl.cb);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(-1), lo: -big, hi: pl.ca, mode: 0 });
    pass(A.tri, null, A.nt, gl.TRIANGLES, { shift: shift(-1), lo: -big, hi: big, mode: 0 });
    pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(0), lo: pl.ca, hi: pl.cb, mode: 1, lift: 0.3 });
    pass(A.tri, null, A.nt, gl.TRIANGLES, { shift: shift(0), lo: -big, hi: big, mode: 1, lift: 0.3 });
    pass(B.tri, null, B.nt, gl.TRIANGLES, { shift: shift(0), lo: -big, hi: big, mode: 1, lift: 0.3 });
    pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(1), lo: pl.cb, hi: big, mode: 2, keep: keepR });
    pass(B.tri, null, B.nt, gl.TRIANGLES, { shift: shift(1), lo: -big, hi: big, mode: 2, keep: keepR });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    pass(g.node, g.feat, g.nf, gl.LINES, { shift: shift(-1), lo: -big, hi: pl.ca, mode: 3 });
    pass(g.node, g.edges, g.ne, gl.LINES, { shift: shift(0), lo: pl.ca, hi: pl.cb, mode: 3 });
    pass(A.line, null, A.nl, gl.LINES, { shift: shift(0), lo: -big, hi: big, mode: 3 });
    pass(B.line, null, B.nl, gl.LINES, { shift: shift(0), lo: -big, hi: big, mode: 3 });
    const o1 = (pl.ax + 1) % 3, o2 = (pl.ax + 2) % 3, pad = 0.04 * M.radius, seg = [];
    [pl.ca, pl.cb].forEach((c) => {
      const corner = (i, j) => { const p = [0, 0, 0]; p[pl.ax] = c; p[o1] = i ? M.hi[o1] + pad : M.lo[o1] - pad; p[o2] = j ? M.hi[o2] + pad : M.lo[o2] - pad; return p; };
      const k = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      k.forEach((p, i) => { const q = k[(i + 1) % 4]; seg.push(p[0], p[1], p[2], 0, 0, 0, 0, 0, 1, 1, 0, 0, q[0], q[1], q[2], 0, 0, 0, 0, 0, 1, 1, 0, 0); });
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, g.helper);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.DYNAMIC_DRAW);
    gl.uniform1f(u.factor, 0);
    pass(g.helper, null, seg.length / 12, gl.LINES, { shift: shift(0), lo: -big, hi: big, mode: 3, ink: [0.871, 0.078, 0.137] });
    gl.uniform1f(u.factor, factor);
    if (keepR) {
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(1), lo: pl.cb, hi: big, mode: 4, lift: 0.55, keep: -keepR, alpha: 0.16 });
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    overlay(f, pl, factor, gap, C);
  }

  function overlay(f, pl, factor, gap, C) {
    const cv = refs.over, box = size(cv), c = cv.getContext('2d'), M = model, s = state;
    c.setTransform(box.ratio, 0, 0, box.ratio, 0, 0);
    c.clearRect(0, 0, box.w, box.h);
    const ink = s.theme === 'dark' ? '#EDF2F7' : '#17202B';
    c.font = '600 13px Selawik, "Segoe UI", sans-serif';
    const vm = s.qty === 'vm', st = C.stats[s.scope ? 1 : 0];
    [[vm ? st.vmmaxAt : st.umaxAt, vm ? st.vmmax : st.umax, 'Max', '#FF0000'], [vm ? st.vmminAt : st.uminAt, vm ? st.vmmin : st.umin, 'Min', '#0000FF']].forEach((tag) => {
      const i = tag[0][0], j = tag[0][1], at = (k, arr) => (arr[3 * i + k] + arr[3 * j + k]) / 2;
      if (at(pl.ax, M.pos) < pl.cb) return;
      const q = f.project([0, 1, 2].map((k) => at(k, M.pos) + factor * at(k, C.u) + (k === pl.ax ? gap : 0)));
      const label = tag[2] + '  ' + fmt(tag[1]), w = c.measureText(label).width + 14, y = q[1] - 30;
      const x = q[0] + 26 + w > box.w - 4 ? q[0] - 26 - w : q[0] + 26;
      c.strokeStyle = ink; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(x < q[0] ? x + w : x, y + 11); c.stroke();
      c.fillStyle = tag[3]; c.fillRect(x, y, w, 22);
      c.fillStyle = '#FFFFFF'; c.fillText(label, x + 7, y + 15.5);
      c.beginPath(); c.arc(q[0], q[1], 3, 0, 2 * Math.PI); c.fillStyle = ink; c.fill();
    });
    const R = f.R, ox = box.w - 56, oy = box.h - 56;
    [['X', '#E0301E', 0], ['Y', '#1F9D3A', 1], ['Z', '#1F4FD8', 2]].map((a) => ({ a, z: R[2][a[2]] })).sort((p, q) => p.z - q.z).forEach((e) => {
      const a = e.a, dx = 36 * R[0][a[2]], dy = -36 * R[1][a[2]];
      c.strokeStyle = a[1]; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + dx, oy + dy); c.stroke();
      c.fillStyle = a[1]; c.fillText(a[0], ox + dx * 1.28 - 4, oy + dy * 1.28 + 5);
    });
    const mm = 80 / f.s, p10 = Math.pow(10, Math.floor(Math.log10(mm))), step = [1, 2, 5, 10].map((k) => k * p10).find((v) => v >= mm);
    const L = step * f.s, x0 = box.w / 2 - L / 2, y0 = box.h - 22;
    c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 1;
    for (let k = 0; k < 4; k++) { const xa = x0 + k * L / 4; if (k % 2 === 0) c.fillRect(xa, y0, L / 4, 6); else c.strokeRect(xa + 0.5, y0 + 0.5, L / 4 - 1, 5); }
    c.textAlign = 'center';
    c.fillText('0', x0, y0 - 5); c.fillText(fmt(step / 2), x0 + L / 2, y0 - 5); c.fillText(fmt(step) + ' mm', x0 + L, y0 - 5);
    c.textAlign = 'start';
  }

  // ---------------------------------------------------------------- montagem
  function render() {
    const m = mode();
    document.body.className = m;
    document.getElementById('app').dataset.theme = state.theme;
    document.documentElement.lang = LANGS.find((l) => l[0] === state.lang)[2];
    document.title = 'Femur Implant Simulation · ' + t('case.name');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', state.theme === 'dark' ? '#10151C' : '#FFFFFF');
    renderBar();
    renderColumn();
    renderFigure();
    renderPanel();
    renderShare();
    light();
  }

  function persistent() {
    refs.scene = h('canvas', { class: 'scene', tabindex: '0' });
    refs.over = h('canvas', { class: 'overlay', 'aria-hidden': 'true' });
    refs.status = h('div', { class: 'status', role: 'status' });
    refs.legend = h('div', { class: 'legend' });
    refs.bodies = h('div', { class: 'bodies' });
    refs.recenter = h('button', { type: 'button', class: 'quiet recenter', onclick: () => { view = home(); schedule(); } });
    refs.view = h('div', { class: 'view' }, refs.scene, refs.over, refs.legend, refs.bodies, refs.recenter, refs.status);
    const sc = refs.scene;
    sc.addEventListener('contextmenu', (e) => e.preventDefault());
    sc.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); sc.setPointerCapture(e.pointerId); pinch = null; });
    sc.addEventListener('pointermove', (e) => {
      const p = touches.get(e.pointerId);
      if (!p) return;
      if (touches.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const list = [...touches.values()], d = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        if (pinch) view.zoom = Math.min(8, Math.max(0.4, view.zoom * d / pinch));
        pinch = d;
      } else {
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (p.pan) { view.px += dx; view.py -= dy; } else { view.yaw += dx * 0.008; view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + dy * 0.008)); }
      }
      schedule();
    });
    ['pointerup', 'pointercancel'].forEach((type) => sc.addEventListener(type, (e) => { touches.delete(e.pointerId); pinch = null; }));
    sc.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom = Math.min(8, Math.max(0.4, view.zoom * Math.exp(-e.deltaY * 0.0012))); schedule(); }, { passive: false });
    sc.addEventListener('keydown', (e) => {
      const turn = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      const zoom = { '+': 1.15, '=': 1.15, '-': 1 / 1.15 }[e.key];
      if (!turn && !zoom) return;
      e.preventDefault();
      if (turn) { view.yaw += turn[0]; view.pitch = Math.min(1.5, Math.max(-1.5, view.pitch + turn[1])); }
      if (zoom) view.zoom = Math.min(8, Math.max(0.4, view.zoom * zoom));
      schedule();
    });
    if (window.ResizeObserver) new ResizeObserver(() => schedule()).observe(refs.view);
    let last = mode();
    window.addEventListener('resize', () => { const m = mode(); if (m !== last) { last = m; render(); } else schedule(); });
    document.addEventListener('click', (e) => { if (state.langOpen && !e.target.closest('.lang')) set({ langOpen: false }); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (state.share) set({ share: false }); else if (state.langOpen) set({ langOpen: false }); else if (state.panel) set({ panel: null });
    });
    document.getElementById('share').addEventListener('click', (e) => { if (e.target.id === 'share') set({ share: false }); });
  }

  function loadCatalog(code) {
    if (catalogs[code]) return Promise.resolve();
    return fetch('i18n/' + code + '.json').then((r) => r.json()).then((table) => { catalogs[code] = table; });
  }

  persistent();
  Promise.all([loadCatalog('pt'), loadCatalog(state.lang)])
    .then(() => { render(); loadModel(); })
    .catch(() => { document.getElementById('figure').textContent = 'Femur Implant Simulation: os textos não carregaram.'; });
})();
