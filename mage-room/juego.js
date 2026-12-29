'use strict';
const $ = id => document.getElementById(id), PI = Math.PI, TAU = PI * 2;
const cv = $('c'), g = cv.getContext('2d');
let MW = 1700, MH = 1200;                       // tamaño de la sala
const azar = (a, b) => a + Math.random() * (b - a);
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const difAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const num = (v, d = 1) => v.toFixed(d).replace('.', ',');

/* ---------- Estado guardado: mago y habilidades ---------- */
const S = { tiempo: 1, vel: 1, velEn: 1, vidaEn: 1, danoEn: 1, dano: 1, cd: 1, pausa: .12, proy: 1 };
const S_BASE = { ...S };
let modo = 'pruebas', escVida = 1, escDano = 1;     // el modo aventura vive en aventura.js
const RITMO = [['tiempo', 'Tiempo', .3, 1.5], ['vel', 'Mi velocidad', .5, 2], ['proy', 'Mis proyectiles', .5, 2], ['pausa', 'Pausa entre habs.', 0, 1], ['cd', 'Cooldowns', .2, 2], ['dano', 'Mi daño', .5, 3],
  ['velEn', 'Velocidad enemiga', .3, 2], ['vidaEn', 'Vida enemiga', .3, 4], ['danoEn', 'Daño enemigo', 0, 3]];
const kitBase = m => MAGOS[m].map(forma => ({ forma, elemento: m, puntos: { dano: 0, cooldown: 0, cantidad: 0 } }));
let mago = 'hielo', grupo = 'pocos', kits = { hielo: kitBase('hielo'), fuego: kitBase('fuego'), tierra: kitBase('tierra') };
try {
  const d = JSON.parse(localStorage.getItem('salaMagos2') ?? localStorage.getItem('salaMagos1'));
  if (d) { for (const m in d.kits) for (const h of d.kits[m] ?? []) if (h.forma === 'orbitas') h.forma = 'tunel'; if (MAGOS[d.mago]) mago = d.mago; if (GRUPOS[d.grupo] && !GRUPOS[d.grupo].oculto) grupo = d.grupo;
    for (const m in kits) if (d.kits[m]?.length === 4 && d.kits[m].every((h, i) => FORMAS[h.forma]?.rol === i && ELEMENTOS[h.elemento] && h.puntos)) kits[m] = d.kits[m];
    for (const k in S) if (typeof d.S?.[k] === 'number') S[k] = d.S[k]; }
} catch { }
const kit = () => modo === 'aventura' ? kitAventura() : kits[mago];
const guardar = () => { if (modo === 'aventura') return guardarPartida(); try { localStorage.setItem('salaMagos2', JSON.stringify({ mago, grupo, kits, S })); } catch { } };
const opc = { pasivos: false, inmortal: false, sinCd: false, fx: true };

// Convierte los datos de una ranura en números finales
function calc(i) {
  const h = kit()[i], F = FORMAS[h.forma], E = ELEMENTOS[h.elemento], p = h.puntos, N = h.nivel && NIVELES_HAB[h.nivel - 1], k = 1;
  return { i, F, el: h.elemento, forma: h.forma, clave: h.forma + '|' + h.elemento,
    dano: F.dano * E.dano * (N ? N.dano : 1 + p.dano * PARAMETROS.dano.porPunto), cd: F.cd * (N ? N.cd : 1 - p.cooldown * PARAMETROS.cooldown.porPunto),
    cant: F.base + F.paso * p.cantidad, pila: F.pila, tierra: F.tierra, rango: F.rango * k, radio: F.radio && F.radio * k, fuerza: F.fuerza,
    max: F.cargas ? (F.cantidad === 'Cargas' ? F.cargas + p.cantidad : F.cargas) : 1 };
}

/* ---------- Sprites LPC ---------- */
const SPR = {}, CELDA = { slash: 128, shoot: 64, spellcast: 64, walk: 64, hurt: 64 };
const CUADROS = { walk: 9, slash: 6, shoot: 13, spellcast: 7, hurt: 6 };
function cargar() {
  const lista = [];
  for (const m in MAGOS) lista.push(['mago_' + m, 'spellcast'], ['magnus_' + m, 'spellcast']);
  lista.push(['a0', 'spellcast'], ['a1', 'spellcast'], ['a2', 'spellcast']);   // protagonista común: capas LPC sin pelo recortado   // Magnus conserva los magos de colores; el protagonista es negro
  for (const k in ENEMIGOS) { const d = ENEMIGOS[k]; if (d.sprite && !HOJAS[d.sprite] && !d.tinte && !lista.some(([n]) => n === d.sprite)) lista.push([d.sprite, d.ataque]); }
  return Promise.all([...lista.flatMap(([n, at]) => ['walk', at, 'hurt'].map(an => [n, an])), ...Object.keys(HOJAS).map(n => [n, 'hoja'])].map(([n, an]) => new Promise(ok => {
    const img = new Image();
    img.onload = () => {
      const filas = an === 'hoja' ? 3 : an === 'hurt' ? 1 : 4, cel = img.height / filas, tinte = color => {
        const k = document.createElement('canvas'); k.width = img.width; k.height = img.height;
        const q = k.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = color; q.fillRect(0, 0, k.width, k.height); return k; };
      (SPR[n] ??= {})[an] = { img, cel, filas, blanco: tinte('rgba(255,250,240,.75)'), hielo: tinte('rgba(140,205,240,.6)') }; ok(); };
    img.onerror = () => ok(console.warn('Falta sprite', n, an)); img.src = an === 'hoja' ? `sprites/${n}.png` : `sprites/${n}_${an}.png`;
  })));
}
const filaDe = a => Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) * .9 ? (Math.cos(a) > 0 ? 3 : 1) : (Math.sin(a) > 0 ? 2 : 0);
function sprite(n, an, cuadro, fila, x, y, esc, variante, alfa = 1) {
  n = sprVestido(n); const s = SPR[n]?.[an]; if (!s) return;
  const c = s.cel, pie = c === 64 ? 61 : 93;
  g.globalAlpha = alfa;
  g.drawImage(variante ? s[variante] : s.img, cuadro * c, (s.filas === 1 ? 0 : fila) * c, c, c, Math.round(x - c * esc / 2), Math.round(y - pie * esc), c * esc, c * esc);
  g.globalAlpha = 1;
}

// Hojas propias: miran a la derecha y se dan vuelta. anim: 0 camina (8 cuadros), 1 ataca (6), 2 cae (6)
function pintaHoja(n, anim, cuadro, x, y, esc, izq, variante, alfa = 1) {
  const s = SPR[n]?.hoja; if (!s) return; const [w, h, pie, cx] = HOJAS[n];
  g.globalAlpha = alfa; g.save(); g.translate(Math.round(x), Math.round(y)); if (izq) g.scale(-1, 1);
  g.drawImage(variante ? s[variante] : s.img, cuadro * w, anim * h, w, h, -cx * esc, -pie * esc, w * esc, h * esc); g.restore(); g.globalAlpha = 1;
}
const altoDe = d => (HOJAS[d.sprite]?.[4] ?? 52) * d.esc;
// Rasgos propios de monstruos y minibosses (gente.js); los bosses en solitario usan JEFE (bosses.js y bosses2.js)
const RASGO = {}, mente = e => JEFE[e.t] ?? RASGO[e.t];

/* ---------- Mundo ---------- */
const P = { x: MW / 2, y: MH / 2, r: 13, hp: 100, max: 100, escudo: 0, escT: 0, mira: PI / 2 };
let E = [], PR = [], EP = [], AV = [], EF = [], ZO = [], RAS = [], COP = [], NU = [], PA = [], FAN = [], VUELVEN = [], CHARCOS = [], CAIDOS = [];
let SL = [], gcd = 0, T = 0, temblor = 0, micro = 0, pausado = true, empezado = false, msg = '', msgT = 0, rasT = 0;
const teclas = {}, raton = { sx: 0, sy: 0, x: 0, y: 0 }, cam = { x: 0, y: 0 };
let VW = 960, VH = 600, ESC = 1;

function limpiarJugador() { Object.assign(P, { vol: 0, volCd: 0, inv: 0, casteo: null, salto: null, buf: null, buffs: [], carga: null, estrella: null, bola: null, tunel: null, estela: null, ulti: null, ultiCd: 0, animCast: 0, muerto: 0, z: 0, andando: false, reflejo: 0 }); }
function ranurasListas() { SL = [0, 1, 2, 3].map(i => ({ cd: 0, tot: 1, n: calc(i).max })); }
function crear(t, x, y) {
  const d = ENEMIGOS[t], hp = d.hp * S.vidaEn * escVida; if (d.tinte) teñir(d.tinte[0], d.sprite, d.tinte[1]);
  const e = { t, d, x, y, r: d.r, hp, max: hp, cd: azar(1, 2.4), prep: 0, prepT: 1, golpe: 0, lento: 0, lentoM: 1, frio: 0, frioT: 0, peso: 0, pesoT: 0, sumaC: 0, hielo: 0, aturdido: 0, aire: 0, aireAc: 0, alto: 0, caida: null, quema: null, embiste: 0, kx: 0, ky: 0, flash: 0, mira: PI / 2, paso: 0, anda: false, quieto: 0, t0: null, sale: .4 };
  E.push(e); RASGO[t]?.nace?.(e); return e;
}
function reiniciar() {
  tamanoMapa(grupo === 'campamento' ? [2800, 2000] : [1700, 1200]); dejarPelea();
  E = []; PR = []; EP = []; AV = []; EF = []; ZO = []; RAS = []; COP = []; NU = []; PA = []; FAN = []; VUELVEN = []; CHARCOS = []; CAIDOS = []; ZARZAS = []; TRONCOS = [];
  P.max = vidaMaxima(); rachaCero(); Object.assign(P, { x: MW / 2, y: MH / 2, hp: P.max, escudo: 0 }); limpiarJugador(); ranurasListas(); gcd = 0;
  for (const [t, x, y] of GRUPOS[grupo].lista) crear(t, MW / 2 + x, MH / 2 + y);
  for (const e of E) e.sale = 0;
  prepararBoss();
}

/* ---------- Métricas ---------- */
let M;
const ceroM = () => { M = { habs: {}, total: 0, serie: [], combate: 0, ultimo: -9, pico: 0, recibido: 0, absorbido: 0, control: 0, cond: 0, bajas: {}, muertes: 0, dePor: {}, ultis: 0, volteretas: 0, choques: 0, t0: null }; };
ceroM();
const mh = k => M.habs[k] ??= { lanz: 0, golpes: 0, dano: 0, control: 0 };
// Lo mismo, pero de toda la run (M se reinicia en cada pelea)
const mr = k => typeof RUN !== 'undefined' && RUN && !RUN.cerrada ? ((RUN.habs ??= {})[k] ??= { lanz: 0, golpes: 0, dano: 0, control: 0 }) : null;

