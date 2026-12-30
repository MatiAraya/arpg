'use strict';
// Modo aventura: campamento, runs por el Rift, monedas y cofres. Los números están en datos.js (AVENTURA).
let CLAVE_AV = 'salaMagosMageRoom'; const COPIAS_MAX = NIVELES_HAB[NIVELES_HAB.length - 1].copias;
const POZO = Object.keys(FORMAS).filter(f => FORMAS[f].rol >= 0);      // lo que puede salir en un cofre
const COFRE = { x: CX, y: CY - 4 }, BUHO = { x: CX + 200, y: CY + 40 }, dibCofre = new Image(); dibCofre.src = 'sprites/cofre.png';
let ZSEG = null, PARTIDA = null, RUN = null, PORTALES = [], CARTA = null, AVISO = null, VUELAN = [], ZONAS = [], SERIE = null, previo = null;

/* ---------- Partida guardada ---------- */
// Parte sin habilidades y con monedas para abrir los primeros cofres
function partidaNueva() {
  const els = Object.keys(MAGOS); return { monedas: AVENTURA.monedasIniciales, v: 2, vP: 1, xp: 0, stats: STATS_CERO(), sinDorado: 0, pendiente: null, mejoras: [], tengo: {}, equipo: [null, null, null, null], ultisAb: { hielo: false, fuego: false, tierra: false }, ultiFichas: 0, ulti: els[Math.floor(Math.random() * els.length)], ...riftsNuevos(), cofres: 0, salidas: [], runs: [], inv: {}, mag: {}, vM: 1 };
}
const faltanCofres = () => !PARTIDA.equipo.some(Boolean) || PARTIDA.cofres < AVENTURA.cofresIniciales && !PARTIDA.runs.length && PARTIDA.monedas >= AVENTURA.precioCofre;
// Ultis selladas (desde la v28): las partidas de antes que ya habían vencido a un boss conservan las tres, y se devuelven las que se perdieron por el camino
function arreglarUltis(d) {
  if (d.tut) return; const U = d.ultisAb, van = U ? Object.values(U).filter(Boolean).length + (d.ultiFichas | 0) : 0, debe = (d.moneda ?? []).some(k => /\|1$/.test(k));
  if (van >= 3) return;
  if (d.bosses >= 1 && (!U || van === 0 && !debe)) { d.ultisAb = { hielo: true, fuego: true, tierra: true }; d.ultiFichas = 0; return; }
  if (!U) return;
  const pagadas = ['ogro', 'bosque', 'pantano'].filter(t => d.vencidos?.[t] && !(d.moneda ?? []).includes(t + '|1')).length;
  if (van < pagadas) d.ultiFichas = (d.ultiFichas | 0) + pagadas - van;
}
function cargarPartida() {
  try { const d = JSON.parse(localStorage.getItem(CLAVE_AV)); if (!d?.tengo || d.equipo?.length !== 4) return null;
    for (const f in d.tengo) if (!FORMAS[f]) delete d.tengo[f];
    if (d.v !== 2) pasarAv2(d); if (!d.vP) pasarARamas(d); if (d.pendiente?.pares) d.pendiente = pasarPares(d); if (!d.abiertos) pasarARifts(d); if (!d.vObj) { pasarAObjetos(d); d.vObj = 1; } if (!d.vM) pasarAMage(d);
    { const eq = [null, null, null, null]; for (const f of d.equipo) if (f && d.tengo[f] && FORMAS[f].rol >= 0 && !eq[FORMAS[f].rol]) eq[FORMAS[f].rol] = f; d.equipo = eq; } arreglarUltis(d); return { ...partidaNueva(), ...d }; } catch { return null; }
}
// La primera versión pagaba 10 cofres juntos: se queda el primer par y los demás se devuelven
function pasarPares(d) { const { pares, dorado } = d.pendiente, n = Math.max(0, pares.length - 1); d.monedas += n * AVENTURA.precioCofre; d.cofres -= n; d.sinDorado = Math.max(0, d.sinDorado - n); return dorado || pares.length ? { dorado, par: pares[0] ?? [] } : null; }
// Partidas de antes de los niveles: puntos pasan a nivel, repetidas a copias, comodines a monedas y las bajas anotadas a experiencia
function pasarAv2(d) {
  try { localStorage.setItem(CLAVE_AV + 'Antes', JSON.stringify(d)); } catch { }
  for (const f in d.tengo) { const p = d.tengo[f], nivel = Math.min(5, 1 + p.dano + p.cooldown + p.cantidad), rep = (d.salidas ?? []).filter(s => s.f === f && !s.nueva).length; d.tengo[f] = { nivel, copias: Math.min(COPIAS_MAX, Math.max(NIVELES_HAB[nivel - 1].copias, rep)) }; }
  d.monedas += 2 * AVENTURA.precioCofre * (d.comodines ?? 0); d.sinDorado = (d.cofres ?? 0) % AVENTURA.doradoCada; d.v = 2;
  d.xp = (d.runs ?? []).reduce((a, r) => a + r.bajas * PERSONAJE.xpHorda + (r.fin === 'completó' ? PERSONAJE.xpBoss : 0), 0); delete d.comodines; delete d.repetidas;
}
// Partidas de los 20 niveles y 5 stats: la experiencia queda igual, el nivel se recalcula y todos los puntos vuelven para repartirlos en las 3 ramas
function pasarARamas(d) { try { localStorage.setItem(CLAVE_AV + 'AntesRamas', JSON.stringify(d)); } catch { } d.stats = STATS_CERO(); d.vP = 1; }
const guardarPartida = () => { try { localStorage.setItem(CLAVE_AV, JSON.stringify(PARTIDA)); } catch { } };
const kitAventura = () => PARTIDA.equipo.map(f => f ? { forma: f, elemento: FORMAS[f].casa, nivel: nivelDe(f), puntos: { cantidad: NIVELES_HAB[nivelDe(f) - 1].cantidad } } : { forma: 'vacia', elemento: PARTIDA.ulti, nivel: 1, puntos: { cantidad: 0 } });
const cuantas = el => PARTIDA.equipo.filter(f => f && FORMAS[f].casa === el).length;
const duraUlti = () => AVENTURA.ultiBase + AVENTURA.ultiPorHabilidad * cuantas(mago);
const nivelDe = f => PARTIDA.tengo[f].nivel;
function ajustarUlti() { if (PARTIDA.equipo.some(Boolean) && !cuantas(PARTIDA.ulti)) PARTIDA.ulti = FORMAS[PARTIDA.equipo.find(Boolean)].casa; mago = PARTIDA.ulti; }
// Cada habilidad va solo en su tecla (FORMAS[f].rol); equiparla reemplaza a la que estaba en esa tecla
function equipar(f) { const slot = FORMAS[f].rol; if (slot < 0 || PARTIDA.equipo[slot] === f) return; PARTIDA.equipo[slot] = f; ajustarUlti(); limpiarJugador(); ranurasListas(); guardarPartida(); pintarPanel(); }

/* ---------- Cambio de modo ---------- */
function ponerModo(m) {
  if (modo === 'aventura' && m !== 'aventura') { if (RUN) cerrarRun('abandonó'); mago = previo.mago; grupo = previo.grupo; Object.assign(S, previo.S); escVida = escDano = 1; RUN = CARTA = SERIE = AVISO = null; PORTALES = []; VUELAN = []; previo = null; }
  if (m === 'aventura' && modo !== 'aventura') { dejarPelea(); E = []; previo = { mago, grupo, S: { ...S } }; Object.assign(S, S_BASE); Object.assign(opc, { pasivos: false, inmortal: false, sinCd: false }); for (const k of ['oPasivos', 'oInmortal', 'oSinCd']) $(k).checked = false; }
  modo = m; document.body.dataset.modo = m; if (m !== 'aventura' && !$('t-per').hidden) document.querySelector('[data-t=hab]').click(); if (m === 'aventura') document.querySelector('#tabs [data-t=aju]').click(); try { localStorage.setItem('salaMagosModo', m); } catch { }
  if (m === 'aventura') { ajustarUlti(); ceroM(); campamento(); } else { ceroM(); reiniciar(); } pintarSliders(); pintarPanel();
}
function arrancar() {
  PARTIDA = cargarPartida() ?? partidaInicio(); let m = 'aventura'; try { m = localStorage.getItem('salaMagosModo') ?? m; } catch { }
  if (window.PRUEBA) { reiniciar(); return; } ponerModo(m === 'pruebas' ? 'pruebas' : 'aventura');
}

