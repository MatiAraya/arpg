'use strict';
// El pueblo: altares de cada rift (se encienden con su objeto), códice plateado en el centro de la plaza y los objetos de los rifts.
// Todo se dibuja con las mismas láminas de píxeles a un tercio que el resto del campamento (campamento.js).
const PX1 = '#8d887b', PX2 = '#6d695f', PX3 = '#4e4b45', PX4 = '#a9a393', W1 = '#8a6840', W2 = '#664a2c', W3 = '#463220', FE = '#5b5650', FE1 = '#8a8372';
const tono = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.round(Math.max(0, Math.min(255, k > 1 ? v + (255 - v) * (k - 1) : v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const rgbDe = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

function dais(R, elip, on, col, cx, cy, rx, ry, runas = 14) {
  elip(PX3, cx, cy + 3, rx + 2, ry + 1); elip(PX2, cx, cy + 2, rx, ry); elip(PX1, cx, cy, rx - 2, ry - 1); elip('#7b766a', cx, cy, rx - 5, ry - 3.5);
  for (let i = 0; i < runas; i++) { const a = i * TAU / runas; R(on ? col : PX3, cx + Math.cos(a) * (rx - 8), cy + Math.sin(a) * (ry - 5), 2, 1); }
}
function pilar(R, x, base, h, w, on, col, roto) {
  const t = base - h; R(PX3, x - w / 2, t, w, h); R(PX2, x - w / 2 + 1, t, w - 3, h); R(PX1, x - w / 2, t, 2, h); R(PX3, x + w / 2 - 2, t, 2, h);
  for (let y = t + 7; y < base - 2; y += 7) R(PX3, x - w / 2, y, w, 1);
  if (!roto) { R(on ? col : PX3, x - 1, t + 9, 2, 5); R(on ? col : PX3, x - 3, t + 11, 6, 1); }
  R(PX4, x - w / 2 - 1, t - 2, w + 2, 3); R(PX1, x - w / 2 - 1, t - 2, w + 2, 1); R(PX3, x - w / 2 - 1, base - 2, w + 2, 3);
}
function cadena(R, x1, y1, x2, y2, sag, c, c2) { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 1.6); for (let i = 0; i <= n; i++) { const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t); R(i % 2 ? c : c2 ?? c, x, y, i % 2 ? 2 : 1, i % 2 ? 1 : 2); } }
const rugoso = (R, x, y, w, h, c, n) => { for (let i = 0; i < n; i++) R(c, x + (i * 7) % w, y + (i * 11) % h, 1, 2); };

const ALT = {}; let ICONO;
function hacerAltares() {
  if (ALT.ogro) return;
  const orco2 = '#e39a4c', orco = '#e39a4c', bos = '#f0b44c', pan = '#8fe3a8', cru = '#e0607f';
  // ---------- Los orcos: cuatro pilares con cadenas cortadas ----------
  const O = on => [lamina(72, 64, ({ R, poli, elip }) => {
    dais(R, elip, on, orco, 36, 50, 31, 11); pilar(R, 14, 47, 34, 9, on, orco); pilar(R, 58, 47, 34, 9, on, orco, !on);
    for (const x of [14, 58]) { poli(FE, x - 4, 13, x, 6, x + 4, 13); R(FE1, x - 4, 13, 8, 1); R(FE, x - 5, 26, 10, 2); R(FE1, x - 5, 26, 10, 1); }
    if (on) { R(FE1, 34, 9, 4, 1); R(FE1, 33, 10, 1, 4); R(FE1, 38, 10, 1, 4); R(FE1, 34, 14, 4, 1); R(orco, 34, 10, 4, 4); cadena(R, 14, 16, 33, 11, 5, FE1, orco); cadena(R, 58, 16, 39, 11, 5, FE1, orco); }
    else { cadena(R, 14, 16, 13, 39, 0, FE1, FE); cadena(R, 58, 16, 61, 30, 0, FE1, FE); R(FE1, 60, 31, 3, 1); R(FE1, 62, 33, 3, 1); for (const [x, y] of [[26, 56], [30, 58], [40, 59], [45, 56], [20, 54]]) { R(FE1, x, y, 4, 1); R(FE, x, y + 1, 4, 1); R(FE, x + 1, y - 1, 2, 1); } R(PX3, 56, 18, 1, 14); R(PX3, 57, 22, 2, 1); }
  }), lamina(72, 64, ({ R, poli }) => {
    pilar(R, 5, 60, on ? 27 : 27, 9, on, orco); if (on) pilar(R, 67, 60, 27, 9, on, orco); else { pilar(R, 67, 60, 11, 9, 0, 0, 1); for (const [x, y, w] of [[50, 59, 6], [56, 61, 5], [60, 57, 4]]) { R(PX3, x, y, w, 4); R(PX2, x, y, w - 1, 3); R(PX1, x, y, w, 1); } }
    if (on) for (const x of [5, 67]) { poli(FE, x - 4, 30, x, 23, x + 4, 30); R(FE1, x - 4, 30, 8, 1); }
    if (on) { cadena(R, 5, 25, 33, 13, 6, FE1, orco); cadena(R, 67, 25, 39, 13, 6, FE1, orco); } else { poli(FE, 1, 49, 5, 43, 9, 49); cadena(R, 5, 46, 5, 54, 0, FE1, FE); }
    R(PX3, 30, 56, 12, 6); R(PX2, 30, 55, 12, 5); R(PX1, 30, 55, 12, 1); R('#1c1814', 33, 56, 6, 2);
  })];
  ALT.ogro = [O(0), O(1)];
  // ---------- El bosque sin sol: tronco partido y raíces que sujetan la luz ----------
  const B = on => { const sep = on ? 0 : 4, corteza = on ? [W2, W1, W3] : ['#5a4a3a', '#76624c', '#3c3025'], hoja = on ? ['#8c5a1c', bos, '#ffd98a'] : ['#4a3d2c', '#5e4d38'];
    return [lamina(72, 64, ({ R, poli, elip }) => {
      elip(W3, 36, 53, 33, 12); elip(on ? '#34472b' : '#2c3626', 36, 52, 31, 11); elip(on ? '#4a6236' : '#3a4630', 36, 50, 27, 9); elip(W3, 36, 49, 22, 7); elip(on ? '#1d1810' : '#17130d', 36, 49, 18, 5.5);
      const mitad = (s) => { const X = x => 36 + s * (x - 36); const base = [[X(8 - s * sep * -1), 50], [X(9), 24], [X(12), 8], [X(17), 2], [X(21), 12], [X(24 + sep * .5), 30], [X(25 + sep * .5), 50]];
        poli(corteza[2], ...base.flat()); poli(corteza[0], ...base.map(([x, y]) => [x + (s > 0 ? -1 : 1), y]).flat()); poli(corteza[1], ...base.map(([x, y], i) => [x + (s > 0 ? -2 : 2) * (i === 0 || i > 5 ? 0 : 1) + (s > 0 ? -3 : 1), y]).slice(0, 4).flat(), X(11), 24);
        for (let i = 0; i < 9; i++) R(corteza[2], X(10 + (i * 5) % 14), 12 + (i * 9) % 34, 1, 5 + i % 4);
        // cara cortada con anillos de crecimiento
        poli('#b08c5a', X(24 + sep * .5), 30, X(25 + sep * .5), 50, X(21 + sep * .3), 50, X(20), 32); R('#8f6c3c', X(22), 38, 1, 8); R('#8f6c3c', X(21), 44, 1, 5); };
      mitad(-1); mitad(1);
      // ramas
      poli(corteza[2], 14, 8, 8, 2, 4, 4, 12, 11); poli(corteza[2], 58, 6, 66, 1, 69, 5, 60, 10); if (on) for (const [x, y] of [[5, 3], [9, 1], [66, 0], [69, 3], [14, 3], [60, 2]]) { R(hoja[0], x, y, 3, 2); R(hoja[1], x, y, 2, 1); R(hoja[2], x, y, 1, 1); } else for (const [x, y] of [[3, 5], [68, 6]]) R(hoja[1], x, y, 2, 1);
      if (on) for (const [x, y] of [[20, 20], [50, 24], [16, 36], [56, 40]]) { R('#5d7d3c', x, y, 3, 1); R('#7a9a52', x, y, 2, 1); }
    }), lamina(72, 64, ({ R, poli, elip }) => {
      // raíces: caídas y flojas si está cerrado; levantadas y abrazando la luz si está abierto
      const raiz = (pts, g1 = 4) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, w = g1 - i * .7 * (g1 > 2.5); elip(corteza[2], x, y + 1, Math.max(1.3, w), Math.max(1, w * .7)); } } for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, w = Math.max(.6, g1 - i * .7 - 1.3); elip(corteza[0], x, y - .5, w, w * .6); R(corteza[1], x - w * .4, y - w * .6, 1, 1); } } };
      if (on) { raiz([[19, 50], [14, 36], [18, 16], [28, 9], [36, 8]], 3.6); raiz([[53, 50], [58, 36], [54, 16], [44, 9], [36, 8]], 3.6); R('#ffd98a', 35, 6, 3, 2); }
      else { raiz([[19, 51], [10, 55], [4, 52]], 3.4); raiz([[53, 51], [62, 56], [69, 53]], 3.4); raiz([[24, 52], [30, 57], [36, 56]], 2.6); raiz([[48, 52], [44, 57], [40, 58]], 2.4); }
      // hueco con la semilla
      elip('#1c1610', 36, 58, 7, 3); elip(W3, 36, 57, 7, 3); elip('#120e09', 36, 57.5, 5, 2);
    })]; };
  ALT.bosque = [B(0), B(1)];
  // ---------- El pantano: piedras hundidas en agua verde ----------
  const Pn = on => { const agua = on ? ['#2f7a58', '#4fb584', '#9be8b0'] : ['#1f2c27', '#2b3b34', '#3a4c43'], pi = on ? ['#5d6e5c', '#85987f', '#34413a'] : ['#434f45', '#5f6d5f', '#28322b'];
    const lajas = (lista) => ({ poli, R }) => { for (const [x, base, h, w, t, rune] of lista) { poli(pi[2], x - w / 2, base, x - w / 2 + t, base - h, x + w / 2 + t, base - h + 2, x + w / 2, base); poli(pi[0], x - w / 2, base, x - w / 2 + t, base - h, x + t, base - h + 1, x, base); poli(pi[1], x - w / 2, base, x - w / 2 + t, base - h, x - w / 2 + t + 2, base - h, x - w / 2 + 2, base); R('#5b7d3c', x - w / 2 + t, base - h - 1, w, 2); R('#7a9a52', x - w / 2 + t + 1, base - h - 1, w - 3, 1); if (rune && on) { R('#bff5cc', x + t * .5, base - h * .65, 1, 6); R('#bff5cc', x + t * .5 - 2, base - h * .45, 5, 1); } else R(pi[2], x + t * .5, base - h * .65, 1, 4); } };
    const atrasL = on ? [[10, 40, 30, 8, 0, 1], [24, 33, 34, 8, -1, 1], [48, 33, 34, 8, 1, 1], [62, 40, 30, 8, 0, 1]] : [[10, 41, 15, 8, -5, 1], [24, 34, 22, 8, 3, 1], [50, 34, 14, 8, 6, 1], [62, 40, 24, 8, -4, 1]];
    const frenteL = on ? [[12, 56, 22, 8, 0, 1], [60, 56, 22, 8, 0, 1]] : [[14, 58, 10, 8, -3, 1], [58, 58, 7, 8, 5, 1]];
    return [lamina(72, 64, ({ R, poli, elip }) => { elip('#1d2a1c', 36, 53, 33, 12); elip('#33422b', 36, 52, 31, 11); elip(agua[0], 36, 51, 28, 9.5); elip(agua[1], 36, 51, 22, 7); elip(agua[0], 36, 52, 15, 4.5);
      lajas(atrasL)({ poli, R }); if (on) { R(agua[2], 22, 52, 8, 1); R(agua[2], 44, 55, 7, 1); R(agua[2], 32, 49, 6, 1); } else for (const [x, y] of [[20, 52], [44, 55], [50, 50]]) { elip('#3d5a2e', x, y, 3, 1.3); R('#2a3d20', x, y, 1, 1); }
      for (const x of [6, 66, 3, 69]) for (let i = 0; i < 4; i++) for (let j = 0; j < 9 + (i * 3) % 6; j++) R(j < 5 ? '#46603a' : '#64804c', x + (i - 1.5) * 2 + (j * j) / 30 * (i % 2 ? 1 : -1), 54 - j, 1, 1); if (on) for (const [x, y] of [[9, 45], [64, 46]]) { R('#ffd8e8', x, y, 3, 2); R('#fff4f8', x + 1, y - 1, 1, 1); }
    }), lamina(72, 64, ({ R, poli, elip }) => { lajas(frenteL)({ poli, R }); elip(agua[0], 12, 57, 9, 2); elip(agua[0], 60, 57, 9, 2); R(agua[2], 6, 57, 5, 1); R(agua[2], 56, 58, 5, 1);
      R(pi[2], 30, 57, 12, 5); R(pi[0], 30, 56, 12, 4); R(pi[1], 30, 56, 12, 1); R('#16201b', 33, 57, 6, 2); })]; };
  ALT.pantano = [Pn(0), Pn(1)];
  // ---------- El cruce: un anillo roto hecho con pedazos de los otros tres ----------
  const anillo = (R, elip, poli, cx, cy, rx, ry, on, huecos) => {
    const N = 21, tipos = [[FE, '#8e867a', '#bdb5a6'], ['#4a3624', '#7a5632', '#a8763f'], ['#2f4a30', '#53704a', '#82a070']];
    for (let i = 0; i < N; i++) { const d = i / N * 3, tr = Math.min(2, Math.floor(d)), cerca = Math.abs(d - Math.round(d)); if (huecos && cerca < .2) continue; const a0 = -PI / 2 + i / N * TAU, a1 = a0 + TAU / N * .86, gr = 5.2, P = (a, k) => [cx + Math.cos(a) * (rx + k * gr), cy + Math.sin(a) * (ry + k * gr)];
      const q = [P(a0, -1), P(a0, 1), P(a1, 1), P(a1, -1)].flat(), lz = -(Math.cos((a0 + a1) / 2) + Math.sin((a0 + a1) / 2)) * .5, [osc, med, cl] = tipos[tr];
      poli(osc, ...q); poli(lz > .15 ? med : tono(med, .78), ...[P(a0, -.75), P(a0, .75), P(a1, .75), P(a1, -.75)].flat()); const m = P((a0 + a1) / 2, -.2); R(lz > -.2 ? cl : med, m[0] - 1, m[1] - 1, 2, 1);
      if (tr === 0 && i % 2 === 0) { const p = P((a0 + a1) / 2, .2); R('#1c1814', p[0] - 1, p[1], 3, 1); R(on ? orco2 : osc, p[0], p[1] - 1, 1, 3); } if (tr === 1) { const p = P((a0 + a1) / 2, 0); R(osc, p[0], p[1] - 2, 1, 4); } if (tr === 2 && i % 3 === 1) { const p = P(a0, .6); R('#6f8c4c', p[0], p[1], 2, 1); } }
    if (on) for (let a = 0; a < TAU; a += .09) R(cru, cx + Math.cos(a) * (rx - 7), cy + Math.sin(a) * (ry - 7), 1, 1); };
  const C = on => [lamina(96, 76, ({ R, poli, elip }) => { dais(R, elip, on, cru, 48, 62, 44, 13, 20); elip(PX3, 48, 62, 33, 8); elip(PX2, 48, 61, 31, 7);
      anillo(R, elip, poli, 48, 28, 24, 26, on, !on); if (!on) { for (const [x, y, w] of [[12, 52, 7], [78, 56, 6], [30, 58, 5]]) { R(PX3, x, y, w, 4); R(PX1, x, y, w - 1, 1); R(PX2, x, y + 1, w, 3); } R(FE1, 25, 14, 3, 2); R('#8a6840', 68, 46, 3, 2); }
      pilar(R, 10, 62, 20, 7, on, cru); pilar(R, 86, 62, 20, 7, on, cru); }),
    lamina(96, 76, ({ R, elip }) => { for (const [x, c1] of [[22, '#e39a4c'], [48, '#f0b44c'], [74, '#8fe3a8']]) { const y = x === 48 ? 70 : 66; elip(PX3, x, y + 1, 7, 3.2); elip(PX2, x, y, 7, 3); elip(PX1, x, y - 1, 6, 2.6); elip('#16120f', x, y - 1, 4, 1.7); if (on) R(c1, x - 1, y - 2, 3, 1); } })];
  ALT.cruce = [C(0), C(1)];
  // objetos de activación (iconos de 12x12)
  ICONO = {
    ogro: lamina(14, 12, ({ R }) => { for (const c of [[FE1, 2, 3, 10, 6], [FE, 3, 4, 8, 4]]) R(c[0], c[1], c[2], c[3], c[4]); R('#1c1814', 4, 5, 6, 2); R('#d8d0b8', 3, 3, 3, 1); R('#e39a4c', 8, 4, 2, 1); }),
    bosque: lamina(10, 14, ({ R, poli }) => { poli('#c07a1c', 5, 1, 9, 8, 5, 13, 1, 8); poli('#f0b44c', 5, 1, 7, 6, 5, 12, 2, 8); R('#fff0b8', 4, 4, 1, 4); R('#6b4a24', 5, 0, 1, 2); }),
    pantano: lamina(12, 14, ({ R, elip }) => { elip('#3a7a58', 6, 9, 4.6, 4); elip('#8fe3a8', 6, 10, 3, 2.6); R('#bff5cc', 4, 7, 1, 3); R('#5a4630', 5, 2, 3, 3); R('#8a6840', 5, 1, 3, 1); R('#3a7a58', 5, 4, 3, 2); }),
    cruce: lamina(24, 12, ({ R, poli }) => { R(FE1, 1, 4, 6, 4); R('#1c1814', 3, 5, 2, 2); poli('#c07a1c', 12, 1, 15, 6, 12, 10, 9, 6); R('#f0b44c', 12, 3, 1, 4); poli('#3a7a58', 20, 2, 23, 7, 20, 10, 17, 7); R('#8fe3a8', 20, 4, 1, 4); })
  };
}
function nucleo(x, y, rgb, k = 1, q0 = 1) {
  const c = (q, a = 1) => `rgba(${rgb.map(v => Math.round(q > 1 ? v + (255 - v) * (q - 1) : v * q))},${a})`; luz(x, y, 170 * k, .3 * q0, rgb.join(','));
  for (const [w, h, q] of [[34, 52, .2], [30, 47, .45], [23, 39, .8]]) { g.fillStyle = c(q, q0); g.beginPath(); g.ellipse(x, y, (w + Math.sin(T * 3 + w + x) * 1.5) * k, h * k, 0, 0, TAU); g.fill(); }
  g.lineWidth = 3; for (let i = 0; i < 4; i++) { const r = ((T * .35 + i / 4) % 1); g.strokeStyle = c(1.6, .75 * (1 - r) * q0); g.beginPath(); g.ellipse(x, y, 34 * r * k, 54 * r * k, T * .5 + i, .4, 4.6); g.stroke(); }
}
function apagado(x, y, k = 1, w = 30, h = 46) { g.fillStyle = 'rgba(8,7,5,.62)'; g.beginPath(); g.ellipse(x, y, w * k, h * k, 0, 0, TAU); g.fill(); }
// Altares de los rifts de tier 1 y de El cruce; los de tier 2 siguen con su arco, sellado hasta que tengan su objeto
/* ---------- Arcos de los rifts de tier 2 (arte nuevo de Gemini); remolino del color de cada rift detrás del marco ---------- */
// hueco: [x0, x1, y0, y1] del interior del arco dentro de la imagen
const ARCO2 = { golems: { hueco: [57, 152, 43, 173] }, guardia: { hueco: [65, 140, 42, 155] }, mago: { hueco: [51, 116, 38, 160] } };
function arco2(t) {
  const a = ARCO2[t]; if (!a) return null;
  if (!a.f) { a.f = new Image(); a.m = new Image(); a.f.src = 'sprites/portal_' + t + '.png'; a.m.src = 'sprites/portal_' + t + '_hueco.png'; }
  if (!(a.f.complete && a.f.naturalWidth && a.m.complete && a.m.naturalWidth)) return null;
  if (!a.c) { a.c = document.createElement('canvas'); a.c.width = a.f.naturalWidth; a.c.height = a.f.naturalHeight; a.x = a.c.getContext('2d'); }
  return a;
}
function remolino(c, x, y, rgb, k, q0 = 1) {
  const col = (q, a = 1) => `rgba(${rgb.map(v => Math.round(q > 1 ? v + (255 - v) * (q - 1) : v * q))},${a})`;
  for (const [w, h, q] of [[34, 52, .2], [30, 47, .45], [23, 39, .8]]) { c.fillStyle = col(q, q0); c.beginPath(); c.ellipse(x, y, (w + Math.sin(T * 3 + w + x) * 1.5) * k, h * k, 0, 0, TAU); c.fill(); }
  c.lineWidth = 3; for (let i = 0; i < 4; i++) { const r = ((T * .35 + i / 4) % 1); c.strokeStyle = col(1.6, .75 * (1 - r) * q0); c.beginPath(); c.ellipse(x, y, 34 * r * k, 54 * r * k, T * .5 + i, .4, 4.6); c.stroke(); }
}
function pintaArco2(O, a) {
  const t = O.tema, on = abierto(t), R = RUNS[t], rgb = rgbDe(R.color), { x, y } = O, W = a.f.naturalWidth, H = a.f.naturalHeight, X = Math.round(x - W / 2), Y = y + 41 - H, [x0, x1, y0, y1] = a.hueco, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = Math.min((x1 - x0) / 2 / 33, (y1 - y0) / 2 / 50);
  sombra(x, y + 6, 100, .4);
  const c = a.x; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  c.fillStyle = on ? `rgb(${rgb.map(v => Math.round(v * .3))})` : '#0c0a08'; c.fillRect(0, 0, W, H);
  if (on) remolino(c, cx, cy, rgb, k * 1.3);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(a.m, 0, 0); c.globalCompositeOperation = 'source-over';
  if (on) { luz(x, Y + cy, 150, .22, rgb.join(',')); if (O.abre && O.t < 1.6) luz(x, Y + cy, 300 * (1 - O.t / 1.6), .75 * (1 - O.t / 1.6), rgb.join(',')); }
  g.drawImage(a.c, X, Y);
  if (!on) g.filter = 'saturate(.55) brightness(.78)'; g.drawImage(a.f, X, Y); g.filter = 'none';
  placa(R.nombre, on ? `${ENEMIGOS[R.boss].nombre} · activo` : pideDe(t), x, y + 66, '#ece5d6', on ? `rgb(${rgb.map(v => Math.round(v + (255 - v) * .5))})` : '#a89f8c');
}
function pintaPortal(O) {
  if (O.entrada) return pintaEntrada(O);
  if (O.tema && !RUN) { pintaCuadro(O); const R = RUNS[O.tema], on = abierto(O.tema); placa(R.nombre, on ? `${ENEMIGOS[R.boss].nombre} · activo` : pideDe(O.tema), O.x, O.y + 26, '#ece5d6', on ? '#cfe3a8' : '#a89f8c'); return; }
  { const a = O.tema && !RUN && arco2(O.tema); if (a) return pintaArco2(O, a); }
  const t = O.tema; if (!t || RUN || !RUNS[t].cierra && !['ogro', 'bosque', 'pantano'].includes(t)) return pintaPortalViejo(O); hacerAltares();
  const on = abierto(t), D = ALT[t][on ? 1 : 0], R = RUNS[t], rgb = rgbDe(R.color), { x, y } = O, grande = t === 'cruce', dy = grande ? 37 : 38, cy = grande ? y - 92 : y - 60, k = grande ? 1.2 : .95;
  sombra(x, y + 6, grande ? 120 : 96, .4); pon3(D[0], x, y + dy);
  if (on && O.abre && O.t < 1.6) luz(x, cy, 300 * (1 - O.t / 1.6), .75 * (1 - O.t / 1.6), rgb.join(','));
  if (on) nucleo(x, cy, rgb, k); else { if (t === 'bosque') luz(x, y + 18, 50, .08 + .04 * Math.sin(T * 2), '240,180,76'); }
  pon3(D[1], x, y + dy);
  // objeto de activación sobre su hueco
  const sx = x, sy = grande ? y + 39 : y + 38 + 3 * 8 - 1;
  if (!grande) { const ic = ICONO[t]; if (on) { luz(sx, sy - 26, 46, .45, rgb.join(',')); pon3(ic, sx, sy - 22 - 3 * Math.sin(T * 2.4)); } else { g.globalAlpha = tieneObjeto(t) ? .6 + .3 * Math.sin(T * 4) : .28 + .1 * Math.sin(T * 2); pon3(ic, sx, sy - 12); g.globalAlpha = 1; } }
  else { const ic = ICONO.cruce; if (on) { luz(sx, sy - 6, 60, .4, rgb.join(',')); pon3(ic, sx, sy - 8 - 3 * Math.sin(T * 2.4)); } else { g.globalAlpha = .3 + .1 * Math.sin(T * 2); pon3(ic, sx, sy - 2); g.globalAlpha = 1; } }
  placa(R.nombre, on ? `${ENEMIGOS[R.boss].nombre} · activo` : pideDe(t), x, y + 66, '#ece5d6', on ? `rgb(${rgb.map(v => Math.round(v + (255 - v) * .5))})` : '#a89f8c');
}

