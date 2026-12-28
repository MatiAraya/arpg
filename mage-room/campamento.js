'use strict';
// El taller de Magnus (antes campamento): una sala encantada con una plaza de piedra y un arco por rift. Alrededor de cada arco se filtra el suelo de su run.
// Todo se dibuja a un tercio del tamaño, igual que los pisos, para que el píxel calce con el de los personajes.
const LUGAR = {
  // Desde el centro del mapa grande: tier 1 a la izquierda, tier 2 a la derecha y el que los mezcla al fondo; cada altar con harto aire alrededor
  portales: { ogro: [-330, -300], bosque: [-690, -70], pantano: [-560, 340], golems: [330, -300], guardia: [690, -70], mago: [560, 340], cruce: [0, -660] },
  camara: .5, inicio: [0, 190], plaza: [240, 176], claro: [1130, 760],     // radios de la plaza y de lo que se puede caminar
  fogata: [-90, 500], carpa: [-270, 560], faroles: [[-190, 130], [360, 215], [-270, -30], [345, -110], [-110, -190], [110, -190]]
};
const ADORNOS = [], SOLIDOS = [];

/* ---------- Pincel de píxeles ---------- */
function lamina(w, h, fn) {
  const k = document.createElement('canvas'); k.width = w; k.height = h; const q = k.getContext('2d');
  const R = (c, x, y, a = 1, b = 1) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), a, b); };
  const poli = (c, ...p) => { const ys = p.filter((_, i) => i % 2); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) { const xs = []; for (let i = 0; i < p.length; i += 2) { const [x1, y1, x2, y2] = [p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length]], m = y + .5; if (y1 <= m !== y2 <= m) xs.push(x1 + (m - y1) * (x2 - x1) / (y2 - y1)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) R(c, a, y, b - a); } } };
  const elip = (c, x, y, rx, ry) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const t = 1 - (j / ry) ** 2; if (t <= 0) continue; const a = Math.round(rx * Math.sqrt(t)); R(c, x - a, y + j, a * 2 + 1); } };
  fn({ q, R, poli, elip });
  // Contorno oscuro de un píxel, igual para todo
  const d = q.getImageData(0, 0, w, h), o = q.createImageData(w, h); o.data.set(d.data); const lleno = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d.data[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!lleno(x, y) && (lleno(x - 1, y) || lleno(x + 1, y) || lleno(x, y - 1) || lleno(x, y + 1))) o.data.set([20, 17, 14, 255], (y * w + x) * 4);
  q.putImageData(o, 0, 0); return k;
}
const pon3 = (k, x, y) => g.drawImage(k, Math.round(x - k.width * 1.5), Math.round(y - k.height * 3 + 3), k.width * 3, k.height * 3);     // x, y: centro de la base

