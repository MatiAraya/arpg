'use strict';
// Monstruos y minibosses de las runs temáticas. Vida, tamaño y velocidad en datos.js; daños y tiempos de cada ataque, aquí.

/* ---------- Pisos por tema ---------- */
const PISOS = {}, LADO = 3, CACHES = {};      // se pintan a un tercio del tamaño y se agrandan, para que el píxel calce con el de los personajes
const GAMA = {
  ogro:    { base: [50, 41, 31], var: 9,  tipo: 'tierra' },
  mago:    { base: [44, 40, 52], var: 4,  tipo: 'losa', lado: [40, 26] },
  guardia: { base: [46, 48, 51], var: 5,  tipo: 'losa', lado: [30, 30] },
  pantano: { base: [40, 45, 33], var: 9,  tipo: 'tierra' },
  golems:  { base: [48, 51, 53], var: 7,  tipo: 'losa', lado: [58, 42] },
  bosque:  { base: [41, 37, 27], var: 9,  tipo: 'tierra' },
  sala:    { base: [47, 43, 36], var: 3,  tipo: 'losa', lado: [32, 32] }
};
function pisoDe(tema) {
  if (tema === 'campamento') return pisoCampamento(); if (RUNS[tema]?.mezcla) return PISOS[tema] ??= pisoMezcla(RUNS[tema].mezcla);
  const id = GAMA[tema] ? tema : 'sala'; if (PISOS[id]) return PISOS[id];
  const G = GAMA[id], W = Math.ceil(MW / LADO), H = Math.ceil(MH / LADO), k = document.createElement('canvas'); k.width = W; k.height = H; const q = k.getContext('2d');
  let s = 77 + id.length * 991 + id.charCodeAt(0); const rn = () => (s = s * 16807 % 2147483647) / 2147483647, en = (a, b) => a + rn() * (b - a);
  // Manchas suaves: ruido de valores en dos escalas, en escalones para que se lea como pixel art
  const malla = n => { const w = Math.ceil(W / n) + 2, v = Array.from({ length: w * (Math.ceil(H / n) + 2) }, rn), f = t => t * t * (3 - 2 * t); return (x, y) => { const X = Math.floor(x / n), Y = Math.floor(y / n), a = f(x / n - X), b = f(y / n - Y), i = Y * w + X; return (v[i] * (1 - a) + v[i + 1] * a) * (1 - b) + (v[i + w] * (1 - a) + v[i + w + 1] * a) * b; }; };
  const m1 = malla(56), m2 = malla(15), im = q.createImageData(W, H), d = im.data, losa = G.tipo === 'losa', [lx, ly] = G.lado ?? [1, 1], tono = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = Math.round((m1(x, y) * .65 + m2(x, y) * .35 - .5) * 5) / 5 * G.var * 2 + (rn() - .5) * 3, agua = 0;
    if (losa) { const f = Math.floor(y / ly), dx = f % 2 ? lx / 2 : 0, c = Math.floor((x + dx) / lx), u = (x + dx) % lx, v = y % ly; n += tono[c + '_' + f] ??= en(-3, 3); if (u < 1 || v < 1) n -= 15; else if (v < 2) n += 4; }
    if (id === 'pantano') { const a = m1(x + 9, y + 5) * .7 + m2(x, y) * .3; if (a > .63) agua = a > .66 ? 2 : 1; }
    const i = (y * W + x) * 4, b = agua === 2 ? [27, 40, 38] : agua ? [31, 34, 25] : G.base; for (let j = 0; j < 3; j++) d[i + j] = b[j] + (agua === 2 ? n * .3 : n); d[i + 3] = 255; }
  q.putImageData(im, 0, 0);
  const pon = (n, fn) => { for (let i = 0; i < n; i++) fn(Math.floor(en(8, W - 8)), Math.floor(en(8, H - 8))); }, R = (c, x, y, w = 1, h = 1) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
  const linea = (c, x, y, a, n, giro) => { for (let i = 0; i < n; i++) { R(c, x, y); x += Math.cos(a); y += Math.sin(a) * .8; a += en(-giro, giro); } return [x, y, a]; };
  const piedrita = (x, y, c1, c2) => { const w = Math.floor(en(2, 5)); R('rgba(0,0,0,.3)', x, y + 1, w + 1, 2); R(c1, x, y - 1, w, 2); R(c2, x, y - 1, w - 1); };
  if (id === 'ogro') { pon(190, (x, y) => piedrita(x, y, '#4c4439', '#6b6152')); pon(26, (x, y) => { for (let i = 0; i < 4; i++) R('#3b3a24', x + i * 2 - 3, y - Math.floor(en(1, 4)), 1, 4); });
    pon(16, (x, y) => { R('#77705f', x, y, 7, 1); for (const o of [0, 6]) R('#8d8673', x + o, y - 1, 2, 3); }); pon(9, (x, y) => { q.strokeStyle = 'rgba(20,14,9,.45)'; q.lineWidth = 2; q.beginPath(); q.ellipse(x, y, en(12, 26), en(7, 14), 0, 0, TAU); q.stroke(); }); }
  if (id === 'mago') { const c = 'rgba(140,116,190,.34)'; q.strokeStyle = c; q.lineWidth = 1; for (const r of [96, 90, 58]) { q.beginPath(); q.arc(W / 2, H / 2, r, 0, TAU); q.stroke(); } q.beginPath(); for (let i = 0; i <= 7; i++) { const a = i * 3 * TAU / 7 - PI / 2; q.lineTo(W / 2 + Math.cos(a) * 90, H / 2 + Math.sin(a) * 90); } q.stroke();
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; R(c, W / 2 + Math.cos(a) * 93 - 1, H / 2 + Math.sin(a) * 93 - 1, 2, 2); }
    pon(26, (x, y) => { R('rgba(0,0,0,.28)', x + 1, y + 1, 6, 5); R('#8b8472', x, y, 6, 5); for (const o of [1, 3]) R('#5d584d', x + 1, y + o, 4); }); pon(11, (x, y) => { const col = ['#6a3540', '#36506a', '#4a5a38'][Math.floor(rn() * 3)]; R('rgba(0,0,0,.3)', x + 1, y + 1, 9, 6); R(col, x, y, 9, 6); R('#a49a80', x + 1, y + 5, 8); R('#c2a55e', x + 3, y + 2, 3); }); pon(70, (x, y) => R('rgba(176,150,220,.3)', x, y)); }
  if (id === 'guardia') { pon(34, (x, y) => { const [a, b] = linea('#2b2d30', x, y, en(0, TAU), 22, .5); linea('#2b2d30', a, b, en(0, TAU), 9, .5); }); pon(70, (x, y) => { for (let i = 0; i < 7; i++) R('#39432f', x + en(-4, 4), y + en(-2, 2), 2); });
    pon(9, (x, y) => { R('rgba(0,0,0,.32)', x - 1, y - 1, 26, 40); R('#54575a', x, y, 23, 36); R('#666a6d', x, y, 23, 1); R('#414447', x + 10, y + 6, 3, 15); R('#414447', x + 6, y + 10, 11, 3); }); pon(20, (x, y) => { R('#8a8674', x, y, 6, 1); R('#a09b87', x - 1, y - 1, 2, 3); R('#a09b87', x + 5, y - 1, 2, 3); }); }
  if (id === 'pantano') { pon(110, (x, y) => { for (let i = 0; i < 5; i++) R(rn() < .5 ? '#3f5230' : '#526537', x + i * 2 - 4, y - Math.floor(en(1, 7)), 1, 5); }); pon(46, (x, y) => { q.fillStyle = '#4b6a3d'; q.beginPath(); q.ellipse(x, y, 4, 2.4, 0, .3, TAU - .2); q.fill(); R('#6b8a50', x - 2, y - 1, 3); }); pon(55, (x, y) => { q.strokeStyle = 'rgba(126,146,118,.25)'; q.lineWidth = 1; q.beginPath(); q.arc(x, y, en(1.5, 3), 0, TAU); q.stroke(); });
    pon(7, (x, y) => { R('#4c5254', x, y - 10, 2, 11); R('#5d4a30', x - 2, y - 12, 6, 2); R('#6c757a', x, y - 9, 1, 9); R('rgba(0,0,0,.35)', x - 3, y, 8, 2); }); }
  if (id === 'golems') { pon(130, (x, y) => piedrita(x, y, '#4f5558', '#72797b')); pon(22, (x, y) => linea('#292d30', x, y, en(0, TAU), 26, .35)); pon(34, (x, y) => { const c = rn() < .5; for (const [o, h] of [[0, 5], [3, 8], [6, 4]]) { R(c ? '#3e6f78' : '#6b5a34', x + o, y - h, 2, h); R(c ? '#7fb6bd' : '#b79a56', x + o, y - h, 1, h - 1); } }); pon(8, (x, y) => { R('rgba(0,0,0,.3)', x + 2, y + 3, 24, 13); R('#5a6164', x, y - 3, 24, 6); R('#434a4d', x, y + 3, 24, 9); R('#6f777a', x, y - 3, 24); }); }
  if (id === 'bosque') { pon(30, (x, y) => { let a = en(0, TAU); for (const [c, n, w] of [['#241b12', 40, 3], ['#4d3b27', 40, 2]]) { let X = x, Y = y, b = a; const s0 = s; for (let i = 0; i < n; i++) { R(c, X, Y - (w === 2 ? 1 : 0), w, w); X += Math.cos(b); Y += Math.sin(b) * .8; b += en(-.3, .3); } s = s0; } }); pon(420, (x, y) => { R(['#7a4a22', '#94602a', '#5d3a1e', '#4d5a2c'][Math.floor(rn() * 4)], x, y, 2, rn() < .5 ? 1 : 2); }); pon(80, (x, y) => { for (let i = 0; i < 6; i++) R('#38462a', x + en(-4, 4), y + en(-2, 2), 2); }); pon(12, (x, y) => { R('#b0a88f', x, y - 2, 1, 3); R('#8e4a34', x - 1, y - 4, 4, 2); R('#c98a63', x, y - 4, 1); }); }
  // Los bordes se oscurecen
  for (const [x0, y0, x1, y1] of [[0, 0, 0, 46], [0, H, 0, H - 46], [0, 0, 46, 0], [W, 0, W - 46, 0]]) { const l = q.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, 'rgba(8,6,5,.6)'); l.addColorStop(1, 'rgba(8,6,5,0)'); q.fillStyle = l; q.fillRect(0, 0, W, H); }
  return PISOS[id] = k;
}

