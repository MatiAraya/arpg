'use strict';
/* Tier 3 y páginas reescritas.
   1. Al vencer a todos los bosses de tier 2 se abre el tier 3: más vida y daño, y cada boss suma un ataque que antes no hacía.
   2. La moneda de un boss de tier 3 vale una tinta: reescribe una habilidad en otro elemento. El original y lo ya reescrito quedan para siempre y se cambian gratis.
   Para apagarlo: TIER3.activo = false. Los rifts vuelven a tier 2 y las habilidades a su elemento; la partida guarda lo ganado por si se enciende de nuevo.
   Va después de encargos.js y antes de audio.js. */
const TIER3 = {
  activo: false,   // Mage's Room: la tinta y el tier 3 quedan apagados por ahora
  fuerza: { vida: 2.4, dano: 2.4, premio: 2.4 },     // tier 2 es 1,6
  porRift: { ogro: { vida: 1.1, dano: 1.6 }, guardia: { dano: 1.35 }, cruce: { dano: .8 } },                                       // ajuste extra por rift, para que ninguno salga regalado ni imposible
  vidaJefe: 1.8,                                     // el boss dura más que la horda, para que se alcance a ver lo nuevo
  primero: 5, cada: 15, cadaHerido: 11,              // segundos hasta el ataque nuevo, entre uno y otro, y bajo la mitad de la vida
  dano: { cadena: 22, eclipse: 34, marea: 26, cantera: 26, filas: 16 },
  precioTinta: 250, oro: [75, 200]
};
const hayTier3 = () => TIER3.activo && !!PARTIDA && PARTIDA.tier >= 3;
if (TIER3.activo) TIERS.push(TIER3.fuerza);

/* ---------- Apertura, y elección de tier en el portal ---------- */
const venció2 = t => !!PARTIDA.mon?.[t + '|2'] || RUNS[t].tier === 2 && (PARTIDA.vencidos[t] ?? 0) > 0;
const faltan2 = () => Object.keys(RUNS).filter(t => !venció2(t));
function abrirTier3() {
  if (!TIER3.activo || PARTIDA.tier !== 2 || PARTIDA.tut || faltan2().length) return false;
  PARTIDA.tier = 3; PARTIDA.baja = 0; guardarPartida(); return true;
}
// Lo llama tierDe (rifts.js). Con el tier 3 abierto se puede volver al 2 desde el portal.
window.tierTope = () => PARTIDA.tier < 3 ? PARTIDA.tier : !TIER3.activo || PARTIDA.baja ? 2 : 3;
{
  const _premiar = premiarBoss; premiarBoss = function (tema) { const notas = _premiar(tema); if (abrirTier3()) notas.push('Todos los rifts subieron a dificultad 3'); return notas; };
  const _camp = campamento; campamento = function () { const abre = PARTIDA && abrirTier3(); _camp(); if (abre) { decir('Los rifts subieron a dificultad 3'); msgT = 5; } };
}
addEventListener('keydown', ev => {
  if (ev.repeat || ev.key.toLowerCase() !== 't' || pausado || CARTA || RUN || modo !== 'aventura' || grupo !== 'campamento' || !hayTier3()) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || !portalCerca()?.tema) return;
  PARTIDA.baja = PARTIDA.baja ? 0 : 1; guardarPartida(); pintarPanel();
});

