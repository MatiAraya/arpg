'use strict';
// HUD: cuadritos de estado (mago, enemigos, bosses), vida del mago legible, recuadros al pasar el mouse.
const NUEVO = true, MEJOR = true;
const H2 = { t: 0, tot: new Map(), vis: new Map(), chip: null, hold: 0 };
const ROJO = [163, 74, 60];
function memo(obj, k, v, max) { // total visto (para el reloj) y aparición (para la animación de entrada)
  const m = obj._m ??= {}; const q = m[k] ??= { tot: v, ini: T, n: 0 };
  if (v > q.tot || max) q.tot = max ?? v; return q; }

/* ---- iconos: se dibujan centrados en (x,y) dentro de un cuadro de tamaño s ---- */
function ico(k, x, y, s) {
  g.save(); g.translate(x, y); const u = s / 20; g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
  if (k === 'frio') { if (MEJOR) { g.shadowColor = 'rgba(20,60,80,.9)'; g.shadowBlur = 2; } g.strokeStyle = '#e6f8ff'; g.lineWidth = MEJOR ? 3.2 : 1.8; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, c = Math.cos(a) * 7, d = Math.sin(a) * 7; L(-c, -d, c, d); g.stroke(); if (MEJOR) { g.fillStyle = '#e6f8ff'; g.beginPath(); g.arc(-c, -d, 1.8, 0, 7); g.arc(c, d, 1.8, 0, 7); g.fill(); continue; } for (const sg of [-1, 1]) { const px = c * .55 * sg, py = d * .55 * sg, n = [-Math.sin(a) * 2.6, Math.cos(a) * 2.6]; L(px + n[0], py + n[1], px * 1.35, py * 1.35, px - n[0], py - n[1]); g.stroke(); } } }
  else if (k === 'hielo' || k === 'helada') { g.fillStyle = '#9fd6ee'; L(-7, 5, -8, -3, -3, -8, 4, -8, 8, -2, 7, 6); g.closePath(); g.fill(); g.fillStyle = '#e4f6fc'; L(-5, -2, -2, -6, 1, -6, -3, 0); g.closePath(); g.fill(); g.strokeStyle = '#4d86a2'; g.lineWidth = 1.4; L(-7, 5, -8, -3, -3, -8, 4, -8, 8, -2, 7, 6); g.closePath(); g.stroke(); }
  else if (k === 'fuego') { for (const [m, c] of [[1, '#c4501f'], [.72, '#ff8434'], [.42, '#ffd27a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -9 * m - 1); g.quadraticCurveTo(8 * m, -1 * m, 5.5 * m, 5 * m + 4 - 4 * m); g.quadraticCurveTo(0, 10 * m - 3, -5.5 * m, 5 * m + 4 - 4 * m); g.quadraticCurveTo(-8 * m, -1 * m, 0, -9 * m - 1); g.fill(); } }
  else if (k === 'aturde') { g.fillStyle = MEJOR ? '#fff0b8' : '#ecd9a0'; if (MEJOR) g.scale(1.25, 1.25); for (const [cx, cy, r] of [[0, -3, 4.6], [-6.5, 4.5, 3], [6.5, 4.5, 3]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); } }
  else if (k === 'aire') { g.strokeStyle = '#ecd7a6'; g.lineWidth = MEJOR ? 3.2 : 2.4; L(-6, -1, 0, -7, 6, -1); g.stroke(); L(-6, 6, 0, 0, 6, 6); g.stroke(); }
  else if (k === 'expuesto') { g.strokeStyle = '#f2cf85'; g.lineWidth = MEJOR ? 2.6 : 1.8; g.beginPath(); g.arc(0, 0, 6.5, 0, Math.PI * 2); g.stroke(); L(0, -10, 0, -3.5); g.stroke(); L(0, 3.5, 0, 10); g.stroke(); L(-10, 0, -3.5, 0); g.stroke(); L(3.5, 0, 10, 0); g.stroke(); g.fillStyle = '#e8c070'; g.beginPath(); g.arc(0, 0, 1.6, 0, Math.PI * 2); g.fill(); }
  else if (k === 'escudo') { g.fillStyle = '#d8c08e'; L(0, -9, 8, -6, 7, 2, 0, 9, -7, 2, -8, -6); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; L(0, -9, 0, 9, -7, 2, -8, -6); g.closePath(); g.fill(); g.strokeStyle = '#7a6844'; g.lineWidth = 1.4; L(0, -9, 8, -6, 7, 2, 0, 9, -7, 2, -8, -6); g.closePath(); g.stroke(); }
  else if (k === 'celeridad') { g.strokeStyle = '#e8c070'; g.lineWidth = 2.6; L(-8, -6, -2, 0, -8, 6); g.stroke(); L(0, -6, 6, 0, 0, 6); g.stroke(); }
  else if (k === 'carga') { g.strokeStyle = '#9fd6ee'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#e4f6fc'; g.beginPath(); g.arc(0, 0, 3.4, 0, Math.PI * 2); g.fill(); }
  else if (k === 'orbe') { g.fillStyle = '#e8c070'; g.beginPath(); g.arc(0, 0, 5.5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(-1.6, -1.8, 2, 0, Math.PI * 2); g.fill(); }
  else if (k === 'lento') { g.strokeStyle = '#9fd6ee'; g.lineWidth = 2.4; L(-6, -6, 0, 0, 6, -6); g.stroke(); L(-6, 1, 0, 7, 6, 1); g.stroke(); }
  g.restore();
}

/* ---- cuadrito de estado ---- */
// o: { k, col:'r,g,b', frac 0..1 (tiempo que queda), n (acumulaciones), seg (s), mal, tope, ini }
function casilla(x, y, s, o) {
  const dentro = Math.min(1, (T - o.ini) / .18), pop = 1 + .28 * (1 - dentro) * (1 - dentro) + (o.pulso > 0 ? .16 * o.pulso : 0), parp = o.seg !== undefined && o.seg < 1.3 && o.seg > 0 ? .55 + .45 * Math.sin(T * 16) : 1;
  g.save(); g.globalAlpha = parp * Math.min(1, dentro * 2); g.translate(x + s / 2, y + s / 2); g.scale(pop, pop); g.translate(-s / 2, -s / 2);
  g.fillStyle = 'rgba(14,12,8,.94)'; g.beginPath(); g.roundRect(0, 0, s, s, 3); g.fill(); if (MEJOR) { g.fillStyle = `rgba(${o.mal ? '184,72,56' : o.col},.30)`; g.beginPath(); g.roundRect(0, 0, s, s, 3); g.fill(); }
  if (o.tope) { g.shadowColor = `rgba(${o.col},.9)`; g.shadowBlur = 8; }
  ico(o.k, s / 2, s / 2, s * (MEJOR ? 1.08 : .92)); g.shadowBlur = 0;
  if (o.frac < 1) { g.fillStyle = MEJOR ? 'rgba(8,6,4,.42)' : 'rgba(8,6,4,.5)'; g.beginPath(); g.moveTo(s / 2, s / 2); g.arc(s / 2, s / 2, s, -Math.PI / 2, -Math.PI / 2 + (1 - Math.max(0, o.frac)) * Math.PI * 2); g.closePath(); g.save(); g.beginPath(); g.roundRect(0, 0, s, s, 3); g.clip(); g.fill(); g.restore(); }
  g.strokeStyle = `rgba(${o.mal ? '184,72,56' : o.col},1)`; g.lineWidth = MEJOR ? (o.tope ? 3 : 2.2) : (o.tope ? 2.4 : 1.6); g.beginPath(); g.roundRect(0, 0, s, s, 3); g.stroke();
  if (o.n > 0) { texto(String(o.n), s - 2, s - 2, Math.max(11, s * (MEJOR ? .66 : .56)), o.tope ? '#fff1c4' : '#ece5d6', 'right'); }
  g.restore();
  if (o.seg !== undefined && s >= (MEJOR ? 28 : 24)) texto(o.seg >= 10 ? Math.ceil(o.seg) : num(o.seg), x + s / 2, y + s + 12, 12, '#cfc6b2');
}
const TIPS = { cel: ['Celeridad', 'El mago corre 45% más rápido.'], orbe: ['Orbe', 'El mago corre 12% más rápido.'], carga: ['Carga', 'El poder se acumula para la próxima nova: con 10 sale al máximo.'], lento: ['Ralentizado', 'El mago corre 40% más lento.'] };
const RECT = [];
const fila = (cx, y, s, arr, izq, reg) => { const sep = Math.max(2, s * .14), w = arr.length * s + (arr.length - 1) * sep; let x = izq ? cx : cx - w / 2; for (const o of arr) { casilla(x, y, s, o); if (reg && o.tip) RECT.push({ x, y, s, o }); x += s + sep; } };
function tooltip(x, y, tit, txt, col, extra) {
  const w = 230, L = renglones(txt, w - 20, 14), h = 38 + L.length * 17 + (extra ? 18 : 0); x = Math.min(x, VW - w - 8); y = Math.max(8, y - h);
  g.fillStyle = 'rgba(16,14,10,.96)'; g.strokeStyle = `rgba(${col},1)`; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); g.stroke();
  texto(tit, x + 10, y + 21, 16, `rgb(${col})`, 'left'); L.forEach((l, i) => { g.font = '400 14px "Alegreya Sans",sans-serif'; g.textAlign = 'left'; g.fillStyle = '#ece5d6'; g.fillText(l, x + 10, y + 42 + i * 17); }); if (extra) texto(extra, x + 10, y + h - 9, 13, '#cfc6b2', 'left');
}
function tooltipsMago() { const r = RECT.find(r => raton.sx >= r.x && raton.sx <= r.x + r.s && raton.sy >= r.y && raton.sy <= r.y + r.s); RECT.length = 0; if (r) tooltip(r.x, r.y - 6, r.o.tip[0], r.o.tip[1], r.o.mal ? '184,72,56' : r.o.col, r.o.seg !== undefined ? `Quedan ${num(r.o.seg)} s` : ''); }
const DESC = { hielo: ['Congelado', 'No puede moverse y recibe 80% más de daño.'], helada: ['Helado', 'Ya se mueve, pero el hielo le sigue pegando 80% más.'], get frio() { return ['Frío', 'Va más lento y recibe más daño. ' + (nodo('sobrecarga', 2) ? 'Sus cargas suman para la explosión de 7.' : 'Con 6 se congela.')]; }, fuego: ['Quemadura', 'Sigue recibiendo daño con el tiempo. Más cargas, más daño.'], aturde: ['Aturdido', 'No puede actuar mientras dura.'], aire: ['En el aire', 'Está levantado: tierra le pega más fuerte.'], expuesto: ['Expuesto', 'Recibe 50% más de daño de todo.'] };
function panelEnemigo(e) { const a = estadosDe(e); if (!a.length) return; const x = Math.min(raton.sx + 16, VW - 260), y0 = raton.sy + 16, w = 244, h = 14 + a.length * 44; g.fillStyle = 'rgba(16,14,10,.96)'; g.strokeStyle = '#5a5140'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y0, w, h, 5); g.fill(); g.stroke();
  a.forEach((o, i) => { const yy = y0 + 8 + i * 44, d = DESC[o.k]; casilla(x + 8, yy + 4, 30, { ...o, seg: undefined, ini: -9 }); texto(d[0] + (o.n ? ` ${o.n}` : ''), x + 48, yy + 15, 15, `rgb(${o.col})`, 'left'); const L = renglones(d[1], w - 56, 13); g.font = '400 13px "Alegreya Sans",sans-serif'; g.textAlign = 'left'; g.fillStyle = '#ece5d6'; L.slice(0, 2).forEach((l, k) => g.fillText(l, x + 48, yy + 30 + k * 14)); texto(num(o.seg) + ' s', x + w - 10, yy + 15, 13, '#cfc6b2', 'right'); }); }

/* ---- enemigos ---- */
function estadosDe(e) {
  const R = REGLAS, a = [], mk = (k, key, v, tot, extra) => { const q = memo(e, key, v); if (v > q.tot) q.tot = v; return { k, ini: q.ini, frac: lim(v / (tot ?? q.tot), 0, 1), seg: v, ...extra }; };
  const sig = (key, activo) => { const m = (e._m ??= {}); if (!activo) delete m[key]; };
  const Z = { hielo: e.hielo > 0, helada: e.helada > T && !(e.hielo > 0), frio: e.frio >= 1 && !(e.hielo > 0), quema: e.quema?.n >= 1, aturde: e.aturdido > 0, aire: e.aire > 0, exp: e.exp > 0 };
  for (const k in Z) sig(k, Z[k]);
  if (Z.hielo) a.push(mk('hielo', 'hielo', e.hielo, undefined, { col: '159,214,238', tope: true }));
  if (Z.helada) a.push(mk('helada', 'helada', e.helada - T, R.heladaSolo, { col: '159,214,238' }));
  if (Z.frio) a.push(mk('frio', 'frio', e.frioT, R.frioDura, { col: '159,214,238', n: Math.floor(e.frio), tope: !nodo('sobrecarga', 2) && e.frio >= R.frioTope }));
  if (Z.quema) a.push(mk('fuego', 'quema', e.quema.t, R.brasaDura, { col: '255,132,52', n: Math.floor(e.quema.n), tope: !nodo('sobrecarga', 2) && e.quema.n >= R.brasasTope }));
  if (Z.aturde) a.push(mk('aturde', 'aturde', e.aturdido, undefined, { col: '236,217,160' }));
  if (Z.aire) a.push(mk('aire', 'aire', e.aire, undefined, { col: '216,192,142' }));
  if (Z.exp) a.push(mk('expuesto', 'exp', e.exp, 3.4, { col: '232,192,112' }));
  return a;
}
function estadosEnemigo(e, top, w, jefe) { if (e.d.solo) return; const a = estadosDe(e), z = MEJOR ? (jefe ? 28 : 25) : (jefe ? 24 : 20); if (a.length) fila(e.x, top - z - (jefe ? 22 : 5), z, a); }
function estadosBoss(e, x, y, w) { const a = estadosDe(e); if (a.length) fila(VW / 2, y, MEJOR ? 30 : 26, a); }

/* ---- jugador ---- */
function vidaPies() {
  const f = lim(P.hp / P.max, 0, 1); if (f >= .999 && !(P.escudo > 0) && !RUN) return; const w = 64, h = 7, x = P.x - w / 2, y = P.y + 15, bajo = f <= .3;
  g.fillStyle = 'rgba(8,6,4,.88)'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = bajo ? '#c4432d' : '#a34a3c'; g.fillRect(x, y, w * f, h);
  if (P.escudo > 0) { g.fillStyle = 'rgb(216,192,142)'; g.fillRect(x + w * f, y, Math.min(w * (1 - f), w * P.escudo / P.max), h); }
  g.fillStyle = 'rgba(0,0,0,.4)'; for (const q of [.25, .5, .75]) g.fillRect(x + w * q - .5, y, 1, h);
  if (bajo) { g.strokeStyle = `rgba(214,86,62,${.55 + .4 * Math.sin(T * 8)})`; g.lineWidth = 1.5; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5); }
}
function vineta() {
  const f = lim(P.hp / P.max, 0, 1); if (f > .3 || P.hp <= 0) return; const a = (.07 + (1 - f / .3) * .2) * (.8 + .2 * Math.sin(T * 5.5)), r = Math.hypot(VW, VH) / 2;
  const gr = g.createRadialGradient(VW / 2, VH / 2, r * .45, VW / 2, VH / 2, r * 1.02); gr.addColorStop(0, 'rgba(110,26,18,0)'); gr.addColorStop(1, `rgba(110,26,18,${a})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
}
function vidaJugador(x0, y, w) {
  const f = lim(P.hp / P.max, 0, 1), h = 24, yt = y - 38, bajo = f <= .3, dt = Math.min(.1, T - H2.t); H2.t = T;
  if (H2.chip === null || H2.chip < f) H2.chip = f; if (H2.prev !== undefined && f < H2.prev) H2.hold = .55; H2.prev = f;
  if (H2.hold > 0) H2.hold -= dt; else H2.chip = Math.max(f, H2.chip - dt * .45);
  if (window.CHIP !== undefined) H2.chip = Math.max(f, window.CHIP);
  g.fillStyle = 'rgba(10,8,5,.92)'; g.beginPath(); g.roundRect(x0 - 3, yt - 3, w + 6, h + 6, 4); g.fill();
  g.fillStyle = '#2b2018'; g.fillRect(x0, yt, w, h);
  g.fillStyle = 'rgba(236,222,190,.85)'; g.fillRect(x0 + w * f, yt, w * (H2.chip - f), h);                       // lo que acabas de perder
  const gr = g.createLinearGradient(0, yt, 0, yt + h); gr.addColorStop(0, bajo ? '#dc5a40' : '#bd5a47'); gr.addColorStop(1, bajo ? '#a8321f' : '#8a3a2e'); g.fillStyle = gr; g.fillRect(x0, yt, w * f, h);
  g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x0, yt, w * f, 3);
  if (P.escudo > 0) { const b = Math.max(f, H2.chip), s = Math.min(1 - b, P.escudo / P.max), x = x0 + w * b; g.fillStyle = 'rgb(216,192,142)'; g.fillRect(x, yt, w * s, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x, yt, w * s, 3); g.fillStyle = 'rgba(70,56,30,.5)'; for (let q = x + 6; q < x + w * s - 3; q += 7) g.fillRect(q, yt + 3, 1.5, h - 3); }
  g.fillStyle = 'rgba(0,0,0,.35)'; for (const q of [.25, .5, .75]) g.fillRect(x0 + w * q - .5, yt, 1, h);
  g.strokeStyle = bajo ? `rgba(226,98,70,${.6 + .4 * Math.sin(T * 8)})` : '#5a5140'; g.lineWidth = bajo ? 2.5 : 1.5; g.strokeRect(x0 - .5, yt - .5, w + 1, h + 1);
  texto(`${Math.ceil(P.hp)} / ${P.max}`, x0 + w / 2 - (P.escudo >= 1 ? 22 : 0), yt + h - 6, 17, '#fff7e6'); if (P.escudo >= 1) texto('+' + Math.round(P.escudo), x0 + w / 2 + 38, yt + h - 6, 17, '#f0d48a');
  // buffs y debuffs del mago, justo encima de la barra
  const a = [], bm = (k, key, v, col, extra) => { const q = memo(P, key, v); if (v > q.tot) q.tot = v; return { k, ini: q.ini, frac: lim(v / q.tot, 0, 1), seg: v, col, ...extra }; };
  const act = new Set();
  if (P.escudo > 0) { act.add('esc'); const q = memo(P, 'esc', P.escT); a.push({ tip: ['Escudo', 'Absorbe daño antes que la vida. Se apaga con el tiempo.'], k: 'escudo', ini: q.ini, frac: lim(P.escT / REGLAS.escudoDura, 0, 1), seg: Math.max(0, P.escT), col: '216,192,142', n: Math.round(P.escudo) }); }
  for (const b of P.buffs) { const k = b.id ?? 'cel'; act.add(k); a.push(bm(k === 'cel' ? 'celeridad' : k, k, b.t, k === 'orbe' ? '232,192,112' : k === 'carga' ? '159,214,238' : '232,192,112', { tip: TIPS[k], ...(k === 'carga' && P.carga ? { n: P.carga.n } : {}) })); }
  if (P.lento > 0) { act.add('lento'); a.push(bm('lento', 'lento', P.lento, '159,214,238', { mal: true, tip: TIPS.lento })); }
  for (const k in (P._m ?? {})) if (!act.has(k)) delete P._m[k];
  if (a.length) fila(x0, yt - 6 - (MEJOR ? 36 : 32) - 14, MEJOR ? 36 : 32, a, true, true);
}

function hover() { H2.hover = E.find(e => !e.muerto && !e.d.solo && Math.abs(raton.x - e.x) < e.r + 14 && raton.y < e.y + 14 && raton.y > e.y - 56 * e.d.esc) ?? null; }
