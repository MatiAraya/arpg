'use strict';
// Qué rifts están abiertos, de qué tier son y cómo se desbloquean. Los datos de cada rift están en datos.js (RUNS y TIERS).
// La primera victoria contra cada boss da una llave, y con ella se elige qué rift abrir entre los de ese tier.
// Un rift que cierra un tier (RUNS.cruce) se abre solo al vencer a los que mezcla, y al vencerlo todos los rifts suben de tier.
const RIFT_INICIAL = 'ogro';
const riftsNuevos = () => ({ tier: 1, abiertos: [], vencidos: {}, llaves: 0, gratis: 0, bosses: 0, objetos: {}, vObj: 1 });
// Cada rift se enciende con su propio objeto, puesto a mano en su altar. El de los orcos te lo entregan al empezar; el resto lo suelta un boss la primera vez que cae.
const OBJETOS = {
  ogro: { k: 'eslabon', n: 'Eslabón de Ogchained' }, bosque: { k: 'semilla', n: 'Semilla de sol' }, pantano: { k: 'cantaro', n: 'Cántaro de agua clara' },
  golems: { k: 'nucleo', n: 'Núcleo de cantera' }, fundicion: { k: 'brasa', n: 'Brasa de la forja' }, camara: { k: 'escarcha', n: 'Cristal de escarcha' }, geoda: { k: 'geoda', n: 'Geoda abierta' }, guardia: { k: 'placa', n: 'Placa de guardia' }, mago: { k: 'pagina', n: 'Página de Magnus' }
};
// Mage's Room: los siete rifts van en línea recta. Cada boss vencido por primera vez suelta el objeto del rift que sigue (El cruce se abre solo al vencer a los tres primeros).
const SUELTA = { ogro: ['bosque'], bosque: ['pantano'], cruce: ['fundicion'], fundicion: ['golems'], golems: ['camara'], camara: ['guardia'], guardia: ['geoda'], geoda: ['mago'] };
const ORDEN_HISTORIA = ['ogro', 'bosque', 'pantano', 'cruce', 'fundicion', 'golems', 'camara', 'guardia', 'geoda', 'mago'];
// Solo se puede poner el objeto de un rift si ya se venció al anterior de la historia
const anteriorVencido = t => { const i = ORDEN_HISTORIA.indexOf(t); return i <= 0 || !!PARTIDA.vencidos[ORDEN_HISTORIA[i - 1]]; };
const tieneObjeto = t => !!OBJETOS[t] && !abierto(t) && !!PARTIDA.objetos?.[OBJETOS[t].k] && RUNS[t].tier <= PARTIDA.tier && anteriorVencido(t);
// Partidas anteriores: nada se pierde. Lo ya abierto sigue abierto, y quien ya venció al boss que suelta un objeto lo recibe
function pasarAObjetos(d) {
  d.objetos ??= {}; d.llaves = 0;
  for (const [boss, rifts] of Object.entries(SUELTA)) if (d.vencidos?.[boss]) for (const t of rifts) if (!d.abiertos.includes(t) && !RUNS[t].cierra) d.objetos[OBJETOS[t].k] = 1;
  if (d.abiertos.length === 0 && (d.runs?.length || d.bosses)) d.abiertos.push(RIFT_INICIAL);
}
const tierDe = t => Math.max(RUNS[t].tier, window.tierTope?.() ?? PARTIDA.tier), abierto = t => RUNS[t].cierra ? RUNS[t].mezcla.every(k => PARTIDA.vencidos[k]) : PARTIDA.abiertos.includes(t);
const porAbrir = () => Object.keys(RUNS).filter(t => !RUNS[t].cierra && RUNS[t].tier <= PARTIDA.tier && !abierto(t));
const nombreRift = t => RUNS[t].nombre.replace(/^(El|La|Los) /, m => m.toLowerCase());
// Cuánto cambian la vida, el daño y el premio en la run que se está jugando
const fuerzaRun = () => { const T1 = TIERS[Math.min(RUN.tier, TIERS.length) - 1], F = RUNS[RUN.tema].fuerza, X = RUN.tier >= 3 && typeof TIER3 !== 'undefined' ? TIER3.porRift[RUN.tema] : null, C = CURVA[RUN.tier]?.[RUN.tema]; return { vida: T1.vida * (F?.vida ?? 1) * (X?.vida ?? 1) * (C?.vida ?? 1), jefe: C?.jefe ?? 1, dano: T1.dano * (F?.dano ?? 1) * (X?.dano ?? 1) * (C?.dano ?? 1), premio: T1.premio * (F?.premio ?? 1) }; };
const salasRun = () => RUNS[RUN.tema].salas ?? AVENTURA.salas;

