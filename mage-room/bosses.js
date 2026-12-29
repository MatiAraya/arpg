'use strict';
// Ayudas de los bosses y los tres primeros: Ogchained, Magnus y Hollowguard. Los números de cada ataque están aquí; vida, tamaño y velocidad en datos.js.
let CX = MW / 2, CY = MH / 2; const SUELTO = { muerto: false };
let PILARES = [], FINAL = null;

/* ---------- Ayudas ---------- */
const elige = (e, ops) => { const l = ops.filter(o => o !== e.ultimo), k = l[Math.floor(Math.random() * l.length)] ?? ops[0]; e.ultimo = k; return k; };
const helar = (seg, m) => { if (P.inv > 0 || P.hp <= 0) return; P.lentoM = m; P.lento = Math.max(P.lento, seg); };
const enCirculo = (x, y, r) => Math.hypot(P.x - x, P.y - y) < r + P.r * .5;
function enAviso(a) {
  if (a.k === 'circulo') return enCirculo(a.x, a.y, a.r);
  const dx = P.x - a.x, dy = P.y - a.y;
  if (a.k === 'cono') return Math.hypot(dx, dy) < a.len + P.r * .5 && difAng(a.a, Math.atan2(dy, dx)) < a.med;
  const u = dx * Math.cos(a.a) + dy * Math.sin(a.a), w = -dx * Math.sin(a.a) + dy * Math.cos(a.a); return u > -10 && u < a.len && Math.abs(w) < a.an / 2 + P.r * .5;
}
const pega = a => { if (!enAviso(a)) return false; herir(a.dano); return true; };
const tiro = (e, a, o) => EP.push({ de: e, nom: ORIGEN, x: e.x, y: e.y, a, v: 560, rec: 0, len: 700, r: 13, dano: 12, ...o });
function polvo(x, y, n, f = 150) { chispas('tierra', x, y, n, f, 4); }
// Carrera corta de un boss; la mueve tick()
function correr(e, a, len, vel, o = {}) { e.carrera = { vx: Math.cos(a) * vel, vy: Math.sin(a) * vel, t: len / vel, nom: ORIGEN, ...o }; e.fijo = e.d.jefe ? len / vel : 0; e.mira = a; }
function mueveCarrera(e, dt) {
  const c = e.carrera; c.tot ??= c.t; c.t -= dt; if (c.arco) e.brinca = Math.max(0, Math.sin(PI * (1 - Math.max(0, c.t) / c.tot)) * c.arco); e.x = lim(e.x + c.vx * dt, e.r, MW - e.r); e.y = lim(e.y + c.vy * dt, e.r + 20, MH - e.r); e.anda = true; e.paso += dt * 17;
  if (c.dano && !c.dio && dist(e, P) < e.r + P.r + 4) { c.dio = true; herir(c.dano, c.nom); }
  if (c.alAvanzar?.(e) || c.t <= 0) { e.carrera = null; e.fijo = 0; e.brinca = 0; c.fin?.(e); }
}
function eslabones(x0, y0, x1, y1, cuelga) {
  const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round((l + cuelga) / 11)); g.save(); g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { const p = i / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p + Math.sin(PI * p) * cuelga, a = Math.atan2(y1 - y0 + Math.cos(PI * p) * PI * cuelga, x1 - x0);
    g.strokeStyle = '#1b1a1a'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 7, i % 2 ? 2 : 4.5, a, 0, TAU); g.stroke(); g.strokeStyle = i % 2 ? '#74706b' : '#9a958c'; g.lineWidth = 2.5; g.stroke(); }
  g.restore();
}