/* ---------- Efectos ---------- */
const luego = (t, fn) => EF.push({ capa: -1, act(dt) { t -= dt; if (t <= 0) { fn(); return false; } return true; } });
const vis = (dur, capa, fn, y = 0) => { let t = 0; EF.push({ capa, y, act(dt) { t += dt; return t < dur; }, pinta() { fn(t / dur); } }); };
const rgba = (el, tono, a) => `rgba(${ELEMENTOS[el][tono]},${a})`;
const sacudir = n => { if (opc.fx) temblor = Math.max(temblor, n); };
const decir = m => { msg = m; msgT = 1.5; };
function chispas(el, x, y, n, fuerza = 90, z = 10, dir = null) {
  for (let i = 0; i < n && PA.length < 450; i++) { const a = dir === null ? azar(0, TAU) : dir + azar(-.7, .7), v = azar(.2, 1) * fuerza;
    PA.push({ el, x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: azar(30, 130), t: 0, dur: azar(.35, .8), tam: azar(2, 5), g: azar(0, TAU) }); }
}
// Pieza vertical que brota del suelo: roca, cristal o llama
function pintaPieza(el, x, y, h, a, s) {
  const w = h * .34;
  if (el === 'fuego') {
    for (const [k, tono, al] of [[1, 'osc', .55], [.8, 'base', .9], [.48, 'luz', .95]]) {
      const hh = h * 1.15 * k * (1 + .1 * Math.sin(T * 17 + s * 9)), ww = w * k * 1.1, dx = Math.sin(T * 13 + s * 7) * w * .35;
      g.fillStyle = rgba(el, tono, al * a); g.beginPath(); g.moveTo(x - ww, y); g.quadraticCurveTo(x - ww * 1.2, y - hh * .45, x + dx, y - hh); g.quadraticCurveTo(x + ww * 1.2, y - hh * .4, x + ww, y); g.quadraticCurveTo(x, y + ww * .5, x - ww, y); g.fill(); }
    return;
  }
  const picos = el === 'hielo' ? [[-.75, .55, -.5], [.8, .62, .45], [0, 1, .1]] : [[-.8, .5, -.25], [.75, .62, .2], [0, 1, -.08]];
  for (const [ox, k, inc] of picos) {
    const bx = x + ox * w, ww = w * (el === 'hielo' ? .42 : .62) * (.6 + k * .4), hh = h * k, tx = bx + inc * w * 1.2;
    g.fillStyle = rgba(el, 'osc', a); g.beginPath(); g.moveTo(bx - ww, y); g.lineTo(tx, y - hh); g.lineTo(bx + ww, y); g.lineTo(bx, y + ww * .45); g.fill();
    g.fillStyle = rgba(el, 'base', a); g.beginPath(); g.moveTo(bx - ww, y); g.lineTo(tx, y - hh); g.lineTo(bx + ww * .25, y + ww * .35); g.fill();
    g.fillStyle = rgba(el, 'luz', a * .85); g.beginPath(); g.moveTo(bx - ww, y); g.lineTo(tx, y - hh); g.lineTo(bx - ww * .45, y + ww * .1); g.fill(); }
}
// Tramo de muralla: prisma con caras de piedra (o hielo) alineado con la dirección a; medio largo L, medio grosor G
function pintaBloque(el, x, y, a, L, G, h, i) {
  const c = Math.cos(a), s = Math.sin(a), q = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [x - s * L * u + c * G * v, y + c * L * u + s * G * v]), al = el === 'hielo' ? .88 : 1;
  const poli = (pts, tono, k = al) => { g.fillStyle = rgba(el, tono, k); g.beginPath(); pts.forEach((p, n) => n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 4, 22, 11, 0, 0, TAU); g.fill();
  for (let n = 0; n < 4; n++) { const A = q[n], B = q[(n + 1) % 4], mx = (A[0] + B[0]) / 2 - x, my = (A[1] + B[1]) / 2 - y; if (my <= .5) continue;
    poli([A, B, [B[0], B[1] - h], [A[0], A[1] - h]], 'osc'); poli([A, B, [B[0], B[1] - h], [A[0], A[1] - h]], 'base', .25 + .45 * my / Math.hypot(mx, my));
    const en = (t, z) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - h * z]; g.strokeStyle = 'rgba(24,17,10,.6)'; g.lineWidth = 1.5; g.beginPath();
    for (let f = 0; f < 4; f++) { if (f) { g.moveTo(...en(0, f / 4)); g.lineTo(...en(1, f / 4)); } const t = (f + i) % 2 ? .02 : .55; g.moveTo(...en(t, f / 4)); g.lineTo(...en(t, (f + 1) / 4)); } g.stroke(); }
  poli(q.map(p => [p[0], p[1] - h]), 'luz'); poli(q.map(p => [p[0], p[1] - h]), 'osc', .22); g.strokeStyle = 'rgba(24,17,10,.35)'; g.lineWidth = 1; g.stroke();
}
function pieza(el, x, y, h, dur = .8) {
  const s = Math.random();
  vis(dur, 1, p => { const sube = Math.min(1, p / .14), baja = p > .7 ? 1 - (p - .7) / .3 : 1; g.fillStyle = `rgba(0,0,0,${.28 * baja})`; g.beginPath(); g.ellipse(x, y + 2, h * .42, h * .16, 0, 0, TAU); g.fill(); pintaPieza(el, x, y, h * sube * (el === 'fuego' ? baja : .35 + .65 * baja), baja, s); }, y);
}
function pintaBola(el, x, y, r, giro) {
  if (el === 'fuego') { for (const [k, tono, a] of [[1.7, 'osc', .3], [1.25, 'base', .55], [1, 'base', 1], [.58, 'luz', 1]]) { g.fillStyle = rgba(el, tono, a); g.beginPath(); g.arc(x, y, r * k * (1 + .06 * Math.sin(T * 25 + k * 4)), 0, TAU); g.fill(); } return; }
  const n = el === 'hielo' ? 6 : 8, pts = Array.from({ length: n }, (_, i) => { const a = giro + i * TAU / n, k = el === 'hielo' ? (i % 2 ? .72 : 1.15) : .86 + .2 * Math.sin(i * 5.3); return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]; });
  const traza = () => { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); };
  if (el === 'hielo') { g.fillStyle = rgba(el, 'base', .22); g.beginPath(); g.arc(x, y, r * 1.7, 0, TAU); g.fill(); }
  g.fillStyle = rgba(el, 'osc', 1); traza(); g.fill(); g.save(); traza(); g.clip();
  g.fillStyle = rgba(el, 'base', 1); g.beginPath(); g.arc(x - r * .25, y - r * .25, r, 0, TAU); g.fill(); g.fillStyle = rgba(el, 'luz', .9); g.beginPath(); g.arc(x - r * .45, y - r * .5, r * .5, 0, TAU); g.fill(); g.restore();
}
// Mole que cae del cielo: bloque facetado de hielo, peñasco o bola de fuego, según el elemento. grieta 0 a 1 la va partiendo
function pintaMole(el, x, y, giro, k, grieta = 0) {
  if (el !== 'hielo') { pintaBola(el, x, y - 52 * k, 56 * k, giro * 8 + 1); return; }
  g.save(); g.translate(x + (grieta > .5 ? azar(-2, 2) : 0), y); g.rotate(giro); g.scale(k, k);
  const po = (pts, tono, a) => { g.fillStyle = rgba(el, tono, a); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  po([[-50, -12], [-58, -92], [-34, -138], [30, -146], [60, -100], [52, -14], [8, 16]], 'osc', 1);
  po([[-50, -12], [-58, -92], [-6, -78], [8, 16]], 'base', 1); po([[8, 16], [-6, -78], [60, -100], [52, -14]], 'osc', 1); po([[8, 16], [-6, -78], [60, -100], [52, -14]], 'base', .45);
  po([[-58, -92], [-34, -138], [30, -146], [60, -100], [-6, -78]], 'luz', 1); po([[30, -146], [60, -100], [-6, -78]], 'base', .55);
  po([[-46, -24], [-51, -84], [-36, -80], [-30, -18]], 'luz', .55); po([[18, -8], [14, -66], [22, -68], [27, -14]], 'luz', .3);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-58, -92); g.lineTo(-6, -78); g.lineTo(60, -100); g.moveTo(-6, -78); g.lineTo(8, 16); g.stroke();
  if (grieta > 0) { g.strokeStyle = rgba(el, 'osc', .9); g.lineWidth = 3; g.beginPath(); for (const z of [[[-30, -20], [-18, -50], [-34, -72], [-14, -110]], [[34, -20], [22, -48], [40, -70], [20, -120]], [[-6, -78], [2, -40], [-10, -10]]]) { const n = Math.max(2, Math.ceil(z.length * Math.min(1, grieta * 2))); z.slice(0, n).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); } g.stroke(); }
  g.restore();
}
function onda(el, x, y, r, dur = .45) {
  vis(dur, 0, p => { const q = 1 - (1 - p) ** 2; g.lineWidth = 16 * (1 - p) + 2; g.strokeStyle = rgba(el, 'base', .8 * (1 - p)); g.beginPath(); g.arc(x, y, r * q, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = rgba(el, 'luz', 1 - p); g.beginPath(); g.arc(x, y, r * q, 0, TAU); g.stroke(); g.fillStyle = rgba(el, 'base', .2 * (1 - p)); g.fill(); });
}

/* ---------- Daño, control y reglas de los elementos ---------- */
// Devuelve la vida que quitó de verdad
function danar(e, v, clave, el, o = {}) {
  v *= bonoAtuendo().d;
  if (e.muerto || e.oculto || e.sale > 0 && e.d.jefe) return 0;
  let rf = 0; if (e.d.res && e.d.res[el] != null) { rf = e.d.res[el] < 1 ? 1 : 2; v *= e.d.res[el]; if ((e.rfT ?? 0) < T) { e.rfT = T + 1.6; NU.push({ x: e.x, y: e.y - 92, v: '', el, t: 0, txt: rf === 1 ? 'Resiste' : '¡Frágil!', r: rf }); if (rf === 2) chispas(el, e.x, e.y - 30, 8, 150, 20); } }
  let aVida = v; const H = mente(e); if (H?.recibe) { [v, aVida] = H.recibe(e, v, o); if (o.bloqueo) o = { ...o, chico: true }; } else if (e.exp > 0) aVida = v *= 1.5;
  if (e.burbuja > 0) { e.burbuja -= v; aVida = 0; if (e.burbuja <= 0) { e.burbuja = 0; onda('hielo', e.x, e.y - 20, 40, .25); } }
  v = Math.max(1, Math.round(v)); aVida = aVida && Math.max(1, Math.round(aVida)); const real = Math.min(aVida, Math.max(0, e.hp)); if (RUN) RUN.dano += real; e.hp -= aVida; e.quieto = 0; if (!o.chico) e.flash = .09;
  const h = mh(clave), hr = mr(clave); h.dano += v; if (hr) hr.dano += v; if (!o.chico && !o.extra) { h.golpes++; if (hr) hr.golpes++; }
  M.total += v; M.serie.push([T, v]); M.ultimo = T; M.t0 ??= T; e.t0 ??= T;
  NU.push({ x: e.x + azar(-8, 8), y: e.y - (HOJAS[e.d.sprite] ? altoDe(e.d) * .8 : 62 * e.d.esc / 1.5), v, el, t: 0, crit: o.crit || rf === 2, chico: o.chico || rf === 1, r: rf });
  if (!o.chico && v >= 28 && opc.fx) { micro = .035; sacudir(2.5); }
  if (e.hp <= 0) {
    if (e.t === 'muneco') { e.hp = e.max; return real; }
    e.muerto = true; cancelar(e); if (!e.d.objeto) { const b = M.bajas[e.t] ??= { n: 0, seg: 0 }; b.n++; b.seg += T - e.t0; }
    const { x, y, hielo } = e, d = e.piel ? { ...e.d, ...e.piel } : e.d; if (HOJAS[d.sprite]) { const izq = e.izq; vis(1.7, 1, p => pintaHoja(d.sprite, 2, Math.min(5, Math.floor(p * 17)), x, y, d.esc, izq, hielo > 0 ? 'hielo' : null, p > .6 ? 1 - (p - .6) / .4 : 1), y - 2); } else vis(1.6, 0, p => sprite(d.sprite, 'hurt', Math.min(5, Math.floor(p * 14)), 0, x, y, d.esc, hielo > 0 ? 'hielo' : null, p > .6 ? 1 - (p - .6) / .4 : 1));
    morirCargado(e); alMorir(e); H?.muere?.(e); if (d.solo) vencer(e); else if (modo !== 'aventura' && !e.cria && !d.objeto) VUELVEN.push({ t: e.t, s: d.jefe ? 10 : 4 }); }
  return real;
}
function cancelar(e) { e.prep = 0; e.embiste = 0; e.golpe = 0; if (!e.d.solo) { e.carrera = null; e.brinca = 0; } AV = AV.filter(a => a.de !== e); }
function controlar(e, tipo, seg, clave) {
  if (e.fijo > 0 || e.oculto) return;
  if (tipo === 'hielo' && e.d.solo) e.helada = T + REGLAS.heladaSolo;
  if (e.d.jefe) seg *= e.d.solo ? REGLAS.ccEnSolo : REGLAS.ccEnJefes;
  if (tipo === 'aire') { seg = Math.min(seg, e.aire + REGLAS.aireMax - e.aireAc); if (seg > e.aire) e.aireAc += seg - e.aire; }
  if (seg <= e[tipo]) return;
  mh(clave).control += seg - e[tipo]; { const hr = mr(clave); if (hr) hr.control += seg - e[tipo]; } M.control += seg - e[tipo]; e[tipo] = seg; cancelar(e);
}
const frenar = (e, m, t) => { e.lentoM = e.lento > 0 ? Math.min(e.lentoM, m) : m; e.lento = Math.max(e.lento, t); };
// Con la ulti de tierra el escudo vale más y su tope sube; al terminar, lo ganado de más no se pierde de golpe
const conPiedra = () => P.ulti?.el === 'tierra';
function darEscudo(v) { const U = REGLAS.ultiTierra, u = conPiedra(), tope = u ? Math.max(REGLAS.escudoMax, P.max * U.tope) : REGLAS.escudoMax; P.escudo = Math.max(P.escudo, Math.min(tope, P.escudo + v * (u ? U.doble : 1))); P.escT = REGLAS.escudoDura; }

// Bono de daño según el estado del enemigo. Un golpe de otro elemento aprovecha solo una parte.
function bono(e, el) {
  const R = REGLAS, b = {
    hielo: e.hielo > 0 || el === 'hielo' && e.helada > T ? R.bonoCongelado : R.frioBono * Math.min(R.frioTope, Math.floor(e.frio)),
    fuego: R.brasaBono * Math.floor(e.quema?.n ?? 0),
    tierra: e.aire > 0 ? R.bonoAire : e.aturdido > 0 ? R.bonoAturdido : 0 };
  let t = 0; for (const k in b) t += b[k] * (k === el ? 1 : R.bonoAjeno);
  return t;
}
function sumarFrio(e, n, clave) {
  if (e.hielo > 0 && !nodo('sobrecarga', 2)) return;
  e.frio += n * (P.ulti?.el === 'hielo' ? 2 : 1); e.frioT = REGLAS.frioDura; frenar(e, 1 - REGLAS.frioLento * Math.min(REGLAS.frioTope, e.frio), 2);
  if (e.frio >= REGLAS.frioTope && !nodo('sobrecarga', 2)) { e.frio = 0; controlar(e, 'hielo', REGLAS.congelaPorFrio, clave); chispas('hielo', e.x, e.y, 10, 110, 30); }
}
// El estallido de fuego interrumpe a un boss: es la defensa del fuego, como congelar o el escudo en los otros dos
function cortarBoss(e, clave) {
  const R = REGLAS; if (!R.estallidoCorta || !e.d.solo || e.muerto || e.cortado > T) return; const antes = e.aturdido;
  controlar(e, 'aturdido', R.estallidoCorta / R.ccEnSolo, clave); if (e.aturdido > antes) e.cortado = T + R.estallidoCada;
}
function sumarBrasas(e, n, v, clave) {
  const R = REGLAS, ulti = P.ulti?.el === 'fuego', q = e.quema ??= { n: 0, ac: 0, porBrasa: 0, suma: 0 };
  q.n += n * (ulti ? 2 : 1); q.t = R.brasaDura; q.clave = clave; q.suma += v; q.porBrasa = Math.max(q.porBrasa, R.brasaBase + v * R.brasaPorDano);
  if (q.n < R.brasasTope || nodo('sobrecarga', 2)) return;
  const x = e.x, y = e.y, d = (R.estallidoBase * S.dano + q.suma * R.estallidoPorDano) * (ulti ? 1.5 : 1); e.quema = null;
  onda('fuego', x, y, R.estallidoRadio, .35); chispas('fuego', x, y, 16, 190, 26); for (let i = 0; i < 6; i++) pieza('fuego', x + Math.cos(i * TAU / 6) * 34, y + Math.sin(i * TAU / 6) * 24, azar(24, 38), .45);
  M.cond += d; danar(e, d, clave, 'fuego', { crit: true, extra: true }); cortarBoss(e, clave);
  enArea(x, y, R.estallidoRadio, o => { if (o !== e) danar(o, d * .7, clave, 'fuego', { chico: true }); });
}
function golpear(e, c, o = {}) {
  if (e.muerto || e.oculto) return;
  const el = c.el, fuerza = o.fuerza ?? c.fuerza, b = bono(e, el), listo = el === 'hielo' && e.hielo > 0 || el === 'tierra' && e.aire > 0;
  const bs = bonoStats(e, c); let m = (o.mult ?? 1) * (1 + b) * (1 + bs.total); const extra = cargaExtra(e, c);
  if (P.carga && !o.esNova && P.carga.n < 10) P.carga.n++;
  if (el === 'hielo' && P.ulti?.el === 'hielo' && e.hielo > 0) m *= 1.6;
  if (ZO.some(z => dist(z, e) < z.r)) m *= REGLAS.bonoZona;
  const v = c.dano * m * S.dano * azar(.92, 1.08);
  if (b > 0) M.cond += v;
  const real = danar(e, v, c.clave, el, { crit: listo }); if (bs.total || c.masUna) aportarGolpe(real, bs, c); tocar(e, listo); chispas(el, e.x, e.y, 5, MOV ? 190 : 70, 28, MOV ? Math.atan2(e.y - P.y, e.x - P.x) : null);
  if (el === 'tierra') darEscudo((REGLAS.escudoBase + v * REGLAS.escudoPorDano) * (extra && !stats().sobrecarga ? 2 : 1));
  if (c.poder) potenciar(e, c); if (e.muerto) return;
  if (el === 'hielo') {
    if (fuerza >= 1) { controlar(e, 'hielo', fuerza, c.clave); if (nodo('sobrecarga', 2)) sumarFrio(e, REGLAS.frioPorGolpe + 1.2 * extra, c.clave); else e.frio = 0; }
    else sumarFrio(e, (o.pila ?? (REGLAS.frioPorGolpe + fuerza * 2) * (c.pila ?? 1)) + 1.2 * extra, c.clave);
  } else if (el === 'fuego') { sumarBrasas(e, (o.pila ?? (1 + fuerza) * (c.pila ?? 1)) + extra, v, c.clave); if (e.muerto) return; }
  else {
    if (stats().sobrecarga) e.peso = Math.min(nodo('sobrecarga', 2) ? 9 : 5, e.peso + (o.pila ?? (1 + fuerza) * (c.pila ?? 1)) + extra);
    const [hace, a, b] = c.tierra ?? ['frena', .7, 1.5];
    if (o.aire) { } else if (hace === 'levanta') levantar(e, a, v, c.clave);
    else if (hace === 'aturde') controlar(e, 'aturdido', a, c.clave); else if (hace === 'frena') frenar(e, a, b);
  }
  if (o.aire) levantar(e, o.aire, el === 'tierra' ? v : 0, c.clave);
  if (stats().sobrecarga) { cargar1(e, v); if (e.muerto) return; }
  if (o.empuje && !e.d.jefe && e.d.vel) { const a = Math.atan2(e.y - o.empuje.y, e.x - o.empuje.x); e.kx = Math.cos(a) * o.empuje.d * 7; e.ky = Math.sin(a) * o.empuje.d * 7; }
}
// Al caer, el enemigo recibe parte del daño con que lo levantaron (solo si fue tierra) y queda aturdido un instante
function levantar(e, seg, v, clave) {
  if (e.aireAc >= REGLAS.aireMax) return;
  controlar(e, 'aire', e.aire > 0 ? Math.max(seg, e.aire + .25) : seg, clave); if (v) e.caida = { v: Math.max(e.caida?.v ?? 0, v * REGLAS.caidaPorDano), clave };
}
function caer(e) {
  const c = e.caida; e.caida = null; if (!c) return;
  M.cond += c.v; chispas('tierra', e.x, e.y, 9, 120, 2); onda('tierra', e.x, e.y, 38, .28); danar(e, c.v, c.clave, 'tierra', { extra: true }); if (!e.muerto) controlar(e, 'aturdido', REGLAS.caidaAturde, c.clave);
}
const enArea = (x, y, r, fn) => { if (CHARCOS.length) limpiarCharcos(x, y, r); for (const e of [...E]) if (!e.muerto && !e.oculto && Math.hypot(e.x - x, e.y - y) < r + e.r) fn(e); };

// Quién dio el golpe: el que ataca ahora; si no se sabe (algo que quedó en el suelo), el boss o el enemigo más cercano
function quienPega(de) {
  const vale = e => e && !e.muerto && !e.oculto && e.d && !e.d.objeto && E.includes(e); if (vale(de)) return de;
  const L = E.filter(vale); return L.find(e => e.d.solo) ?? L.sort((a, b) => dist(a, P) - dist(b, P))[0];
}
// Ulti de tierra: el golpe vuelve entero, lo haya parado el escudo o no
function devolver(v, de) {
  const U = REGLAS.ultiTierra, d = v * U.refleja * S.dano, e = quienPega(de), k = 'ulti|tierra';
  if (P.reflejo <= 0) { P.reflejo = .25; onda('tierra', P.x, P.y, U.radio, .35); chispas('tierra', P.x, P.y, 12, 200, 20); }
  if (e) { pieza('tierra', e.x, e.y + 4, 46, .5); danar(e, d, k, 'tierra', { crit: true }); }
  enArea(P.x, P.y, U.radio, o => { if (o !== e) danar(o, d * U.cerca, k, 'tierra', { extra: true }); });
}
function herir(v, nom = ORIGEN, de = ATACA) {
  if (P.inv > 0 || P.hp <= 0) return; v = Math.round(v * S.danoEn * escDano * (GRUPOS[grupo].solo ? DUREZA[grupo].dano : 1)); if (modo === 'aventura') v = Math.min(v, Math.floor(P.max * AVENTURA.golpeMax)); if (!v) return;
  const abs = Math.min(P.escudo, GRUPOS[grupo].solo ? Math.ceil(v * (conPiedra() ? REGLAS.ultiTierra.boss : REGLAS.escudoBoss)) : v), entero = v; P.escudo -= abs; M.absorbido += abs; v = Math.round(v - abs); M.recibido += v; M.t0 ??= T; const dp = M.dePor[nom] ??= { n: 0, v: 0, abs: 0 }; dp.n++; dp.v += v; dp.abs += abs;
  if (conPiedra()) devolver(entero, de);
  if (abs) NU.push({ x: P.x + 14, y: P.y - 60, v: Math.round(abs), el: 'tierra', t: 0, chico: true });
  if (v) { NU.push({ x: P.x, y: P.y - 66, v, el: null, t: 0 }); if (!opc.inmortal) P.hp -= v; P.flash = .1; sacudir(3.5); }
  if (P.hp <= 0) { M.muertes++; M.mato = nom; anotarPelea('cayó'); P.muerto = 1.8; Object.assign(P, { hp: 0, casteo: null, salto: null, buf: null, carga: null, estela: null, ulti: null, z: 0 }); }
}

/* ---------- Formas ---------- */
const apunta = () => Math.atan2(raton.y + 24 - P.y, raton.x - P.x);
function puntoRaton(r) { const a = Math.atan2(raton.y - P.y, raton.x - P.x), d = Math.min(r, Math.hypot(raton.x - P.x, raton.y - P.y)); return { x: lim(P.x + Math.cos(a) * d, 20, MW - 20), y: lim(P.y + Math.sin(a) * d, 40, MH - 20) }; }
const abanico = (n, paso) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * paso);
const HACER = {
  cono(c) { for (let k = 0; k < c.cant; k++) luego(k * .4, () => {
    const a = apunta(), { x, y } = P; P.mira = a; for (const k of [.35, .75]) limpiarCharcos(x + Math.cos(a) * c.rango * k, y + Math.sin(a) * c.rango * k, c.rango * .3);
    for (const e of [...E]) if (dist(e, P) < c.rango + e.r && difAng(a, Math.atan2(e.y - y, e.x - x)) < .6 + e.r / 200) golpear(e, c);
    vis(.5, 0, p => { const q = Math.min(1, p * 4); g.fillStyle = rgba(c.el, 'base', .32 * (1 - p)); g.beginPath(); g.moveTo(x, y); g.arc(x, y, c.rango * q, a - .6, a + .6); g.fill(); });
    for (let f = 1; f <= 4; f++) for (const da of abanico(f + 1, 1.05 / (f + 1))) luego(f * .025, () => pieza(c.el, x + Math.cos(a + da) * c.rango * f / 4.2, y + Math.sin(a + da) * c.rango * f / 4.2, 20 + f * 6, .55));
  }); },
  zona(c) { const p = puntoRaton(c.rango), adornos = Array.from({ length: 34 }, (_, i) => [Math.sqrt(azar(.04, .92)), i * TAU * .618 + azar(-.2, .2), azar(10, 20), Math.random()]); ZO.push({ ...p, r: 25, t: 0, tic: 1, c, adornos }); },
  lanza(c) { P.casteo = { t: .14, tot: .14, el: c.el, fn() { const a = apunta(); P.mira = a; for (const d of abanico(c.cant, .2)) disparar({ a: a + d, v: 760, r: 17, c, rango: c.rango, atraviesa: true, tipo: 'lanza' }); sacudir(2); } }; },
  estela(c) { P.buffs.push({ t: 6, m: 1.45 }); P.estela = { t: 6, c }; },
  estrella(c) { P.estrella = { x: P.x, y: P.y, t: 5, c, i: c.i }; chispas(c.el, P.x, P.y, 10); },
  carga(c) { P.carga = { t: 10, n: 0, c, i: c.i }; P.buffs.push({ id: 'carga', t: 10, m: 1.1 }); chispas(c.el, P.x, P.y, 10); },
  arco(c) { for (let k = 0; k < c.cant; k++) luego(k * .3, () => {
    const a = apunta(), { x, y } = P, dio = new Set(); let r = 34; P.mira = a;
    EF.push({ capa: 0, act(dt) { r += 300 * S.proy * dt; for (const e of [...E]) { if (dio.has(e) || e.muerto) continue; const d = Math.hypot(e.x - x, e.y - y); if (Math.abs(d - r) < 16 + e.r && difAng(a, Math.atan2(e.y - y, e.x - x)) < PI / 3 + e.r / d) { dio.add(e); golpear(e, c, { empuje: { x, y, d: 55 } }); } }
      if (Math.random() < .8) { const b = a + azar(-PI / 3, PI / 3); chispas(c.el, x + Math.cos(b) * r, y + Math.sin(b) * r, 2, 30); } return r < c.rango; },
      pinta() { const f = Math.min(1, (c.rango - r) / 60 + .25); for (const [w, tono, al, dr] of [[34, 'osc', .3, -10], [22, 'base', .75, -4], [7, 'luz', .95, 4]]) { g.strokeStyle = rgba(c.el, tono, al * f); g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(4, r + dr), a - PI / 3, a + PI / 3); g.stroke(); } } });
  }); },
  orbe(c) { const a0 = apunta(); for (const d of abanico(c.cant, .32)) {
    const a = a0 + d; let x = P.x, y = P.y, fase = 0, rec = 0, esp = .15, dio = new Set();
    EF.push({ capa: 2, act(dt) {
      if (!fase) { const v = 380 * S.proy * dt; x += Math.cos(a) * v; y += Math.sin(a) * v; rec += v; if (rec >= c.rango) fase = 1; }
      else if (fase === 1) { esp -= dt; if (esp <= 0) { fase = 2; dio = new Set(); } }
      else { const b = Math.atan2(P.y - y, P.x - x), v = 460 * S.proy * dt; x += Math.cos(b) * v; y += Math.sin(b) * v; if (Math.hypot(P.x - x, P.y - y) < 22) { P.buffs = P.buffs.filter(b => b.id !== 'orbe'); P.buffs.push({ id: 'orbe', t: 1, m: 1.12 }); chispas(c.el, P.x, P.y, 8); return false; } }
      enArea(x, y, 16, e => { if (!dio.has(e)) { dio.add(e); golpear(e, c); } }); if (Math.random() < .6) chispas(c.el, x, y, 1, 25, 26); return true; },
      pinta() { sombra(x, y, 11); pintaBola(c.el, x, y - 26, 12, T * 7); } }); } },
  bloque(c) { for (let k = 0; k < c.cant; k++) luego(k * .55, () => { let { x: X, y: Y } = puntoRaton(c.rango); const R = c.radio, D = .85, giro = azar(-.12, .12);
    // Si apuntas al cuerpo de un enemigo grande, lo sigue mientras cae, hasta un cuarto de segundo antes
    const q = E.find(e => !e.muerto && Math.abs(raton.x - e.x) < e.r + 14 && raton.y < e.y + 14 && raton.y > e.y - 56 * e.d.esc && dist(e, P) < c.rango + e.r); let sigue = 0; if (q) EF.push({ capa: -1, act(dt) { X = q.x; Y = q.y; sigue += dt; return sigue < D - .25 && !q.muerto; } });
    P.mira = Math.atan2(Y - P.y, X - P.x);
    vis(D, 0, p => { g.fillStyle = `rgba(0,0,0,${.12 + .4 * p})`; g.beginPath(); g.ellipse(X, Y, R * (.35 + .6 * p), R * (.22 + .4 * p), 0, 0, TAU); g.fill(); g.strokeStyle = rgba(c.el, 'luz', .4 + .5 * p); g.lineWidth = 3; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.stroke(); g.lineWidth = 2; g.strokeStyle = rgba(c.el, 'base', .5); g.beginPath(); g.arc(X, Y, R * .5, 0, TAU); g.stroke(); });
    vis(D, 2, p => { const q = p ** 2.6; pintaMole(c.el, X, Y - 620 * (1 - q), giro * (1 - q), 1.35); });
    luego(D, () => { enArea(X, Y, R, e => { const centro = Math.hypot(e.x - X, e.y - Y) < R * .5 + e.r * .6; golpear(e, c, { mult: centro ? 1 : .4 }); }); sacudir(11); if (opc.fx) micro = Math.max(micro, .07); onda(c.el, X, Y, R * 1.7, .5); chispas(c.el, X, Y, 40, 300, 20); for (let i = 0; i < 14; i++) pieza(c.el, X + Math.cos(i * TAU / 14) * R * azar(.85, 1.1), Y + Math.sin(i * TAU / 14) * R * azar(.6, .8), azar(26, 48), .9);
      let t = 0; EF.push({ capa: 1, y: Y + 40, act(dt) { t += dt; if (t >= .9) { chispas(c.el, X, Y, 30, 210, 50); return false; } return true; }, pinta() { g.globalAlpha = .82; pintaMole(c.el, X, Y + 14, 0, 1.35, t / .9); g.globalAlpha = 1; } });
      vis(2.4, 0, p => { g.strokeStyle = `rgba(10,8,6,${.6 * (1 - p)})`; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const b = i * TAU / 9 + .3; g.beginPath(); g.moveTo(X + Math.cos(b) * 30, Y + Math.sin(b) * 20); g.lineTo(X + Math.cos(b + .12) * R * .7, Y + Math.sin(b + .12) * R * .5); g.lineTo(X + Math.cos(b - .05) * R * 1.15, Y + Math.sin(b - .05) * R * .85); g.stroke(); } }); }); }); },
  meteoros(c) { const a = apunta(), { x, y } = P; for (let i = 0; i < c.cant; i++) {
    const b = a + azar(-.8, .8), d = 60 + (c.rango - 60) * Math.sqrt(Math.random()), mx0 = lim(x + Math.cos(b) * d, 30, MW - 30), my0 = lim(y + Math.sin(b) * d, 40, MH - 30), R = 58, D = .65;
    luego(i * 1.5 / c.cant, () => { let mx = mx0, my = my0;
      // Uno de cada tres busca a un enemigo que esté dentro del área
      if (i % 3 === 1) { const cerca = E.filter(e => !e.muerto && Math.hypot(e.x - x, e.y - y) < c.rango + 60 && difAng(a, Math.atan2(e.y - y, e.x - x)) < 1.1); if (cerca.length) { const q = cerca[Math.floor(Math.random() * cerca.length)]; mx = q.x + azar(-18, 18); my = q.y + azar(-14, 14); } }
      vis(D, 0, p => { g.fillStyle = rgba(c.el, 'base', .1 + .2 * p); g.beginPath(); g.arc(mx, my, R, 0, TAU); g.fill(); g.strokeStyle = rgba(c.el, 'luz', .5 + .4 * p); g.lineWidth = 2; g.stroke(); g.fillStyle = `rgba(0,0,0,${.45 * p})`; g.beginPath(); g.ellipse(mx, my, 24 * p, 13 * p, 0, 0, TAU); g.fill(); });
      vis(D, 2, p => { const q = p * p, fx = mx + 170 * (1 - q), fy = my - 12 - 520 * (1 - q); g.lineCap = 'round'; for (const [w, tono, al, l] of [[30, 'osc', .3, 1], [18, 'base', .5, .75], [8, 'luz', .6, .5]]) { g.strokeStyle = rgba(c.el, tono, al); g.lineWidth = w; g.beginPath(); g.moveTo(fx + 40 * l, fy - 122 * l); g.lineTo(fx, fy); g.stroke(); } g.lineCap = 'butt'; pintaBola(c.el, fx, fy, 20, T * 5); });
      luego(D, () => { enArea(mx, my, R, e => golpear(e, c)); sacudir(3); onda(c.el, mx, my, R * 1.15, .4); chispas(c.el, mx, my, 16, 170); for (let k = 0; k < 5; k++) pieza(c.el, mx + azar(-30, 30), my + azar(-18, 18), azar(18, 34), .6);
        vis(3, 0, p => { g.fillStyle = `rgba(12,9,6,${.45 * (1 - p)})`; g.beginPath(); g.ellipse(mx, my, R * .8, R * .55, 0, 0, TAU); g.fill(); }); }); }); } },
  puas(c) { const a0 = apunta(), { x, y } = P; P.mira = a0;
    for (const d of abanico(c.cant, .3)) { const a = a0 + d, dio = new Set();
      vis(.9, 0, p => { const q = Math.min(1, p * 4) * c.rango; g.lineCap = 'round'; for (const [w, tono, al] of [[12, 'osc', .5], [3, 'base', .7]]) { g.strokeStyle = rgba(c.el, tono, al * (1 - p)); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); } g.lineCap = 'butt'; });
      for (let i = 1; i <= 11; i++) luego(.035 * i, () => { const l = i * c.rango / 11, sx = x + Math.cos(a) * l + azar(-4, 4), sy = y + Math.sin(a) * l + azar(-4, 4); enArea(sx, sy, 26, e => { if (!dio.has(e)) { dio.add(e); golpear(e, c); } }); pieza(c.el, sx, sy, azar(38, 54), .75); chispas(c.el, sx, sy, 3, 60); }); } },
  muro(c) { for (let k = 0; k < c.cant; k++) luego(k * .45, () => {
    const a = apunta(), cx = Math.cos(a), sy = Math.sin(a), dio = new Set(), partes = abanico(7, 25).map((o, i) => ({ o, i, h: c.el === 'fuego' ? azar(48, 64) : azar(50, 57), s: Math.random() })); let x = P.x + cx * 34, y = P.y + sy * 34, d = 0; P.mira = a;
    const w = { act(dt) { const v = 270 * S.proy * dt; x += cx * v; y += sy * v; d += v; for (const e of [...E]) { if (dio.has(e) || e.muerto) continue; const px = e.x - x, py = e.y - y; if (Math.abs(-px * sy + py * cx) < 88 + e.r * .5 && Math.abs(px * cx + py * sy) < e.r + 14) { dio.add(e); golpear(e, c); } } if (Math.random() < .7) { const o = azar(-85, 85); chispas(c.el, x - sy * o, y + cx * o, 2, 50, 2); } if (d >= c.rango) partes.forEach(q => chispas(c.el, x - sy * q.o, y + cx * q.o, 5, 110, 24)); return d < c.rango; } };
    EF.push({ capa: -1, act: w.act }); 
    partes.forEach(q => EF.push({ capa: 1, get y() { return y + cx * q.o; }, act: () => d < c.rango, pinta() { const s = Math.min(1, d / 30, (c.rango - d) / 30 + .1); const px = x - sy * q.o, py = y + cx * q.o; if (c.el === 'fuego') pintaPieza(c.el, px, py, q.h * s, 1, q.s); else pintaBloque(c.el, px, py, a, 13, 17, q.h * s, q.i); } })); sacudir(2);
  }); },
  salto(c) { const p = puntoRaton(c.rango); let q = null, m = 70; for (const e of E) { const d = dist(e, p); if (d < m && dist(e, P) < c.rango + 40) { m = d; q = e; } }
    const f = q ?? p, a = Math.atan2(f.y - P.y, f.x - P.x), l = Math.max(0, dist(P, f) - (q ? q.r + 22 : 0));
    P.mira = a; P.inv = Math.max(P.inv, .32); P.salto = { t: .28, tot: .28, vx: Math.cos(a) * l / .28, vy: Math.sin(a) * l / .28, el: c.el, fn() { const { x, y } = P; enArea(x, y, 105, e => golpear(e, c, { aire: 1 })); sacudir(6); onda(c.el, x, y, 115); chispas(c.el, x, y, 22, 190); for (let i = 0; i < 12; i++) pieza(c.el, x + Math.cos(i * TAU / 12) * 82, y + Math.sin(i * TAU / 12) * 62, azar(24, 38), .6); } }; },
  esquirlas(c) { const a = apunta(); for (const d of abanico(c.cant, .17)) disparar({ a: a + d, v: 640, r: 11, c, rango: c.rango, tipo: 'esquirla' }); },
  rafaga(c) { for (let k = 0; k < c.cant; k++) luego(k * .1, () => { if (P.hp <= 0) return; const a = apunta(); P.mira = a; disparar({ a: a + azar(-.03, .03), v: 600, r: 11, c, rango: c.rango, tipo: 'bola' }); }); },
  latigo(c) { for (let k = 0; k < c.cant; k++) luego(k * .26, () => {
    const a = apunta(), s = k % 2 ? -1 : 1, D = .22, A = 1.05, dio = new Set(); let t = 0; P.mira = a;
    const ang = u => a + s * A * (2 * Math.min(1, u) - 1);
    EF.push({ capa: 2, act(dt) { t += dt; const u = t / D; for (const e of [...E]) { const d = dist(e, P), b = Math.atan2(e.y - P.y, e.x - P.x), dif = Math.atan2(Math.sin(b - a), Math.cos(b - a)) * s, m = e.r / Math.max(d, 20); if (!dio.has(e) && !e.muerto && d < c.rango + e.r && Math.abs(dif) < A + m && dif < A * (2 * u - 1) + m) { dio.add(e); golpear(e, c); } }
      const p = ang(u); if (u < 1) chispas(c.el, P.x + Math.cos(p) * c.rango, P.y + Math.sin(p) * c.rango, 2, 60, 8); return u < 1.35; },
      pinta() { const u = t / D, al = u > 1 ? 1 - (u - 1) / .35 : 1; g.save(); g.globalAlpha = al;
        g.fillStyle = rgba(c.el, 'base', .16); g.beginPath(); g.moveTo(P.x, P.y - 14); g.arc(P.x, P.y - 14, c.rango * .95, ang(u - .45), ang(u), s < 0); g.fill();
        for (let n = 0; n <= 24; n++) { const f = n / 24, b = ang(Math.max(0, u - .32 * f * f)), l = 16 + (c.rango - 16) * f; pintaBola(c.el, P.x + Math.cos(b) * l, P.y - 26 + 14 * f + Math.sin(b) * l, 8.5 - 4 * f + (n === 24 ? 4 : 0), n); } g.restore(); } });
  }); },
  paredes(c) { for (let k = 0; k < c.cant; k++) luego(k * .7, () => {
    const a = apunta(), cx = Math.cos(a), sy = Math.sin(a), X = P.x + cx * 40, Y = P.y + sy * 40, LARGO = c.rango - 40, AN = 125, D = .34; let t = 0, cerro = false; P.mira = a;
    const sep = () => 28 + (AN - 28) * (1 - Math.min(1, t / D) ** 2), s = () => Math.min(1, t / .08, (D + .55 - t) / .15);
    const local = e => [(e.x - X) * cx + (e.y - Y) * sy, -(e.x - X) * sy + (e.y - Y) * cx], dentro = (e, w) => { const [u, v] = local(e); return u > -e.r && u < LARGO + e.r && Math.abs(v) < w + e.r; };
    const presos = new Set(E.filter(e => dentro(e, AN)));
    EF.push({ capa: -1, act(dt) { t += dt; if (t < D) for (const e of presos) { if (e.muerto || e.d.jefe || !e.d.vel) continue; const v = local(e)[1], w = Math.max(6, sep() - e.r - 6); if (Math.abs(v) > w) { const q = Math.sign(v) * w - v; e.x -= sy * q; e.y += cx * q; } }
      if (!cerro && t >= D) { cerro = true; sacudir(4); for (const e of [...E]) if (presos.has(e) || dentro(e, 30)) golpear(e, c); for (let n = 0; n < 7; n++) chispas(c.el, X + cx * LARGO * n / 6, Y + sy * LARGO * n / 6, 4, 120, 14); } return t < D + .55; } });
    for (const lado of [-1, 1]) for (let n = 0; n < 8; n++) { const u = (n + .5) * LARGO / 8, h = azar(36, 43), z = Math.random(), px = () => X + cx * u - sy * sep() * lado, py = () => Y + sy * u + cx * sep() * lado;
      EF.push({ capa: 1, get y() { return py(); }, act: () => t < D + .55, pinta() { if (c.el === 'fuego') pintaPieza(c.el, px(), py(), h * s(), 1, z); else pintaBloque(c.el, px(), py(), a + PI / 2, LARGO / 16, 9, h * s(), n); } }); }
  }); },
  cruz(c) {
    const m = puntoRaton(c.rango), a = Math.atan2(m.y - P.y, m.x - P.x), l = Math.max(110, dist(m, P)), ca = Math.cos(a), sa = Math.sin(a), X = P.x + ca * l, Y = P.y + sa * l, SALE = .2, SUELTA = .3, FIN = .58; P.mira = a;
    for (const s of [-1, 1]) {
      // Curva que se abre hacia un lado, cruza el centro justo en (X, Y) y remata al otro
      const x0 = P.x, y0 = P.y, ancho = 60 + l * .28, punto = (u, onda = 0) => { const lar = u * (1 - u) * l + u * u * 1.42 * l, lat = s * (2 * u * (1 - u) * ancho - u * u * ancho * .636) + onda; return [x0 + ca * lar - sa * lat, y0 + sa * lar + ca * lat]; };
      const dio = new Set(), semilla = azar(0, 9); let t = 0, trono = false;
      const cabeza = () => { const p = Math.min(1, t / SALE); return p * p * (3 - 2 * p); }, cola = () => t < SUELTA ? 0 : ((t - SUELTA) / .22) ** 1.5;
      EF.push({ capa: 1, y: Math.max(y0, punto(1)[1], punto(.4)[1]), act(dt) { t += dt; const u = cabeza();
          if (t < SALE + .05) for (const e of [...E]) { if (dio.has(e) || e.muerto) continue; for (let v = .06; v <= u; v += .05) { const q = punto(v); if (Math.hypot(e.x - q[0], e.y - q[1]) < 17 + e.r) { dio.add(e); golpear(e, c, { mult: .42 }); break; } } }
          const q = punto(u); if (u < 1) chispas(c.el, q[0], q[1], 3, 90, 20); else if (!trono) { trono = true; sacudir(3); chispas(c.el, q[0], q[1], 14, 210, 20); } if (t > SUELTA) { const w = punto(Math.min(1, cola() + .05)); chispas(c.el, w[0], w[1], 2, 45, 20); }
          return cola() < 1; },
        pinta() { const u = cabeza(), v0 = Math.min(cola(), u), N = 34, viva = Math.max(0, 1 - t / .34), pts = [];
          for (let i = 0; i <= N; i++) { const v = v0 + (u - v0) * i / N, q = punto(v, Math.sin(v * 11 - t * 30 + semilla) * (5 + 20 * viva) * v); pts.push([q[0], q[1] - 26 + 14 * v, v]); }
          const largo = v => (1 - v * .82), cinta = (w, tono, al) => { g.fillStyle = rgba(c.el, tono, al); g.beginPath(); const lado = []; for (let i = 0; i <= N; i++) { const p = pts[i], q = pts[Math.min(N, i + 1)], r = pts[Math.max(0, i - 1)], b = Math.atan2(q[1] - r[1], q[0] - r[0]), z = w * largo(p[2]) * (1 + .22 * Math.sin(i * 1.9 + T * 26)); g.lineTo(p[0] - Math.sin(b) * z, p[1] + Math.cos(b) * z); lado.push([p[0] + Math.sin(b) * z, p[1] - Math.cos(b) * z]); } lado.reverse().forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); };
          g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 8; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1] + 26 - 14 * p[2] + 3)); g.stroke();
          cinta(19, 'osc', .3); cinta(12, 'osc', .75); cinta(8.5, 'base', 1);
          if (c.el === 'fuego') for (let i = 2; i < N; i += 2) { const p = pts[i], h = (20 - 11 * p[2]) * (.7 + .5 * Math.sin(T * 21 + i * 2.3) ** 2); g.fillStyle = rgba('fuego', 'base', .85); g.beginPath(); g.moveTo(p[0] - 6, p[1] - 2); g.quadraticCurveTo(p[0] - 5, p[1] - h * .6, p[0] + Math.sin(T * 13 + i) * 5, p[1] - h); g.quadraticCurveTo(p[0] + 6, p[1] - h * .5, p[0] + 6, p[1] - 2); g.fill(); }
          cinta(3.6, 'luz', 1); } });
    }
    vis(FIN, 0, p => { if (p < .3) return; g.fillStyle = rgba(c.el, 'base', .22 * p); g.beginPath(); g.arc(X, Y, c.radio * p, 0, TAU); g.fill(); g.strokeStyle = rgba(c.el, 'luz', .6); g.lineWidth = 2; g.beginPath(); g.arc(X, Y, c.radio, 0, TAU); g.stroke(); });
    for (let k = 0; k < c.cant; k++) luego(FIN + k * .3, () => { enArea(X, Y, c.radio, e => golpear(e, c)); sacudir(5); onda(c.el, X, Y, c.radio * 1.05, .4); chispas(c.el, X, Y, 22, 220, 16); for (let i = 0; i < 9; i++) pieza(c.el, X + Math.cos(i * TAU / 9) * c.radio * (i % 2 ? .75 : .35), Y + Math.sin(i * TAU / 9) * c.radio * (i % 2 ? .6 : .3), azar(28, 46), .55); });
  },
  roca(c) { const a0 = apunta(); for (const da of abanico(c.cant, .35)) { const a = a0 + da, dio = new Set(); let x = P.x + Math.cos(a) * 24, y = P.y + Math.sin(a) * 24, d = 0;
    EF.push({ capa: 1, get y() { return y; }, act(dt) { const v = 330 * S.proy * dt; x += Math.cos(a) * v; y += Math.sin(a) * v; d += v; enArea(x, y, 28, e => { if (!dio.has(e)) { dio.add(e); golpear(e, c); sacudir(2); } }); if (Math.random() < .7) chispas(c.el, x, y, 2, 45, 3);
      if (d >= c.rango) { chispas(c.el, x, y, 18, 170, 20); onda(c.el, x, y, 50, .3); return false; } return true; },
      pinta() { const h = 26 + Math.abs(Math.sin(d / 38)) * 6; sombra(x, y, 28); pintaBola(c.el, x, y - h, 27, d / 27); } }); } },
  copia(c) { const d = direccion(), a = d ?? apunta(); COP.push({ x: P.x, y: P.y, t: 3, c, fila: filaDe(P.mira) }); chispas(c.el, P.x, P.y, 12, 120); P.mira = a; P.inv = Math.max(P.inv, .28); P.salto = { t: .24, tot: .24, vx: Math.cos(a) * c.rango / .24, vy: Math.sin(a) * c.rango / .24, el: c.el, alto: 0, fn() { } }; },
  alfombra(c) { const p = puntoRaton(c.rango), a = Math.atan2(p.y - P.y, p.x - P.x), l = Math.max(120, dist(p, P)); P.mira = a; P.inv = Math.max(P.inv, .28); let n = 0;
    P.salto = { t: .22, tot: .22, vx: Math.cos(a) * l / .22, vy: Math.sin(a) * l / .22, el: c.el, alto: 0, fn() { onda(c.el, P.x, P.y, 45, .3); }, paso() { RAS.push({ x: P.x, y: P.y, t: 0, dur: 4, pila: .8, c }); if (n++ % 2 === 0) for (const o of [-14, 12]) pieza(c.el, P.x - Math.sin(a) * o + azar(-5, 5), P.y + Math.cos(a) * o + azar(-5, 5), azar(18, 30), 4); } }; },
  tunel(c) { P.tunel = { t: 1.5, edad: 0, c, i: c.i, x: P.x, y: P.y, ux: P.x, uy: P.y }; P.inv = Math.max(P.inv, .1); chispas(c.el, P.x, P.y, 18, 130, 4); sacudir(2); },
  quiebre(c) { for (let k = 0; k < c.cant; k++) luego(k * .5, () => { const { x, y } = P, dio = new Set(); let r = 10; sacudir(5); chispas(c.el, x, y, 20, 240);
    EF.push({ capa: 0, act(dt) { r += 900 * dt; for (const e of [...E]) if (!dio.has(e) && !e.muerto && Math.hypot(e.x - x, e.y - y) < Math.min(r, c.rango) + e.r) { dio.add(e); quebrar(e, c); } return r < c.rango; },
      pinta() { for (const [w, tono, al, dr] of [[30, 'osc', .3, -14], [14, 'base', .75, -4], [4, 'luz', 1, 4]]) { g.strokeStyle = rgba(c.el, tono, al * (1.15 - r / c.rango)); g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(2, r + dr), 0, TAU); g.stroke(); } } });
    for (let n = 0; n < 26; n++) { const b = n * TAU * .618, f = Math.sqrt((n + 1) / 26); luego(f * c.rango / 900, () => pieza(c.el, x + Math.cos(b) * f * c.rango * .95, y + Math.sin(b) * f * c.rango * .95, azar(16, 30), .5)); } }); },
  bola(c) { const a = apunta(); P.bola = { x: P.x + Math.cos(a) * 30, y: P.y + Math.sin(a) * 30, a, d: 0, tic: 0, c, i: c.i }; },
  grieta(c) { const a0 = apunta(), { x, y } = P; P.mira = a0; for (const da of abanico(c.cant, .4)) { const a = a0 + da, dio = new Set(), N = 20, pts = Array.from({ length: N + 1 }, (_, n) => { const l = 18 + n * (c.rango - 18) / N, o = n ? azar(-15, 15) : 0; return [x + Math.cos(a) * l - Math.sin(a) * o, y + Math.sin(a) * l + Math.cos(a) * o]; });
    vis(1.9, 0, p => { const seg = p * 1.9, n = Math.min(N, Math.floor(seg / .4 * N)), abre = lim((seg - .3) / .15, .22, 1) * (p > .75 ? (1 - p) * 4 : 1); if (n < 1) return;
      for (const [w, color] of [[27, rgba(c.el, 'osc', .85)], [19, '#0a0604'], [6, rgba(c.el, 'base', .5)]]) { g.fillStyle = color; g.beginPath(); const bor = (i, s) => { const q = pts[i], f = Math.sin(PI * (i + .6) / (n + 1.2)) * w * abre * (.75 + .25 * Math.sin(i * 7)); return [q[0] - Math.sin(a) * f * s, q[1] + Math.cos(a) * f * s]; }; for (let i = 0; i <= n; i++) g.lineTo(...bor(i, 1)); for (let i = n; i >= 0; i--) g.lineTo(...bor(i, -1)); g.closePath(); g.fill(); } });
    sacudir(3); pts.forEach(([px, py], n) => luego(.35 + n * .018, () => { if (n % 4 === 0) sacudir(5); enArea(px, py, 48, e => { if (!dio.has(e)) { dio.add(e); golpear(e, c); } }); chispas(c.el, px, py, 5, 150, 4); if (n) for (const s of [-1, 1]) pieza(c.el, px - Math.sin(a) * s * azar(20, 32), py + Math.cos(a) * s * azar(20, 32), azar(30, 52), 1); })); } },
  // Rocktopus: se planta donde estaba el mago y ahí se queda. Abre ocho tentáculos por la tierra que pegan (1/3 del daño) y ralentizan 60%; tras 1 s se cierra, arrastra al centro a los que sigan dentro y los aplasta (2/3).
  // A los jefes y a los que no caminan les pega, pero no los mueve. Con más ondas se abre y se cierra de nuevo en el mismo lugar.
  erupcion(c) { const { x, y } = P, R = c.rango, N = 8, ABRE = .35, CIERRA = ABRE + 1, JUNTA = CIERRA + .2, FIN = JUNTA + .6, movible = e => !e.d.jefe && e.d.vel;
    for (let k = 0; k < c.cant; k++) luego(k * (JUNTA + .35), () => { const a0 = azar(0, TAU), fase = azar(0, TAU), dentro = new Set(), previo = new Set(); let t = 0, paso = 0, tira = [];
      const jala = () => { const q = lim((t - CIERRA) / (JUNTA - CIERRA), 0, 1) ** 2; for (const [e, ex, ey] of tira) if (!e.muerto && !e.oculto) { const d = Math.hypot(ex - x, ey - y) || 1, m = Math.min(d, 16) / d; e.x = x + (ex - x) * (1 - q + q * m); e.y = y + (ey - y) * (1 - q + q * m); } };
      EF.push({ get capa() { return t < CIERRA ? 0 : 1; }, y, act(dt) { t += dt;
        if (paso === 0 && t >= ABRE) { paso = 1; sacudir(3); enArea(x, y, R, e => { golpear(e, c, { mult: 1 / 3, fuerza: Math.min(c.fuerza, .5) }); if (!e.muerto) frenar(e, .4, CIERRA - ABRE + .1); }); }
        if (paso === 1 && t >= CIERRA) { paso = 2; enArea(x, y, R, e => dentro.add(e)); for (const e of dentro) if (movible(e)) { if (e.aturdido > 0) previo.add(e); controlar(e, 'aturdido', JUNTA - CIERRA + .5, c.clave); e.kx = e.ky = 0; tira.push([e, e.x, e.y]); } }
        if (paso === 2) jala();
        if (paso === 2 && t >= JUNTA) { paso = 3; for (const e of dentro) if (!e.muerto) { const s = e.aturdido; if (movible(e) && !previo.has(e)) e.aturdido = 0; golpear(e, c, { mult: 2 / 3 }); e.aturdido = Math.max(e.aturdido, s); } sacudir(6); chispas(c.el, x, y, 22, 130); for (let i = 0; i < 6; i++) pieza(c.el, x + Math.cos(a0 + i * TAU / 6) * 46, y + Math.sin(a0 + i * TAU / 6) * 34, azar(30, 46), .7); }
        return t < FIN; },
      pinta() { const sale = Math.min(1, t / ABRE), abre = 1 - (1 - sale) ** 2, q = lim((t - CIERRA) / (JUNTA - CIERRA), 0, 1) ** 2, hunde = lim((t - JUNTA - .1) / (FIN - JUNTA - .1), 0, 1), vivo = 1 - hunde, espera = lim((t - ABRE) / (CIERRA - ABRE), 0, 1), tent = [];
        if (t < JUNTA) { g.fillStyle = rgba(c.el, 'osc', .2 * abre); g.beginPath(); g.arc(x, y, R * abre * (1 - q), 0, TAU); g.fill(); g.strokeStyle = rgba(c.el, 'base', (.45 + .45 * espera) * (1 - q)); g.lineWidth = 3; g.stroke(); }
        const L = R * (.08 + .9 * abre) * (1 - .72 * q) * (1 - .5 * hunde), alto = (10 + 58 * q) * abre * vivo;
        for (let i = 0; i < N; i++) { const a = a0 + i * TAU / N + .5 * q, pts = []; for (let j = 0; j <= 22; j++) { const u = j / 22, r = L * u, bal = Math.sin(t * 6 + fase + i * 1.3 + u * 6) * 11 * u * abre * (1 - q) * vivo; pts.push([x + Math.cos(a) * r - Math.sin(a) * bal, y + Math.sin(a) * r + Math.cos(a) * bal, alto * (q ? Math.sin(PI * (.15 + .7 * u)) : u ** 4), 16 * (1 - .52 * u) * (.35 + .65 * vivo) * (.4 + .6 * abre)]); } tent.push(pts); }
        tent.sort((A, B) => A[22][1] - B[22][1]);
        g.fillStyle = `rgba(0,0,0,${.28 * vivo})`; for (const pts of tent) for (const [px, py, , w] of pts) { g.beginPath(); g.ellipse(px, py + 3, w * .8, w * .35, 0, 0, TAU); g.fill(); }
        g.globalAlpha = Math.min(1, vivo * 3);
        for (const pts of tent) { for (const [px, py, z, w] of pts) { g.fillStyle = rgba(c.el, 'osc', 1); g.beginPath(); g.arc(px, py - z - w * .5, w, 0, TAU); g.fill(); } for (const [px, py, z, w] of pts) { g.fillStyle = rgba(c.el, 'base', .95); g.beginPath(); g.arc(px - w * .2, py - z - w * .7, w * .66, 0, TAU); g.fill(); }
          const [px, py, z, w] = pts[22]; g.fillStyle = rgba(c.el, 'luz', .55); g.beginPath(); g.arc(px - 2, py - z - w * .9, w * .4, 0, TAU); g.fill(); }
        g.globalAlpha = 1; } }); }); }
};
// Pega según lo cargado que esté el enemigo; si estaba al tope, revienta y salpica
function quebrar(e, c) {
  const el = c.el, tope = el === 'hielo' ? e.hielo > 0 : el === 'tierra' ? e.aire > 0 : false, s = tope ? 1 : el === 'hielo' ? .6 * Math.min(1, e.frio / REGLAS.frioTope) : el === 'fuego' ? Math.min(1, (e.quema?.n ?? 0) / REGLAS.brasasTope) : e.aturdido > 0 ? .6 : 0, { x, y } = e;
  golpear(e, c, { mult: 1 + .3 * s, pila: el === 'fuego' && e.quema?.n >= 1 ? topeCargas() : undefined });
  if (!tope) return;
  e.hielo = 0; onda(el, x, y, 85, .3); chispas(el, x, y, 18, 230, 24); enArea(x, y, 85, o => { if (o !== e) { M.cond += c.dano * .35 * S.dano; danar(o, c.dano * .35 * S.dano, c.clave, el, { chico: true }); } });
}
const radioBola = b => 20 + 44 * Math.min(1, b.d / b.c.rango);
function reventarBola() { const b = P.bola, { x, y, c } = b, f = Math.min(1, b.d / c.rango), R = radioBola(b) * 1.9 + 30; P.bola = null; for (let k = 0; k < c.cant; k++) luego(k * .35, () => { enArea(x, y, R, e => golpear(e, c, { mult: .6 + .7 * f })); sacudir(7); onda(c.el, x, y, R * 1.05, .5); chispas(c.el, x, y, 34, 280, 20); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, q = i % 2 ? .82 : .45; pieza(c.el, x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, azar(28, 50), .65); } }); }
function moverNuevas(dt) {
  if (P.bola) { const b = P.bola, v = 125 * S.proy * dt; b.x += Math.cos(b.a) * v; b.y += Math.sin(b.a) * v; b.d += v; b.tic -= dt; if (b.tic <= 0) { b.tic = .4; enArea(b.x, b.y, radioBola(b), e => golpear(e, { ...b.c, dano: b.c.dano * .2, fuerza: 0 }, { pila: .6 })); } if (Math.random() < .7) chispas(b.c.el, b.x + azar(-20, 20), b.y, 1, 40, 14); if (b.d >= b.c.rango) reventarBola(); }
  if (P.tunel) { const k = P.tunel; k.t -= dt; k.edad += dt; P.inv = Math.max(P.inv, .05);
    if (Math.hypot(P.x - k.ux, P.y - k.uy) > 13) { const x = k.ux, y = k.uy, el = k.c.el, h = azar(.8, 1.2); k.ux = P.x; k.uy = P.y; chispas(el, P.x, P.y, 2, 55, 3); vis(1.6, 0, p => { g.fillStyle = rgba(el, 'osc', .75 * (1 - p)); g.beginPath(); g.ellipse(x, y, 17 * h, 9 * h, 0, 0, TAU); g.fill(); g.fillStyle = rgba(el, 'base', .5 * (1 - p)); g.beginPath(); g.ellipse(x - 3, y - 3, 9 * h, 4 * h, 0, 0, TAU); g.fill(); }); }
    if (k.t <= 0) salir(); }
  COP = COP.filter(k => { k.t -= dt; if (k.t > 0) return true; const { x, y, c } = k, R = c.radio; enArea(x, y, R, e => golpear(e, c)); sacudir(5); onda(c.el, x, y, R * 1.05, .45); chispas(c.el, x, y, 26, 230, 24); for (let i = 0; i < 12; i++) pieza(c.el, x + Math.cos(i * TAU / 12) * R * (i % 2 ? .8 : .45), y + Math.sin(i * TAU / 12) * R * (i % 2 ? .8 : .45), azar(24, 42), .6); return false; });
}
function salir() { const { c } = P.tunel, { x, y } = P, R = c.radio; P.tunel = null; P.inv = Math.max(P.inv, .3); P.salto = { t: .2, tot: .2, vx: 0, vy: 0, el: c.el, alto: 34, fn() { } };
  enArea(x, y, R, e => golpear(e, c)); sacudir(6); onda(c.el, x, y, R * 1.05, .4); chispas(c.el, x, y, 26, 230, 4); for (let i = 0; i < 14; i++) { const f = i % 2 ? .85 : .5; pieza(c.el, x + Math.cos(i * TAU / 14) * R * f, y + Math.sin(i * TAU / 14) * R * f, i % 2 ? azar(44, 60) : azar(28, 40), .65); } }