// Partidas de antes de Mage's Room: nada se pierde. Quien ya estaba en tier 2 o más tiene el final abierto (modo Eco); quien ya venció a Magnus recibe las peleas y los fragmentos de conciencia de antes.
function pasarAMage(d) {
  try { localStorage.setItem(CLAVE_AV + 'AntesMage', JSON.stringify(d)); } catch { }
  d.inv ??= {}; d.mag ??= {}; if ((d.tier | 0) >= 2) d.eco = 1; if (d.vencidos?.mago) { d.mag.p1 = d.mag.p2 = 1; d.eco = 1; d.tier = Math.max(d.tier | 0, 2); }
  d.abiertos ??= []; for (const t of ORDEN_HISTORIA) if (d.eco || d.vencidos?.[t] || (ORDEN_HISTORIA[ORDEN_HISTORIA.indexOf(t) - 1] && d.vencidos?.[ORDEN_HISTORIA[ORDEN_HISTORIA.indexOf(t) - 1]])) if (!d.abiertos.includes(t)) d.abiertos.push(t);
  d.vM = 1;
}
// Partidas de antes de las llaves: lo ya vencido en tier 1 queda abierto, y vencer a un boss que ahora es de tier 2 vale una llave de tier 1
function pasarARifts(d) {
  try { localStorage.setItem(CLAVE_AV + 'AntesRifts', JSON.stringify(d)); } catch { }
  const temas = Object.keys(RUNS), gano = new Set((d.runs ?? []).filter(r => r.fin === 'completó').map(r => temas.find(t => ENEMIGOS[RUNS[t].boss].nombre === r.boss || RUNS[t].nombre === r.tema)).filter(Boolean)), n = Math.max(gano.size, d.maximo > 1 ? 1 : 0);
  Object.assign(d, riftsNuevos()); delete d.vObj; d.abiertos.push(RIFT_INICIAL); for (const t of gano) if (RUNS[t].tier === 1) { d.vencidos[t] = 1; if (!d.abiertos.includes(t)) d.abiertos.push(t); }
  const cerrados = temas.filter(t => RUNS[t].tier === 1 && !RUNS[t].cierra && !d.abiertos.includes(t)).length;
  d.llaves = lim(n - (d.abiertos.length - 1), 0, cerrados); d.bosses = Math.max(gano.size, (d.maximo ?? 1) - 1); delete d.maximo; delete d.elegido;
}

