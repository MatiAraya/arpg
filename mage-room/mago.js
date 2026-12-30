'use strict';
/* Pantalla del mago (tecla P): nivel, vida y las tres ramas de puntos.
   En el pueblo los puntos se reparten aquí; dentro de una run solo se ven (y el juego queda en pausa). */
(() => {
  const M2 = document.getElementById('pmago'); if (!M2) return;
  const ramas = () => htmlRamas2();
  const puedeAbrir = () => typeof modo !== 'undefined' && modo === 'aventura' && PARTIDA && !CARTA && !TUT && !AVISO && document.getElementById('libro').hidden && P.hp > 0;
  const ESTILO = { foco: '224,150,60', maestria: '120,170,220', sobrecarga: '200,90,150' };
  // Qué es cada rama, de un vistazo, y qué hace cada punto (para mostrar el antes y el después)
  const RAMA = {
    foco:       { estilo: 'Insistir en un elemento', lema: 'Repetir el mismo elemento', unidad: 2,   sufijo: 'de daño por paso de la racha', nodos: { 2: 'Racha flexible', 5: 'Lanzamiento potenciado', 10: 'Potenciado doble' } },
    maestria:   { estilo: 'Alternar elementos',      lema: 'Cambiar de elemento',       unidad: 6,   sufijo: 'de daño por cada cambio',       nodos: { 2: 'Pulso de tres colores', 5: 'Carga extra', 10: 'Pulso doble' } },
    sobrecarga: { estilo: 'Acumular y explotar',     lema: 'Cargar y estallar',         unidad: .4,  sufijo: 'de daño por carga del enemigo', nodos: { 2: 'Explosión a las 7 cargas', 5: 'Explosión al morir', 10: 'Cargas en cadena' } }
  };
  const GLIFO = {
    foco: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="20" r="9" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="20" r="3.5" fill="currentColor"/></svg>',
    maestria: '<svg viewBox="0 0 40 40"><path d="M6 14h24M24 7l7 7-7 7M34 27H10M16 20l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sobrecarga: '<svg viewBox="0 0 40 40"><path d="M20 3l4 11 11-4-7 10 10 5-11 3 3 11-10-7-10 7 3-11-11-3 10-5-7-10 11 4z" fill="currentColor"/></svg>'
  };
  const pct = n => (Math.round(n * 10) / 10).toLocaleString('es-CL');
  let sel = {};   // nodo elegido por rama: aquí o al pasar el mouse
  function htmlRamas2() {
    const L = puntosLibres(), enRun = !!RUN;
    return Object.entries(STATS).map(([k, S]) => {
      const R = RAMA[k], v = PARTIDA.stats[k], puede = L > 0 && v < PERSONAJE.maxStat && !enRun, quita = v > 0 && !enRun;
      const sigN = PERSONAJE.nodos.find(n => v < n), sig = sigN ?? PERSONAJE.nodos[2], ver = sel[k] ?? sig;
      const ahora = `+${pct(R.unidad * v)} %`, despues = v < PERSONAJE.maxStat ? `+${pct(R.unidad * (v + 1))} %` : null;
      const camino = PERSONAJE.nodos.map(n => `<button class="nI${v >= n ? ' on' : ''}${ver === n ? ' ver' : ''}" data-nodo="${k},${n}" aria-label="${R.nodos[n]}"><span class="ic">${GLIFO[k]}</span><span class="num">${n}</span><span class="tit">${R.nodos[n]}</span></button>`).join('');
      return `<article class="rama" style="--r:${ESTILO[k]}" data-k="${k}"><header><span class="gl">${GLIFO[k]}</span><div><h3>${S.nombre}</h3><p class="estilo">${R.estilo}</p></div></header>
        <div class="mas"><button data-m="${k},-1"${quita ? '' : ' disabled'} aria-label="Quitar punto">−</button><output>${v}<small> / ${PERSONAJE.maxStat}</small></output><button data-m="${k},1"${puede ? '' : ' disabled'} aria-label="Poner punto">+</button></div>
        <p class="antes"><span>${ahora}</span>${despues ? `<i>→</i><span class="sube">${despues}</span>` : ''}<small>${R.sufijo}</small></p>
        <div class="prog"><div class="segs">${Array.from({ length: PERSONAJE.maxStat }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}${PERSONAJE.nodos.map(n => `<span class="mk${v >= n ? ' on' : ''}${n === PERSONAJE.maxStat ? ' fin' : ''}" style="left:${100 * n / PERSONAJE.maxStat}%">${n}</span>`).join('')}</div>
          <p class="falta">${sigN ? `Faltan ${sigN - v} ${sigN - v === 1 ? 'punto' : 'puntos'} para ${R.nodos[sigN]}` : 'Rama completa'}</p></div>
        <div class="nodosB">${PERSONAJE.nodos.map(n => `<div class="nB${v >= n ? ' on' : ''}"><span class="num">${n}</span><div><b>${R.nodos[n]} ${v >= n ? '<small>· activo</small>' : ''}</b><span>${S[n]}</span></div></div>`).join('')}</div></article>`;
    }).join('');
  }
  /* ---------- Ventana de la ulti ---------- */
  let verU = false;
  // Las piezas del juego dibujan en su propio lienzo (g); aquí se repiten sobre uno chico
  // El texto se guarda al cargar: nuevas.js envuelve pintaPieza después y esa versión no se puede copiar así
  const PIEZAS = [sprite, pintaPieza, pintaBola].join('\n'), pincel = q => new Function('g', `${PIEZAS} return { sprite, pintaPieza, pintaBola };`)(q);
  function pintaIconoU(c) { c.width = c.height = 48; pincel(c.getContext('2d')).pintaBola(c.dataset.ui, 24, 24, c.dataset.ui === 'fuego' ? 13 : 17, .4); }
  function pintaEscena(c) {
    const el = c.dataset.ue, W = c.width = 300, H = c.height = 170, q = c.getContext('2d'), D = pincel(q), x = W / 2, y = 138; q.imageSmoothingEnabled = false;
    const f = q.createRadialGradient(x, y - 40, 10, x, y - 40, 150); f.addColorStop(0, rgba(el, 'base', .45)); f.addColorStop(1, rgba(el, 'osc', .12)); q.fillStyle = f; q.fillRect(0, 0, W, H);
    q.strokeStyle = rgba(el, 'base', .9); q.lineWidth = 3; q.beginPath(); q.ellipse(x, y, 62, 22, 0, 0, TAU); q.stroke();
    for (const [dx, dy, h] of [[-84, -14, 46], [84, -14, 50], [-52, -24, 34], [54, -26, 36]]) D.pintaPieza(el, x + dx, y + dy, h, 1, dx);
    D.sprite('mago_' + el, 'spellcast', 4, 2, x, y + 4, 1.9);
    if (el === 'tierra') { q.strokeStyle = rgba(el, 'luz', .9); q.fillStyle = rgba(el, 'base', .2); q.lineWidth = 4; q.beginPath(); q.ellipse(x, y - 46, 46, 62, 0, 0, TAU); q.fill(); q.stroke(); }
    for (const [dx, dy, h] of [[-110, 14, 34], [-66, 20, 28], [68, 20, 30], [112, 14, 36]]) D.pintaPieza(el, x + dx, y + dy, h, 1, dx);
  }
  function ventanaU() {
    const enRun = !!RUN, A = AVENTURA, fi = PARTIDA.ultiFichas | 0, AB = ultisAb();
    const cartas = Object.entries(ELEMENTOS).map(([m, E]) => { const n = cuantas(m), abierta = !!AB[m], sel = m === PARTIDA.ulti && abierta;
      const motivo = !abierta ? (fi > 0 && !enRun ? (n ? 'Hay una ulti por abrir: esta se puede elegir.' : `Falta equipar una habilidad de ${E.nombre.toLowerCase()} para abrir esta.`) : 'Sellada. Pergamino la abre con la moneda de un jefe de dificultad 1.') : !n ? `Falta equipar una habilidad de ${E.nombre.toLowerCase()} para usarla: la ulti dura más con cada una.` : enRun && !sel ? 'Se elige en la pieza.' : '';
      const boton = !abierta ? `<button data-uo="${m}"${fi > 0 && !enRun && n ? '' : ' disabled'}>${fi > 0 ? 'Abrir esta ulti' : 'Sellada'}</button>` : `<button data-u="${m}"${n && !enRun && !sel ? '' : ' disabled'}>${sel ? 'Elegida' : 'Elegir'}</button>`;
      return `<article class="ult${sel ? ' on' : ''}${abierta && n ? '' : ' off'}" style="--r:${E.base}"><canvas class="escena" data-ue="${m}"></canvas><h3>${E.nombre}</h3><p class="txt">${E.ulti.replace(/^8 s: (.)/, (_, c) => c.toUpperCase())}</p>
        <p class="cif"><span>${abierta && n ? `Dura ${A.ultiBase + A.ultiPorHabilidad * n} s` : abierta ? 'Sin habilidades equipadas' : 'Sellada'}</span><span>Cooldown ${Math.round(REGLAS.ultiCd)} s</span></p><p class="mini">${A.ultiBase} s, más ${A.ultiPorHabilidad} s por cada habilidad de ${E.nombre.toLowerCase()} equipada (${n}).</p>
        <p class="motivo">${motivo}</p>${boton}</article>`; }).join('');
    return `<div class="veloU" data-velo="1"><section class="ventU" role="dialog" aria-label="Ulti"><header><h2>Ulti (${nombreTecla('ulti')})</h2>${fi > 0 ? `<span class="fi">${fi === 1 ? '1 ulti por abrir' : `${fi} ultis por abrir`}: elegir una</span>` : ''}<button class="x" data-m="cierraU" aria-label="Cerrar">✕</button></header><div class="ultisM">${cartas}</div></section></div>`;
  }
  const botonU = () => { const el = PARTIDA.ulti, hay = PARTIDA.equipo.some(Boolean), ok = tieneUlti(); return `<button class="botU" data-m="abreU" style="--r:${ELEMENTOS[el].base}"><canvas data-ui="${el}"${ok ? '' : ' class="sello"'}></canvas><span><small>Ulti (${nombreTecla('ulti')})</small><strong>${!ok ? 'Sellada' : hay ? ELEMENTOS[el].nombre : 'Ninguna'}</strong></span></button>`; };
  function pintaM() {
    const I = infoNivel(), L = puntosLibres(), gast = puntosTotales(I.n) - L, enRun = !!RUN, el = PARTIDA.ulti, E = ELEMENTOS[el], ok = tieneUlti();
    M2.innerHTML = `<div class="cabM"><h2>Mago</h2><span class="aviso">${enRun ? 'En la incursión solo se ven los puntos. Se reparten en la pieza.' : L ? 'Cada rama es un estilo de juego. Los puntos se reparten en la pieza.' : ''}</span><button class="x" data-m="cierra" aria-label="Cerrar">✕</button></div>
      <div class="cuerpoM"><aside class="izqM"><div class="retrato${ok ? '' : ' apagado'}" style="--r:${E.base}"><span class="figM"><img src="${PARTIDA?.atuendo < 3 ? `retrato/a${PARTIDA.atuendo | 0}.png` : 'retrato/mago.png'}" alt="El mago">${ok && !(PARTIDA?.atuendo < 3) ? `<img class="cristal" src="retrato/cristal_${el}.png" alt="">` : ''}</span></div>
        <div class="datosM"><strong>Nivel ${I.n}</strong><div class="barra"><i style="width:${100 * I.frac}%"></i></div><small>${I.pide ? `${I.tiene} / ${I.pide} de experiencia` : 'Nivel máximo'}</small>
          <p><b>Vida ${vidaMaxima()}</b><small>${I.pide ? `+${PERSONAJE.vidaNivel} por nivel` : ''}</small></p>
          ${typeof prendasPuestas === 'function' && prendasPuestas().length ? `<p><b>Prendas</b>${prendasPuestas().map(p => `<small>${p.svg ?? p.i} ${p.n}: ${p.e}</small>`).join('')}</p>` : ''}
          <p class="pl ${L ? 'hay' : ''}"><b>${L} ${L === 1 ? 'punto' : 'puntos'}</b><small>por repartir</small></p></div>
        <button class="ultiG" data-m="abreU" style="--r:${E.base}"><span class="u1">Ulti (${nombreTecla('ulti')}) · ${E.nombre}</span><span class="u3">${E.ulti.replace(/^8 s: (.)/, (_, c) => c.toUpperCase())}</span><span class="u2">${ok ? 'Elegida. Tocar para cambiarla' : 'Sellada. ' + comoUlti()}</span></button></aside>
        <div class="ramasM">${ramas()}</div></div>
      <div class="pieM"><button class="suave" data-m="respec"${enRun || !gast ? ' disabled' : ''}>Devolver todos los puntos (gratis)</button><button class="suave" data-m="runs">Mis incursiones</button><small>P o Esc: cerrar</small></div>${verU ? ventanaU() : ''}`;
    M2.querySelectorAll('canvas[data-ui]').forEach(pintaIconoU); M2.querySelectorAll('canvas[data-ue]').forEach(pintaEscena);
  }
  let reanuda = false;
  function abrir() {
    if (!M2.hidden || !puedeAbrir()) return; verU = false; reanuda = typeof pausado !== 'undefined' && !pausado; pintaM(); M2.hidden = false; document.documentElement.classList.add('libroAbierto'); pausar(true);
  }
  function cerrar() { if (M2.hidden) return; M2.hidden = true; document.documentElement.classList.remove('libroAbierto'); if (reanuda) pausar(false); }
  window.abrirMago = abrir; window.cerrarMago = cerrar;
  window.abrirMagoUlti = () => { if (!M2.hidden) return; abrir(); if (!M2.hidden) { verU = true; pintaM(); } };
  const verNodo = (b, fijar) => { const [k, n] = b.dataset.nodo.split(','); sel[k] = +n; const r = b.closest('.rama'), S = STATS[k], v = PARTIDA.stats[k];
    r.querySelector('.detalle').innerHTML = `<b>${RAMA[k].nodos[n]}${v >= n ? ' · activo' : ` · con ${n} puntos`}</b><span>${S[n]}</span>`; r.querySelectorAll('.nI').forEach(x => x.classList.toggle('ver', x === b)); };
  M2.addEventListener('mouseover', ev => { const b = ev.target.closest('[data-nodo]'); if (b) verNodo(b); });
  M2.addEventListener('click', ev => {
    const nb = ev.target.closest('[data-nodo]'); if (nb) return verNodo(nb, true);
    if (ev.target.dataset.velo) { verU = false; return pintaM(); }
    const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.m === 'cierra') return cerrar();
    if (d.m === 'runs') { cerrar(); return window.abrirLibro('runs'); }
    if (d.m === 'abreU' || d.m === 'cierraU') verU = d.m === 'abreU';
    else if (d.m === 'respec') { if (!RUN) { PARTIDA.stats = STATS_CERO(); statsCambiados(); } }
    else if (d.m) { const [k, n] = d.m.split(','); ponerPunto(k, +n); }
    else if (d.uo) { if (!RUN && (PARTIDA.ultiFichas | 0) > 0 && cuantas(d.uo) && !ultisAb()[d.uo]) { ultisAb()[d.uo] = true; PARTIDA.ultiFichas--; PARTIDA.ulti = d.uo; ajustarUlti(); limpiarJugador(); guardarPartida(); verU = false; } }
    else if (d.u) { if (!RUN) { PARTIDA.ulti = d.u; ajustarUlti(); limpiarJugador(); guardarPartida(); } }
    pintaM();
  });
  addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase(), t = ev.target;
    if (t && /^(input|textarea|select)$/i.test(t.tagName)) return;
    if (!M2.hidden) { if (k === 'p' || k === 'escape') { ev.stopImmediatePropagation(); ev.preventDefault(); if (ev.repeat) return; if (verU) { verU = false; pintaM(); } else cerrar(); } return; }
    if (k === 'p' && puedeAbrir()) { ev.stopImmediatePropagation(); ev.preventDefault(); if (!ev.repeat) abrir(); }
  }, true);
})();