const DIBUJOS = {};
function hacerDibujos() {
  const P1 = '#8d887b', P2 = '#6d695f', P3 = '#4e4b45', P4 = '#a9a393', M1 = '#8a6840', M2 = '#664a2c', M3 = '#463220';
  // Arco: dos pilares y dovelas; solo la piedra clave lleva el color de la run
  for (const [t, r] of Object.entries(RUNS)) DIBUJOS['arco_' + t] = lamina(46, 46, ({ q, R }) => {
    const cx = 23, cy = 22; for (let y = 4; y < 44; y++) for (let x = 3; x < 43; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy * .98); let c = null;
      if (y < cy) { if (d > 12.5 && d < 18.5) { const a = (Math.atan2(dy, dx) + PI) / PI * 9, junta = a % 1 < .09; c = junta ? P3 : d > 17 ? P4 : dx + dy < -14 ? P1 : d < 14 ? P3 : P2; } }
      else if (Math.abs(dx) > 12.5 && Math.abs(dx) < 18.5) { const f = (y - cy) % 7, izq = Math.abs(dx) - 12.5, lado = dx < 0 ? 6 - izq : izq; c = f === 6 ? P3 : lado < 1.5 ? P1 : lado > 4.5 ? P3 : P2; if (f === 0 && c === P2) c = P1; }
      if (c) R(c, x, y); }
    for (const s of [-1, 1]) { R(P1, cx + s * 15.5 - 5, 41, 10, 1); R(P2, cx + s * 15.5 - 5, 42, 10, 3); }
    R(P1, cx - 4, 2, 8, 1); R(P2, cx - 4, 3, 8, 7); R(r.color, cx - 2, 4, 4, 4); R('rgba(255,255,255,.45)', cx - 2, 4, 2, 1); q.globalAlpha = 1;
  });
  const pino = (n, alto) => lamina(34, alto + 8, ({ R, poli }) => { const b = alto + 6, c = 17; R(M3, c - 2, b - 7, 4, 7); R(M2, c - 2, b - 7, 1, 7); for (let i = 0; i < n; i++) { const w = 15 - i * (11 / n), y = b - 5 - i * (alto - 14) / n, h = 15; poli('#1f2c22', c - w, y, c, y - h, c + w, y); poli('#2c3d2c', c - w, y, c, y - h, c + w * .25, y); poli('#3d5238', c - w * .8, y - 2, c, y - h, c - w * .25, y - 2); } });
  DIBUJOS.pino0 = pino(3, 40); DIBUJOS.pino1 = pino(4, 52); DIBUJOS.pino2 = pino(3, 32);
  DIBUJOS.carpa = lamina(52, 36, ({ R, poli }) => { poli('#8c7a58', 4, 34, 20, 5, 27, 34); poli('#6b5c41', 20, 5, 40, 3, 48, 32, 27, 34); poli('#544732', 38, 34, 27, 34, 20, 5, 25, 14); poli('#1d1812', 10, 34, 19, 14, 23, 34); poli('#a8946c', 4, 34, 20, 5, 21, 8, 7, 34); R('#a8946c', 20, 5, 20, 1); R(M2, 19, 2, 2, 4); R(M2, 39, 1, 2, 4); });
  DIBUJOS.lenos = lamina(26, 11, ({ R, elip }) => { for (let i = 0; i < 9; i++) { const a = i * TAU / 9, x = 13 + Math.cos(a) * 10, y = 6 + Math.sin(a) * 3.2; elip(P3, x, y + 1, 2, 1.6); elip(P2, x, y, 2, 1.4); R(P1, x - 1, y - 1, 2); } R(M3, 7, 5, 12, 2); R(M2, 8, 4, 10, 1); R(M1, 11, 6, 5, 1); });
  DIBUJOS.tronco = lamina(26, 11, ({ R, elip }) => { R(M3, 4, 6, 18, 4); R(M2, 4, 3, 18, 3); R(M1, 4, 2, 18, 1); elip(M1, 22, 6, 2, 4); elip('#b08c5a', 22, 6, 1, 2); });
  DIBUJOS.farol = lamina(11, 27, ({ R }) => { R(P2, 2, 23, 7, 3); R(P1, 2, 23, 7, 1); R(M2, 5, 9, 2, 14); R(M3, 6, 9, 1, 14); R('#3a352c', 2, 1, 7, 2); R('#3a352c', 2, 9, 7, 1); R('#ffcf6a', 3, 3, 5, 6); R('#fff0b8', 4, 4, 2, 4); });
  DIBUJOS.tarima = lamina(40, 15, ({ R, elip }) => { elip(P3, 20, 9, 18, 5); elip(P2, 20, 8, 18, 5); elip(P1, 20, 6, 18, 5); elip('#7b766a', 20, 6, 16, 4); R(P4, 9, 2, 22, 1); });
  // Un par de cosas por run, un solo rasgo cada una
  DIBUJOS.ogro0 = lamina(18, 37, ({ R, poli }) => { R(M2, 8, 2, 2, 34); R(M1, 8, 2, 1, 34); R(M2, 2, 5, 14, 2); poli('#7e3b2c', 3, 7, 15, 7, 15, 24, 12, 21, 9, 26, 6, 21, 3, 24); poli('#9a4c38', 3, 7, 6, 7, 6, 21, 3, 24); R('#d8c8a0', 7, 12, 4, 3); R('#d8c8a0', 6, 10, 1, 4); R('#d8c8a0', 11, 10, 1, 4); });
  DIBUJOS.ogro1 = lamina(30, 24, ({ poli }) => { for (const [x, i, h] of [[5, -3, 17], [13, 2, 21], [21, 5, 16]]) { poli(M2, x, 22, x + i, 22 - h, x + 4, 22); poli(M1, x, 22, x + i, 22 - h, x + 1.5, 22); } });
  DIBUJOS.mago0 = lamina(18, 24, ({ R }) => { [['#4a6a8c', '#6d8fb0', 2, 14], ['#7a3f4c', '#a05a66', 3, 12], ['#5b4a86', '#7d6aa8', 1, 14]].forEach(([c, l, x, w], i) => { const y = 18 - i * 5; R(c, x, y, w, 5); R(l, x, y, w, 1); R('#d8cda8', x + w - 3, y + 1, 3, 3); }); R('#e8e0c8', 7, 3, 3, 5); R('#ffcf6a', 8, 1, 1, 2); });
  DIBUJOS.mago1 = lamina(20, 26, ({ R, poli }) => { R(P2, 5, 13, 9, 10); R(P1, 5, 13, 2, 10); R(P3, 12, 13, 2, 10); R(P1, 3, 11, 13, 2); R(P2, 3, 22, 13, 3); poli('#5b4a86', 1, 10, 10, 11, 18, 10, 18, 5, 1, 5); poli('#efe6cc', 2, 9, 9, 10, 9, 4, 2, 3); poli('#d8cda8', 10, 10, 17, 9, 17, 3, 10, 4); });
  DIBUJOS.guardia0 = lamina(18, 23, ({ R, elip }) => { elip(P2, 8, 8, 6, 6); R(P2, 2, 8, 13, 13); R(P1, 2, 8, 2, 13); elip(P1, 6, 7, 3, 4); R(P3, 13, 8, 2, 13); R(P3, 8, 7, 2, 9); R(P3, 6, 9, 6, 2); R('#4c5a3c', 2, 19, 6, 2); });
  DIBUJOS.guardia1 = lamina(20, 27, ({ R }) => { R(P2, 8, 2, 5, 19); R(P1, 8, 2, 1, 19); R(P2, 3, 7, 15, 5); R(P1, 3, 7, 15, 1); R(P3, 12, 12, 1, 9); R(P2, 4, 21, 13, 4); R(P1, 4, 21, 13, 1); });
  const juncos = n => lamina(20, 28, ({ R }) => { for (let i = 0; i < n; i++) { const x = 3 + i * 14 / (n - 1), h = 13 + (i * 7) % 11; for (let j = 0; j < h; j++) R(j < h * .5 ? '#46603a' : '#64804c', x + (i % 2 ? 1 : -1) * (j / h) ** 2 * 2, 26 - j, 1 + (j < h * .4)); if (i % 2 === 0) R('#7a5232', x - 3, 26 - h - 3, 2, 6); } });
  DIBUJOS.pantano0 = juncos(6); DIBUJOS.pantano1 = juncos(5);
  const cristales = l => lamina(24, 28, ({ poli }) => { for (const [x, i, h, w] of l) { poli('#3f727d', x - w, 25, x + i - w * .5, 25 - h * .7, x + i, 25 - h, x + i + w, 25 - h * .7, x + w, 25); poli('#6fa3ad', x - w, 25, x + i - w * .5, 25 - h * .7, x + i, 25 - h, x + i + w * .2, 25 - h * .6, x, 25); poli('#b4dde2', x - w * .6, 24, x + i - w * .4, 25 - h * .7, x + i, 25 - h, x - w * .1, 24); } });
  DIBUJOS.golems0 = cristales([[6, -3, 14, 3], [17, 3, 12, 3], [11, 0, 23, 4]]); DIBUJOS.golems1 = cristales([[7, -2, 10, 3], [14, 2, 17, 4]]);
  DIBUJOS.bosque0 = lamina(24, 17, ({ R, poli, elip }) => { poli(M3, 3, 16, 6, 6, 18, 6, 21, 16); poli(M2, 3, 16, 6, 6, 12, 6, 11, 16); elip(M1, 12, 5, 7, 3); elip('#b08c5a', 12, 5, 4, 1.6); R(M2, 11, 5, 3); });
  DIBUJOS.bosque1 = lamina(32, 42, ({ poli }) => { for (const [c, d] of [[M3, 0], [M2, -1]]) { const w = d ? 1 : 0; poli(c, 13 + d, 41, 14 + d, 20, 18 - w * 2, 20, 20 - w * 3, 41); poli(c, 14 + d, 24, 5, 10, 7, 9, 17 + d, 20); poli(c, 15 + d, 22, 21, 5, 23, 6, 18 + d, 22); poli(c, 17, 28, 28, 16, 29, 18, 18, 32); poli(c, 9, 15, 3, 14, 3, 12, 10, 14); poli(c, 20, 12, 27, 7, 28, 9, 20, 14); } });
}

