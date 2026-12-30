// Placa de lectura bajo portales y altares: fondo oscuro y letra más grande
window.LATE = [];   // se dibuja encima de todo el mundo (vida del mago, placas)
function placa(a, b, x, y, ca, cb) { LATE.push(() => placa1(a, b, x, y, ca, cb)); }
function placa1(a, b, x, y, ca, cb) {
  g.save(); g.font = '800 19px Cinzel,serif'; const wa = g.measureText(a).width; g.font = '700 15px "Alegreya Sans",sans-serif'; const w = Math.max(wa, g.measureText(b).width) + 22, h = 48;
  g.fillStyle = 'rgba(12,10,7,.72)'; g.strokeStyle = 'rgba(200,170,110,.35)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x - w / 2, y - 18, w, h, 6); g.fill(); g.stroke(); g.restore();
  texto(a, x, y + 2, 22, ca); texto(b, x, y + 24, 15, cb);
}
/* Primera experiencia: el juego a pantalla completa en Aventura; el panel (Métricas, Sala, modo dios) detrás del botón Menú. Título sobre el pueblo antes del primer clic. */
(() => {
  let abierto = false; const B = document.body, bm = document.getElementById('bMenu');
  const ver = () => {
    const av = typeof modo !== 'undefined' && modo === 'aventura' && typeof PARTIDA !== 'undefined' && PARTIDA;
    const sin = !abierto || (!!av && !!PARTIDA.tut);
    if (B.classList.contains('sinpanel') !== sin) B.classList.toggle('sinpanel', sin);
    const t = typeof empezado !== 'undefined' && !empezado && !!av; if (B.classList.contains('titulo') !== t) B.classList.toggle('titulo', t);
    bm.hidden = !av || (typeof empezado !== 'undefined' && !empezado) || !!PARTIDA?.tut; bm.textContent = abierto ? 'Cerrar menú' : 'Menú';
  };
  // Menú del jugador: ventana corta (seguir, teclas, volver al campamento); lo técnico queda en "Opciones avanzadas"
  const M = document.createElement('div'); M.id = 'menuJ'; M.hidden = true; document.body.appendChild(M);
  let pausaPrevia = false;
  const cerrarM = (seguir = true) => { if (M.hidden) return; M.hidden = true; if (seguir && !pausaPrevia && typeof pausar === 'function' && !(typeof RUN !== 'undefined' && RUN && RUN.cerrada && false)) pausar(false); };
  const abrirM = () => {
    pausaPrevia = pausado; if (RUN) pausar(true);
    const lsg = k => { try { return localStorage.getItem(k); } catch { return null; } };
    const herr = /[?&]herramientas/.test(location.search) || lsg('mrHerramientas') === '1', resp = lsg('mrRespaldoPartida');
    M.innerHTML = `<section><h1>Pausa</h1>${RUN ? `<p class="sub">${esc2(RUNS[RUN.tema].nombre)} · sala ${RUN.sala}</p>` : ''}
      <button data-m="seguir">Continuar <small>(Esc)</small></button>${RUN ? '<button data-m="camp">Volver a la pieza</button>' : ''}<button data-m="teclas">Teclas de habilidades</button>
      <button data-m="pant">Pantalla completa</button><button class="suave" data-m="nueva">Partida nueva</button>${resp ? '<button class="suave" data-m="recup">Recuperar la partida anterior</button>' : ''}${herr ? '<button class="suave" data-m="adv">Herramientas</button>' : ''}</section>`;
    M.hidden = false;
  };
  const esc2 = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  M.addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b && e.target === M) return cerrarM(); if (!b) return; const a = b.dataset.m;
    if (a === 'seguir') cerrarM();
    else if (a === 'teclas') { M.hidden = true; abierto = true; ver(); document.querySelector('#tabs [data-t=tec]')?.click(); }
    else if (a === 'camp') { cerrarM(false); if (typeof RUN !== 'undefined' && RUN) { pausar(false); document.getElementById('bGrupo').click(); } }
    else if (a === 'adv') { M.hidden = true; abierto = true; ver(); }
    else if (a === 'recup') { if (b.dataset.sure) { try { const d = JSON.parse(localStorage.getItem('mrRespaldoPartida')); if (d?.tengo) { localStorage.setItem('mrRespaldoPartida', JSON.stringify(PARTIDA)); RUN = null; PARTIDA = d; guardarPartida(); ajustarUlti(); campamento(); } } catch { } M.hidden = true; pausar(false); } else { b.dataset.sure = 1; b.textContent = 'Seguro: reemplaza la partida actual. Pulse otra vez'; setTimeout(() => { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Recuperar la partida anterior'; } }, 4000); } }
    else if (a === 'pant') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => { }); }
    else if (a === 'nueva') { if (b.dataset.sure) { try { localStorage.setItem('mrRespaldoPartida', JSON.stringify(PARTIDA)); } catch { } M.hidden = true; pausaPrevia = false; document.getElementById('bNueva').click(); document.getElementById('bNueva').click(); if (typeof pausar === 'function') pausar(false); } else { b.dataset.sure = 1; b.textContent = 'Seguro: se borra todo. Pulse otra vez'; setTimeout(() => { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Partida nueva'; } }, 4000); } }
  });
  bm.addEventListener('click', e => { if (abierto) { abierto = false; ver(); return; } e.stopImmediatePropagation(); if (M.hidden) abrirM(); else cerrarM(); }, true);
  // Con la pausa abierta, Mayús+H deja a mano las herramientas (métricas, salas, «Probar el inicio»); queda recordado
  addEventListener('keydown', e => { if (!M.hidden && e.shiftKey && e.key.toLowerCase() === 'h') { try { localStorage.setItem('mrHerramientas', localStorage.getItem('mrHerramientas') === '1' ? '0' : '1'); } catch { } e.preventDefault(); e.stopImmediatePropagation(); const pp = pausaPrevia; abrirM(); pausaPrevia = pp; } }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !M.hidden) { e.preventDefault(); e.stopImmediatePropagation(); cerrarM(); } }, true);
  // Esc abre la pausa si nada más lo toma (libro, pantalla P, diálogo, cartas, fin de run, tutorial)
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || !M.hidden || abierto) return;
    const av = typeof modo !== 'undefined' && modo === 'aventura' && typeof PARTIDA !== 'undefined' && PARTIDA && typeof empezado !== 'undefined' && empezado;
    const ocupado = !document.getElementById('libro').hidden || !document.getElementById('pmago').hidden || !document.getElementById('finRun')?.hidden || (typeof DLG !== 'undefined' && DLG) || (typeof CARTA !== 'undefined' && CARTA);
    if (!av || ocupado) return; e.preventDefault(); e.stopImmediatePropagation(); abrirM();
  }, true);
  // Esc cierra el panel Menú si está abierto (antes de que lo tome la pausa)
  addEventListener('keydown', e => { if (e.key === 'Escape' && abierto && !bm.hidden && document.getElementById('libro').hidden && document.getElementById('pmago').hidden) { e.preventDefault(); e.stopImmediatePropagation(); abierto = false; ver(); } }, true);
  setInterval(ver, 200); ver();
})();

