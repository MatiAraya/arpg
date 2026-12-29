'use strict';
// Personaje del modo Aventura: nivel, puntos, stats y sus bonos en combate. Los números están en datos.js (PERSONAJE y STATS).
const STATS_CERO = () => Object.fromEntries(Object.keys(STATS).map(k => [k, 0])), SIN_STATS = STATS_CERO();
const stats = () => modo === 'aventura' && PARTIDA ? PARTIDA.stats : SIN_STATS;      // en Pruebas nadie tiene stats

/* ---------- Nivel y puntos ---------- */
const xpPara = n => Math.round(PERSONAJE.xpPrimero * PERSONAJE.xpCrece ** (n - 1));  // para pasar del nivel n al siguiente
function infoNivel(xp = PARTIDA.xp) { let n = 1; while (n < PERSONAJE.tope && xp >= xpPara(n)) xp -= xpPara(n++); const tope = n >= PERSONAJE.tope; return { n, tiene: tope ? 0 : xp, pide: tope ? 0 : xpPara(n), frac: tope ? 1 : xp / xpPara(n) }; }
const puntosTotales = n => n;                                                       // 1 por nivel
const puntosLibres = () => puntosTotales(infoNivel().n) - Object.values(PARTIDA.stats).reduce((a, b) => a + b, 0);
function ponerPunto(k, d) {
  const v = PARTIDA.stats[k] + d; if (RUN || v < 0 || v > PERSONAJE.maxStat || d > 0 && puntosLibres() < 1) return;
  PARTIDA.stats[k] = v; statsCambiados();
}
function statsCambiados() { P.max = vidaMaxima(); P.hp = P.max; guardarPartida(); pintarPanel(); }
let SUBIO = null;    // aviso de subida de nivel
function ganarXp(n) {
  const antes = infoNivel().n; PARTIDA.xp += Math.round(n * fuerzaRun().premio); const ahora = infoNivel().n; if (ahora === antes) return;
  const sube = vidaMaxima() - P.max; P.max += sube; if (P.hp > 0) P.hp += sube;
  SUBIO = { n: ahora, t: 3.5 }; onda(mago, P.x, P.y, 120, .6); chispas(mago, P.x, P.y, 30, 200, 20); pintarPanel();
}

/* ---------- Ramas en combate ---------- */
const nodo = (k, n) => stats()[k] >= n;
const vidaMaxima = () => modo === 'aventura' && PARTIDA ? Math.round((PERSONAJE.vidaBase + PERSONAJE.vidaNivel * (infoNivel().n - 1)) * bonoAtuendo().v) : 100;
// el, n: racha de Foco. ultimo: elemento del lanzamiento anterior. ult: los últimos, para el pulso de Maestría.
const RACHA = { el: null, n: 0, ultimo: null, ult: [], pulsoCd: 0, brilla: 0 };
const rachaCero = () => Object.assign(RACHA, { el: null, n: 0, ultimo: null, ult: [], pulsoCd: 0, brilla: 0 });
const aportar = (k, v) => { if (RUN?.aporte) RUN.aporte[k] += v; };      // cuánto daño puso cada rama en la run
// Cuánto más pega la habilidad por su nivel: con eso crecen el pulso y el estallido potenciado
const fuerzaNivel = c => c.dano / (c.F.dano * ELEMENTOS[c.el].dano);

