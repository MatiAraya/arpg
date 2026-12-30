'use strict';
// Los primeros 5 minutos: se aprende jugando, sin pantallas de texto.
// Combate de entrada con una habilidad, voltereta, segunda habilidad con el combo de elementos,
// la Mano del fango (el barro apaga el poder prestado y Humud lo agarra), despertar en el taller y elegir la primera página.
// El guion y los números están aquí; lo demás (partida, cofres, portales) es el modo aventura de siempre.
const INICIO = {
  primeras: ['esquirlas', 'rafaga', 'latigo'],   // las tres páginas de la tecla 1 que Pergamino muestra al despertar, una por elemento: se escoge una (estilo Pokémon)
  kit: ['rafaga', 'cono', 'salto', 'meteoros'], ulti: 'fuego',   // el mago de entrada es muy poderoso: teclas llenas y ulti, todo prestado por el Rift
  vida: .3, dano: .67, cd: .45, danoPJ: 1.7,   // enemigos blandos, pegan poco, las habilidades vuelven rápido y pegan fuerte
  vidaOrco: .6,                          // el orco aguanta lo justo para alcanzar a marcar un golpe
  ola1: 9, ola2: 12, olaEspera: 14,      // hordas densas: tamaño de cada una y cuánto espera la segunda
  vidaOgro: 6, danoOgro: 1.27, cdOgro: .55, enfurece: 30, rampa: .09, suelo: .15, furia: 2.2,   // Ogchained aguanta mucho; si baja de 15 % de vida las cadenas lo levantan y pega x2,2; pasados 30 s pega cada vez más
  calma: 2.6                             // silencio antes de que llegue Ogchained
};
GRUPOS.tutorial = { nombre: 'Primeros minutos', oculto: true, tema: 'mago', lista: [] };
const CLAVE_PRINCIPAL = 'salaMagosMageRoom', CLAVE_INICIO = 'salaMagosMageRoomInicio';
let TUT = null,        // combate de entrada; null cuando ya no está
  TUTC = null,         // despertar en el campamento
  CUENTA = 'principal', GUARDADA = null;

// Partida de alguien que recién empieza: ya tiene la habilidad de la tecla 1 y la 2 la encuentra peleando
const partidaInicio = () => ({ ...partidaNueva(), ulti: INICIO.ulti, tut: 'combate' });

function aparecer(t, dx, dy, k = 1) { const e = crear(t, lim(P.x + dx, 60, MW - 60), lim(P.y + dy, 110, MH - 60)); e.hp = e.max = e.max * k; return e; }