function detonar() { const { x, y, c } = P.estrella; P.estrella = null; for (let k = 0; k < c.cant; k++) luego(k * .4, () => { enArea(x, y, c.rango, e => golpear(e, c)); sacudir(6); onda(c.el, x, y, c.rango * 1.05, .55); chispas(c.el, x, y, 30, 260); for (let i = 0; i < 18; i++) { const b = i * TAU / 18, f = i % 2 ? .85 : .5; pieza(c.el, x + Math.cos(b) * c.rango * f, y + Math.sin(b) * c.rango * f, azar(28, 48), .7); } }); }
function novaCarga() { const { c, n } = P.carga; P.carga = null; P.buffs = P.buffs.filter(b => b.id !== 'carga'); const lleno = n >= 10, mult = lleno ? 1.3 : .3 + .07 * n, fuerza = lleno ? 1.3 : c.fuerza;
  for (let k = 0; k < c.cant; k++) luego(k * .4, () => { const { x, y } = P; enArea(x, y, c.rango, e => golpear(e, c, { esNova: true, mult, fuerza, empuje: { x, y, d: 45 } })); sacudir(6); onda(c.el, x, y, c.rango * 1.05, .55); chispas(c.el, x, y, 30, 260); for (let r = 1; r <= 3; r++) luego(r * .06, () => { for (let i = 0; i < 6 + r * 4; i++) { const b = i * TAU / (6 + r * 4); pieza(c.el, x + Math.cos(b) * c.rango * r / 3.3, y + Math.sin(b) * c.rango * r / 3.3, azar(26, 42), .5); } }); }); }