// Se llama al lanzar: mueve la racha y deja anotado en el lanzamiento lo que gana. La movilidad no cuenta ni la corta.
function anotarLanzamiento(c) {
  if (modo !== 'aventura' || PERSONAJE.movilidad.includes(c.forma)) return;
  const s = stats(), R = RACHA, F = RAMAS.foco, cambio = R.ultimo && R.ultimo !== c.el; let paso = 0;
  if (R.el && R.el !== c.el) { R.n = nodo('foco', 2) ? R.n - 1 : 0; if (R.n < 1) { R.el = c.el; R.n = paso = 1; } }
  else { if (nodo('foco', 5) && R.n >= F.tope) c.poder = { mult: fuerzaNivel(c), hecho: false }; R.el = c.el; R.n = paso = Math.min(F.tope, R.n + 1); }
  c.foco = F.punto * s.foco * paso; c.maestria = cambio ? RAMAS.maestria.punto * s.maestria : 0;
  if (cambio && nodo('maestria', 5)) c.extra = new Set();
  if (c.poder && nodo('foco', 10)) { if (c.F.cantidad === 'Cargas') { if (c.radio) c.radio *= 1.25; } else { c.cant += c.F.paso; c.masUna = c.F.paso / c.cant; } }
  if (c.poder) R.n = 0;
  R.ultimo = c.el; R.ult = [...R.ult, { el: c.el, t: T }].slice(-6);
  if (nodo('maestria', 2) && T >= R.pulsoCd && usadosAhora().size === 3) luego(.12, () => pulso(fuerzaNivel(c)));
}
const usadosAhora = () => new Set(RACHA.ult.filter(u => T - u.t < RAMAS.maestria.ventana).map(u => u.el));
function ultiMaestria() { if (nodo('maestria', 10)) pulso(1.4); }
// Pulso de Maestría: un golpe de cada elemento a tu alrededor
function pulso(mult) {
  const R = RAMAS.maestria, { x, y } = P; if (P.hp <= 0) return; RACHA.pulsoCd = T + R.pulsoCd; RACHA.ult = []; RACHA.brilla = T + .8; sacudir(5);
  Object.keys(ELEMENTOS).forEach((el, i) => { luego(i * .09, () => { onda(el, x, y, R.pulsoRadio * (1 - i * .16), .55); chispas(el, x, y, 16, 260); }); });
  enArea(x, y, R.pulsoRadio, e => { const v = R.pulsoDano * mult * S.dano * (nodo('maestria', 10) ? R.pulsoLleno : 1), k = 'pulso|' + mago; aportar('maestria', danar(e, v, k, mago, { crit: true })); if (e.muerto) return;
    sumarFrio(e, REGLAS.frioPorGolpe, k); sumarBrasas(e, 1, v, k); if (e.muerto) return; levantar(e, R.levanta, 0, k); if (stats().sobrecarga) { e.peso += 1; cargar1(e, v); } });
}
// Maestría 5: la primera vez que ese lanzamiento toca a cada enemigo, deja 1 carga más
function cargaExtra(e, c) { if (!c.extra || c.extra.has(e)) return 0; c.extra.add(e); return 1; }
// Foco 5: el primer golpe del lanzamiento potenciado revienta en área con el efecto de su elemento
function potenciar(e, c) {
  if (c.poder.hecho) return; c.poder.hecho = true; const F = RAMAS.foco, { x, y } = e, d = F.dano[c.el] * c.poder.mult * S.dano, k = 'poder|' + c.el;
  sacudir(5); onda(c.el, x, y, F.radio * 1.1, .45); chispas(c.el, x, y, 24, 240, 24); for (let i = 0; i < 9; i++) pieza(c.el, x + Math.cos(i * TAU / 9) * F.radio * (i % 2 ? .75 : .4), y + Math.sin(i * TAU / 9) * F.radio * (i % 2 ? .6 : .3), azar(28, 46), .7);
  enArea(x, y, F.radio, o => { aportar('foco', danar(o, d, k, c.el, { crit: true })); if (o.muerto) return; if (c.el === 'hielo') controlar(o, 'hielo', F.congela, k); else if (c.el === 'tierra') levantar(o, F.levanta, d, k); });
}

// Bonos de daño de las ramas para un golpe: se suman entre sí
function bonoStats(e, c) {
  if (modo !== 'aventura') return { total: 0 };
  const foco = c.foco ?? 0, maestria = c.maestria ?? 0, sobrecarga = stats().sobrecarga ? RAMAS.sobrecarga.punto * stats().sobrecarga * Math.min(RAMAS.sobrecarga.tope, cargasDe(e)) : 0;
  return { foco, maestria, sobrecarga, total: foco + maestria + sobrecarga };
}
function aportarGolpe(v, b, c) { for (const k in RUN?.aporte ?? {}) if (b[k]) aportar(k, v * b[k] / (1 + b.total)); if (c.masUna) aportar('foco', v / (1 + b.total) * c.masUna); }