/* ---------- 1. Ogchained ---------- */
const ALCANCE = [250, 370, 470, 9999];   // según etapa: 4, 3 y 2 cadenas; libre
const alcanceDe = e => e.etapa >= 3 ? 9999 : ALCANCE[e.etapa];
function romperCadena(e) {
  e.etapa++; e.ruge = 1.1; e.fijo = 1.1; e.carrera = null; cancelar(e); e.vel = [95, 110, 125, 145][e.etapa]; e.cd = .2; e.cdEmb = .5;
  const sueltas = PILARES.filter(p => p.cadena).sort((a, b) => dist(b, P) - dist(a, P)).slice(0, e.etapa === 3 ? 2 : 1);
  for (const p of sueltas) { p.cadena = false; polvo(p.x, p.y, 16); chispas('fuego', (p.x + e.x) / 2, (p.y + e.y) / 2, 14, 220, 40); }
  sacudir(7); decir(e.etapa === 3 ? 'Quedó libre' : 'Rompió una cadena');
  avisar(SUELTO, { nom: 'Romper cadena', x: e.x, y: e.y, k: 'circulo', r: 200, dano: 26, dur: .95, fn(a) { pega(a); onda('tierra', a.x, a.y, a.r); sacudir(6); } });
}
// Punto donde vas a estar en t segundos si sigues caminando igual
const adelante = (t, k = .75) => ({ x: lim(B.x + (P.vxr || 0) * t * k, 40, MW - 40), y: lim(B.y + (P.vyr || 0) * t * k, 50, MH - 40) });
const hacia = (e, q) => Math.atan2(q.y - e.y, q.x - e.x);
// Ritmo de Ogchained en el juego normal: avisos más largos y más pausa. No aplica a Trifter (que reusa estos ataques, tiene `forma`) ni al combate del inicio (TUT).
// aviso(): tiempo de aviso con piso de .75 s; ritmo(): resto de los tiempos. Ambos se acortan un 7 % por cadena rota.
const nuevoOgro = e => !TUT && !e.forma;
const aviso = (e, viejo, nuevo) => nuevoOgro(e) ? Math.max(.75, nuevo * (1 - .07 * e.etapa)) : viejo;
const ritmo = (e, viejo, nuevo) => nuevoOgro(e) ? nuevo * (1 - .07 * e.etapa) : viejo;
const ATQ_OGRO = {
  // Dos golpes: el segundo vuelve a apuntar
  garrote(e, a) { preparar(e, ritmo(e, 1.05, 1.15), ritmo(e, .75, 1.4)); const golpe = (a, dur, len, sigue) => avisar(e, { nom: 'Garrotazo', k: 'cono', a, len, med: .85, dano: 32, dur, fn(v) { pega(v); polvo(v.x + Math.cos(a) * 110, v.y + Math.sin(a) * 110, 12); sacudir(4); if (sigue) { const b = hacia(e, B); e.mira = b; e.x += Math.cos(b) * 24; e.y += Math.sin(b) * 24; preparar(e, aviso(e, .48, .85), ritmo(e, .75, 1.4)); golpe(b, aviso(e, .48, .75), 205, false); } } }); golpe(a, aviso(e, .6, .95), 185, true); },
  pisoton(e) { preparar(e, ritmo(e, .75, 1.05), ritmo(e, .9, 1.4)); avisar(e, { k: 'circulo', r: 190, dano: 32, dur: aviso(e, .75, 1), fn(v) { if (pega(v)) helar(1.2, .5); onda('tierra', v.x, v.y, v.r); polvo(v.x, v.y, 26, 240); sacudir(7); for (let i = 0; i < 9; i++) pieza('tierra', v.x + Math.cos(i * TAU / 9) * 150, v.y + Math.sin(i * TAU / 9) * 130, azar(20, 34), .6);
      if (e.etapa >= 2) for (let i = 0; i < 6; i++) { const b = hacia(e, B) + i * TAU / 6; avisar(SUELTO, { nom: 'Pisotón', k: 'linea', x: v.x, y: v.y, a: b, len: 430, an: 46, dano: 24, dur: .55, fn(w) { pega(w); for (let j = 4; j <= 9; j++) pieza('tierra', w.x + Math.cos(b) * j * 47, w.y + Math.sin(b) * j * 47, azar(30, 44), .6); } }); } } }); },
  cadena(e, a) { const veces = e.etapa >= 3 ? 3 : 2; e.cdC = 3.5; preparar(e, aviso(e, .72, .95) + .52 * (veces - 1), ritmo(e, .9, 1.4));
    const barre = (a, k) => avisar(e, { nom: 'Latigazo de cadena', k: 'cono', a, len: 315, med: .72, dano: 24, dur: k ? aviso(e, .52, .75) : aviso(e, .72, .95), fn(v) { pega(v); sacudir(3); const s = k % 2 ? -1 : 1;
      vis(.26, 2, p => { const b = a + s * .72 * (2 * Math.min(1, p * 1.25) - 1), al = p > .7 ? (1 - p) / .3 : 1; g.globalAlpha = al; const c = b - s * .35; const x1 = v.x + Math.cos(b) * 335, y1 = v.y + Math.sin(b) * 335, xm = v.x + Math.cos(c) * 185, ym = v.y + Math.sin(c) * 185 - 14; eslabones(v.x, v.y - 60, xm, ym, 0); eslabones(xm, ym, x1, y1, 0); g.globalAlpha = 1; });
      for (let i = -3; i <= 3; i++) polvo(v.x + Math.cos(a + i * .3) * 310, v.y + Math.sin(a + i * .3) * 310, 3, 90); if (k + 1 < veces) { const b = hacia(e, adelante(.3)); e.mira = b; barre(b, k + 1); } } }); barre(a, 0); },
  // Lanza la cadena recta; si te alcanza, te trae
  gancho(e) { const a = hacia(e, adelante(.45)); e.mira = a; e.cdG = 6.5; preparar(e, ritmo(e, .6, .95), ritmo(e, .35, 1.3)); avisar(e, { k: 'linea', a, len: 520, an: 48, dano: 14, dur: aviso(e, .6, .9), fn(v) { const dio = P.inv <= 0 && P.hp > 0 && !P.salto && enAviso(v), l = dio ? dist(e, P) : 500, x1 = v.x + Math.cos(a) * l, y1 = v.y + Math.sin(a) * l; sacudir(3);
      vis(.32, 2, p => { const q = p < .25 ? p * 4 : 1 - (p - .25) / .75; eslabones(v.x, v.y - 58, v.x + (x1 - v.x) * q, v.y - 58 + (y1 - 26 - v.y + 58) * q, 0); });
      if (!dio) return; herir(14); if (P.hp <= 0) return; const b = hacia(P, e), tr = Math.max(0, l - e.r - 34); Object.assign(P, { casteo: null, buf: null, vol: 0 }); P.salto = { t: .26, tot: .26, vx: Math.cos(b) * tr / .26, vy: Math.sin(b) * tr / .26, el: 'tierra', alto: 16, fn() { } }; e.ultimo = 'pisoton'; decir('Enganchado'); } }); },
  embestida(e, a0) { const a = hacia(e, adelante(.5)); e.mira = a; preparar(e, ritmo(e, .85, 1.05), ritmo(e, .8, 1.4)); e.cdEmb = e.etapa >= 3 ? 4 : 6;
    avisar(e, { k: 'linea', a, len: 760, an: 88, dano: 0, dur: aviso(e, .85, 1), fn() { correr(e, a, 760, 800, { dano: 42, alAvanzar(e) {
      if (Math.random() < .7) polvo(e.x, e.y, 2, 60);
      const p = PILARES.find(p => Math.hypot(p.x - e.x, p.y - e.y) < e.r + 24 && (p.x - e.x) * Math.cos(a) + (p.y - e.y) * Math.sin(a) > 0);
      if (p) { p.golpe = .5; p.grietas++; e.fijo = 0; e.aturdido = 3.4; e.exp = 3.4; M.control += 3.4; M.choques++; sacudir(10); polvo(p.x, p.y, 34, 260); onda('tierra', p.x, p.y, 90); decir('¡Chocó! Aprovecha'); return true; }
      if (Math.hypot(e.x - CX, e.y - CY) >= alcanceDe(e) - 2 && (e.x - CX) * Math.cos(a) + (e.y - CY) * Math.sin(a) > 0) { e.ruge = .5; sacudir(4); return true; }
      return e.x <= e.r + 1 || e.x >= MW - e.r - 1 || e.y <= e.r + 21 || e.y >= MH - e.r - 1; } }); } }); },
  piedra(e) { preparar(e, ritmo(e, .55, .75), ritmo(e, 1.1, 1.5)); const n = 3 + e.etapa;
    for (let i = 0; i < n; i++) luego(.2 + i * .17, () => { if (e.muerto) return; const D = .85, q = i % 2 ? adelante(D) : B, x = lim(q.x + (i > 1 ? azar(-70, 70) : 0), 40, MW - 40), y = lim(q.y + (i > 1 ? azar(-60, 60) : 0), 50, MH - 40), x0 = e.x, y0 = e.y - 80;
      avisar(SUELTO, { nom: 'Piedras', x, y, k: 'circulo', r: 70, dano: 24, dur: D, fn(v) { pega(v); polvo(x, y, 18); onda('tierra', x, y, 70, .3); sacudir(3); } });
      vis(D, 2, p => { pintaBola('tierra', x0 + (x - x0) * p, y0 + (y - 14 - y0) * p - Math.sin(PI * p) * 190, 21, p * 9); }); }); }
};
const OGRO = {
  nace(e) { e.etapa = 0; e.vel = 95; e.cdEmb = 0; e.cdG = 2.5; e.cd = .8; PILARES = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: CX + a * 245, y: CY + b * 185, cadena: true, grietas: 0, golpe: 0 })); },
  marcas: [.75, .5, .25],
  recibe: (e, v) => { if (e.exp > 0) v *= 1.5; return [v, v]; },
  tick(e, dt, quieto) {
    e.cdEmb -= dt; e.cdG -= dt; e.cdC = (e.cdC || 0) - dt; for (const p of PILARES) p.golpe = Math.max(0, p.golpe - dt);
    if (e.carrera) { mueveCarrera(e, dt); return true; }
    const R = alcanceDe(e), d = Math.hypot(e.x - CX, e.y - CY); if (d > R) { e.x = CX + (e.x - CX) * R / d; e.y = CY + (e.y - CY) * R / d; }
    for (const p of PILARES) aparta(e, p, e.r * .7 + 24);
    if (!quieto && e.etapa < 3 && e.hp < e.max * this.marcas[e.etapa]) { romperCadena(e); return true; }
    if (e.ruge > 0) { e.ruge -= dt; return true; }
  },
  ia(e, d, a) {
    if (e.cd <= 0) { const lejos = [];
      if (d >= 175) { if (e.etapa && e.cdEmb <= 0 && d < 720) lejos.push('embestida'); if (e.cdG <= 0 && d < 480) lejos.push('gancho'); if (!lejos.length && d < 300 && e.cdC <= 0) lejos.push('cadena'); if (!lejos.length || d > 330) lejos.push('piedra'); }
      ATQ_OGRO[elige(e, d < 175 ? e.etapa && e.cdEmb <= 0 && Math.random() < .35 ? ['embestida'] : ['garrote', 'pisoton', ...(e.cdC <= 0 ? ['cadena'] : [])] : lejos)](e, a); }
    return d > 95 ? 1 : 0;
  },
  orden(e, orden) { for (const p of PILARES) { orden.push({ y: p.y, p: () => pintaPilar(p) });
      if (p.cadena) orden.push({ y: Math.max(e.y, p.y) - 1, p: () => { const l = Math.hypot(e.x - p.x, e.y - p.y); eslabones(p.x, p.y - 48, e.x, e.y - 52 - e.alto, Math.max(4, 95 - l * .2)); } }); } }
};
function pintaPilar(p) {
  const x = Math.round(p.x + (p.golpe > 0 ? azar(-3, 3) : 0)), y = Math.round(p.y); sombra(x, y + 2, 38);
  const el = (cy, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, cy, rx, ry, 0, 0, TAU); g.fill(); };
  el(y, 33, 14, '#3a342b'); g.fillStyle = '#4d463a'; g.fillRect(x - 33, y - 12, 66, 12); el(y - 12, 33, 14, '#6d6453');
  const gr = g.createLinearGradient(x - 24, 0, x + 24, 0); gr.addColorStop(0, '#7f7562'); gr.addColorStop(.35, '#978c76'); gr.addColorStop(1, '#443d32'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 24, y - 112); g.lineTo(x - 24, y - 14); g.ellipse(x, y - 14, 24, 9, 0, PI, 0, true); g.lineTo(x + 24, y - 112); g.fill();
  g.strokeStyle = 'rgba(30,24,16,.55)'; g.lineWidth = 2; for (const h of [38, 66, 92]) { g.beginPath(); g.ellipse(x, y - h, 24, 9, 0, 0, PI); g.stroke(); }
  el(y - 112, 30, 12, '#574f41'); g.fillStyle = '#574f41'; g.fillRect(x - 30, y - 122, 60, 10); el(y - 122, 30, 12, '#a2977f'); el(y - 123, 22, 8, '#8b806a');
  g.strokeStyle = '#201e1d'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y - 48, 25, 9, 0, 0, PI); g.stroke(); g.strokeStyle = '#77726b'; g.lineWidth = 3.5; g.stroke();
  if (!p.cadena) eslabones(x + 6, y - 40, x + 12, y - 4, 3);
  g.strokeStyle = '#1c1710'; g.lineWidth = 2.5; for (let i = 0; i < Math.min(4, p.grietas); i++) { const o = [-12, 8, -2, 15][i], h = [30, 58, 84, 24][i]; g.beginPath(); g.moveTo(x + o, y - h - 16); g.lineTo(x + o + 6, y - h - 6); g.lineTo(x + o - 3, y - h + 2); g.lineTo(x + o + 4, y - h + 13); g.stroke(); }
}
function aparta(o, p, r) { const d = Math.hypot(o.x - p.x, o.y - p.y) || .1; if (d < r) { o.x = p.x + (o.x - p.x) * r / d; o.y = p.y + (o.y - p.y) * r / d; } }