function disparar(o) { PR.push({ x: P.x, y: P.y, dio: new Set(), rec: 0, ...o }); }

function lanzar(i) {
  if (P.hp <= 0) return; if (kit()[i].forma === 'vacia') { decir('Tecla vacía: busca una habilidad en los cofres'); return; } if (gcd > 0 || P.casteo || P.salto) { P.buf = { i, t: .3 }; return; }
  const c = calc(i), s = SL[i], anim = () => { gcd = S.pausa; P.animCast = .34; P.mira = apunta(); };
  if (P.estrella?.i === i) { anim(); detonar(); return; }
  if (P.tunel) { const suya = P.tunel.i === i; salir(); if (suya) { gcd = S.pausa; return; } P.buf = { i, t: .4 }; return; }
  if (P.bola?.i === i) { anim(); reventarBola(); return; }
  if (P.carga?.i === i) { if (!P.carga.n) decir('Pega al menos una vez para cargar la nova'); else { anim(); novaCarga(); } return; }
  if (!opc.sinCd) { if (s.n <= 0) return; s.n--; if (s.cd <= 0) s.cd = s.tot = c.cd * S.cd; }
  anim(); P.ultTecla = i; mh(c.clave).lanz++; { const hr = mr(c.clave); if (hr) hr.lanz++; } anotarLanzamiento(c); HACER[c.forma](c);
}
function ulti() { if (!tieneUlti()) { decir('La ulti aún está sellada. ' + comoUlti()); return; } if (P.hp <= 0 || P.ultiCd > 0 && !opc.sinCd) return; M.ultis++; P.ulti = { el: mago, t: modo === 'aventura' ? duraUlti() : REGLAS.ultiDura }; P.ultiCd = REGLAS.ultiCd * S.cd; P.animCast = .4; onda(mago, P.x, P.y, 150, .6); chispas(mago, P.x, P.y, 34, 240); sacudir(4); if (conPiedra()) darEscudo(P.max * REGLAS.ultiTierra.inicio / REGLAS.ultiTierra.doble); ultiMaestria(); }
function voltereta() {
  if (P.volCd > 0 || P.vol > 0 || P.hp <= 0 || P.salto || P.tunel || P.clavado > 0) return; M.volteretas++;
  const d = direccion(), a = d ?? apunta(); Object.assign(P, { casteo: null, vx: Math.cos(a), vy: Math.sin(a), vol: .26, inv: .32, volCd: 1.1 * S.cd, mira: a }); }
