'use strict';
/* Motor de las 12 habilidades nuevas y del segundo mazo de Pergamino. Va después de dios.js y antes de audio.js. Cada una vive en EF: act(dt) mueve y pega, pinta() dibuja.
   Todo usa c.el, así que también funcionan al cambiarles el elemento. Los números están en nuevas-datos.js. */
(() => {
const vivos = () => E.filter(e => !e.muerto && !e.oculto), cerca = (x, y, r) => vivos().filter(e => Math.hypot(e.x - x, e.y - y) < r + e.r);
const proximo = (x, y, L) => L.reduce((m, e) => !m || Math.hypot(e.x - x, e.y - y) < Math.hypot(m.x - x, m.y - y) ? e : m, null);
const apurar = (dt, k) => SL.forEach(s => { if (s.cd > 0) s.cd -= dt * k; });
const arrastra = e => e.d.vel && !e.d.objeto && !(e.fijo > 0), movible = e => !e.d.jefe && arrastra(e);
// Cuánto elemento lleva encima un enemigo (0 a 6)
const cargado = (e, el) => el === 'fuego' ? Math.floor(e.quema?.n ?? 0) : el === 'hielo' ? (e.hielo > 0 || e.helada > T ? 6 : Math.floor(e.frio)) : e.aire > 0 ? 6 : e.aturdido > 0 ? 4 : e.lento > 0 ? 2 : 0;
const gastar = (e, el) => { if (el === 'fuego') e.quema = null; else if (el === 'hielo') { e.frio = 0; e.hielo = 0; } };
const brota = (el, x, y, R, n, h0, h1, dur = .6) => { for (let i = 0; i < n; i++) { const b = i * TAU / n; pieza(el, x + Math.cos(b) * R, y + Math.sin(b) * R * .72, azar(h0, h1), dur); } };
// Cubo de hielo (o del elemento que sea): dos caras, tapa y brillos
function prisma(el, x, y, w, h) { const d = w * .5, po = (tono, al, ...p) => { g.fillStyle = rgba(el, tono, al); g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(x + p[i], y + p[i + 1]); g.closePath(); g.fill(); };
  po('base', 1, -w, -d, 0, 0, 0, -h, -w, -h - d); po('osc', 1, 0, 0, w, -d, w, -h - d, 0, -h); po('base', .5, 0, 0, w, -d, w, -h - d, 0, -h); po('luz', 1, -w, -h - d, 0, -h, w, -h - d, 0, -h - 2 * d);
  po('luz', .9, -w * .82, -d - h * .3, -w * .62, -d - h * .22, -w * .62, -h * .92 - d * .5, -w * .82, -h * .92 - d * .7); po('luz', .55, -w * .5, -d - h * .1, -w * .4, -d - h * .06, -w * .4, -h * .8 - d * .3, -w * .5, -h * .8 - d * .4);
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - w, y - h - d); g.lineTo(x, y - h); g.lineTo(x + w, y - h - d); g.moveTo(x, y - h); g.lineTo(x, y); g.stroke(); }
let FLASH = null, PIEDRA = null; const activo = o => o && EF.includes(o.ef);

/* ---------- Ganchos en el motor ---------- */
const herir0 = herir; herir = function (v, ...r) {
  if (activo(PIEDRA) && P.inv <= 0) { PIEDRA.v += v * .6; v *= .4; chispas(PIEDRA.c.el, P.x, P.y, 6, 110, 30); } return herir0(v, ...r); };
const danar0 = danar; danar = function (e, v, clave, el, o = {}) {
  const F = FORMAS[clave?.split('|')[0]]; if (F?.boss && e.d.solo && el === F.casa) v *= F.boss;   // las de tierra pegan más a los bosses, con su propio elemento
  if (e.tf > T && !o.tf) e.tfAc += v;
  const antes = e.muerto, ardia = e.quema?.n > 0 || e.ardio > T, r = danar0(e, v, clave, el, o);
  if (!antes && e.muerto && ardia && activo(FLASH) && FLASH.n++ < 60) { const { x, y } = e, F = FLASH; luego(.12, () => estalla(F.c, x, y)); }
  return r; };
const enemigo0 = pintaEnemigo; pintaEnemigo = function (e) { if (!(e.tf > T)) return enemigo0(e); const h = e.hielo; e.hielo = Math.max(h, .01); enemigo0(e); e.hielo = h; };
const sprite0 = sprite; sprite = function (n, an, cu, fi, x, y, esc, va, al) {
  if (!va && activo(PIEDRA) && n === 'mago_' + mago) { const s = SPR[n]?.[an]; if (s && !s['p' + PIEDRA.c.el]) { const k = document.createElement('canvas'); k.width = s.img.width; k.height = s.img.height; const q = k.getContext('2d'); q.drawImage(s.img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = rgba(PIEDRA.c.el, 'base', .72); q.fillRect(0, 0, k.width, k.height); s['p' + PIEDRA.c.el] = k; } va = 'p' + PIEDRA.c.el; }
  return sprite0(n, an, cu, fi, x, y, esc, va, al); };

function estalla(c, x, y) {
  const R = 105; onda(c.el, x, y, R, .32); chispas(c.el, x, y, 16, 220, 24); brota(c.el, x, y, 46, 7, 30, 46, .45); pieza(c.el, x, y, 70, .5); sacudir(3);
  enArea(x, y, R, e => { e.ardio = T + 5; golpear(e, c, { mult: .55, pila: 2 }); });
}

Object.assign(HACER, {
  /* ---------- 1 ---------- */
  rebote(c) { const a = apunta(), dio = new Set(), cola = []; let x = P.x, y = P.y, va = null, rec = 0, fin = 0; P.mira = a;
    EF.push({ capa: 2, act(dt) {
      if (fin > 0) return (fin -= dt) > 0; const v = (va ? 900 : 700) * S.proy * dt;
      if (va?.muerto) va = proximo(x, y, cerca(x, y, 300).filter(e => !dio.has(e)));
      const b = va ? Math.atan2(va.y - y, va.x - x) : a; x += Math.cos(b) * v; y += Math.sin(b) * v; rec += v; cola.push([x, y]); if (cola.length > 11) cola.shift();
      const q = va ? (Math.hypot(va.x - x, va.y - y) < va.r + 14 ? va : null) : cerca(x, y, 12)[0];
      if (q) { dio.add(q); golpear(q, c); pieza(c.el, q.x, q.y + 6, 44, .45); if (dio.size >= c.cant || !(va = proximo(x, y, cerca(x, y, 300).filter(e => !dio.has(e))))) fin = .15; }
      else if (!dio.size && rec > c.rango || rec > 2600) fin = .15; return true; },
      pinta() { g.lineCap = 'round'; for (let i = 1; i < cola.length; i++) { const k = i / cola.length; g.strokeStyle = rgba(c.el, i > 6 ? 'luz' : 'base', k * .75); g.lineWidth = 9 * k; g.beginPath(); g.moveTo(cola[i - 1][0], cola[i - 1][1] - 24); g.lineTo(cola[i][0], cola[i][1] - 24); g.stroke(); } g.lineCap = 'butt'; if (!fin) { sombra(x, y, 10); pintaBola(c.el, x, y - 24, 13, T * 14); } } }); },
  chispa(c) { const a0 = apunta(); P.mira = a0; for (const d of abanico(c.cant, .3)) { const a = a0 + d, dio = new Set(), quema = new Map(), suelo = []; let x = P.x, y = P.y, rec = 0, ult = 20;
    EF.push({ capa: 2, act(dt) {
      if (rec < c.rango) { const v = 340 * S.proy * dt; x += Math.cos(a) * v; y += Math.sin(a) * v; rec += v; if ((ult += v) > 36) { ult = 0; suelo.push([x, y, 2]); pieza(c.el, x + azar(-5, 5), y + azar(-4, 4), azar(24, 34), 2); }
        enArea(x, y, 26, e => { if (!dio.has(e)) { dio.add(e); quema.set(e, T); golpear(e, c); } }); if (Math.random() < .6) chispas(c.el, x, y, 1, 50, 26); }
      for (const s of suelo) if ((s[2] -= dt) > 0) enArea(s[0], s[1], 26, e => { if (T - (quema.get(e) ?? -9) > .5) { quema.set(e, T); golpear(e, c, { mult: .16, pila: .5, fuerza: 0 }); } });
      return rec < c.rango || suelo.some(s => s[2] > 0); },
      pinta() { if (rec < c.rango) { sombra(x, y, 20); pintaBola(c.el, x, y - 26, 21, T * 6); } } }); } },
  /* ---------- 2 ---------- */
  cubo(c) { const L = cerca(P.x, P.y, c.rango).filter(e => !e.d.objeto), usados = []; for (let k = 0; k < c.cant; k++) { const q = proximo(raton.x, raton.y, L.filter(e => !usados.includes(e))); if (q) usados.push(q); }
    if (!usados.length) { const s = SL[c.i]; s.n = Math.min(c.max, s.n + 1); s.cd = 0; decir('Nadie a quien encerrar'); return; }
    P.mira = Math.atan2(usados[0].y - P.y, usados[0].x - P.x);
    for (const q of usados) { golpear(q, c); if (c.el === 'fuego') controlar(q, 'aturdido', 1.2, c.clave); if (q.muerto) { brota(c.el, q.x, q.y, 24, 5, 24, 36); continue; } let t = 0; const L = q.r * 1.15 + 8, h = Math.min(120, altoDe(q.d) * .8 + 14); chispas(c.el, q.x, q.y, 14, 120, 20);
      const ef = { capa: 1, y: q.y + 2, act(dt) { t += dt; ef.y = q.y + 2; if (t < 1.2 && !q.muerto) return true;
        const { x, y } = q; onda(c.el, x, y, 115, .4); sacudir(4); chispas(c.el, x, y, 26, 260, 30); for (let i = 0; i < 9; i++) { const b = i * TAU / 9; luego(.03, () => pieza(c.el, x + Math.cos(b) * 62, y + Math.sin(b) * 44, azar(26, 42), .55)); }
        enArea(x, y, 115, e => { if (e !== q) golpear(e, c, { mult: .6, fuerza: 0, pila: 4 }); }); return false; },
        pinta() { const s = Math.min(1, t / .1), tem = t > .9 ? azar(-2, 2) : 0; g.globalAlpha = .62; prisma(c.el, q.x + tem, q.y + 6, L * 1.15, h * s); g.globalAlpha = 1; } }; EF.push(ef); } },
  tiro(c) { const a = apunta(), { x, y } = P, A = .3 + c.cant * .2, enCono = r => cerca(x, y, r).filter(e => difAng(a, Math.atan2(e.y - y, e.x - x)) < A + e.r / 220); P.mira = a;
    // Primero aspira: el elemento vuela desde cada enemigo hacia la mano
    const mano = [x + Math.cos(a) * 26, y + Math.sin(a) * 20 - 30], hilos = enCono(c.rango).flatMap(e => Array.from({ length: Math.min(6, cargado(e, c.el)) + 1 }, () => [e.x + azar(-16, 16), e.y - azar(8, 50), azar(0, .3)]));
    vis(.3, 2, p => { for (const [hx, hy, d] of hilos) { const q = lim((p - d) / .7, 0, 1) ** 2, px = hx + (mano[0] - hx) * q, py = hy + (mano[1] - hy) * q; pintaBola(c.el, px, py, 6 * (1 - q * .4), T * 8); } pintaBola(c.el, mano[0], mano[1], 4 + 13 * p, T * 9); });
    luego(.3, () => { sacudir(5); let r = 26; const dio = new Set();
      const ef = { capa: 1, y: y + 1, act(dt) { r += 1000 * S.proy * dt; for (const e of enCono(Math.min(r, c.rango))) if (!dio.has(e)) { dio.add(e); const n = Math.min(6, cargado(e, c.el)), { x: X, y: Y } = e; golpear(e, c, { mult: .45 + .45 * n, pila: n ? 0 : 1 });
          if (n) { gastar(e, c.el); onda(c.el, X, Y, 34 + n * 9, .3); pieza(c.el, X, Y + 4, 40 + n * 13, .5); chispas(c.el, X, Y, 4 + n * 4, 90 + n * 30, 26); } } return r < c.rango; },
        pinta() { const N = 5 + c.cant * 2; for (let i = 0; i <= N; i++) { const b = a - A + 2 * A * i / N; pintaPieza(c.el, x + Math.cos(b) * r, y + Math.sin(b) * r, 34 + 30 * r / c.rango, .95 - .5 * r / c.rango, i); } } }; EF.push(ef);
      vis(.8, 0, p => { g.fillStyle = rgba(c.el, 'osc', .4 * (1 - p)); g.beginPath(); g.moveTo(x, y); g.arc(x, y, c.rango, a - A, a + A); g.fill(); }); }); },
  ola(c) { let a = apunta(), t = 0, { x, y } = P, ras = 0; const dio = new Set();
    const ef = { capa: 1, y: y - 1, act(dt) { t += dt; if (P.hp <= 0 || P.salto || P.tunel || P.clavado > 0) { P.z = 0; return false; } const d = Math.atan2(Math.sin(apunta() - a), Math.cos(apunta() - a)); if (Math.hypot(raton.x - x, raton.y - y) > 30) a += lim(d, -3.2 * dt, 3.2 * dt); P.mira = a;
        const v = 330 * dt; x = lim(x + Math.cos(a) * v, 24, MW - 24); y = lim(y + Math.sin(a) * v, 44, MH - 24); P.x = x; P.y = y; for (const p of PILARES) aparta(P, p, 40); x = P.x; y = P.y; P.z = 40 * Math.min(1, t / .15, (c.cant - t) / .15); ef.y = y + 1;
        for (const e of cerca(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 58)) if (!dio.has(e)) { dio.add(e); const la = Math.cos(a) * (e.y - y) - Math.sin(a) * (e.x - x) >= 0 ? 1 : -1; golpear(e, c, { empuje: { x: e.x + Math.sin(a) * la, y: e.y - Math.cos(a) * la, d: 110 } }); sacudir(3); }
        if ((ras += v) > 26) { ras = 0; for (const s of [-1, 1]) pieza(c.el, x - Math.cos(a) * 22 - Math.sin(a) * 44 * s, y - Math.sin(a) * 22 + Math.cos(a) * 44 * s, azar(14, 26), .5); chispas(c.el, x - Math.cos(a) * 26, y - Math.sin(a) * 26, 4, 90, 8); }
        if (t < c.cant) return true; P.z = 0; onda(c.el, x, y, 80, .3); brota(c.el, x, y, 40, 7, 20, 34, .45); return false; },
      // Una sola masa de tierra que se enrosca hacia adelante, con el mago parado en la cresta
      pinta() { const k = Math.max(0, Math.min(1, t / .15, (c.cant - t) / .15)), ca = Math.cos(a), sa = Math.sin(a), N = 9, pt = (i, h, ad) => { const u = i / N, q = Math.sqrt(1 - u * u * .96); return [x - sa * u * 78 + ca * (ad * q - 26 * u * u), y + ca * u * 62 + sa * (ad * q - 26 * u * u) * .8 - 62 * h * q * k * (1 + .05 * Math.sin(T * 14 + i))]; };
        const capa = (h0, a0, h1, a1, tono, al) => { g.fillStyle = rgba(c.el, tono, al); g.beginPath(); for (let i = -N; i <= N; i++) g.lineTo(...pt(i, h0, a0)); for (let i = N; i >= -N; i--) g.lineTo(...pt(i, h1, a1)); g.closePath(); g.fill(); };
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 8, 84, 34, 0, 0, TAU); g.fill();
        capa(0, -34, 1, 0, 'osc', 1); capa(0, 26, 1, 0, 'osc', 1); capa(0, 26, 1, 0, 'base', .55); capa(.35, 14, 1, 2, 'base', .8); capa(.78, 14, 1.02, 0, 'luz', .95);
        g.strokeStyle = rgba(c.el, 'osc', .7); g.lineWidth = 2; for (let i = -6; i <= 6; i += 3) { g.beginPath(); g.moveTo(...pt(i, .08, 24)); g.lineTo(...pt(i + .5, .4, 15)); g.lineTo(...pt(i - .3, .7, 10)); g.stroke(); }
        for (let i = -8; i <= 8; i += 2) { const [px, py] = pt(i, .95, 16 + 5 * Math.sin(T * 11 + i * 2)); pintaBola(c.el, px, py, 6 + 2.5 * Math.sin(i * 7), T * 5 + i); } } }; EF.push(ef); sacudir(3); },
  arena(c) { const p = puntoRaton(c.rango), R = c.radio, den = new Map(), DUR = 8; let t = 0, tic = .4; const bordes = Array.from({ length: 16 }, (_, i) => [i * TAU / 16 + azar(-.1, .1), azar(12, 22), Math.random()]), granos = Array.from({ length: 70 }, () => [azar(0, TAU), azar(.1, 1), azar(1.5, 3.5)]);
    EF.push({ capa: 0, act(dt) { t += dt; tic -= dt; const pega = tic <= 0; if (pega) tic = .8; for (const e of cerca(p.x, p.y, R - 14)) { const q = lim(Math.hypot(e.x - p.x, e.y - p.y) / R, 0, 1), s = (den.get(e) ?? 0) + dt; den.set(e, s); frenar(e, e.d.jefe ? .6 + .3 * q : .2 + .6 * q, .25);
          if (movible(e) && q > .12) { e.x += (p.x - e.x) / (q * R) * 26 * dt; e.y += (p.y - e.y) / (q * R) * 26 * dt; } if (s > 2) { den.set(e, -2.5); controlar(e, 'aturdido', 1.2, c.clave); chispas(c.el, e.x, e.y, 10, 90, 6); brota(c.el, e.x, e.y + 4, 20, 5, 16, 24, 1.1); } if (pega) golpear(e, c, { fuerza: 0, pila: .5 }); } return t < DUR; },
      pinta() { const f = Math.min(1, t / .4, (DUR - t) / .6), r = R * f; if (r < 2) return; for (const [k, tono, al] of [[1, 'osc', .55], [.76, 'osc', .4], [.5, 'osc', .5], [.24, 'osc', .75]]) { g.fillStyle = rgba(c.el, tono, al); g.beginPath(); g.ellipse(p.x, p.y + (1 - k) * 12, r * k, r * k * .86, 0, 0, TAU); g.fill(); }
        // Remolino que se traga los granos
        g.lineCap = 'round'; for (let b = 0; b < 4; b++) { g.strokeStyle = rgba(c.el, 'luz', .4); g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 22; i++) { const q = 1 - i / 24, an = b * TAU / 4 + T * .9 + i * .17; g[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(an) * r * .94 * q, p.y + (1 - q) * 12 + Math.sin(an) * r * .8 * q); } g.stroke(); } g.lineCap = 'butt';
        g.fillStyle = rgba(c.el, 'luz', .85); for (const [an, k, s] of granos) { const q = 1 - (T * .22 + k) % 1, b = an + T * .9 + (1 - q) * 3.6; g.fillRect(p.x + Math.cos(b) * r * .95 * q, p.y + (1 - q) * 12 + Math.sin(b) * r * .82 * q, s, s); }
        for (const [an, h, s] of bordes) pintaPieza(c.el, p.x + Math.cos(an) * r, p.y + Math.sin(an) * r * .88, h * f, 1, s); } }); },
  /* ---------- 3 ---------- */
  fresco(c) { let t = 6, n = 0, esp = 0; const vuelan = []; onda(c.el, P.x, P.y, 60, .35); brota(c.el, P.x, P.y, 34, 8, 20, 30, .5);
    const afectados = () => vivos().filter(e => cargado(e, c.el) >= (c.el === 'fuego' ? 1 : 2));
    const ef = { capa: 1, y: P.y - 6, act(dt) { t -= dt; ef.y = P.y - 6; const L = afectados(), p = L.reduce((s, e) => s + (e.d.solo ? 3 : e.hielo > 0 ? 1.5 : 1), 0); n = Math.min(4, p); apurar(dt, .3 * n); if ((esp -= dt) <= 0 && L.length) { esp = .16; const e = L[Math.floor(Math.random() * L.length)]; vuelan.push([e.x, e.y - 24, 0]); } for (const v of vuelan) v[2] += dt / .45; while (vuelan[0]?.[2] >= 1) vuelan.shift(); return t > 0; },
      pinta() { for (let i = 0; i < 5; i++) { const b = PI + (i + .5) * PI / 5, on = i < n + 1; pintaPieza(c.el, P.x + Math.cos(b) * 30, P.y + Math.sin(b) * 12, on ? 30 + 9 * n : 14, on ? .95 : .4, i); } } }; EF.push(ef);
    EF.push({ capa: 2, act: () => t > 0, pinta() { for (const [x, y, q] of vuelan) pintaBola(c.el, x + (P.x - x) * q * q, y + (P.y - 34 - y) * q * q, 7, T * 8); } }); },
  racha(c) { let t = 6, tic = 0, n = 0; const R = c.radio; P.buffs.push({ t: 6, m: 1.12 }); onda(c.el, P.x, P.y, R, .35);
    const mitad = atras => { const ef = { capa: 1, y: 0, act() { ef.y = P.y + (atras ? -14 : 16); return t > 0; }, pinta() { for (let i = 0; i < 8; i++) { const b = (atras ? PI : 0) + (i + .5) * PI / 8 + .12 * Math.sin(T * 4 + i), h = (22 + 9 * n) * Math.min(1, t * 2); pintaPieza(c.el, P.x + Math.cos(b) * 54, P.y + Math.sin(b) * 30, h * (.8 + .3 * Math.sin(T * 9 + i * 2)), .92, i); } } }; EF.push(ef); };
    EF.push({ capa: 0, act(dt) { t -= dt; const L = cerca(P.x, P.y, R); if ((tic -= dt) <= 0) { tic = .5; for (const e of L) golpear(e, c, { pila: .8, fuerza: 0 }); } n = Math.min(4, L.reduce((s, e) => s + (cargado(e, c.el) ? e.d.solo ? 3 : 1 : 0), 0)); apurar(dt, .3 * n); return t > 0; },
      pinta() { g.fillStyle = rgba(c.el, 'base', .1 + .04 * n); g.beginPath(); g.ellipse(P.x, P.y, R, R * .8, 0, 0, TAU); g.fill(); } }); mitad(true); mitad(false); },
  piedra(c) { let t = 4; const yo = PIEDRA = { v: 0, c }; onda(c.el, P.x, P.y, 60, .3); brota(c.el, P.x, P.y, 28, 7, 26, 38, .4); chispas(c.el, P.x, P.y, 14, 120, 20);
    const ef = yo.ef = { capa: 1, y: P.y + 1, act(dt) { t -= dt; ef.y = P.y + 1; if (P.hp <= 0) return false; if (t > 0) return true; const { x, y } = P, m = lim(1 + yo.v / 45, 1, 2.5), R = c.radio * (.8 + .1 * m);
        onda(c.el, x, y, R, .45); sacudir(4 + 2 * m); chispas(c.el, x, y, 34, 300, 26); for (const [k, n] of [[.45, 8], [.85, 14]]) luego(k * .1, () => brota(c.el, x, y, R * k, n, 22 + 6 * m, 34 + 9 * m, .6)); enArea(x, y, R, e => golpear(e, c, { mult: m, empuje: { x, y, d: 50 } })); return false; },
      // Mientras más aguanta, más se le agrieta y brilla la piedra
      pinta() { const k = Math.min(1, yo.v / 75), y = P.y - P.z; for (const [dx, dy, h, s] of [[-19, 3, 20, 1], [19, 3, 22, 2], [-11, 9, 13, 3], [12, 9, 14, 4]]) pintaPieza(c.el, P.x + dx, y + dy, h + 14 * k, 1, s);
        g.strokeStyle = k > 0 ? `rgba(255,214,130,${.35 + .65 * k})` : 'rgba(40,28,18,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(P.x - 6, y - 46); g.lineTo(P.x + 2, y - 36); g.lineTo(P.x - 4, y - 26); g.lineTo(P.x + 5, y - 14); g.moveTo(P.x + 2, y - 36); g.lineTo(P.x + 10, y - 31); g.stroke(); } }; EF.push(ef); },
  /* ---------- 4 ---------- */
  tiempo(c) { const { x, y } = P, R = c.rango, D = c.cant, L = [], balas = new Map(); let t = 0; sacudir(6); onda(c.el, x, y, R, .5); for (const [k, n] of [[.5, 10], [.98, 22]]) luego(k * .25, () => brota(c.el, x, y, R * k, n, 18, 30, D));
    enArea(x, y, R, e => { e.tf = T + D; e.tfAc = 0; if (e.d.solo) frenar(e, .3, D); else controlar(e, 'aturdido', D / (e.d.jefe ? REGLAS.ccEnJefes : 1), c.clave); L.push(e); });
    EF.push({ capa: 0, act(dt) { t += dt; for (const p of EP) if (!balas.has(p) && Math.hypot(p.x - x, p.y - y) < R) { balas.set(p, p.v); p.v = 0; } if (t < D) return true; for (const [p, v] of balas) p.v = v; EP = EP.filter(p => !balas.has(p));
        for (const e of L) if (!e.muerto) { const ac = e.tfAc * .5; e.tf = 0; golpear(e, c, { pila: 3, fuerza: 0 }); if (ac > 1 && !e.muerto) danar(e, Math.min(ac, 250), c.clave, c.el, { crit: true, extra: true, tf: true }); pieza(c.el, e.x, e.y + 5, 74, .5); chispas(c.el, e.x, e.y, 16, 240, 34); }
        onda(c.el, x, y, R * 1.05, .4); sacudir(10); if (opc.fx) micro = Math.max(micro, .06); return false; },
      pinta() { const f = Math.min(1, t / .25); g.fillStyle = rgba(c.el, 'base', .2 * f); g.beginPath(); g.arc(x, y, R * f, 0, TAU); g.fill(); g.strokeStyle = rgba(c.el, 'luz', .8); g.lineWidth = 3; g.stroke();
        // Reloj en el piso: la manecilla cuenta lo que queda
        for (let i = 0; i < 12; i++) { const b = i * TAU / 12 - PI / 2; g.lineWidth = i % 3 ? 3 : 6; g.strokeStyle = rgba(c.el, 'luz', .55 * f); g.beginPath(); g.moveTo(x + Math.cos(b) * R * .8, y + Math.sin(b) * R * .8); g.lineTo(x + Math.cos(b) * R * .9, y + Math.sin(b) * R * .9); g.stroke(); }
        const b = TAU * t / D - PI / 2; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = rgba(c.el, 'luz', .75 * f); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * R * .72, y + Math.sin(b) * R * .72); g.stroke(); g.lineCap = 'butt'; } }); },
  flash(c) { let t = c.cant, late = 1; const { x, y } = P; onda(c.el, x, y, c.rango, .5); sacudir(5); for (let k = 1; k <= 3; k++) luego(k * .07, () => brota(c.el, x, y, c.rango * k / 3.2, 6 + k * 5, 26, 42, .6)); enArea(x, y, c.rango, e => { golpear(e, c, { pila: 2.5, fuerza: 0 }); e.ardio = T + 5; });
    const yo = FLASH = { c, n: 0 }; EF.push(yo.ef = { capa: 1, get y() { return P.y - 8; }, act(dt) { t -= dt;
        if ((late -= dt) <= 0) { late = 1; for (const e of vivos()) if (e.d.solo && !e.oculto && (e.quema?.n > 0 || e.ardio > T)) { golpear(e, c, { mult: .75, pila: 1, fuerza: 0 }); onda(c.el, e.x, e.y, 80, .35); brota(c.el, e.x, e.y, 46, 7, 22, 34, .45); } }
        return t > 0 && P.hp > 0; },
      pinta() { for (let i = 0; i < 5; i++) pintaPieza(c.el, P.x + (i - 2) * 13, P.y - 4 - (i % 2) * 4, (30 + 16 * (2 - Math.abs(i - 2))) * Math.min(1, t), .85, i); } });
    EF.push({ capa: 2, act: () => t > 0, pinta() { for (const e of vivos()) if (e.quema?.n > 0 || e.ardio > T) pintaPieza(c.el, e.x, e.y - altoDe(e.d) - 4, 22, .95, e.x); } }); },
  iman(c) { let t = 0, golpes = 0; const D = 2.2, R = c.rango, trozos = Array.from({ length: 26 }, () => [azar(0, TAU), azar(0, 1), azar(5, 12)]); sacudir(7); onda(c.el, P.x, P.y, R * .5, .3);
    EF.push({ capa: 0, act(dt) { t += dt; if (P.hp <= 0) return false; const tiron = t < .28, L = cerca(P.x, P.y, R); for (const e of L) { const d = Math.hypot(P.x - e.x, P.y - e.y), tope = 48 + e.r; if (d > tope && arrastra(e)) { const q = Math.min((tiron ? 1000 : 210) * (e.d.solo ? .12 : e.d.jefe ? .4 : 1) * dt, d - tope) / d; e.x += (P.x - e.x) * q; e.y += (P.y - e.y) * q; } }
        if (t >= .28 + golpes * (D - .3) / c.cant && golpes < c.cant) { golpes++; for (const e of L) golpear(e, c); if (L.length) sacudir(3); onda(c.el, P.x, P.y, 95, .25); brota(c.el, P.x, P.y, 58, 8, 18, 30, .35); }
        if (t < D) return true; onda(c.el, P.x, P.y, 120, .4); return false; },
      pinta() { g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const b = i * TAU / 10 + .2, k = (1 - (T * 1.3 + i * .37) % 1), r0 = R * k, r1 = Math.min(R, r0 + 70); g.strokeStyle = rgba(c.el, 'luz', .5 * Math.sin(k * PI)); g.lineWidth = 4; g.beginPath(); g.moveTo(P.x + Math.cos(b) * r0, P.y + Math.sin(b) * r0); g.lineTo(P.x + Math.cos(b + .12) * r1, P.y + Math.sin(b + .12) * r1); g.stroke(); } g.lineCap = 'butt'; g.strokeStyle = rgba(c.el, 'base', .55); g.lineWidth = 3; g.setLineDash([16, 12]); g.beginPath(); g.arc(P.x, P.y, R, 0, TAU); g.stroke(); g.setLineDash([]); } });
    EF.push({ capa: 2, act: () => t < D && P.hp > 0, pinta() { for (const [b, f, r] of trozos) { const k = 1 - (T * 1.1 + f) % 1, d = 26 + (R - 26) * k * k; pintaBola(c.el, P.x + Math.cos(b) * d, P.y + Math.sin(b) * d * .9 - 14 - 26 * (1 - k), r, T * 6 + b); } } }); }
});

/* ---------- Íconos de la barra ---------- */
const icono0 = icono, dibuja = (g, f, x, y, el) => { const punto = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, L = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); };
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = rgba(el, 'base', 1); g.lineWidth = 3; g.lineCap = 'round'; DIB[f](g, L, punto); g.restore(); };
const DIB = {
  rebote(g, L, punto) { L(-13, 9, -4, -8, 5, 7, 13, -7); g.stroke(); punto(13, -7, 5); punto(-4, -8, 3); punto(5, 7, 3); },
  chispa(g, L, punto) { punto(7, -5, 8); punto(-3, 3, 4.5); punto(-9, 8, 3.5); punto(-14, 12, 2); },
  cubo(g, L, punto) { L(-11, -5, 0, -12, 11, -5, 11, 8, 0, 14, -11, 8, -11, -5, 0, 1, 11, -5); g.stroke(); L(0, 1, 0, 14); g.stroke(); },
  tiro(g, L, punto) { for (const [r, w] of [[24, 4], [15, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(-13, 0, r, -.75, .75); g.stroke(); } L(4, 0, -13, 0); g.stroke(); L(-7, -5, -13, 0, -7, 5); g.stroke(); },
  ola(g, L, punto) { g.beginPath(); g.moveTo(-15, 12); g.quadraticCurveTo(-10, -15, 6, -12); g.quadraticCurveTo(14, -9, 9, -2); g.quadraticCurveTo(6, -7, 1, -4); g.quadraticCurveTo(-1, 8, 15, 12); g.fill(); },
  arena(g, L, punto) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .36, r = 15 - i * .37; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8); } g.stroke(); },
  fresco(g, L, punto) { g.beginPath(); g.arc(0, 0, 13, -.9, 4.6); g.stroke(); L(-3, -17, 2, -12, -3, -7); g.stroke(); L(0, -6, 0, 1, 5, 4); g.stroke(); },
  racha(g, L, punto) { g.beginPath(); g.ellipse(0, 8, 14, 5, 0, 0, TAU); g.stroke(); for (const [x, h] of [[-8, 13], [0, 21], [8, 13]]) { L(x - 4, 7, x, 7 - h, x + 4, 7); g.fill(); } },
  piedra(g, L, punto) { punto(0, -8, 5); L(-10, 14, -12, 1, -5, -3, 5, -3, 12, 1, 10, 14); g.fill(); g.strokeStyle = 'rgba(20,14,8,.8)'; g.lineWidth = 2; L(-3, 0, 2, 5, -2, 12); g.stroke(); },
  tiempo(g, L, punto) { g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.stroke(); g.fillRect(-6, -7, 4, 14); g.fillRect(2, -7, 4, 14); },
  flash(g, L, punto) { punto(0, 0, 5); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - PI / 2, x = Math.cos(a) * 13, y = Math.sin(a) * 13; g.lineWidth = 2; L(0, 0, x, y); g.stroke(); punto(x, y, 3.5); } },
  iman(g, L, punto) { g.lineWidth = 6; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 1, 9, 0, PI); g.stroke(); L(-9, 1, -9, -10); g.stroke(); L(9, 1, 9, -10); g.stroke(); g.fillStyle = '#fff'; g.fillRect(-12, -13, 6, 4); g.fillRect(6, -13, 6, 4); }
};
// El libro pinta los íconos en otro lienzo copiando el texto de icono(), así que esta versión solo usa globales y recibe el lienzo
const bases = new WeakMap();
window.iconoCon = (G, f, x, y, el) => { if (DIB[f]) return dibuja(G, f, x, y, el); if (G === g) return icono0(f, x, y, el); if (!bases.has(G)) bases.set(G, new Function('g', 'return ' + icono0.toString())(G)); bases.get(G)(f, x, y, el); };
icono = function (f, x, y, el) { window.iconoCon(g, f, x, y, el); };