// Un pedazo de cada rift, con bordes irregulares que se juntan en el centro
function pisoMezcla(temas) {
  const W = Math.ceil(MW / LADO), H = Math.ceil(MH / LADO), k = document.createElement('canvas'); k.width = W; k.height = H; const q = k.getContext('2d'), F = temas.map(t => pisoDe(t).getContext('2d').getImageData(0, 0, W, H).data), im = q.createImageData(W, H), n = temas.length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, dx = x - W / 2, dy = y - H / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / TAU + 1.25 + (Math.sin(r * .06) * 5 + Math.sin(r * .19) * 3 + Math.sin(x * .7 + y * .5) * 1.2) / (TAU * Math.max(16, r)), u = (a % 1) * n, borde = Math.min(u % 1, 1 - u % 1) * TAU / n * r, f = F[Math.floor(u) % n], o = borde < 2.5 ? .55 : borde < 4 ? .8 : 1; for (let j = 0; j < 3; j++) im.data[i + j] = f[i + j] * o + (borde < 2.5 && !j ? 26 : 0); im.data[i + 3] = 255; }
  q.putImageData(im, 0, 0); return k;
}

/* ---------- Charcos, nubes, zarzas y otros peligros del piso ---------- */
const LODO = ['#2c3322', '#465136', '#66734a'];
function charco(x, y, r, dur = 5) { CHARCOS.push({ x: lim(x, 20, MW - 20), y: lim(y, 30, MH - 20), r, t: 0, dur, s: azar(0, 9) }); if (CHARCOS.length > 40) CHARCOS.shift(); }
// Cualquier habilidad que pase por encima de un charco lo limpia
function limpiarCharcos(x, y, r) { CHARCOS = CHARCOS.filter(c => { if (Math.hypot(c.x - x, c.y - y) > r + c.r * .6) return true; gotas(c.x, c.y, 7); return false; }); }
function tickCharcos(dt) { tickTroncos(dt); CHARCOS = CHARCOS.filter(c => (c.t += dt) < c.dur); if (!P.salto && CHARCOS.some(c => Math.hypot((P.x - c.x), (P.y - c.y) * 1.5) < c.r)) helar(.12, .58); CAIDOS = CAIDOS.filter(c => (c.t += dt) < 14); }
function pintaCharcos() {
  for (const c of CHARCOS) { const f = Math.min(1, c.t / .2, (c.dur - c.t) / .6), r = c.r * f; for (const [k, col, dy] of [[1.08, LODO[0], 2], [1, LODO[1], 0], [.62, LODO[2], -2]]) { g.fillStyle = col; g.globalAlpha = k < 1 ? .5 : .92; g.beginPath(); g.ellipse(c.x, c.y + dy, r * k, r * .62 * k, 0, 0, TAU); g.ellipse(c.x + r * .7, c.y + r * .3 + dy, r * .42 * k, r * .24 * k, 0, 0, TAU); g.ellipse(c.x - r * .75, c.y - r * .18 + dy, r * .36 * k, r * .22 * k, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1; const b = (T * .7 + c.s) % 1; g.strokeStyle = `rgba(160,176,120,${.6 * (1 - b)})`; g.lineWidth = 2; g.beginPath(); g.arc(c.x + Math.cos(c.s) * r * .4, c.y + Math.sin(c.s) * r * .2, 2 + 4 * b, 0, TAU); g.stroke(); }
}
// Gotas de barro (las chispas comunes usan los colores de los elementos)
function gotas(x, y, n, f = 90, col = LODO) { for (let i = 0; i < n; i++) { const a = azar(0, TAU), v = azar(.3, 1) * f, vz = azar(50, 150), t0 = azar(3, 6), c = col[Math.floor(azar(0, 3))], D = azar(.35, .6); vis(D, 1, p => { const t = p * D, z = vz * t - 210 * t * t; g.fillStyle = c; g.globalAlpha = 1 - p * .6; g.fillRect(Math.round(x + Math.cos(a) * v * t), Math.round(y + Math.sin(a) * v * .6 * t - Math.max(0, z) - 8), t0, t0); g.globalAlpha = 1; }, y); } }
// Bola que vuela en arco y cae en un círculo avisado
function lanzaArco(e, x, y, o) {
  x = lim(x, 30, MW - 30); y = lim(y, 40, MH - 30); const x0 = e.x, y0 = e.y - altoDe(e.d) * .5, D = o.dur ?? .9;
  avisar(SUELTO, { nom: o.nom ?? NOM ?? e.d.nombre, k: 'circulo', x, y, r: o.r, dano: o.dano, dur: D, fn(v) { o.alCaer(v, pega(v)); } });
  vis(D, 2, p => { const X = x0 + (x - x0) * p, Y = y0 + (y - 8 - y0) * p - Math.sin(PI * p) * (o.alto ?? 120); o.pinta(X, Y, p); });
}
const pintaBarro = (x, y, r) => { for (const [k, c, o] of [[1, LODO[0], 0], [.84, LODO[1], -.12], [.4, LODO[2], -.35]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + o * r, y + o * r, r * k, r * k * .9, 0, 0, TAU); g.fill(); } };
const barro = (e, x, y, r, dano, dur, queda = 5) => lanzaArco(e, x, y, { r, dano, dur, alCaer(v) { gotas(v.x, v.y, 12, 130); charco(v.x, v.y, r * .8, queda); }, pinta: (X, Y) => pintaBarro(X, Y, 11) });
// Nube que daña mientras uno esté dentro
function nube(x, y, r, dur, dano, nom) {
  let t = 0, tic = .25; const bol = Array.from({ length: 11 }, (_, i) => [Math.sqrt((i + .4) / 11) * r * .8, i * 2.4, azar(.24, .4) * r, azar(0, 6)]);
  EF.push({ capa: 2, act(dt) { t += dt; tic -= dt; if (tic <= 0) { tic = .5; if (enCirculo(x, y, r)) herir(dano, nom); } return t < dur; }, pinta() { const f = Math.min(1, t / .25, (dur - t) / .5); for (const [l, a, q, s] of bol) { g.fillStyle = `rgba(150,138,74,${.17 * f})`; g.beginPath(); g.arc(x + Math.cos(a + t * .3) * l, y + Math.sin(a + t * .3) * l * .8 - 12 + Math.sin(t * 2 + s) * 4, q, 0, TAU); g.fill(); g.fillStyle = `rgba(206,190,112,${.8 * f})`; g.fillRect(x + Math.cos(a * 3 + t) * l, y + Math.sin(a * 3 + t) * l * .8 - 14, 3, 3); } } });
}
let ZARZAS = [];
function zarza(x, y, dur = 7) {
  let t = 0, tic = 0; const s = Math.random(), Z = { x, y, fin: false, brama: 0 }; ZARZAS.push(Z); if (ZARZAS.length > 30) ZARZAS[0].fin = true;
  EF.push({ capa: 1, y, act(dt) { t += dt; tic -= dt; if (enCirculo(x, y, 19)) { helar(.15, .55); if (tic <= 0) { tic = .6; herir(4, 'Zarzas'); } } const vive = t < dur && !Z.fin; if (!vive) ZARZAS = ZARZAS.filter(o => o !== Z); return vive; }, pinta() { x = Z.x + (Z.brama > T ? azar(-2, 2) : 0); const f = Math.min(1, t / .2, (dur - t) / .4) * (Z.brama > T ? 1.25 : 1); g.lineCap = 'round'; for (const [o, h] of [[-13, 15], [-4, 24], [6, 20], [14, 13]]) { g.strokeStyle = '#1f160d'; g.lineWidth = 6; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + o, y + 3); g.quadraticCurveTo(x + o * 1.6, y - h * f * .7, x + o * .5 + 6 * Math.sin(o + s * 9), y - h * f); g.stroke(); g.strokeStyle = '#6d5230'; g.lineWidth = 3; } g.fillStyle = '#a88a55'; g.fillRect(x + o * 1.35 + 2, y - h * f * .5, 4, 2); } g.lineCap = 'butt'; } });
}
// Aro que se abre desde un punto; golpea una vez a quien alcanza. huecos: ángulos por donde se puede pasar
function aro(x, y, o) {
  let r = o.r0 ?? 30, dio = false; const abierto = a => (o.huecos ?? []).some(h => difAng(a, h) < o.med), n = o.piezas ?? 26;
  EF.push({ capa: 0, act(dt) { r += o.v * dt; const dx = P.x - x, dy = P.y - y; if (!dio && !P.salto && Math.abs(Math.hypot(dx, dy) - r) < 13 + P.r * .5 && !abierto(Math.atan2(dy, dx))) { dio = true; const antes = P.inv; herir(o.dano, o.nom); if (antes > 0) dio = false; } return r < o.max; },
    pinta() { const f = Math.min(1, (o.max - r) / 50 + .15); for (let i = 0; i < n * 2; i++) { const a = i * PI / n; if (abierto(a)) continue; const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, h = (15 + 7 * ((i * 7) % 3)) * f; if (o.raices) pintaRaiz(X, Y + 5, h * 1.5, .7, i % 2 ? .8 : -.8); else pintaPieza('tierra', X, Y + 5, h, f, i); } } });
}
// Lanza algo recto que agarra y arrastra
function arrastra(e, a, len, dano, dur, cuerda) {
  avisar(e, { k: 'linea', a, len, an: 46, dano, dur, fn(v) { const dio = P.inv <= 0 && P.hp > 0 && !P.salto && enAviso(v), l = dio ? dist(e, P) : len - 20, x1 = v.x + Math.cos(a) * l, y1 = v.y + Math.sin(a) * l, alto = altoDe(e.d) * .45; sacudir(2);
    vis(.32, 2, p => { const q = p < .25 ? p * 4 : 1 - (p - .25) / .75; cuerda(v.x, v.y - alto, v.x + (x1 - v.x) * q, v.y - alto + (y1 - 26 - v.y + alto) * q); });
    if (!dio) return; herir(dano); if (P.hp <= 0) return; const b = hacia(P, e), tr = Math.max(0, l - e.r - 34); Object.assign(P, { casteo: null, buf: null, vol: 0 }); P.salto = { t: .28, tot: .28, vx: Math.cos(b) * tr / .28, vy: Math.sin(b) * tr / .28, el: 'tierra', alto: 16, fn() { } }; e.cd = Math.min(e.cd, .25); e.cerca = T + 2; decir('Agarrado'); } });
}
const lianas = (x0, y0, x1, y1) => { g.lineCap = 'round'; for (const [w, c, k] of [[8, '#1f160d', 0], [5, '#5b4527', 0], [2, '#8c9a4a', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + (x1 - x0) * .3, y0 + (y1 - y0) * .3 + 22 + k, x0 + (x1 - x0) * .7, y0 + (y1 - y0) * .7 - 18 + k, x1, y1); g.stroke(); } g.lineCap = 'butt'; };
// Brinco: el círculo marca dónde cae
function brincar(e, x, y, o) {
  x = lim(x, e.r, MW - e.r); y = lim(y, e.r + 30, MH - e.r); const t0 = o.antes ?? .4, vuelo = o.vuelo ?? .45; preparar(e, t0, o.cd); e.mira = hacia(e, { x, y });
  avisar(e, { k: 'circulo', x, y, r: o.r, dano: o.dano, dur: t0 + vuelo, fn(v) { e.brinca = 0; pega(v); o.alCaer?.(v); } });
  luego(t0, () => { if (e.muerto || e.oculto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0 || !AV.some(a => a.de === e)) return; const l = Math.max(1, Math.hypot(x - e.x, y - e.y)); correr(e, hacia(e, { x, y }), l, l / vuelo, { arco: o.arco ?? 60 }); });
}
const frente = (e, a, l) => ({ x: e.x + Math.cos(a) * l, y: e.y + Math.sin(a) * l });
// Tronco que se desploma en la dirección a
function arbolCae(de, x, y, a, len, dano, dur, nom = 'Árbol que cae', alCaer) {
  avisar(de, { nom, k: 'linea', x, y, a, len, an: 66, dano, dur, fn(v) { pega(v); sacudir(6); polvo(x + Math.cos(a) * len * .7, y + Math.sin(a) * len * .7, 14, 170); gotas(x + Math.cos(a) * len * .8, y + Math.sin(a) * len * .8, 14, 150, ['#3f6a34', '#2c4a2a', '#8a5a26']); caido(); alCaer?.(); } });
  let vive = true; const izq = Math.cos(a) < 0, gira = Math.atan2(Math.sin(a + PI / 2), Math.cos(a + PI / 2)), dib = (p, al) => { const s = SPR.arbolito?.hoja; if (!s) return; const [w, h, pie, cx, al0] = HOJAS.arbolito, k = 1.5 + (len / al0 - 1.5) * p; g.globalAlpha = al; g.save(); g.translate(x, y); g.rotate(gira * p); if (izq) g.scale(-1, 1); g.drawImage(s.img, 0, 0, w, h, -cx * 1.5, -pie * k, w * 1.5, h * k); g.restore(); g.globalAlpha = 1; };
  vis(dur, 1, p => { if (de.muerto) return; sombra(x, y, 24); dib(p < .55 ? .03 * Math.sin(p * 60) * p : ((p - .55) / .45) ** 2.2, Math.min(1, p * 6)); }, y + 2);
  const caido = () => vis(.9, 0, p => dib(1, 1 - p));
}
function pintaTiroPropio(p) {
  sombra(p.x, p.y, 9, .3); if (p.forma === 'barro') { pintaBarro(p.x, p.y - 26, p.r); return; }
  g.save(); g.translate(p.x, p.y - 26); g.rotate(p.a); for (const [l, w, c] of [[20, 8, '#1d3a42'], [16, 5.5, '#5fa3ad'], [10, 2.5, '#d5f0ee']]) { g.fillStyle = c; g.beginPath(); g.moveTo(l, 0); g.lineTo(0, -w); g.lineTo(-l, 0); g.lineTo(0, w); g.fill(); } g.restore();
}
function rayo(x0, y0, a, len, f = 1) { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; g.lineCap = 'round'; for (const [w, c] of [[20, 'rgba(60,120,134,.4)'], [10, 'rgba(120,196,204,.85)'], [4, 'rgba(232,250,246,1)']]) { g.strokeStyle = c; g.lineWidth = w * f; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } g.lineCap = 'butt'; }
const vivosDe = t => E.filter(e => e.t === t && !e.muerto).length;
function cria(t, x, y, k = 1) { const e = crear(t, lim(x, 40, MW - 40), lim(y, 60, MH - 40)); e.cria = true; e.hp = e.max = Math.max(1, e.max * k); return e; }

/* ---------- Los orcos ---------- */
Object.assign(IA, {
  // Persigue haciendo eses y pega rápido. No retrocede: alejarse después de pegar se veía como un error
  duende(e, d, a) { e.desvio = Math.sin(T * 2.2 + e.r + e.max) * .5; if (d < 74 && e.cd <= 0) { preparar(e, .45, 1.7); avisar(e, { k: 'cono', a, len: 88, med: .6, dano: 9, dur: .45 }); } return d > 52 ? 1 : 0; },
  cazador(e, d, a) {
    if (e.cd <= 0 && d < 560) {
      if (d < 130) { preparar(e, .65, 1.8); avisar(e, { nom: 'Culatazo', k: 'cono', a, len: 150, med: .9, dano: 20, dur: .65 }); }
      // Flecha pesada: tensa el arco, deja una línea en el suelo y clava al mago un rato; las tres flechas llegan después
      else if (d < 520 && e.ultimo !== 'pesada') { e.ultimo = 'pesada'; const b = hacia(e, adelante(.35)); e.mira = b; preparar(e, 1.4, 4.4); avisar(e, { nom: 'Flecha pesada', k: 'linea', a: b, len: 580, an: 28, dano: 14, dur: 1.2, flecha: true, vel: 820, pesada: true, alDar: () => { P.clavado = 1.1; decir('Clavado al suelo'); } });
        for (let i = 0; i < 3; i++) luego(1.9 + i * .26, () => { if (e.muerto) return; const b2 = hacia(e, adelante(.3)); e.mira = b2; avisar(e, { nom: 'Flechas', k: 'linea', a: b2, len: 560, an: 22, dano: 12, dur: .65, flecha: true }); }); }
      else { e.ultimo = 'flechas'; preparar(e, 1.15, 2.2); for (let i = 0; i < 3; i++) luego(i * .22, () => { if (e.muerto || e.prep <= 0) return; const b = hacia(e, adelante(.35)); e.mira = b; avisar(e, { nom: 'Flechas', k: 'linea', a: b, len: 560, an: 22, dano: 12, dur: .65, flecha: true }); }); }
    }
    return e.cerca > T ? d > 90 ? 1 : 0 : d < 130 ? -1 : d > 350 ? 1 : 0;
  },
  // Con el tambor apura a los demás; solo, invoca un par de duendes
  chamanMayor(e, d, a) {
    e.cdT = (e.cdT ?? T + 2);
    if (e.cd <= 0 && T > e.cdT) { e.cdT = T + 9; preparar(e, 1, 1.4); for (let i = 0; i < 3; i++) luego(i * .3, () => { if (!e.muerto) onda('tierra', e.x, e.y, 120 + i * 90, .5); }); luego(.9, () => { if (e.muerto) return; const otros = E.filter(o => o !== e && !o.muerto); if (otros.length < 2) for (const s of [-1, 1]) cria('duende', e.x + s * 70, e.y + 30, .35); for (const o of E) if (o !== e) o.prisa = 5; decir('El tambor apura a la horda'); }); }
    else if (e.cd <= 0 && d < 560) {
      if (d < 150) { preparar(e, .75, 2); avisar(e, { nom: 'Golpe de báculo', k: 'circulo', r: 140, dano: 18, dur: .75 }); }
      else { preparar(e, 1.1, 2.4); const b = hacia(e, B); for (let i = -1; i <= 2; i++) avisar(e, { nom: 'Círculos del chamán', k: 'circulo', x: B.x + Math.cos(b) * i * 105, y: B.y + Math.sin(b) * i * 105, r: 66, dano: 16, dur: .95, esp: Math.abs(i) * .16, magia: true }); }
    }
    return d < 140 ? -1 : d > 390 ? 1 : 0;
  },

/* ---------- La torre de Magnus ---------- */
  // Vuela dando vueltas y se lanza a morder
  grimorio(e, d, a) { e.desvio = d < 210 ? (e.max % 2 > 1 || e.x > P.x ? 1.35 : -1.35) : Math.sin(T * 1.7 + e.y * .02) * .6; if (d < 215 && e.cd <= 0) { preparar(e, .55, 2.3); avisar(e, { nom: 'Mordisco del grimorio', k: 'linea', a, len: 250, an: 36, dur: .55, fn(v) { correr(e, v.a, 235, 640, { dano: 10 }); } }); } return d < 120 ? -1 : 1; },
  vela(e, d, a) { if (d < 430 && e.cd <= 0) { preparar(e, .75, 2.5); avisar(e, { nom: 'Llamita', k: 'linea', a, len: 440, an: 24, dur: .75, fn(v) { tiro(e, v.a, { nom: 'Llamita', el: 'fuego', v: 360, len: 460, dano: 11 }); } }); } return d < 170 ? -1 : d > 290 ? 1 : 0; },
  aprendiz(e, d, a) {
    e.cdE = e.cdE ?? T + azar(.5, 2);
    if (T > e.cdE && e.cd < 1.2) { const o = E.filter(o => o !== e && !o.muerto && !(o.burbuja > 0) && dist(o, e) < 380).sort((x, y) => dist(x, P) - dist(y, P))[0]; if (o) { e.cdE = T + 6; preparar(e, .5, 1); luego(.4, () => { if (e.muerto || o.muerto) return; o.burbuja = 40 * S.vidaEn * escVida; const x = e.x, y = e.y - 40; vis(.3, 2, p => { g.strokeStyle = `rgba(190,214,240,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(o.x, o.y - 30); g.stroke(); }); }); return 0; } }
    if (d < 480 && e.cd <= 0) { preparar(e, .85, 2.7); avisar(e, { nom: 'Chispa del aprendiz', k: 'linea', a, len: 500, an: 24, dano: 11, dur: .85, flecha: true, magia: true }); }
    return d < 240 ? -1 : d > 360 ? 1 : 0;
  }
});
// Los tres alumnos usan los ataques de Magnus con un solo elemento
for (const [t, el, ops] of [['isaac', 'hielo', ['lanzas', 'cerco']], ['wickard', 'fuego', ['rafaga', 'meteoros']], ['clay', 'tierra', ['puas', 'muro', 'erupcion']]])
  IA[t] = (e, d, a) => { if (e.cd <= 0 && d < 560) { ATQ_MAGO[el][elige(e, ops.filter(k => k === 'erupcion' ? d < 190 : t !== 'clay' || d > 90))](e, a); e.cd *= t === 'isaac' ? .95 : .75; } return t === 'clay' ? d > 210 ? 1 : 0 : d < 210 ? -1 : d > 340 ? 1 : 0; };
RASGO.vela = { muere(e) { brasero(e.x, e.y); chispas('fuego', e.x, e.y, 10, 90); } };
RASGO.isaac = { tick(e, dt, quieto) { e.cdS = (e.cdS ?? 2) - dt; if (!quieto && !e.carrera && e.prep <= 0 && e.cdS <= 0 && dist(e, P) < 120) { e.cdS = 5; const c = Math.hypot(e.x - CX, e.y - CY) > 420 ? hacia(e, { x: CX, y: CY }) : hacia(P, e); correr(e, c, 200, 700, { alAvanzar(e) { chispas('hielo', e.x, e.y, 2, 40, 20); } }); } } };

/* ---------- Los no-muertos ---------- */
Object.assign(IA, {
  centinela(e, d, a) {
    const da = difAng(e.mira, a);
    if (e.cd <= 0 && da < .5) { if (d < 165) { preparar(e, .8, 1.9); avisar(e, { nom: 'Tajo del Centinela', k: 'cono', a: e.mira, len: 172, med: .95, dano: 21, dur: .8 }); } else if (d < 420) { preparar(e, .9, 2.4); avisar(e, { nom: 'Embate de escudo', k: 'linea', a: e.mira, len: 380, an: 74, dur: .9, fn(v) { correr(e, v.a, 360, 760, { dano: 20 }); } }); } }
    else if (e.cd <= 0 && d < 130) { preparar(e, .95, 2.2); avisar(e, { nom: 'Giro del Centinela', k: 'circulo', r: 135, dano: 17, dur: .95 }); }
    return d > 95 ? 1 : 0;
  },
  tirador(e, d, a) {
    if (e.cd <= 0 && d < 600) { if (elige(e, ['abanico', 'lluvia']) === 'abanico') { preparar(e, .9, 2); for (let i = -2; i <= 2; i++) avisar(e, { nom: 'Abanico de flechas', k: 'linea', a: a + i * .24, len: 600, an: 20, dano: 12, dur: .9, flecha: true }); }
      else { preparar(e, 1.3, 2.4); for (let i = 0; i < 5; i++) luego(.1 + i * .22, () => { if (e.muerto) return; const q = adelante(.6), x = lim(q.x + (i % 2 ? azar(-60, 60) : 0), 30, MW - 30), y = lim(q.y + (i % 2 ? azar(-50, 50) : 0), 40, MH - 30); avisar(SUELTO, { nom: 'Lluvia de flechas', k: 'circulo', x, y, r: 54, dano: 12, dur: .85, fn(v) { pega(v); for (let j = 0; j < 5; j++) { const X = x + azar(-34, 34), Y = y + azar(-24, 24); vis(.7, 1, p => { g.strokeStyle = `rgba(201,180,138,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 7, Y - 24); g.stroke(); }, Y); } } }); }); } }
    return d < 260 ? -1 : d > 400 ? 1 : 0;
  }
});
// Bloquea de frente y gira lento: hay que rodearlo o controlarlo
RASGO.centinela = {
  recibe(e, v, o) { const libre = e.hielo > 0 || e.aturdido > 0 || e.aire > 0; if (!libre && !e.carrera && !o.chico && difAng(e.mira, Math.atan2(P.y - e.y, P.x - e.x)) < 1.05) { v *= .3; o.bloqueo = true; vis(.2, 2, p => { g.strokeStyle = `rgba(230,234,240,${1 - p})`; g.lineWidth = 4; g.beginPath(); g.arc(e.x, e.y - 46, 46, e.mira - .8, e.mira + .8); g.stroke(); }); if (T - (e.avisoT ?? -9) > 6) { e.avisoT = T; decir('Bloquea de frente: rodéalo o contrólalo'); } } return [v, v]; },
  gira(e, a, dt) { const d = Math.atan2(Math.sin(a - e.mira), Math.cos(a - e.mira)), m = 1.5 * dt * e.lentoM; return e.mira + lim(d, -m, m); }
};
for (const t of ['zombi', 'esqueleto', 'arquero']) RASGO[t] = { muere(e) { if (!e.cria && E.some(o => o.t === 'nigromante' && !o.muerto)) CAIDOS.push({ tipo: t, x: e.x, y: e.y, max: e.max, t: 0 }); } };
// Levanta una sola vez a los que cayeron cerca
RASGO.nigromante = { tick(e, dt, quieto) { e.cdR = (e.cdR ?? 4) - dt; if (quieto || e.prep > 0 || e.cdR > 0) return; const l = CAIDOS.filter(c => dist(c, e) < 640).slice(0, 3); if (!l.length) return; e.cdR = 7; preparar(e, 1, 1.2); CAIDOS = CAIDOS.filter(c => !l.includes(c)); decir('Está levantando a los caídos');
  for (const c of l) { vis(1, 0, p => { g.strokeStyle = `rgba(160,120,205,${.3 + .6 * p})`; g.lineWidth = 3; g.beginPath(); g.ellipse(c.x, c.y, 30, 14, 0, 0, TAU * p); g.stroke(); }); luego(1, () => { if (e.muerto || e.hielo > 0 || e.aturdido > 0) return; const o = cria(c.tipo, c.x, c.y); o.max = o.hp = c.max * .5; }); } } };