/* ---------- Campamento y runs ---------- */
function campamento() { if (PARTIDA.tut === 'combate') return empezarTutorial(); RUN = null; CARTA = SERIE = null; escVida = escDano = 1; grupo = 'campamento'; reiniciar(); armarLugar(); P.x = CX + LUGAR.inicio[0]; P.y = CY + LUGAR.inicio[1]; ZSEG = null; PORTALES = [{ entrada: 'rift', x: CX, y: CY - LUGAR.sala[1] + 90, t: 0 }]; if (PARTIDA.pendiente) CARTA = armarCarta(PARTIDA.pendiente, true); else if (conLlave()) { const a = AVISO; abrirLlave(); AVISO = a; } pintarPanel(); }
const alAzar = l => [...l].sort(() => Math.random() - .5);
// Los minibosses de la run, uno por sala, cada uno con el rift del que viene
function sortearMinis(tema) { const R = RUNS[tema], n = R.salas ?? AVENTURA.salas; if (!R.mezcla) return alAzar(R.minis).slice(0, n).map(t => ({ t, tema })); let L = []; while (L.length < n) L.push(...alAzar(R.mezcla).map(k => ({ t: alAzar(RUNS[k].minis)[0], tema: k }))); return L.slice(0, n); }
function empezarRun(tema) { if (PARTIDA.tut) { delete PARTIDA.tut; TUTC = null; } ceroM(); AVISO = null; CARTA = null; PARTIDA.tema = tema; RUN = { tema, piso: tema, tier: tierDe(tema), sala: 0, monedas: 0, bajas: 0, seg: 0, porSala: [], minis: sortearMinis(tema), pj: infoNivel().n, xp0: PARTIDA.xp, pociones: PERSONAJE.pociones, dano: 0, aporte: { foco: 0, maestria: 0, sobrecarga: 0 } }; entrarSala(1, P.max); pintarPanel(); }
// La primera sala de la primera run es casi imposible de perder: pega poco, viene la mitad y con 60 % de la vida
// En el inicio guiado los orcos parten blandos pero se sienten (unos 9 de daño por golpe) y suben solos hasta el daño normal al llegar a 60 bajas
// Ogchained en la primera pelea del inicio guiado: que cueste, sin ser un muro
const JEFE_GUIA = { v: 1, d: 1, vida: () => guiaOn() && RUN?.tema === 'ogro' ? JEFE_GUIA.v : 1, dano: () => guiaOn() && RUN?.tema === 'ogro' ? JEFE_GUIA.d : 1 };
const rampaGuia = () => guiaOn() && RUN?.tema === 'ogro' ? Math.min(1, (PARTIDA.orcos | 0) / 45) : 1;
const suaveDano = () => guiaOn() && RUN?.tema === 'ogro' ? .6 + .4 * rampaGuia() : 1, suaveVida = () => guiaOn() && RUN?.tema === 'ogro' ? .7 + .3 * rampaGuia() : 1;
function entrarSala(n, hp) {
  const A = AVENTURA, F = fuerzaRun(), ultima = n > salasRun(), mini = RUN.minis[n - 1]; RUN.sala = n; RUN.limpia = false; escVida = F.vida * suaveVida() * (ultima ? F.jefe * JEFE_GUIA.vida() : 1); escDano = (ultima ? A.danoBoss * JEFE_GUIA.dano() : A.danoSalas) * F.dano * suaveDano(); RUN.piso = ultima ? RUN.tema : mini.tema; PORTALES = []; VUELAN = [];
  if (ultima) grupo = RUNS[RUN.tema].boss;
  else { grupo = 'sala'; const de = alAzar(RUNS[RUN.tema].mezcla ?? [RUN.tema]); RUN.oleadas = [...alAzar(A.hordas).map((o, i) => ({ ...o, tema: de[i % de.length] })), { mini: mini.t, tema: mini.tema }]; RUN.ol = 0; RUN.olT = 0; }
  reiniciar(); P.hp = hp; RUN.salaT = 0; if (ultima) RUN.oleadas = null; else soltarHorda(); if (n === 1) bossDice('entra'); else if (ultima) bossDice('puerta');
}
// La horda entra junta por un costado, fuera del centro de la pantalla
function soltarHorda() {
  const o = RUN.oleadas[RUN.ol++], R = RUNS[o.tema]; RUN.olT = 0; let a0 = azar(0, TAU); for (let i = 0; i < 20; i++) { const x = P.x + Math.cos(a0) * 520, y = P.y + Math.sin(a0) * 460; if (x > 60 && x < MW - 60 && y > 80 && y < MH - 60) break; a0 = azar(0, TAU); }
  const puestos = [];   // los que caminan se reparten con distancia mínima entre sí: un área no los barre a todos
  const pon = (t, k, ancho, d) => { let x = 0, y = 0; const sep = ENEMIGOS[t].vel && !ENEMIGOS[t].jefe ? 150 : 0; for (let n = 0; n < 30; n++) { const a = a0 + azar(-ancho * (sep ? 1.7 : 1), ancho * (sep ? 1.7 : 1)), dd = d * (sep ? azar(.9, 1.35) : 1); x = lim(P.x + Math.cos(a) * dd, 40, MW - 40); y = lim(P.y + Math.sin(a) * dd * .85, 70, MH - 40); if (!sep || puestos.every(q => Math.hypot(q.x - x, q.y - y) > sep)) break; } puestos.push({ x, y }); crear(t, x, y); const e = E[E.length - 1]; e.hp = e.max = e.max * k; return e; };
  // Los que no caminan brotan más cerca, repartidos
  const lejos = t => ENEMIGOS[t].vel ? [.8, azar(400, 540)] : [2.4, azar(230, 340)];
  for (const [k, c] of Object.entries(o)) if (k.length === 1) { const t = R.horda['abc'.indexOf(k)], n = Math.round(c * (R.extra?.[t] ?? 1) * AVENTURA.densidad * 1); for (let i = 0; i < n; i++) pon(t, AVENTURA.vidaHorda, ...lejos(t)).cria = i >= c; }   // los de más no dan monedas
  if (o.mini) { const t = o.mini, e = pon(t, AVENTURA.vidaMini, .2, ENEMIGOS[t].vel ? 430 : 300); decir(`Llega un miniboss: ${e.d.nombre}`); } else if (RUN.ol > 1) { decir('Llega otra horda'); bossDice('oleada'); }
}
function tickHordas(dt) {
  RUN.olT += dt; const A = AVENTURA, o = RUN.oleadas?.[RUN.ol]; if (!o) return !E.length;
  if (RUN.olT > 1.5 && (E.length <= A.hordaQuedan || RUN.olT > A.hordaEspera && E.length <= A.hordaTope) && !(o.mini && E.some(e => e.d.jefe))) soltarHorda();
  return false;
}
// El miniboss llama a los suyos: se ve dónde van a salir, y si lo congelan, aturden o levantan antes, no salen
function tickInvoca(dt) {
  const e = E.find(e => e.d.jefe && !e.d.solo && !e.muerto), A = AVENTURA, l = RUNS[RUN.minis[RUN.sala - 1]?.tema]?.llama[e?.t]; if (!l) return; const frenado = () => e.hielo > 0 || e.aturdido > 0 || e.aire > 0;
  e.cdL ??= A.invocaPrimera; if (frenado() || e.oculto || (e.cdL -= dt) > 0 || E.filter(o => o !== e && !o.muerto && !o.d.objeto).length >= A.invocaTope) return;
  e.cdL = A.invocaCada; onda('tierra', e.x, e.y, 110, .5); decir(`${e.d.nombre} llama a los suyos`); const a0 = azar(0, TAU);
  l.forEach((t, i) => { const a = a0 + i * TAU / l.length, x = lim(e.x + Math.cos(a) * 135, 50, MW - 50), y = lim(e.y + Math.sin(a) * 105, 90, MH - 50);
    vis(1.1, 0, p => { g.fillStyle = `rgba(240,212,138,${.12 + .2 * p})`; g.strokeStyle = `rgba(240,212,138,${.4 + .5 * p})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 32, 15, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y, 32, 15, 0, -PI / 2, -PI / 2 + TAU * p); g.stroke(); });
    luego(1.1, () => { if (e.muerto || RUN?.limpia !== false) return; if (frenado()) { if (!i) decir('Invocación cortada'); return; } cria(t, x, y, A.vidaInvocado); polvo(x, y, 10, 110); }); });
}
function salaLimpia() {
  RUN.limpia = true; RUN.porSala.push(Math.round(RUN.salaT)); PORTALES = [{ x: CX, y: dist(P, { x: CX, y: CY }) < 110 ? CY - 190 : CY, t: 0 }]; CHARCOS = []; TRONCOS = []; for (const z of ZARZAS) z.fin = true;
  if (RUN.sala > salasRun()) {
    const epi = EPI_MAGNUS[RUN.tema]; if (epi && RUN.tier === 1 && !RUN.epi && !PARTIDA.mag?.['p' + epi]) return epilogoMagnus(epi);
    RUN.notas = RUN.notas0 ?? premiarBoss(RUN.tema); if (RUN.epi) RUN.notas = [...RUN.notas, ...premioMagnus(RUN.epi)]; cerrarRun('completó'); AVISO.notas = RUN.notas;
  }
  else { const cura = Math.round(P.max * AVENTURA.cura); P.hp = Math.min(P.max, P.hp + cura); decir(`Sala despejada: +${cura} de vida. Al portal se entra con E.`); }
}
// Magnus sale en tres peleas: tras El cruce (corta, un elemento), tras los No-muertos (más larga) y en su Torre (completa, última). Cada una deja hojas sueltas de la conciencia de Magnus.
const EPI_MAGNUS = { cruce: 1, guardia: 2 };
function epilogoMagnus(n) {
  const F = fuerzaRun(), hp = P.hp; RUN.notas0 = premiarBoss(RUN.tema); RUN.epi = n; RUN.limpia = false; RUN.salaT = 0; RUN.oleadas = null; PORTALES = []; VUELAN = [];
  escVida = F.vida * F.jefe; escDano = AVENTURA.danoBoss * F.dano; grupo = 'magoViejo'; reiniciar(); P.hp = Math.max(hp, P.max * .6);
  { const ls = MAGNUS_DICE[n]; DICHO = { b: BOSS_DICE.mago, txt: ls[Math.floor(Math.random() * ls.length)], t: 4.2, t0: 4.2 }; retratoBoss(BOSS_DICE.mago); }
  decir(n === 1 ? "Alguien camina perdido por el cruce: es Magnus. Todavía no reconoce a su hermano." : "Magnus vuelve a cruzarse, más despierto. Esta vez casi reconoce a su hermano."); msgT = 5; sacudir(8);
}
function premioMagnus(n) { const A = PARTIDA; (A.mag ??= {})['p' + n] = 1; (A.inv ??= {}).hoja = (A.inv.hoja | 0) + n; guardarPartida(); return [`Pergamino guarda ${n === 1 ? 'una hoja suelta' : n + ' hojas sueltas'} de la conciencia de Magnus`]; }
function cerrarRun(fin) {
  if (!RUN || RUN.cerrada) return; RUN.cerrada = true;
  if (!RUN.limpia) RUN.porSala.push(Math.round(RUN.salaT)); PARTIDA.runs.push({ tema: RUNS[RUN.tema].nombre, porSala: RUN.porSala, fin, tier: RUN.tier, sala: RUN.sala, de: totalSalas(), seg: Math.round(RUN.seg), monedas: RUN.monedas, bajas: RUN.bajas, mato: fin === 'cayó' ? M.mato : null, pj: RUN.pj, xp: PARTIDA.xp - RUN.xp0, stats: textoStats(), aporte: Object.fromEntries(Object.keys(STATS).filter(k => PARTIDA.stats[k]).map(k => [k, [Math.round(RUN.aporte[k]), Math.round(100 * RUN.aporte[k] / Math.max(1, RUN.dano))]])), pociones: RUN.pociones, habs: Object.entries(RUN.habs ?? {}).map(([k, h]) => [k, h.lanz, h.golpes, Math.round(h.dano), +h.control.toFixed(1)]), boss: GRUPOS[grupo].solo ? GRUPOS[grupo].nombre : null, kit: PARTIDA.equipo.map(f => f ? `${FORMAS[f].nombre} n${nivelDe(f)}` : 'vacía').join(', ') });
  PARTIDA.runs = PARTIDA.runs.slice(-20); PARTIDA.vuelve = fin === 'cayó' ? 'derrota' : fin === 'completó' ? 'jefe' : null; guardarPartida(); AVISO = { t: 9, r: PARTIDA.runs[PARTIDA.runs.length - 1] };
}
const textoStats = () => Object.keys(STATS).filter(k => PARTIDA.stats[k]).map(k => `${STATS[k].nombre} ${PARTIDA.stats[k]}`).join(', ') || 'sin puntos puestos';
const totalSalas = () => salasRun() + 1;
const tituloRun = r => `${r.tema ?? 'Incursión'}${r.tier ? `, tier ${r.tier}` : r.nivel ? `, Rift ${r.nivel}` : ''}: ${r.fin === 'completó' ? 'completado' : r.fin === 'cayó' ? `derrota en la sala ${r.sala}${r.de ? ` de ${r.de}` : ''}` : `abandonado en la sala ${r.sala}`}${r.boss ? ` (${r.boss})` : ''}, ${r.seg} s, +${r.monedas} monedas${r.mato ? `. Lo mató ${r.mato}` : ''}`;
function lineasRuns() {
  if (!PARTIDA || !PARTIDA.runs.length && !PARTIDA.cofres) return []; const I = infoNivel(), nom = f => FORMAS[f]?.nombre ?? f, tras = r => r ? `tras la incursión ${r}` : 'al partir';
  return ['', `AVENTURA: ${PARTIDA.runs.length} incursiones anotadas, ${PARTIDA.cofres} cofres abiertos, ${Object.keys(PARTIDA.tengo).length} de ${POZO.length} habilidades, ${PARTIDA.monedas} monedas`,
    `Personaje: nivel ${I.n}${I.pide ? ` (${I.tiene} de ${I.pide} de experiencia)` : ''}, ${textoStats()}, ${puntosLibres()} puntos libres, vida ${vidaMaxima()}`,
    `Rifts: dificultad ${PARTIDA.tier}, abiertos ${Object.keys(RUNS).filter(abierto).map(nombreRift).join(', ')}; jefes vencidos ${PARTIDA.bosses}, llaves ${PARTIDA.llaves}, cofres gratis ${PARTIDA.gratis}`,
    'Habilidades: ' + POZO.filter(f => PARTIDA.tengo[f]).map(f => `${nom(f)} n${nivelDe(f)} (${PARTIDA.tengo[f].copias} copias)`).join(', '),
    ...(PARTIDA.mejoras.length ? ['Subidas: ' + PARTIDA.mejoras.map(m => `${nom(m.f)} a n${m.n} ${tras(m.run)}`).join('; ')] : []),
    ...PARTIDA.runs.slice().reverse().map(r => `- ${tituloRun(r)}.${r.porSala ? ` Segundos por sala: ${r.porSala.join(', ')}.` : ''}${r.pj ? ` Entró en nivel ${r.pj}, +${r.xp} de experiencia, ${r.stats}.${lineasAporte(r).map(s => ` ${s}.`).join('')}${r.pociones !== undefined ? ` Pociones sin usar: ${r.pociones}.` : ''}` : ''} Llevaba ${r.kit}`),
    ...(PARTIDA.salidas.length ? ['Cofres: ' + PARTIDA.salidas.map(s => `${nom(s.f)} (${s.nueva ? 'nueva' : 'repetida'}${s.dorado ? ', dorado' : s.otra ? `, dejó ${nom(s.otra)}` : ''}, ${tras(s.run)})`).join('; ')] : [])];
}

/* ---------- Monedas ---------- */
function ganarMonedas(n, x, y) {
  n = Math.round(n * fuerzaRun().premio); RUN.monedas += n; PARTIDA.monedas += n; guardarPartida();
  for (let i = 0; i < Math.min(24, n); i++) { const a = azar(0, TAU), v = azar(40, 150); VUELAN.push({ x, y, z: 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: azar(90, 220), t: azar(-.25, 0) }); }
}
function alMorir(e) { if (modo !== 'aventura' || !RUN || RUN.cerrada) return; if (e.d.objeto || e.cria) return; { const B = PARTIDA.bestia ??= {}; B[e.t] = (B[e.t] || 0) + 1; } if (e.d.jefe && !e.d.solo && grupo === 'sala') bossDice('mini'); RUN.bajas++; ganarXp(e.d.solo ? PERSONAJE.xpBoss : e.d.jefe ? PERSONAJE.xpMini : PERSONAJE.xpHorda); guardarPartida(); const n = e.d.solo ? 0 : e.d.jefe ? AVENTURA.monedaMini : AVENTURA.monedaHorda; if (n) ganarMonedas(n, e.x, e.y); }

/* ---------- Cofre ---------- */
// Tres cartas, una por elemento; las que ya tienen todas sus copias no salen.
// Los primeros cofres dan una habilidad de cada tecla, en orden: las cartas son del primer rol que falta (la tecla 1 ya viene del inicio).
function sortearPar() {
  const falta = PARTIDA.cofres < AVENTURA.cofresPorRol ? ROLES.findIndex((_, r) => !Object.keys(PARTIDA.tengo).some(f => FORMAS[f].rol === r)) : -1, par = [];
  for (const el of Object.keys(ELEMENTOS)) { const L = POZO.filter(f => FORMAS[f].casa === el && !(PARTIDA.tengo[f]?.copias >= COPIAS_MAX) && (falta < 0 || FORMAS[f].rol === falta)); if (!L.length) continue; const w = L.map(f => AVENTURA.pesos[f] ?? 1); let r = Math.random() * w.reduce((a, b) => a + b, 0); const j = w.findIndex(v => v && (r -= v) < 0); par.push(L[Math.max(0, j)]); }
  return par;
}
const doradoListo = () => PARTIDA.sinDorado >= AVENTURA.doradoCada, completa = () => POZO.every(f => PARTIDA.tengo[f]?.copias >= COPIAS_MAX);
function abrirCofre() {
  if (completa()) { decir('Pergamino: Ya no queda página que vender.'); return null; }
  if (!SERIE && !PARTIDA.equipo.some(Boolean) && !Object.keys(PARTIDA.tengo).length) { PARTIDA.pendiente = { par: [...INICIO.primeras], inicio: true }; PAGO_DICE = ''; }   // la primera página es gratis: tres de la tecla 1, una por elemento
  else if (!SERIE && doradoListo()) { PARTIDA.sinDorado -= AVENTURA.doradoCada; PARTIDA.pendiente = { dorado: true, par: [] }; PAGO_DICE = fraseBuho('dorada'); }
  else {
    const p = PARTIDA.gratis > 0 ? 0 : AVENTURA.precioCofre; if (PARTIDA.monedas < p) { decir(`Faltan ${p - PARTIDA.monedas} monedas`); return null; }
    PARTIDA.pendiente = { par: sortearPar() }; PAGO_DICE = p ? fraseBuho('paga') : ''; if (p) PARTIDA.monedas -= p; else PARTIDA.gratis--; PARTIDA.cofres++; PARTIDA.sinDorado++;
  }
  AVISO = null; msgT = 0; CARTA = armarCarta(PARTIDA.pendiente); CARTA.dicho = TUT ? 'Veamos qué le toca.' : PAGO_DICE; if (SERIE && SERIE.va++) CARTA.t = T_RULETA;   // del segundo en adelante parte girando
  guardarPartida(); pintarPanel(); return CARTA;
}
// Abre varios seguidos, un par a la vez, primero los gratis. Cada uno se paga al abrirse.
const cuantosJuntos = () => Math.min(AVENTURA.tanda, PARTIDA.gratis + Math.floor(PARTIDA.monedas / AVENTURA.precioCofre));
function abrirSerie() { const n = cuantosJuntos(); if (n < 2) return abrirCofre(); SERIE = { va: 0, total: n, nuevas: 0 }; if (!abrirCofre()) SERIE = null; }
function armarCarta({ par, dorado, inicio }, listo) { const tLista = dorado ? 1.2 : T_LISTA; return { par, dorado, inicio, tLista, rul: par.map(ruletaDe), t: listo ? tLista : 0, fin: null }; }
function elegirCarta(k) { const c = CARTA; if (cartaLista() && !c.fin && c.par[k]) recibir(c.par[k], c.par.find((_, i) => i !== k)); }
function recibir(f, otra) {
  const c = CARTA, nueva = !PARTIDA.tengo[f], hueco = FORMAS[f].rol, el = FORMAS[f].casa; let auto = 0;
  if (nueva) { PARTIDA.tengo[f] = { nivel: 1, copias: 0 }; if (!PARTIDA.equipo[hueco]) { auto = hueco + 1; PARTIDA.equipo[hueco] = f; ajustarUlti(); } } else PARTIDA.tengo[f].copias = Math.min(COPIAS_MAX, PARTIDA.tengo[f].copias + 1);
  PARTIDA.salidas = [...PARTIDA.salidas, { f, otra, nueva, dorado: c.dorado, run: PARTIDA.runs.length }].slice(-60); PARTIDA.pendiente = null; ranurasListas(); guardarPartida();
  onda(el, COFRE.x, COFRE.y, nueva ? 150 : 100); chispas(el, COFRE.x, COFRE.y, nueva ? 60 : 30, nueva ? 300 : 200, 30); sacudir(nueva ? 7 : 3);
  if (!SERIE || c.dorado) c.fin = { f, nueva, auto };
  else { SERIE.nuevas += nueva; if (SERIE.va >= SERIE.total || !abrirCofre()) { const { va, nuevas: n } = SERIE, r = va - n; SERIE = CARTA = null; decir(`${va} páginas: ${n} ${n === 1 ? 'nueva' : 'nuevas'} y ${r} ${r === 1 ? 'repetida' : 'repetidas'}`); msgT = 4; } }
  pintarPanel();
}
/* Apertura tipo tómbola: tiembla y se escapa la luz, pasan habilidades como ruleta y las cartas se dan vuelta */
const T_RULETA = 1.5, T_VOLTEA = 1.5, T_LISTA = 1.8;   // el libro pasa hojas rápido y enseguida aparece la pantalla de elegir
function ruletaDe(f) {       // secuencia de lo que pasa por la ruleta; los intervalos se alargan y termina en el resultado
  const sec = [], n = 18; let t = T_RULETA; for (let i = 0; i < n; i++) { const pos = POZO.filter(k => k !== sec[i - 1]?.f); sec.push({ t, f: i === n - 1 ? f : pos[Math.floor(Math.random() * pos.length)] }); t += .05 + .2 * Math.pow(i / (n - 1), 2.2); }
  return sec;
}
const fRuleta = (rul, t) => { let r = rul[0]; for (const e of rul) if (t >= e.t) r = e; return r.f; };
const cartaLista = () => CARTA && CARTA.t >= CARTA.tLista;
function saltarApertura() { if (CARTA && CARTA.t < CARTA.tLista) CARTA.t = CARTA.tLista - .001; }
function cerrarCarta(slot) { const c = CARTA.fin; if (!c) return; CARTA = null; if (slot >= 0 && c.nueva && !c.auto) { equipar(c.f); decir(`${FORMAS[c.f].nombre} quedó en la tecla ${FORMAS[c.f].rol + 1}`); } else pintarPanel(); }
const cercaCofre = () => modo === 'aventura' && grupo === 'campamento' && !ZSEG && dist(P, BUHO) < (window.PZ?.on() ? 105 : 92);
const CUAD_A = [1600, 770];   // junto a la pila de libros de la derecha (dibujo de la pieza)
const cercaCuaderno = () => modo === 'aventura' && grupo === 'campamento' && !ZSEG && !!window.PZ?.on() && !PARTIDA.tut && (([x, y]) => dist(P, { x, y }))(PZ.A(...CUAD_A)) < 105;
const cercaAtril = () => modo === 'aventura' && grupo === 'campamento' && !ZSEG && dist(P, { x: COFRE.x, y: COFRE.y + 30 }) < 110;
// Copias juntadas para el nivel que sigue: tiene, pide y si alcanza. mas suma copias que aún no se guardan.
const RANGO = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? n;
function avance(f, mas = 0) { const p = PARTIDA.tengo[f], N = NIVELES_HAB[p.nivel]; if (!N) return null; const base = NIVELES_HAB[p.nivel - 1].copias, tiene = p.copias + mas - base; return { nivel: p.nivel + 1, tiene, pide: N.copias - base, oro: N.oro, lista: p.copias + mas >= N.copias, mejora: `Cooldown −8 % · Daño +10 %${N.cantidad ? ` · ${FORMAS[f].cantidad} +1` : ''}` }; }
function subir(f) {
  const A = avance(f); if (RUN || !A?.lista || PARTIDA.monedas < A.oro) return;
  PARTIDA.monedas -= A.oro; PARTIDA.tengo[f].nivel++; PARTIDA.mejoras = [...PARTIDA.mejoras, { f, n: A.nivel, run: PARTIDA.runs.length }].slice(-40); const el = FORMAS[f].casa; onda(el, P.x, P.y, 90); chispas(el, P.x, P.y, 24, 180, 24); decir(`${FORMAS[f].nombre}: Rango ${RANGO(A.nivel)}`); ranurasListas(); guardarPartida(); pintarPanel();
}

/* ---------- Cada cuadro ---------- */
function tickAventura(dt) {
  if (modo !== 'aventura') return;
  tickInicio(dt); tickDicho(dt); if (RUN && !RUN.cerrada && P.hp > 0 && P.hp < P.max * .3 && !(RUN.bajaT > 0)) { RUN.bajaT = 25; bossDice('baja'); } if (RUN?.bajaT > 0) RUN.bajaT -= dt;
  if (AVISO && !RUN && !CARTA && (AVISO.t -= dt) <= 0) AVISO = null;
  if (SUBIO && (SUBIO.t -= dt) <= 0) SUBIO = null;
  if (CARTA) { const a = CARTA.t; CARTA.t += dt; if (a < CARTA.tLista && cartaLista() && !CARTA.llave) { chispas('fuego', COFRE.x, COFRE.y, 30, 200, 30); sacudir(CARTA.dorado ? 6 : 3); } }
  VUELAN = VUELAN.filter(c => { c.t += dt; if (c.t < .55) { c.x += c.vx * dt; c.y += c.vy * dt; c.vz -= 520 * dt; c.z = Math.max(0, c.z + c.vz * dt); if (!c.z) { c.vx *= .8; c.vy *= .8; } return true; } const a = Math.atan2(P.y - c.y, P.x - c.x), v = 420 + 700 * (c.t - .55); c.x += Math.cos(a) * v * dt; c.y += Math.sin(a) * v * dt; c.z += (26 - c.z) * dt * 6; return Math.hypot(P.x - c.x, P.y - c.y) > 16 && c.t < 4; });
  if (RUN && !RUN.cerrada) { if (P.hp > 0) RUN.seg += dt; if (!RUN.limpia && P.hp > 0) { RUN.salaT += dt; tickInvoca(dt); if (tickHordas(dt)) salaLimpia(); } }
  if (grupo === 'campamento') { P.hp = P.max; const d = dist(P, COFRE); if (d < 34) { P.x = COFRE.x + (P.x - COFRE.x) * 34 / (d || 1); P.y = COFRE.y + (P.y - COFRE.y) * 34 / (d || 1); } chocarLugar(); }
  for (const O of PORTALES) O.t += dt;
}
// Al portal se entra con E, para no caer adentro al pasar caminando
const portalCerca = () => modo === 'aventura' && !CARTA && P.hp > 0 && !P.salto && PORTALES.find(O => O.t > .5 && dist(P, O) < (O.tema ? 105 : 80));
function cruzarPortal(O) {
  if (O.entrada === 'rift') return faltanCofres() ? decir('¿Sin un solo hechizo? Abra una página mía antes de bajar al Rift.') : abrirSel();
  if (O.entrada === 'bajar') return empezarRun(O.zona);
  if (O.entrada === 'volver') return campamento();
  if (RUN) return RUN.cerrada ? (PARTIDA.vuelve === 'jefe' && sigZona(RUN.tema) ? zonaSegura(sigZona(RUN.tema)) : campamento()) : entrarSala(RUN.sala + 1, P.hp);
  if (!abierto(O.tema)) { if (tieneObjeto(O.tema)) ponerObjeto(O); else { decir(porQueCerrado(O.tema)); msgT = 3.5; } }
  else if (faltanCofres()) decir('¿Sin un solo hechizo? Abra una página mía antes de bajar al Rift.'); else empezarRun(O.tema);
}
function caerAventura() { if (TUT) return caerTutorial(); cerrarRun('cayó'); campamento(); }

/* ---------- Dibujo ---------- */
// Rayos de luz que se escapan del cofre; toman el color de lo que pasa por la ruleta
function luzCofre(c) {
  const el = c.fin ? FORMAS[c.fin.f].casa : c.t >= T_RULETA && c.t < T_VOLTEA && !c.dorado ? FORMAS[fRuleta(c.rul[0], c.t)].casa : null, k = Math.min(1, c.t / 1.6), pico = c.t >= T_VOLTEA - .3 ? 1 : 0;
  const col = (a) => el ? rgba(el, 'luz', a) : `rgba(240,212,138,${a})`, x = COFRE.x, y = COFRE.y - (window.PZ?.on() ? 150 : 20);
  g.save(); g.globalCompositeOperation = 'lighter'; const r = 40 + 130 * k, gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, col(.55 * k + .2 * pico)); gr.addColorStop(1, col(0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  const n = 9; for (let i = 0; i < n; i++) { const a = -PI / 2 + (i - (n - 1) / 2) * .26 + Math.sin(T * 2 + i * 1.7) * .06, L = (70 + 150 * k) * (.7 + .3 * Math.sin(T * 7 + i * 2.3)), w = .05 + .03 * k; g.fillStyle = col(.32 * k); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - w) * L, y + Math.sin(a - w) * L); g.lineTo(x + Math.cos(a + w) * L, y + Math.sin(a + w) * L); g.closePath(); g.fill(); }
  g.restore(); if (c.t < c.tLista && Math.random() < .5) chispas(el ?? 'fuego', x + azar(-14, 14), y, 1, 60 + 80 * k, 24);
}
// El cofre dorado es el mismo dibujo bañado en oro
let dibDorado = null;
function cofreDorado() { if (dibDorado || !dibCofre.naturalWidth) return dibDorado ?? dibCofre; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = dibCofre.width; c.height = dibCofre.height; q.drawImage(dibCofre, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,196,48,.55)'; q.fillRect(0, 0, c.width, c.height); return dibDorado = c; }
function cuadroCofre(i, x, y, k, oro) { g.drawImage(oro ? cofreDorado() : dibCofre, i * 16, 0, 16, 16, Math.round(x - 8 * k), Math.round(y - 15 * k), 16 * k, 16 * k); }
const moneda = (x, y, k, f = Math.floor(T * 9) % 4) => g.drawImage(dibCofre, (3 + f) * 16, 0, 16, 16, x - 8 * k, y - 12 * k, 16 * k, 16 * k);
function ordenAventura(orden) {
  if (RUN && grupo !== 'campamento' && !TUT && typeof decoBioma === 'function') { const arena = RUN.sala > salasRun(); decoBioma(orden, arena || RUN.tema === 'cruce' ? RUN.tema : RUN.piso); }
  if (modo !== 'aventura') return;
  if (RUN) orden.push({ y: P.y - .5, p: pintaRacha });
  if (grupo === 'campamento') ordenLugar(orden);
  if (TUT) ordenTut(orden);
  if (grupo === 'campamento' && !ZSEG) orden.push({ y: COFRE.y, p: () => {
    const c = CARTA?.llave ? null : CARTA, { x, y } = COFRE, oro = c ? c.dorado : doradoListo(), abre = c && c.tLista - .5, tiembla = c && c.t < abre ? azar(-1, 1) * Math.min(5, .8 + c.t * 1.6) : 0; if (!window.PZ?.on()) sombra(x, y, 34);
    if (c) luzCofre(c); else if (oro && !window.PZ?.on()) { const r = 74 + 8 * Math.sin(T * 3), gr = g.createRadialGradient(x, y - 16, 4, x, y - 16, r); gr.addColorStop(0, 'rgba(255,208,96,.5)'); gr.addColorStop(1, 'rgba(255,208,96,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y - 16, r, 0, TAU); g.fill(); }
    if (!window.PZ?.on()) dibujaCentro(x + tiembla, y + 6, c, oro); if (c) return;
    // el costo y la página dorada son asunto de Pergamino (se leen bajo el búho), no del atril
  } });
  // El aviso de abrir va encima de todo para que el mago no lo tape
  if (cercaFogata() && !CARTA) orden.push({ y: 1e9, p: () => texto('E: descansar y cambiar habilidades', CX, CY + 90, 17, '#f0d48a') });
  if (cercaCofre() && !CARTA) orden.push({ y: 1e9, p: () => { texto('E: hablar con Pergamino', BUHO.x, BUHO.y + (window.PZ?.on() ? 46 : 100), 17, '#f0d48a');
  } });
  if (cercaCuaderno() && !CARTA) orden.push({ y: 1e9, p: () => { const [x, y] = PZ.A(1655, 640); texto('E: abrir el cuaderno de Magnus', x, y, 17, '#f0d48a'); } });
  if (cercaAtril() && !CARTA) orden.push({ y: 1e9, p: () => { texto((PARTIDA.plumas | 0) > 0 ? 'E: usar la pluma' : 'E: abrir el libro', COFRE.x, COFRE.y + (window.PZ?.on() ? 52 : 70), 17, '#f0d48a');
  } });
  ordenInicio(orden); for (const O of PORTALES) orden.push({ y: O.entrada === 'volver' || (!O.tema && !O.entrada) ? O.y - 120 : O.y, p: () => pintaPortal(O) });
  const O = portalCerca(); if (O) orden.push({ y: 1e9, p: () => texto(RUN ? (O.llamado ? 'E: volver a la pieza' : 'E: entrar') : O.entrada ? (O.entrada === 'rift' ? (guiaOn() ? 'E: bajar al Rift' : 'E: elegir zona') : O.entrada === 'bajar' ? 'E: bajar' : 'E: volver a la pieza') : !abierto(O.tema) ? (tieneObjeto(O.tema) ? `E: poner ${OBJETOS[O.tema].n}` : pideDe(O.tema)) : faltanCofres() ? 'Primero, páginas con Pergamino' : '', O.x, O.y + (RUN ? 40 : O.entrada ? 70 : -148), 19, '#f0d48a') });
  for (const c of VUELAN) orden.push({ y: c.y, p: () => { sombra(c.x, c.y, c.llave ? 12 : 5, .3); if (c.llave) { luz(c.x, c.y - c.z - 20, 60, .5, '255,214,110'); pintaLlave(c.x, c.y - c.z - 24 + 3 * Math.sin(T * 5), 1.8); } else moneda(c.x, c.y - c.z, 2, Math.floor((T + c.vx) * 10) & 3); } });
}
// En el campamento cada portal lleva el color de su run
function pintaPortalViejo(O) {
  const R = RUNS[O.tema ?? RUN?.tema], [cr, cg, cb] = [1, 3, 5].map(i => parseInt(R.color.slice(i, i + 2), 16)), c = (k, a = 1) => `rgba(${[cr, cg, cb].map(v => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))},${a})`;
  if (O.tema && !RUN) { pintaCuadro(O); const listo2 = !faltanCofres(); placa(R.nombre, abierto(O.tema) ? `${ENEMIGOS[R.boss].nombre}, dificultad ${tierDe(O.tema)}` : 'Tapado', O.x, O.y + 26, listo2 ? '#ece5d6' : '#a89f8c', listo2 ? c(1.5) : '#a89f8c'); return; }
  const { x, y } = O, k = lim(O.t / .5, .1, 1), m = O.tema ? .82 : 1, cy = y - 52 * k * m; if (O.tema) { sombra(x, y, 60); pon3(DIBUJOS['arco_' + O.tema], x, y + 3); if (!abierto(O.tema)) { g.fillStyle = 'rgba(12,10,8,.72)'; g.beginPath(); g.ellipse(x, y - 60, 34, 52, 0, PI, TAU); g.lineTo(x + 34, y); g.lineTo(x - 34, y); g.fill(); pintaCandado(x, y - 46); placa(R.nombre, pideDe(O.tema), x, y + 34, '#cfc6b2', '#a89f8c'); return; } } portalMagico(x, y, k, [cr, cg, cb].map(v => Math.min(255, v * 1.15 + 30)), m);
  if (RUN) { texto(RUN.cerrada ? (PARTIDA.vuelve === 'jefe' && sigZona(RUN.tema) ? `Bajar: piso ${pisoNum(sigZona(RUN.tema))}` : 'A la pieza') : RUN.sala === salasRun() ? 'Al jefe' : `A la sala ${RUN.sala + 1}`, x, y - 122 * k, 16, '#ece5d6'); return; }
  const listo = !faltanCofres(); placa(R.nombre, `${ENEMIGOS[R.boss].nombre}, dificultad ${tierDe(O.tema)}`, x, y + 34, listo ? '#ece5d6' : '#a89f8c', listo ? c(1.5) : '#a89f8c');
}
function parrafo(s, x, y, ancho, tam, color) { g.font = `400 ${tam}px "Alegreya Sans",Seravek,"Gill Sans",Candara,sans-serif`; g.textAlign = 'center'; g.fillStyle = color; let l = ''; for (const p of s.split(' ')) { if (g.measureText(l + ' ' + p).width > ancho && l) { g.fillText(l, x, y); y += tam * 1.25; l = p; } else l = l ? l + ' ' + p : p; } g.fillText(l, x, y); return y + tam * 1.25; }
function hudAventura() {
  if (modo !== 'aventura') return; if (RUN && !CARTA && !AVISO) pintaDichoBoss(); if (TUT) return hudTut(); hudPersonaje();
  moneda(VW - 26, 32, 2, 0); texto(PARTIDA.monedas, VW - 42, 32, 21, '#f0d48a', 'right'); if (RUN) { texto(`+${RUN.monedas} en esta incursión`, VW - 16, 54, 14, '#cfc6b2', 'right'); if (!GRUPOS[grupo].solo) { texto(`${RUNS[RUN.tema].nombre}, dificultad ${RUN.tier}, sala ${RUN.sala} de ${totalSalas()}`, 16, 30, 18, '#ece5d6', 'left'); if (!RUN.limpia && !RUN.g1) texto(`Horda ${RUN.ol} de ${RUN.oleadas.length}, quedan ${E.length}`, 16, 51, 15, '#cfc6b2', 'left'); } }
  else if (false) texto(faltanCofres() ? 'En el libro de la pieza están las habilidades.' : textoCamp(), 16, 52, 15, '#cfc6b2', 'left'), texto(`Campamento. Habilidades: ${Object.keys(PARTIDA.tengo).length} de ${POZO.length}`, 16, 30, 18, '#ece5d6', 'left'), puntosLibres() > 0 && texto(`Puntos para repartir: ${puntosLibres()} (pestaña Personaje)`, 16, 73, 15, '#f0d48a', 'left');
  if (false && AVISO && !RUN && !CARTA) { const r = AVISO.r; texto(r.fin === 'completó' ? `Jefe vencido: ${r.boss}` : r.fin === 'cayó' ? 'El mago cayó' : 'Incursión abandonada', VW / 2, VH * .66, 28, '#ece5d6'); texto(`Sala ${r.sala} de ${r.de}, ${r.bajas} ${r.bajas === 1 ? 'baja' : 'bajas'}, +${r.monedas} ${r.monedas === 1 ? 'moneda' : 'monedas'}${r.mato ? '. Lo mató ' + r.mato : ''}`, VW / 2, VH * .66 + 27, 17, '#ece5d6'); (AVISO.notas ?? []).forEach((s, i) => texto(s, VW / 2, VH * .66 + 52 + i * 22, 18, '#f0d48a')); lineasAporte(r).forEach((s, i) => texto(s, VW / 2, VH * .66 + 52 + ((AVISO.notas ?? []).length + i) * 22, 16, '#cfe6b8')); }
  if (RUN?.notas && FINAL && !(typeof FIN !== 'undefined' && FIN)) RUN.notas.forEach((s, i) => texto(s, VW / 2, VH * .24 + 58 + i * 23, 18, '#f0d48a'));
  hudCamp(); ZONAS = []; if (ZSEG && !RUN && !CARTA) texto(`Zona segura: piso ${pisoNum(ZSEG)}, ${RUNS[ZSEG].nombre.toLowerCase()}`, VW / 2, 34, 20, '#f0d48a'); if (!CARTA) return; if (CARTA.zonas) hudZonas(); else if (CARTA.llave) hudLlave(); else if (CARTA.fin) hudElegida(); else if (CARTA.dorado) hudDorado(); else hudPar();
}

/* ---------- Cartas ---------- */
const encima = (x, y, w, h) => Math.abs(raton.sx - x) < w / 2 && Math.abs(raton.sy - y) < h / 2;      // x, y: centro
const zona = (x, y, w, h, hacer) => { ZONAS.push({ x, y, w, h, hacer }); return encima(x, y, w, h); };
// Qué ganas con esta carta
function queDa(f) { if (!PARTIDA.tengo[f]) return ['Nueva', true]; const A = avance(f, 1); return [A ? A.lista ? `Lista para Rango ${RANGO(A.nivel)}` : `Copia ${A.tiene} de ${A.pide} para Rango ${RANGO(A.nivel)}` : 'Copia', false]; }
function marco(x, y, w, h, el, grosor, brillo) { g.fillStyle = 'rgba(20,17,12,.97)'; g.strokeStyle = rgba(el, brillo ? 'luz' : 'base', 1); g.lineWidth = grosor; if (brillo) { g.shadowColor = rgba(el, 'luz', .9); g.shadowBlur = 22; } g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 7); g.fill(); g.stroke(); g.shadowBlur = 0; }
function medalla(f, x, y, k) { const el = FORMAS[f].casa; g.fillStyle = rgba(el, 'osc', .55); g.beginPath(); g.arc(x, y, 23.5 * k, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.scale(k, k); icono(f, 0, 0, el); g.restore(); }
// El alto de la carta se ajusta al texto: ninguna descripción se sale, y todo el conjunto se escala a la ventana
const lineasDe = (s, ancho, tam) => { g.font = `400 ${tam}px "Alegreya Sans",Seravek,"Gill Sans",Candara,sans-serif`; let n = 1, l = ''; for (const p of s.split(' ')) { if (g.measureText(l + ' ' + p).width > ancho && l) { n++; l = p; } else l = l ? l + ' ' + p : p; } return n; };
const altoCarta = (f, w) => Math.max(322, 171 + lineasDe(FORMAS[f].que, w - 36, 15) * 18.75 + 52);
function medidasCartas(fs) { const w = 280, h = Math.max(...fs.map(f => altoCarta(f, w))), k = lim(Math.min((VH - 150) / h, (VW - 40) / (w * fs.length + 26 * (fs.length - 1))), .5, 1.25); return { w: w * k, h: h * k, k, sep: 26 * k }; }
const ILU_C = {}; function iluCarta(f) { let i = ILU_C[f]; if (!i) { i = ILU_C[f] = new Image(); i.src = 'ilustraciones/' + f + '.jpg'; } return i.complete && i.naturalWidth ? i : null; }
// Precarga y decodifica todas las ilustraciones al arrancar: antes cargaban recién al mostrar las cartas y aparecían a tirones
setTimeout(() => { try { Object.keys(FORMAS).forEach(f => { const i = iluCarta(f); const im = ILU_C[f]; im && im.decode && im.decode().catch(() => { }); }); } catch { } }, 400);
function cartaGrande(f, x, y, w, h, pie, resalta, nueva, k = 1) {
  const F = FORMAS[f], el = F.casa, y0 = y - h / 2; marco(x, y, w, h, el, resalta ? 5 : 3, resalta); const ilu = iluCarta(f); if (ilu) { const SW = w - 20 * k, SH = 118 * k, sh = ilu.naturalWidth * SH / SW, sy = (ilu.naturalHeight - sh) * .4; g.save(); g.beginPath(); g.rect(x - SW / 2, y0 + 10 * k, SW, SH); g.clip(); g.drawImage(ilu, 0, sy, ilu.naturalWidth, sh, x - SW / 2, y0 + 10 * k, SW, SH); g.restore(); g.strokeStyle = rgba(el, 'luz', .9); g.lineWidth = 2; g.strokeRect(x - SW / 2, y0 + 10 * k, SW, SH); } else medalla(f, x, y0 + 58 * k, 1.7 * k);
  texto(F.nombre, x, y0 + (ilu ? 158 : 126) * k, (F.nombre.length > 18 ? 19 : 23) * k, rgba(el, 'luz', 1)); texto(PARTIDA.tengo[f] ? `${ELEMENTOS[el].nombre}, Rango ${RANGO(nivelDe(f))}` : ELEMENTOS[el].nombre, x, y0 + (ilu ? 179 : 147) * k, 14 * k, '#cfc6b2'); parrafo(F.que, x, y0 + (ilu ? 201 : 171) * k, w - 36 * k, 15 * k, '#ece5d6'); texto(pie, x, y0 + h - 16 * k, 16 * k, nueva ? '#ffe9a8' : '#f0d48a');
}
// Mientras gira muestra lo que pasa por la ruleta; después se da vuelta. Devuelve la habilidad si ya se ve su cara.
function girando(rul, f, x, y, w, h) {
  const t = CARTA.t; if (t >= T_LISTA) return f; if (t < T_RULETA) return null; const p = lim((t - T_VOLTEA) / (T_LISTA - T_VOLTEA), 0, 1), cara = p >= .5, q = cara ? f : fRuleta(rul, t), el = FORMAS[q].casa, k = h / 288, entra = Math.min(1, (t - T_RULETA) / .18);
  g.save(); g.translate(x, y); g.scale(entra * Math.max(.02, Math.abs(Math.cos(p * PI))), entra); marco(0, 0, w, h, el, 4, true); medalla(q, 0, -h * .12, Math.max(1, 1.9 * k)); if (!cara) texto('?', 0, h * .32, Math.max(24, 52 * k), rgba(el, 'luz', .85)); g.restore(); return null;
}
const saltar = y => texto('E o Espacio: saltar', VW / 2, y, 14, '#cfc6b2');
const velo = a => { g.fillStyle = `rgba(12,10,7,${a})`; g.fillRect(0, 0, VW, VH); };
function hudPar() {
  const c = CARTA, par = c.par; if (c.t < T_RULETA) return;   // antes, el libro pasa las hojas en el mundo
  if (TUT) { g.fillStyle = 'rgba(8,6,5,.8)'; g.fillRect(0, 0, VW, VH); } else fondoPueblo();   // pantalla limpia: el pueblo oscurecido, sin letreros, y las dos habilidades
  const { w, h, k, sep } = medidasCartas(par), y = VH * .5 + 8 * k;
  par.forEach((f, i) => { const x = VW / 2 + (i - (par.length - 1) / 2) * (w + sep); if (!girando(c.rul[i], f, x, y, w, h)) return; const [pie, nueva] = queDa(f), sobre = zona(x, y, w, h, () => elegirCarta(i)); cartaGrande(f, x, y - (sobre ? 5 : 0), w, h, pie, sobre, nueva, k); texto(i + 1, x, y + h / 2 + 24 * k, 20 * k, sobre ? '#ffe9a8' : '#cfc6b2'); });
  if (cartaLista()) texto(c.inicio ? 'Pergamino: «Hay tres elementos base. Elija uno: es el primer paso.»' : par.length > 1 ? 'Pergamino: «Una sola. Elija con cuidado.»' : 'La única que queda: clic o 1', VW / 2, y - h / 2 - 22 * k, 20 * k, '#ece5d6'); else { saltar(y + h / 2 + 26 * k); if (c.dicho) texto(`Pergamino: «${c.dicho}»`, VW / 2, y - h / 2 - 22 * k, 18 * k, '#f0d48a'); }
  if (SERIE) { const n = SERIE.total, x0 = VW / 2 - n * 9, yy = y + h / 2 + 50 * k; for (let i = 0; i < n; i++) { g.fillStyle = i < SERIE.va - 1 ? '#a8843a' : i === SERIE.va - 1 ? '#ffe9a8' : '#4a4436'; g.fillRect(x0 + i * 18 + 2, yy, 14, 7); } texto(`Lectura ${SERIE.va} de ${n}`, VW / 2, yy + 26, 15, '#cfc6b2'); }
}
function hudElegida() {
  const { f, nueva, auto } = CARTA.fin, A = avance(f), listo = !nueva && A?.lista; if (TUT) { g.fillStyle = 'rgba(8,6,5,.8)'; g.fillRect(0, 0, VW, VH); } else fondoPueblo();
  const { w, h, k } = medidasCartas([f]), W = w * 300 / 280, y = VH * .5;
  cartaGrande(f, VW / 2, y, W, h, nueva ? '¡Habilidad nueva!' : !A ? 'Nivel máximo' : listo ? `Lista para Rango ${RANGO(A.nivel)}` : `Copias: ${A.tiene} de ${A.pide} para Rango ${RANGO(A.nivel)}`, true, nueva, k);
  texto(nueva ? auto ? `Quedó equipada en la tecla ${auto}. E o Espacio: seguir` : `Es de la tecla ${FORMAS[f].rol + 1}: 1, 2, 3 o 4 la equipa (reemplaza a ${FORMAS[PARTIDA.equipo[FORMAS[f].rol]]?.nombre}) · Espacio: solo guardar` : listo ? `Rango ${RANGO(A.nivel)} en el libro: ${A.oro} de oro. E o Espacio: seguir` : 'E o Espacio: seguir', VW / 2, y + h / 2 + 28 * k, 16 * Math.max(.8, k), '#ece5d6');
  CARTA.dicho2 ??= TUT ? 'Esa será su primera. Ahora, al Rift.' : fraseBuho(nueva ? 'nueva' : 'repetida'); texto(`Pergamino: «${CARTA.dicho2}»`, VW / 2, y + h / 2 + 54 * Math.max(.8, k), 15, '#f0d48a');
}
// Franja inferior con lo que hace la carta bajo el cursor
function detalle(f, y, si, extra) { if (f) { const F = FORMAS[f]; texto(`${F.nombre}, ${ELEMENTOS[F.casa].nombre.toLowerCase()}${extra ? '. ' + extra : ''}`, VW / 2, y, 17, rgba(F.casa, 'luz', 1)); parrafo(F.que, VW / 2, y + 21, 720, 15, '#ece5d6'); } else texto(si, VW / 2, y + 8, 16, '#cfc6b2'); }
// Dorado: las 26 a la vista, una fila por elemento; las que ya tienen todas sus copias salen apagadas
function hudDorado() {
  const c = CARTA; if (!cartaLista()) return; velo(.9); const w = 94, h = 118, y0 = VH / 2 - 160; let mira = null; texto('Página dorada: la que se escoja', VW / 2, y0 - h / 2 - 20, 24, '#ffe9a8'); if (c.dicho) texto(`Pergamino: «${c.dicho}»`, VW / 2, y0 - h / 2 - 48, 17, '#f0d48a');
  Object.keys(ELEMENTOS).forEach((el, fila) => { const L = POZO.filter(f => FORMAS[f].casa === el), paso = Math.min(w + 6, (VW - 20) / L.length); L.forEach((f, i) => { const x = VW / 2 + (i - (L.length - 1) / 2) * paso, y = y0 + fila * (h + 10), p = PARTIDA.tengo[f], full = p?.copias >= COPIAS_MAX, sobre = encima(x, y, paso - 6, h); if (sobre) mira = f; if (!full) zona(x, y, paso - 6, h, () => recibir(f));
    g.globalAlpha = full ? .3 : 1; marco(x, y, paso - 6, h, el, sobre && !full ? 4 : 1.5, sobre && !full); medalla(f, x, y - 27, .95); parrafo(FORMAS[f].nombre, x, y + 13, paso - 12, 13, rgba(el, 'luz', 1)); texto(full ? 'Completa' : p ? `Rango ${RANGO(p.nivel)}` : 'Nueva', x, y + h / 2 - 7, 12, p ? '#cfc6b2' : '#f0d48a'); g.globalAlpha = 1; }); });
  const yb = y0 + 2 * (h + 10) + h / 2 + 28; detalle(mira, yb, 'Clic en una página', mira && PARTIDA.tengo[mira] && queDa(mira)[0]);
}

/* ---------- Panel ---------- */
let borraT = 0;
function pintarAventura() {
  const enRun = !!RUN && !RUN.cerrada, q = enRun ? ' disabled' : '';
  $('magos').innerHTML = Object.keys(MAGOS).map(m => `<button data-ulti="${m}" class="${m === mago ? 'on' : ''}"${enRun || !cuantas(m) ? ' disabled' : ''}><i style="background-image:url(sprites/mago_${m}_walk.png)"></i>${ELEMENTOS[m].nombre}</button>`).join('');
  $('regla').textContent = !tieneUlti() ? `Ulti (R) bloqueada. ${comoUlti()}` : `Ulti (R) de ${ELEMENTOS[mago].nombre.toLowerCase()}, dura ${duraUlti()} s: ${ELEMENTOS[mago].ulti.replace('8 s: ', '')} Dura más mientras más habilidades de ese elemento lleve el mago.`;
  const boton = (f, A) => `<button data-sube="${f}"${enRun || !A.lista || PARTIDA.monedas < A.oro ? ' disabled' : ''} title="Subir a nivel ${A.nivel}: ${A.oro} monedas">Subir (${A.oro})</button>`;
  const copias = A => `<span class="copias" title="${A.tiene} de ${A.pide} copias">${Array.from({ length: A.pide }, (_, n) => `<i class="${n < A.tiene ? 's' : ''}"></i>`).join('')}</span>`;
  pintarPersonaje(enRun);
  $('ranuras').innerHTML = `<p class="bolsa"><b>${PARTIDA.monedas}</b> monedas${enRun ? '. Los cambios se hacen en la pieza.' : ''}</p>` + [0, 1, 2, 3].map(i => {
    const f = PARTIDA.equipo[i], ops = POZO.filter(k => PARTIDA.tengo[k] && FORMAS[k].rol === i),
      sel = `<select data-equipa="${i}" aria-label="Habilidad de la tecla ${i + 1}"${q}>${f ? '' : '<option value="" selected>Vacía</option>'}${ops.map(k => `<option value="${k}"${k === f ? ' selected' : ''}>${FORMAS[k].nombre} (${ELEMENTOS[FORMAS[k].casa].nombre.toLowerCase()}, nivel ${nivelDe(k)})${PARTIDA.equipo.includes(k) && k !== f ? ` · en tecla ${PARTIDA.equipo.indexOf(k) + 1}` : ''}</option>`).join('')}</select>`;
    if (!f) return `<div class="ran" style="--e:168,159,140"><header><b>${i + 1}</b>${ops.length ? sel : '<span class="nota">Vacía: búscala en los cofres</span>'}</header></div>`;
    const c = calc(i), F = c.F, A = avance(f);
    return `<div class="ran" style="--e:${ELEMENTOS[F.casa].base}"><header><b>${i + 1}</b>${sel}</header>
    <div class="valores"><span>Daño ${signo(Math.round(c.dano * 10) / 10)}</span><span>Cooldown ${num(c.cd)} s</span><span>${F.cantidad} ${c.cant}</span></div>
    ${A ? `<div class="mejora"><span>Nivel ${A.nivel}: ${A.mejora}</span>${boton(f, A)}${copias(A)}</div>` : '<div class="mejora"><span>Nivel máximo</span></div>'}
    <p>${F.que}</p></div>`; }).join('');
  $('rifts').innerHTML = panelRifts();
  $('tituloCol').textContent = `Colección: ${Object.keys(PARTIDA.tengo).length} de ${POZO.length}`;
  $('coleccion').innerHTML = Object.keys(ELEMENTOS).map(e => { const L = POZO.filter(f => FORMAS[f].casa === e), si = L.filter(f => PARTIDA.tengo[f]); return `<div style="--e:${ELEMENTOS[e].base}"><h3>${ELEMENTOS[e].nombre}, ${si.length} de ${L.length}</h3>${si.map(f => { const A = avance(f); return `<div class="col"><span>${FORMAS[f].nombre}<small>nivel ${nivelDe(f)}</small></span>${A ? copias(A) + boton(f, A) : '<span></span><small>Máximo</small>'}</div>`; }).join('')}</div>`; }).join('');
  $('runs').replaceChildren(...PARTIDA.runs.slice(-8).reverse().map(r => { const d = document.createElement('p'); d.textContent = tituloRun(r); return d; })); if (!PARTIDA.runs.length) $('runs').textContent = 'Sin incursiones todavía.';
}
$('panel').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; let mio = true;
  if (d.modo) { if (d.modo !== modo) ponerModo(d.modo); }
  else if (modo !== 'aventura') mio = false;
  else if (d.ulti) { PARTIDA.ulti = d.ulti; ajustarUlti(); limpiarJugador(); guardarPartida(); pintarPanel(); }
  else if (d.sube) subir(d.sube);
  else if (d.st) { const [k, n] = d.st.split(','); ponerPunto(k, +n); }
  else if (b.id === 'bRespec') { if (!RUN) { PARTIDA.stats = STATS_CERO(); statsCambiados(); } }
  else if (b.id === 'bGrupo') { if (RUN) { cerrarRun('abandonó'); campamento(); } }
  else if (b.id === 'bNueva') { if (T0() - borraT < 4000) { borraT = 0; b.textContent = 'Empezar de cero'; RUN = null; PARTIDA = partidaInicio(); guardarPartida(); ajustarUlti(); campamento(); } else { borraT = T0(); b.textContent = 'Se borra todo. Otro clic para confirmar'; setTimeout(() => { if (T0() - borraT >= 3900) b.textContent = 'Empezar de cero'; }, 4000); } }
  else mio = false;
  if (mio) { ev.stopImmediatePropagation(); b.blur(); }
}, true);
const T0 = () => performance.now();
$('panel').addEventListener('change', ev => { const t = ev.target; if (modo === 'aventura' && t.dataset.equipa) { ev.stopImmediatePropagation(); if (!RUN) { if (t.value) equipar(t.value, +t.dataset.equipa); else pintarPanel(); } t.blur(); } }, true);
addEventListener('keydown', ev => {
  if (typeof dlgTecla === 'function' && dlgTecla(ev)) return;
  if (typeof FIN !== 'undefined' && FIN && ev.key === 'Enter') { ev.preventDefault(); ev.stopImmediatePropagation(); terminaFinal(); return; }
  if (modo !== 'aventura' || pausado || ['SELECT', 'INPUT', 'TEXTAREA'].includes(ev.target.tagName) || document.getElementById('finRun')?.hidden === false) return; const k = ev.key.toLowerCase(); let mio = false;
  if (k === 'enter') { mio = true; if (TUT && !CARTA && introHecha()) saltarIntro(); }
  else if (CARTA?.zonas && (k === 'e' || k === 'f' || k === ' ' || k === 'escape' || '1234567890'.includes(k) && k.length === 1)) { mio = true; if (!ev.repeat) { const i = '1234567890'.indexOf(k); if (i >= 0) { if (CARTA.zonas[i]) irZona(CARTA.zonas[i]); } else CARTA = null; } }
  else if (CARTA && (k === 'e' || k === 'f' || k === ' ' || '1234'.includes(k) && k.length === 1)) { mio = true; const tecla = '1234'.indexOf(k); if (!ev.repeat) {
    if (CARTA.llave) { if (tecla >= 0) usarLlave(tecla); else if (cartaLista()) CARTA = null; }
    else if (!cartaLista()) { if (tecla < 0) saltarApertura(); } else if (CARTA.fin) cerrarCarta(tecla); else if (tecla >= 0) { if (!CARTA.dorado) elegirCarta(tecla); } } }
  else if (TUT && k === 'e') { mio = true; if (!ev.repeat) usarTut(); }
  else if (k === 'e' && portalCerca()) { mio = true; if (!ev.repeat) cruzarPortal(portalCerca()); }
  else if ((k === 'e' || k === 'f') && !ev.repeat && cercaFogata()) { mio = true; if (k === 'e') descansar(); }
  else if (k === 'e' && !ev.repeat && cercaCuaderno() && !cercaAtril() && !cercaCofre() && !CARTA) { mio = true; abrirLibro('cuaderno'); }
  else if (k === 'e' && !ev.repeat && cercaAtril() && !cercaCofre() && (PARTIDA.plumas | 0) > 0 && !CARTA) { mio = true; usarPluma(); }
  else if ((k === 'e' || k === 'f') && !ev.repeat && (cercaCofre() || cercaAtril())) { mio = true; if (k === 'e') abrirLibro(cercaCofre() ? 'menu' : 'libro'); }
  if (mio) { ev.preventDefault(); ev.stopImmediatePropagation(); }
}, true);
// Clic sobre una carta
cv.addEventListener('pointerdown', ev => { if (modo !== 'aventura' || pausado || !CARTA) return; mover(ev); ZONAS.find(z => encima(z.x, z.y, z.w, z.h))?.hacer(); }, true);

/* ---------- Un solo Rift que baja: 3 pisos por zona (2 con monstruos y el del jefe) ---------- */
const pisoNum = t => 1 + 3 * ORDEN_HISTORIA.indexOf(t);
const sigZona = t => { const s = ORDEN_HISTORIA[ORDEN_HISTORIA.indexOf(t) + 1]; return s && abierto(s) ? s : null; };
function abrirSel() { CARTA = { zonas: ORDEN_HISTORIA.filter(abierto).map(t => ({ t })), t: 0, tLista: 0, par: [] }; }
function irZona(z) { CARTA = null; zonaSegura(z.t); }
// Zona segura: la pieza, con el libro y Pergamino a mano para cambiar habilidades, y el paso hacia abajo
function zonaSegura(t) {
  campamento(); ZSEG = t; P.x = CX; P.y = CY + 130;
  PORTALES = [{ entrada: 'bajar', zona: t, x: CX, y: CY - 170, t: 0 }, { entrada: 'volver', x: CX + 285, y: CY - 20, t: 0 }];
  AVISO = null; if (typeof AVISO_ELEM !== 'undefined' && AVISO_ELEM[t] && !(PARTIDA.avisos ??= {})[t]) { PARTIDA.avisos[t] = 1; guardarPartida(); msg = `Pergamino, antes de partir: «${AVISO_ELEM[t]}»`; msgT = 6; }
}
function hudZonas() {
  const L = CARTA.zonas, w = 520, h = 40, sep = 8, y0 = VH / 2 - L.length * (h + sep) / 2 + 30;
  g.fillStyle = 'rgba(8,6,5,.84)'; g.fillRect(0, 0, VW, VH);
  texto('El Rift: elegir dónde empezar', VW / 2, y0 - 56, 26, '#f0d48a'); texto('Cada zona se abre al vencer al jefe de la anterior', VW / 2, y0 - 30, 15, '#cfc6b2');
  L.forEach((z, i) => {
    const y = y0 + i * (h + sep) + h / 2, R = RUNS[z.t], sobre = zona(VW / 2, y, w, h, () => irZona(z));
    g.fillStyle = sobre ? '#2a2418' : '#17130d'; g.fillRect(VW / 2 - w / 2, y - h / 2, w, h); g.strokeStyle = sobre ? '#ffe9a8' : R.color; g.lineWidth = 2; g.strokeRect(VW / 2 - w / 2, y - h / 2, w, h);
    texto((i + 1) % 10, VW / 2 - w / 2 + 20, y + 6, 18, '#a89f8c', 'left'); texto(`Piso ${pisoNum(z.t)}`, VW / 2 - w / 2 + 50, y + 6, 18, '#ece5d6', 'left');
    texto(R.nombre, VW / 2 + 10, y + 6, 18, sobre ? '#ffe9a8' : '#ece5d6'); texto(ENEMIGOS[R.boss].nombre + (PARTIDA.vencidos[z.t] ? ' (vencido)' : ''), VW / 2 + w / 2 - 14, y + 5, 14, '#a89f8c', 'right');
  });
  texto('Número o clic para bajar. E: cerrar', VW / 2, y0 + L.length * (h + sep) + 22, 14, '#a89f8c');
}

// En la fogata de la zona segura: la vida y las pociones se recuperan, y se abre el libro para cambiar de habilidades
let _fogUlt = '';
function fraseFogata() { const mago = Math.random() < .5, L = mago ? FOGATA_MAGO : FOGATA_NOTA; let t; for (let i = 0; i < 6; i++) { t = L[Math.floor(Math.random() * L.length)]; if (t !== _fogUlt) break; } _fogUlt = t; return mago ? t : `Nota de Pergamino: «${t.replace(/^Nota de Pergamino: «|»$/g, '')}»`; }
function descansar() { P.hp = P.max; decir(fraseFogata()); msgT = 4; chispas('fuego', P.x, P.y - 20, 12, 120, 30); abrirLibro('libro'); }