/* ---------- Centro de la plaza: códice u oráculo ---------- */
let TAR = null, ATR = null, LIBRO = null;
function hacerCentro() {
  if (TAR) return;
  TAR = lamina(64, 26, ({ R, elip }) => { elip(PX3, 32, 18, 30, 8); elip(PX2, 32, 17, 29, 7.5); elip(PX1, 32, 15, 27, 7); elip('#7b766a', 32, 15, 23, 5.6); elip(PX3, 32, 13.5, 19, 4.4); elip('#5f5a50', 32, 13, 17, 3.8);
    const cols = ['#9fd8ee', '#ff8434', '#b09260']; for (let i = 0; i < 36; i++) { const a = i * TAU / 36 - PI / 2; R(cols[Math.floor(i / 12)], 32 + Math.cos(a) * 25, 15 + Math.sin(a) * 6, 2, 1); } });
  ATR = lamina(22, 30, ({ R, poli }) => { R(PX3, 3, 25, 16, 4); R(PX2, 3, 24, 16, 4); R(PX1, 3, 24, 16, 1); R(PX3, 6, 11, 10, 14); R(PX2, 7, 11, 7, 14); R(PX1, 6, 11, 2, 14); R(PX4, 4, 21, 14, 3); R(PX1, 4, 21, 14, 1);
    poli(PX3, 3, 9, 19, 9, 17, 4, 5, 4); poli(PX1, 3, 9, 19, 9, 18, 7, 4, 7); R(PX4, 5, 4, 12, 1); R('#3a3630', 9, 14, 4, 5); R('#9fd8ee', 10, 15, 2, 1); R('#ff8434', 10, 16, 2, 1); R('#b09260', 10, 17, 2, 1); });
  LIBRO = lamina(46, 24, ({ R, poli }) => { poli('#2a313b', 2, 18, 23, 21, 44, 18, 44, 7, 23, 10, 2, 7); poli('#9ba7b6', 2, 16, 23, 19, 44, 16, 44, 6, 23, 9, 2, 6);
    poli('#d8ceb0', 4, 14, 22, 17, 22, 8, 4, 5); poli('#efe6cc', 24, 17, 42, 14, 42, 5, 24, 8); poli('#bdb293', 22, 17, 24, 17, 24, 8, 22, 8); R('#a0946f', 23, 8, 1, 10);
    for (let i = 0; i < 5; i++) { R('#8d7a55', 6, 7 + i * 1.9 - 0, 14 - i % 2 * 3, 1); R('#8d7a55', 26, 9 - i * .1 + i * 1.6 - 1, 13 - i % 3 * 2, 1); }
    for (const [x, y] of [[3, 17], [43, 16], [3, 6], [43, 5]]) R('#eef3f9', x - 1, y, 2, 2); R('#ffffff', 24, 18, 1, 2); });
}
function dibujaTarima() { hacerCentro(); pon3(TAR, COFRE.x, COFRE.y + 40); }
function dibujaCentro(x, y, c, oro) {
  hacerCentro(); const lista = PARTIDA.gratis || PARTIDA.monedas >= AVENTURA.precioCofre, est = c ? 'abre' : oro ? 'oro' : lista ? 'listo' : 'normal', por = est === 'oro', fuerte = est === 'listo' || por || est === 'abre';
  const col = por ? '255,208,96' : '205,222,255', bob = 5 * Math.sin(T * 1.8), cx = x, cy = y - 8;
  {
    pon3(ATR, cx, cy + 18); const by = cy - 70 + bob; luz(cx, by + 10, fuerte ? 150 : 80, fuerte ? .36 : .16, col);
    if (fuerte) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, by, 0, by - 150); gr.addColorStop(0, `rgba(${col},.32)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 70, by - 4); g.lineTo(cx - 40, by - 150); g.lineTo(cx + 40, by - 150); g.lineTo(cx + 70, by - 4); g.fill(); for (let i = 0; i < 14; i++) { const ph = (T * .45 + i / 14) % 1, mx = cx + Math.sin(i * 5.3 + T * .8) * 56, my = by - ph * 150; g.fillStyle = `rgba(${col},${.9 * (1 - ph)})`; g.fillRect(Math.round(mx), Math.round(my), 3, 3); } g.restore(); }
    g.save(); if (por) g.filter = 'sepia(1) saturate(2.6) brightness(1.2)'; g.drawImage(LIBRO, Math.round(cx - LIBRO.width * 2), Math.round(by - LIBRO.height * 3), LIBRO.width * 4, LIBRO.height * 4); g.restore();
    const p = (T * .4) % 1, X = 74 * Math.cos(PI * p), Yv = 20 * Math.sin(PI * p); if (c) { for (let i = 0; i < 6; i++) { const p = (T * 2.4 + i / 6) % 1, X = 76 * Math.cos(PI * p), Yv = 26 * Math.sin(PI * p); g.fillStyle = `rgba(232,222,198,${.7 - .3 * Math.abs(.5 - p)})`; g.strokeStyle = 'rgba(20,17,14,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, by - 4); g.lineTo(cx, by - 34); g.lineTo(cx + X, by - 38 - Yv); g.lineTo(cx + X, by - 8 - Yv); g.closePath(); g.fill(); g.stroke(); } luz(cx, by - 20, 130, .2, '215,232,255'); }
    if (!c) { g.fillStyle = por ? '#fff0b8' : '#f4ecd8'; g.beginPath(); g.moveTo(cx, by - 4); g.lineTo(cx, by - 34); g.lineTo(cx + X, by - 38 - Yv); g.lineTo(cx + X, by - 8 - Yv); g.closePath(); g.fill(); g.fillStyle = 'rgba(20,17,14,.9)'; g.fillRect(Math.round(cx + X) - 2, Math.round(by - 38 - Yv), 3, 30); }
    if (fuerte) for (let i = 0; i < 3; i++) { const el = ['hielo', 'fuego', 'tierra'][i], a = T * 1.3 + i * TAU / 3; g.fillStyle = por ? '#ffd870' : rgba(el, 'luz', .95); g.fillRect(Math.round(cx + Math.cos(a) * 88), Math.round(by - 16 + Math.sin(a) * 22), 6, 6); }
  }
}

/* ---------- Objetos de los rifts ---------- */
function pideDe(t) {
  const R = RUNS[t]; if (R.tier > PARTIDA.tier) return `Cerrado, dificultad ${R.tier}`; if (R.cierra) return 'Se abre al vencer a los tres rifts';
  const ob = OBJETOS[t]; return tieneObjeto(t) ? `Tienes: ${ob.n}` : `Pide: ${ob.n}`;
}
function ponerObjeto(O) {
  const t = O.tema, ob = OBJETOS[t]; PARTIDA.abiertos.push(t); delete PARTIDA.objetos[ob.k]; guardarPartida(); pintarPanel();
  const c = RUNS[t].color; O.t = 0; O.abre = 1; onda('tierra', O.x, O.y, 170, .8); chispas('fuego', O.x, O.y - 60, 60, 280, 40); sacudir(7); decir(`El altar de ${nombreRift(t)} se encendió`); msgT = 4;
}
// Qué lleva el mago, para el texto del campamento
function textoCamp() {
  const l = Object.keys(OBJETOS).filter(tieneObjeto); if (!l.length) return 'Portales de los rifts';
  return `Llevas: ${l.map(t => OBJETOS[t].n).join(', ')}. Póngalo en su altar con E`.replace('Póngalo', 'Ponlo');
}
