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
GRUPOS.tutorial = { nombre: 'Primeros minutos', oculto: true, tema: 'ogro', lista: [] };
const CLAVE_PRINCIPAL = 'salaMagosMageRoom', CLAVE_INICIO = 'salaMagosMageRoomInicio';
let TUT = null,        // combate de entrada; null cuando ya no está
  TUTC = null,         // despertar en el campamento
  CUENTA = 'principal', GUARDADA = null;

// Partida de alguien que recién empieza: ya tiene la habilidad de la tecla 1 y la 2 la encuentra peleando
const partidaInicio = () => ({ ...partidaNueva(), ulti: INICIO.ulti, tut: 'combate' });

// Historia de entrada: cuatro páginas de narración antes del primer combate. Se pasa con clic, Enter o Espacio.
const HISTORIA = [
  ['Magnus y el mago se conocen desde la escuela de magia. Él es brillante, desordenado y tiene un búho tacaño llamado Pergamino que le guarda los libros.'],
  ['Hace días que Magnus no contesta. Su taller, la Mage\'s Room, es una sala vieja y encantada llena de cámaras de prueba donde ensayaba hechizos en secreto.'],
  ['El mago entra con la llave que Magnus le dejó. El taller está vacío, hay hojas sueltas por todas partes y, al fondo, un portal gotea barro.'],
  ['Las cámaras de prueba prestan poder a quien las pisa, para ensayar sin riesgo. Ese poder prestado es, por ahora, todo lo que el mago tiene.']
];
function historiaInicio(sigue) {
  const d = document.createElement('div'); let i = 0;
  d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#0e0b08;color:#ece5d6;display:grid;place-items:center;text-align:center;cursor:pointer;font:400 22px/1.5 "Alegreya Sans",Georgia,serif;padding:8vw';
  const pinta = () => { d.innerHTML = `<div style="max-width:760px"><small style="letter-spacing:.3em;color:#f0d48a;font:800 14px Cinzel,serif">MAGE'S ROOM</small><p style="margin:1.2em 0 2em">${HISTORIA[i][0]}</p><small style="color:#a89f8c">${i + 1} de ${HISTORIA.length} · clic para seguir</small></div>`; };
  const avanza = ev => { if (ev?.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(ev.key)) return; ev?.preventDefault?.(); if (ev?.key === 'Escape' || ++i >= HISTORIA.length) { document.removeEventListener('keydown', avanza, true); d.remove(); sigue(); } else pinta(); };
  d.addEventListener('click', avanza); document.addEventListener('keydown', avanza, true); pinta(); document.body.appendChild(d);
}
function aparecer(t, dx, dy, k = 1) { const e = crear(t, lim(P.x + dx, 60, MW - 60), lim(P.y + dy, 110, MH - 60)); e.hp = e.max = e.max * k; return e; }

