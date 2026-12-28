'use strict';
// Los bosses de las tres runs nuevas: Humud, Goulem y Unsunny. Vida, tamaño y velocidad en datos.js; ataques aquí.
Object.assign(NOMBRES, { manotazo: 'Manotazo', derrumbe: 'Derrumbe', escupo: 'Escupo', copia: 'Copia tuya', mazazo: 'Mazazo', penasco: 'Peñasco', aplauso: 'Aplauso', cabezazo: 'Cabezazo', avalancha: 'Avalancha', barrido: 'Barrido de rama', raices: 'Raíces', frutos: 'Frutos' });
const doble = (e, v) => { if (e.exp > 0) v *= 1.5; return [v, v]; };

/* ---------- 4. Humud ---------- */
const ATQ_HUMUD = {
  // La mano se le pega al piso: es el momento de pegarle
  manotazo(e) { const a = hacia(e, adelante(.3)); e.mira = a; preparar(e, .8, 1.6); avisar(e, { k: 'linea', a, len: 330 * e.tam, an: 108, dano: 28, dur: .8, fn(v) { pega(v); sacudir(6); for (const l of [150, 230, 300]) { const q = frente(v, a, l * e.tam); gotas(q.x, q.y, 10, 170); } e.clavado = e.exp = 1.6; } }); },
  // Se derrite, viaja como charco y sale debajo de uno
  derrumbe(e) { preparar(e, .6, 2); luego(.55, () => { if (e.muerto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0) return; e.golpe = e.prep = 0; e.oculto = true; e.viaje = 2.2 - .2 * e.etapa; e.huella = null; gotas(e.x, e.y, 26, 220, MORA); decir('Se derritió: hay que moverse'); }); },
  escupo(e) { const n = 3 + e.etapa; preparar(e, .5 + n * .2, 1.5); for (let i = 0; i < n; i++) luego(.35 + i * .2, () => { if (e.muerto || e.oculto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0) return; const q = i % 2 ? adelante(.9) : { x: B.x + azar(-80, 80) * (i > 0), y: B.y + azar(-70, 70) * (i > 0) }; NOM = 'Escupo'; barro(e, q.x, q.y, 68, 17, .9, 8); NOM = null; }); },
  // Repite en barro el tipo de la última habilidad que uno usó
  copia(e, a) { const k = P.ultTecla ?? 0; decir('Copia al mago');
    if (k === 0) { preparar(e, .7, 1.4); for (let i = -2; i <= 2; i++) avisar(e, { k: 'linea', a: a + i * .22, len: 620, an: 30, dur: .7, fn: v => tiro(e, v.a, { forma: 'barro', v: 520, len: 620, r: 14, dano: 13 }) }); }
    else if (k === 1) { preparar(e, .8, 1.5); avisar(e, { k: 'cono', a, len: 330, med: .75, dano: 26, dur: .8, fn(v) { pega(v); sacudir(5); for (let i = 0; i < 9; i++) { const q = frente(v, a + azar(-.6, .6), azar(90, 310)); gotas(q.x, q.y, 5, 110); } } }); }
    else if (k === 2) { preparar(e, .7, 1.2); avisar(e, { k: 'linea', a, len: 520, an: 92, dur: .7, fn(v) { let u = 0; correr(e, v.a, 500, 800, { dano: 26, alAvanzar(e) { if (T - u > .09) { u = T; charco(e.x, e.y, 40, 5); } } }); } }); }
    else { preparar(e, 1.35, 1.8); avisar(e, { k: 'circulo', r: 250, dano: 38, dur: 1.35, fn(v) { pega(v); sacudir(9); onda('tierra', v.x, v.y, 260, .5); for (let i = 0; i < 16; i++) { const q = frente(v, i * TAU / 16, azar(120, 240)); gotas(q.x, q.y, 5, 160); if (i % 4 === 0) charco(q.x, q.y, 46, 5); } } }); }
  }
};
const HUMUD = {
  marcas: [.75, .5, .25],
  nace(e) { e.etapa = 0; e.cd = 1; this.talla(e); },
  talla(e) { e.tam = 1 - .11 * e.etapa; e.r = 46 * e.tam; e.vel = 62 + 17 * e.etapa; e.piel = { esc: 1.6 * e.tam }; },
  recibe: doble,
  // Pierde tres pedazos que vuelven arrastrándose; cada uno que llega lo cura
  partir(e) { e.etapa++; this.talla(e); cancelar(e); e.clavado = 0; e.carrera = null; e.ruge = .8; e.fijo = .8; sacudir(8); gotas(e.x, e.y, 40, 280, MORA); decir('Se le cayeron pedazos: no dejes que vuelvan'); const a0 = azar(0, TAU);
    for (let i = 0; i < 3; i++) { const a = a0 + i * TAU / 3, l = 330, o = cria('pedazo', e.x, e.y); o.sale = 0; const x = lim(e.x + Math.cos(a) * l, 60, MW - 60), y = lim(e.y + Math.sin(a) * l * .8, 80, MH - 60); correr(o, Math.atan2(y - e.y, x - e.x), Math.hypot(x - e.x, y - e.y), Math.hypot(x - e.x, y - e.y) / .6, { arco: 130, fin(o) { gotas(o.x, o.y, 8); } }); } },
  tick(e, dt, quieto) {
    if (e.carrera) { mueveCarrera(e, dt); return true; }
    if (e.oculto) { e.viaje -= dt; const a = hacia(e, P), v = (235 + 25 * e.etapa) * S.velEn; if (e.viaje > 0) { e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt; if (!e.huella || dist(e, e.huella) > 90) { e.huella = { x: e.x, y: e.y }; charco(e.x, e.y, 44, 6); } if (dist(e, P) < 24) e.viaje = 0; }
      if (e.viaje <= 0 && !e.sube) { e.sube = true; avisar(e, { nom: 'Derrumbe', k: 'circulo', r: 140 * e.tam, dano: 30, dur: .7, fn(v) { pega(v); e.oculto = e.sube = false; e.sale = 0; e.cd = .7; gotas(v.x, v.y, 34, 260, MORA); sacudir(8); } }); } return true; }
    if (e.ruge > 0) { e.ruge -= dt; return true; }
    if (!quieto && e.etapa < 3 && e.hp < e.max * this.marcas[e.etapa]) { this.partir(e); return true; }
  },
  ia(e, d, a) {
    if (e.cd <= 0 && d < 800) { const ops = d < 300 ? ['manotazo', 'escupo', 'derrumbe'] : ['escupo', 'derrumbe']; if (e.etapa >= 3) ops.push('copia', 'copia'); ATQ_HUMUD[elige(e, ops)](e, a); }
    return d > 120 ? 1 : 0;
  },
  encima(e) { if (e.oculto) { sombra(e.x, e.y, 70); ola(e.x, e.y, 1.9 * e.tam); } }
};
RASGO.pedazo = {
  tick(e, dt, quieto) { if (quieto || e.carrera) return; const h = E.find(o => o.t === 'humud' && !o.muerto); if (!h) { e.muerto = true; return true; } const a = hacia(e, h); e.mira = a; e.anda = true; e.paso += dt * 7; const v = e.d.vel * e.lentoM * S.velEn; e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt;
    if (dist(e, h) < h.r + e.r + 6 && !h.oculto) { e.muerto = true; const c = h.max * .04; h.hp = Math.min(h.max, h.hp + c); NU.push({ x: h.x, y: h.y - 150, v: '+' + Math.round(c), el: 'tierra', t: 0 }); gotas(h.x, h.y, 12, 120); } return true; },
  muere(e) { gotas(e.x, e.y, 16, 150, MORA); }
};
IA.pedazo = () => 0;