/* ---------- 2. Magnus ---------- */
const CICLO = ['hielo', 'fuego', 'tierra'];
function vestir(e, el) { e.el = el; e.piel = { sprite: 'viejo_' + el }; }
const mejorA = (e, ang, d) => ang + (Math.random() < .5 ? 1 : -1) * d;
const ATQ_MAGO = {
  hielo: {
    lanzas(e, a) { preparar(e, .8, 1.7); for (const o of e.mezcla ? [-.42, -.2, 0, .2, .42] : [-.28, 0, .28]) avisar(e, { k: 'linea', a: a + o, len: 660, an: 26, dur: .8, fn: () => tiro(e, a + o, { el: 'hielo', forma: 'lanza', v: 760, len: 660, dano: 13, alDar: () => helar(1.4, .6) }) }); },
    // Un anillo de hielo con una salida; el centro se congela un poco después
    cerco(e) { preparar(e, 1, 2.4); const { x, y } = B, sal = azar(0, TAU); for (let i = 1; i < 10; i++) { const b = sal + i * TAU / 10 , X = x + Math.cos(b) * 132, Y = y + Math.sin(b) * 118; avisar(e, { k: 'circulo', x: X, y: Y, r: 43, dano: 12, dur: .75, fn(v) { if (pega(v)) helar(1, .6); pieza('hielo', X, Y, azar(52, 66), 1.1); chispas('hielo', X, Y, 5, 90); } }); }
      avisar(e, { k: 'circulo', x, y, r: 104, dano: 22, dur: 1.05, esp: .6, fn(v) { if (pega(v)) helar(1.8, .4); onda('hielo', x, y, 110); sacudir(5); for (let i = 0; i < 12; i++) pieza('hielo', x + Math.cos(i * 2.4) * 85 * Math.sqrt(i / 12), y + Math.sin(i * 2.4) * 75 * Math.sqrt(i / 12), azar(34, 58), .8); } }); },
    zona(e) { preparar(e, .7, 1.8); const { x, y } = B; avisar(e, { k: 'circulo', x, y, r: 140, dano: 8, dur: .95, fn(v) { pega(v); let t = 0, tic = .7; const ad = Array.from({ length: 16 }, (_, i) => [Math.sqrt((i + .5) / 16) * 128, i * 2.4, azar(10, 20)]);
        EF.push({ capa: 0, act(dt) { t += dt; if (enCirculo(x, y, 140)) { helar(.2, .55); tic -= dt; if (tic <= 0) { tic = .7; herir(5, 'Zona de hielo'); } } return t < 5; }, pinta() { const f = Math.min(1, (5 - t) / .6, t / .2); g.fillStyle = rgba('hielo', 'base', .2 * f); g.beginPath(); g.arc(x, y, 140, 0, TAU); g.fill(); g.strokeStyle = 'rgba(214,96,72,.6)'; g.lineWidth = 2; g.stroke(); for (const [r, b, h] of ad) pintaPieza('hielo', x + Math.cos(b) * r, y + Math.sin(b) * r, h * f, .8, r); } }); } }); }
  },
  fuego: {
    rafaga(e, a) { preparar(e, 1.25, 1.2); avisar(e, { k: 'linea', a, len: 560, an: 30, dur: .6, fn() { for (let i = 0; i < 6; i++) luego(i * .11, () => { if (e.muerto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0) return; const b = Math.atan2(B.y - e.y, B.x - e.x) + azar(-.13, .13); e.mira = b; tiro(e, b, { nom: 'Ráfaga', el: 'fuego', v: 440, len: 620, dano: 9 }); }); } }); },
    meteoros(e) { preparar(e, 1.1, 2.4); const n = e.mezcla ? 9 : 7; for (let i = 0; i < n; i++) luego(.15 + i * .24, () => { if (e.muerto) return; const x = lim(P.x + (i % 2 ? azar(-110, 110) : 0), 40, MW - 40), y = lim(P.y + (i % 2 ? azar(-90, 90) : 0), 50, MH - 40), D = .9;
        avisar(SUELTO, { nom: 'Meteoros', k: 'circulo', x, y, r: 60, dano: 15, dur: D, fn(v) { pega(v); onda('fuego', x, y, 66, .35); chispas('fuego', x, y, 14, 170); sacudir(3); for (let k = 0; k < 4; k++) pieza('fuego', x + azar(-28, 28), y + azar(-18, 18), azar(20, 34), .5); } });
        vis(D, 2, p => { const q = p * p, fx = x + 150 * (1 - q), fy = y - 12 - 480 * (1 - q); g.lineCap = 'round'; g.strokeStyle = rgba('fuego', 'base', .45); g.lineWidth = 16; g.beginPath(); g.moveTo(fx + 30, fy - 95); g.lineTo(fx, fy); g.stroke(); g.lineCap = 'butt'; pintaBola('fuego', fx, fy, 17, T * 5); }); }); },
    salto(e, a) { const l = Math.max(40, dist(e, B) - 70); correr(e, a, l, 900, { alAvanzar(e) { chispas('fuego', e.x, e.y, 3, 60, 10); const x = e.x, y = e.y; if (!e.huella || Math.hypot(e.huella.x - x, e.huella.y - y) > 34) { e.huella = { x, y }; brasero(x, y); } }, fin(e) { preparar(e, .75, 1.5); avisar(e, { nom: 'Salto de fuego', k: 'circulo', r: 142, dano: 20, dur: .75, fn(v) { pega(v); onda('fuego', v.x, v.y, 150); sacudir(6); chispas('fuego', v.x, v.y, 26, 240); for (let i = 0; i < 10; i++) pieza('fuego', v.x + Math.cos(i * TAU / 10) * 100, v.y + Math.sin(i * TAU / 10) * 80, azar(28, 44), .5); } }); } }); }
  },
  tierra: {
    puas(e, a) { preparar(e, .85, 1.7); for (const o of e.mezcla ? [-.35, 0, .35] : [0]) avisar(e, { k: 'linea', a: a + o, len: 540, an: 60, dano: 18, dur: .85, fn(v) { if (pega(v)) helar(.8, .5); sacudir(4); for (let i = 1; i <= 13; i++) luego(i * .012, () => pieza('tierra', v.x + Math.cos(v.a) * i * 41, v.y + Math.sin(v.a) * i * 41, azar(40, 56), .8)); } }); },
    muro(e, a) { preparar(e, .9, 1.9); avisar(e, { k: 'linea', a, len: 520, an: 210, dur: .9, fn(v) { const ca = Math.cos(a), sa = Math.sin(a), hs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => azar(48, 56)); let d = 34, dio = false; sacudir(3);
        EF.push({ capa: -1, act(dt) { d += 330 * dt; const dx = P.x - v.x, dy = P.y - v.y; if (!dio && Math.abs(dx * ca + dy * sa - d) < 24 && Math.abs(-dx * sa + dy * ca) < 105) { dio = true; herir(18, 'Muro'); helar(1.2, .45); sacudir(4); } return d < 520; } });
        hs.forEach((h, i) => { const o = (i - 3.5) * 26; EF.push({ capa: 1, get y() { return v.y + sa * d + ca * o; }, act: () => d < 520, pinta() { pintaBloque('tierra', v.x + ca * d - sa * o, v.y + sa * d + ca * o, a, 13, 15, h * Math.min(1, d / 60, (524 - d) / 30), i); } }); }); } }); },
    erupcion(e) { preparar(e, .95, 1.9); avisar(e, { k: 'circulo', r: 170, dano: 22, dur: .95, fn(v) { if (pega(v)) helar(.8, .5); onda('tierra', v.x, v.y, 175); sacudir(6); for (const [n, f] of [[6, .4], [11, .85]]) for (let i = 0; i < n; i++) pieza('tierra', v.x + Math.cos(i * TAU / n) * 170 * f, v.y + Math.sin(i * TAU / n) * 150 * f, azar(44, 66), .9); } }); }
  }
};
function brasero(x, y) { let t = 0, tic = 0; EF.push({ capa: 1, y, act(dt) { t += dt; tic -= dt; if (tic <= 0 && enCirculo(x, y, 20)) { tic = .5; herir(5, 'Fuego en el piso'); } return t < 3.5; }, pinta() { const f = Math.min(1, (3.5 - t) / .5); pintaPieza('fuego', x - 7, y, 24 * f, .9, x); pintaPieza('fuego', x + 8, y + 4, 19 * f, .9, y); } }); }
const MAGO_VIEJO = {
  // Mage's Room: Magnus sale tres veces. RUN.epi 1 = vida 40 %, un solo elemento y sin escudo; 2 = vida 70 %, cambia de elemento con el escudo de tierra pero no los mezcla; sin epi = el jefe completo de la Torre.
  nace(e) { const f = RUN?.epi; e.epi = f; e.vuelta = 0; e.tEl = f === 1 ? 1e9 : 13; e.cdSalto = 3; e.escu = 0; if (f) { e.max *= f === 1 ? .4 : .7; e.hp = e.max; } vestir(e, f === 1 ? elige({}, CICLO) : 'hielo'); },
  marcas: [.3],
  recibe(e, v) { if (e.exp > 0) v *= 1.5; if (e.escu > 0) { e.escu -= v; if (e.escu <= 0) { e.escu = 0; onda('tierra', e.x, e.y, 80); chispas('tierra', e.x, e.y, 24, 200, 40); cancelar(e); this.exponer(e, 1.8); decir('Se quedó sin escudo'); } return [v, 0]; } return [v, v]; },
  exponer(e, t) { e.ruge = e.exp = t; },
  tick(e, dt, quieto) {
    e.tEl -= dt; e.cdSalto -= dt;
    if (!e.epi && !e.mezcla && e.hp < e.max * .3) { e.mezcla = true; e.tEl = 0; decir('Ya no distingue los elementos'); }
    if (e.carrera) { mueveCarrera(e, dt); return true; }
    if (e.ruge > 0) { if (!quieto) e.ruge -= dt; const el = CICLO[Math.floor(T * 9) % 3]; chispas(el, e.x + Math.cos(T * 7) * 34, e.y + Math.sin(T * 7) * 16, 1, 25, 30);
      if (e.ruge <= 0 && e.sigue) { vestir(e, e.sigue); if (e.sigue === 'tierra') e.escu = e.escuMax = 170 * S.vidaEn * escVida; onda(e.sigue, e.x, e.y, 90); chispas(e.sigue, e.x, e.y, 18, 170); e.sigue = null; e.cd = .3; e.tEl = 13; } return true; }
    if (!quieto && e.tEl <= 0 && e.prep <= 0 && !AV.some(a => a.de === e)) { e.sigue = CICLO[++e.vuelta % 3]; e.escu = 0; this.exponer(e, 2.2); return true; }
    if (!quieto && e.prep <= 0 && e.cdSalto <= 0 && P.hp > 0 && dist(e, P) < 125) { e.cdSalto = 4.5; const c = Math.atan2(CY - e.y, CX - e.x), h = Math.atan2(e.y - P.y, e.x - P.x), orilla = Math.hypot(e.x - CX, (e.y - CY) * 1.4) > 480; correr(e, orilla ? c : h + azar(-.6, .6), 230, 700, { alAvanzar(e) { chispas(e.el, e.x, e.y, 2, 40, 20); } }); return true; }
  },
  ia(e, d, a) {
    if (e.cd <= 0 && d < 700) { if (e.mezcla && !e.escu) vestir(e, elige({ ultimo: e.el }, CICLO)); const ops = Object.keys(ATQ_MAGO[e.el]).filter(k => k === 'erupcion' ? d < 190 : k === 'salto' ? d > 150 && d < 560 : true); ATQ_MAGO[e.el][elige(e, ops)](e, a); if (e.mezcla) e.cd *= .8; }
    return d < 210 ? -1 : d > 360 ? 1 : 0;
  },
  encima(e) { if (e.escu > 0) { const a = e.escu / e.escuMax, y = e.y - 50 - e.alto; g.strokeStyle = rgba('tierra', 'luz', .4 + .5 * a); g.lineWidth = 2 + 3 * a; g.beginPath(); g.ellipse(e.x, y, 42, 60, 0, 0, TAU); g.stroke(); g.fillStyle = rgba('tierra', 'base', .16); g.fill(); } }
};