/* ---------- Combate de entrada ---------- */
function empezarTutorial() {
  RUN = CARTA = SERIE = AVISO = null; PORTALES = []; VUELAN = []; TUTC = null;
  PARTIDA.tengo = {}; for (const f of INICIO.kit) PARTIDA.tengo[f] = { nivel: 1, copias: 0 }; PARTIDA.equipo = [...INICIO.kit]; PARTIDA.pendiente = null; PARTIDA.bosses = 1; PARTIDA.ulti = INICIO.ulti;
  ajustarUlti(); ceroM(); Object.assign(S, { cd: INICIO.cd, dano: INICIO.danoPJ }); escVida = INICIO.vida; escDano = INICIO.dano; grupo = 'tutorial'; reiniciar();
  P.x = CX; P.y = CY + 130; P.mira = -PI / 2;
  TUT = { fase: 'pelea', ft: 0, sal: { x: P.x, y: P.y }, movio: false, lanzo: false, cast: [], n: SL.map(s => s.n), vol0: M.volteretas, vol: false, combo: false, ulti: false, ola: 0, fade: 1, finT: 0 };
  for (const dx of [-170, 0, 170]) aparecer('zombi', dx, -420 + Math.abs(dx) * .35);
  pintarPanel();
}
function irA(fase) { TUT.fase = fase; TUT.ft = 0; TUT.n = SL.map(s => s.n); }
// Una horda entra junta, repartida en arco por arriba y los costados
function hordaTut(n, tipos) {
  for (let i = 0; i < n; i++) { const a = -PI / 2 + (i / (n - 1) - .5) * 2.6, d = 330 + (i % 3) * 70, t = tipos[i % tipos.length]; aparecer(t, Math.cos(a) * d, Math.sin(a) * d * .8, t === 'orco' ? 1.3 : 1); }
}
function entrarOgro() {
  // el barro apaga el poder prestado: la Mano del fango (fase 'ogro' por dentro) no se puede vencer; agarra al mago y Humud lo manda de vuelta
  grupo = 'tutorial'; escVida = 1; escDano = INICIO.danoOgro; S.cd = 14; S.dano = .02; reiniciar(); P.hp = P.max; P.inv = 1.8; irA('ogro'); TUT.fade = 1.2; TUT.piso = 0; aparecer('mano', 0, -420); decir('El barro apaga el poder prestado'); msgT = 3.5; sacudir(9);
}
function tickInicio(dt) {
  if (modo !== 'aventura') return;
  if (TUTC) tickCamp(dt);
  if (!TUT) return;
  const t = TUT; t.ft += dt; t.fade = Math.max(0, t.fade - dt * 1.2);
  SL.forEach((s, i) => { if (s.n < t.n[i]) { t.cast[i] = true; if (i === 0 && E.some(e => e.hielo > 0)) t.combo = true; } t.n[i] = s.n; });
  if (P.ulti) t.ulti = true;
  if (P.andando || Math.hypot(P.x - t.sal.x, P.y - t.sal.y) > 30) t.movio = true;
  if (t.cast[0]) t.lanzo = true;
  if (M.volteretas > t.vol0) t.vol = true;
  if (t.fase !== 'ogro' && P.hp > 0 && P.hp < P.max * .4) P.hp = Math.min(P.max, P.hp + 37 * dt);   // en los primeros combates nadie cae
  switch (t.fase) {
    case 'pelea': if (t.ft > 1 && !E.length) { escVida = INICIO.vidaOrco; aparecer('orco', 0, -380); t.vol0 = M.volteretas; t.vol = false; irA('esquiva'); } break;
    case 'esquiva': if (t.ft > 1 && !E.length) { escVida = INICIO.vida; hordaTut(INICIO.ola1, ['zombi', 'esqueleto', 'duende']); t.ola = 1; irA('horda'); } break;
    case 'horda':
      if (t.ola === 1 && (E.length <= 2 || t.ft > INICIO.olaEspera)) { hordaTut(INICIO.ola2, ['esqueleto', 'orco', 'zombi', 'duende']); t.ola = 2; }
      else if (t.ola === 2 && !E.length) irA('calma');
      break;
    case 'calma': if (Math.floor(t.ft * 3) !== Math.floor((t.ft - dt) * 3) && t.ft > 1) sacudir(2 + t.ft * 1.5); if (t.ft > INICIO.calma) entrarOgro(); break;
    case 'ogro': {
      const b = E.find(e => e.t === 'mano'); let k = 1 + Math.max(0, t.ft - 8) * INICIO.rampa * 2;
      if (b && !b.muerto) b.hp = b.max;   // el barro la rehace al instante
      if (t.ft > 28 && P.hp > 0) P.hp -= P.max * .25 * dt;   // la Mano termina agarrándolo
      escDano = INICIO.danoOgro * k;
      if (FINAL) { t.finT += dt; if (t.finT > 2.2) { FINAL = null; despertar(); } }
      break; }
  }
}
// Caer en los primeros combates repite la parte; caer en la Mano del fango es parte del guion
function caerTutorial() { if (TUT.fase === 'ogro') despertar(); else empezarTutorial(); }