/* ---------- Cargas y Sobrecarga ---------- */
// Las cargas de los 3 elementos en la misma medida: 6 de frío equivalen a 5 brasas
const partesDe = e => ({ hielo: e.frio * 5 / 6, fuego: e.quema?.n ?? 0, tierra: e.peso });
const cargasDe = e => e.frio * 5 / 6 + (e.quema?.n ?? 0) + e.peso;
const topeCargas = () => nodo('sobrecarga', 2) ? RAMAS.sobrecarga.tope : REGLAS.brasasTope;
// Tras cada golpe: todas las cargas del enemigo renuevan su tiempo y, si llegan al tope, explotan
function cargar1(e, v) {
  e.sumaC += v; if (e.frio > 0) e.frioT = REGLAS.frioDura; if (e.quema) e.quema.t = REGLAS.brasaDura; if (e.peso > 0) e.pesoT = REGLAS.brasaDura;
  if (nodo('sobrecarga', 2) && cargasDe(e) >= RAMAS.sobrecarga.tope) { const p = partesDe(e), s = e.sumaC; e.frio = e.peso = e.sumaC = 0; e.quema = null; explotar(e.x, e.y, p, s, 1, e); }
}
// Cuánto más fuerte que un estallido normal: crece con cada punto
const fuerzaExplosion = (n = stats().sobrecarga) => RAMAS.sobrecarga.fuerza + RAMAS.sobrecarga.fuerzaPunto * n;
function morirCargado(e) {
  if (!nodo('sobrecarga', 5) || e.d.objeto) return; const p = partesDe(e), n = p.hielo + p.fuego + p.tierra, { x, y, sumaC } = e; if (n < 1) return;
  luego(.12, () => explotar(x, y, p, sumaC, Math.min(1, n / RAMAS.sobrecarga.tope)));
}
// p: cargas por elemento. parte: 1 si llegó al tope, menos si el enemigo murió antes de llenarse. centro: a quién le explotó encima
function explotar(x, y, p, suma, parte, centro) {
  const R = RAMAS.sobrecarga, G = REGLAS, els = Object.keys(p).filter(k => p[k] >= .5).sort((a, b) => p[b] - p[a]), el = els[0] ?? 'fuego', pura = els.length < 2, k = 'sobrecarga|' + el;
  const d = (G.estallidoBase * S.dano + suma * G.estallidoPorDano) * fuerzaExplosion() * parte * (pura ? R.pura : 1) * (P.ulti?.el === 'fuego' && p.fuego ? 1.5 : 1), radio = R.radio * (.6 + .4 * parte);
  sacudir(6 * parte + 1); els.forEach((q, i) => { luego(i * .07, () => { onda(q, x, y, radio * (1.05 - i * .18), .45); chispas(q, x, y, 18, 260, 26); }); for (let n = 0; n < 7; n++) pieza(q, x + Math.cos((n + i / 3) * TAU / 7) * radio * (.45 + i * .2), y + Math.sin((n + i / 3) * TAU / 7) * radio * (.32 + i * .15), azar(26, 46), .6); });
  enArea(x, y, radio, o => { const v = o === centro ? d : d * .7; M.cond += v; aportar('sobrecarga', danar(o, v, k, el, o === centro ? { crit: true, extra: true } : { extra: true })); if (o.muerto) return;
    for (const q of els) { if (q === 'hielo') controlar(o, 'hielo', R.congela * parte, k); else if (q === 'tierra') levantar(o, R.levanta * parte, v * .5, k); else { quemarDespues(o, d * R.quema, k); if (pura && o === centro) cortarBoss(o, k); } }
    if (o !== centro && nodo('sobrecarga', 10)) dejarCargas(o, el, R.deja); });
}
function quemarDespues(e, v, k) { for (let i = 1; i <= 4; i++) luego(i * .5, () => { if (e.muerto) return; aportar('sobrecarga', danar(e, v, k, 'fuego', { chico: true })); }); }
// Las cargas que deja una explosión nunca bastan solas para otra: falta al menos un golpe tuyo. Así la cadena no se hace infinita.
function dejarCargas(e, el, n) {
  n = Math.min(n, RAMAS.sobrecarga.tope - .5 - cargasDe(e)); if (n <= 0) return;
  if (el === 'hielo') { e.frio += n * 1.2; e.frioT = REGLAS.frioDura; } else if (el === 'tierra') { e.peso += n; e.pesoT = REGLAS.brasaDura; }
  else { const q = e.quema ??= { n: 0, ac: 0, porBrasa: REGLAS.brasaBase, suma: 0, clave: 'sobrecarga|fuego' }; q.n += n; q.t = REGLAS.brasaDura; }
}