function direccion() { const x = (teclas.d ? 1 : 0) - (teclas.a ? 1 : 0), y = (teclas.s ? 1 : 0) - (teclas.w ? 1 : 0); return x || y ? Math.atan2(y, x) : null; }

/* ---------- Enemigos ---------- */
let ORIGEN = 'Otro', NOM = null, ATACA = null; // ATACA: el enemigo que está actuando.
// de qué ataque viene el daño, para el registro
function avisar(e, a) { AV.push({ nom: NOM ?? e.d?.nombre ?? 'Otro', t: -(a.esp || 0), dur: .8, x: e.x, y: e.y, de: e, ...a }); }
// Avance de la pose de carga (0 a 1). Ogchained en el juego normal levanta el garrote en el primer tramo y lo sostiene hasta el golpe.
const avanceCarga = e => { const p = 1 - e.prep / e.prepT; return e.t === 'ogro' && !TUT && !e.forma ? Math.min(1, p / .45) : p; };
function preparar(e, t, cd) { e.prep = e.prepT = t; e.cd = cd * azar(.9, 1.2); }
let B = P; // a quién miran y apuntan: tú o tu copia
const IA = {
  zombi(e, d, a) { if (d < 74 && e.cd <= 0) { preparar(e, .85, 2.3); avisar(e, { k: 'cono', a, len: 92, med: .75, dano: 15, dur: .85 }); } return d > 54 ? 1 : 0; },
  esqueleto(e, d, a) { if (d < 82 && e.cd <= 0) { preparar(e, .6, 1.9); avisar(e, { k: 'cono', a, len: 98, med: .6, dano: 11, dur: .6 }); } return d > 58 ? 1 : 0; },
  orco(e, d, a) { if (d < 110 && e.cd <= 0) { preparar(e, .85, 2.6); avisar(e, { k: 'cono', a, len: 128, med: .85, dano: 20, dur: .85 }); } return d > 66 ? 1 : 0; },
  arquero(e, d, a) { if (d < 470 && e.cd <= 0) { preparar(e, .9, 2.8); avisar(e, { k: 'linea', a, len: 520, an: 20, dano: 12, dur: .9, flecha: true }); } return d < 240 ? -1 : d > 350 ? 1 : 0; },
  chaman(e, d) { if (d < 520 && e.cd <= 0) { preparar(e, 1.25, 3.4); avisar(e, { k: 'circulo', x: B.x, y: B.y, r: 74, dano: 16, dur: 1.15, magia: true }); avisar(e, { k: 'circulo', x: B.x + azar(-130, 130), y: B.y + azar(-130, 130), r: 74, dano: 16, dur: 1.15, esp: .2, magia: true }); } return d < 140 ? -1 : d > 410 ? 1 : 0; },
  caballero(e, d, a) { if (d < 450 && e.cd <= 0) { if (d < 170) { preparar(e, 1.05, 3.2); avisar(e, { k: 'circulo', r: 150, dano: 26, dur: 1.05 }); } else { preparar(e, 1, 3.8); avisar(e, { k: 'linea', a, len: 540, an: 76, dano: 0, dur: 1, embiste: .45 }); } } return d > 100 ? 1 : 0; },
  capitan(e, d, a) { if (d < 430 && e.cd <= 0) { if (d < 165) { preparar(e, 1.3, 3); avisar(e, { k: 'cono', a, len: 180, med: .8, dano: 18, dur: .8 }); avisar(e, { k: 'circulo', r: 135, dano: 20, dur: .75, esp: .6 }); } else { preparar(e, 1.35, 3.4); for (let i = 0; i < 4; i++) avisar(e, { k: 'circulo', x: e.x + Math.cos(a) * (95 + i * 95), y: e.y + Math.sin(a) * (95 + i * 95), r: 62, dano: 18, dur: .7, esp: i * .2 }); } } return d > 95 ? 1 : 0; },
  nigromante(e, d, a) { if (d < 620 && e.cd <= 0) { if (Math.random() < .5) { preparar(e, 1.8, 3.4); for (let i = 0; i < 5; i++) avisar(e, { k: 'circulo', x: B.x + (i ? azar(-150, 150) : 0), y: B.y + (i ? azar(-130, 130) : 0), r: 70, dano: 18, dur: .95, esp: i * .22, magia: true }); } else { preparar(e, 1, 3.2); for (const o of [-.35, 0, .35]) avisar(e, { k: 'linea', a: a + o, len: 680, an: 26, dano: 14, dur: 1, flecha: true, magia: true }); } } return d < 270 ? -1 : d > 380 ? 1 : 0; }
};
function moverEnemigo(e, dt) {
  if (e.muerto) return;
  e.flash -= dt; e.anda = false; if (e.sale > 0) e.sale -= dt; if (e.golpe > 0) e.golpe -= dt;
  if (e.lento > 0) { e.lento -= dt; if (e.lento <= 0) e.lentoM = 1; }
  if (e.frioT > 0) { e.frioT -= dt; if (e.frioT <= 0) e.frio = 0; }
  if (e.pesoT > 0) { e.pesoT -= dt; if (e.pesoT <= 0) e.peso = 0; } if (e.sumaC && !cargasDe(e)) e.sumaC = 0;
  if (e.quema) { const q = e.quema; q.t -= dt; q.ac += dt; if (q.ac >= .5 && q.n >= 1) { q.ac -= .5; danar(e, q.porBrasa * Math.floor(q.n) * .5, q.clave, 'fuego', { chico: true }); if (e.muerto) return; } if (q.t <= 0) e.quema = null; }
  if (e.kx || e.ky) { e.x += e.kx * dt; e.y += e.ky * dt; const f = Math.max(0, 1 - 7 * dt); e.kx *= f; e.ky *= f; if (Math.hypot(e.kx, e.ky) < 5) e.kx = e.ky = 0; }
  e.x = lim(e.x, e.r, MW - e.r); e.y = lim(e.y, e.r + 20, MH - e.r);
  let quieto = false; for (const k of ['hielo', 'aturdido', 'aire']) if (e[k] > 0) { e[k] -= dt; quieto = true; }
  e.alto += ((e.aire > .12 ? 54 : 0) - e.alto) * Math.min(1, dt * 13);
  if (e.aire <= 0) { if (e.caida) { caer(e); if (e.muerto) return; } if (e.aireAc > 0) e.aireAc = Math.max(0, e.aireAc - dt * 1.2); }
  if (e.exp > 0) e.exp -= dt; if (e.fijo > 0) e.fijo -= dt;
  if (e.prisa > 0) e.prisa -= dt; if (Math.abs(Math.cos(e.mira)) > .12) e.izq = Math.cos(e.mira) < 0;
  const J = mente(e); if (J?.tick?.(e, dt, quieto)) return;
  if (quieto) return;
  if (!e.d.solo && e.carrera) { mueveCarrera(e, dt); return; }
  if (e.clavado > 0) { e.clavado -= dt; return; }
  if (e.t === 'muneco') { e.quieto += dt; if (e.quieto > 3) e.hp = Math.min(e.max, e.hp + e.max * dt); return; }
  if (e.embiste > 0) { e.embiste -= dt; e.x += e.ex * dt; e.y += e.ey * dt; e.anda = true; e.paso += dt * 16; if (!e.edio && dist(e, P) < e.r + P.r + 6) { e.edio = true; herir(24, e.d.nombre); } return; }
  if (e.prep > 0) { e.prep -= dt; return; }
  if (P.hp <= 0 || e.golpe > 0) return;
  B = COP.find(k => dist(k, e) < 480) ?? P.tunel ?? P; const a = Math.atan2(B.y - e.y, B.x - e.x), d = dist(e, B); e.mira = J?.gira ? J.gira(e, a, dt) : a; if (!opc.pasivos) e.cd -= dt * (e.prisa > 0 ? 1.35 : 1); else e.cd = 1;
  const m = IA[e.t](e, d, a); if (e.prep > 0 || !m) return;
  const v = (e.vel ?? e.d.vel) * S.velEn * e.lentoM * (e.prisa > 0 ? 1.4 : 1), ru = a + (e.desvio ?? 0); e.x += Math.cos(ru) * v * dt * m; e.y += Math.sin(ru) * v * dt * m; e.anda = true; e.paso += dt * (4 + v / 14);
}
function resolverAviso(a) {
  ORIGEN = a.nom;
  const e = a.de; if (!e.muerto) { if (!AV.some(b => b !== a && b.de === e && b.t < b.dur)) e.prep = 0; e.golpe = .3; }
  if (a.fn) { a.fn(a); return; }
  if (a.embiste) { Object.assign(e, { embiste: a.embiste, ex: Math.cos(a.a) * a.len / a.embiste, ey: Math.sin(a.a) * a.len / a.embiste, edio: false, golpe: 0 }); return; }
  if (a.flecha) { EP.push({ de: e, x: a.x, y: a.y, a: a.a, v: a.vel ?? 560, alDar: a.alDar, pesada: a.pesada, rec: 0, len: a.len, nom: a.nom, dano: a.dano, magia: a.magia, r: a.an / 2 }); return; }
  const dp = Math.hypot(P.x - a.x, P.y - a.y);
  if (a.k === 'circulo' ? dp < a.r + P.r * .5 : dp < a.len + P.r * .5 && difAng(a.a, Math.atan2(P.y - a.y, P.x - a.x)) < a.med) herir(a.dano);
  if (a.k === 'circulo') { const { x, y, r } = a; vis(.35, 0, p => { g.fillStyle = a.magia ? `rgba(150,110,190,${.5 * (1 - p)})` : `rgba(190,150,120,${.4 * (1 - p)})`; g.beginPath(); g.arc(x, y, r * (.7 + .35 * p), 0, TAU); g.fill(); }); if (!a.magia) sacudir(4); }
}