/* ---------- Piso ---------- */
let PISO_CAMP = null;
function pisoCampamento() {
  if (PISO_CAMP) return PISO_CAMP; const W = Math.ceil(MW / LADO), H = Math.ceil(MH / LADO), k = document.createElement('canvas'); k.width = W; k.height = H; const q = k.getContext('2d');
  let s = 4021; const rn = () => (s = s * 16807 % 2147483647) / 2147483647;
  const malla = n => { const w = Math.ceil(W / n) + 2, v = Array.from({ length: w * (Math.ceil(H / n) + 2) }, rn), f = t => t * t * (3 - 2 * t); return (x, y) => { const X = Math.floor(x / n), Y = Math.floor(y / n), a = f(x / n - X), b = f(y / n - Y), i = Y * w + X; return (v[i] * (1 - a) + v[i + 1] * a) * (1 - b) + (v[i + w] * (1 - a) + v[i + w + 1] * a) * b; }; };
  const m1 = malla(48), m2 = malla(11), cx = W / 2, cy = H / 2, temas = Object.keys(RUNS), pisos = [...temas, ...(LUGAR.zonas ?? []).map(z => z.piso)].map(t => pisoDe(t).getContext('2d').getImageData(0, 0, W, H).data), im = q.createImageData(W, H), d = im.data, tono = {};
  const puertas = temas.map(t => LUGAR.portales[t]).map(([x, y]) => { const l = Math.hypot(x, y * 1.2); return { x: cx + x / LADO, y: cy + y / LADO, bx: cx + x / LADO + x / l * 20, by: cy + y / LADO + y / l * 14, rx: 84, ry: 66 }; }).concat((LUGAR.zonas ?? []).map(z => ({ x: cx + z.px / LADO, y: cy + z.py / LADO, bx: cx + z.x / LADO, by: cy + z.y / LADO, rx: z.rx, ry: z.ry }))), [rx, ry] = LUGAR.plaza.map(v => v / LADO);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, n1 = m1(x, y), n2 = m2(x, y), grano = (rn() - .5) * 3; let n = Math.round((n1 * .6 + n2 * .4 - .5) * 6) / 6 * 20 + grano, c = [50 + n, 46 + n, 58 + n * .9];   // Mage's Room: losas de piedra del taller, no pasto
    puertas.forEach((p, j) => { const r = Math.hypot((x - p.bx) / p.rx, (y - p.by) / p.ry) + (n2 - .5) * .42; if (r < 1) c = [pisos[j][i], pisos[j][i + 1], pisos[j][i + 2]]; else if (r < 1.07) c = c.map(v => v - 7); });
    // Senderos de tierra desde la plaza a cada arco
    let camino = 99; for (const p of puertas) { const vx = p.x - cx, vy = p.y - cy, t = lim(((x - cx) * vx + (y - cy) * vy) / (vx * vx + vy * vy), 0, 1); camino = Math.min(camino, Math.hypot(x - cx - vx * t, (y - cy - vy * t) * 1.15) + (n2 - .5) * 5); }
    if (camino < 8) c = [66 + n * .7, 60 + n * .7, 70 + n * .6]; else if (camino < 9.3) c = c.map(v => v * .8);
    // Plaza de piedra en anillos
    const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, r = Math.hypot(dx, dy);
    if (r < 1) { const R = r * 6, an = Math.floor(R), cant = Math.max(1, an * 7), a = ((Math.atan2(dy, dx) / TAU + 1 + an * .037) % 1) * cant, f = R - an, junta = f < .13 || an && (a % 1) * TAU * (an + .5) / cant < .13, t = tono[an + '_' + Math.floor(a)] ??= (rn() - .5) * 11, v = (an === 5 ? 96 : 80) + t + grano - (junta ? 28 : 0) + (f > .8 ? 5 : 0); c = [v, v * .95, v * .85]; }
    else if (r < 1.07) c = c.map(v => v * .62);
    // Fuera del claro se oscurece hacia el bosque
    const b = Math.hypot((x - cx) * LADO / LUGAR.claro[0], (y - cy) * LADO / LUGAR.claro[1]), o = 1 - lim((b - .86) * 2.4, 0, .72);
    d[i] = c[0] * o; d[i + 1] = c[1] * o; d[i + 2] = c[2] * o; d[i + 3] = 255; }
  q.putImageData(im, 0, 0);
  // Pasto suelto y unas pocas flores, fuera de la plaza y de los suelos de cada run
  for (let i = 0; i < 0; i++) { const x = Math.floor(rn() * W), y = Math.floor(rn() * H), b = Math.hypot((x - cx) * LADO / LUGAR.claro[0], (y - cy) * LADO / LUGAR.claro[1]); if (b > 1 || Math.hypot((x - cx) / (rx + 5), (y - cy) / (ry + 5)) < 1 || puertas.some(p => Math.hypot((x - p.bx) / (p.rx + 2), (y - p.by) / (p.ry + 2)) < 1.1 || Math.abs((x - cx) * (p.y - cy) - (y - cy) * (p.x - cx)) / Math.hypot(p.x - cx, p.y - cy) < 12 && (x - cx) * (p.x - cx) + (y - cy) * (p.y - cy) > 0)) continue;
    if (i % 13 === 0) { q.fillStyle = '#c9c2a0'; q.fillRect(x, y - 2, 2, 1); q.fillStyle = '#c99a4a'; q.fillRect(x, y - 3, 1, 1); } q.fillStyle = i % 3 ? '#566238' : '#667444'; for (const [o, h] of [[-1, 2], [0, 4], [2, 3]]) q.fillRect(x + o, y - h, 1, h); }
  return PISO_CAMP = k;
}