/* ---------- Segundo mazo de Pergamino ---------- */
const NUEVAS = Object.keys(NUEVAS_ACTIVAS).filter(f => NUEVAS_ACTIVAS[f]), VIEJAS = POZO.filter(f => !(f in NUEVAS_ACTIVAS));
const pozo = L => POZO.splice(0, POZO.length, ...L), llena = f => PARTIDA.tengo[f]?.copias >= COPIAS_MAX;
const abiertoMazo = () => !!PARTIDA && !PARTIDA.tut && (PARTIDA.tier >= MAZO2.tier || NUEVAS.some(f => PARTIDA.tengo[f]) || VIEJAS.filter(f => PARTIDA.tengo[f]).length >= MAZO2.descubiertas);
let estaba = null;
function revisarMazo() { const a = NUEVAS.length > 0 && abiertoMazo(); if (a === estaba && POZO.length === VIEJAS.length + (a ? NUEVAS.length : 0)) return; estaba = a; pozo(a ? [...VIEJAS, ...NUEVAS] : VIEJAS); }
pozo(VIEJAS);
// Con el mazo abierto, cada par trae una página de cada mazo mientras queden
const sortear0 = sortearPar; sortearPar = function () {
  revisarMazo(); if (!estaba) return sortear0(); const L = NUEVAS.filter(f => !llena(f)); if (!L.length) return sortear0();
  pozo(VIEJAS); const vieja = sortear0()[0]; pozo([...VIEJAS, ...NUEVAS]); const sin = L.filter(f => !PARTIDA.tengo[f]), de = sin.length ? sin : L, a = de[Math.floor(Math.random() * de.length)], b = vieja ?? L.filter(f => f !== a)[0];
  return b ? [b, a] : [a]; };
const tick0 = tickAventura; tickAventura = function (dt) {
  tick0(dt); if (modo !== 'aventura' || !PARTIDA) return; revisarMazo();
  // La primera vez avisa en el pueblo y regala una página, para estrenarlo
  if (estaba && !PARTIDA.mazo2 && grupo === 'campamento' && !CARTA && !RUN && !PARTIDA.tut) { PARTIDA.mazo2 = 1; if (CUENTA !== 'dios') PARTIDA.gratis = (PARTIDA.gratis | 0) + 1; guardarPartida(); decir(CUENTA === 'dios' ? 'Mazo nuevo abierto: 12 habilidades más en el libro' : 'Encontré otro mazo de su hermano. La primera página es gratis; no se acostumbre.'); msgT = 7; onda('hielo', BUHO.x, BUHO.y, 120, .7); luego(.15, () => onda('fuego', BUHO.x, BUHO.y, 120, .7)); luego(.3, () => onda('tierra', BUHO.x, BUHO.y, 120, .7)); }
};
const dios0 = partidaDios; partidaDios = function (...a) { pozo([...VIEJAS, ...NUEVAS]); const r = dios0(...a); estaba = null; return r; };
})();