/* ---------- Páginas reescritas ---------- */
const ELS3 = ['hielo', 'fuego', 'tierra'], casa0 = {};
const DE_EL = /\b(de|del) (hielo|fuego|tierra)\b/g;
// Las descripciones nombran el elemento y su efecto: al reescribir se cambian ambos
const EFECTOS = [
  [/Acumula frío|Acumula brasas|Quema/g, { hielo: 'Acumula frío', fuego: 'Suma brasas', tierra: 'Frena' }],
  [/deja frío|deja brasas/g, { hielo: 'deja frío', fuego: 'deja brasas', tierra: 'frena' }],
  [/salpica frío/g, { hielo: 'salpica frío', fuego: 'salpica brasas', tierra: 'frena' }],
  [/quema cada/g, { hielo: 'enfría cada', fuego: 'quema cada', tierra: 'frena cada' }],
  [/quema lo que toca/g, { hielo: 'enfría lo que toca', fuego: 'quema lo que toca', tierra: 'frena lo que toca' }],
  [/enemigo (congelado|quemado)/g, { hielo: 'enemigo congelado', fuego: 'enemigo quemado', tierra: 'enemigo frenado' }],
  [/Aspira el fuego/g, { hielo: 'Aspira el frío', fuego: 'Aspira el fuego', tierra: 'Aspira la tierra' }],
  [/más brasas tengan, y las gasta/g, { hielo: 'más frío tengan, y lo gasta', fuego: 'más brasas tengan, y las gasta', tierra: 'más frenados estén' }],
  [/aura de llamas/g, { hielo: 'aura de escarcha', fuego: 'aura de llamas', tierra: 'aura de polvo' }],
  [/rastro de brasas/g, { hielo: 'rastro de escarcha', fuego: 'rastro de brasas', tierra: 'rastro de piedras' }]
];
const elementoDe = f => TIER3.activo && PARTIDA && typeof modo !== 'undefined' && modo === 'aventura' && PARTIDA.reescrita?.[f] || casa0[f];
const textoEn = (s, el) => { s = s.replace(DE_EL, `de ${el}`); for (const [re, a] of EFECTOS) s = s.replace(re, a[el]); return s; };
for (const f of Object.keys(FORMAS)) {
  const F = FORMAS[f], que = F.que, tierra = F.tierra; casa0[f] = F.casa; if (!F.casa) continue;
  // casa, que y tierra se calculan al leerlos: el libro, la barra, la ulti, las misiones y el combate siguen solos al elemento nuevo
  Object.defineProperty(F, 'casa', { enumerable: true, get: () => elementoDe(f) });
  if (que) Object.defineProperty(F, 'que', { enumerable: true, get: () => { const el = elementoDe(f); return el === casa0[f] ? que : textoEn(que, el); } });
  if (!tierra) Object.defineProperty(F, 'tierra', { enumerable: true, get: () => elementoDe(f) !== 'tierra' ? undefined : F.fuerza >= 1 ? ['aturde', .9] : ['frena', .7, 1.5] });
}
const sabeEn = (f, el) => el === casa0[f] || !!PARTIDA.versiones?.[f]?.includes(el);
const puedeReescribir = () => TIER3.activo && !!PARTIDA && ((PARTIDA.tinta | 0) > 0 || PARTIDA.tier >= 3 || Object.keys(PARTIDA.versiones ?? {}).length > 0);
function reescribir(f, el) {
  if (!ELS3.includes(el) || !PARTIDA.tengo[f] || !puedeReescribir() || RUN || elementoDe(f) === el) return false;
  if (!sabeEn(f, el)) { if (!((PARTIDA.tinta | 0) > 0)) return false; PARTIDA.tinta--; ((PARTIDA.versiones ??= {})[f] ??= []).push(el); }
  PARTIDA.reescrita ??= {}; if (el === casa0[f]) delete PARTIDA.reescrita[f]; else PARTIDA.reescrita[f] = el;
  ajustarUlti(); limpiarJugador(); ranurasListas(); guardarPartida(); pintarPanel(); return true;
}
function comprarTinta() { if (!hayTier3() || PARTIDA.monedas < TIER3.precioTinta) return false; PARTIDA.monedas -= TIER3.precioTinta; PARTIDA.tinta = (PARTIDA.tinta | 0) + 1; guardarPartida(); return true; }
// Bloque del libro (libro.js, paginaHab)
window.bloqueReescribir = f => {
  if (!puedeReescribir()) return ''; const va = elementoDe(f), n = PARTIDA.tinta | 0;
  const b = ELS3.map(el => { const on = el === va, sabe = sabeEn(f, el), ok = on || sabe || n > 0;
    return `<button data-a="reescribe" data-f="${f}" data-el="${el}" class="${on ? 'on' : ''}" style="--e:${ELEMENTOS[el].base}"${ok && !on ? '' : ' disabled'}>${ELEMENTOS[el].nombre}<small>${on ? 'en uso' : el === casa0[f] ? 'original' : sabe ? 'ya escrita' : '1 tinta'}</small></button>`; }).join('');
  return `<div class="reescribe"><span>Elemento</span>${b}<span class="tintas">${n} ${n === 1 ? 'tinta' : 'tintas'}</span></div>`;
};