/* ---------- 3. Hollowguard ---------- */
const PARTES = [[18, 6, 28, 25], [20, 31, 24, 13], [14, 30, 9, 17], [41, 30, 9, 17], [22, 44, 9, 18], [33, 44, 9, 18]];
const ATQ_ARMADURA = {
  tajo(e) { const a = e.mira; preparar(e, .85, 1.7); avisar(e, { k: 'cono', a, len: 172, med: 1.05, dano: 30, dur: .85, fn(v) { pega(v); sacudir(4); } }); },
  estocada(e) { preparar(e, .95, 2); avisar(e, { k: 'linea', a: e.mira, len: 430, an: 78, dur: .95, fn(v) { correr(e, v.a, 400, 950, { dano: 30 }); sacudir(3); } }); },
  onda(e) { preparar(e, .9, 1.9); avisar(e, { k: 'linea', a: e.mira, len: 640, an: 60, dur: .9, fn(v) { tiro(e, v.a, { forma: 'filo', v: 520, len: 640, r: 32, dano: 18 }); } }); },
  giro(e) { preparar(e, 1.05, 1.8); avisar(e, { k: 'circulo', r: 160, dano: 28, dur: 1.05, fn(v) { pega(v); sacudir(5); vis(.3, 1, p => { g.strokeStyle = `rgba(214,220,230,${.8 * (1 - p)})`; g.lineWidth = 16 * (1 - p) + 2; g.beginPath(); g.arc(v.x, v.y - 20, 140, p * 9, p * 9 + 3.6); g.stroke(); }, v.y); } }); }
};
const ATQ_ESPIRITU = {
  paso(e, a) { preparar(e, .5, .9); avisar(e, { k: 'linea', a, len: 340, an: 46, dur: .5, fn(v) { correr(e, v.a, 330, 1100, { dano: 13 }); } }); },
  abanico(e, a) { preparar(e, .55, 1.1); for (const o of [-.45, -.15, .15, .45]) avisar(e, { k: 'linea', a: a + o, len: 480, an: 20, dur: .55, fn: () => tiro(e, a + o, { forma: 'filo', v: 420, len: 480, r: 12, dano: 10 }) }); }
};
// Castiga al que no camina: una espada enorme cae donde está el mago. Con caminar fuera del círculo basta.
// quieto: segundos dentro de `radio` antes del aviso; sigue: lo mismo para las siguientes si tampoco se movió; vida: parte de la vida máxima que quita, y suma: cuánto más cada vez.
const SENTENCIA = { radio: 90, quieto: 2.2, sigue: 1.2, aviso: 1.4, r: 105, vida: .5, suma: .2, tope: .9 };
function vigilar(e, dt) {
  const V = SENTENCIA, q = e.quietud; if (P.hp <= 0) return;
  // Solo cuentan los pasos y la voltereta: lo que mueve una habilidad (salto, estela, copia) corre también el punto de partida
  if (!P.andando && !(P.vol > 0) || P.salto) { q.x += P.x - q.px; q.y += P.y - q.py; } q.px = P.x; q.py = P.y;
  if (Math.hypot(P.x - q.x, P.y - q.y) > V.radio) { q.x = P.x; q.y = P.y; q.t = q.n = 0; return; }
  if (q.cae > 0) { q.cae -= dt; return; } if (e.arma > 0) return;
  q.t += dt; if (q.t < (q.n ? V.sigue : V.quieto)) return; q.t = 0; q.cae = V.aviso; sentencia(e, Math.min(V.tope, V.vida + V.suma * q.n++));
}
// Rompe el escudo y no se devuelve: la ulti de tierra no la aguanta
function sentencia(e, parte) {
  const x = P.x, y = P.y, V = SENTENCIA;
  avisar(SUELTO, { nom: 'Sentencia', x, y, k: 'circulo', r: V.r, dur: V.aviso, fn(v) { if (e.muerto) return; sacudir(9); onda('hielo', x, y, V.r, .5); polvo(x, y, 24, 240);
    if (P.inv > 0 || !enAviso(v)) return; const u = P.ulti; P.escudo = 0; P.ulti = null; herir(parte * P.max / (escDano * DUREZA.armadura.dano), 'Sentencia', SUELTO); if (P.hp > 0) P.ulti = u; } });
  vis(V.aviso + .45, 2, p => { if (e.muerto) return; const t = p * (V.aviso + .45) / V.aviso, alto = 330 * (1 - Math.min(1, t) ** 4), al = t < 1 ? Math.min(.95, .25 + t) : Math.max(0, 1 - (t - 1) * 3);
    g.save(); g.globalAlpha = al; g.translate(x, y - alto); g.fillStyle = '#dcecf5'; g.strokeStyle = '#35566b'; g.lineWidth = 4; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, 6); g.lineTo(-19, -26); g.lineTo(-19, -170); g.lineTo(19, -170); g.lineTo(19, -26); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#9fc3d8'; g.fillRect(-4, -164, 8, 132);
    g.fillStyle = '#7f8794'; g.strokeRect(-52, -186, 104, 17); g.fillRect(-52, -186, 104, 17); g.strokeRect(-7, -232, 14, 46); g.fillRect(-7, -232, 14, 46); g.beginPath(); g.arc(0, -238, 11, 0, TAU); g.stroke(); g.fill(); g.restore(); });
}
const ARMADURA = {
  nace(e) { e.arm = e.armMax = 260 * S.vidaEn * escVida; e.vuelta = 0; e.espalda = 0; e.vel = 70; e.avisoT = -9; e.quietud = { x: P.x, y: P.y, px: P.x, py: P.y, t: -1.5, n: 0, cae: 0 }; },
  marcas: [],
  recibe(e, v, o) {
    if (e.espiritu > 0) return [v, v]; if (e.arma) return [1, 0];
    const libre = e.hielo > 0 || e.aturdido > 0 || e.aire > 0;
    if (!libre && !o.chico && difAng(e.mira, Math.atan2(P.y - e.y, P.x - e.x)) < 1.15) { v *= .2; o.bloqueo = true; const x = e.x + Math.cos(e.mira) * 34, y = e.y + Math.sin(e.mira) * 22; vis(.2, 2, p => { g.strokeStyle = `rgba(230,234,240,${1 - p})`; g.lineWidth = 4; g.beginPath(); g.arc(e.x, e.y - 46, 50, e.mira - .8, e.mira + .8); g.stroke(); }); chispas('fuego', x, y, 3, 120, 46); if (T - e.avisoT > 6) { e.avisoT = T; decir('Bloquea de frente: rodéala o contrólala'); } }
    else if (!o.chico) v *= 1.25;
    e.arm -= v; if (e.arm <= 0) luego(0, () => this.romper(e)); return [v, 0];
  },
  romper(e) { if (e.muerto || e.espiritu > 0 || e.arma) return; e.arm = 0; cancelar(e); e.carrera = null; e.fijo = 0; e.hielo = e.aturdido = e.aire = 0; e.quema = null; e.frio = 0; e.caida = null; e.espiritu = 8; e.vel = 135; e.cd = .9; e.cdSalto = 1.2; e.piel = { sprite: 'espiritu', esc: 2.1, alfa: .82 };
    e.restos = PARTES.map((q, i) => { const a = i * TAU / 6 + azar(-.3, .3), l = azar(45, 95); return { q, x0: e.x, y0: e.y - 40, x: e.x + Math.cos(a) * l, y: e.y + Math.sin(a) * l * .7, g: azar(-1.6, 1.6), t: 0 }; });
    sacudir(9); micro = .08; polvo(e.x, e.y, 30, 230); onda('hielo', e.x, e.y, 110); decir('Se desarmó: pégale al espíritu'); },
  tick(e, dt, quieto) {
    vigilar(e, dt); if (e.restos) for (const r of e.restos) r.t += dt;
    if (e.carrera) { mueveCarrera(e, dt); return true; }
    if (e.arma) { e.arma -= dt; if (e.arma <= 0) { e.arma = 0; e.restos = null; e.piel = null; e.arm = e.armMax; e.vuelta++; e.vel = 70 + 10 * Math.min(4, e.vuelta); e.fijo = 0; e.cd = .5; sacudir(6); polvo(e.x, e.y, 20); onda('tierra', e.x, e.y, 80); } return true; }
    if (e.espiritu > 0) { e.espiritu -= dt; if (Math.random() < .5) chispas('hielo', e.x + azar(-16, 16), e.y, 1, 16, 20);
      if (e.espiritu <= 0) { e.espiritu = 0; cancelar(e); e.hielo = e.aturdido = e.aire = 0; e.arma = e.fijo = 1.2; for (const r of e.restos) { r.vuelve = true; r.t = 0; } return true; }
      // Esquiva hacia un lado
      e.cdSalto -= dt; if (!quieto && e.cdSalto <= 0 && e.prep <= 0 && P.hp > 0 && dist(e, P) < 330) { e.cdSalto = azar(1.5, 2.3); correr(e, mejorA(e, Math.atan2(P.y - e.y, P.x - e.x), 1.6), 120, 640); e.fijo = 0; return true; } }
    else { const atras = difAng(e.mira, Math.atan2(P.y - e.y, P.x - e.x)) > 1.3 && dist(e, P) < 190; e.espalda = atras ? e.espalda + dt : Math.max(0, e.espalda - dt); }
  },
  gira(e, a, dt) { if (e.espiritu > 0) return a; const d = Math.atan2(Math.sin(a - e.mira), Math.cos(a - e.mira)), m = (.95 + .1 * e.vuelta) * dt * e.lentoM; return e.mira + lim(d, -m, m); },
  ia(e, d, a) {
    if (e.espiritu > 0) { if (e.cd <= 0 && d < 460) ATQ_ESPIRITU[elige(e, d < 330 ? ['paso', 'abanico'] : ['abanico'])](e, a); return d > 190 ? 1 : d < 120 ? -1 : 0; }
    if (e.cd <= 0) { const frente = difAng(e.mira, a) < .5; if (e.espalda > 2.6) { e.espalda = 0; ATQ_ARMADURA.giro(e); } else if (frente) ATQ_ARMADURA[elige(e, d < 170 ? ['tajo', 'estocada'] : d < 400 ? ['estocada', 'onda'] : ['onda'])](e); if (e.vuelta) e.cd *= .92 ** Math.min(4, e.vuelta); }
    return d > 105 ? 1 : 0;
  },
  orden(e, orden) { for (const r of e.restos ?? []) { const p = Math.min(1, r.t / (r.vuelve ? 1.1 : .45)), q = r.vuelve ? 1 - p * p : p, bx = r.vuelve ? e.x : r.x0, by = r.vuelve ? e.y - 40 : r.y0, x = bx + (r.x - bx) * q, y = by + (r.y - by) * q - (r.vuelve ? 0 : Math.sin(PI * p) * 60);
      orden.push({ y: Math.max(y, r.y - 20), p: () => { const s = SPR.jefe_cripta?.walk, [sx, sy, w, h] = r.q; if (!s) return; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(r.g * q); g.drawImage(s.img, sx, 128 + sy, w, h, -w * 1.25, -h * 1.25, w * 2.5, h * 2.5); g.restore(); } }); } }
};