/* ---------- Bucle ---------- */
function actualizar(dt) {
  T += dt; gcd = Math.max(0, gcd - dt); P.volCd = Math.max(0, P.volCd - dt); P.clavado = Math.max(0, (P.clavado ?? 0) - dt); P.inv = Math.max(0, P.inv - dt); P.ultiCd = Math.max(0, P.ultiCd - dt); P.reflejo -= dt; P.animCast -= dt; P.flash -= dt;
  SL.forEach((s, i) => { const c = calc(i); if (s.n > c.max) s.n = c.max; if (s.n < c.max) { s.cd -= dt; if (s.cd <= 0) { s.n++; s.cd = s.n < c.max ? (s.tot = c.cd * S.cd) : 0; } } });
  if (P.escudo > 0) { P.escT -= dt; if (P.escT <= 0) P.escudo = Math.max(0, P.escudo - 25 * dt); }
  P.buffs = P.buffs.filter(b => (b.t -= dt) > 0);
  for (const k of ['carga', 'estrella', 'ulti']) if (P[k] && (P[k].t -= dt) <= 0) { if (k === 'estrella') detonar(); else if (k === 'carga') novaCarga(); else P[k] = null; }
  if (P.ulti && Math.random() < .35) chispas(P.ulti.el, P.x + azar(-14, 14), P.y, 1, 20, 6);
  if (P.muerto > 0) { P.muerto -= dt; if (P.muerto <= 0) { P.hp = P.max; P.escudo = 0; P.x = MW / 2; P.y = MH / 2; P.inv = 1.5; if (modo === 'aventura') caerAventura(); else if (GRUPOS[grupo].solo) reiniciar(); } }
  P.andando = false;
  if (P.hp > 0) {
    P.hp = Math.min(P.max, P.hp + (modo === 'aventura' ? P.max * AVENTURA.regen : GRUPOS[grupo].solo ? REGLAS.regenBoss : 2) * dt);
    if (P.buf) { P.buf.t -= dt; if (P.buf.t <= 0) P.buf = null; else if (gcd <= 0 && !P.casteo && !P.salto) { const { i } = P.buf; P.buf = null; lanzar(i); } }
    if (P.salto) { const s = P.salto; s.t -= dt; P.x += s.vx * dt; P.y += s.vy * dt; P.z = Math.sin(PI * (1 - Math.max(0, s.t) / s.tot)) * (s.alto ?? 46); fantasma(s.el); s.paso?.(); if (s.t <= 0) { P.z = 0; P.salto = null; s.fn(); } }
    else if (P.casteo) { const k = P.casteo; k.t -= dt; P.mira = apunta(); if (k.t <= 0) { P.casteo = null; P.animCast = .16; k.fn(); } }
    else if (P.vol > 0) { P.vol -= dt; P.x += P.vx * 480 * S.vel * dt; P.y += P.vy * 480 * S.vel * dt; fantasma(mago); }
    else { const a = direccion(); if (a !== null) { const v = 178 * S.vel * Math.max(P.tunel ? 1.5 : 1, ...P.buffs.map(b => b.m)) * (P.lento > 0 ? P.lentoM : 1) * (P.clavado > 0 ? 0 : 1); P.x += Math.cos(a) * v * dt; P.y += Math.sin(a) * v * dt; P.andando = true; P.paso = (P.paso || 0) + dt * v / 17; if (P.animCast <= 0) P.mira = a; } }
    P.x = lim(P.x, P.r, MW - P.r); P.y = lim(P.y, 34, MH - P.r);
    if (P.estela) { P.estela.t -= dt; const u = RAS[RAS.length - 1]; if (!u || Math.hypot(u.x - P.x, u.y - P.y) > 9) { RAS.push({ x: P.x, y: P.y, t: 0, c: P.estela.c }); if (Math.random() < .4) pieza(P.estela.c.el, P.x + azar(-12, 12), P.y + azar(-8, 8), azar(10, 18), 1.2); } if (P.estela.t <= 0) P.estela = null; }
  }
  ZO = ZO.filter(z => { z.t += dt; z.r = 25 + (z.c.radio - 25) * Math.min(1, z.t / 1.2); z.tic -= dt; const tic = z.tic <= 0; if (tic) z.tic = 1;
    enArea(z.x, z.y, z.r - 10, e => { frenar(e, z.c.el === 'hielo' ? .7 : .85, .25); if (tic) golpear(e, z.c, { pila: 1, fuerza: 0 }); }); return z.t < 10; });
  moverNuevas(dt); tickBoss(dt); tickCharcos(dt);
  RAS = RAS.filter(r => (r.t += dt) < (r.dur ?? 3)); rasT -= dt;
  if (rasT <= 0) { rasT = .5; for (const e of [...E]) { const r = RAS.find(r => Math.hypot(r.x - e.x, r.y - e.y) < 24 + e.r); if (r) golpear(e, r.c, { pila: r.pila ?? .5 }); } }
  PR = PR.filter(p => {
    const v = p.v * S.proy * dt; p.x += Math.cos(p.a) * v; p.y += Math.sin(p.a) * v; p.rec += v; let vive = p.rec < p.rango;
    enArea(p.x, p.y, p.r, e => { if (!vive || p.dio.has(e) ) return; p.dio.add(e); golpear(e, p.c); if (!p.atraviesa) vive = false; });
    if (Math.random() < (p.tipo === 'lanza' ? .7 : .35)) chispas(p.c.el, p.x, p.y, 1, 30, 24); return vive; });
  EP = EP.filter(p => { const v = p.v * dt; p.x += Math.cos(p.a) * v; p.y += Math.sin(p.a) * v; p.rec += v; if (P.hp > 0 && Math.hypot(P.x - p.x, P.y - p.y) < p.r + P.r) { if (P.inv <= 0) { herir(p.dano, p.nom, p.de); p.alDar?.(); return false; } } return p.rec < p.len; });
  const ef = EF; EF = []; for (const x of ef) if (x.act(dt)) EF.push(x);
  for (const e of [...E]) { ATACA = e; moverEnemigo(e, dt); } ATACA = null;
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const a = E[i], b = E[j], d = dist(a, b) || .1, s = a.oculto || b.oculto ? 0 : a.r + b.r - d; if (s > 0) { const pa = a.d.jefe || !a.d.vel ? 0 : b.d.jefe || !b.d.vel ? 1 : .5, pb = b.d.jefe || !b.d.vel ? 0 : 1 - pa, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, k = Math.min(1, dt * 10); a.x -= ux * s * pa * k; a.y -= uy * s * pa * k; b.x += ux * s * pb * k; b.y += uy * s * pb * k; } }
  const av = AV.slice(); for (const a of av) { if (!AV.includes(a)) continue; a.t += dt; if (a.t >= a.dur) { AV = AV.filter(b => b !== a); ATACA = a.de; resolverAviso(a); ATACA = null; } }
  E = E.filter(e => !e.muerto);
  VUELVEN = VUELVEN.filter(v => { v.s -= dt; if (v.s > 0) return true; let x, y, n = 0; do { x = azar(80, MW - 80); y = azar(100, MH - 80); } while (Math.hypot(x - P.x, y - P.y) < 380 && ++n < 30); crear(v.t, x, y); return false; });
  PA = PA.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.el === 'fuego' ? -40 : 340) * dt; if (p.z < 0) { p.z = 0; p.vx *= .6; p.vy *= .6; } return p.t < p.dur; });
  FAN = FAN.filter(f => (f.t += dt) < .25); NU = NU.filter(n => (n.t += dt) < .85);
  if (T - M.ultimo < 3) M.combate += dt; while (M.serie.length && M.serie[0][0] < T - 5) M.serie.shift();
  tickAventura(dt);
  msgT -= dt; temblor = Math.max(0, temblor - dt * 16);
}
let fanT = 0; function fantasma(el) { if (T - fanT > .035) { fanT = T; FAN.push({ x: P.x, y: P.y - P.z, fila: filaDe(P.mira), t: 0, el }); } }
const dps5 = () => { const d = M.serie.reduce((s, x) => s + x[1], 0) / 5; M.pico = Math.max(M.pico, d); return d; };

/* ---------- Dibujo ---------- */
function sombra(x, y, r, a = .38) { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x, y, r, r * .42, 0, 0, TAU); g.fill(); }
function pintaMuneco(e) { const x = Math.round(e.x + (e.flash > 0 ? azar(-2, 2) : 0)), y = Math.round(e.y), c = e.flash > 0 ? ['#fff3dc', '#fff3dc', '#fff3dc'] : e.hielo > 0 ? ['#8fc4dd', '#b9dcec', '#5f94b0'] : ['#a8844f', '#cba869', '#5d432a'];
  const b = (k, X, Y, w, h) => { g.fillStyle = c[k]; g.fillRect(x + X, y + Y, w, h); }; b(2, -4, -30, 8, 32); b(2, -14, -3, 28, 6); b(2, -30, -50, 60, 7); b(0, -15, -58, 30, 34); b(1, -15, -58, 9, 34); b(2, -15, -43, 30, 3); b(0, -10, -80, 20, 20); b(1, -10, -80, 7, 20); b(2, -6, -72, 4, 4); b(2, 3, -72, 4, 4); }