/* ---------- El pantano ---------- */
Object.assign(IA, {
  babosa(e, d) { if (d < 200 && e.cd <= 0) { const l = Math.min(1, 175 / d); brincar(e, e.x + (B.x - e.x) * l, e.y + (B.y - e.y) * l, { r: 50, dano: 11, cd: 2.1, alCaer: v => gotas(v.x, v.y, 6) }); } return d > 60 ? 1 : 0; },
  gorda(e, d) { if (d < 230 && e.cd <= 0) { const l = Math.min(1, 190 / d); brincar(e, e.x + (B.x - e.x) * l, e.y + (B.y - e.y) * l, { r: 82, dano: 17, cd: 2.9, antes: .55, vuelo: .55, arco: 80, alCaer(v) { gotas(v.x, v.y, 14, 150); sacudir(3); } }); } return d > 80 ? 1 : 0; },
  escupidora(e, d) { if (d < 470 && e.cd <= 0) { preparar(e, .55, 3); luego(.45, () => { if (!e.muerto && !(e.hielo > 0) && !(e.aturdido > 0) && !(e.aire > 0)) { const q = adelante(.7, .6); barro(e, q.x, q.y, 54, 11, .9, 4.5); e.golpe = .3; } }); } return d < 230 ? -1 : d > 360 ? 1 : 0; },
  madre(e, d) {
    if (e.cd <= 0 && T > (e.cdH ??= T + 1.5) && vivosDe('babosa') < 5) { e.cdH = T + 6; preparar(e, .7, .9); luego(.6, () => { if (e.muerto) return; gotas(e.x, e.y, 14, 130); e.golpe = .3; cria('babosa', e.x + azar(-60, 60), e.y + 55, .3); }); }
    else if (e.cd <= 0 && d < 420) { if (d < 300 && e.ultimo !== 'brinco') { e.ultimo = 'brinco'; brincar(e, B.x, B.y, { r: 118, dano: 22, cd: 2.4, antes: .6, vuelo: .6, arco: 95, alCaer(v) { gotas(v.x, v.y, 24, 200); sacudir(6); charco(v.x, v.y, 70, 5); } }); } else { e.ultimo = 'barro'; preparar(e, .6, 2.3); luego(.5, () => { if (e.muerto) return; e.golpe = .3; for (let i = -1; i <= 1; i++) { const b = hacia(e, B) + i * .42, l = dist(e, B); barro(e, e.x + Math.cos(b) * l, e.y + Math.sin(b) * l, 56, 13, .95); } }); } }
    return d > 120 ? 1 : 0;
  },
  tragado(e, d, a) {
    if (e.cd <= 0 && d < 380) { if (d < 190) { preparar(e, .7, 1.9); avisar(e, { nom: 'Espadazo tragado', k: 'cono', a, len: 185, med: .8, dano: 19, dur: .7, fn(v) { pega(v); gotas(v.x + Math.cos(a) * 110, v.y + Math.sin(a) * 110, 10); const b = hacia(e, B); e.mira = b; preparar(e, .5, 1.9); avisar(e, { nom: 'Espadazo tragado', k: 'cono', a: b, len: 200, med: .8, dano: 19, dur: .5 }); } }); }
      else { preparar(e, .85, 2.2); avisar(e, { nom: 'Estocada de barro', k: 'linea', a, len: 390, an: 62, dano: 20, dur: .85, fn(v) { pega(v); sacudir(3); for (let i = 2; i < 7; i++) { const q = frente(v, a, i * 56); luego(i * .02, () => gotas(q.x, q.y, 6)); if (i % 2) charco(q.x, q.y, 34, 4); } } }); } }
    return d > 105 ? 1 : 0;
  },
  mano: () => 0
});
RASGO.babosa = { muere(e) { charco(e.x, e.y, 34, 3.5); } };
RASGO.gorda = { muere(e) { gotas(e.x, e.y, 18, 170); if (e.cria) return; for (const s of [-1, 1]) { const o = cria('babosa', e.x + s * 26, e.y + 4); o.max = o.hp = e.max * .35; o.sale = 0; o.kx = s * 330; o.ky = azar(-90, 90); } } };
RASGO.madre = { muere(e) { gotas(e.x, e.y, 26, 220); charco(e.x, e.y, 80, 5); } };
// Se hunde, avanza por abajo, sale al lado y pega una palmada que la deja pegada al piso
const MORA = ['#2c1c38', '#4f3464', '#8a5d9c'];
const ola = (x, y, k = 1) => { for (const [w, h, c, dy] of [[34, 15, MORA[0], 2], [29, 12, MORA[1], 0], [16, 6, MORA[2], -4]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy, (w + 2 * Math.sin(T * 14)) * k, h * k, 0, 0, TAU); g.fill(); } };
RASGO.mano = {
  nace(e) { e.f = 'arriba'; e.ft = .6; },
  tick(e, dt, quieto) {
    if (opc.pasivos || P.hp <= 0) return true; if (quieto) return; e.ft -= dt;
    if (e.f === 'abajo') { const a = hacia(e, P); e.x += Math.cos(a) * 215 * dt * S.velEn; e.y += Math.sin(a) * 215 * dt * S.velEn; if (Math.random() < .3) gotas(e.x, e.y, 1, 40); if (e.ft <= 0 || dist(e, P) < 60) { e.f = 'sale'; e.ft = .6; avisar(e, { nom: 'Mano que sale', k: 'circulo', r: 82, dano: 14, dur: .6, fn(v) { pega(v); e.oculto = false; e.f = 'arriba'; e.ft = .3; e.sale = .15; gotas(v.x, v.y, 16, 160); sacudir(3); } }); } }
    else if (e.f === 'arriba' && e.ft <= 0) { const a = hacia(e, P); e.mira = a; e.f = 'pega'; e.ft = 9; preparar(e, .75, 1); avisar(e, { nom: 'Palmada', k: 'linea', a, len: 230, an: 96, dano: 22, dur: .75, fn(v) { pega(v); sacudir(5); const q = frente(v, a, 130); gotas(q.x, q.y, 18, 170); polvo(q.x, q.y, 8); e.clavado = e.exp = 2; e.f = 'clavada'; e.ft = 2.1; } }); }
    else if (e.f === 'pega' && e.prep <= 0 && !AV.some(a => a.de === e)) { e.f = 'arriba'; e.ft = .3; }
    else if (e.f === 'clavada' && e.ft <= 0) { e.clavado = 0; e.f = 'abajo'; e.ft = 2.4; e.oculto = true; gotas(e.x, e.y, 14, 120); }
    if (e.prep > 0) e.prep -= dt; if (e.clavado > 0) e.clavado -= dt; e.anda = false; return true;
  },
  encima(e) { if (e.oculto) { sombra(e.x, e.y, 36); ola(e.x, e.y); } }
};