/* ---------- La entrada jugada (guion de Matías): taller, búho moribundo, poción, mano de slime, libro y primer rift ---------- */
const MAGNUS = { relacion: 'hermano' };   // Matías: Magnus es el hermano del mago
const SALA = { puerta: [0, -300], buho: [-130, 50], mesa: [330, -70], libro: [-340, -60], portal: [0, -140] };   // relativo al centro del taller
const SALA_PZ = { puerta: [960, 585], buho: [570, 835], mesa: [1440, 700], libro: [960, 805], portal: [960, 470] };
const sal = k => window.PZ?.tut() && k === 'buho' && TUT?.cura ? (([x, y]) => ({ x, y }))(PZ.A(...PZ.BUHOP)) : window.PZ?.tut() ? (([x, y]) => ({ x, y }))(PZ.A(...SALA_PZ[k])) : ({ x: MW / 2 + SALA[k][0], y: MH / 2 + SALA[k][1] });
const cercaDe = (k, r) => { const o = sal(k); return Math.hypot(P.x - o.x, P.y - o.y) < r; };
const introHecha = () => { try { return !!localStorage.getItem('salaMagosIntroVista'); } catch { return false; } };
// Un solo texto a la vez: q 'm' habla el mago, 'b' el búho. hablan([[q, texto, segundos], ...]) los encadena
function hablan(l) { const t = TUT; if (!t) return; const [d, ...r] = l.map(([q, txt, s = 3.6]) => ({ q, txt, t: s })); t.dice = d; t.cola = r; }
const dice = (txt, s = 3.8, q = 'm') => hablan([[q, txt, s]]);
function empezarTutorial() {
  PARTIDA.atuendo = 0;   // parte como una persona común; las prendas llegan con Pergamino
  RUN = CARTA = SERIE = AVISO = null; PORTALES = []; VUELAN = []; TUTC = null;
  PARTIDA.tengo = {}; PARTIDA.equipo = [null, null, null, null]; PARTIDA.pendiente = null; PARTIDA.bosses = 0;
  ceroM(); Object.assign(S, S_BASE); escVida = escDano = 1; grupo = 'tutorial'; reiniciar();
  P.x = MW / 2; P.y = MH / 2 - 140; P.mira = -PI / 2;
  TUT = { fase: 'puerta', ft: 0, dice: null, cola: [], abre: 0, movio: false, fade: .4, sal: { x: P.x, y: P.y }, pocion: false, cura: false };
  if (window.PZ?.tut()) { [P.x, P.y] = PZ.A(960, 1030); }
  pintarPanel();
}
function entraTaller() { const t = TUT; P.x = MW / 2; P.y = MH / 2 + 200; if (window.PZ) [P.x, P.y] = PZ.A(960, 905); t.fade = .9; irA('buho0'); t.hablaEn = .8; }
function saltarIntro() {   // quien ya la vio: directo al libro, con el búho recuperado y la mano saliendo
  const t = TUT; if (!t || ['libro', 'entra'].includes(t.fase)) return; t.pocion = t.cura = true; P.x = MW / 2 - 200; P.y = MH / 2 + 100; if (window.PZ) [P.x, P.y] = PZ.A(1000, 860); t.fade = .6; t.dice = null; t.cola = []; sueltaMano(); irA('libro');
}
function sueltaMano() { const t = TUT; if (t.mano) return; const o = sal('portal'); escDano = .0001; escVida = 4; crear('mano', o.x, o.y + 60); t.mano = true; sacudir(7); }
// E: abrir la puerta, levantar al búho, tomar la poción, dársela y abrir el libro
function usarTut() {
  const t = TUT; if (!t) return false;
  if (t.dice && t.fase !== 'puerta') { avanzaTut(); return true; }   // la frase se pasa con E o clic
  if (t.fase === 'puerta' && cercaDe('puerta', 95)) { t.dice = null; t.cola = []; irA('abrir'); return true; }
  if (t.fase === 'buho0' && cercaDe('buho', 95)) { irA('pregunta'); hablan([['m', 'Pergamino, ¿qué pasó? ¿Dónde está mi hermano?', 3.6], ['b', '...mesa... po... poción...', 3.6]]); return true; }
  if (t.fase === 'pocion1' && cercaDe('mesa', 100)) { t.pocion = true; irA('pocion2'); dice('Una poción. A ver si esto levanta a Pergamino.', 3.6); return true; }
  if (t.fase === 'pocion2' && cercaDe('buho', 95)) { t.cura = true; irA('cura'); return true; }
  if (t.fase === 'libro' && cercaDe('libro', 100)) { abrirCofre(); return true; }
  return false;
}
function irA(fase) { TUT.fase = fase; TUT.ft = 0; }
function tickInicio(dt) {
  if (modo !== 'aventura' || !TUT) return;
  const t = TUT; t.ft += dt; t.fade = Math.max(0, t.fade - dt * 1.4); P.hp = P.max; if (t.hablaEn > 0 && (t.hablaEn -= dt) <= 0) hablan([['m', '¿Pergamino? ¡Qué desastre en la pieza! ¡Está tirado en el suelo!']]);
  if (window.PZ?.tut()) { if (PZ.pasillo()) PZ.limitesP(); else { for (const o of PZ.solidos()) { const d = dist(P, o), m = o.r + P.r * .7; if (d < m && d) { P.x = o.x + (P.x - o.x) * m / d; P.y = o.y + (P.y - o.y) * m / d; } } PZ.limites(); } }
  else {
  if (t.fase !== 'puerta' && t.fase !== 'abrir') { P.x = lim(P.x, MW / 2 - 480, MW / 2 + 480); P.y = lim(P.y, MH / 2 - 230, MH / 2 + 330); }
  if (t.fase === 'puerta') P.y = Math.max(P.y, sal('puerta').y + 30); }   // la puerta detiene al mago: no se sube a la casa
  if (P.andando || Math.hypot(P.x - t.sal.x, P.y - t.sal.y) > 30) t.movio = true;
  if (t.dice && (t.dice.t -= dt) <= 0) t.dice = t.cola.shift() ?? null;
  switch (t.fase) {
    case 'puerta': if (!t.dice && t.ft > 1.2 && !t.movio) dice('¡Magnus, abre! Hermano, llevas días sin contestar...', 4.4); break;
    case 'abrir': t.abre = Math.min(1, t.ft / .9); if (t.ft > 1.1) entraTaller(); break;
    case 'pregunta': if (!t.dice) irA('pocion1'); break;
    case 'cura': if (t.ft > 2) { sueltaMano(); const e = E.find(q => q.t === 'mano'); t.p0 = { x: P.x, y: P.y }; t.m0 = e ? { x: e.x, y: e.y } : null; irA('esquiva'); S.tiempo = .25; hablan([['b', '¡Cuidado!', .7]]); } break;
    case 'esquiva': {   // todo en cámara lenta: la mano se lanza, el mago la esquiva y Pergamino da la orden
      const e = E.find(q => q.t === 'mano'), k = t.ft < .55 ? t.ft / .55 : Math.max(0, 1 - (t.ft - .8) / .6);
      if (e && t.m0) { e.x = t.m0.x + (t.p0.x - t.m0.x) * k; e.y = t.m0.y + (t.p0.y - t.m0.y) * k; e.vx = e.vy = 0; }
      if (!t.esq && t.ft > .38) { t.esq = true; P.mira = 0; P.inv = Math.max(P.inv, .6); P.salto = { t: .3, tot: .3, vx: 190 / .3, vy: 40 / .3, el: 'tierra', alto: 34, fn() { } }; sacudir(5); }
      if (t.ft > 1.5) { S.tiempo = 1; irA('libro'); hablan([['b', '¡Rápido, tome el libro y entre al Rift!', 4.4], ['b', 'Mate diez de esas criaturas y eso se calma, por ahora.', 5]]); }
      break; }
    case 'libro': if (!CARTA && PARTIDA.equipo.some(Boolean)) { irA('entra'); t.dice = null; t.cola = []; } break;
    case 'entra': t.fade = Math.min(1, t.ft / 1.1); if (t.ft > 1.2) entrarAlRift(); break;
  }
}
function entrarAlRift() {
  try { localStorage.setItem('salaMagosIntroVista', '1'); } catch { }
  TUT = null; Object.assign(S, S_BASE); escVida = escDano = 1; E = [];
  Object.assign(PARTIDA, { tut: 'camp', inv: PARTIDA.inv ?? {}, cofres: 0, guia: 'g1', orcos: 0 }); if (!PARTIDA.abiertos.includes(RIFT_INICIAL)) PARTIDA.abiertos.push(RIFT_INICIAL);
  guardarPartida(); empezarRun(RIFT_INICIAL);
}
function caerTutorial() { empezarTutorial(); }
const IMG_BUHO_T = new Image(); IMG_BUHO_T.src = 'sprites/buho.png';