/* ---------- Despertar en el campamento ---------- */
function despertar() {
  TUT = null; Object.assign(S, S_BASE); escVida = escDano = 1;
  // Todo lo de la entrada era prestado: vuelve como nivel 1, sin habilidades, y las gana abriendo el cofre como en el resto del juego
  Object.assign(PARTIDA, { tut: 'camp', tengo: {}, equipo: [null, null, null, null], inv: {}, bosses: 0, xp: 0, stats: STATS_CERO(), monedas: 0, cofres: AVENTURA.cofresIniciales, sinDorado: 0, gratis: 0, pendiente: null, mejoras: [], salidas: [], runs: [], ulti: INICIO.ulti, objetos: { ...PARTIDA.objetos } });   // desde la v30 el altar de los orcos ya viene encendido y la primera página viene equipada
  if (!PARTIDA.abiertos.includes(RIFT_INICIAL)) PARTIDA.abiertos.push(RIFT_INICIAL);
  guardarPartida(); campamento(); P.hp = P.max;
  TUTC = { t: 0, falta: faltanCofres(), lineas: ['El poder era prestado por la cámara de pruebas. Humud lo ahogó en un segundo y escupió al mago de vuelta, junto con algo mojado y con plumas.', 'Era el búho de Magnus. Pergamino cobra por todo y no suelta ni una página sin pagar, salvo la primera. Magnus sigue en algún lugar del taller, dormido por dentro.'] };
}
const T_LINEA = 3.2;
function tickCamp(dt) {
  if (grupo !== 'campamento') { TUTC = null; return; }
  TUTC.t += dt; const falta = faltanCofres();
  if (TUTC.falta && !falta) {   // se leyó el códice: falta poner el Eslabón en el altar de los orcos
    decir('Ahora, el altar de los orcos: ponle el Eslabón'); msgT = 3.2;
  }
  TUTC.falta = falta;
}