/* ---------- Ilustración en el color del elemento nuevo ---------- */
// Solo se giran los tonos vivos del elemento original; la piel, la ropa y el fondo oscuro casi no cambian
const TONO = { hielo: 200, fuego: 18, tierra: 42 }, ILU3 = {};
function colorear(img, de, a) {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0);
  let D; try { D = q.getImageData(0, 0, c.width, c.height); } catch { return img; } const p = D.data, h0 = TONO[de], h1 = TONO[a];
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], v = p[i + 1], z = p[i + 2], mx = Math.max(r, v, z), mn = Math.min(r, v, z), d = mx - mn; if (d < 10) continue;
    const l = mx / 255, s = d / mx; let h = mx === r ? ((v - z) / d + 6) % 6 : mx === v ? (z - r) / d + 2 : (r - v) / d + 4; h *= 60;
    const lejos = Math.abs(((h - h0 + 540) % 360) - 180), w = lim((75 - lejos) / 30, 0, 1) * (de === 'hielo' ? lim((s - .05) / .1, 0, 1) * lim((l - .42) / .2, 0, 1) : lim((s - .22) / .25, 0, 1) * lim((l - .22) / .3, 0, 1)); if (!w) continue;      // el hielo es claro y casi sin color
    const s2 = Math.min(1, (de === 'hielo' ? s * 1.5 + .15 : s) * (a === 'tierra' ? .75 : 1)), hh = h1 + lim(((h - h0 + 540) % 360) - 180, -22, 22), C = l * s2, H = ((hh + 360) % 360) / 60, X = C * (1 - Math.abs(H % 2 - 1)), m = l - C, [R, G, B] = H < 1 ? [C, X, 0] : H < 2 ? [X, C, 0] : H < 3 ? [0, C, X] : H < 4 ? [0, X, C] : H < 5 ? [X, 0, C] : [C, 0, X];
    p[i] = r + (255 * (R + m) - r) * w; p[i + 1] = v + (255 * (G + m) - v) * w; p[i + 2] = z + (255 * (B + m) - z) * w;
  }
  q.putImageData(D, 0, 0); return c;
}
const iluEn = (f, img) => { const el = elementoDe(f); return el === casa0[f] ? img : ILU3[f + el] ??= colorear(img, casa0[f], el); };
{ const _ilu = iluCarta; iluCarta = f => { const i = _ilu(f); if (!i) return i; const c = iluEn(f, i); if (c !== i) { c.naturalWidth = c.width; c.naturalHeight = c.height; } return c; }; }
window.iluReescrita = im => { const f = im.dataset.ilu; if (!f || im.dataset.lista || elementoDe(f) === casa0[f]) return; im.dataset.lista = 1; const c = iluEn(f, im); if (c.toDataURL) im.src = c.src3 ??= c.toDataURL('image/jpeg', .9); };