// Cuánto pega y cada cuánto ataca cada boss, para ajustar sin tocar ataque por ataque
const DUREZA = { ogro: { dano: 1, cd: 1 }, magoViejo: { dano: 1.9, cd: .35 }, armadura: { dano: 1.7, cd: .45 } };
const JEFE = { ogro: OGRO, magoViejo: MAGO_VIEJO, armadura: ARMADURA };
function sumarBoss(k, J, dureza) { JEFE[k] = J; DUREZA[k] = dureza; IA[k] = (e, d, a) => { const antes = e.cd, m = J.ia(e, d, a); if (e.cd > antes) e.cd *= DUREZA[k].cd * (RUN && CURVA[RUN.tier]?.[RUN.tema]?.cd || 1); return m; }; }
for (const k in JEFE) sumarBoss(k, JEFE[k], DUREZA[k]);
// Cada ataque deja su nombre para el registro de peleas
const NOMBRES = { garrote: 'Garrotazo', pisoton: 'Pisotón', cadena: 'Latigazo de cadena', embestida: 'Embestida', piedra: 'Piedras', gancho: 'Gancho', lanzas: 'Lanzas de hielo', cerco: 'Cerco de hielo', zona: 'Zona de hielo', rafaga: 'Ráfaga', meteoros: 'Meteoros', salto: 'Salto de fuego', puas: 'Púas', muro: 'Muro', erupcion: 'Erupción', tajo: 'Tajo', estocada: 'Estocada', onda: 'Onda de espada', giro: 'Giro', paso: 'Paso del espíritu', abanico: 'Abanico del espíritu' };
const nombrar = (...listas) => { for (const L of listas) for (const k in L) { const f = L[k]; L[k] = (e, a) => { NOM = NOMBRES[k]; f(e, a); NOM = null; }; } };
nombrar(ATQ_OGRO, ...Object.values(ATQ_MAGO), ATQ_ARMADURA, ATQ_ESPIRITU);