/* ---------- Los golems ---------- */
const chasquido = (x, y, r, n = 10) => { polvo(x, y, 14, 170); onda('tierra', x, y, r, .3); for (let i = 0; i < n; i++) pieza('tierra', x + Math.cos(i * TAU / n) * r * .7, y + Math.sin(i * TAU / n) * r * .5, azar(16, 28), .5); };
Object.assign(IA, {
  guijarros(e, d, a) { if (d < 330 && e.cd <= 0) { preparar(e, .6, 2.4); avisar(e, { nom: 'Rodada', k: 'linea', a, len: 370, an: 40, dur: .6, fn(v) { correr(e, v.a, 360, 560, { dano: 12, alAvanzar(e) { if (Math.random() < .4) polvo(e.x, e.y, 1, 40); } }); } }); } return d > 130 ? 1 : 0; },
  golemito(e, d, a) { if (d < 118 && e.cd <= 0) { preparar(e, .85, 2.4); const q = frente(e, a, 58); avisar(e, { nom: 'Puñetazo de piedra', k: 'circulo', ...q, r: 70, dano: 19, dur: .85, fn(v) { pega(v); chasquido(v.x, v.y, 66, 6); e.clavado = e.exp = 1.4; } }); } return d > 74 ? 1 : 0; },
  cristal(e, d, a) { if (d < 640 && e.cd <= 0) { preparar(e, 1, 3); avisar(e, { nom: 'Rayo de cristal', k: 'linea', a, len: 660, an: 26, dano: 13, dur: 1, fn(v) { pega(v); vis(.28, 2, p => rayo(v.x, v.y - 34, v.a, 660, 1 - p)); } }); } return 0; },
  golemArena(e, d, a) {
    if (e.cd <= 0) {
      if (d > 170 || e.ultimo !== 'arena') { e.ultimo = 'arena'; e.oculto = true; e.cd = 1.7; gotas(e.x, e.y, 22, 170, ARENA); let t = 0; EF.push({ capa: -1, act(dt) { t += dt; const b = hacia(e, P); if (dist(e, P) > 70) { e.x += Math.cos(b) * 330 * dt; e.y += Math.sin(b) * 330 * dt; } if (t < 1) return !e.muerto; avisar(e, { nom: 'Golem que se rearma', k: 'circulo', r: 108, dano: 19, dur: .65, fn(v) { pega(v); e.oculto = false; e.sale = .1; e.cd = 1.1; gotas(v.x, v.y, 24, 200, ARENA); sacudir(4); } }); return false; } }); }
      else if (d < 230) { e.ultimo = 'soplo'; preparar(e, .7, 1.8); avisar(e, { nom: 'Soplo de arena', k: 'cono', a, len: 230, med: .7, dano: 14, dur: .7, fn(v) { if (pega(v)) helar(1.5, .5); for (let i = 0; i < 16; i++) { const q = frente(v, a + azar(-.6, .6), azar(60, 220)); gotas(q.x, q.y, 2, 60, ARENA); } } }); }
    }
    return e.oculto ? 0 : d > 110 ? 1 : 0;
  },
  golemHierro(e, d, a) { if (e.cd <= 0 && d < 260) { preparar(e, 1, 2); const q = frente(e, a, 74); avisar(e, { nom: 'Mazazo de hierro', k: 'circulo', ...q, r: 104, dano: 26, dur: 1, fn(v) { pega(v); chasquido(v.x, v.y, 100); sacudir(7); e.clavado = e.exp = 1.4; aro(v.x, v.y, { nom: 'Onda del mazazo', v: 250, max: 330, dano: 13, r0: 90 }); } }); } return d > 95 ? 1 : 0; },
  golemCristal(e, d, a) {
    if (e.cd <= 0 && d < 560) {
      if (elige(e, ['rayo', 'esquirlas']) === 'esquirlas') { preparar(e, .75, 1.9); for (let i = -2; i <= 2; i++) avisar(e, { nom: 'Esquirlas', k: 'linea', a: a + i * .2, len: 480, an: 20, dur: .75, fn(v) { tiro(e, v.a, { nom: 'Esquirlas', forma: 'cristal', v: 520, len: 480, r: 10, dano: 11 }); } }); }
      // Rayo que gira; al terminar queda trizado y expuesto
      else { const s = Math.random() < .5 ? 1 : -1, a0 = a - s * 1.1; e.cd = 5.2; e.mira = a0; preparar(e, .85, 5); avisar(e, { nom: 'Rayo giratorio', k: 'linea', a: a0, len: 520, an: 30, dur: .85, fn() { let t = 0, tic = 0; e.clavado = 2.9; EF.push({ capa: 2, act(dt) { t += dt; tic -= dt; if (e.muerto) return false; if (e.hielo > 0 || e.aturdido > 0 || e.aire > 0 || t > 2.8) { e.clavado = e.exp = 2.4; e.cd = 2.6; chispas('hielo', e.x, e.y, 18, 150, 40); decir('Quedó trizado: recibe 50% más'); return false; } e.mira = a0 + s * t * 1.05; if (tic <= 0 && enAviso({ k: 'linea', x: e.x, y: e.y, a: e.mira, len: 520, an: 26 })) { tic = .45; herir(12, 'Rayo giratorio'); } return true; }, pinta() { rayo(e.x, e.y - 44, e.mira, 520, .8 + .2 * Math.sin(T * 30)); } }); } }); }
    }
    return d > 260 ? 1 : d < 150 ? -1 : 0;
  }
});
const ARENA = ['#6b5532', '#9a7d49', '#c9ab6d'];
RASGO.golemArena = { encima(e) { if (e.oculto) for (let i = 0; i < 7; i++) { g.fillStyle = ARENA[i % 3]; g.fillRect(e.x + Math.cos(T * 9 + i) * (8 + i * 4), e.y - 6 - i * 3 + Math.sin(T * 7 + i) * 4, 6, 6); } } };
RASGO.golemHierro = { recibe(e, v) { v *= e.exp > 0 ? 1.5 : .75; return [v, v]; } };

