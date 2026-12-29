'use strict';
// Movimiento del cuerpo: no agrega dibujos, solo mueve los que ya existen.
// MOV = false deja todo como estaba.
let MOV = true;

// Postura de un enemigo: se encoge al cargar, se lanza al pegar, retrocede al recibir un golpe y respira quieto.
function postura(e) {
  const o = { dx: 0, dy: 0, sx: 1, sy: 1, k: 0 }, jefe = e.d.jefe, f = jefe ? 1 : .8, c = Math.cos(e.mira), s = Math.sin(e.mira), rigido = e.hielo > 0;
  if (e.prep > 0) { const p = 1 - (1 - avanceCarga(e)) ** 2; o.sy -= .08 * p * f; o.sx += .06 * p * f; o.k = -.13 * p * c * f; if (p > .85) o.dx = Math.sin(T * 70) * 1.2; }
  else if (e.golpe > 0) { const q = Math.min(1, e.golpe / .3) ** 1.5; o.sy += .07 * q * f; o.sx -= .04 * q * f; o.k = .2 * q * c * f; o.dx = c * 10 * q * f; o.dy = s * 6 * q * f; }
  else if (!e.anda && !rigido && !(e.aturdido > 0) && !(e.caido > 0)) o.sy += .014 * Math.sin(T * 2.6 + e.r);
  const t = e.toque ? (T - e.toque.t) / .17 : 1;
  if (t < 1 && t >= 0) { const r = (1 - t) ** 2, l = (jefe ? 4 : 8) * e.toque.m; o.dx += Math.cos(e.toque.a) * l * r; o.dy += Math.sin(e.toque.a) * l * .6 * r; if (!rigido) { o.sy -= (jefe ? .03 : .09) * r; o.sx += (jefe ? .02 : .07) * r; } }
  return o;
}
function conPostura(e, y, pinta) {
  if (!MOV || e.rueda) return pinta(); const o = postura(e);
  g.save(); g.translate(e.x + o.dx, y + o.dy); g.transform(o.sx, 0, -o.k, o.sy, 0, 0); g.translate(-e.x, -y); pinta(); g.restore();
}
function tocar(e, crit) { if (MOV) e.toque = { t: T, a: Math.atan2(e.y - P.y, e.x - P.x), m: crit ? 1.5 : 1 }; }

/* ---- Buff del mago: un contorno del color del buff, nada más. Parpadea cuando está por acabarse, igual que su cuadrito. ---- */
function silueta(n, an, col) {
  const s = SPR[n]?.[an]; if (!s) return null; const q = s.sil ??= {}; if (q[col]) return q[col];
  const k = document.createElement('canvas'); k.width = s.img.width; k.height = s.img.height; const h = k.getContext('2d'); h.drawImage(s.img, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = `rgb(${col})`; h.fillRect(0, 0, k.width, k.height); return q[col] = k;
}
function buffVisible() {
  if (P.ulti) return { col: ELEMENTOS[P.ulti.el].base, t: P.ulti.t };
  const b = P.buffs.filter(b => b.id !== 'carga').sort((a, b) => b.t - a.t)[0]; if (b) return { col: '232,192,112', t: b.t };
  if (P.carga?.n >= 10) return { col: ELEMENTOS[P.carga.c.el].luz, t: 9 };
  return null;
}
function contorno(n, an, cuadro, fila, x, y, esc) {
  n = sprVestido(n);
  const b = MOV && buffVisible(); if (!b) return; const s = SPR[n]?.[an], im = silueta(n, an, b.col); if (!im) return;
  const c = s.cel, pie = c === 64 ? 61 : 93, X = Math.round(x - c * esc / 2), Y = Math.round(y - pie * esc);
  g.globalAlpha = b.t < 1.3 ? .5 + .5 * Math.sin(T * 16) : 1;
  for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) g.drawImage(im, cuadro * c, (s.filas === 1 ? 0 : fila) * c, c, c, X + i, Y + j, c * esc, c * esc);
  g.globalAlpha = 1;
}