function pintaEnemigo(e) {
  const d = e.piel ? { ...e.d, ...e.piel } : e.d, alto = e.alto + (e.brinca || 0), y = e.y - alto, H = mente(e), hoja = HOJAS[d.sprite], v = e.flash > 0 ? 'blanco' : e.hielo > 0 ? 'hielo' : null, fila = filaDe(e.mira);
  if (e.oculto) { H?.encima?.(e); return; }
  sombra(e.x, e.y, e.r * 1.1); H?.debajo?.(e);

  if (e.t === 'muneco') pintaMuneco({ ...e, y });
  else if (hoja) { let an = 0, f = 0;
    if (e.prep > 0) { an = 1; f = Math.min(2, Math.floor(avanceCarga(e) * 3)); }
    else if (e.golpe > 0) { an = 1; f = Math.min(5, 3 + Math.floor((1 - e.golpe / .3) * 3)); }
    else if (e.clavado > 0) { an = 1; f = 4; }
    else if (e.anda) f = Math.floor(e.paso * .8) % 8; else if (d.vivo) f = Math.floor(T * 6 + e.x) % 8;
    if (e.caido > 0) { an = 2; f = e.caido < .45 ? Math.floor(e.caido * 8) : 3; }
    if (!e.rueda) conPostura(e, y, () => pintaHoja(d.sprite, an, f, e.x, y, d.esc, e.izq, v, e.sale > 0 ? 1 - e.sale / .4 : d.alfa ?? 1)); }
  else { const n = CUADROS[d.ataque]; let an = 'walk', f = 0;
    if (e.prep > 0) { an = d.ataque; f = Math.min(d.carga, Math.floor(avanceCarga(e) * (d.carga + 1))); }
    else if (e.golpe > 0) { an = d.ataque; f = Math.min(n - 1, d.carga + 1 + Math.floor((1 - e.golpe / .3) * (n - d.carga - 1))); }
    else if (e.anda) f = 1 + Math.floor(e.paso) % 8;
    conPostura(e, y, () => sprite(d.sprite, an, f, fila, e.x, y, d.esc, v, e.arma ? .82 * e.arma / 1.2 : e.sale > 0 ? 1 - e.sale / .4 : d.alfa ?? 1)); }
  H?.encima?.(e); if (e.burbuja > 0) { g.strokeStyle = 'rgba(190,214,240,.85)'; g.fillStyle = 'rgba(150,190,230,.16)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(e.x, y - altoDe(d) * .48, e.r + 12, altoDe(d) * .62, 0, 0, TAU); g.fill(); g.stroke(); }
  if (e.prisa > 0) { g.strokeStyle = 'rgba(216,150,84,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(e.x, e.y, e.r * 1.3 + 2 * Math.sin(T * 12), e.r * .55, 0, 0, TAU); g.stroke(); }
  if (e.hielo > 0) { pintaPieza('hielo', e.x - e.r * .7, y + 4, 26 * d.esc / 1.5, .8, 1); pintaPieza('hielo', e.x + e.r * .75, y + 5, 21 * d.esc / 1.5, .8, 2); }
  if (e.quema) for (const o of [.1, -.5, .55, -.15, .35].slice(0, Math.floor(e.quema.n))) pintaPieza('fuego', e.x + e.r * o, y - (12 + 14 * Math.abs(o)) * d.esc / 1.5, 13 + 2 * e.quema.n, .85, o * 5);
  const top = y - (e.t === 'muneco' ? 92 : altoDe(d) + 8), w = d.jefe ? 110 : 42;
  if (false) for (let i = 0; i < 3; i++) { const a = T * 5 + i * TAU / 3; g.fillStyle = '#ecd9a0'; g.fillRect(e.x + Math.cos(a) * 15 - 2, top + 12 + Math.sin(a) * 5 - 2, 5, 5); }
  if (!d.solo && !TUT) { g.fillStyle = '#0c0a07'; g.fillRect(e.x - w / 2 - 1, top - 1, w + 2, 7); g.fillStyle = e.exp > 0 ? '#e0b45a' : '#a34a3c'; g.fillRect(e.x - w / 2, top, w * lim(e.hp / e.max, 0, 1), 5); }
  if (d.jefe && !d.solo && !TUT) { texto(d.nombre, e.x, top - 6, 14, '#ece5d6'); }
  estadosEnemigo(e, top, w, d.jefe); if (d.solo) pintaCargas(e, e.x, e.y + 20, 96); else pintaCargas(e, e.x, top + 8, w);
}
// Texto en varias líneas con ancho máximo (para frases largas del relato)
function textoLineas(s, x, y, tam, color, maxW = VW * .82) {
  g.font = tam >= 22 ? `800 ${tam * .92}px Cinzel,"Alegreya Sans",serif` : `700 ${tam}px "Alegreya Sans",sans-serif`; const L = []; let c = '';
  for (const w of s.split(' ')) { const t = c ? c + ' ' + w : w; if (g.measureText(t).width > maxW && c) { L.push(c); c = w; } else c = t; } L.push(c);
  L.forEach((l, i) => texto(l, x, y + (i - (L.length - 1) / 2) * tam * 1.3, tam, color));
}
function texto(s, x, y, tam, color, al = 'center') { g.font = tam >= 22 ? `800 ${tam * .92}px Cinzel,"Alegreya Sans",serif` : `700 ${tam}px "Alegreya Sans",Seravek,"Gill Sans",Candara,sans-serif`; g.textAlign = al; { const w = g.measureText(s).width, mx = VW * .94; if (w > mx && tam >= 16) { const f = g.font.replace(/(\d+(?:\.\d+)?)px/, (_, n) => (Math.max(11, n * mx / w)).toFixed(1) + 'px'); g.font = f; } } g.lineWidth = 3; g.strokeStyle = 'rgba(10,8,5,.8)'; g.lineJoin = 'round'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function pintaJugador() {
  const n = 'mago_' + mago, y = P.y - P.z, fila = filaDe(P.mira);
  if (P.hp <= 0) { sprite(n, 'hurt', Math.min(5, Math.floor((1.8 - P.muerto) * 10)), 0, P.x, P.y, 1.5); return; }
  if (P.tunel) { const k = P.tunel, el = k.c.el, hunde = Math.min(1, k.edad / .16), m = Math.sin(T * 22) * 1.5;
    if (hunde < 1) { g.save(); g.beginPath(); g.rect(P.x - 60, P.y - 120, 120, 122); g.clip(); sprite(n, 'walk', 0, fila, P.x, P.y + 90 * hunde, 1.5); g.restore(); }
    for (const [w, h, dy, tono] of [[31, 15, 2, 'osc'], [26, 17, -3, 'base'], [15, 9, -9, 'luz']]) { g.fillStyle = rgba(el, tono, tono === 'luz' ? .55 : 1); g.beginPath(); g.ellipse(P.x - (tono === 'luz' ? 5 : 0), P.y + dy, w * hunde + m, h * hunde, 0, 0, TAU); g.fill(); }
    for (const [dx, h, s] of [[-17, 17, 1], [15, 20, 2], [2, 25, 3]]) pintaPieza(el, P.x + dx, P.y + (dx === 2 ? -9 : 2), h * hunde, 1, s);
    g.strokeStyle = rgba(el, 'luz', .8); g.lineWidth = 3; g.beginPath(); g.ellipse(P.x, P.y + 3, 40, 21, 0, -PI / 2, -PI / 2 + TAU * k.t / 1.5); g.stroke(); return; }
  sombra(P.x, P.y, window.PZ?.act() ? 24 : 17); LATE.push(vidaPies); if (P.clavado > 0 && P.hp > 0) { g.save(); g.strokeStyle = '#2b1d12'; g.lineWidth = 6; g.beginPath(); g.moveTo(P.x - 22, P.y - 26); g.lineTo(P.x + 20, P.y + 10); g.stroke(); g.strokeStyle = '#c9b48a'; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x - 22, P.y - 26); g.lineTo(P.x + 20, P.y + 10); g.stroke(); g.restore(); }
  if (P.ulti) { g.strokeStyle = rgba(P.ulti.el, 'base', .8); g.lineWidth = 3; g.beginPath(); g.ellipse(P.x, P.y, 30 + 3 * Math.sin(T * 7), 14, 0, 0, TAU); g.stroke(); }
  let an = 'walk', f = 0; if (P.casteo) { an = 'spellcast'; f = Math.min(4, Math.floor((1 - P.casteo.t / P.casteo.tot) * 5)); } else if (P.animCast > 0) { an = 'spellcast'; f = Math.min(6, 3 + Math.floor((1 - P.animCast / .34) * 4)); } else if (P.andando) f = 1 + Math.floor(P.paso || 0) % 8;
  const eP = window.PZ?.act() ? 2 : 1.5; contorno(n, an, Math.max(0, f), fila, P.x, y, eP);
  sprite(n, an, Math.max(0, f), fila, P.x, y, eP, P.flash > 0 ? 'blanco' : P.lento > 0 ? 'hielo' : null, P.inv > 0 && P.vol <= 0 && !P.salto && Math.floor(T * 14) % 2 ? .55 : 1);
  if (P.escudo > 0) { const a = Math.min(1, P.escudo / 25); g.strokeStyle = rgba('tierra', 'luz', .35 + .45 * a); g.lineWidth = 2 + 2 * a; g.beginPath(); g.ellipse(P.x, y - 36, 31, 44, 0, 0, TAU); g.stroke(); g.fillStyle = rgba('tierra', 'base', .1 * a); g.fill(); }
  if (P.carga) for (let i = 0; i < 10; i++) { const a = T * 1.6 + i * TAU / 10, x = P.x + Math.cos(a) * 34, yy = y - 26 + Math.sin(a) * 13; if (i < P.carga.n) pintaBola(P.carga.c.el, x, yy, 4.5, a); else { g.fillStyle = 'rgba(236,229,214,.25)'; g.fillRect(x - 1, yy - 1, 3, 3); } }
  if (P.casteo) { const p = 1 - P.casteo.t / P.casteo.tot; pintaBola(P.casteo.el, P.x + Math.cos(P.mira) * 24, y - 32 + Math.sin(P.mira) * 14, 3 + 8 * p, T * 9); }
}
const lejania = () => window.PZ?.act() ? PZ.z() : grupo === 'campamento' ? LUGAR.camara : 1;      // menos de 1 aleja la cámara; la interfaz no cambia de tamaño
function dibujar() {
  g.setTransform(ESC, 0, 0, ESC, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#0f0d09'; g.fillRect(0, 0, VW, VH);
  const mgx = window.lugarDe && modo === 'aventura' && (RUN || TUT) ? ORILLA.x : 40, [mx, my] = miraBoss(), z = lejania(), vw = VW / z, vh = VH / z;
  cam.x = vw > MW ? (MW - vw) / 2 : lim(P.x + mx - vw / 2, -mgx, MW - vw + mgx); cam.y = vh > MH ? (MH - vh) / 2 : lim(P.y + my - 30 - vh / 2, TUT ? -420 : -120, MH - vh + 110);
  if (window.PZ?.act()) { cam.x = PZ.cx(vw); cam.y = PZ.cy(vh); }
  g.save(); g.scale(z, z); g.translate(Math.round(-cam.x + (Math.random() - .5) * temblor * 2), Math.round(-cam.y + (Math.random() - .5) * temblor * 2));
  const lug = modo === 'aventura' && window.lugarDe?.();      // lugares.js: el rift entero en una sola imagen
  if (window.PZ?.act()) PZ.fondo(); else if (lug) g.drawImage(lug, -ORILLA.x, -ORILLA.arriba, lug.width * LADO / (lug.fino || 1), lug.height * LADO / (lug.fino || 1));
  else { g.drawImage(pisoDe(modo === 'aventura' && RUN ? RUN.piso : GRUPOS[grupo].tema), 0, 0, MW, MH); g.strokeStyle = '#0a0805'; g.lineWidth = 14; g.strokeRect(-7, -7, MW + 14, MH + 14); }
  RAS.forEach((r, i) => { const u = RAS[i - 1]; if (!u || Math.hypot(u.x - r.x, u.y - r.y) > 60) return; g.lineCap = 'round'; g.lineWidth = r.dur ? 52 : 40; g.strokeStyle = rgba(r.c.el, 'base', .3 * (1 - r.t / (r.dur ?? 3))); g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(r.x, r.y); g.stroke(); g.lineCap = 'butt'; });
  pintaCharcos();
  for (const z of ZO) { const f = Math.min(1, (10 - z.t) / .8); g.fillStyle = rgba(z.c.el, 'base', .17 * f); g.beginPath(); g.arc(z.x, z.y, z.r, 0, TAU); g.fill(); g.lineWidth = 6; g.strokeStyle = rgba(z.c.el, 'osc', .6 * f); g.stroke(); g.lineWidth = 2; g.strokeStyle = rgba(z.c.el, 'luz', .75 * f); g.stroke(); }
  if (P.estrella) { const s = P.estrella; g.strokeStyle = rgba(s.c.el, 'base', .35); g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.c.rango, 0, TAU); g.stroke(); g.lineWidth = 5; g.strokeStyle = rgba(s.c.el, 'luz', .95); g.beginPath(); g.arc(s.x, s.y, 30, -PI / 2, -PI / 2 + TAU * s.t / 5); g.stroke(); }
  for (const x of EF) if (x.capa === 0) x.pinta();
  for (const a of AV) { const p = lim(a.t / a.dur, 0, 1); if (a.t < 0) continue; g.fillStyle = `rgba(186,66,48,${.1 + .1 * p})`; g.strokeStyle = 'rgba(214,96,72,.75)'; g.lineWidth = 2;
    const f = k => { g.beginPath(); if (a.k === 'circulo') g.arc(a.x, a.y, a.r * k, 0, TAU); else if (a.k === 'cono') { g.moveTo(a.x, a.y); g.arc(a.x, a.y, a.len * k, a.a - a.med, a.a + a.med); g.closePath(); } else { const c = Math.cos(a.a), s = Math.sin(a.a), w = a.an / 2, l = a.len * k; g.moveTo(a.x - s * w, a.y + c * w); g.lineTo(a.x - s * w + c * l, a.y + c * w + s * l); g.lineTo(a.x + s * w + c * l, a.y - c * w + s * l); g.lineTo(a.x + s * w, a.y - c * w); g.closePath(); } };
    f(1); g.fill(); g.stroke(); g.fillStyle = 'rgba(200,80,58,.28)'; f(p); g.fill(); }
  const orden = E.map(e => ({ y: e.y, p: () => pintaEnemigo(e) })); orden.push({ y: P.y, p: pintaJugador }); for (const x of EF) if (x.capa === 1) orden.push({ y: x.y, p: () => x.pinta() });
  for (const z of ZO) for (const [k, a, h, s] of z.adornos) { const y = z.y + Math.sin(a) * z.r * k; orden.push({ y, p: () => pintaPieza(z.c.el, z.x + Math.cos(a) * z.r * k, y, h * Math.min(1, (10 - z.t) / .8), .9, s) }); }
  if (P.estrella) { const s = P.estrella; orden.push({ y: s.y, p: () => { sombra(s.x, s.y, 14); pintaBola(s.c.el, s.x, s.y - 26 + Math.sin(T * 4) * 4, 14, T * 2); } }); }
  for (const f of FAN) orden.push({ y: f.y - 1, p: () => { sprite('mago_' + mago, 'walk', 3, f.fila, f.x, f.y, 1.5, null, .4 * (1 - f.t / .25)); } });
  if (P.bola) { const b = P.bola, q = radioBola(b); orden.push({ y: b.y, p: () => { sombra(b.x, b.y, q); pintaBola(b.c.el, b.x, b.y - q * .8, q, T * 2.5); } }); }

  for (const k of COP) orden.push({ y: k.y, p: () => { g.strokeStyle = rgba(k.c.el, 'luz', .8); g.lineWidth = 3; g.beginPath(); g.ellipse(k.x, k.y, 26, 12, 0, -PI / 2, -PI / 2 + TAU * k.t / 3); g.stroke(); sprite('mago_' + mago, 'walk', 0, k.fila, k.x, k.y, 1.5, k.c.el === 'hielo' ? 'hielo' : null, .8); if (k.c.el !== 'fuego') { pintaPieza(k.c.el, k.x - 15, k.y + 4, 22, .85, 1); pintaPieza(k.c.el, k.x + 16, k.y + 5, 18, .85, 2); } } });
  ordenBoss(orden); ordenAventura(orden);
  orden.sort((a, b) => a.y - b.y).forEach(o => o.p()); for (const f of LATE.splice(0)) f();
  for (const p of PR) { sombra(p.x, p.y, p.r * .8, .3); if (p.tipo === 'bola') pintaBola(p.c.el, p.x, p.y - 26, 9, T * 8); else { const K = p.tipo === 'esquirla' ? .5 : 1; g.save(); g.translate(p.x, p.y - 26); g.rotate(p.a); g.scale(K, K); for (const [l, w, t, al] of [[62, 15, 'osc', .5], [54, 10, 'base', 1], [40, 4, 'luz', 1]]) { g.fillStyle = rgba(p.c.el, t, al); g.beginPath(); g.moveTo(l * .55, 0); g.lineTo(l * .1, -w); g.lineTo(-l, 0); g.lineTo(l * .1, w); g.fill(); } g.restore(); } }
  for (const p of EP) { if (p.forma || p.el) { pintaTiro(p); continue; } sombra(p.x, p.y, 9, .3); if (p.magia) { g.fillStyle = '#4b2d66'; g.beginPath(); g.arc(p.x, p.y - 26, 12, 0, TAU); g.fill(); g.fillStyle = '#b58ad6'; g.beginPath(); g.arc(p.x - 2, p.y - 28, 6, 0, TAU); g.fill(); } else { const c = Math.cos(p.a), s = Math.sin(p.a), y = p.y - 26; g.strokeStyle = '#c9b48a'; g.lineWidth = p.pesada ? 6 : 3; g.beginPath(); g.moveTo(p.x - c * (p.pesada ? 36 : 24), y - s * (p.pesada ? 36 : 24)); g.lineTo(p.x, y); g.stroke(); g.fillStyle = '#e8e4da'; g.beginPath(); g.moveTo(p.x + c * 9, y + s * 9); g.lineTo(p.x - s * 5, y + c * 5); g.lineTo(p.x + s * 5, y - c * 5); g.fill(); } }
  for (const x of EF) if (x.capa === 2) x.pinta();
  for (const p of PA) { const a = 1 - p.t / p.dur, y = p.y - p.z, t = p.tam * (p.el === 'fuego' ? a : 1); g.fillStyle = rgba(p.el, p.t < p.dur * .4 ? 'luz' : 'base', a); if (p.el === 'hielo') { g.beginPath(); g.moveTo(p.x, y - t); g.lineTo(p.x + t * .6, y); g.lineTo(p.x, y + t); g.lineTo(p.x - t * .6, y); g.fill(); } else g.fillRect(p.x - t / 2, y - t / 2, t, t); }
  for (const n of NU) { g.globalAlpha = Math.min(1, (0.85 - n.t) * 3); if (n.r === 1 && !n.txt) { texto(n.v, n.x, n.y - 24 * n.t / .85, 12, '#7f8a92'); g.globalAlpha = 1; continue; } if (n.txt) { texto(n.txt, n.x, n.y - 18 * n.t / .85, n.r === 2 ? 20 : 15, n.r === 2 ? '#ffe9a8' : '#9aa6ae'); g.globalAlpha = 1; continue; } texto((n.cura ? '+' : n.el ? '' : '−') + n.v + (n.crit ? '!' : ''), n.x, n.y - 34 * (1 - (1 - n.t / .85) ** 2), n.crit ? 25 : n.chico ? 13 : 18, n.cura ? '#9fdc8a' : n.el ? `rgb(${ELEMENTOS[n.el][n.crit ? 'luz' : n.el === 'fuego' ? 'base' : 'luz']})` : '#e58a78'); g.globalAlpha = 1; }
  g.restore(); hud();
}
// Íconos de forma para la barra
function icono(f, x, y, el) {
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = rgba(el, 'base', 1); g.lineWidth = 3; g.lineCap = 'round';
  const L = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); }, C = (a, b, r, i = 0, j = TAU) => { g.beginPath(); g.arc(a, b, r, i, j); };
  ({ cono() { g.beginPath(); g.moveTo(0, 14); g.arc(0, 14, 27, -PI / 2 - .6, -PI / 2 + .6); g.fill(); }, zona() { C(0, 0, 14); g.stroke(); C(0, 0, 5); g.fill(); }, lanza() { L(-13, 13, 6, -6); g.stroke(); L(14, -14, 9, 1, -1, -9); g.fill(); }, estela() { for (const o of [-8, 0, 8]) { L(-14 + Math.abs(o), o, 6 - Math.abs(o) / 2, o); g.stroke(); } C(12, 0, 3); g.fill(); },
    estrella() { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 5 : 15; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }, carga() { for (let i = 0; i < 8; i++) { C(Math.cos(i * PI / 4) * 12, Math.sin(i * PI / 4) * 12, 2.5); g.fill(); } C(0, 0, 4); g.fill(); }, arco() { C(0, 12, 24, -PI / 2 - .75, -PI / 2 + .75); g.lineWidth = 6; g.stroke(); }, orbe() { C(5, -4, 7); g.fill(); C(0, 1, 14, .6, 3.4); g.stroke(); },
    meteoros() { for (const [a, b] of [[-7, 9], [7, 3], [-3, -5]]) { C(a, b, 4); g.fill(); L(a + 3, b - 3, a + 8, b - 9); g.stroke(); } }, puas() { for (const [o, h] of [[-11, 10], [0, 18], [11, 25]]) { L(o - 5, 12, o, 12 - h, o + 5, 12); g.fill(); } }, muro() { g.fillRect(-14, -3, 8, 14); g.fillRect(-4, -9, 8, 20); g.fillRect(6, -5, 8, 16); }, salto() { C(-1, 8, 12, PI, TAU - .3); g.stroke(); L(5, 5, 11, 12, 15, 3); g.fill(); }, esquirlas() { for (const a of [-.5, 0, .5]) { const s = Math.sin(a), c = -Math.cos(a); L(s * 6 , 13 + c * 6, s * 20 - 3, 13 + c * 20, s * 27, 13 + c * 27, s * 20 + 3, 13 + c * 20); g.fill(); } }, rafaga() { for (const [a, r] of [[-11, 3], [-1, 4.5], [11, 6]]) { C(a, 0, r); g.fill(); } }, latigo() { g.beginPath(); g.moveTo(-13, 12); g.bezierCurveTo(-14, -18, 6, -14, 3, 0); g.quadraticCurveTo(2, 8, 14, 5); g.stroke(); },
    paredes() { g.fillRect(-15, -13, 7, 26); g.fillRect(8, -13, 7, 26); L(-5, 0, -1, 0); g.stroke(); L(5, 0, 1, 0); g.stroke(); }, cruz() { g.lineWidth = 5; g.beginPath(); g.moveTo(-12, 13); g.quadraticCurveTo(4, 4, 12, -13); g.moveTo(12, 13); g.quadraticCurveTo(-4, 4, -12, -13); g.stroke(); }, roca() { C(4, 1, 10); g.fill(); L(-15, -5, -10, -5); g.stroke(); L(-15, 4, -9, 4); g.stroke(); },
    copia() { for (const [o, a] of [[6, 1], [-6, .45]]) { g.globalAlpha = a; C(o, -8, 5); g.fill(); L(o - 7, 13, o - 4, -1, o + 4, -1, o + 7, 13); g.fill(); } }, alfombra() { g.lineWidth = 7; L(-13, 9, 4, 9); g.stroke(); g.lineWidth = 3; L(-6, -4, 12, -4); g.stroke(); L(6, -10, 13, -4, 6, 2); g.stroke(); }, tunel() { L(-15, 0, 15, 0); g.stroke(); g.beginPath(); g.arc(0, 0, 9, PI, TAU); g.fill(); L(0, 4, 0, 13); g.stroke(); L(-5, 8, 0, 14, 5, 8); g.stroke(); },
    vacia() { g.globalAlpha = .38; g.setLineDash([3, 4]); C(0, 0, 11); g.stroke(); g.setLineDash([]); L(-4, 0, 4, 0); g.stroke(); L(0, -4, 0, 4); g.stroke(); }, bloque() { L(-11, 12, -13, -5, -6, -14, 8, -14, 13, -5, 11, 12); g.fill(); g.strokeStyle = 'rgba(20,24,30,.8)'; g.lineWidth = 2; L(-13, -5, 0, -1, 13, -5); g.stroke(); L(0, -1, 1, 12); g.stroke(); },
    quiebre() { C(0, 0, 14); g.stroke(); L(-6, -9, 1, -2, -3, 2, 5, 10); g.stroke(); }, bola() { C(0, 0, 13); g.fill(); }, grieta() { L(-14, 8, -6, -2, 0, 4, 7, -7, 14, -9, 8, 0, 1, 11, -6, 5); g.fill(); }, erupcion() { for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), s = Math.sin(a); L(c * 15, s * 15, c * 6 - s * 4, s * 6 + c * 4, c * 6 + s * 4, s * 6 - c * 4); g.fill(); } } })[f]();
  g.restore();
}
const medidasBarra = () => { const n = 58, sep = 7, w = 6 * n + 5 * sep; return { n, sep, w, x0: VW / 2 - w / 2, y: VH - n - 14 }; };
function hud() {
  const { n, sep, w, x0, y } = medidasBarra();
  vineta(); const sinBarra = TUT && !PARTIDA.equipo.some(Boolean);
  if (!sinBarra) vidaJugador(x0, y, w);
  for (let i = 0; i < 6 && !sinBarra; i++) {
    const x = x0 + i * (n + sep); let el = mago, falta = 0, frac = 0, tecla, activa = false, cargas = 0;
    if (i < 4) { const c = calc(i), s = SL[i]; el = c.el; tecla = nombreTecla('a' + (i + 1)); if (s.n <= 0) { falta = s.cd; frac = s.cd / s.tot; } if (c.max > 1) cargas = s.n; activa = P.estrella?.i === i || P.bola?.i === i || P.tunel?.i === i || P.carga?.i === i && P.carga.n >= 1; if (P.carga?.i === i || P.estrella?.i === i || P.bola?.i === i || P.tunel?.i === i) falta = 0; }
    else if (i === 4) { tecla = nombreTecla('ulti'); falta = P.ultiCd; frac = falta / (REGLAS.ultiCd * S.cd || 1); activa = !!P.ulti; if (P.ulti) falta = 0; } else { tecla = nombreTecla('vol'); falta = P.volCd; frac = falta / (1.1 * S.cd); }
    g.fillStyle = '#1b1812'; g.fillRect(x, y, n, n); if (activa) { g.fillStyle = rgba(el, 'base', .3 + .15 * Math.sin(T * 9)); g.fillRect(x, y, n, n); }
    if (i < 4) icono(kit()[i].forma, x + n / 2, y + n / 2 - 4, el); else if (i === 4 && !tieneUlti()) pintaCandado(x + n / 2, y + n / 2 - 9); else if (i === 4) pintaBola(el, x + n / 2, y + n / 2 - 5, 13, T); else { g.strokeStyle = '#cfc6b2'; g.lineWidth = 3; g.beginPath(); g.arc(x + n / 2, y + n / 2 - 4, 11, -2.4, 2.2); g.stroke(); }
    if (falta > 0) { g.fillStyle = 'rgba(10,8,5,.72)'; g.fillRect(x, y + n * (1 - lim(frac, 0, 1)), n, n * lim(frac, 0, 1)); g.fillStyle = 'rgba(10,8,5,.35)'; g.fillRect(x, y, n, n); texto(falta >= 1 ? Math.ceil(falta) : num(falta), x + n / 2, y + n / 2 + 3, 20, '#ece5d6'); }
    g.strokeStyle = activa ? rgba(el, 'luz', 1) : '#4a4436'; g.lineWidth = 2; g.strokeRect(x, y, n, n); texto(tecla, x + n / 2, y + n - 5, 13, '#ece5d6'); if (cargas) texto('×' + cargas, x + n - 5, y + 15, 14, '#ece5d6', 'right');
  }
  hudBoss(); hudAventura();
  if (msgT > 0) { let tm = 17; texto(msg, -9999, -9999, tm, '#000'); while (tm > 12 && g.measureText(msg).width > VW - 40) { tm--; texto(msg, -9999, -9999, tm, '#000'); } texto(msg, VW / 2, y - 104, tm, '#ece5d6'); }
  if (P.hp <= 0 && !TUT) texto('Derrota', VW / 2, VH / 2, 34, '#ece5d6');
  if (pausado) { g.fillStyle = 'rgba(15,13,9,.5)'; g.fillRect(0, 0, VW, VH); if (empezado) { texto('En pausa', VW / 2, VH * .3, 34, '#ece5d6'); texto(modo === 'aventura' ? 'Esc o clic: seguir' : 'P o clic: seguir', VW / 2, VH * .3 + 28, 16, '#ece5d6'); } }
  if (!(TUT && !PARTIDA.equipo.some(Boolean))) hudBarra();
  tooltipsMago();
}