// Fondo de las páginas: el pueblo de noche (el mismo del título), oscurecido
const FONDO = new Image(); FONDO.src = 'titulo.jpg';
function fondoPueblo() { g.fillStyle = '#0b0906'; g.fillRect(0, 0, VW, VH); if (FONDO.complete && FONDO.naturalWidth) { const r = Math.max(VW / FONDO.naturalWidth, VH / FONDO.naturalHeight), w = FONDO.naturalWidth * r, h = FONDO.naturalHeight * r; g.drawImage(FONDO, (VW - w) / 2, (VH - h) / 2, w, h); } g.fillStyle = 'rgba(8,6,4,.78)'; g.fillRect(0, 0, VW, VH); }

// Final de run: pantalla propia con el resultado, el premio y el daño por habilidad
(() => {
  const F = document.createElement('div'); F.id = 'finRun'; F.hidden = true; document.body.appendChild(F);
  const mil = n => Math.round(n).toLocaleString('es-CL'), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let visto = null;
  function mostrar(A) {
    A.t = 1e9; const r = A.r, gana = r.fin === 'completó', cae = r.fin === 'cayó', cls = gana ? 'gana' : cae ? 'cae' : 'sale';
    const titulo = gana ? 'Victoria' : cae ? 'Derrota' : 'Incursión abandonada';
    const quien = gana ? (r.boss ? `Venció a ${esc(ENEMIGOS[r.boss]?.nombre ?? r.boss)}` : 'Jefe vencido') : cae ? (r.mato ? `Lo mató ${esc(r.mato)}` : 'El mago cayó') : 'Volvió a la pieza';
    const hab = (r.habs ?? []).map(([k, lanz, golpes, dano]) => ({ k, lanz, dano })).sort((a, b) => b.dano - a.dano).slice(0, 8), tot = (r.habs ?? []).reduce((a, h) => a + h[3], 0);
    const filas = hab.map(h => { const [n, e] = nombreClave(h.k), pc = 100 * h.dano / Math.max(1, tot); return `<tr><td>${esc(n)}<small style="width:${pc}%;background:rgb(${ELEMENTOS[e]?.base ?? '200,180,120'})"></small></td><td>${h.lanz || '–'}</td><td>${mil(h.dano)}</td><td>${Math.round(pc)} %</td></tr>`; }).join('');
    const notas = (A.notas ?? []).map(n => `<p class="nota${/^Moneda/.test(n) ? ' moneda' : ''}">${esc(n)}</p>`).join('');
    const cif = [[r.monedas, '+', r.monedas === 1 ? 'moneda' : 'monedas'], [r.xp, '+', 'experiencia'], [r.bajas, '', r.bajas === 1 ? 'baja' : 'bajas']].filter(c => c[0] > 0).map(c => `<div><b>${c[1]}${mil(c[0])}</b><span>${c[2]}</span></div>`);
    if (cif.length && r.pj) cif.push(`<div><b>${r.pj}</b><span>nivel</span></div>`);
    const cifras = cif.length ? `<div class="cifras">${cif.join('')}</div>` : '';
    if (!gana && !cif.length && !filas && !notas && !r.jefe) { A.t = 0.01; AVISO = null; return; }
    F.innerHTML = `<section class="fr ${cls}"><h1>${titulo}</h1><p class="rift">${esc(r.tema ?? 'Incursión')}${r.tier ? ` · dificultad ${r.tier}` : ''} · sala ${r.sala}${r.de ? ` de ${r.de}` : ''} · ${r.seg} s</p><p class="quien">${quien}</p>${cae && window.lineaJefe?.(r) ? `<p class="quien jefeQ">${lineaJefe(r)}</p>` : ''}
      ${cifras}
      ${notas}${filas ? `<div class="detF" hidden><table class="tabF"><tr><th>Habilidad</th><th>Usos</th><th>Daño</th><th>%</th></tr>${filas}</table></div>` : ''}
      ${filas ? '<button class="suave" data-fr="det">Ver detalle de la incursión</button>' : ''}<button data-fr="1">${gana ? 'Seguir' : 'Volver a la pieza'} <small>(Enter)</small></button></section>`;
    F.hidden = false;
  }
  const cerrar = () => { if (!F.hidden) { F.hidden = true; AVISO = null; } };
  setInterval(() => {
    const ok = typeof AVISO !== 'undefined' && AVISO && AVISO.r && !RUN && !CARTA && modo === 'aventura' && grupo === 'campamento' && !(typeof TUTC !== 'undefined' && TUTC);
    if (ok && visto !== AVISO) { visto = AVISO; mostrar(AVISO); } else if (!ok && !F.hidden && !AVISO) F.hidden = true;
  }, 150);
  F.addEventListener('click', e => { const b = e.target.closest('[data-fr]'); if (!b) return; if (b.dataset.fr === 'det') { const d = F.querySelector('.detF'); d.hidden = !d.hidden; b.textContent = d.hidden ? 'Ver detalle de la incursión' : 'Ocultar detalle'; return; } cerrar(); });
  addEventListener('keydown', e => { if (!F.hidden && ['Enter', 'e', ' ', 'Escape'].includes(e.key.toLowerCase() === 'e' ? 'e' : e.key)) { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } }, true);
})();