// Premio por vencer al boss de un rift. Devuelve lo que hay que contarle al jugador.
function premiarBoss(tema) {
  const A = PARTIDA, R = RUNS[tema], primera = !A.vencidos[tema], sinUlti = !tieneUlti(), antes = Object.keys(RUNS).filter(abierto), notas = [];
  const previo = A.vencidos[tema] ?? 0, tier = RUN?.tier ?? tierDe(tema), clave = `${tema}|${tier}`; (A.mon ??= {}); (A.moneda ??= []);
  A.vencidos[tema] = previo + 1; A.bosses++;
  // La primera vez en cada tier el boss suelta su moneda antigua (se entrega a Pergamino); las demás veces, oro al azar. Lo vencido antes de las monedas cuenta como ya entregado.
  if (!A.mon[clave] && !(previo > 0 && tier === R.tier)) { A.mon[clave] = 1; A.moneda.push(clave); notas.push(`Moneda de ${ENEMIGOS[R.boss].nombre}`); }
  else { A.mon[clave] = 1; const [lo, hi] = tier >= 3 && typeof TIER3 !== 'undefined' ? TIER3.oro : tier >= 2 ? [50, 125] : [25, 75], oro = Math.round(azar(lo, hi)); A.monedas += oro; if (RUN) RUN.monedas += oro; notas.push(`Oro del jefe: +${oro}`); }
  if (tema === 'mago' && tier === 1 && !A.eco) { A.eco = 1; A.tier = Math.max(A.tier, 2); notas.push('Final de la historia: los siete rifts se pueden repetir (modo Eco, enemigos más fuertes)'); }
  if (primera && SUELTA[tema]) for (const t of SUELTA[tema]) if (!abierto(t) && !A.abiertos.includes(t)) A.abiertos.push(t);
  { let dicho = false; for (const t of Object.keys(RUNS)) if (abierto(t) && !antes.includes(t)) { if (CIERRE[tema] && !dicho) { notas.push(CIERRE[tema]); dicho = true; } else if (!CIERRE[tema]) notas.push(`Se abrió una zona nueva: piso ${pisoNum(t)}, ${nombreRift(t)}`); } }
  if (tema === 'mago' && tier === 1 && !A.finalVisto) A.finalPend = A.finalPend || 'torre'; A.ultimoJefe = tema;
  return notas;
}
function porQueCerrado(t) {
  const R = RUNS[t]; if (R.cierra) return `Se abre al vencer a ${R.mezcla.filter(k => !PARTIDA.vencidos[k]).map(k => ENEMIGOS[RUNS[k].boss].nombre).join(', ').replace(/, ([^,]*)$/, ' y $1')}`;
  const ob = OBJETOS[t], de = Object.keys(SUELTA).find(b => SUELTA[b].includes(t));
  return ob ? `Pide: ${ob.n}${de ? `. Lo suelta ${ENEMIGOS[RUNS[de].boss].nombre} la primera vez que cae` : ''}` : 'Está cerrado';
}