/* ---------- El bosque sin sol ---------- */
const CORTEZA = ['#7a4a22', '#94602a', '#4d3b27'], frenado = e => e.muerto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0;
// Lanza lejos al mago, igual que un salto que él no eligió
function empujar(a, l) { if (P.hp <= 0) return; Object.assign(P, { casteo: null, buf: null, vol: 0 }); P.salto = { t: .3, tot: .3, vx: Math.cos(a) * l / .3, vy: Math.sin(a) * l / .3, el: 'tierra', alto: 34, fn() { polvo(P.x, P.y, 6, 80); } }; }
// Bramido: todas las zarzas del piso tiemblan y estallan juntas. Controlarlo antes lo corta
function bramar(e) {
  e.ultimo = 'bramido'; preparar(e, 1.15, 1.8); decir('El ciervo brama: aléjate de las zarzas'); for (let i = 0; i < 3; i++) luego(i * .22, () => { if (!frenado(e)) onda('tierra', e.x, e.y - 30, 70 + i * 50, .5); });
  let dio = false; const L = ZARZAS.slice(); for (const z of L) z.brama = T + 1.15;
  L.forEach((z, i) => { if (i % 2 && i < L.length - 1) return; avisar(SUELTO, { nom: 'Bramido', k: 'circulo', x: z.x, y: z.y, r: 48, dano: 21, dur: 1.15, fn(v) { if (frenado(e)) return; if (!dio && pega(v)) dio = true; gotas(v.x, v.y, 7, 170, CORTEZA); for (let j = 0; j < 4; j++) raiz(v.x + Math.cos(j * TAU / 4 + i) * 26, v.y + Math.sin(j * TAU / 4 + i) * 18, azar(26, 40), .45); } }); });
  luego(1.17, () => { if (frenado(e)) return; for (const z of L) z.fin = true; sacudir(6); });
}
/* Troncos del leñador */
let TRONCOS = []; const LARGO_T = 66;      // la mitad del largo
function tronco(x, y, a) { TRONCOS.push({ x: lim(x, 50, MW - 50), y: lim(y, 70, MH - 50), a, t: 0, dur: 14, giro: 0 }); const v = TRONCOS.length > 3 && TRONCOS.find(t => !t.rueda && t.meta === undefined); if (v) { astillas(v); TRONCOS = TRONCOS.filter(t => t !== v); } }
function astillas(t) { for (const k of [-.7, 0, .7]) gotas(t.x + Math.cos(t.a) * LARGO_T * k, t.y + Math.sin(t.a) * LARGO_T * k, 6, 130, CORTEZA); }
// Cuánto se aleja el mago del tronco, a lo ancho; null si está más allá de las puntas
function ladoTronco(t) { const dx = P.x - t.x, dy = P.y - t.y, u = dx * Math.cos(t.a) + dy * Math.sin(t.a); return Math.abs(u) > LARGO_T + 8 ? null : -dx * Math.sin(t.a) + dy * Math.cos(t.a); }
function tickTroncos(dt) {
  TRONCOS = TRONCOS.filter(t => {
    t.t += dt; if (t.meta !== undefined) t.a += Math.atan2(Math.sin(t.meta - t.a), Math.cos(t.meta - t.a)) * Math.min(1, dt * 7);
    if (t.rueda) {
      const r = t.rueda, v = 540 * dt; t.x += Math.cos(r.a) * v; t.y += Math.sin(r.a) * v; t.giro += v / 13; r.len -= v; if (Math.random() < .5) polvo(t.x + Math.cos(t.a) * azar(-60, 60), t.y + Math.sin(t.a) * azar(-60, 60), 1, 50);
      const w = ladoTronco(t); if (!r.dio && w !== null && Math.abs(w) < 25 && P.inv <= 0 && !P.salto && P.hp > 0) { r.dio = true; herir(23, 'Tronco que rueda'); empujar(r.a, 110); }
      if (r.len > 0 && t.x > 40 && t.x < MW - 40 && t.y > 50 && t.y < MH - 30) return true; astillas(t); sacudir(3); return false;
    }
    // Tapa el paso caminando; con la voltereta o un salto se pasa por encima
    const w = ladoTronco(t), m = 15 + P.r; if (t.t > .3 && w !== null && Math.abs(w) < m && !P.salto && !(P.vol > 0) && !P.tunel) { const s = (w < 0 ? -1 : 1) * (m - Math.abs(w)); P.x -= Math.sin(t.a) * s; P.y += Math.cos(t.a) * s; }
    if (t.t < t.dur || t.meta !== undefined) return true; astillas(t); return false; });
}
function patear(e, t) {
  const b = hacia(t, adelante(.5)); e.ultimo = 'patada'; e.mira = b; preparar(e, .85, 1.9); t.meta = b + PI / 2;
  avisar(SUELTO, { nom: 'Tronco que rueda', k: 'linea', x: t.x, y: t.y, a: b, len: 560, an: LARGO_T * 2, dur: .85, fn() { if (frenado(e)) { t.meta = undefined; return; } t.a = b + PI / 2; t.rueda = { a: b, len: 560, dio: false }; sacudir(4); polvo(t.x, t.y, 12, 140); } });
}
function lanzarHacha(e) {
  const b = hacia(e, adelante(.45)); e.mira = b; preparar(e, .7, 1.6);
  avisar(e, { nom: 'Hacha que vuelve', k: 'linea', a: b, len: 450, an: 48, dur: .7, fn(v) {
    e.hachaFuera = true; let x = v.x, y = v.y, l = 0, t = 0, vuelve = false, dio = false;
    EF.push({ capa: 2, act(dt) {
      t += dt; if (e.muerto) return false;
      if (!vuelve) { l += 560 * dt; x += Math.cos(b) * 560 * dt; y += Math.sin(b) * 560 * dt; if (l > 440) { vuelve = true; dio = false; } }
      else { const c = hacia({ x, y }, e); x += Math.cos(c) * 470 * dt; y += Math.sin(c) * 470 * dt; if (Math.hypot(x - e.x, y - e.y) < 26) { e.hachaFuera = false; e.cd = .9; return false; } }
      if (!dio && !P.salto && P.inv <= 0 && enCirculo(x, y, 28)) { dio = true; herir(16, 'Hacha que vuelve'); } return true; },
    pinta() {
      sombra(x, y, 24, .35); g.save(); g.translate(x, y - 32); g.scale(1.6, 1.6); g.rotate(t * 17); g.lineCap = 'round'; for (const [w, c] of [[9, '#1c130b'], [5, '#8a5a30']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-19, 0); g.lineTo(19, 0); g.stroke(); }
      g.lineCap = 'butt'; for (const [k, c] of [[1.2, '#17191b'], [1, '#8d969a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(8, -3 * k); g.lineTo(5 - 3 * k, -19 * k); g.quadraticCurveTo(14, -25 * k, 22 + 3 * k, -17 * k); g.lineTo(18, -2 * k); g.fill(); }
      g.strokeStyle = '#dfe6e6'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(3, -19); g.quadraticCurveTo(14, -24, 23, -17); g.stroke(); g.restore(); } });
  } });
}
function pintaTronco(t) {
  const c = Math.cos(t.a), s = Math.sin(t.a), k = Math.min(1, t.t / .25), L = LARGO_T * k, x0 = t.x - c * L, y0 = t.y - s * L - 12, x1 = t.x + c * L, y1 = t.y + s * L - 12, tr = (w, col, d = 0) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0 + d); g.lineTo(x1, y1 + d); g.stroke(); };
  g.lineCap = 'round'; tr(30, 'rgba(0,0,0,.32)', 14); tr(32, '#1c130b'); tr(26, '#553d24'); tr(13, '#6f5132', -5); tr(4, '#8d6a42', -8);
  // Vetas que giran cuando rueda
  g.lineCap = 'butt'; g.strokeStyle = 'rgba(28,19,11,.65)'; g.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const o = Math.sin(t.giro + i * TAU / 3); if (Math.cos(t.giro + i * TAU / 3) < 0) continue; const X = -s * o * 10, Y = c * o * 10; for (const [p, q] of [[-.75, -.3], [-.1, .25], [.45, .8]]) { g.beginPath(); g.moveTo(t.x + c * L * p + X, t.y - 12 + s * L * p + Y); g.lineTo(t.x + c * L * q + X, t.y - 12 + s * L * q + Y); g.stroke(); } }
  // Corte del extremo que mira hacia abajo
  const [cx, cy] = s >= 0 ? [x1, y1] : [x0, y0]; g.save(); g.translate(cx, cy); g.rotate(t.a); for (const [r, col] of [[15, '#1c130b'], [12.5, '#c49a62'], [8, '#8a6136'], [5.5, '#c49a62'], [2, '#8a6136']]) { g.fillStyle = col; g.beginPath(); g.ellipse(s >= 0 ? 6 : -6, 0, r * .62, r, 0, 0, TAU); g.fill(); } g.restore();
}
const raizLinea = (e, x, y, a, len, dano, dur, esp = 0) => avisar(e, { k: 'linea', x, y, a, len, an: 54, dano, dur, esp, fn(v) { if (pega(v)) helar(1, .45); sacudir(2); const n = Math.floor(len / 40); for (let i = 0; i <= n; i++) luego(i * .015, () => raiz(v.x + Math.cos(a) * i * 40, v.y + Math.sin(a) * i * 40, azar(38, 56), .9)); } });
// Raíz que brota y se vuelve a hundir
function raiz(x, y, h, dur) { const s = azar(-1, 1); vis(dur, 1, p => { const k = Math.min(1, p * 7) * (p > .7 ? (1 - p) / .3 : 1); sombra(x, y, 13 * k, .3); pintaRaiz(x, y, h * k, k, s); }, y); }
function pintaRaiz(x, y, H, k, s) { g.lineCap = 'round'; for (const [w, c, o] of [[13, '#1c130b', 0], [9, '#553d24', 0], [3.5, '#8a6a41', -2]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + 14 * s, y - H * .6, x + o - 9 * s, y - H); g.stroke(); } g.lineCap = 'butt'; }
// Roca gris, del mismo color que los golems
function pintaRoca(x, y, r, giro = 0) {
  const pt = (n, k, a0) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, q = r * k * (.88 + .16 * Math.sin(i * 5.3)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  pt(9, 1.08, giro); g.fillStyle = '#17191b'; g.fill(); pt(9, 1, giro); g.fillStyle = '#4c5054'; g.fill(); g.save(); g.clip(); g.fillStyle = '#6f7376'; g.beginPath(); g.arc(x - r * .28, y - r * .28, r * .92, 0, TAU); g.fill(); g.fillStyle = '#969a99'; g.beginPath(); g.arc(x - r * .5, y - r * .55, r * .52, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(32,35,38,.7)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = giro + i * TAU / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a + .5) * r * .45, y + Math.sin(a + .5) * r * .45); g.lineTo(x + Math.cos(a + 1.3) * r * .5, y + Math.sin(a + 1.3) * r * .5); g.stroke(); } g.restore();
}
Object.assign(IA, {
  ramita(e, d, a) { e.desvio = Math.sin(T * 3 + e.x * .03) * .35; if (d < 60 && e.cd <= 0) { preparar(e, .4, 1.5); avisar(e, { nom: 'Arañazo de ramita', k: 'cono', a, len: 72, med: .55, dano: 6, dur: .4 }); } return d > 42 ? 1 : 0; },
  tocon(e, d, a) { if (d < 190 && e.cd <= 0) { preparar(e, .75, 2.9); avisar(e, { nom: 'Cabezazo de tocón', k: 'linea', a, len: 205, an: 64, dur: .75, fn(v) { correr(e, v.a, 190, 560, { dano: 18 }); sacudir(2); } }); } return d > 80 ? 1 : 0; },
  hongo(e, d) { if (e.cd <= 0 && d < 480) { if (d < 135) { preparar(e, .8, 3.6); avisar(e, { nom: 'Nube de esporas', k: 'circulo', r: 118, dur: .8, fn(v) { nube(v.x, v.y, 118, 2.6, 5, 'Nube de esporas'); } }); } else { preparar(e, .6, 3.6); luego(.5, () => { if (e.muerto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0) return; e.golpe = .3; const q = adelante(.8, .6); lanzaArco(e, q.x, q.y, { nom: 'Espora', r: 66, dano: 4, dur: 1, alCaer(v) { nube(v.x, v.y, 66, 2.2, 5, 'Nube de esporas'); }, pinta: (X, Y) => { g.fillStyle = '#5d5630'; g.beginPath(); g.arc(X, Y, 10, 0, TAU); g.fill(); g.fillStyle = '#cbbd70'; g.beginPath(); g.arc(X - 2, Y - 3, 5, 0, TAU); g.fill(); } }); }); } } return 0; },
  // Los árboles que tala quedan como troncos: tapan el paso y los patea. El hacha lanzada va y vuelve
  lenador(e, d, a) {
    e.desvio = 0; if (e.hachaFuera) { e.cd = Math.max(e.cd, .4); return 0; }
    if (e.cd <= 0 && d < 620) {
      const t = e.ultimo !== 'patada' && TRONCOS.filter(t => !t.rueda && t.t > .8).sort((x, y) => dist(x, e) - dist(y, e))[0];
      if (t && dist(t, e) < 330 && T - (e.busca ??= T) < 2.5) { if (dist(t, e) < e.r + 62) { e.busca = null; patear(e, t); return 0; } e.desvio = hacia(e, t) - a; return 1; }
      if (d < 150 && e.ultimo !== 'hacha') { e.ultimo = 'hacha'; e.busca = null; preparar(e, .7, 1.7); avisar(e, { nom: 'Hachazo', k: 'cono', a, len: 168, med: .85, dano: 22, dur: .7, fn(v) { pega(v); sacudir(4); polvo(v.x + Math.cos(a) * 100, v.y + Math.sin(a) * 100, 10); } }); }
      else if (d < 520) {
        e.busca = null; if (elige(e, d > 170 ? ['tala', 'lanza'] : ['tala']) === 'lanza') { lanzarHacha(e); return 0; }
        // Tala un árbol para que caiga encima de uno
        preparar(e, 1.05, 2.1); const n = d > 260 ? 2 : 1; for (let i = 0; i < n; i++) { const q = frente(e, a + (n > 1 ? (i ? .75 : -.75) : .6), 118), b = hacia(q, adelante(.5, .6)), l = Math.min(430, Math.max(260, Math.hypot(P.x - q.x, P.y - q.y) + 90)); arbolCae(e, q.x, q.y, b, l, 23, 1.05 + i * .3, 'Árbol talado', () => tronco(q.x + Math.cos(b) * l * .5, q.y + Math.sin(b) * l * .5, b)); }
      }
    }
    return d > 125 ? 1 : 0;
  },
  // La carga deja zarzas y el bramido las hace estallar; a quien se le pega lo lanza lejos
  ciervo(e, d, a) {
    if (e.cd <= 0) {
      if (d < 135 && e.ultimo !== 'cornada') { e.ultimo = 'cornada'; preparar(e, .6, 1.5); avisar(e, { nom: 'Cornada', k: 'cono', a, len: 150, med: .85, dano: 18, dur: .6, fn(v) { const dio = P.inv <= 0 && !P.salto && pega(v); polvo(v.x + Math.cos(a) * 80, v.y + Math.sin(a) * 80, 8); if (dio) empujar(a, 240); } }); }
      else if (d < 120) { e.ultimo = 'pisada'; preparar(e, .7, 1.4); avisar(e, { nom: 'Pisada del ciervo', k: 'circulo', r: 128, dano: 17, dur: .7, fn(v) { pega(v); chasquido(v.x, v.y, 118, 8); } }); }
      else if (e.ultimo !== 'bramido' && ZARZAS.length > 7) bramar(e);
      else if (d < 620) { e.ultimo = 'carga'; const b = hacia(e, adelante(.4)); e.mira = b; preparar(e, .8, 2.2); avisar(e, { nom: 'Carga del ciervo', k: 'linea', a: b, len: 620, an: 72, dur: .8, fn(v) { let u = 0; correr(e, v.a, 610, 780, { dano: 22, nom: 'Carga del ciervo', alAvanzar(e) { if (T - u > .055) { u = T; zarza(e.x, e.y); } return e.x <= e.r + 1 || e.x >= MW - e.r - 1 || e.y <= e.r + 21 || e.y >= MH - e.r - 1; } }); } }); }
    }
    return d > 260 ? 1 : 0;
  },
  // Plantada: atrae con una liana y brota raíces
  enredadera(e, d, a) {
    if (e.cd <= 0) { if (d < 160) { preparar(e, .75, 1.7); avisar(e, { nom: 'Abrazo de la enredadera', k: 'circulo', r: 150, dano: 21, dur: .75, fn(v) { pega(v); for (let i = 0; i < 11; i++) raiz(v.x + Math.cos(i * TAU / 11) * 118, v.y + Math.sin(i * TAU / 11) * 96, azar(36, 54), .7); sacudir(4); } }); }
      else if (d < 480 && e.ultimo !== 'liana') { e.ultimo = 'liana'; const b = hacia(e, adelante(.45)); e.mira = b; preparar(e, .75, 2.1); NOM = 'Liana'; arrastra(e, b, 500, 8, .75, lianas); NOM = null; }
      else { e.ultimo = 'raices'; preparar(e, .9, 2.3); for (let i = 0; i < 4; i++) luego(i * .28, () => { if (e.muerto) return; const q = i % 2 ? adelante(.6) : P; avisar(SUELTO, { nom: 'Raíces', k: 'circulo', x: q.x, y: q.y, r: 58, dano: 14, dur: .8, fn(v) { if (pega(v)) helar(1, .45); for (let j = 0; j < 5; j++) raiz(v.x + Math.cos(j * TAU / 5) * 32, v.y + Math.sin(j * TAU / 5) * 24, azar(34, 52), .8); } }); }); } }
    return 0;
  }
});
RASGO.lenador = RASGO.ciervo = { muere(e) { TRONCOS.forEach(astillas); TRONCOS = []; gotas(e.x, e.y, 14, 150, ['#7a4a22', '#94602a', '#4d5a2c']); } };

// El campamento es más grande que las salas: cada tamaño guarda sus propios pisos ya pintados
function tamanoMapa([w, h]) {
  if (w === MW && h === MH) return;
  CACHES[MW + 'x' + MH] = { pisos: { ...PISOS }, camp: PISO_CAMP }; for (const k of Object.keys(PISOS)) delete PISOS[k];
  const c = CACHES[w + 'x' + h]; if (c) Object.assign(PISOS, c.pisos); PISO_CAMP = c ? c.camp : null;
  MW = w; MH = h; CX = w / 2; CY = h / 2; if (typeof COFRE !== 'undefined') { COFRE.x = CX; COFRE.y = CY - 4; if (typeof BUHO !== 'undefined') { BUHO.x = CX + 120; BUHO.y = CY + 400; } }
}