/* ---------- Panel ---------- */
const signo = v => Number.isInteger(v) ? v : num(v);
function pintarPanel() {
  document.body.dataset.mago = mago; for (const b of $('modos').children) b.classList.toggle('on', b.dataset.modo === modo); $('bGrupo').textContent = modo === 'aventura' ? 'Volver a la pieza' : 'Reiniciar sala';
  if (modo === 'aventura') return pintarAventura();
  $('magos').innerHTML = Object.keys(MAGOS).map(m => `<button data-m="${m}" class="${m === mago ? 'on' : ''}"><i style="background-image:url(sprites/mago_${m}_walk.png)"></i>${ELEMENTOS[m].nombre}</button>`).join('');
  $('regla').textContent = ELEMENTOS[mago].regla + ' Ulti (R): ' + ELEMENTOS[mago].ulti;
  $('ranuras').innerHTML = kits[mago].map((h, i) => { const c = calc(i), F = c.F, p = h.puntos, nivel = 1 + p.dano + p.cooldown + p.cantidad, val = { dano: signo(Math.round(c.dano * S.dano * 10) / 10), cooldown: num(c.cd * S.cd) + ' s', cantidad: c.cant };
    return `<div class="ran" style="--e:${ELEMENTOS[h.elemento].base}"><small class="rol">${ROLES[i]}</small><header><b>${i + 1}</b><select id="f${i}" data-i="${i}" aria-label="Forma de la ranura ${i + 1}">${Object.keys(ELEMENTOS).map(e => `<optgroup label="${ELEMENTOS[e].nombre}">${Object.keys(FORMAS).filter(f => FORMAS[f].rol === i && FORMAS[f].casa === e).map(f => `<option value="${f}"${f === h.forma ? ' selected' : ''}>${FORMAS[f].nombre}</option>`).join('')}</optgroup>`).join('')}</select></header>
    <div class="els">${Object.keys(ELEMENTOS).map(e => `<button data-el="${i},${e}" class="${e === h.elemento ? 'on' : ''}">${ELEMENTOS[e].nombre}</button>`).join('')}</div>
    ${Object.keys(PARAMETROS).map(k => `<div class="par"><span>${k === 'cantidad' ? F.cantidad : PARAMETROS[k].nombre}</span><button data-pt="${i},${k},-1" aria-label="Quitar punto">−</button><span class="pts">${Array.from({ length: PARAMETROS[k].max }, (_, n) => `<i class="${n < p[k] ? 's' : ''}"></i>`).join('')}</span><button data-pt="${i},${k},1" aria-label="Sumar punto">+</button><output>${val[k]}</output></div>`).join('')}
    <p>Nivel ${nivel}. ${F.que}</p></div>`; }).join('');
  const boton = k => `<button data-g="${k}" class="${k === grupo ? 'on' : ''}">${GRUPOS[k].nombre}</button>`;
  $('grupos').innerHTML = Object.keys(GRUPOS).filter(k => !GRUPOS[k].solo && !GRUPOS[k].oculto).map(boton).join(''); $('bosses').innerHTML = Object.keys(GRUPOS).filter(k => GRUPOS[k].solo).map(boton).join('');
  $('lore').textContent = GRUPOS[grupo].lore ?? 'Cada uno pelea solo contra el mago. Si cae, la pelea parte de nuevo.';
}
function cambiar(fn, i) { fn(); if (i !== undefined) SL[i] = { cd: 0, tot: 1, n: calc(i).max }; guardar(); pintarPanel(); }
const nombreClave = k => { const [f, e] = k.split('|'); return [(FORMAS[f]?.nombre ?? { pulso: 'Pulso de Maestría', sobrecarga: 'Explosión de Sobrecarga', poder: 'Potenciada de Foco' }[f] ?? 'Ulti') + (FORMAS[f] && FORMAS[f].casa === e ? '' : ' de ' + ELEMENTOS[e].nombre.toLowerCase()), e]; };
function pintarMetricas() {
  const d = dps5(); if ($('t-met').hidden) return; pintarPeleas();
  const cif = [[Math.round(d), 'DPS últimos 5 s'], [Math.round(M.pico), 'DPS máximo'], [Math.round(M.total / Math.max(1, M.combate)), 'DPS promedio en combate'], [Math.round(M.total), 'Daño total'], [Math.round(100 * M.cond / Math.max(1, M.total)) + '%', 'Daño aprovechando un estado'], [num(M.control) + ' s', 'Control aplicado'], [Math.round(M.recibido), 'Daño recibido'], [Math.round(M.absorbido), 'Absorbido por escudo'], [M.muertes, 'Veces que caíste']];
  $('cifras').innerHTML = cif.map(([v, t]) => `<div><strong>${v}</strong><span>${t}</span></div>`).join('');
  const filas = Object.entries(M.habs).sort((a, b) => b[1].dano - a[1].dano);
  $('tablaHab').innerHTML = filas.length ? `<table><tr><th>Habilidad</th><th>Usos</th><th>Impactos por uso</th><th>Daño por uso</th><th>% daño</th></tr>${filas.map(([k, h]) => { const [n, e] = nombreClave(k), pc = 100 * h.dano / Math.max(1, M.total); return `<tr><td>${n}<small style="width:${pc}%;background:rgb(${ELEMENTOS[e].base})"></small></td><td>${h.lanz || '–'}</td><td>${h.lanz ? num(h.golpes / h.lanz) : '–'}</td><td>${h.lanz ? Math.round(h.dano / h.lanz) : '–'}</td><td>${Math.round(pc)}%</td></tr>`; }).join('')}</table>` : '<p>Pega un poco y aquí aparece qué habilidad hace el trabajo.</p>';
  const b = Object.entries(M.bajas); $('tablaTTK').innerHTML = b.length ? `<table><tr><th>Enemigo</th><th>Bajas</th><th>Segundos en caer</th></tr>${b.map(([t, x]) => `<tr><td>${ENEMIGOS[t].nombre}</td><td>${x.n}</td><td>${num(x.seg / x.n)}</td></tr>`).join('')}</table>` : '';
}
function pausar(v) { pausado = v; if (!v) empezado = true; $('bPausa').textContent = modo === 'aventura' ? (v ? 'Seguir (Esc)' : 'Pausar (Esc)') : (v ? 'Seguir (P)' : 'Pausar (P)'); for (const k in teclas) teclas[k] = 0; }
function pintarSliders() { $('sliders').innerHTML = RITMO.map(([k, n, a, b]) => `<label class="sl"><span>${n}</span><input type="range" id="s-${k}" data-s="${k}" min="${a}" max="${b}" step="${k === 'pausa' ? .02 : .05}" value="${S[k]}"><output>${num(S[k], 2)}</output></label>`).join(''); }

$('panel').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, K = kits[mago];
  if (d.t) { for (const x of $('tabs').children) x.classList.toggle('on', x === b); for (const t of ['hab', 'per', 'met', 'aju', 'tec']) $('t-' + t).hidden = t !== d.t; pintarMetricas(); }
  else if (d.m) { mago = d.m; limpiarJugador(); ZO = []; RAS = []; ranurasListas(); guardar(); pintarPanel(); }
  else if (d.el) { const [i, e] = d.el.split(','); cambiar(() => { K[i].elemento = e; soltar(+i); }, +i); }
  else if (d.pt) { const [i, k, o] = d.pt.split(','); cambiar(() => { K[i].puntos[k] = lim(K[i].puntos[k] + +o, 0, PARAMETROS[k].max); }, +i); $('ranuras').querySelector(`[data-pt="${d.pt}"]`)?.focus({ preventScroll: true }); return; }
  else if (d.g) { grupo = d.g; guardar(); pintarPanel(); reiniciar(); }
  else if (b.id === 'bPausa') pausar(!pausado); else if (b.id === 'bGrupo') reiniciar(); else if (b.id === 'bCero') { ceroM(); pintarMetricas(); } else if (b.id === 'bCopiar') copiarResumen(); else if (b.id === 'bBorrar') borrarPeleas();
  else if (b.id === 'bBase') { kits[mago] = kitBase(mago); limpiarJugador(); ranurasListas(); guardar(); pintarPanel(); }
  b.blur();
});
function soltar(i) { if (P.estrella?.i === i) P.estrella = null; if (P.bola?.i === i) P.bola = null; if (P.tunel?.i === i) P.tunel = null; if (P.carga?.i === i) P.carga = null; }
$('panel').addEventListener('change', ev => { const t = ev.target; if (t.tagName === 'SELECT') { const i = +t.dataset.i; cambiar(() => { kits[mago][i].forma = t.value; kits[mago][i].elemento = FORMAS[t.value].casa; soltar(i); }, i); } else if (t.type === 'checkbox') { opc[{ oPasivos: 'pasivos', oInmortal: 'inmortal', oSinCd: 'sinCd', oFx: 'fx' }[t.id]] = t.checked; t.blur(); } else if (t.dataset.s) t.blur(); });
$('panel').addEventListener('input', ev => { const k = ev.target.dataset.s; if (!k) return; const antes = S[k]; S[k] = +ev.target.value; ev.target.nextElementSibling.textContent = num(S[k], 2); if (k === 'vidaEn') for (const e of E) { e.hp *= S[k] / antes; e.max *= S[k] / antes; } guardar(); if (k === 'dano' || k === 'cd') pintarPanel(); });
addEventListener('keydown', ev => {
  if (ev.target.tagName === 'SELECT' || ev.ctrlKey || ev.metaKey) return; const k = canon(ev.key.toLowerCase()); if (!k) return;
  if (k === 'escape' || k === 'p' && modo !== 'aventura') { if (!ev.repeat) pausar(!pausado); return; } if (pausado) return;
  if (k === ' ') ev.preventDefault(); if (ev.repeat) return; teclas[k] = 1;
  if ('1234'.includes(k) && k.length === 1) lanzar(+k - 1); else if (k === 'r') ulti(); else if (k === ' ') voltereta(); else if (k === 'q') tomarPocion();
});
addEventListener('keyup', ev => { teclas[ev.key.toLowerCase()] = 0; });
addEventListener('blur', () => { if (empezado) pausar(true); });
const mover = ev => { const r = cv.getBoundingClientRect(); raton.sx = (ev.clientX - r.left) * VW / r.width; raton.sy = (ev.clientY - r.top) * VH / r.height; };
cv.addEventListener('pointermove', mover);
cv.addEventListener('pointerdown', ev => { mover(ev); document.activeElement?.blur?.(); if (pausado) { pausar(false); return; } });
function medir() { const r = $('sala').getBoundingClientRect(), z = lim(Math.min(r.width / 940, r.height / 640), .6, 1.7), dpr = Math.min(2, devicePixelRatio || 1); VW = r.width / z; VH = r.height / z; ESC = z * dpr; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); raton.sx ||= VW * .7; raton.sy ||= VH / 2; }

let antes = 0;
function cuadro(t) {
  const dt = Math.min(.033, (t - antes) / 1000) * S.tiempo; antes = t; raton.x = raton.sx / lejania() + cam.x; raton.y = raton.sy / lejania() + cam.y;
  if (!pausado) { if (micro > 0) micro -= dt; else actualizar(dt); } dibujar(); requestAnimationFrame(cuadro);
}
limpiarJugador(); pintarPanel(); pintarSliders(); medir(); new ResizeObserver(medir).observe($('sala'));
setInterval(pintarMetricas, 400);
// Espera también a bosses.js: con las imágenes en caché podían terminar antes que él
const todoListo = new Promise(ok => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ok) : ok());
Promise.all([cargar(), todoListo]).then(() => { $('cargando').remove(); arrancar(); if (!window.PRUEBA) requestAnimationFrame(cuadro); else window.PRUEBA(); });