/* ---------- Entrada del boss: su nombre, 1,5 s, se salta con cualquier tecla o clic; no pausa nada ---------- */
(() => {
  let ref = null, t0 = 0, salto = false;
  const salta = () => { salto = true; };
  addEventListener('keydown', salta); addEventListener('mousedown', salta);
  const _hud = hud;
  hud = function () {
    _hud();
    const u = modo === 'aventura' && RUN && !RUN.cerrada && RUN.sala > salasRun() && !(typeof TUTC !== 'undefined' && TUTC) ? RUN.tema + '|' + RUN.sala : null;
    if (u !== ref) { ref = u; t0 = performance.now(); salto = false; }
    if (!u || salto) return;
    const s = (performance.now() - t0) / 1500; if (s >= 1) return;
    const a = Math.min(1, s * 6, (1 - s) * 4), nombre = ENEMIGOS[RUNS[RUN.tema].boss]?.nombre; if (!nombre) return;
    g.save(); g.globalAlpha = a * .95; texto(nombre, VW / 2, VH * .3, 56, '#f3dca0'); g.globalAlpha = a * .75; texto(RUNS[RUN.tema].nombre, VW / 2, VH * .3 + 36, 18, '#d8c8a0'); g.restore();
  };
})();

/* ---------- Objetivo del momento: una línea en el pueblo que dice qué sigue ---------- */
(() => {
  let OBJ = null; const D = document.createElement('div'); D.id = 'objetivo'; D.hidden = true; document.body.appendChild(D);
  function siguiente() {
    const A = PARTIDA, nom = t => ENEMIGOS[RUNS[t].boss].nombre;
    const ir = t => { OBJ = t === 'buho' ? BUHO : PORTALES.find(O => O.tema === t) ?? PORTALES.find(O => O.entrada === 'rift' || O.entrada === 'bajar') ?? null; };
    OBJ = null;
    if (typeof guiaObj === 'function') { const r = guiaObj(); if (r) return r[0] === 'libro' ? (OBJ = COFRE, [r[1], r[2]]) : (ir(r[0]), [r[1], r[2]]); }
    if (!A.equipo.some(Boolean)) return ir('buho'), ['Pergamino', `Pedir la primera página (${AVENTURA.precioCofre} monedas)`];
    if (A.equipo.filter(Boolean).length < 2 && A.monedas >= AVENTURA.precioCofre && (A.runs?.length || !A.tut)) return ir('buho'), ['Pergamino', `Pedir otra página (${AVENTURA.precioCofre} monedas)`];
    if ((A.moneda ?? []).length) return ir('buho'), ['Pergamino', `Entregar la moneda de ${nom(A.moneda[0].split('|')[0])}`];
    if ((A.ultiFichas | 0) > 0) return ['Pantalla del mago (P)', `Elegir una ulti (${A.ultiFichas} por abrir)`];
    const L = puntosLibres(); if (L > 0 && (A.runs?.length || !A.tut)) return ['Pantalla del mago (P)', `${L} ${L === 1 ? 'punto' : 'puntos'} por repartir`];
    const alt = Object.keys(RUNS).find(k => !abierto(k) && tieneObjeto(k)); if (alt && !Object.keys(RUNS).some(k => abierto(k) && !A.vencidos[k])) return ir(alt), [RUNS[alt].nombre, `Poner ${OBJETOS[alt].n} en el altar`];
    const enc = window.encargo?.(); if (enc?.listo) return ir('buho'), ['Pergamino', `Cobrar la misión: ${enc.premio} monedas`];
    const t = Object.keys(RUNS).find(k => abierto(k) && !A.vencidos[k]); if (t) return ir(t), [RUNS[t].nombre, `Vencer a ${nom(t)}`];
    const c = Object.keys(RUNS).find(k => !abierto(k)); if (c) return ir(c), [RUNS[c].nombre, porQueCerrado(c)];
    if (enc) { if (enc.tema) ir(enc.tema); return ['Misión de Pergamino', enc.b > 1 ? `${enc.t} (${enc.a} de ${enc.b})` : enc.t]; }
    return OBJ = COFRE, ['Libro del atril', 'Subir de rango las habilidades'];
  }
  let ult = '';
  // Justo encima de cada cosa: búho, atril, arcos de tier 2 (más altos) y altares de tier 1
  const altoFlecha = () => OBJ === BUHO ? 135 : OBJ === COFRE ? 115 : typeof arco2 === 'function' && arco2(OBJ.tema) ? 150 : 124;
  // Flecha en el mapa hacia el objetivo: sobre el sitio si se ve, en el borde de la pantalla si no
  const _h2 = hud;
  // Ficha del rift: al estar junto a un portal abierto muestra boss, tier, dificultad y premio de un vistazo
  function tarjetaRift() {
    if (typeof PORTALES === 'undefined' || RUN || CARTA || AVISO || modo !== 'aventura' || grupo !== 'campamento') return;
    const O = portalCerca(); if (!O || !O.tema || !abierto(O.tema) || faltanCofres()) return;
    const t = O.tema, R = RUNS[t], tier = tierDe(t), z = lejania(), cx = (O.x - cam.x) * z, cy = (O.y - cam.y) * z + 102 * z;
    const dif = Math.min(5, (tier >= 3 ? 5 : tier >= 2 ? 4 : 2) + (t === 'cruce' ? 1 : 0)), clave = `${t}|${tier}`, primera = !(PARTIDA.mon ?? {})[clave] && !((PARTIDA.vencidos[t] ?? 0) > 0 && tier === R.tier);
    const [lo, hi] = tier >= 3 && typeof TIER3 !== 'undefined' ? TIER3.oro : tier >= 2 ? [50, 125] : [25, 75], vec = PARTIDA.vencidos[t] ?? 0;
    const premio = primera ? `Primera victoria: moneda de ${ENEMIGOS[R.boss].nombre}` : `Oro ${lo} a ${hi} por victoria`;
    const w = 270, h = 138, x = Math.max(w / 2 + 8, Math.min(VW - w / 2 - 8, cx)), y = Math.min(VH - h - 90, cy);
    g.save(); g.fillStyle = 'rgba(14,11,8,.9)'; g.strokeStyle = 'rgba(240,212,138,.75)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 9); g.fill(); g.stroke();
    texto(ENEMIGOS[R.boss].nombre, x, y + 24, 22, '#f0d48a'); texto(`${R.nombre} · dificultad ${tier}`, x, y + 44, 14, '#cfc6b2');
    texto('Dificultad', x - 92, y + 68, 14, '#cfc6b2', 'left'); for (let i = 0; i < 5; i++) { g.fillStyle = i < dif ? '#d9694a' : 'rgba(255,255,255,.14)'; g.fillRect(x - 20 + i * 24, y + 60, 19, 13); }
    texto(premio, x, y + 92, 14, primera ? '#f0d48a' : '#ece5d6'); texto(vec ? `Vencido ${vec} ${vec === 1 ? 'vez' : 'veces'}` : 'Sin victorias todavía', x, y + 110, 13, '#a89f8c');
    texto(typeof hayTier3 === 'function' && hayTier3() ? `E · Entrar     T · Cambiar a dificultad ${tier >= 3 ? 2 : 3}` : 'E · Entrar', x, y + 129, 13, '#ece5d6'); g.restore(); return O;
  }
  hud = function () {
    if (RUN || TUT || (typeof FIN !== 'undefined' && FIN) || PARTIDA?.finalPend) D.hidden = true;      // al entrar a un rift se va en el mismo cuadro
    _h2();
    const ficha = tarjetaRift();
    if (D.hidden || !OBJ || ficha === OBJ) return;   // con la ficha del portal abierta la flecha sobra
    const z = lejania(), x = (OBJ.x - cam.x) * z, y = (OBJ.y - cam.y) * z, m = 46, bote = Math.sin(performance.now() / 260) * 6;
    g.save(); g.fillStyle = '#f0d48a'; g.strokeStyle = '#1a120a'; g.lineWidth = 4; g.lineJoin = 'round';
    if (x > m && x < VW - m && y > m && y < VH - m) { g.translate(x, Math.max(48, y - altoFlecha()) + bote); g.beginPath(); g.moveTo(-16, -14); g.lineTo(16, -14); g.lineTo(0, 16); g.closePath(); }
    else { const cx = VW / 2, cy = VH / 2, a = Math.atan2(y - cy, x - cx), k = Math.min((VW / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (VH / 2 - m - 40) / Math.abs(Math.sin(a) || 1e-6)); g.translate(cx + Math.cos(a) * k, cy + Math.sin(a) * k); g.rotate(a + PI / 2 + 0); g.translate(0, bote * .5); g.beginPath(); g.moveTo(0, -20); g.lineTo(18, 14); g.lineTo(0, 6); g.lineTo(-18, 14); g.closePath(); }
    g.stroke(); g.fill(); g.restore();
  };
  setInterval(() => {
    const ok = typeof PARTIDA !== 'undefined' && PARTIDA && modo === 'aventura' && grupo === 'campamento' && !RUN && !CARTA && !AVISO && !(typeof FIN !== 'undefined' && FIN) && !PARTIDA.finalPend && (!PARTIDA.tut || PARTIDA.tut === 'camp') && !(TUTC && TUTC.t < T_LINEA * TUTC.lineas.length) && typeof empezado !== 'undefined' && empezado
      && document.getElementById('libro').hidden && document.getElementById('pmago').hidden && !document.getElementById('titulo')?.offsetParent && document.body.classList.contains('sinpanel');
    D.hidden = !ok; if (!ok) return;
    let r; try { r = siguiente(); } catch (e) { D.hidden = true; return; }
    const tecla = /Pantalla del mago/.test(r[1]) ? 'Tecla P' : OBJ === BUHO ? 'E junto a Pergamino' : OBJ === COFRE ? 'E junto al atril' : /Poner/.test(r[1]) ? 'E junto al altar' : OBJ ? 'E junto al portal' : '';
    const h = `<small>Objetivo · ${r[0]}</small><b>${r[1]}</b>${tecla ? `<em>${tecla}</em>` : ''}`; if (h !== ult) { ult = h; D.innerHTML = h; }
  }, 400);
})();