/* ---------- Pistas y globos en pantalla ---------- */
const FUENTE = '"Alegreya Sans",Seravek,"Gill Sans",Candara,sans-serif';
function pista(t, sub, yy) {
  const tam = 21; g.font = `800 ${tam * .92}px Cinzel,serif`; let w = g.measureText(t).width; if (sub) { g.font = `400 14px ${FUENTE}`; w = Math.max(w, g.measureText(sub).width); } w += 60; const h = sub ? 60 : 44, x = VW / 2, y = yy ?? VH * .15;
  g.fillStyle = 'rgba(14,11,8,.82)'; g.strokeStyle = 'rgba(240,212,138,.8)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y - 30, w, h, 8); g.fill(); g.stroke();
  texto(t, x, y, tam, '#f0d48a'); if (sub) texto(sub, x, y + 24, 14, '#ece5d6');
}
function globo(wx, wy, s, color = '#ece5d6') {
  const z = lejania(), x = (wx - cam.x) * z, y = (wy - cam.y) * z; g.font = `700 16px ${FUENTE}`;
  const L = []; let l = ''; for (const w of s.split(' ')) { if (g.measureText(l + ' ' + w).width > 300 && l) { L.push(l); l = w; } else l = l ? l + ' ' + w : w; } L.push(l);
  const w = Math.min(340, Math.max(...L.map(q => g.measureText(q).width)) + 28), h = L.length * 21 + 16, x0 = lim(x - w / 2, 8, VW - w - 8), y0 = Math.max(8, y - h - 14);
  g.fillStyle = 'rgba(14,11,8,.9)'; g.strokeStyle = 'rgba(240,212,138,.85)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x0, y0, w, h, 10); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - 7, y0 + h); g.lineTo(x, y0 + h + 10); g.lineTo(x + 7, y0 + h); g.fill();
  L.forEach((q, i) => texto(q, x0 + w / 2, y0 + 25 + i * 21, 16, color));
}
function pistaFase() {
  const t = TUT;
  switch (t.fase) {
    case 'puerta': return !t.movio ? ['WASD para moverse', 'Hasta la puerta de la pieza'] : cercaDe('puerta', 95) ? null : ['Hasta la puerta de la pieza'];
    case 'buho0': return ['Acercarse al búho'];
    case 'pocion1': return ['Tomar la poción de la mesa'];
    case 'pocion2': return ['Darle la poción al búho'];
    case 'libro': return ['Abrir el libro y elegir una habilidad'];
  }
  return null;
}
function hudTut() {
  const t = TUT;
  if (!CARTA) {
    const p = pistaFase(); if (p) pista(p[0], p[1], t.fase === 'puerta' ? VH * .8 : undefined);
    if (t.dice) { const b = t.dice.q === 'b', o = sal('buho'); if (t.fase === 'puerta') globo(P.x, P.y - 70, t.dice.txt); else if (t.fase === 'esquiva' || t.fase === 'libro') globo(o.x, o.y - 150, t.dice.txt); else cajaDialogo(b ? 'buho' : 'mago', t.dice.txt, b ? { x: o.x, y: o.y, alto: 140 } : { x: P.x, y: P.y, alto: 95 }); }
    const aviso = { puerta: ['puerta', 'E: abrir con la llave de Magnus'], buho0: ['buho', 'E: levantar al búho'], pocion1: ['mesa', 'E: tomar la poción'], pocion2: ['buho', 'E: darle la poción'], libro: ['libro', 'E: abrir el libro'] }[t.fase];
    if (aviso && cercaDe(aviso[0], aviso[0] === 'puerta' ? 95 : 100)) pista(aviso[1], null, VH * .78);
    if (introHecha() && !['libro', 'entra'].includes(t.fase)) texto('Enter: saltar la introducción', VW - 20, VH - 24, 13, '#a89f8c', 'right');
  }
  if (t.fase === 'esquiva') { g.fillStyle = 'rgba(110,150,255,.14)'; g.fillRect(0, 0, VW, VH); const q = g.createRadialGradient(VW / 2, VH / 2, VH * .3, VW / 2, VH / 2, VH * .85); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,10,.5)'); g.fillStyle = q; g.fillRect(0, 0, VW, VH); }
  if (t.fase === 'libro' && !CARTA && window.PZ?.tut()) { const z = lejania(), [bx, by] = PZ.A(960, 575), x = (bx - cam.x) * z, y = (by - cam.y) * z, r = (130 + 12 * Math.sin(T * 3)) * z / .95, f = Math.min(1, t.ft / .8); const q = g.createRadialGradient(x, y, r * .35, x, y, r * 2.4); q.addColorStop(0, 'rgba(6,4,10,0)'); q.addColorStop(1, `rgba(6,4,10,${.72 * f})`); g.fillStyle = q; g.fillRect(0, 0, VW, VH); }
  if (t.fase === 'abrir') { g.fillStyle = `rgba(6,4,3,${Math.max(0, (t.ft - .6) / .5)})`; g.fillRect(0, 0, VW, VH); }
  if (t.fade > 0) { g.fillStyle = `rgba(6,4,3,${Math.min(1, t.fade)})`; g.fillRect(0, 0, VW, VH); }
  if (CARTA) { ZONAS = []; if (CARTA.llave) hudLlave(); else if (CARTA.fin) hudElegida(); else if (CARTA.dorado) hudDorado(); else hudPar(); }
}
// Lo que se ve en el taller: puerta, búho caído, mesa con la poción, libro y el portal de barro
function ordenTut(orden) {
  const t = TUT; if (!t) return; const tl = T;
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  if (window.PZ?.tut()) return ordenTutPZ(orden, t);
  if (t.fase === 'puerta' || t.fase === 'abrir') { const o = sal('puerta');
    orden.push({ y: -1e9, p: () => {   // exterior: noche, camino de tierra y la fachada de la torre con la puerta
      const X0 = o.x - 1800, W = 3600, Y0 = o.y - 1000;
      g.fillStyle = '#16221a'; g.fillRect(X0, Y0, W, 2200);
      for (let i = 0; i < 260; i++) { const x = X0 + (i * 211) % W, y = o.y + 20 + (i * 97) % 1100; g.fillStyle = i % 3 ? '#1d2c20' : '#122016'; g.fillRect(x, y, 6, 10); }
      g.fillStyle = '#4a3f33'; g.beginPath(); g.moveTo(o.x - 55, o.y + 10); g.lineTo(o.x + 55, o.y + 10); g.lineTo(o.x + 150, o.y + 900); g.lineTo(o.x - 150, o.y + 900); g.fill();
      g.fillStyle = '#5a4d3f'; for (let i = 0; i < 30; i++) g.fillRect(o.x - 110 + (i * 53) % 220, o.y + 40 + (i * 71) % 800, 10, 6);
      g.fillStyle = '#2a2236'; g.fillRect(o.x - 420, o.y - 520, 840, 530); g.fillStyle = '#383048'; for (let j = 0; j < 530; j += 36) for (let i = ((j / 36) % 2) * 40; i < 840; i += 80) g.fillRect(o.x - 420 + i + 2, o.y - 520 + j + 2, 76, 32);
      g.fillStyle = '#1b1526'; g.fillRect(o.x - 440, o.y - 560, 880, 50); g.fillStyle = '#0e0b14'; g.fillRect(o.x - 440, o.y - 20, 880, 30);
      for (const s of [-1, 1]) { g.fillStyle = '#e8b84c'; g.fillRect(o.x + s * 230 - 6, o.y - 330, 12, 26); luz(o.x + s * 230, o.y - 318, 110, .35 + .1 * Math.sin(T * 5 + s), '255,190,90'); }
      for (const [dx, dy, k] of [[-700, 60, 1.3], [-560, 420, 1], [640, 40, 1.4], [520, 380, 1], [-900, 300, 1.2], [880, 260, 1.1], [-420, 760, 1.2], [450, 800, 1.3]]) { const x = o.x + dx, y = o.y + dy; g.fillStyle = '#0d1710'; g.fillRect(x - 6 * k, y - 10, 12 * k, 40 * k); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - (70 - i * 14) * k, y - i * 50 * k + 20); g.lineTo(x + (70 - i * 14) * k, y - i * 50 * k + 20); g.lineTo(x, y - i * 50 * k - 60 * k); g.fill(); } }
    } });
    orden.push({ y: o.y, p: () => { R('#1a140e', o.x - 100, o.y - 150, 200, 160); R('#3b2a18', o.x - 70, o.y - 130, 140, 140); if (t.abre) { R('#0a0806', o.x - 70, o.y - 130, 140, 140); R('#5a4326', o.x - 70, o.y - 130, 140 * (1 - t.abre * .85), 140); g.fillStyle = `rgba(255,214,110,${.25 * t.abre})`; g.fillRect(o.x - 70, o.y - 130, 140, 140); } else { R('#5a4326', o.x - 70, o.y - 130, 140, 140); R('#e8b84c', o.x + 44, o.y - 60, 8, 8); } } }); return; }
  orden.push({ y: -1e9, p: () => { const cx = MW / 2, cy = MH / 2, x0 = cx - 560, x1 = cx + 560, y0 = cy - 330, y1 = cy + 420, e = 600;
    const ladrillo = (x, y, w, h) => { g.fillStyle = '#2a2236'; g.fillRect(x, y, w, h); g.fillStyle = '#383048'; for (let j = 0; j < h; j += 36) for (let i = ((j / 36) % 2) * 40; i < w; i += 80) g.fillRect(x + i + 2, y + j + 2, 76, 32); };
    ladrillo(x0 - e, y0 - e, x1 - x0 + 2 * e, e); ladrillo(x0 - e, y1, x1 - x0 + 2 * e, e); ladrillo(x0 - e, y0, e, y1 - y0); ladrillo(x1, y0, e, y1 - y0);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0, y0, x1 - x0, 26); g.fillRect(x0, y0, 22, y1 - y0); g.fillRect(x1 - 22, y0, 22, y1 - y0); g.strokeStyle = '#6a5a8a'; g.lineWidth = 4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); } });
  const mesa = sal('mesa'), buho = sal('buho'), libro = sal('libro'), por = sal('portal'), activo = !['buho0', 'pregunta', 'pocion1', 'pocion2', 'cura'].includes(t.fase);
  const halo = (o, a) => { if (!a) return; g.strokeStyle = `rgba(240,212,138,${.3 + .5 * (.5 + .5 * Math.sin(tl * 5))})`; g.lineWidth = 3; g.beginPath(); g.ellipse(o.x, o.y + 8, 70, 30, 0, 0, TAU); g.stroke(); };
  orden.push({ y: mesa.y, p: () => { sombra(mesa.x, mesa.y + 20, 70); R('#4a3420', mesa.x - 60, mesa.y - 30, 120, 40); R('#6b4c2c', mesa.x - 64, mesa.y - 36, 128, 10); R('#d9cfae', mesa.x - 40, mesa.y - 46, 22, 10); R('#cfc6b2', mesa.x + 34, mesa.y - 44, 14, 8);
    if (!t.pocion) { R('#3d8f9b', mesa.x + 6, mesa.y - 58, 14, 16); R('#a8e6ee', mesa.x + 9, mesa.y - 54, 8, 8); R('#7a5a34', mesa.x + 9, mesa.y - 64, 8, 6); luz(mesa.x + 13, mesa.y - 50, 40, .4 + .2 * Math.sin(tl * 4), '120,220,240'); } halo(mesa, t.fase === 'pocion1'); } });
  orden.push({ y: libro.y, p: () => { sombra(libro.x, libro.y + 18, 40); R('#4a3420', libro.x - 6, libro.y - 18, 12, 36); R('#6b4c2c', libro.x - 28, libro.y - 40, 56, 8); R('#efe5c4', libro.x - 26, libro.y - 52, 25, 14); R('#efe5c4', libro.x + 1, libro.y - 52, 25, 14); R('#a89f8c', libro.x - 22, libro.y - 48, 17, 2); R('#a89f8c', libro.x + 5, libro.y - 48, 17, 2); if (t.fase === 'libro') luz(libro.x, libro.y - 40, 70, .5 + .25 * Math.sin(tl * 4), '255,214,110'); halo(libro, t.fase === 'libro'); } });
  orden.push({ y: buho.y, p: () => { sombra(buho.x, buho.y + 6, 44, .35);
    if (IMG_BUHO_T.complete && IMG_BUHO_T.naturalWidth) { const k = IMG_BUHO_T.naturalHeight / 320, h = 120, w = h * 168 / 170; g.save(); g.translate(buho.x, buho.y - (t.cura ? h / 2 - 8 : 26)); if (!t.cura) { g.rotate(1.35); g.globalAlpha = .75; } else g.translate(0, Math.sin(tl * 6) * 1.5); g.drawImage(IMG_BUHO_T, 6 * k, 0, 168 * k, 170 * k, -w / 2, -h / 2, w, h); g.restore(); if (!t.cura) { g.fillStyle = '#4d5f2c'; for (let i = 0; i < 3; i++) g.fillRect(Math.round(buho.x - 24 + i * 22), Math.round(buho.y - 8 + i % 2 * 6), 5, 7); } }
    if (t.fase === 'cura') { luz(buho.x, buho.y - 50, 90, Math.min(.7, t.ft * .5), '140,230,170'); }
    halo(buho, ['buho0', 'pocion2'].includes(t.fase)); } });
  orden.push({ y: por.y, p: () => { g.fillStyle = '#1c2616'; g.beginPath(); g.ellipse(por.x, por.y, 86, 112, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a4a2a'; g.lineWidth = 6; g.stroke(); const gotea = activo ? 1 : .3, gr = g.createRadialGradient(por.x, por.y, 6, por.x, por.y, 100); gr.addColorStop(0, `rgba(120,150,60,${.55 * gotea})`); gr.addColorStop(1, 'rgba(60,80,30,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(por.x, por.y, 80, 106, 0, 0, TAU); g.fill();
    for (let i = 0; i < 5; i++) { const x = por.x - 60 + i * 30, f = (tl * (.6 + i * .13) + i * .37) % 1; R('#4d5f2c', x, por.y + 96 + f * 46, 5, 12 + f * 8); } } });
}
// Después de la entrada ya no hay texto de apertura en el taller
function hudCamp() { }
function ordenInicio(orden) {
  if (modo !== 'aventura' || TUT || PARTIDA.tut !== 'camp' || RUN || CARTA || grupo !== 'campamento') return;
  const O = faltanCofres() ? BUHO : PORTALES.find(o => o.entrada === 'rift' || o.entrada === 'bajar'); if (!O) return;
  orden.push({ y: 1e9, p: () => { const k = .5 + .5 * Math.sin(T * 4), r = 70 + 10 * k; g.strokeStyle = `rgba(240,212,138,${.45 + .4 * k})`; g.lineWidth = 4; g.beginPath(); g.ellipse(O.x, O.y + 10, r, r * .42, 0, 0, TAU); g.stroke(); } });
}

/* ---------- Probar el inicio sin tocar la partida guardada ---------- */
function pintarCuenta() {
  const p = CUENTA === 'inicio';
  $('bInicio').textContent = p ? 'Probar el inicio otra vez' : 'Probar el inicio (partida aparte)'; $('bVolver').hidden = !p;
  $('notaInicio').textContent = p ? 'Partida de prueba aparte. La partida de siempre sigue intacta; el botón de abajo vuelve a ella.' : 'Parte una partida nueva y aparte para ver el inicio. La partida guardada queda intacta.';
}
function cambiarCuenta(cual) {
  if (RUN) cerrarRun('abandonó'); TUT = TUTC = null; Object.assign(S, S_BASE); escVida = escDano = 1; CARTA = SERIE = AVISO = null;
  if (cual === 'inicio') { if (CUENTA === 'principal') GUARDADA = PARTIDA; CLAVE_AV = CLAVE_INICIO; PARTIDA = partidaInicio(); CUENTA = 'inicio'; guardarPartida(); }
  else { CLAVE_AV = CLAVE_PRINCIPAL; PARTIDA = cargarPartida() ?? GUARDADA ?? partidaInicio(); CUENTA = 'principal'; }
  ajustarUlti(); limpiarJugador(); ceroM(); campamento(); pintarCuenta(); pintarPanel();
}
$('panel').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || modo !== 'aventura') return;
  if (b.id === 'bInicio') { cambiarCuenta('inicio'); b.blur(); ev.stopImmediatePropagation(); }
  else if (b.id === 'bVolver') { cambiarCuenta('principal'); b.blur(); ev.stopImmediatePropagation(); }
}, true);
pintarCuenta();