/* ---------- Enganches con el motor ---------- */
function teñir(de, a, color, op = 'source-atop') {
  if (SPR[a] || !SPR[de]) return; SPR[a] = {};
  for (const an in SPR[de]) { const s = SPR[de][an], k = document.createElement('canvas'); k.width = s.img.width; k.height = s.img.height; const q = k.getContext('2d'); q.drawImage(s.img, 0, 0); q.globalCompositeOperation = op; q.fillStyle = color; q.fillRect(0, 0, k.width, k.height); SPR[a][an] = { ...s, img: k }; }
}
function prepararBoss() {
  PILARES = []; FINAL = null; P.lento = 0; if (M.anotada) ceroM(); if (!GRUPOS[grupo].solo) return;
  ceroM();
  for (const m of CICLO) teñir('magnus_' + m, 'viejo_' + m, 'rgba(24,14,34,.42)'); teñir('esqueleto', 'espiritu', 'rgba(120,190,225,.62)');
  P.y = CY + 330; P.mira = -PI / 2; for (const e of E) JEFE[e.t]?.nace(e);
}
// La cámara se corre hacia el boss para que siempre se vea, sin perder al jugador
let camB = [0, 0];
function miraBoss() {
  const e = E.find(e => e.d.solo), q = e && P.hp > 0 ? [lim((e.x - P.x) * .5, -VW * .3, VW * .3), lim((e.y - P.y) * .5 - 25 - (altoDe(e.d) - 105) * .35, -VH * .31, VH * .16)] : [0, 0];
  if (!pausado) camB = camB.map((v, i) => v + (q[i] - v) * .07); return camB;
}
function vencer(e) { anotarPelea('ganó'); FINAL = { nombre: e.d.nombre, seg: T - (e.t0 ?? T), hp: Math.ceil(P.hp) }; EP = []; AV = []; e.restos = null; for (const o of E) if (o !== e) { o.muerto = true; chispas('tierra', o.x, o.y, 8); } }
function tickBoss(dt) { if (dt > 0) { const k = Math.min(1, dt * 9); P.vxr = (P.vxr || 0) + (lim((P.x - (P.xa ?? P.x)) / dt, -260, 260) - (P.vxr || 0)) * k; P.vyr = (P.vyr || 0) + (lim((P.y - (P.ya ?? P.y)) / dt, -260, 260) - (P.vyr || 0)) * k; P.xa = P.x; P.ya = P.y; } P.lento = Math.max(0, (P.lento || 0) - dt); if (P.hp > 0) { for (const p of PILARES) aparta(P, p, 40); for (const o of E) if (o.t === 'arbol') aparta(P, o, 34); } }
function ordenBoss(orden) { for (const t of TRONCOS) orden.push({ y: t.y, p: () => pintaTronco(t) }); for (const e of E) mente(e)?.orden?.(e, orden); if (!E.length && PILARES.length) for (const p of PILARES) orden.push({ y: p.y, p: () => pintaPilar(p) }); }
function pintaTiro(p) {
  if (p.forma === 'barro' || p.forma === 'cristal') return pintaTiroPropio(p);
  if (p.forma === 'filo') { sombra(p.x, p.y, p.r, .25); g.save(); g.translate(p.x, p.y - 24); g.rotate(p.a); for (const [k, c] of [[1.25, 'rgba(70,96,120,.55)'], [1, 'rgba(206,222,236,.95)']]) { const r = p.r * k; g.fillStyle = c; g.beginPath(); g.moveTo(-r * .5, -r); g.quadraticCurveTo(r * 1.1, 0, -r * .5, r); g.quadraticCurveTo(r * .25, 0, -r * .5, -r); g.fill(); } g.restore(); return; }
  sombra(p.x, p.y, 10, .3); if (p.forma !== 'lanza') { pintaBola(p.el, p.x, p.y - 26, 11, T * 8); return; }
  g.save(); g.translate(p.x, p.y - 26); g.rotate(p.a); for (const [l, w, t] of [[56, 13, 'osc'], [48, 9, 'base'], [34, 4, 'luz']]) { g.fillStyle = rgba(p.el, t, 1); g.beginPath(); g.moveTo(l * .55, 0); g.lineTo(l * .1, -w); g.lineTo(-l, 0); g.lineTo(l * .1, w); g.fill(); } g.restore();
}
function hudBoss() {
  if (FINAL) { if (typeof FIN !== 'undefined' && FIN) return; texto('Vencido: ' + FINAL.nombre.toLowerCase(), VW / 2, VH * .24, 32, '#ece5d6'); texto(`En ${Math.round(FINAL.seg)} s y con ${FINAL.hp} de vida. ${modo === 'aventura' ? 'Jefe derrotado. Portal abierto (E): bajar o volver a la pieza.' : 'Enter para pelear de nuevo, C para copiar el resumen.'}`, VW / 2, VH * .24 + 28, 17, '#ece5d6'); return; }
  const e = E.find(e => e.d.solo); if (!e || TUT) return; const w = Math.min(560, VW - 60), x = VW / 2 - w / 2, y = 40;
  texto(e.d.nombre, VW / 2, y - 9, 20, '#ece5d6'); g.fillStyle = 'rgba(12,10,7,.9)'; g.fillRect(x - 3, y - 3, w + 6, 20); g.fillStyle = '#a34a3c'; g.fillRect(x, y, w * lim(e.hp / e.max, 0, 1), 14);
  if (e.exp > 0) { g.fillStyle = `rgba(255,236,190,${.25 + .2 * Math.sin(T * 14)})`; g.fillRect(x, y, w * lim(e.hp / e.max, 0, 1), 14); }
  g.fillStyle = '#ece5d6'; for (const m of JEFE[e.t].marcas) if (e.hp / e.max > m) g.fillRect(x + w * m - 1, y, 2, 14);
  const v2 = JEFE[e.t].barra ? JEFE[e.t].barra(e) : e.t === 'armadura' ? (e.espiritu > 0 ? [e.espiritu / 8, '#9fd6ee', 'Espíritu expuesto'] : [e.arm / e.armMax, '#a9adb5', 'Armadura']) : e.escu > 0 ? [e.escu / e.escuMax, 'rgb(216,192,142)', 'Escudo'] : e.exp > 0 ? [e.exp / 3.4, '#ecd9a0', 'Expuesto: recibe 50% más'] : null;
  if (v2) { g.fillStyle = 'rgba(12,10,7,.9)'; g.fillRect(x - 3, y + 17, w + 6, 10); g.fillStyle = v2[1]; g.fillRect(x, y + 19, w * lim(v2[0], 0, 1), 6); texto(v2[2], VW / 2, y + 42, 14, '#ece5d6'); }
  estadosBoss(e, x, v2 ? y + 50 : y + 26, w);
}
addEventListener('keydown', ev => { if (ev.key === 'Enter' && FINAL && !pausado && ev.target.tagName !== 'BUTTON') reiniciar(); });

