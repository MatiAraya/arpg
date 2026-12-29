'use strict';
// Barra de habilidades con el mouse: descripción al pasar por encima y arrastrar para cambiar de tecla.
const LARGO_TIP = 320;
let ARRASTRE = null, mirando = { i: -1, desde: 0 }, ratonFuera = false;      // ARRASTRE: { i, x, y, va }; va es true cuando ya se movió lo suficiente

// La ulti se gana venciendo bosses en la aventura; en el modo Pruebas está siempre
// Cada ulti (hielo, fuego, tierra) se abre aparte: Pergamino abre una por cada moneda de los tres bosses de tier 1. Las partidas que ya tenían la ulti las conservan todas.
function ultisAb() { const A = PARTIDA; if (!A.ultisAb) { const t = A.bosses >= 1; A.ultisAb = { hielo: t, fuego: t, tierra: t }; A.ultiFichas ??= 0; } return A.ultisAb; }
const ultiAbierta = el => modo !== 'aventura' || (typeof TUT !== 'undefined' && !!TUT) || !!ultisAb()[el];
const tieneUlti = () => ultiAbierta(modo === 'aventura' ? PARTIDA.ulti : mago);
const comoUlti = () => 'Pergamino la abre con la moneda de un jefe.';

const casillaEn = () => { const { x0, y, n, sep } = medidasBarra(), i = Math.floor((raton.sx - x0) / (n + sep)); return i >= 0 && i < 6 && raton.sx - x0 - i * (n + sep) <= n && raton.sy >= y && raton.sy <= y + n ? i : -1; };
const puedeArrastrar = i => modo === 'aventura' && !CARTA && i >= 0 && i < 4 && !!PARTIDA.equipo[i];

/* ---------- Cambiar de tecla ---------- */
// Cada habilidad se lleva su cooldown y sus cargas, así que cambiar de tecla no recarga nada
function intercambiar(a, b) {
  if (a === b) return; if (P.casteo || P.buf || P.estrella || P.bola || P.tunel || P.carga) { decir('Espera a que termine la habilidad en uso'); return; }
  const q = PARTIDA.equipo; [q[a], q[b]] = [q[b], q[a]]; [SL[a], SL[b]] = [SL[b], SL[a]]; if (P.ultTecla === a) P.ultTecla = b; else if (P.ultTecla === b) P.ultTecla = a;
  guardarPartida(); pintarPanel();
}
// Va antes que los demás clics: tomar una habilidad no lanza nada ni quita la pausa
cv.addEventListener('pointerdown', ev => { if (ev.button || !empezado) return; mover(ev); const i = casillaEn(); if (!puedeArrastrar(i)) return; ev.stopImmediatePropagation(); document.activeElement?.blur?.(); ARRASTRE = { i, x: raton.sx, y: raton.sy, va: false }; cv.setPointerCapture(ev.pointerId); }, true);
cv.addEventListener('pointermove', () => { ratonFuera = false; const A = ARRASTRE; if (A && !A.va && Math.hypot(raton.sx - A.x, raton.sy - A.y) > 6) A.va = true; });
cv.addEventListener('pointerup', ev => { if (!ARRASTRE) return; mover(ev); const { i, va } = ARRASTRE, j = casillaEn(); ARRASTRE = null; if (va && puedeArrastrar(i) && j >= 0 && j < 4) intercambiar(i, j); });
cv.addEventListener('pointercancel', () => { ARRASTRE = null; });
cv.addEventListener('pointerleave', () => { ratonFuera = true; });
addEventListener('blur', () => { ARRASTRE = null; });