/* ---------- Pociones ---------- */
function tomarPocion() {
  if (!RUN || RUN.cerrada || P.hp <= 0) return; if (!RUN.pociones) { decir('Sin pociones'); return; } if (P.hp >= P.max) { decir('Vida completa'); return; }
  const v = Math.min(P.max - P.hp, Math.round(P.max * PERSONAJE.pocionCura)); RUN.pociones--; P.hp += v; P.inv = Math.max(P.inv, PERSONAJE.pocionInv); NU.push({ x: P.x, y: P.y - 70, v: Math.round(v), cura: true, crit: true, t: 0 });
  vis(.7, 0, p => { g.strokeStyle = `rgba(150,215,130,${1 - p})`; g.lineWidth = 5 * (1 - p) + 1; g.beginPath(); g.ellipse(P.x, P.y, 20 + 46 * p, 10 + 22 * p, 0, 0, TAU); g.stroke(); });
}
function hudPociones(x, y) {
  const n = 58, hay = RUN.pociones; g.fillStyle = '#1b1812'; g.fillRect(x, y, n, n); g.save(); g.globalAlpha = hay ? 1 : .3; g.translate(x + n / 2, y + n / 2 - 6);
  g.fillStyle = '#cfc6b2'; g.fillRect(-5, -19, 10, 4); g.fillStyle = 'rgba(220,235,240,.45)'; g.fillRect(-4, -15, 8, 7); g.beginPath(); g.arc(0, 3, 13, 0, TAU); g.fill(); g.fillStyle = '#c4432d'; g.beginPath(); g.arc(0, 3, 10.5, -.35, PI + .35); g.fill(); g.fillStyle = 'rgba(255,220,200,.7)'; g.fillRect(-6, 3, 3, 5); g.restore();
  const urge = hay && P.hp > 0 && P.hp < P.max * .4, pulso = .5 + .5 * Math.sin(T * 8); if (urge) { g.fillStyle = `rgba(159,220,138,${.12 + .28 * pulso})`; g.fillRect(x, y, n, n); } g.strokeStyle = urge ? `rgba(159,220,138,${.6 + .4 * pulso})` : '#4a4436'; g.lineWidth = urge ? 3 : 2; g.strokeRect(x, y, n, n); if (urge) { g.strokeStyle = `rgba(159,220,138,${.15 + .35 * pulso})`; g.lineWidth = 6; g.strokeRect(x - 5, y - 5, n + 10, n + 10); } texto(nombreTecla('pocion'), x + n / 2, y + n - 5, 13, '#ece5d6'); texto('×' + hay, x + n - 5, y + 15, 14, hay ? '#ece5d6' : '#8f8878', 'right');
}