/* ---------- Armado ---------- */
function armarLugar() {
  if (ADORNOS.length) return; hacerDibujos(); hacerAltares(); let s = 913; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, L = LUGAR;
  const pon = (n, x, y, r, som = 18) => { ADORNOS.push({ n, x: CX + x, y: CY + y, som }); if (r) SOLIDOS.push({ x: CX + x, y: CY + y - 4, r }); };
  for (const t of Object.keys(RUNS)) { const [x, y] = L.portales[t]; SOLIDOS.push({ x: CX + x - 60, y: CY + y + 2, r: 16 }, { x: CX + x + 60, y: CY + y + 2, r: 16 }, { x: CX + x, y: CY + y - 8, r: 36 });
    if (t === 'pantano') { pon('pantano0', x - 150, y + 40, 14); pon('pantano1', x + 160, y + 52, 14); pon('pantano0', x + 20, y + 130, 12); }
    if (t === 'bosque') { pon('bosque0', x - 140, y + 60, 16); pon('bosque1', x - 170, y - 70, 16); pon('tronco', x + 150, y + 48, 18); }
    if (t === 'ogro') { pon('ogro0', x - 170, y + 30, 14); pon('ogro1', x + 160, y + 40, 12); }
    if (t === 'cruce') { pon('ogro0', x - 230, y + 50, 14); pon('bosque0', x + 240, y + 54, 14); pon('pantano1', x + 40, y + 160, 12); }
    if (t === 'golems') { pon('golems0', x - 150, y + 50, 14); pon('golems1', x + 160, y + 40, 14); }
    if (t === 'guardia') { pon('guardia0', x - 150, y + 60, 14); pon('guardia1', x + 160, y + 50, 14); }
    if (t === 'mago') { pon('mago0', x - 160, y + 20, 14); pon('mago1', x + 150, y + 50, 14); } }
  pon('lenos', ...L.fogata, 26, 30); pon('tronco', L.fogata[0] + 74, L.fogata[1] + 20, 22, 32); pon('tronco', L.fogata[0] - 80, L.fogata[1] + 40, 22, 30); for (const f of L.faroles) pon('farol', ...f, 9, 10);
  // Bosque alrededor del claro, en cinco corridas y lo más parejo posible
  for (let v = 0; v < 0; v++) { const n = 60 + v * 9; for (let i = 0; i < n; i++) { const a = (i + rn() * .7) / n * TAU, k = 1.06 + v * .16 + rn() * .06, x = Math.cos(a) * L.claro[0] * k, y = Math.sin(a) * L.claro[1] * k; if (Math.abs(x) < MW / 2 - 30 && y > -MH / 2 + 60 && y < MH / 2 + 40) pon('pino' + Math.floor(rn() * 3), x, y, 0, 30); } }
}
// No se atraviesan las cosas ni se sale del claro
function chocarLugar() {
  for (const o of SOLIDOS) { const d = dist(P, o), m = o.r + P.r * .7; if (d < m && d) { P.x = o.x + (P.x - o.x) * m / d; P.y = o.y + (P.y - o.y) * m / d; } }
  const [a, b] = LUGAR.claro, k = Math.hypot((P.x - CX) / a, (P.y - CY) / b); if (k > .98) { P.x = CX + (P.x - CX) * .98 / k; P.y = CY + (P.y - CY) * .98 / k; }
}
function luz(x, y, r, a, c = '255,176,84') { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
function ordenLugar(orden) {
  const [fx, fy] = [CX + LUGAR.fogata[0], CY + LUGAR.fogata[1]];
  orden.push({ y: -1e9, p: () => { luz(fx, fy, 210 + 8 * Math.sin(T * 9) + 5 * Math.sin(T * 23), .24); for (const [x, y] of LUGAR.faroles) luz(CX + x, CY + y, 92, .16); dibujaTarima(); } });
  for (const o of ADORNOS) orden.push({ y: o.y, p: () => { sombra(o.x, o.y, o.som); pon3(DIBUJOS[o.n], o.x, o.y); if (o.n === 'farol') luz(o.x, o.y - 60, 30 + 2 * Math.sin(T * 5 + o.x), .4); } });
  orden.push({ y: fy + 1, p: () => { for (const [dx, h, i] of [[-9, 26, 1], [9, 24, 2], [0, 40, 3]]) pintaPieza('fuego', fx + dx, fy - 9, h, 1, i); } });
  if (Math.random() < .12) chispas('fuego', fx + azar(-8, 8), fy, 1, 30, 40);
}