/* ---------- Dibujo ---------- */
function renglones(s, ancho, tam) { g.font = `400 ${tam}px "Alegreya Sans",Seravek,"Gill Sans",Candara,sans-serif`; const L = ['']; for (const p of s.split(' ')) { const l = L[L.length - 1], q = l ? l + ' ' + p : p; if (l && g.measureText(q).width > ancho) L.push(p); else L[L.length - 1] = q; } return L; }
function textoCasilla(i) {
  if (i === 4) { const E = ELEMENTOS[mago], t = `Ulti de ${E.nombre.toLowerCase()}`; return tieneUlti() ? { el: mago, t, sub: `Dura ${modo === 'aventura' ? duraUlti() : REGLAS.ultiDura} s, cooldown ${num(REGLAS.ultiCd * S.cd)} s`, que: E.ulti.replace(/^8 s: (.)/, (_, c) => c.toUpperCase()) } : { el: mago, t: 'Ulti bloqueada', sub: comoUlti(), que: '' }; }
  const c = calc(i), h = kit()[i]; if (h.forma === 'vacia') return null;
  return { el: c.el, t: c.F.nombre, sub: `${ELEMENTOS[c.el].nombre}${h.nivel ? `, nivel ${h.nivel}` : ''}`, val: `Daño ${signo(Math.round(c.dano * S.dano * 10) / 10)}    Cooldown ${num(c.cd * S.cd)} s    ${c.F.cantidad} ${c.cant}`, que: c.F.que };
}
function hudBarra() {
  const { x0, y, n, sep } = medidasBarra(), cx = i => x0 + i * (n + sep) + n / 2, i = ratonFuera ? -1 : casillaEn();
  if (i !== mirando.i) mirando = { i, desde: performance.now() }; if (CARTA) ARRASTRE = null;
  cv.style.cursor = ARRASTRE ? 'grabbing' : puedeArrastrar(i) ? 'grab' : '';
  if (ARRASTRE?.va) {
    const a = ARRASTRE.i, f = PARTIDA.equipo[a], el = FORMAS[f].casa; g.fillStyle = 'rgba(16,14,10,.7)'; g.fillRect(cx(a) - n / 2, y, n, n);
    if (i >= 0 && i < 4 && i !== a) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 4; g.strokeRect(cx(i) - n / 2, y, n, n); }
    g.globalAlpha = .92; g.fillStyle = '#1b1812'; g.strokeStyle = rgba(el, 'luz', 1); g.lineWidth = 2; g.fillRect(raton.sx - n / 2, raton.sy - n / 2, n, n); g.strokeRect(raton.sx - n / 2, raton.sy - n / 2, n, n); icono(f, raton.sx, raton.sy, el); g.globalAlpha = 1; return;
  }
  // En plena pelea espera más, para que no tape la sala al apuntar hacia abajo
  if (i < 0 || i > 4 || CARTA || performance.now() - mirando.desde < (E.length && !pausado ? 600 : 120)) return;
  const D = textoCasilla(i); if (!D) return; const L = D.que ? renglones(D.que, LARGO_TIP - 32, 15) : [], h = 58 + (D.val ? 23 : 0) + L.length * 19 + (L.length ? 6 : 0), x = lim(cx(i), LARGO_TIP / 2 + 8, VW - LARGO_TIP / 2 - 8), y0 = y - 36 - h, izq = x - LARGO_TIP / 2 + 16;
  marco(x, y0 + h / 2, LARGO_TIP, h, D.el, 2, false); let yy = y0 + 27; texto(D.t, izq, yy, 19, rgba(D.el, 'luz', 1), 'left'); yy += 19; texto(D.sub, izq, yy, 14, '#cfc6b2', 'left'); if (D.val) { yy += 23; texto(D.val, izq, yy, 14, '#f0d48a', 'left'); }
  renglones(D.que, LARGO_TIP - 32, 15); g.fillStyle = '#ece5d6'; g.textAlign = 'left'; yy += 5; for (const l of L) { yy += 19; g.fillText(l, izq, yy); }
}
function pintaCandado(x, y) { g.strokeStyle = '#8f8878'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y - 5, 6.5, PI, TAU); g.lineTo(x + 6.5, y); g.moveTo(x - 6.5, y - 5); g.lineTo(x - 6.5, y); g.stroke(); g.fillStyle = '#8f8878'; g.beginPath(); g.roundRect(x - 11, y - 1, 22, 16, 3); g.fill(); g.fillStyle = '#1b1812'; g.beginPath(); g.arc(x, y + 6, 2.5, 0, TAU); g.fill(); }