/* ---------- Ventana para usar la llave ---------- */
// Usa CARTA para que el resto del juego la trate como una carta abierta: el mago no lanza y los portales no responden
const conLlave = () => false;   // las llaves se cambiaron por objetos de cada rift
function abrirLlave() { if (conLlave()) { AVISO = null; CARTA = { llave: true, t: 0, tLista: .3, ops: porAbrir() }; } }
function usarLlave(k) {
  const t = CARTA?.ops[k]; if (!t || !cartaLista()) return; PARTIDA.abiertos.push(t); PARTIDA.llaves--; CARTA = null; guardarPartida(); pintarPanel();
  const O = PORTALES.find(o => o.tema === t); O.t = 0; O.abre = 1; onda('tierra', O.x, O.y, 130, .7); chispas('fuego', O.x, O.y - 50, 50, 260, 40); sacudir(6); decir(`Se abrió ${nombreRift(t)}`); msgT = 4; if (conLlave()) abrirLlave();
}
function retrato(k, x, y, alto) { const d = ENEMIGOS[k], esc = alto / ((HOJAS[d.sprite]?.[4] ?? 52)); if (HOJAS[d.sprite]) pintaHoja(d.sprite, 0, Math.floor(T * 6) % 8, x, y, esc, false); else sprite(d.sprite, 'walk', 0, 2, x, y, esc); }
function hudLlave() {
  const L = CARTA.ops, w = Math.min(250, (VW - 40) / L.length - 18), h = 336, y = VH * .45; velo(.78 * Math.min(1, CARTA.t * 4)); if (!cartaLista()) return;
  pintaLlave(VW / 2, y - h / 2 - 74, 2); texto(L.length > 1 ? 'Una llave, un rift' : 'La llave abre este rift', VW / 2, y - h / 2 - 20, 23, '#ffe9a8');
  L.forEach((t, k) => { const R = RUNS[t], G = GRUPOS[R.boss], x = VW / 2 + (k - (L.length - 1) / 2) * (w + 22), sobre = zona(x, y, w, h, () => usarLlave(k)), yy = y - (sobre ? 5 : 0), y0 = yy - h / 2;
    g.fillStyle = 'rgba(20,17,12,.97)'; g.strokeStyle = R.color; g.lineWidth = sobre ? 5 : 3; if (sobre) { g.shadowColor = R.color; g.shadowBlur = 22; } g.beginPath(); g.roundRect(x - w / 2, y0, w, h, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = R.color; g.globalAlpha = .28; g.beginPath(); g.ellipse(x, y0 + 132, 72, 20, 0, 0, TAU); g.fill(); g.globalAlpha = 1; retrato(R.boss, x, y0 + 138, 112);
    texto(R.nombre, x, y0 + 178, 21, '#ece5d6'); texto(`${G.nombre}, dificultad ${tierDe(t)}`, x, y0 + 199, 15, '#f0d48a'); parrafo(G.lore, x, y0 + 224, w - 30, 14, '#cfc6b2'); texto(k + 1, x, y + h / 2 + 24, 20, sobre ? '#ffe9a8' : '#cfc6b2'); });
  texto(`Clic${L.length > 1 ? `, o ${L.map((_, i) => i + 1).join(', ').replace(/, (\d)$/, ' o $1')}` : ' o 1'}. E: decidir después`, VW / 2, y + h / 2 + 54, 15, '#cfc6b2');
}

/* ---------- Dibujos ---------- */
function pintaLlave(x, y, k = 1.5) {
  DIBUJOS.llave ??= lamina(13, 26, ({ R, elip, q }) => { elip('#e0b95c', 6, 6, 5, 5); elip('#a8843a', 6, 7, 5, 4); elip('#e0b95c', 6, 6, 4, 4); q.clearRect(5, 5, 3, 3); R('#e0b95c', 5, 11, 3, 13); R('#ffe9a8', 5, 11, 1, 13); R('#e0b95c', 8, 18, 3, 2); R('#e0b95c', 8, 22, 4, 2); R('#ffe9a8', 3, 3, 3, 1); });
  const d = DIBUJOS.llave; g.drawImage(d, Math.round(x - d.width * k / 2), Math.round(y - d.height * k / 2), d.width * k, d.height * k);
}
function pintaCandado(x, y) {
  DIBUJOS.candado ??= lamina(16, 19, ({ R, q }) => { R('#8d887b', 4, 2, 8, 2); R('#8d887b', 3, 3, 2, 7); R('#6d695f', 11, 3, 2, 7); R('#8a6840', 2, 9, 12, 9); R('#b08c5a', 2, 9, 12, 1); R('#664a2c', 12, 10, 2, 8); R('#1d1812', 7, 12, 2, 4); });
  const d = DIBUJOS.candado; g.drawImage(d, Math.round(x - d.width), Math.round(y - d.height), d.width * 2, d.height * 2);
}
function panelRifts() {
  return Object.keys(RUNS).map(t => { const n = PARTIDA.vencidos[t]; return `<p><b>${RUNS[t].nombre}</b> <span class="nota">dificultad ${tierDe(t)}. ${abierto(t) ? n ? `${ENEMIGOS[RUNS[t].boss].nombre} vencido ${n === 1 ? 'una vez' : n + ' veces'}` : `${ENEMIGOS[RUNS[t].boss].nombre} sin vencer` : 'Cerrado. ' + porQueCerrado(t)}</span></p>`; }).join('');
}
