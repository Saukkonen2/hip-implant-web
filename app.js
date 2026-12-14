/*
 * Femur Implant Simulation: a página.
 * Uma jornada em cinco etapas sobre uma prótese femoral numa pelve real: o problema, a prótese, os resultados, a
 * análise de engenharia e a opinião de quem visitou. Os resultados de cada peso e atividade são a soma ponderada de
 * quatro casos unitários do Ansys (fêmur UX, UY, UZ = 1 mm e a gravidade). Os dados (data/model.bin) vêm de
 * prep/build.py; os textos, de i18n/.
 */
(() => {
  'use strict';

  const LANGS = [['en', 'English', 'en'], ['pt', 'Português', 'pt-BR'], ['es', 'Español', 'es'], ['it', 'Italiano', 'it']];
  const BANDS = ['#0000FF', '#00B2FF', '#00FFFF', '#00FFB2', '#00FF00', '#B2FF00', '#FFFF00', '#FFB200', '#FF0000'];
  const BODY_COLORS = ['#D9C9A3', '#C2A878', '#8E9BAA', '#B9C8D6'];
  const IMPLANT = 3, FEMUR = 2, SKIN = 9;
  const SEED = 0x5EED2026;
  const QR_LIBRARY = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  const QR_INTEGRITY = 'sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==';
  // Atividades: força de pico em % do peso do corpo (Bergmann et al. 2001) e ângulos da força, frontal e sagital, em graus
  // (Bergmann et al. 2016); o tropeço usa a direção do andar.
  const ACTS = [[160, 20, 11], [190, 24, 8], [240, 17, 11], [250, 20, 18], [260, 16, 11], [870, 17, 11]];
  const G = 9.81;
  const DEFORM = 10;                       // deformada ampliada, a mesma para todos os casos
  const EXPLODE = [[1, [-0.6, 0, 0.8], 110], [4, [-0.6, 0, 0.8], 55], [2, [0, 0, -1], 140]];
  const STEPS = 5;
  const stroke = (d, size) => '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const ICON = {
    info: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.2v.1"/></svg>',
    qr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6"/></svg>',
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    moon: stroke('M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'),
    globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    caret: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    close: stroke('M5 5l14 14M19 5L5 19', 20),
    u: stroke('M4 20L20 4M14 4h6v6', 15),
    vm: stroke('M4 20V10M10 20V4M16 20v-7M22 20H2', 15),
    all: stroke('M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4', 15),
    implant: stroke('M9 3h6l-1 8 2 10h-8l2-10z', 15),
    geometry: stroke('M12 3l8 4.5v9L12 21l-8-4.5v-9z', 14),
    mesh: stroke('M3 3h18v18H3zM3 12h18M12 3v18M3 3l18 18', 14),
    result: stroke('M4 20V10M10 20V4M16 20v-7M22 20H2', 14),
    play: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
    recenter: stroke('M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 18),
    back: stroke('M15 5l-7 7 7 7', 20),
    next: stroke('M9 5l7 7-7 7', 18),
    restart: stroke('M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4', 18),
    acts: [
      stroke('M7 4v8h8l2 8M7 12l-2 8', 15), stroke('M12 4v6l4 4v6M12 10l-4 4', 15), stroke('M13 4a1 1 0 1 0 0 .1M12 8l-2 6 3 2-1 4M12 8l3 4 3 1M10 14l-3 6', 15),
      stroke('M3 20h4v-4h4v-4h4V8h4V4', 15), stroke('M3 4h4v4h4v4h4v4h4v4', 15), stroke('M12 3v10M12 17v.1M5 21h14L12 3z', 15)
    ]
  };

  // ---------------------------------------------------------------- estado
  const LAB = () => ({ kg: 80, act: 2, qty: 'vm', scope: 0, a: 0, b: 0, playing: false });
  const state = Object.assign({ step: 0, panel: null, langOpen: false, share: false, failed: '', mesh: 0, explode: 0, vote: '', name: '', sent: false }, LAB());
  const stored = (key) => { try { return localStorage.getItem('fis.' + key); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem('fis.' + key, value); } catch (e) { /* sem armazenamento */ } };
  state.theme = stored('theme') === 'dark' ? 'dark' : 'light';
  state.lang = 'en';                       // sempre abre em inglês

  const catalogs = {};
  let model = null, skin = null;
  const refs = {};
  let gl = null, glFailed = false, gpu = null, attrs = null, uniforms = null, dirty = true, pending = 0, grabbed = null, qrLoading = null;
  const touches = new Map();
  let pinch = null;
  // vista: ângulos, zoom, deslocamento na tela, centro e raio do que se enquadra
  let view = null, flight = null;
  const anim = { skin: 1, explode: 0, phase: 0, last: 0 };

  // ---------------------------------------------------------------- textos e números
  function t(key, vars) {
    const table = catalogs[state.lang] || {};
    let text = key in table ? table[key] : (catalogs.en && key in catalogs.en ? catalogs.en[key] : key);
    if (vars) Object.keys(vars).forEach((k) => { text = text.split('{' + k + '}').join(vars[k]); });
    return text;
  }
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  function fmt(v) {
    if (v === 0) return '0';
    const a = Math.abs(v);
    return a >= 0.01 && a < 1e5 ? String(+v.toPrecision(5)) : v.toExponential(4);
  }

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
      .then((buffer) => { model = parse(buffer); skin = mannequin(); view = viewFor(state.step); render(); })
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
    // pontos de referência: centro de cada corpo e extremos em z do fêmur e do implante
    const sum = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0]), zr = { femurTop: -Infinity, tip: Infinity };
    for (let i = 0; i < n; i++) {
      const b = nb[i], s = sum[b];
      s[0] += m.pos[3 * i]; s[1] += m.pos[3 * i + 1]; s[2] += m.pos[3 * i + 2]; s[3]++;
      if (b === FEMUR) zr.femurTop = Math.max(zr.femurTop, m.pos[3 * i + 2]);
      if (b === IMPLANT) zr.tip = Math.min(zr.tip, m.pos[3 * i + 2]);
    }
    m.mid = sum.map((s) => [s[0] / (s[3] || 1), s[1] / (s[3] || 1), s[2] / (s[3] || 1)]);
    m.zr = zr;
    return m;
  }

  // ---------------------------------------------------------------- corpo transparente
  // Manequim feito de peças lisas em volta da pelve e do fêmur reais. Z para cima, a frente do corpo em −Y, a linha do
  // meio em X = 8 mm; o fêmur do modelo fica em +X (o quadril esquerdo). Medidas em mm, de uma pessoa de cerca de 1.80 m.
  function mannequin() {
    const X0 = 8, verts = [], idx = [];
    const add = (P, N) => { const base = verts.length / 12; for (let i = 0; i < P.length; i++) verts.push(P[i][0], P[i][1], P[i][2], 0, 0, 0, N[i][0], N[i][1], N[i][2], SKIN, 0, 0); return base; };
    const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    function grid(rows, closeTop, closeBottom) {
      const nr = rows.length, ns = rows[0].length, P = [];
      rows.forEach((r) => r.forEach((p) => P.push(p)));
      const N = P.map(() => [0, 0, 0]), tris = [];
      for (let j = 0; j + 1 < nr; j++) for (let i = 0; i < ns; i++) {
        const a = j * ns + i, b = j * ns + (i + 1) % ns, c = (j + 1) * ns + (i + 1) % ns, d = (j + 1) * ns + i;
        tris.push([a, b, c], [a, c, d]);
      }
      const cap = (j, up) => {
        const c = [0, 1, 2].map((k) => rows[j].reduce((s, p) => s + p[k], 0) / ns);
        P.push(c); N.push([0, 0, 0]);
        const ci = P.length - 1;
        for (let i = 0; i < ns; i++) { const a = j * ns + i, b = j * ns + (i + 1) % ns; tris.push(up ? [a, ci, b] : [a, b, ci]); }
      };
      if (closeBottom) cap(0, true);
      if (closeTop) cap(nr - 1, false);
      tris.forEach((tr) => {
        const [a, b, c] = tr.map((k) => P[k]);
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        tr.forEach((k) => { N[k][0] += nn[0]; N[k][1] += nn[1]; N[k][2] += nn[2]; });
      });
      const C = [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
      const out = P.reduce((s, p, i) => s + N[i][0] * (p[0] - C[0]) + N[i][1] * (p[1] - C[1]) + N[i][2] * (p[2] - C[2]), 0) >= 0;
      const base = add(P, N.map((v) => norm(out ? v : [-v[0], -v[1], -v[2]])));
      tris.forEach((tr) => (out ? idx.push(base + tr[0], base + tr[1], base + tr[2]) : idx.push(base + tr[0], base + tr[2], base + tr[1])));
    }
    const SEG = 48;
    const ring = (cx, cy, z, rx, ry, e) => Array.from({ length: SEG }, (_, i) => {
      const q = 2 * Math.PI * i / SEG, c = Math.cos(q), s = Math.sin(q);
      return [cx + rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), cy + ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / e), z];
    });
    const loft = (cx, sections, e, steps) => {
      const rows = [];
      for (let k = 0; k + 1 < sections.length; k++) for (let j = 0; j < steps; j++) {
        const u = j / steps, p0 = sections[Math.max(0, k - 1)], p1 = sections[k], p2 = sections[k + 1], p3 = sections[Math.min(sections.length - 1, k + 2)];
        const cr = (i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u * u + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u * u * u);
        rows.push(ring(cx, cr(3), cr(0), cr(1), cr(2), e));
      }
      const l = sections[sections.length - 1];
      rows.push(ring(cx, l[3], l[0], l[1], l[2], e));
      grid(rows, false, false);
    };
    const limb = (a, b, radii, yOff) => {
      const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = norm([-d[2], 0, d[0]]);
      const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      const rows = [], nr = radii.length;
      for (let j = 0; j < nr; j++) {
        const f = j / (nr - 1), c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + (yOff ? yOff[j] : 0), a[2] + (b[2] - a[2]) * f], r = radii[j];
        rows.push(Array.from({ length: SEG }, (_, i) => { const q = 2 * Math.PI * i / SEG; return [0, 1, 2].map((k) => c[k] + r * (Math.cos(q) * u[k] + Math.sin(q) * w[k])); }));
      }
      grid(rows, true, true);
    };
    const ellipsoid = (c, r) => {
      const rows = [], nr = 24;
      for (let j = 1; j < nr; j++) {
        const v = -Math.PI / 2 + Math.PI * j / nr;
        rows.push(Array.from({ length: SEG }, (_, i) => { const q = 2 * Math.PI * i / SEG; return [c[0] + r[0] * Math.cos(v) * Math.cos(q), c[1] + r[1] * Math.cos(v) * Math.sin(q), c[2] + r[2] * Math.sin(v)]; }));
      }
      grid(rows, true, true);
    };
    loft(X0, [[-560, 70, 60, 168], [-505, 120, 88, 168], [-440, 182, 112, 168], [-340, 178, 110, 168], [-250, 162, 102, 166], [-165, 140, 92, 166],
      [-60, 158, 104, 162], [40, 182, 116, 160], [130, 192, 106, 162], [185, 150, 86, 166], [215, 62, 56, 172]], 2.5, 6);
    loft(X0, [[205, 50, 52, 174], [300, 46, 48, 172]], 2, 3);
    ellipsoid([X0, 164, 372], [80, 96, 114]);
    [1, -1].forEach((sd) => {
      limb([X0 + sd * 76, 150, -420], [X0 + sd * 54, 166, -880], [96, 88, 80, 72, 64, 56, 52], [0, 0, 0, 0, 2, 4, 4]);
      ellipsoid([X0 + sd * 54, 166, -888], [54, 56, 58]);
      limb([X0 + sd * 54, 166, -895], [X0 + sd * 52, 176, -1250], [52, 58, 56, 48, 40, 34, 32], [0, 8, 10, 6, 2, 0, 0]);
      ellipsoid([X0 + sd * 54, 104, -1292], [48, 124, 30]);
      ellipsoid([X0 + sd * 200, 166, 128], [56, 56, 56]);
      limb([X0 + sd * 210, 166, 120], [X0 + sd * 236, 176, -150], [48, 46, 42, 38, 36], null);
      ellipsoid([X0 + sd * 236, 176, -156], [37, 37, 37]);
      limb([X0 + sd * 236, 176, -160], [X0 + sd * 240, 150, -410], [36, 35, 31, 27, 25], null);
      ellipsoid([X0 + sd * 242, 146, -478], [22, 42, 72]);
    });
    return { verts: new Float32Array(verts), idx: new Uint32Array(idx) };
  }

  // ---------------------------------------------------------------- cargas e superposição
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
  // Força no ponto remoto (menos a força de contato na cabeça): medial −X, anterior −Y, para cima +Z.
  // Reação R = Kᵀ u + R_g = F, então u = K⁻ᵀ (F − R_g); os pesos dos casos são (u, 1).
  function load(kg, act) {
    const A = ACTS[act], mag = kg * G * A[0] / 100;
    const d = [-Math.tan(A[1] * Math.PI / 180), -Math.tan(A[2] * Math.PI / 180), 1], l = Math.hypot(d[0], d[1], d[2]);
    const F = d.map((x) => mag * x / l), K = model.K;
    const u = solve([0, 1, 2].map((i) => [0, 1, 2].map((j) => K[j][i])), F.map((f, i) => f - model.rg[i]));
    return { mag, F, u, w: u.concat([1]) };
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
  const current = () => apply(load(state.kg, state.act).w);

  // ---------------------------------------------------------------- força que atravessa cortes horizontais
  // Fz = ∫ σzz dA nos tetraedros cortados pelo plano z = z0, por corpo e por caso unitário (σzz interpolado nas arestas).
  function shares() {
    const M = model;
    if (M.share) return M.share;
    const P = M.pos, T = M.tet, B = M.tbody, nc = M.cases, top = M.zr.femurTop, tip = M.zr.tip, span = top - tip;
    const EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
    const levels = [0.15, 0.5, 0.85].map((f) => ({ z: top - f * span, F: { 2: new Float64Array(nc), 3: new Float64Array(nc) }, x0: Infinity, x1: -Infinity }));
    const px = [], py = [], pv = [];
    levels.forEach((L) => {
      const z0 = L.z;
      for (let e = 0; e < M.tets; e++) {
        const b = B[e];
        if (b !== FEMUR && b !== IMPLANT) continue;
        let lo = Infinity, hi = -Infinity;
        for (let q = 0; q < 4; q++) { const z = P[3 * T[4 * e + q] + 2]; if (z < lo) lo = z; if (z > hi) hi = z; }
        if (!(lo < z0 && hi > z0)) continue;
        let k = 0;
        EDGES.forEach((ed) => {
          const i = T[4 * e + ed[0]], j = T[4 * e + ed[1]], zi = P[3 * i + 2], zj = P[3 * j + 2];
          if ((zi - z0) * (zj - z0) >= 0) return;
          const s = (z0 - zi) / (zj - zi);
          px[k] = P[3 * i] + s * (P[3 * j] - P[3 * i]); py[k] = P[3 * i + 1] + s * (P[3 * j + 1] - P[3 * i + 1]);
          for (let c = 0; c < nc; c++) { const S = M.cs[c]; pv[k * nc + c] = S[6 * i + 2] + s * (S[6 * j + 2] - S[6 * i + 2]); }
          k++;
        });
        if (k < 3) continue;
        if (b === FEMUR) for (let q = 0; q < k; q++) { L.x0 = Math.min(L.x0, px[q]); L.x1 = Math.max(L.x1, px[q]); }
        let cx = 0, cy = 0;
        for (let q = 0; q < k; q++) { cx += px[q]; cy += py[q]; }
        cx /= k; cy /= k;
        const order = Array.from({ length: k }, (_, q) => q).sort((p1, p2) => Math.atan2(py[p1] - cy, px[p1] - cx) - Math.atan2(py[p2] - cy, px[p2] - cx));
        for (let j = 1; j + 1 < k; j++) {
          const a = order[0], b1 = order[j], c1 = order[j + 1];
          const area = 0.5 * Math.abs((px[b1] - px[a]) * (py[c1] - py[a]) - (px[c1] - px[a]) * (py[b1] - py[a]));
          for (let c = 0; c < nc; c++) L.F[b][c] += (pv[a * nc + c] + pv[b1 * nc + c] + pv[c1 * nc + c]) / 3 * area;
        }
      }
    });
    M.share = levels;
    return levels;
  }

  // Parte da força vertical que passa pela haste em cada corte, em %, para os pesos w dos casos.
  function stemShare(w) {
    return shares().map((L) => {
      const fi = w.reduce((a, x, c) => a + x * L.F[IMPLANT][c], 0), ff = w.reduce((a, x, c) => a + x * L.F[FEMUR][c], 0);
      return Math.round(100 * fi / (fi + ff));
    });
  }
  // Máximo do von Mises no implante para os pesos w, nos nós de canto como na legenda, sem mexer no estado desenhado.
  function implantPeak(w) {
    const M = model;
    if (!M.impNodes) { const list = []; for (let i = 0; i < M.nodes; i++) if (M.nb[i] === IMPLANT) list.push(i); M.impNodes = Uint32Array.from(list); }
    let top = 0;
    const L = M.impNodes, S = [0, 0, 0, 0, 0, 0];
    for (let q = 0; q < L.length; q++) {
      const i = L[q];
      for (let k = 0; k < 6; k++) { let v = 0; for (let c = 0; c < w.length; c++) v += w[c] * M.cs[c][6 * i + k]; S[k] = v; }
      const v = Math.sqrt(0.5 * ((S[0] - S[1]) ** 2 + (S[1] - S[2]) ** 2 + (S[2] - S[0]) ** 2) + 3 * (S[3] ** 2 + S[4] ** 2 + S[5] ** 2));
      if (v > top) top = v;
    }
    return top;
  }

  // ---------------------------------------------------------------- corte das zonas
  function cut(ax, c) {
    const M = model, P = M.pos, T = M.tet, B = M.tbody, n = M.nodes, dn = new Float32Array(n);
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
  const ZONE_AXIS = 0;
  function planes() {
    const lo = model.lo[ZONE_AXIS], hi = model.hi[ZONE_AXIS];
    return { ax: ZONE_AXIS, ca: lo + state.a * (hi - lo) - 1e-3, cb: lo + state.b * (hi - lo) };
  }
  const cutY = () => model.mid[IMPLANT][1];

  // ---------------------------------------------------------------- vistas
  function viewFor(step) {
    const M = model;
    if (step === 0) return { yaw: -0.5, pitch: 0.1, zoom: portrait() ? 1.3 : 1, px: 0, py: 0, c: [8, 165, -470], r: 900 };
    if (step === 3) return { yaw: -0.12, pitch: 0.06, zoom: 1.45, px: 0, py: 0, c: [M.mid[FEMUR][0], cutY(), (M.zr.femurTop + M.zr.tip) / 2 + 25], r: M.radius };
    return { yaw: -0.5, pitch: 0.12, zoom: portrait() ? 1.08 : 0.95, px: 0, py: 0, c: M.center.slice(), r: M.radius };
  }
  const portrait = () => !refs.view || refs.view.clientHeight > refs.view.clientWidth;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function fly(to, ms, then) {
    flight = { from: JSON.parse(JSON.stringify(view)), to, t0: performance.now(), ms, then };
    schedule();
  }
  function flyStep(now) {
    if (!flight) return false;
    const f = Math.min(1, (now - flight.t0) / flight.ms), e = ease(f), a = flight.from, b = flight.to;
    const lerp = (x, y) => x + (y - x) * e;
    view = {
      yaw: lerp(a.yaw, b.yaw), pitch: lerp(a.pitch, b.pitch), zoom: lerp(a.zoom, b.zoom), px: lerp(a.px, b.px), py: lerp(a.py, b.py),
      c: a.c.map((x, i) => lerp(x, b.c[i])), r: Math.exp(lerp(Math.log(a.r), Math.log(b.r)))
    };
    if (f >= 1) { const then = flight.then; flight = null; if (then) then(); }
    return true;
  }

  // ---------------------------------------------------------------- barra
  function renderBar() {
    const bar = document.getElementById('bar');
    const others = LANGS.filter((l) => l[0] !== state.lang);
    const langButton = h('button', {
      type: 'button', class: 'tool lang-button', 'aria-haspopup': 'menu', 'aria-expanded': String(state.langOpen), 'aria-label': t('bar.language'),
      title: t('bar.language_tip'), onclick: (e) => { e.stopPropagation(); set({ langOpen: !state.langOpen }); }
    }, svg(ICON.globe), state.lang.toUpperCase(), svg(ICON.caret));
    const menu = state.langOpen ? h('div', { class: 'lang-menu', role: 'menu', 'aria-label': t('bar.language') },
      others.map((l) => h('button', { type: 'button', class: 'lang-item', role: 'menuitem', lang: l[2], onclick: () => chooseLanguage(l[0]) },
        h('b', null, l[0].toUpperCase()), l[1]))) : null;
    bar.replaceChildren(
      h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('strong', { class: 'brand' }, 'Femur Implant Simulation'),
      h('span', { class: 'spacer' }),
      h('button', { type: 'button', class: 'tool', 'aria-label': t('bar.share'), title: t('bar.share_tip'), onclick: () => set({ share: true }) }, svg(ICON.qr)),
      h('button', {
        type: 'button', class: 'tool theme', role: 'switch', 'aria-checked': String(state.theme === 'dark'), 'aria-label': t('bar.dark'), title: t('bar.theme_tip'),
        onclick: () => { const theme = state.theme === 'dark' ? 'light' : 'dark'; store('theme', theme); set({ theme }); }
      }, svg(ICON.sun), h('span', { class: 'switch-track', 'aria-hidden': 'true' }, h('span', { class: 'switch-knob' })), svg(ICON.moon)),
      h('span', { class: 'lang' }, langButton, menu)
    );
  }
  function chooseLanguage(code) {
    loadCatalog(code).then(() => set({ lang: code, langOpen: false }));
  }

  // ---------------------------------------------------------------- etapas
  const opt = (on, label, pick, attrs) => h('button', Object.assign({ type: 'button', class: 'opt', 'aria-pressed': String(on), onclick: pick }, attrs || {}), label);

  function goTo(step) {
    state.panel = null;
    if (!model || flight) { state.step = step; render(); return; }
    const from = state.step;
    state.playing = false;
    if (from === 0 && step === 1) {
      // o zoom do corpo inteiro para o quadril é a passagem da etapa 1 para a 2
      state.leaving = true; render();
      fly(viewFor(1), 1500, () => { state.leaving = false; set({ step: 1 }); });
      return;
    }
    state.step = step;
    if (step === 4 && from === 3) { render(); return; }
    fly(viewFor(step === 4 ? 2 : step), from === step ? 0 : 900);
    render();
  }

  function renderColumn() {
    const column = document.getElementById('column'), s = state, kids = [];
    kids.push(h('div', { class: 'title-row' },
      h('h1', null, (s.step + 1) + '. ' + t('step.' + (s.step + 1))),
      s.step === STEPS - 1 ? null : h('button', { type: 'button', class: 'info', 'aria-label': t('info.open'), title: t('info.open'), onclick: () => set({ panel: s.panel ? null : 'step' }) }, svg(ICON.info))));
    kids.push(h('nav', { class: 'steps', 'aria-label': t('bar.menu') }, Array.from({ length: STEPS }, (_, i) => h('button', {
      type: 'button', class: 'dot' + (i === s.step ? ' on' : i < s.step ? ' done' : ''), 'aria-current': i === s.step ? 'step' : null,
      title: t('step.go_tip', { n: i + 1, name: t('step.' + (i + 1)) }), onclick: () => goTo(i)
    }, h('b', null, String(i + 1)), h('span', { class: 'dot-name' }, t('step.' + (i + 1)))))));
    const box = h('div', { class: 'controls' });
    if (s.step === 1) box.append(...controls2());
    if (s.step === 2) box.append(...controls3());
    if (s.step === 3) box.append(...controls4());
    if (s.step === 4) box.append(...controls5());
    kids.push(box);
    const last = s.step === STEPS - 1;
    kids.push(h('div', { class: 'foot' },
      h('button', { type: 'button', class: 'back', 'aria-label': t('nav.back'), title: t('nav.back'), disabled: s.step === 0, onclick: () => goTo(s.step - 1) }, svg(ICON.back)),
      last ? h('button', { type: 'button', class: 'primary', disabled: !s.sent, title: s.sent ? null : t('nav.restart_tip'), onclick: restart }, svg(ICON.restart), ' ', t('nav.restart'))
        : h('button', { type: 'button', class: 'primary', disabled: !!s.leaving, onclick: () => goTo(s.step + 1) }, t('nav.next'), ' ', svg(ICON.next))));
    column.replaceChildren(...kids);
  }

  function rangeRow(left, right, value, onInput, tip) {
    const input = h('input', { type: 'range', min: 0, max: 100, step: 1, value, 'aria-label': left + ' — ' + right, oninput: (e) => onInput(Number(e.target.value)) });
    return h('label', { class: 'pair', title: tip }, h('span', null, left), input, h('span', null, right));
  }
  function controls2() {
    return [
      rangeRow(t('cad.cad'), t('cad.mesh'), state.mesh, (v) => { state.mesh = v; schedule(); }, t('cad.tip')),
      rangeRow(t('explode.0'), t('explode.1'), state.explode, (v) => { state.explode = v; schedule(); }, t('explode.tip'))
    ];
  }
  function controls3() {
    const s = state;
    refs.kgOut = h('output', null, s.kg + ' kg');
    const weight = h('label', { class: 'slider', title: t('load.weight_tip') }, t('load.weight'),
      h('input', { type: 'range', min: 40, max: 140, step: 1, value: s.kg, oninput: (e) => { set({ kg: Number(e.target.value) }, 'light'); } }), refs.kgOut);
    const acts = h('div', { class: 'acts', role: 'radiogroup', 'aria-label': t('loads.activity') }, ACTS.map((a, i) => h('button', {
      type: 'button', class: 'act', role: 'radio', 'aria-checked': String(i === s.act), title: t('act.tip'), onclick: () => set({ act: i })
    }, svg(ICON.acts[i]), t('act.' + i), h('small', null, a[0] + '%'))));
    const kinds = h('div', { class: 'seg' },
      opt(s.qty === 'u', [svg(ICON.u), t('result.short_u')], () => set({ qty: 'u' }), { title: t('result.u_tip') }),
      opt(s.qty === 'vm', [svg(ICON.vm), t('result.vm')], () => set({ qty: 'vm' }), { title: t('result.vm_tip') }));
    const scopes = h('div', { class: 'seg' },
      opt(s.scope === 0, [svg(ICON.all), t('scope.all')], () => set({ scope: 0 }), { title: t('scope.all_tip') }),
      opt(s.scope === IMPLANT, [svg(ICON.implant), t('scope.implant')], () => set({ scope: IMPLANT }), { title: t('scope.implant_tip') }));
    refs.thumbA = h('button', { type: 'button', class: 'thumb', 'aria-label': t('cut.a'), title: t('cut.a_tip'), onkeydown: (e) => keySlide('a', e) }, h('span'));
    refs.thumbB = h('button', { type: 'button', class: 'thumb', 'aria-label': t('cut.b'), title: t('cut.b_tip'), onkeydown: (e) => keySlide('b', e) }, h('span'));
    refs.zGeo = h('span', { class: 'zone z-geo' }); refs.zMesh = h('span', { class: 'zone z-mesh' }); refs.zRes = h('span', { class: 'zone z-res' });
    refs.track = h('div', { class: 'track' }, refs.zGeo, refs.zMesh, refs.zRes, refs.thumbA, refs.thumbB);
    [['a', refs.thumbA], ['b', refs.thumbB]].forEach((q) => {
      q[1].addEventListener('pointerdown', (e) => { q[1].setPointerCapture(e.pointerId); grabbed = q[0]; slide(q[0], e.clientX); });
      q[1].addEventListener('pointermove', (e) => { if (grabbed === q[0]) slide(q[0], e.clientX); });
      ['pointerup', 'pointercancel'].forEach((type) => q[1].addEventListener(type, () => { grabbed = null; }));
    });
    const play = h('button', {
      type: 'button', class: 'play' + (s.playing ? ' on' : ''), 'aria-pressed': String(s.playing), 'aria-label': t(s.playing ? 'anim.pause' : 'anim.play'), title: t('anim.tip'),
      onclick: () => { anim.phase = 0; set({ playing: !state.playing }); }
    }, svg(s.playing ? ICON.pause : ICON.play));
    const zones = h('div', { class: 'zones' }, h('span', null, svg(ICON.geometry), t('zone.geometry')), h('span', null, svg(ICON.mesh), t('zone.mesh')), h('span', null, svg(ICON.result), t('zone.result')));
    setTimeout(() => { placeThumbs(); const on = acts.querySelector('[aria-checked="true"]'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    return [weight, acts, h('div', { class: 'two' }, kinds, scopes), h('div', { class: 'cutrow' }, h('div', { class: 'cutbox' }, refs.track, zones), play)];
  }
  function controls4() {
    refs.shareRows = [0, 1, 2].map(() => ({ bar: h('i'), stem: h('b'), bone: h('span') }));
    return [h('div', { class: 'shares' }, ['top', 'mid', 'tip'].map((k, i) => h('div', { class: 'lvl', title: t('share4.row_tip') },
      h('span', { class: 'share-name' }, t('share4.' + k)),
      h('div', { class: 'share-bar' }, h('div', { class: 'share-track' }, refs.shareRows[i].bar),
        h('div', { class: 'share-nums' }, h('span', null, t('share4.stem') + ' ', refs.shareRows[i].stem), h('span', null, t('share4.bone') + ' ', refs.shareRows[i].bone))))))];
  }
  function controls5() {
    return [
      h('div', { class: 'send-row' },
        h('input', { type: 'text', class: 'name', placeholder: t('survey.name'), 'aria-label': t('survey.name'), value: state.name, autocomplete: 'off', oninput: (e) => { state.name = e.target.value; } }),
        // demonstração: enviar só limpa o que foi preenchido; nada sai do navegador
        h('button', { type: 'button', class: 'outline send', disabled: !state.vote, onclick: () => set({ vote: '', name: '', sent: true }) }, t('survey.send'))),
      h('span', { class: 'muted small' }, t('survey.demo'))
    ];
  }
  function restart() {
    if (!state.sent) return;
    Object.assign(state, LAB(), { vote: '', name: '', sent: false, mesh: 0, explode: 0, step: 0, panel: null });
    view = viewFor(0); anim.skin = 1;
    render();
  }

  function placeThumbs() {
    const s = state;
    if (!refs.thumbA || !refs.thumbA.isConnected) return;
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

  // ---------------------------------------------------------------- figura
  function notesFor() {
    const s = state;
    if (s.step === 0) return s.leaving ? [] : [['note.1', 'hip']];
    if (s.step === 1) return [['note.2a', 'pelvis'], ['note.2b', 'cap']];
    if (s.step === 2) return [['note.act' + s.act, 'hip']];
    if (s.step === 3) return [['note.4', 'top']];
    return [];
  }
  function renderFigure() {
    const s = state;
    refs.scene.setAttribute('aria-label', t('aria.scene'));
    refs.recenter.setAttribute('aria-label', t('common.recenter'));
    refs.recenter.title = t('common.recenter');
    const message = s.failed ? t(s.failed) : !model ? t('message.loading') : '';
    refs.status.textContent = message;
    refs.status.hidden = !message;
    const results = s.step === 2;
    refs.legend.hidden = !model || !results;
    if (results) {
      refs.legendTitle = h('div', { class: 'legend-title' });
      refs.legendValues = Array.from({ length: 10 }, () => h('span', null));
      refs.legend.replaceChildren(refs.legendTitle, h('div', { class: 'unit' }, t('legend.unit', { unit: s.qty === 'vm' ? 'MPa' : 'mm' })),
        h('div', { class: 'legend-scale' }, h('div', { class: 'legend-chips', 'aria-hidden': 'true' }, BANDS.slice().reverse().map((c) => h('span', { style: { background: c } }))),
          h('div', { class: 'legend-values' }, refs.legendValues)),
        h('div', { class: 'deform-tag', title: t('legend.deform_tip', { k: DEFORM }) }, t('legend.deform_k', { k: DEFORM })));
    }
    refs.bodies.hidden = !model || s.step !== 1;
    refs.bodies.replaceChildren(...BODY_COLORS.map((c, i) => h('span', null, h('i', { style: { background: c } }), t('body.' + (i + 1)))));
    const notes = notesFor();
    refs.pins = notes.map((n, i) => h('span', { class: 'pin' + (i === 0 ? ' key' : ''), 'aria-hidden': 'true' }, String(i + 1)));
    refs.pinLayer.replaceChildren(...refs.pins);
    refs.notes.hidden = !notes.length || !model;
    refs.notes.replaceChildren(...notes.map((n, i) => h('div', { class: 'note' }, h('span', { class: 'pin static' + (i === 0 ? ' key' : '') }, String(i + 1)), h('span', null, t(n[0])))));
    refs.survey.hidden = s.step !== 4;
    if (s.step === 4) {
      const face = (kind, happy) => h('button', { type: 'button', class: 'face ' + kind, 'aria-pressed': String(s.vote === kind), onclick: () => set({ vote: kind }) },
        html('span', { class: 'face-art', 'aria-hidden': 'true' }, '<svg width="66" height="66" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" fill="' + (happy ? '#1E9E4A' : '#D62C2C') + '"/><circle cx="29" cy="34" r="5" fill="#fff"/><circle cx="55" cy="34" r="5" fill="#fff"/><path d="' + (happy ? 'M24 50 Q42 68 60 50' : 'M24 62 Q42 46 60 62') + '" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>'),
        t(happy ? 'survey.yes' : 'survey.no'));
      refs.survey.replaceChildren(h('div', { class: 'survey-card' }, h('h2', null, t('survey.q')),
        h('div', { class: 'faces' }, face('yes', true), face('no', false)),
        h('span', { class: 'thanks', role: 'status' }, s.sent ? t('survey.thanks') : '')));
    }
    refs.recenter.hidden = !model || s.step === 4;
  }

  // Atualização leve: números que dependem do peso e da atividade, sem refazer a coluna.
  function light() {
    const s = state;
    if (refs.kgOut && refs.kgOut.isConnected) refs.kgOut.textContent = s.kg + ' kg';
    if (model) {
      const C = current();
      if (s.step === 2 && refs.legendValues) {
        // escala do próprio caso, como no Mechanical: 9 faixas iguais do Min ao Max
        const st = C.stats[s.scope ? 1 : 0], vm = s.qty === 'vm', top = vm ? st.vmmax : st.umax, low = vm ? st.vmmin : st.umin;
        refs.legendTitle.textContent = t(vm ? 'legend.vm' : 'legend.u') + (s.scope ? ' · ' + t('body.' + IMPLANT) : '');
        refs.legendValues.forEach((span, i) => {
          const k = 9 - i, tag = k === 9 ? 'Max' : k === 0 ? 'Min' : '';
          span.replaceChildren(tag ? h('b', { class: k === 9 ? 'max' : 'min' }, tag) : '', fmt(low + (top - low) * k / 9));
        });
      }
      if (s.step === 3 && refs.shareRows) {
        stemShare(load(s.kg, s.act).w).forEach((p, i) => {
          const r = refs.shareRows[i];
          r.stem.textContent = p + '%'; r.bone.textContent = (100 - p) + '%';
          r.bar.style.width = Math.max(0, Math.min(100, p)) + '%';
          shares()[i].pct = p;
        });
      }
    }
    schedule();
  }

  // ---------------------------------------------------------------- explicação
  function renderPanel() {
    const panel = document.getElementById('panel'), s = state;
    panel.hidden = !s.panel || s.step === STEPS - 1;
    if (panel.hidden) { panel.replaceChildren(); return; }
    const n = s.step + 1;
    panel.setAttribute('aria-label', t('i' + n + '.title'));
    const body = h('div', { class: 'panel-body' });
    if (!model) body.append(h('span', { class: 'muted' }, t('message.loading')));
    else body.append(...[panel1, panel2, panel3, panel4][s.step]());
    panel.replaceChildren(h('div', { class: 'panel-head' }, h('h2', null, t('i' + n + '.title')),
      h('button', { type: 'button', class: 'close', 'aria-label': t('info.close'), onclick: () => set({ panel: null }) }, svg(ICON.close))), body);
  }
  const points = (keys) => h('ul', { class: 'points' }, keys.map((k) => h('li', null, t(k))));
  function panel1() {
    return [points(['i1.a', 'i1.b', 'i1.c', 'i1.d'])];
  }
  function panel2() {
    const M = model, kind = (b) => t(b >= IMPLANT ? 'i2.titanium' : 'i2.bone');
    const mid = M.ea.length, total = Object.values(M.count).reduce((a, x) => a + x, 0);
    return [
      h('div', { class: 'grid4' }, h('b', null, t('model.body')), h('b', null, t('i2.material')), h('b', { class: 'r' }, t('model.E')), h('b', { class: 'r' }, t('model.nu')),
        [1, 2, 3, 4].map((b) => [h('span', null, t('body.' + b)), h('span', null, kind(b)), h('span', { class: 'r' }, group(M.material[b].E)), h('span', { class: 'r' }, M.material[b].nu.toFixed(2))])),
      html('div', { class: 'formula' }, '<i>E</i><sub>' + t('body.3') + '</sub> / <i>E</i><sub>' + t('body.2') + '</sub> = ' + group(M.material[3].E) + ' / ' + group(M.material[2].E) + ' = ' + (M.material[3].E / M.material[2].E).toFixed(2)),
      h('span', null, t('i2.ratio', { r: (M.material[3].E / M.material[2].E).toFixed(1) })),
      h('h3', null, t('zone.mesh')),
      h('span', null, t('i2.mesh')),
      h('div', { class: 'grid2' }, h('b', null, t('model.body')), h('b', { class: 'r' }, t('model.elements')),
        [1, 2, 3, 4].map((b) => [h('span', null, t('body.' + b)), h('span', { class: 'r' }, group(M.count[b]))]),
        h('b', null, t('i2.total')), h('b', { class: 'r' }, group(total)),
        h('b', null, t('i2.nodes')), h('b', { class: 'r' }, group(M.nodes + mid))),
      h('span', { class: 'note' }, t('i2.contact'))
    ];
  }
  function panel3() {
    const L = load(state.kg, state.act), deg = (x) => x + '°';
    return [
      h('span', null, t('i3.ref')),
      h('ul', { class: 'points refs' },
        h('li', null, 'Bergmann G. et al. (2001). Hip contact forces and gait patterns from routine activities. J Biomech 34: 859–871.'),
        h('li', null, 'Bergmann G. et al. (2016). Standardized loads acting in hip implants. PLoS ONE 11: e0155612.')),
      h('div', { class: 'grid4' }, h('b', null, t('loads.activity')), h('b', { class: 'r' }, t('loads.pct')), h('b', { class: 'r' }, t('loads.front')), h('b', { class: 'r' }, t('loads.sagittal')),
        ACTS.map((a, i) => [h('span', null, t('act.' + i)), h('span', { class: 'r' }, a[0]), h('span', { class: 'r' }, deg(a[1])), h('span', { class: 'r' }, deg(a[2]))])),
      html('div', { class: 'formula' }, '<div>|<b>F</b>| = <i>m</i> · <i>g</i> · <i>p</i> / 100,&nbsp; <i>g</i> = ' + G + ' m/s²</div><div><b>F</b> = |<b>F</b>| · (−tan <i>α</i><sub>f</sub>, −tan <i>α</i><sub>s</sub>, 1) / ‖·‖</div>'),
      h('span', null, t('i3.fea')),
      html('div', { class: 'formula' }, '<div><b>K</b><sup>T</sup> <b>u</b> + <b>R</b><sub>g</sub> = <b>F</b></div><div><b>σ</b> = <i>u</i><sub>x</sub> <b>σ</b><sub>x</sub> + <i>u</i><sub>y</sub> <b>σ</b><sub>y</sub> + <i>u</i><sub>z</sub> <b>σ</b><sub>z</sub> + <b>σ</b><sub>g</sub></div>'),
      h('span', { class: 'note' }, t('loads.now', { kg: state.kg, act: t('act.' + state.act), f: fmt(L.mag), ux: fmt(L.u[0]), uy: fmt(L.u[1]), uz: fmt(L.u[2]) })),
      h('span', null, t('i3.sum')),
      h('span', { class: 'note strong' }, t('i3.time'))
    ];
  }
  function panel4() {
    const kg = state.kg, rows = ACTS.map((a, i) => { const L = load(kg, i); return { mag: L.mag, peak: implantPeak(L.w), top: stemShare(L.w)[0] }; });
    const now = stemShare(load(kg, state.act).w), walk = rows[2], trip = rows[5];
    return [
      h('span', null, t('i4.lead')),
      html('div', { class: 'formula' }, '<div><i>F</i><sub>z</sub> = ∫ <i>σ</i><sub>zz</sub> d<i>A</i></div><div>' + t('share4.stem') + ' % = 100 · <i>F</i><sub>z,' + t('share4.stem') + '</sub> / (<i>F</i><sub>z,' + t('share4.stem') + '</sub> + <i>F</i><sub>z,' + t('share4.bone') + '</sub>)</div>'),
      h('div', { class: 'grid3' }, h('b', null, t('i4.level')), h('b', { class: 'r' }, t('share4.stem')), h('b', { class: 'r' }, t('share4.bone')),
        ['top', 'mid', 'tip'].map((k, i) => [h('span', null, t('share4.' + k)), h('span', { class: 'r' }, now[i] + '%'), h('span', { class: 'r' }, (100 - now[i]) + '%')])),
      h('span', null, t('i4.shield')),
      h('h3', null, t('i4.acts', { kg })),
      h('div', { class: 'grid4' }, h('b', null, t('loads.activity')), h('b', { class: 'r' }, t('i4.force')), h('b', { class: 'r' }, t('i4.peak')), h('b', { class: 'r' }, t('i4.top')),
        rows.map((r, i) => [h('span', null, t('act.' + i)), h('span', { class: 'r' }, group(Math.round(r.mag))), h('span', { class: 'r' }, fmt(+r.peak.toFixed(2))), h('span', { class: 'r' }, r.top + '%')])),
      h('span', null, t('i4.read', { r: (trip.peak / walk.peak).toFixed(2), f: (trip.mag / walk.mag).toFixed(2) })),
      h('span', { class: 'note' }, t('i4.limits'))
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
      'uniform mat4 m;uniform mat3 rot;uniform float factor;uniform vec3 shift;uniform vec3 axis;uniform float which;uniform float vlo;uniform float vhi;uniform float lift;uniform float amp;' +
      'uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;uniform vec3 c4;uniform vec3 e1;uniform vec3 e2;uniform vec3 e4;' +
      'varying float vt;varying float dd;varying float dy;varying vec3 nv;varying vec3 base;varying float vb;' +
      'void main(){vec3 eb=b<1.5?e1:(b<2.5?e2:(b>3.5&&b<4.5?e4:vec3(0.0)));vec3 q=p+factor*d+shift+eb;dd=dot(p,axis);dy=p.y;vb=b;' +
      'float v=amp*mix(um,vm,which);vt=(v-vlo)/max(vhi-vlo,1e-30);nv=rot*nr;' +
      'vec3 c=b<1.5?c1:(b<2.5?c2:(b<3.5?c3:c4));base=mix(c,vec3(1.0),lift);gl_Position=m*vec4(q,1.0);}';
    // modos: 0 geometria, 1 malha, 2 resultado, 3 linha, 4 corpo transparente (fantasma), 5 pele
    const fs = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'varying float vt;varying float dd;varying float dy;varying vec3 nv;varying vec3 base;varying float vb;uniform sampler2D bands;uniform float mode;uniform vec3 ink;' +
      'uniform float lo;uniform float hi;uniform float keep;uniform float alpha;uniform float wipe;uniform float side;uniform float clipy;uniform float dark;' +
      'void main(){if(dd<lo||dd>=hi)discard;if(keep>0.5&&abs(vb-keep)>0.5)discard;if(keep<-0.5&&abs(vb+keep)<0.5)discard;' +
      'if(side>0.5&&gl_FragCoord.x<wipe)discard;if(side<-0.5&&gl_FragCoord.x>=wipe)discard;' +
      'if(clipy>-1e8&&abs(vb-2.0)<0.5&&dy<clipy)discard;' +
      'if(mode>2.5&&mode<3.5){gl_FragColor=vec4(ink,1.0);return;}' +
      'vec3 n=normalize(nv);' +
      'if(mode>4.5){float nd=abs(n.z);float fr=pow(1.0-nd,2.0);float a=mix(0.05,0.9,pow(fr,1.4))*alpha;' +
      'vec3 cs=mix(dark>0.5?vec3(0.45,0.55,0.68):vec3(0.72,0.80,0.88),dark>0.5?vec3(0.62,0.72,0.86):vec3(0.36,0.48,0.62),fr);gl_FragColor=vec4(cs,a);return;}' +
      'vec3 c=mode>1.5&&mode<3.5?texture2D(bands,vec2((floor(clamp(vt,0.0,0.9999)*9.0)+0.5)/9.0,0.5)).rgb:base;' +
      'vec3 L=normalize(vec3(-0.3,0.45,0.85));vec3 F=normalize(vec3(0.7,-0.25,0.65));' +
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
    ['m', 'rot', 'factor', 'shift', 'axis', 'which', 'vlo', 'vhi', 'lift', 'amp', 'c1', 'c2', 'c3', 'c4', 'e1', 'e2', 'e4', 'mode', 'ink', 'lo', 'hi', 'keep', 'alpha', 'wipe', 'side', 'clipy', 'dark']
      .forEach((k) => { uniforms[k] = context.getUniformLocation(program, k); });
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
      skin: make(context.ARRAY_BUFFER, skin.verts), skinIdx: make(context.ELEMENT_ARRAY_BUFFER, skin.idx), ns: skin.idx.length,
      capA: { tri: context.createBuffer(), line: context.createBuffer(), key: '' }, capB: { tri: context.createBuffer(), line: context.createBuffer(), key: '' },
      capY: { tri: context.createBuffer(), line: context.createBuffer(), key: '' }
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
    const R = rotation(), c = view.c, s = view.zoom * Math.min(w, ht) / (2.08 * view.r);
    const S = [2 * s / w, 2 * s / ht, -1 / (2.6 * Math.max(view.r, 1300))], pan = [2 * view.px / w, 2 * view.py / ht, 0];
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
    pending = requestAnimationFrame((now) => { pending = 0; draw(now); });
  }
  const approach = (v, target, dt, ms) => (Math.abs(target - v) < 1e-3 ? target : v + (target - v) * Math.min(1, dt / ms));

  function draw(now) {
    const cv = refs.scene;
    if (!model || !cv.clientWidth || glFailed) return;
    if (!gl) {
      gl = cv.getContext('webgl', { antialias: true, alpha: false });
      if (!gl || !setupGl(gl)) { gl = null; glFailed = true; set({ failed: 'message.webgl' }); return; }
    }
    now = now || performance.now();
    const dt = anim.last ? Math.min(64, now - anim.last) : 16;
    anim.last = now;
    let busy = flyStep(now);
    const s = state, M = model, step = s.step;
    // o corpo transparente fica nas etapas 1 e 2 e some ao entrar nos resultados; a vista explodida só na etapa 2
    const skinTarget = step <= 1 ? 1 : 0, exTarget = step === 1 ? s.explode / 100 : 0;
    const sk = approach(anim.skin, skinTarget, dt, 160), ex = approach(anim.explode, exTarget, dt, 110);
    busy = busy || sk !== skinTarget || ex !== exTarget;
    anim.skin = sk; anim.explode = ex;
    let f = 1;
    if (s.playing && step === 2) { anim.phase = (anim.phase + dt / 1800) % 1; f = 0.5 - 0.5 * Math.cos(2 * Math.PI * anim.phase); busy = true; }
    const box = size(cv), cam = camera(box.w, box.h), u = uniforms, g = gpu;
    const C = current();
    if (dirty) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.node); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.node);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.surf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.surf);
      dirty = false;
    }
    gl.viewport(0, 0, cv.width, cv.height);
    const darkBg = s.theme === 'dark', bg = darkBg ? [0.106, 0.133, 0.169] : [1, 1, 1];
    gl.clearColor(bg[0], bg[1], bg[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.uniformMatrix4fv(u.m, false, cam.m);
    const R = cam.R;
    gl.uniformMatrix3fv(u.rot, false, new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]));
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    BODY_COLORS.forEach((c, i) => gl.uniform3fv(u['c' + (i + 1)], rgb(c)));
    const shiftOf = (b) => { const e = EXPLODE.find((x) => x[0] === b); return e ? e[1].map((x) => x * e[2] * ex) : [0, 0, 0]; };
    gl.uniform3fv(u.e1, shiftOf(1)); gl.uniform3fv(u.e2, shiftOf(2)); gl.uniform3fv(u.e4, shiftOf(4));
    gl.uniform1f(u.dark, darkBg ? 1 : 0);
    const results = step === 2, vm = s.qty === 'vm';
    const factor = results ? DEFORM * f : 0;
    gl.uniform1f(u.factor, factor);
    gl.uniform1f(u.amp, f);
    gl.uniform1f(u.which, vm ? 1 : 0);
    const st = C.stats[s.scope ? 1 : 0];
    gl.uniform1f(u.vlo, vm ? st.vmmin : st.umin);
    gl.uniform1f(u.vhi, vm ? st.vmmax : st.umax);
    const ink = [0.07, 0.08, 0.09], big = 1e9;
    const pass = (buf, elems, count, prim, o) => {
      if (!count) return;
      bind(buf);
      gl.uniform3fv(u.shift, o.shift || [0, 0, 0]); gl.uniform1f(u.lo, o.lo === undefined ? -big : o.lo); gl.uniform1f(u.hi, o.hi === undefined ? big : o.hi);
      gl.uniform1f(u.mode, o.mode); gl.uniform1f(u.lift, o.lift || 0); gl.uniform3fv(u.axis, o.axis || [1, 0, 0]);
      gl.uniform3fv(u.ink, o.ink || ink); gl.uniform1f(u.keep, o.keep || 0); gl.uniform1f(u.alpha, o.alpha === undefined ? 1 : o.alpha);
      gl.uniform1f(u.side, o.side || 0); gl.uniform1f(u.clipy, o.clipy === undefined ? -1e9 : o.clipy);
      if (elems) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elems); gl.drawElements(prim, count, gl.UNSIGNED_INT, 0); } else gl.drawArrays(prim, 0, count);
    };
    gl.uniform1f(u.wipe, s.mesh / 100 * cv.width);
    let extra = null;
    if (step === 2) extra = drawResults(pass, C, factor);
    else if (step === 3) drawCut(pass);
    else {
      // geometria e, na etapa 2, a malha por cima da régua CAD → malha
      const meshOn = step === 1 && s.mesh > 0;
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { mode: 0, side: meshOn ? 1 : 0 });
      if (meshOn) pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { mode: 1, lift: 0.3, side: -1 });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      pass(g.node, g.feat, g.nf, gl.LINES, { mode: 3, side: meshOn ? 1 : 0 });
      if (meshOn) pass(g.node, g.edges, g.ne, gl.LINES, { mode: 3, side: -1, ink: s.theme === 'dark' ? [0.75, 0.8, 0.86] : [0.3, 0.33, 0.37] });
    }
    if (sk > 0.001) {
      // corpo transparente: só a camada mais à frente, mais opaca na silhueta
      gl.uniform1f(u.factor, 0);
      gl.colorMask(false, false, false, false);
      pass(g.skin, g.skinIdx, g.ns, gl.TRIANGLES, { mode: 5, alpha: sk });
      gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      pass(g.skin, g.skinIdx, g.ns, gl.TRIANGLES, { mode: 5, alpha: sk });
      gl.depthMask(true); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS);
    }
    overlay(cam, C, factor, extra, ex);
    if (busy) schedule(); else anim.last = 0;
  }

  function drawResults(pass, C, factor) {
    const s = state, g = gpu, pl = planes(), gap = s.b > 0.001 ? 12 : 0, axis = [1, 0, 0];
    const shift = (k) => axis.map((x) => x * gap * k), keepR = s.scope ? IMPLANT : 0;
    const zoneOn = s.b > 0.001;
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    if (zoneOn) {
      const A = capFor('capA', pl.ax, pl.ca), B = capFor('capB', pl.ax, pl.cb);
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(-1), hi: pl.ca, mode: 0 });
      pass(A.tri, null, A.nt, gl.TRIANGLES, { shift: shift(-1), mode: 0 });
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(0), lo: pl.ca, hi: pl.cb, mode: 1, lift: 0.3 });
      pass(A.tri, null, A.nt, gl.TRIANGLES, { shift: shift(0), mode: 1, lift: 0.3 });
      pass(B.tri, null, B.nt, gl.TRIANGLES, { shift: shift(0), mode: 1, lift: 0.3 });
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(1), lo: pl.cb, mode: 2, keep: keepR });
      pass(B.tri, null, B.nt, gl.TRIANGLES, { shift: shift(1), mode: 2, keep: keepR });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      pass(g.node, g.feat, g.nf, gl.LINES, { shift: shift(-1), hi: pl.ca, mode: 3 });
      pass(g.node, g.edges, g.ne, gl.LINES, { shift: shift(0), lo: pl.ca, hi: pl.cb, mode: 3 });
      pass(A.line, null, A.nl, gl.LINES, { shift: shift(0), mode: 3 });
      pass(B.line, null, B.nl, gl.LINES, { shift: shift(0), mode: 3 });
    } else {
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { mode: 2, keep: keepR });
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (keepR) {
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { shift: shift(1), lo: zoneOn ? pl.cb : -1e9, mode: 4, lift: 0.55, keep: -keepR, alpha: 0.16 });
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    return { pl, gap, zoneOn };
  }

  function drawCut(pass) {
    // fêmur aberto por um plano em y que passa pelo meio da haste; a pelve, o CAP e o implante inteiros
    const g = gpu, y = cutY(), Y = capFor('capY', 1, y);
    gl.uniform1f(uniforms.factor, 0);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    pass(g.surf, g.tri, g.nt, gl.TRIANGLES, { mode: 0, clipy: y });
    pass(Y.tri, null, Y.nt, gl.TRIANGLES, { mode: 0, keep: FEMUR, lift: 0.18 });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    pass(g.node, g.feat, g.nf, gl.LINES, { mode: 3, clipy: y });
  }

  function overlay(cam, C, factor, extra, ex) {
    const cv = refs.over, box = size(cv), c = cv.getContext('2d'), M = model, s = state;
    c.setTransform(box.ratio, 0, 0, box.ratio, 0, 0);
    c.clearRect(0, 0, box.w, box.h);
    const ink = s.theme === 'dark' ? '#EDF2F7' : '#17202B';
    c.font = '600 13px Selawik, "Segoe UI", sans-serif';
    if (s.step === 1 && s.mesh > 0 && s.mesh < 100) {
      const x = box.w * s.mesh / 100;
      c.strokeStyle = '#C40C1F'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, box.h); c.stroke();
    }
    if (s.step === 2 && extra) {
      const vm = s.qty === 'vm', st = C.stats[s.scope ? 1 : 0], amp = factor / DEFORM;
      [[vm ? st.vmmaxAt : st.umaxAt, vm ? st.vmmax : st.umax, 'Max', '#FF0000'], [vm ? st.vmminAt : st.uminAt, vm ? st.vmmin : st.umin, 'Min', '#0000FF']].forEach((tag) => {
        const i = tag[0][0], j = tag[0][1], at = (k, arr) => (arr[3 * i + k] + arr[3 * j + k]) / 2;
        if (extra.zoneOn && at(0, M.pos) < extra.pl.cb) return;
        const q = cam.project([0, 1, 2].map((k) => at(k, M.pos) + factor * at(k, C.u) + (k === 0 && extra.zoneOn ? extra.gap : 0)));
        const label = tag[2] + '  ' + fmt(tag[1] * amp), w = c.measureText(label).width + 14, y = q[1] - 30;
        const x = q[0] + 26 + w > box.w - 4 ? q[0] - 26 - w : q[0] + 26;
        c.strokeStyle = ink; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(x < q[0] ? x + w : x, y + 11); c.stroke();
        c.fillStyle = tag[3]; c.fillRect(x, y, w, 22);
        c.fillStyle = '#FFFFFF'; c.fillText(label, x + 7, y + 15.5);
        c.beginPath(); c.arc(q[0], q[1], 3, 0, 2 * Math.PI); c.fillStyle = ink; c.fill();
      });
    }
    if (s.step === 3) {
      const y = cutY();
      shares().forEach((L, i) => {
        const a = cam.project([L.x0 - 6, y, L.z]), b = cam.project([L.x1 + 6, y, L.z]);
        c.strokeStyle = '#C40C1F'; c.lineWidth = 2; c.setLineDash([7, 5]);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
        const label = t('share4.stem') + ' ' + (L.pct === undefined ? '' : L.pct + '%'), w = c.measureText(label).width + 14;
        const x = Math.min(box.w - w - 4, Math.max(b[0], a[0]) + 8), yy = (a[1] + b[1]) / 2 - 11;
        c.fillStyle = s.theme === 'dark' ? '#202833' : '#FFFFFF'; c.strokeStyle = s.theme === 'dark' ? '#303B49' : '#D9DEE4'; c.lineWidth = 1.5;
        c.beginPath(); if (c.roundRect) c.roundRect(x, yy, w, 22, 7); else c.rect(x, yy, w, 22); c.fill(); c.stroke();
        c.fillStyle = ink; c.fillText(label, x + 7, yy + 15.5);
      });
    }
    // eixos
    const R = cam.R, ox = box.w - 44, oy = box.h - (refs.notes.hidden ? 44 : refs.notes.offsetHeight + 54);
    if (s.step !== 4) [['X', '#E0301E', 0], ['Y', '#1F9D3A', 1], ['Z', '#1F4FD8', 2]].map((a) => ({ a, z: R[2][a[2]] })).sort((p, q) => p.z - q.z).forEach((e) => {
      const a = e.a, dx = 28 * R[0][a[2]], dy = -28 * R[1][a[2]];
      c.strokeStyle = a[1]; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + dx, oy + dy); c.stroke();
      c.fillStyle = a[1]; c.fillText(a[0], ox + dx * 1.3 - 4, oy + dy * 1.3 + 5);
    });
    // balões presos ao modelo
    const anchors = {
      hip: M.mid[4], cap: M.mid[4].map((x, k) => x + [-0.6, 0, 0.8][k] * 55 * ex), pelvis: [M.mid[1][0] - 40 - 66 * ex, M.mid[1][1], M.mid[1][2] + 40 + 88 * ex],
      neck: [M.mid[IMPLANT][0] + 10, M.mid[IMPLANT][1], M.mid[IMPLANT][2] + 40], top: [M.mid[FEMUR][0], cutY(), M.zr.femurTop - 20]
    };
    const notes = notesFor();
    (refs.pins || []).forEach((pin, i) => {
      const n = notes[i];
      if (!n) return;
      const q = cam.project(anchors[n[1]]);
      pin.style.left = Math.max(12, Math.min(box.w - 12, q[0])) + 'px';
      pin.style.top = Math.max(12, Math.min(box.h - 12, q[1])) + 'px';
    });
  }

  // ---------------------------------------------------------------- montagem
  function render() {
    const m = mode();
    document.body.className = m + ' step' + (state.step + 1);
    document.getElementById('app').dataset.theme = state.theme;
    document.documentElement.lang = LANGS.find((l) => l[0] === state.lang)[2];
    document.title = 'Femur Implant Simulation · ' + t('step.' + (state.step + 1));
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
    refs.pinLayer = h('div', { class: 'pins' });
    refs.notes = h('div', { class: 'notes' });
    refs.survey = h('div', { class: 'survey' });
    refs.recenter = h('button', { type: 'button', class: 'tool recenter', onclick: () => { if (model && !flight) { fly(viewFor(state.step === 4 ? 2 : state.step), 500); } } }, svg(ICON.recenter));
    refs.view = h('div', { class: 'view' }, refs.scene, refs.over, refs.legend, refs.bodies, refs.pinLayer, refs.notes, refs.recenter, refs.survey, refs.status);
    document.getElementById('figure').replaceChildren(refs.view);
    const sc = refs.scene;
    sc.addEventListener('contextmenu', (e) => e.preventDefault());
    sc.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey }); sc.setPointerCapture(e.pointerId); pinch = null; });
    sc.addEventListener('pointermove', (e) => {
      const p = touches.get(e.pointerId);
      if (!p || !view || flight) return;
      if (touches.size === 2) {
        const before = [...touches.values()].map((q) => [q.x, q.y]);
        p.x = e.clientX; p.y = e.clientY;
        const list = [...touches.values()], d = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        if (pinch) view.zoom = Math.min(12, Math.max(0.3, view.zoom * d / pinch));
        // dois dedos também arrastam a vista
        const mx = (list[0].x + list[1].x) / 2 - (before[0][0] + before[1][0]) / 2, my = (list[0].y + list[1].y) / 2 - (before[0][1] + before[1][1]) / 2;
        view.px += mx; view.py -= my;
        pinch = d;
      } else {
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (p.pan) { view.px += dx; view.py -= dy; } else { view.yaw += dx * 0.008; view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + dy * 0.008)); }
      }
      schedule();
    });
    ['pointerup', 'pointercancel'].forEach((type) => sc.addEventListener(type, (e) => { touches.delete(e.pointerId); pinch = null; }));
    sc.addEventListener('wheel', (e) => { e.preventDefault(); if (!view || flight) return; view.zoom = Math.min(12, Math.max(0.3, view.zoom * Math.exp(-e.deltaY * 0.0012))); schedule(); }, { passive: false });
    sc.addEventListener('keydown', (e) => {
      if (!view) return;
      const turn = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      const zoom = { '+': 1.15, '=': 1.15, '-': 1 / 1.15 }[e.key];
      if (!turn && !zoom) return;
      e.preventDefault();
      if (turn) { view.yaw += turn[0]; view.pitch = Math.min(1.5, Math.max(-1.5, view.pitch + turn[1])); }
      if (zoom) view.zoom = Math.min(12, Math.max(0.3, view.zoom * zoom));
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
  loadCatalog('en')
    .then(() => { render(); loadModel(); })
    .catch(() => { document.getElementById('figure').textContent = 'Femur Implant Simulation: the texts did not load.'; });
})();