/* ---------- Pistas en pantalla ---------- */
const FUENTE = '"Alegreya Sans",Seravek,"Gill Sans",Candara,sans-serif';
function pista(t, sub, yy) {
  const tam = 21; g.font = `800 ${tam * .92}px Cinzel,serif`; let w = g.measureText(t).width; if (sub) { g.font = `400 14px ${FUENTE}`; w = Math.max(w, g.measureText(sub).width); } w += 60; const h = sub ? 60 : 44, x = VW / 2, y = yy ?? VH * .15;
  g.fillStyle = 'rgba(14,11,8,.82)'; g.strokeStyle = 'rgba(240,212,138,.8)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y - 30, w, h, 8); g.fill(); g.stroke();
  texto(t, x, y, tam, '#f0d48a'); if (sub) texto(sub, x, y + 24, 14, '#ece5d6');
}
function resalta(i) {
  const { x0, y, n, sep } = medidasBarra(), x = x0 + i * (n + sep), k = .5 + .5 * Math.sin(T * 7);
  g.strokeStyle = `rgba(255,233,168,${.55 + .45 * k})`; g.lineWidth = 4; g.strokeRect(x - 5, y - 5, n + 10, n + 10);
}
// Qué decir según lo que va haciendo: [texto, subtítulo, casilla de la barra que se resalta]
function pistaFase() {
  const t = TUT;
  switch (t.fase) {
    case 'pelea': return !t.movio ? ['WASD para moverse'] : !t.lanzo ? ['1 para atacar', 'Lanza hacia donde apunta el cursor', 0] : null;
    case 'esquiva': { const o = E.find(e => e.t === 'orco'), viene = o && (o.prep > 0 || AV.some(a => a.de === o));
      return t.vol ? null : viene ? ['Espacio: voltereta', 'Esquiva el golpe antes de que caiga', 5] : ['Un orco. Cuando marque el golpe, esquívalo']; }
    case 'horda': { if (t.ft < 1.5) return null;
      if (t.cast[1] && !t.combo && E.some(e => e.hielo > 0)) return ['Congelado. Ahora quémalo con 1', 'Lo congelado recibe más daño', 0];
      const i = [1, 2, 3].find(i => !t.cast[i]); if (i !== undefined) { const F = FORMAS[PARTIDA.equipo[i]]; return [`${i + 1}: ${F.nombre}`, F.que, i]; }
      return !t.ulti && tieneUlti() ? ['R: la ulti', 'Dura unos segundos, y después hay que esperar', 4] : null; }
  }
  return null;
}
function hudTut() {
  const t = TUT; if (t.fase !== 'ogro' && t.fase !== 'calma' && P.hp > 0) { const p = pistaFase(); if (p) { pista(p[0], p[1]); if (p[2] !== undefined) resalta(p[2]); } }
  if (t.fase === 'calma' && t.ft > 1) { g.fillStyle = `rgba(8,6,4,${Math.min(.45, (t.ft - 1) * .3)})`; g.fillRect(0, 0, VW, VH); }
  if (t.fase === 'ogro' && t.ft < 3.4 && P.hp > 0) {   // entrada del boss: franjas negras y su nombre
    const a = Math.min(1, t.ft * 2.5, (3.4 - t.ft) * 2.5), b = 64 * a; g.fillStyle = 'rgba(6,4,3,.92)'; g.fillRect(0, 0, VW, b); g.fillRect(0, VH - b, VW, b);
    g.globalAlpha = a; texto('MANO DEL FANGO', VW / 2, VH * .42, 62, '#ece5d6'); texto('Humud no suelta lo que cae en su pantano', VW / 2, VH * .42 + 32, 20, '#cfc6b2'); g.globalAlpha = 1;
  }
  if (t.fase === 'ogro' && P.hp <= 0) {   // cae ante Ogchained: se apaga la pantalla
    const a = lim((1.8 - P.muerto) / 1.3, 0, 1); g.fillStyle = `rgba(6,4,3,${a})`; g.fillRect(0, 0, VW, VH); g.globalAlpha = lim((a - .35) * 2, 0, 1); texto('Humud', VW / 2, VH * .48, 46, '#ece5d6'); texto('«Sabes a papel. Vuelve cuando el poder sea tuyo.»', VW / 2, VH * .48 + 40, 20, '#cfc6b2'); g.globalAlpha = 1;
  }
  if (t.fade > 0) { g.fillStyle = `rgba(6,4,3,${Math.min(1, t.fade)})`; g.fillRect(0, 0, VW, VH); }
}
// En el campamento: frases al despertar y qué hacer enseguida
function hudCamp() {
  if (modo !== 'aventura' || TUT || PARTIDA.tut !== 'camp' || RUN) return;
  if (TUTC) {
    const k = Math.floor(TUTC.t / T_LINEA), r = TUTC.t - k * T_LINEA;
    if (TUTC.t < 1.4) { g.fillStyle = `rgba(6,4,3,${1 - TUTC.t / 1.4})`; g.fillRect(0, 0, VW, VH); } if (k < TUTC.lineas.length) { g.fillStyle = 'rgba(6,4,3,.62)'; g.fillRect(0, 0, VW, VH); }
    if (k < TUTC.lineas.length) { g.globalAlpha = Math.min(1, r * 2.5, (T_LINEA - r) * 2.5); textoLineas(TUTC.lineas[k], VW / 2, VH * .32, 28, '#ece5d6'); g.globalAlpha = 1; return; }
  }
  if (CARTA || P.hp <= 0) return;
  // la guía vive en el recuadro Objetivo (arriba a la izquierda) y la flecha; los letreros grandes se quitaron
}
// Un anillo en el mundo marca a dónde ir
function ordenInicio(orden) {
  if (modo !== 'aventura' || TUT || PARTIDA.tut !== 'camp' || RUN || CARTA || grupo !== 'campamento' || (TUTC && TUTC.t < T_LINEA * TUTC.lineas.length)) return;
  const O = faltanCofres() ? BUHO : PORTALES.find(o => o.tema === RIFT_INICIAL); if (!O) return;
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