/* ---------- Ataques nuevos de los bosses ---------- */
// Zonas de peligro activas, para el bot que mide
const PELIGRO3 = []; const peligra = (dur, mal) => { const q = { hasta: T + dur, mal }; PELIGRO3.push(q); while (PELIGRO3[0]?.hasta < T) PELIGRO3.shift(); return q; };
const golpe3 = (v, nom, e) => { const a = ATACA; ATACA = e; herir(v, nom); ATACA = a; };
const herido = e => e.hp < e.max * .5;
const NUEVOS = {
  // Ogchained se planta y hace girar la cadena larga. Se esquiva con voltereta o caminando pegado a él.
  cadena(e) {
    const brazos = herido(e) ? 2 : 1, s = Math.random() < .5 ? 1 : -1, a0 = hacia(e, P) + PI * (brazos === 1 ? .9 : .5), L = 560, avisa = 1.1, dur = 5.2, forma = e.forma; let t = 0, a = a0, dio = -9;
    e.planta3 = avisa + dur; cancelar(e); decir('La cadena empieza a girar');
    const brazo = i => a + i * PI, ang = (x, y, b, da = 0) => { const d = Math.hypot(x - e.x, y - e.y), k = Math.atan2(y - e.y, x - e.x); return d < L && d > 45 && difAng(b + da, k) < Math.atan2(24 + P.r * .5, d); };
    peligra(avisa + dur, (x, y) => t > avisa - .3 && Array.from({ length: brazos }, (_, i) => i).some(i => [0, .14, .28].some(q => ang(x, y, brazo(i), s * q))));
    EF.push({ capa: 1, get y() { return e.y + 1; }, act(dt) {
      if (e.muerto || e.forma !== forma) { e.planta3 = 0; return false; }
      t += dt; if (t > avisa) { a += s * dt * Math.min(1.05, (t - avisa) * 1.4); if (T - dio > 1.6 && !P.salto && P.hp > 0) for (let i = 0; i < brazos; i++) if (ang(P.x, P.y, brazo(i))) { if (P.inv <= 0) { dio = T; golpe3(TIER3.dano.cadena, 'Cadena que gira', e); } } }
      return t < avisa + dur;
    }, pinta() { const k = Math.min(1, t / avisa, (avisa + dur - t) / .4); for (let i = 0; i < brazos; i++) { const b = brazo(i), x = e.x + Math.cos(b) * L * k, y = e.y + Math.sin(b) * L * k; g.strokeStyle = `rgba(186,66,48,${.3 * k})`; g.lineWidth = 46; g.beginPath(); g.moveTo(e.x + Math.cos(b) * 40, e.y + Math.sin(b) * 40); g.lineTo(x, y); g.stroke(); eslabones(e.x, e.y - 34, x, y - 8, 10); if (t > avisa && Math.random() < .5) polvo(x, y, 1, 50); } } });
  },
  // Unsunny apaga la luz: solo tres claros quedan a salvo
  eclipse(e) {
    const veces = herido(e) ? 2 : 1, dur = 2.5; decir('Se va la luz: solo los claros están a salvo');
    for (let n = 0; n < veces; n++) luego(n * (dur + .5), () => {
      if (e.muerto) return; const b0 = azar(0, TAU), R = 92; let t = 0;
      const C = [0, 1, 2].map(i => { const b = b0 + i * TAU / 3 + azar(-.4, .4), l = [150, 250, 330][i]; return { x: lim(P.x + Math.cos(b) * l, 110, MW - 110), y: lim(P.y + Math.sin(b) * l * .85, 130, MH - 110) }; }), salvo = (x, y, m) => C.some(c => Math.hypot(x - c.x, y - c.y) < R - m);
      peligra(dur, (x, y) => !salvo(x, y, 16)).claros = C;
      EF.push({ capa: 0, act(dt) { if (e.muerto) return false; t += dt; if (t >= dur) { if (!salvo(P.x, P.y, 0)) golpe3(TIER3.dano.eclipse, 'Eclipse', e); sacudir(4); for (let i = 0; i < 14; i++) { const x = P.x + azar(-420, 420), y = P.y + azar(-300, 300); if (!salvo(x, y, -20)) raiz(x, y, azar(34, 60), .7); } return false; } return true; },
        pinta() { const k = t / dur; g.fillStyle = `rgba(10,8,16,${.62 * Math.min(1, k * 1.25)})`; g.beginPath(); g.rect(-200, -200, MW + 400, MH + 400); for (const c of C) { g.moveTo(c.x + R, c.y); g.arc(c.x, c.y, R, 0, TAU, true); } g.fill('evenodd');
          for (const c of C) { g.fillStyle = 'rgba(240,222,160,.16)'; g.strokeStyle = 'rgba(240,222,160,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(c.x, c.y, R, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(c.x, c.y, R - 8, -PI / 2, -PI / 2 + TAU * k); g.stroke(); } } });
    });
  },
  // Humud empuja una ola de barro que cruza la sala; se pasa por los huecos
  marea(e) {      // nace siempre a 660 px, aunque sea afuera de la sala: así demora lo mismo en llegar junto a la pared
    const veces = herido(e) ? 2 : 1, s0 = Math.random() < .5 ? 1 : -1; decir('Viene una ola de barro: hay huecos');
    for (let n = 0; n < veces; n++) luego(n * 1.9, () => {
      if (e.muerto) return; const s = n ? -s0 : s0, V = 300, an = 74, px = P.x, py = lim(P.y, 200, MH - 200), H = [azar(100, 170), -azar(170, 260)].map(o => py + o * (n ? -1 : 1)).map(y => lim(y, 120, MH - 90)); let x = px - s * 660, dio = false; const fin = px + s * 760, libre = (y, m) => H.some(h => Math.abs(y - h) < an - m);
      peligra(4.6, (qx, qy) => { const f = (qx - x) * s; return f > -30 && f < 330 && !libre(qy, 14); });
      const L = []; for (let y = 34; y < MH; y += 34) if (!libre(y, -8)) L.push([y, azar(0, 6), azar(.85, 1.2)]);
      EF.push({ capa: 0, act: () => !e.muerto && (fin - x) * s > 0, pinta() { for (const h of H) { g.fillStyle = 'rgba(240,222,160,.13)'; const a = lim(Math.min(x, fin), -80, MW + 80); g.fillRect(a, h - an, lim(Math.max(x, fin), -80, MW + 80) - a, an * 2); } if (x < -80 || x > MW + 80) return; g.fillStyle = 'rgba(60,40,72,.4)'; for (const [y, , k] of L) { g.beginPath(); g.ellipse(x - s * 60, y, 70 * k, 24, 0, 0, TAU); g.fill(); } } });
      EF.push({ capa: 2, act(dt) { x += s * V * dt; if (!dio && !P.salto && P.hp > 0 && P.inv <= 0 && Math.abs(P.x - x) < 24 + P.r * .5 && !libre(P.y, 0)) { dio = true; golpe3(TIER3.dano.marea, 'Ola de barro', e); helar(1, .55); } return !e.muerto && (fin - x) * s > 0; },
        pinta() { if (x < -80 || x > MW + 80) return; for (const [y, f, k] of L) { const h = (34 + 9 * Math.sin(T * 7 + f)) * k; g.fillStyle = MORA[0]; g.beginPath(); g.ellipse(x + 9 * Math.sin(f), y - h * .4, 36, h * .8, 0, 0, TAU); g.fill(); g.fillStyle = MORA[1]; g.beginPath(); g.ellipse(x + s * 4 + 9 * Math.sin(f), y - h * .55, 26, h * .58, 0, 0, TAU); g.fill(); g.fillStyle = MORA[2]; g.fillRect(Math.round(x + s * 6), Math.round(y - h), 6, 6); } } });
    });
  },
  // Goulem bota el techo de la cantera por casillas: primero unas, después las otras
  cantera(e) {
    const veces = herido(e) ? 3 : 2, C = 150, x0 = P.x - C / 2, y0 = P.y; decir('Cae el techo por partes');
    for (let n = 0; n < veces; n++) luego(n * 1.15, () => { if (e.muerto) return; for (let i = -3; i <= 4; i++) for (let j = -2; j <= 2; j++) { if ((i + j + 8) % 2 !== n % 2) continue; const x = x0 + i * C, y = y0 + j * C * .9; if (x < 40 || x > MW - 40 || y < 50 || y > MH - 40) continue; const D = 1.15 + azar(0, .08), g0 = azar(0, 6);
      avisar(SUELTO, { nom: 'Techo de la cantera', k: 'circulo', x, y, r: 70, dano: TIER3.dano.cantera, dur: D, fn(v) { ATACA = e; pega(v); polvo(x, y, 6, 130); for (let k = 0; k < 2; k++) pieza('tierra', x + azar(-34, 34), y + azar(-22, 22), azar(18, 30), .5); if (!i && !j) sacudir(5); } });
      vis(D, 2, p => { if (p < .55) return; const q = (p - .55) / .45; pintaRoca(x, y - 14 - 420 * (1 - q * q), 27, g0 + p * 5); }); } });
  },
  // Hollowguard llama a su antigua guardia: hileras de espadas que cruzan, primero de un lado y luego del otro
  filas(e) {
    const veces = herido(e) ? 3 : 2, b0 = azar(0, TAU); decir('La guardia antigua forma filas');
    for (let n = 0; n < veces; n++) luego(n * 1.05, () => { if (e.muerto) return; const b = b0 + n * PI / 2 + (n > 1 ? PI / 4 : 0), c = Math.cos(b), s = Math.sin(b), cx = P.x, cy = P.y, o0 = azar(-20, 20);
      for (let i = -4; i <= 4; i++) { const o = i * 104 + o0, x = cx - c * 430 - s * o, y = cy - s * 430 + c * o; avisar(SUELTO, { nom: 'Filas de la guardia', k: 'linea', x, y, a: b, len: 860, an: 34, dano: 0, dur: .95, fn: () => tiro(e, b, { nom: 'Filas de la guardia', x, y, forma: 'filo', v: 780, len: 860, r: 15, dano: TIER3.dano.filas }) });
        vis(.95, 1, p => { g.globalAlpha = .75 * Math.min(1, p * 4); if (SPR.espiritu) sprite('espiritu', 'walk', 0, Math.abs(c) > Math.abs(s) ? c > 0 ? 3 : 1 : s > 0 ? 2 : 0, x, y, 1.5); g.globalAlpha = 1; }, y); } });
  },
  // Magnus se refleja: una copia con otro elemento ataca desde un costado
  espejo(e) {
    const el = CICLO.filter(c => c !== e.el)[Math.random() < .5 ? 0 : 1], a = hacia(e, P) + (Math.random() < .5 ? 1 : -1) * 1.35, l = 290, dur = 8.5, cada = herido(e) ? 1.55 : 2.1; decir(`Un reflejo ${el === 'hielo' ? 'de hielo' : el === 'fuego' ? 'de fuego' : 'de tierra'} pelea por él`);
    const q = { t: 'magoViejo', d: { ...e.d, solo: false, nombre: 'Reflejo' }, reflejo: true, x: lim(P.x + Math.cos(a) * l, 90, MW - 90), y: lim(P.y + Math.sin(a) * l, 130, MH - 90), r: e.r, etapa: 0, hielo: 0, aturdido: 0, aire: 0, alto: 0, prep: 0, prepT: 1, cd: 0, mira: a + PI, hp: 1, max: 1 }; let t = 0, sig = .9;
    onda(el, q.x, q.y, 70, .5); const ops = { hielo: ['lanzas', 'cerco'], fuego: ['rafaga', 'meteoros'], tierra: ['puas', 'muro'] }[el]; let k = Math.floor(azar(0, 2));
    EF.push({ capa: 1, y: q.y, act(dt) { if (e.muerto) { q.muerto = true; return false; } t += dt; q.mira = hacia(q, P); if ((sig -= dt) <= 0 && t < dur - 1.4) { sig = cada; ATQ_MAGO[el][ops[k++ % 2]](q, q.mira); } if (t >= dur) { q.muerto = true; chispas(el, q.x, q.y - 30, 16, 120, 30); return false; } return true; },
      pinta() { const f = .62 * Math.min(1, t / .5, (dur - t) / .5), m = q.mira, fila = Math.abs(Math.cos(m)) > Math.abs(Math.sin(m)) ? Math.cos(m) > 0 ? 3 : 1 : Math.sin(m) > 0 ? 2 : 0, listo = sig < .5 || sig > cada - .5; sombra(q.x, q.y, 24); sprite('viejo_' + el, listo ? 'spellcast' : 'walk', listo ? 3 : 0, fila, q.x, q.y, e.d.esc ?? 1.9, undefined, f); } });
  }
};
const NUEVO_DE = { ogro: () => 'cadena', bosque: () => 'eclipse', unsunny: () => 'eclipse', humud: () => 'marea', goulem: () => 'cantera', armadura: () => 'filas', magoViejo: () => 'espejo', trifter: e => ({ ogro: 'cadena', unsunny: 'eclipse', humud: 'marea' })[e.forma] };
const ocupado = e => e.oculto || e.carrera || e.prep > 0 || e.golpe > 0 || e.ruge > 0 || e.exp > 0 || e.espiritu > 0 || e.arma || e.planta > 0 || e.tumba > 0 || e.arma2 > 0 || e.muda > 0 || e.clavado > 0 || e.rueda;
for (const k of Object.keys(JEFE)) {
  const _nace = JEFE[k].nace; JEFE[k].nace = function (e) {
    _nace.call(this, e); if (e.t !== k || !(RUN?.tier >= 3)) return;
    for (const c of ['hp', 'max', 'arm', 'armMax', 'fuerzaBrazo']) if (e[c]) e[c] *= TIER3.vidaJefe;
  };
  const _tick = JEFE[k].tick; JEFE[k].tick = function (e, dt, quieto) {
    if (e.t === k && RUN?.tier >= 3 && P.hp > 0) {
      e.cdN = (e.cdN ?? TIER3.primero) - dt;
      if (e.planta3 > 0) { e.planta3 -= dt; e.fijo = .1; e.anda = false; e.cd = Math.max(e.cd, .4); return true; }      // mientras gira la cadena no camina ni ataca
      if (e.cdN <= 0 && !quieto && !ocupado(e)) { const n = NUEVO_DE[k]?.(e); if (n) { e.cdN = herido(e) ? TIER3.cadaHerido : TIER3.cada; NUEVOS[n](e); e.cd = Math.max(e.cd, n === 'espejo' ? .8 : 1.4); } }
    }
    return _tick.call(this, e, dt, quieto);
  };
}

/* ---------- Modo dios ---------- */
if (TIER3.activo) $('dTier')?.append(new Option('3', '3'));