/* ---------- Registro de peleas y resumen para copiar ---------- */
let PELEAS = []; try { PELEAS = JSON.parse(localStorage.getItem('salaMagosPeleas')) ?? []; } catch { }
const guardarPeleas = () => { try { localStorage.setItem('salaMagosPeleas', JSON.stringify(PELEAS)); } catch { } };
const pct = v => Math.round(100 * v) + '%';
// Foto de las métricas actuales, en texto listo para pegar
function lineasM() {
  const seg = Math.max(1, T - (M.t0 ?? T)), K = kit(), l = [], corto = k => nombreClave(k)[0];
  l.push('Mago de ' + mago + ': ' + K.map((h, i) => { if (h.forma === 'vacia') return `${i + 1} vacía`; const p = h.puntos, x = [p.dano && 'daño+' + p.dano, p.cooldown && 'cd+' + p.cooldown, p.cantidad && 'cant+' + p.cantidad].filter(Boolean).join(' '); return `${i + 1} ${corto(h.forma + '|' + h.elemento)}${x ? ' (' + x + ')' : ''}`; }).join(', '));
  l.push(`Daño ${Math.round(M.total)}, DPS ${Math.round(M.total / Math.max(1, M.combate))} (máx ${Math.round(M.pico)}), aprovechando estado ${pct(Math.min(1, M.cond / Math.max(1, M.total)))}, control ${num(M.control)} s, ultis ${M.ultis}, volteretas ${M.volteretas}${M.choques ? ', choques contra pilares ' + M.choques : ''}`);
  for (const [k, h] of Object.entries(M.habs).sort((a, b) => b[1].dano - a[1].dano)) l.push(`- ${corto(k)}: ${h.lanz} usos, ${h.lanz ? num(h.golpes / h.lanz) : '-'} impactos y ${h.lanz ? Math.round(h.dano / h.lanz) : '-'} de daño por uso, ${pct(h.dano / Math.max(1, M.total))}`);
  const de = Object.entries(M.dePor).sort((a, b) => b[1].v + b[1].abs - a[1].v - a[1].abs);
  l.push(`Recibido ${Math.round(M.recibido)}, absorbido ${Math.round(M.absorbido)}${de.length ? ': ' + de.map(([k, d]) => `${k} ×${d.n} (${Math.round(d.v + d.abs)})`).join(', ') : ''}`);
  const b = Object.entries(M.bajas); if (b.length && !GRUPOS[grupo].solo) l.push('Bajas: ' + b.map(([t, x]) => `${ENEMIGOS[t].nombre} ${x.n} (${num(x.seg / x.n)} s)`).join(', '));
  const base = S_BASE, aj = RITMO.filter(([k]) => Math.abs(S[k] - base[k]) > .001).map(([k, n]) => `${n} ${num(S[k], 2)}`);
  if (opc.inmortal) aj.push('sin recibir daño'); if (opc.sinCd) aj.push('sin cooldowns'); if (opc.pasivos) aj.push('enemigos no atacan'); if (aj.length) l.push('Ajustes: ' + aj.join(', '));
  return { seg: Math.round(seg), l };
}
function anotarPelea(fin) {
  if (TUT || !GRUPOS[grupo].solo || M.anotada || !M.total && !M.recibido) return; M.anotada = true;
  const e = E.find(e => e.d.solo), { seg, l } = lineasM(), queda = fin === 'ganó' ? 0 : e ? Math.max(0, e.hp / e.max) : 0;
  PELEAS.push({ boss: GRUPOS[grupo].nombre, fin, seg, queda, hp: Math.max(0, Math.ceil(P.hp)), mato: fin === 'cayó' ? M.mato : null, mago, l }); PELEAS = PELEAS.slice(-20); guardarPeleas();
}
// Si se reinicia o cambia de sala a mitad de pelea, igual queda anotada
function dejarPelea() { if (E.some(e => e.d.solo) && M.t0 !== null && T - M.t0 > 8) anotarPelea('abandonó'); }
const titulo = p => `${p.boss}: ${p.fin} a los ${p.seg} s` + (p.fin === 'ganó' ? `, con ${p.hp} de vida` : `, al jefe le quedaba ${pct(p.queda)}`) + (p.mato ? `, lo mató ${p.mato}` : '');
function resumen() {
  const out = ['SALA DE MAGOS', ...lineasRuns()];
  if (!M.anotada && (M.total || M.recibido)) { const { seg, l } = lineasM(); out.push('', `Sala actual (${GRUPOS[grupo].nombre}, ${seg} s, caídas ${M.muertes})`, ...l); }
  PELEAS.slice().reverse().forEach((p, i) => out.push('', `Pelea ${PELEAS.length - i}. ${titulo(p)}`, ...p.l));
  return out.length > 1 ? out.join('\n') : '';
}
async function copiarResumen() {
  const s = resumen(), b = $('bCopiar'), listo = t => { b.textContent = t; decir(t); clearTimeout(b.reloj); b.reloj = setTimeout(() => b.textContent = 'Copiar resumen (C)', 2500); }; if (!s) return listo('Aún no hay nada que copiar');
  let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch { }
  const c = $('copia'); if (!ok) { c.hidden = false; c.value = s; c.focus(); c.select(); try { ok = document.execCommand('copy'); } catch { } }
  if (ok) { c.hidden = true; document.activeElement?.blur?.(); listo('Copiado'); }
  else { document.querySelector('[data-t=met]').click(); c.focus(); c.select(); listo('Ctrl+C o Cmd+C para copiar'); }
}
function borrarPeleas() { PELEAS = []; guardarPeleas(); pintarPeleas(); }
let ultPeleas = null;
function pintarPeleas() {
  const k = PELEAS.map(titulo).join('|'); if (k === ultPeleas) return; ultPeleas = k;
  $('peleas').replaceChildren(...PELEAS.slice().reverse().map(p => { const d = document.createElement('p'); d.textContent = titulo(p); return d; })); if (!PELEAS.length) $('peleas').textContent = 'Cada pelea contra un jefe queda anotada aquí.';
  $('bBorrar').hidden = !PELEAS.length;
}
addEventListener('keydown', ev => { if (ev.key.toLowerCase() === 'c' && !ev.ctrlKey && !ev.metaKey && !ev.repeat && !['SELECT', 'TEXTAREA', 'INPUT'].includes(ev.target.tagName)) copiarResumen(); });