/* ---------- 5. Goulem ---------- */
let ROCAS = [];
// Usar un brazo lo deja enterrado un momento: ahí el daño también lo va rompiendo
const clava = (e, b, t) => { e.clavado = t; e.usa = b; };
const ATQ_GOULEM = {
  mazazo(e, a) { preparar(e, .95, 1.5); const q = frente(e, a, 96); avisar(e, { k: 'circulo', ...q, r: 122, dano: 32, dur: .95, fn(v) { pega(v); chasquido(v.x, v.y, 118, 12); sacudir(9); clava(e, 'd', 1.6); aro(v.x, v.y, { nom: 'Onda del mazazo', v: 300, max: 520, dano: 17, r0: 110, piezas: 30 }); } }); },
  penasco(e) { preparar(e, .9, 1.4); const D = .95; luego(.8, () => { if (e.muerto || e.hielo > 0 || e.aturdido > 0 || e.aire > 0) return; const q = adelante(D, .8); clava(e, 'i', 1.5); lanzaArco(e, q.x, q.y, { nom: 'Peñasco', r: 104, dano: 30, dur: D, alto: 210, alCaer(v) { chasquido(v.x, v.y, 100, 10); sacudir(8); for (let i = 0; i < 5; i++) { const b = i * TAU / 5 + .4; avisar(SUELTO, { nom: 'Esquirlas del peñasco', k: 'linea', x: v.x, y: v.y, a: b, len: 210, an: 34, dano: 13, dur: .45, fn(w) { pega(w); for (let j = 2; j < 6; j++) pieza('tierra', w.x + Math.cos(b) * j * 38, w.y + Math.sin(b) * j * 38, azar(18, 28), .5); } }); } }, pinta: (X, Y, p) => pintaRoca(X, Y, 34, p * 7) }); }); },
  // Dos hileras de piedra que se cierran: hay que salir hacia los lados
  aplauso(e, a) { preparar(e, 1.05, 1.7); const len = 560, an = 260; avisar(e, { k: 'linea', a, len, an, dano: 34, dur: 1.05, fn(v) { pega(v); sacudir(9); for (let i = 1; i < 12; i++) { const q = frente(v, a, i * 48); pieza('tierra', q.x, q.y, azar(44, 62), .7); polvo(q.x, q.y, 3, 120); } clava(e, Math.random() < .5 ? 'd' : 'i', 1.7); } }); const { x, y } = e, c = Math.cos(a), s = Math.sin(a);
    vis(1.05, 1, p => { if (e.muerto || e.prep <= 0) return; const o = an / 2 * (p < .55 ? 1 : 1 - ((p - .55) / .45) ** 2), h = 44 * Math.min(1, p * 4); for (const l of [-1, 1]) for (let i = 1; i < 11; i++) pintaPieza('tierra', x + c * i * 52 - s * o * l, y + s * i * 52 + c * o * l, h + (i % 3) * 8, 1, i); }, y + 40); },
  cabezazo(e, a) { preparar(e, .7, 1.3); avisar(e, { k: 'linea', a, len: 350, an: 104, dur: .7, fn(v) { correr(e, v.a, 330, 700, { dano: 26, fin(e) { sacudir(5); chasquido(e.x, e.y, 70, 6); } }); } }); },
  // Se hace bola y rebota tres veces; el camino queda marcado. Al parar queda mareado
  avalancha(e, a) { e.cdAv = 13; preparar(e, 1.25, 1.2); const tr = []; let x = e.x, y = e.y, b = a; for (let i = 0; i < 4; i++) { let l = 0; const c = Math.cos(b), s = Math.sin(b), m = 60; while (l < 640 && !(l > 20 && (x + c * l < m || x + c * l > MW - m || y + s * l < m + 20 || y + s * l > MH - m))) l += 8; tr.push({ x, y, a: b, l }); x += c * l; y += s * l; const px = x < m + 10 || x > MW - m - 10, py = y < m + 30 || y > MH - m - 10; b = px ? Math.atan2(s, -c) : py ? Math.atan2(-s, c) : Math.atan2(P.y - y, P.x - x); }
    let ac = 0; tr.forEach((q, i) => { avisar(i ? SUELTO : e, { nom: 'Avalancha', k: 'linea', x: q.x, y: q.y, a: q.a, len: q.l, an: 112, dur: 1.25 + ac, fn() { if (i) return; rueda(0); } }); ac += q.l / 900; });
    const rueda = i => { if (e.muerto) return; const q = tr[i]; if (!q) { e.rueda = false; e.exp = e.aturdido = 3.6; M.control += 3.6; decir('Quedó mareado: aprovecha'); return; } e.rueda = true; correr(e, q.a, q.l, 900, { dano: 36, nom: 'Avalancha', alAvanzar(e) { if (Math.random() < .6) polvo(e.x, e.y, 2, 80); }, fin(e) { sacudir(9); chasquido(e.x, e.y, 90, 8); rueda(i + 1); } }); }; }
};
const GOULEM = {
  marcas: [.25],
  nace(e) { e.brazos = { d: 1, i: 1 }; e.fuerzaBrazo = 230 * S.vidaEn * escVida; e.cdAv = 0; e.sin = 0; ROCAS = [[-430, -250], [450, -210], [-300, 290]].map(([x, y]) => ({ x: CX + x, y: CY + y })); },
  viste(e) { const { d, i } = e.brazos; e.piel = { sprite: d > 0 ? i > 0 ? 'goulem' : 'goulem_i' : i > 0 ? 'goulem_d' : 'goulem_n' }; },
  recibe(e, v) { const b = e.usa; if (e.clavado > 0 && b && e.brazos[b] > 0) { e.brazos[b] -= v / e.fuerzaBrazo; if (e.brazos[b] <= 0) luego(0, () => this.pierde(e, b)); } return doble(e, v); },
  pierde(e, b) { if (e.muerto) return; e.brazos[b] = 0; e.clavado = 0; e.usa = null; this.viste(e); e.sin = 10; sacudir(9); polvo(e.x, e.y, 30, 240); chasquido(e.x, e.y, 90, 8);
    if (!e.brazos.d && !e.brazos.i) { cancelar(e); e.caido = 0; e.exp = e.tumba = 5; decir('Perdió los dos brazos: se derrumbó'); } else { e.cd = .8; decir(b === 'd' ? 'Brazo del mazazo roto' : 'Brazo del peñasco roto'); } },
  barra(e) { return e.exp > 0 && !(e.clavado > 0) ? [e.exp / 5, '#ecd9a0', 'Expuesto: recibe 50% más'] : [(e.brazos.d + e.brazos.i) / 2, '#8fa9ad', e.clavado > 0 && e.usa ? 'Brazos: el que tiene enterrado se puede romper' : 'Brazos']; },
  tick(e, dt, quieto) {
    if (e.carrera) { mueveCarrera(e, dt); return true; }
    if (e.tumba > 0) { e.tumba -= dt; e.caido = e.tumba > .45 ? Math.min(.44, e.caido + dt) : Math.max(.01, e.tumba); if (e.tumba <= 0) { e.caido = 0; e.cd = .5; sacudir(5); } return true; }
    if (e.arma2 > 0) { if (quieto) return; e.arma2 -= dt; if (Math.random() < .5) polvo(e.x + azar(-50, 50), e.y - 10, 1, 60); if (e.arma2 <= 0) { e.brazos[e.brazos.d > 0 ? 'i' : 'd'] = 1; this.viste(e); e.sin = 10; e.cd = .5; sacudir(6); onda('tierra', e.x, e.y, 110); decir('Se puso otro brazo'); } return true; }
    if (e.brazos.d > 0 && e.brazos.i > 0 || quieto || e.prep > 0 || e.clavado > 0) return;
    // Sin un brazo, cada 10 s va a buscar una roca de repuesto
    e.sin -= dt; if (e.sin > 0 || !ROCAS.length) return; const r = ROCAS.slice().sort((a, b) => dist(a, e) - dist(b, e))[0], a = hacia(e, r); e.mira = a; e.anda = true; e.paso += dt * 9; const v = 128 * S.velEn * e.lentoM; e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt; if (dist(e, r) < 62) { ROCAS = ROCAS.filter(o => o !== r); e.arma2 = e.exp = 2.2; decir('Se está poniendo una roca: pégale'); } return true;
  },
  ia(e, d, a) {
    if (e.cd <= 0) { const b = e.brazos, ops = []; if (e.hp < e.max * .25 && e.cdAv <= 0) ops.push('avalancha'); else { if (b.d > 0 && d < 260) ops.push('mazazo'); if (b.i > 0 && d > 130) ops.push('penasco'); if (b.d > 0 && b.i > 0 && d < 480) ops.push('aplauso'); if (!b.d && d < 420 || !ops.length && d < 420) ops.push('cabezazo'); }
      if (ops.length) { e.usa = null; ATQ_GOULEM[ops.length > 1 ? elige(e, ops) : ops[0]](e, a); } }
    return d > 120 ? 1 : 0;
  },
  orden(e, orden) { for (const r of ROCAS) orden.push({ y: r.y, p: () => { sombra(r.x, r.y + 3, 34); pintaRoca(r.x, r.y - 18, 28, r.x); pintaRoca(r.x + 25, r.y - 6, 13, r.y); } }); },
  encima(e) { if (e.rueda) pintaRoca(e.x, e.y - 48, 62, T * 11); }
};
{ const t = GOULEM.tick; GOULEM.tick = function (e, dt, q) { e.cdAv -= dt; return t.call(this, e, dt, q); }; }