/* ---------- Dibujo ---------- */
// A los pies: 4 pasos de racha (Foco) y los 3 elementos usados hace poco (Maestría), con un arco mientras el pulso se recarga
function pintaRacha() {
  const s = stats(), R = RACHA; if (!RUN || P.hp <= 0) return; let y = P.y + 38;
  const punto = (x, el, r, tono, a = 1) => { g.fillStyle = 'rgba(12,10,7,.85)'; g.beginPath(); g.arc(x, y, r + 2, 0, TAU); g.fill(); g.fillStyle = el ? rgba(el, tono, a) : 'rgba(207,198,178,.22)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  if (s.foco) { const llena = R.n >= RAMAS.foco.tope, late = llena ? .8 * Math.sin(T * 9) : 0; for (let i = 0; i < RAMAS.foco.tope; i++) punto(P.x - 21 + i * 14, i < R.n ? R.el : null, i < R.n ? 4.4 + late : 3.4, llena ? 'luz' : 'base'); y += 15; }
  if (s.maestria) { const u = usadosAhora(), falta = R.pulsoCd - T, listo = R.brilla > T; Object.keys(ELEMENTOS).forEach((el, i) => punto(P.x - 14 + i * 14, el, listo ? 6 : u.has(el) ? 4.6 : 3.2, u.has(el) || listo ? 'luz' : 'base', u.has(el) || listo ? 1 : .3));
    if (nodo('maestria', 2) && falta > 0) { g.strokeStyle = 'rgba(240,212,138,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(P.x - 21, y + 9); g.lineTo(P.x - 21 + 42 * (1 - falta / RAMAS.maestria.pulsoCd), y + 9); g.stroke(); } }
}
// Sobre cada enemigo: sus cargas, del color de quien las puso
function pintaCargas(e, x, y, w) {
  if (!stats().sobrecarga || e.t === 'muneco') return; const n = cargasDe(e); if (n < .5) return; const tope = topeCargas(), p = partesDe(e), paso = w / tope, casi = nodo('sobrecarga', 2) && n >= tope - 1.7; g.fillStyle = 'rgba(12,10,7,.9)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  let x0 = x - w / 2; for (const el in p) { const l = Math.min(p[el] * paso, x + w / 2 - x0); if (l <= 0) continue; g.fillStyle = rgba(el, casi && Math.sin(T * 14) > 0 ? 'luz' : 'base', 1); g.fillRect(x0, y, l, 4); x0 += l; }
  g.fillStyle = 'rgba(12,10,7,.9)'; for (let i = 1; i < tope; i++) g.fillRect(x - w / 2 + i * paso - .5, y, 1, 4);
}
function hudPersonaje(dt) {
  const I = infoNivel(), w = 6 * 58 + 5 * 7, x = VW / 2 - w / 2, y = VH - 58 - 14; g.fillStyle = 'rgba(12,10,7,.85)'; g.fillRect(x - 2, y - 8, w + 4, 5); g.fillStyle = '#e0b95c'; g.fillRect(x, y - 7, w * I.frac, 3);
  texto(`Nivel ${I.n}`, x - 12, y - 11, 16, '#f0d48a', 'right'); { const pl = puntosLibres(); if (pl > 0 && !RUN) texto(`P · ${pl} ${pl === 1 ? 'punto' : 'puntos'} por repartir`, x - 12, y - 30, 14, '#f0d48a', 'right'); } if (RUN) hudPociones(x - 58 - 16, y);
  if (SUBIO) { const a = Math.min(1, SUBIO.t * 2), p = puntosLibres(); g.globalAlpha = a; texto(`Nivel ${SUBIO.n}: +${PERSONAJE.vidaNivel} de vida`, VW / 2, VH * .2, 34, '#f0d48a'); texto(p === 1 ? '1 punto por repartir' : `${p} puntos por repartir`, VW / 2, VH * .2 + 26, 16, '#ece5d6'); g.globalAlpha = 1; }
}

/* ---------- Panel ---------- */
const miles = n => Math.round(n).toLocaleString('es-CL');
const lineasAporte = r => Object.entries(r?.aporte ?? {}).filter(([k]) => STATS[k]).map(([k, [v, pc]]) => `${STATS[k].nombre}: ${miles(v)} de daño (${pc} %)`);
// Qué hace la rama con v puntos, en números de una habilidad que el mago lleva puesta
const bonoRama = { foco: v => RAMAS.foco.punto * v * RAMAS.foco.tope, maestria: v => RAMAS.maestria.punto * v, sobrecarga: v => RAMAS.sobrecarga.punto * v * 6 };
const cuandoRama = { foco: 'Racha en 4', maestria: 'Cambio de elemento', sobrecarga: 'Enemigo con 6 cargas' };
const ofensivas = () => PARTIDA.equipo.map((f, i) => ({ f, i })).filter(q => q.f && !PERSONAJE.movilidad.includes(q.f));
function lecturaRama(k, v, puede) {
  const h = ofensivas()[0], c = h && calc(h.i), pc = n => `+${num(100 * bonoRama[k](n), 1).replace(',0', '')} %`, dano = n => `${c ? `${c.F.nombre} ${Math.round(c.dano * (1 + bonoRama[k](n)))} de daño, ` : ''}${pc(n)}`;
  const fila = (t, n) => `<span><em>${t}</em>${n ? dano(n) : c ? `${c.F.nombre} ${Math.round(c.dano)} de daño` : '—'}${k === 'sobrecarga' && n >= 2 ? `. Explosión ×${num(fuerzaExplosion(n))}` : ''}</span>`;
  return `<small>${cuandoRama[k]}</small>` + fila(v ? `${v} ${v === 1 ? 'punto' : 'puntos'}` : 'Sin puntos', v) + (puede ? fila(`${v + 1} ${v ? 'puntos' : 'punto'}${PERSONAJE.nodos.includes(v + 1) ? ' ◆' : ''}`, v + 1) : '');
}
// Marca cuando la rama no calza con las habilidades puestas
function ojoRama(k, v) {
  const els = new Set(ofensivas().map(q => FORMAS[q.f].casa)); if (!v || !els.size) return '';
  if (k === 'maestria' && els.size === 1) return 'Dormida: un solo elemento entre las habilidades de ataque.';
  if (k === 'maestria' && v >= 2 && els.size === 2) return 'Pulso dormido: falta un tercer elemento entre las habilidades de ataque.';
  if (k === 'foco' && els.size === 3) return 'Racha difícil: 3 elementos distintos entre las habilidades de ataque.';
  return '';
}
function htmlRamas(q, attr) {
  const L = puntosLibres(), ultima = PARTIDA.runs[PARTIDA.runs.length - 1]?.aporte;
  return Object.entries(STATS).map(([k, S]) => { const v = PARTIDA.stats[k], puede = L > 0 && v < PERSONAJE.maxStat, ojo = ojoRama(k, v), u = ultima?.[k];
    return `<div class="rama"><header><b>${S.nombre}</b><button ${attr(k, -1)}${q || !v ? ' disabled' : ''} aria-label="Quitar punto a ${S.nombre}">−</button><output>${v}</output><button ${attr(k, 1)}${q || !puede ? ' disabled' : ''} aria-label="Sumar punto a ${S.nombre}">+</button></header>
    <span class="pts">${Array.from({ length: PERSONAJE.maxStat }, (_, n) => `<i class="${n < v ? 's' : ''}${PERSONAJE.nodos.includes(n + 1) ? ' n' : ''}"></i>`).join('')}</span>
    <p class="idea">${S.idea}</p><p class="lee">${lecturaRama(k, v, puede)}</p>${ojo ? `<p class="ojo">${ojo}</p>` : ''}${u ? `<p class="puso">Última incursión: ${miles(u[0])} de daño (${u[1]} % del total)</p>` : ''}
    <p class="nodo on"><b>1</b>Cada punto: ${S.punto}</p>${PERSONAJE.nodos.map(n => `<p class="nodo${v >= n ? ' on' : ''}"><b>${n}</b>${S[n]}</p>`).join('')}</div>`; }).join('');
}
function pintarPersonaje(q) {
  const I = infoNivel(), L = puntosLibres(), gastados = puntosTotales(I.n) - L;
  $('tabPer').textContent = L ? `Personaje (${L})` : 'Personaje';
  $('t-per').innerHTML = `<div class="nivel"><strong>Nivel ${I.n}</strong><span>${I.pide ? `${I.tiene} de ${I.pide} de experiencia` : 'Nivel máximo'}</span></div><div class="barra"><i style="width:${100 * I.frac}%"></i></div>
  <p class="bolsa"><b>${L}</b> ${L === 1 ? 'punto' : 'puntos'} para repartir${q ? '. Los cambios se hacen en la pieza.' : ''}</p>${htmlRamas(q, (k, n) => `data-st="${k},${n}"`)}<button id="bRespec" class="suave"${q || !gastados ? ' disabled' : ''}>Devolver todos los puntos (gratis)</button>`;
}