// Introducción sobre los dibujos V2: pasillo (puerta) y pieza (búho, poción, libro, mano del portal)
function ordenTutPZ(orden, t) {
  PZ.orden(orden); if (PZ.pasillo()) return;
  const tl = T, mesa = sal('mesa'), buho = sal('buho'), piso = (([x, y]) => ({ x, y }))(PZ.A(...SALA_PZ.buho)), libro = sal('libro'), por = sal('portal'), activo = !['buho0', 'pregunta', 'pocion1', 'pocion2', 'cura'].includes(t.fase);
  const halo = (o, a) => { if (!a) return; g.strokeStyle = `rgba(240,212,138,${.3 + .5 * (.5 + .5 * Math.sin(tl * 5))})`; g.lineWidth = 3; g.beginPath(); g.ellipse(o.x, o.y + 6, 44, 18, 0, 0, TAU); g.stroke(); };
  orden.push({ y: -9e7, p: () => {
    const [px, py] = PZ.A(1392, 492); if (!t.pocion) luz(px, py, 38, .55 + .25 * Math.sin(tl * 4), '120,220,240');
    halo(mesa, t.fase === 'pocion1');
    if (t.fase === 'libro') { const [bx, by] = PZ.A(960, 560); luz(bx, by, 80, .5 + .25 * Math.sin(tl * 4), '255,214,110'); halo(libro, true); }
    const gotea = activo ? 1 : .3, gr = g.createRadialGradient(por.x, por.y, 4, por.x, por.y, 120); gr.addColorStop(0, `rgba(130,170,60,${.5 * gotea})`); gr.addColorStop(1, 'rgba(60,90,30,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(por.x, por.y - 40, 70, 100, 0, 0, TAU); g.fill();
    for (let i = 0; i < 5; i++) { const x = por.x - 40 + i * 20, f = (tl * (.6 + i * .13) + i * .37) % 1; g.fillStyle = `rgba(110,140,50,${.9 * gotea})`; g.fillRect(Math.round(x), Math.round(por.y + 20 + f * 50), 4, 9 + f * 6); }
  } });
  orden.push({ y: buho.y, p: () => {
    if (!IMG_BUHO_T.complete || !IMG_BUHO_T.naturalWidth) return; const k = IMG_BUHO_T.naturalHeight / 320;
    if (t.cura) { const h = 132, w = h * 168 / 170; sombra(buho.x, buho.y, 26, .3); g.save(); g.translate(buho.x, buho.y - h / 2 + 8 + Math.sin(tl * 3) * .6); g.drawImage(IMG_BUHO_T, 6 * k, 0, 168 * k, 170 * k, -w / 2, -h / 2, w, h); g.restore(); if (t.fase === 'cura') luz(buho.x, buho.y - 60, 70, Math.min(.7, t.ft * .5), '140,230,170'); }
    else { const h = 150, w = h * 168 / 170; sombra(piso.x, piso.y + 6, 34, .35); g.save(); g.translate(piso.x, piso.y - 18); g.rotate(1.35); g.drawImage(IMG_BUHO_T, 6 * k, 0, 168 * k, 170 * k, -w / 2, -h / 2, w, h); g.restore(); }
    halo(t.cura ? buho : piso, ['buho0', 'pocion2'].includes(t.fase)); } });
}