/* ---------- 6. Unsunny ---------- */
const arboles = () => E.filter(o => o.t === 'arbol' && !o.muerto);
const ATQ_UNSUNNY = {
  // Bota los árboles que pilla, y cada uno cae hacia afuera
  barrido(e, a) { preparar(e, .9, 1.5); avisar(e, { k: 'cono', a, len: 330, med: 1, dano: 28, dur: .9, fn(v) { pega(v); sacudir(6); for (let i = -4; i <= 4; i++) { const q = frente(v, a + i * .22, 290); gotas(q.x, q.y, 3, 120, HOJAS_SECAS); }
      for (const o of arboles()) if (dist(o, v) < 350 && difAng(a, hacia(v, o)) < 1.1) { o.muerto = true; arbolCae(SUELTO, o.x, o.y, hacia(v, o), 330, 25, .75); } } }); },
  raices(e) { preparar(e, unsunnySuave() ? 1.6 : 1.35, unsunnySuave() ? 2 : 1.6); for (let i = 0; i < 3; i++) luego(i * .42, () => { if (e.muerto || e.prep <= 0) return; const a = hacia(e, adelante(.8, i ? 1 : 0)); e.mira = a; NOM = 'Raíces'; for (const o of e.etapa ? [-.24, .24] : [0]) raizLinea(e, e.x, e.y, a + (i === 1 ? o * 1.6 : o), 760, 20, unsunnySuave() ? 1.05 : .8); NOM = null; }); },
  frutos(e) { const n = 6 + 2 * e.etapa; preparar(e, .8, 1.5); for (let i = 0; i < n; i++) luego(.25 + i * .15, () => { if (e.muerto) return; const q = i % 3 === 0 ? adelante(.9) : { x: P.x + azar(-170, 170), y: P.y + azar(-140, 140) }; lanzaArco(e, q.x, q.y, { nom: 'Frutos', r: 62, dano: 17, dur: 1, alto: 230, alCaer(v) { gotas(v.x, v.y, 12, 150, ['#5c2430', '#8e3b3a', '#c9743f']); onda('fuego', v.x, v.y, 60, .3); }, pinta: (X, Y) => { g.fillStyle = '#2a1216'; g.beginPath(); g.arc(X, Y, 14, 0, TAU); g.fill(); g.fillStyle = '#8e3b3a'; g.beginPath(); g.arc(X - 1, Y - 1, 11, 0, TAU); g.fill(); g.fillStyle = '#d98a4c'; g.beginPath(); g.arc(X - 4, Y - 5, 4, 0, TAU); g.fill(); g.fillStyle = '#4d6a35'; g.fillRect(X - 1, Y - 20, 8, 5); } }); }); }
};
const HOJAS_SECAS = ['#7a4a22', '#94602a', '#3f6a34'];
// En el Bosque de tier 1 las raíces avisan antes y los aros van más lentos y con huecos más anchos. No aplica a Trifter, a tier 2 ni a tier 3.
const unsunnySuave = () => RUN?.tema === 'bosque' && RUN.tier === 1;
const UNSUNNY = {
  marcas: [.66, .33],
  nace(e) { e.etapa = 0; e.cd = 1; e.cdS = 2.5; e.planta = 0; },
  // Cada árbol en pie le quita 8 % al daño que recibe
  recibe(e, v) { return doble(e, v * (1 - .08 * Math.min(5, arboles().length))); },
  barra(e) { const n = Math.min(5, arboles().length); return n ? [n / 5, '#7fa35a', `${n} ${n > 1 ? 'árboles lo protegen' : 'árbol lo protege'}: ${n * 8}% menos daño`] : null; },
  sembrar(e) { for (let i = 0; i < 12; i++) { const b = azar(0, TAU), l = azar(190, 400), x = lim(e.x + Math.cos(b) * l, 90, MW - 90), y = lim(e.y + Math.sin(b) * l * .8, 130, MH - 70); if (E.some(o => dist(o, { x, y }) < 90) || dist(P, { x, y }) < 80) continue; const x0 = e.x, y0 = e.y - 150; vis(.6, 2, p => pintaHoja('semilla', 0, 0, x0 + (x - x0) * p, y0 + (y - y0) * p - Math.sin(PI * p) * 90, 1.5)); luego(.6, () => { if (!e.muerto) cria('semilla', x, y).brota = 5; }); return; } },
  tick(e, dt, quieto) {
    e.cdS -= dt; if (e.cdS <= 0) { e.cdS = 10 - 1.5 * e.etapa; if (arboles().length + vivosDe('semilla') < 5) { this.sembrar(e); if (!e.avisoS) { e.avisoS = 1; decir('Plantó una semilla: pégale antes de que brote'); } } }
    if (e.planta > 0) { e.planta -= dt; e.fijo = .2; e.hielo = e.aturdido = 0; e.aroT -= dt; if (e.aroT <= 0 && e.planta > .8) { e.aroT = 1.55; const n = 2 + (e.vueltaAro++ % 2), b0 = hacia(e, P) + azar(-1, 1); e.golpe = .3; aro(e.x, e.y, { nom: 'Aro de raíces', v: unsunnySuave() ? 200 : 235, max: 900, dano: 20, r0: 70, piezas: 34, raices: true, huecos: Array.from({ length: n }, (_, i) => b0 + i * TAU / n), med: unsunnySuave() ? .42 : .3 }); sacudir(4); } if (e.golpe > 0) return true; e.anda = false; if (e.planta <= 0) { e.exp = 3; e.cd = 3; decir('Se cansó: recibe 50% más'); } return true; }
    if (!quieto && e.etapa < 2 && e.hp < e.max * this.marcas[e.etapa]) { e.etapa++; cancelar(e); e.planta = 8; e.aroT = .9; e.vueltaAro = 0; e.vel = 44 + 10 * e.etapa; sacudir(8); polvo(e.x, e.y, 30, 200); for (let i = 0; i < 12; i++) raiz(e.x + Math.cos(i * TAU / 12) * 90, e.y + Math.sin(i * TAU / 12) * 60, azar(40, 60), 1.2); decir('Echó raíces: pasa por los huecos'); return true; }
  },
  ia(e, d, a) { if (e.cd <= 0) ATQ_UNSUNNY[elige(e, d < 300 ? ['barrido', 'raices', 'frutos'] : ['raices', 'frutos'])](e, a); return e.exp > 0 ? 0 : d > 170 ? 1 : 0; }
};
RASGO.semilla = { tick(e, dt) { e.brota -= dt; e.mira = 0; if (e.brota <= 0) { e.muerto = true; const o = cria('arbol', e.x, e.y); o.mira = 0; o.sale = .35; polvo(o.x, o.y, 12, 110); onda('tierra', o.x, o.y, 50, .4); } return true; }, encima(e) { g.strokeStyle = 'rgba(214,96,72,.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(e.x, e.y, 28, 13, 0, -PI / 2, -PI / 2 + TAU * (1 - Math.max(0, e.brota) / 5)); g.stroke(); } };
RASGO.arbol = { tick(e) { e.anda = false; return true; }, muere(e) { gotas(e.x, e.y - 40, 16, 150, HOJAS_SECAS); } };
IA.semilla = IA.arbol = () => 0;

nombrar(ATQ_HUMUD, ATQ_GOULEM, ATQ_UNSUNNY);
sumarBoss('humud', HUMUD, { dano: 1.25, cd: .6 });
sumarBoss('goulem', GOULEM, { dano: 1.2, cd: .6 });
sumarBoss('unsunny', UNSUNNY, { dano: 1.25, cd: .55 });
