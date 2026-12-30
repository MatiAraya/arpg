'use strict';
/* La librería de Pergamino (celular).
   Pergamino es un búho avaro que cuida los libros de los magos antiguos y cobra por cada página.
   Este libro, a pantalla completa, reemplaza el panel de habilidades y personaje: tres partes por elemento (con las páginas por descubrir a la vista),
   el mago y el bestiario. Pagarle una página abre la apertura de siempre (abrirCofre). Nada de esto cambia las reglas del juego ni la partida guardada. */
(() => {
  const L = document.getElementById('libro'); if (!L) return;
  const raiz = document.documentElement, ES = ['hielo', 'fuego', 'tierra'];
  const LB = { vista: 'menu', sec: 'hielo', sel: null, run: 0, flash: null, filtro: 'todas', pag: 0, dir: 0, frase: '' };
  const SEC = [['hielo', 'Hielo'], ['fuego', 'Fuego'], ['tierra', 'Tierra']];   // el bestiario vive en el cuaderno de Magnus (pieza)
  const FRASES = ['Mirar es gratis. Mentira, no es.', 'Las páginas no se regalan.', 'No toque con esos dedos, que se manchan.', 'Yo no pongo las reglas. Solo las cobro.', 'Cada hoja cuesta. Cada hoja.'];
  let primera = true;

  /* ---------- Dibujo ---------- */
  // El dibujo de cada habilidad ya existe en el juego (icono); aquí se pinta en una casilla chica
  const iconoEn = ctx => new Function('g', 'return ' + icono.toString())(ctx);
  function pintaIcono(c) {
    const f = c.dataset.ic, tam = +c.dataset.t || 56, ap = c.dataset.ap === '1', el = FORMAS[f].casa; c.width = c.height = tam; const q = c.getContext('2d');
    if (c.dataset.bare) { q.scale(tam / 48, tam / 48); iconoEn(q)(f, 24, 24, el); return; }
    q.fillStyle = rgba(el, 'osc', ap ? .22 : .6); q.beginPath(); q.arc(tam / 2, tam / 2, tam / 2 - 1.5, 0, TAU); q.fill(); q.strokeStyle = rgba(el, 'base', ap ? .35 : 1); q.lineWidth = 2; q.stroke();
    q.scale(tam / 48, tam / 48); if (ap) q.globalAlpha = .4; iconoEn(q)(f, 24, 24, el);
  }
  // Criaturas del bestiario con ilustración propia (carpeta bestiario/); las demás usan su cuadro del sprite
  const ILU_B = new Set(['duende', 'orco', 'chaman', 'capitan', 'cazador', 'chamanMayor', 'ogro', 'ramita', 'tocon', 'hongo', 'lenador', 'ciervo', 'enredadera', 'unsunny', 'babosa', 'gorda', 'escupidora', 'madre', 'tragado', 'mano', 'humud']);
  // Un cuadro del bestiario: primer cuadro del caminar hacia abajo
  // Casilla R de la barra: la bola del elemento, o el candado si la ulti sigue sellada (mismo dibujo que en combate)
  function pintaUltiCasilla(c) { c.width = c.height = 48; const q = c.getContext('2d'); if (c.dataset.sello) { new Function('g', `${pintaCandado}; return pintaCandado`)(q)(24, 20); } else new Function('g', `${pintaBola}; return pintaBola`)(q)(c.dataset.ul, 24, 24, c.dataset.ul === 'fuego' ? 13 : 17, .4); }
  function pintaBicho(c) {
    if (c.dataset.ilu) { const ap0 = c.dataset.ap === '1', im0 = new Image(); im0.onload = () => { c.width = im0.width; c.height = im0.height; const q = c.getContext('2d'); if (ap0) q.filter = 'brightness(0) opacity(.5)'; q.drawImage(im0, 0, 0); }; im0.onerror = () => { delete c.dataset.ilu; pintaBicho(c); }; im0.src = `bestiario/${c.dataset.ilu}.png`; return; }
    const s = c.dataset.sp, ap = c.dataset.ap === '1', im = new Image(); im.onload = () => { const w = im.width / 9, h = im.height / 4; c.width = w; c.height = h; const q = c.getContext('2d'); q.imageSmoothingEnabled = false; if (ap) q.filter = 'brightness(0) opacity(.5)'; q.drawImage(im, 0, h * 2, w, h, 0, 0, w, h); };
    im.onerror = () => c.remove(); im.src = `sprites/${s}_walk.png`;
  }

  /* ---------- Piezas ---------- */
  const grupoHab = f => PARTIDA.equipo.includes(f) ? 0 : PARTIDA.tengo[f] ? 1 : 2;
  const listaHab = () => POZO.filter(f => FORMAS[f].casa === LB.sec).sort((a, b) => grupoHab(a) - grupoHab(b) || (grupoHab(a) === 0 ? PARTIDA.equipo.indexOf(a) - PARTIDA.equipo.indexOf(b) : 0));
  const listaEl = () => listaHab();
  const puedeSubir = f => { const p = PARTIDA.tengo[f], A = p && avance(f); return !!A && A.lista && PARTIDA.monedas >= A.oro; };
  const COLOR_MARCA = { hielo: '58,126,176', fuego: '190,70,40', tierra: '110,88,48', bestia: '60,110,70' };
  const num = n => Math.round(n * 10) / 10;
  function paginaHab(f) {
    const F = FORMAS[f], p = PARTIDA.tengo[f], el = F.casa, en = PARTIDA.equipo.indexOf(f), A = p && avance(f), E = ELEMENTOS[el], N = NIVELES_HAB[(p ? p.nivel : 1) - 1];
    const marco = `<div class="marco"><canvas data-ic="${f}" data-t="150"${p ? '' : ' data-ap="1"'}></canvas><img src="ilustraciones/${f}.jpg" alt="" data-ilu="${f}" onload="this.parentNode.classList.add('conImg');window.iluReescrita?.(this)" onerror="this.remove()"></div>`;
    const cab = `${marco}<div class="txt"><h3>${F.nombre.toUpperCase()}</h3><small class="sub">${E.nombre} · ${p ? `Rango ${RANGO(p.nivel)}` : 'Página sellada'}</small>`;
    if (!p) return `<div class="ficha1 sin" style="--e:${E.base}">${cab}<p class="frag">${FRAGMENTOS[POZO.indexOf(f) % FRAGMENTOS.length]}</p><p class="dicho">Pergamino: «Pague y vemos.»</p>${(PARTIDA.inv?.hoja | 0) > 0 ? `<div class="acciones"><button class="mejora lista" data-a="hoja" data-f="${f}">Usar hoja suelta (quedan ${PARTIDA.inv.hoja})</button></div>` : ''}</div></div>`;
    const dano = Math.round(F.dano * E.dano * N.dano), cd = num(F.cd * N.cd), cant = F.cantidad ? F.base + F.paso * N.cantidad : 0;
    const cifras = `<div class="cifras"><span><i class="ico espada"></i>Daño ${dano}</span><span><i class="ico reloj"></i>Cooldown ${cd} s</span>${cant > 1 || F.cargas ? `<span>${F.cantidad} ${cant}</span>` : ''}</div>`;
    let sube;
    if (A) {
      const okC = A.tiene >= A.pide, okO = PARTIDA.monedas >= A.oro, ok = okC && okO;
      sube = `<div class="rango"><h4>Rango ${RANGO(A.nivel)}</h4><p>${A.mejora}</p>
        <div class="reqs"><span class="req ${okC ? 'ok' : 'no'}" title="Copias de la página"><i class="ico copia"></i>${Math.min(A.tiene, A.pide)} de ${A.pide} copias</span><span class="req ${okO ? 'ok' : 'no'}" title="Costo en monedas"><i class="ico moneda"></i>Cuesta ${A.oro}</span></div></div>`;
      sube += `<div class="acciones"><button class="mejora${ok ? ' lista' : ''}" data-a="sube" data-f="${f}"${ok ? '' : ' disabled'}>Mejorar</button>`;
    } else sube = `<div class="rango"><h4>Rango máximo</h4></div><div class="acciones">`;
    if ((PARTIDA.inv?.hoja | 0) > 0 && p.copias < COPIAS_MAX) sube += `<button class="mejora" data-a="hoja" data-f="${f}" title="La hoja suelta vale una copia de esta página">Usar hoja suelta (${PARTIDA.inv.hoja})</button>`;
    return `<div class="ficha1${LB.flash === f ? ' flash' : ''}" style="--e:${E.base}">${marco}<div class="txt"><h3>${F.nombre.toUpperCase()}</h3><small class="sub">${E.nombre} · Rango ${RANGO(p.nivel)}</small>${window.bloqueReescribir?.(f) ?? ''}<p class="que">${F.que}</p>${cifras}${sube}
      <span class="lleva">Tecla ${nombreTecla('a' + (FORMAS[f].rol + 1))}<button data-a="eq" data-f="${f}" data-i="${FORMAS[f].rol}" class="${en === FORMAS[f].rol ? 'on' : ''}">${en === FORMAS[f].rol ? 'Equipada' : 'Equipar'}</button></span></div></div></div>`;
  }
  function libroHab() {
    const el = LB.sec, E = ELEMENTOS[el], L1 = listaHab(); if (!listaEl().includes(LB.sel)) LB.sel = L1[0];
    const sabe = L1.filter(f => PARTIDA.tengo[f]).length;
    const filas = L1.map(f => {
      const p = PARTIDA.tengo[f], en = PARTIDA.equipo.indexOf(f);
      const est = en >= 0 ? `<b class="est eq">Equipada · ${en + 1}</b>` : p ? '<b class="est ap">Aprendida</b>' : '<b class="est lk"><i class="ico cand"></i><span>Por descubrir</span></b>';
      return `<button class="it${LB.sel === f ? ' on' : ''}${p ? '' : ' sin'}" data-a="sel" data-f="${f}"><canvas data-ic="${f}" data-t="34"${p ? '' : ' data-ap="1"'}></canvas><span>${FORMAS[f].nombre}</span>${puedeSubir(f) ? '<em class="sube" title="Tiene las copias y las monedas para subir de rango">▲ Mejorable</em>' : ''}${p ? `<u>Rango ${RANGO(p.nivel)}</u>` : ''}${est}</button>`;
    }).join('');
    return `<div class="libroAb2" style="--e:${E.base}"><div class="izq"><h2>${E.nombre.toUpperCase()}</h2><p class="cuenta">${sabe} de ${L1.length} páginas</p><div class="filas">${filas}</div></div><div class="der">${paginaHab(LB.sel)}</div></div>`;
  }
  // Premio del bestiario: completar la página de una criatura (vencerla N veces) la paga Pergamino, una sola vez
  // Comunes: 100 victorias, 25 monedas. Minibosses: 10, 40. Bosses: 5, 100. Las criaturas llamadas por un miniboss o boss no cuentan (alMorir las salta).
  const BEST = { comun: { meta: 100, premio: 25 }, mini: { meta: 10, premio: 40 }, boss: { meta: 5, premio: 100 } };
  const tipoBest = k => Object.values(RUNS).some(r => r.boss === k) ? 'boss' : Object.values(RUNS).some(r => (r.minis ?? []).includes(k)) ? 'mini' : 'comun';
  // Como se juega: tier 1, tier 2 y al final el cruce
  const ordenRift = t => { const i = ['ogro', 'bosque', 'pantano', 'golems', 'guardia', 'mago', 'cruce'].indexOf(t); return i < 0 ? 9 : i; };
  function libroBestia() {
    const B = PARTIDA.bestia ?? {}, grupos = Object.keys(RUNS).sort((a, b) => ordenRift(a) - ordenRift(b)).map(t => { const R = RUNS[t], ts = [...(R.horda ?? []), ...(R.minis ?? []), ...(R.boss ? [R.boss] : [])].filter(k => ENEMIGOS[k] && !ENEMIGOS[k].objeto); return { R, t, ts: [...new Set(ts)] }; }).filter(x => x.ts.length);
    let vistos = 0, total = 0; const dat = grupos.map(({ R, ts }) => { const v = ts.filter(k => B[k] > 0).length; vistos += v; total += ts.length; return { R, ts, v }; });
    LB.rift = Math.min(LB.rift ?? 0, dat.length - 1); const { R, ts } = dat[LB.rift];
    const chips = dat.map((x, i) => `<button class="chipR${i === LB.rift ? ' on' : ''}" data-a="rift" data-v="${i}" style="--e:${x.R.color}"><b>${x.R.nombre}</b><small>${x.v} de ${x.ts.length}</small></button>`).join('');
    const cartas = ts.map(k => { const d = ENEMIGOS[k], n = B[k] || 0, jefe = k === R.boss, T = BEST[tipoBest(k)], meta = T.meta, pago = (PARTIDA.bestPag ?? {})[k], lista = n >= meta && !pago; return `<div class="bicho${jefe ? ' jefe' : ''}${n ? '' : ' no'}${lista ? ' lista' : ''}${LB.bk === k ? ' sel' : ''}" data-a="bicho" data-k="${k}"><canvas data-sp="${d.sprite ?? k}"${ILU_B.has(k) ? ` data-ilu="${k}"` : ''}${n ? '' : ' data-ap="1"'}></canvas><b>${n ? d.nombre : '???'}</b><small>${n ? `vencido ${n} ${n === 1 ? 'vez' : 'veces'}` : jefe ? 'jefe sin vencer' : 'sin vencer'}</small>${!n ? '' : pago ? '<span class="pag">Página completa</span>' : lista ? `<button class="cobra" data-a="cobra" data-k="${k}">Cobrar ${T.premio}</button>` : `<span class="prog"><i style="width:${Math.min(100, 100 * n / meta)}%"></i></span><small>${n} de ${meta}</small>`}</div>`; }).join('');
    const sel = ts.includes(LB.bk) && B[LB.bk] ? LB.bk : ts.find(k => B[k]), d = sel && ENEMIGOS[sel], TIPO = { slash: 'Golpea de cerca', shoot: 'Dispara a distancia', spellcast: 'Lanza hechizos' };
    const det = d ? `<div class="detBicho"><canvas data-sp="${d.sprite ?? sel}"${ILU_B.has(sel) ? ` data-ilu="${sel}"` : ''} class="gr"></canvas><div><h3>${d.nombre}${sel === R.boss ? ' · jefe' : ts.includes(sel) && (R.minis ?? []).includes(sel) ? ' · miniboss' : ''}</h3><p class="nota">${TIPO[d.ataque] ?? 'Ataca'} · vida ${miles(d.hp)} · velocidad ${d.vel ?? 'fija'} · vencido ${B[sel]} ${B[sel] === 1 ? 'vez' : 'veces'}</p>${GRUPOS[sel]?.lore ? `<p class="lore">${GRUPOS[sel].lore}</p>` : ''}</div></div>` : '<p class="nota">Ninguna criatura de este rift está anotada todavía.</p>';
    return `<div class="bestia"><div class="chipsR">${chips}</div><p class="nota">${vistos} de ${total} criaturas vencidas</p><div class="bichos" style="--e:${R.color}">${cartas}</div>${det}</div>`;
  }

  /* ---------- Mis runs: qué hizo cada habilidad ---------- */
  const finRun = r => r.fin === 'completó' ? 'Completada' : r.fin === 'cayó' ? 'Caído' : 'Abandonada';
  const miles = n => Math.round(n).toLocaleString('es-CL');
  function libroRuns() {
    const R = PARTIDA.runs.slice(-10).reverse();
    if (!R.length) return `<div class="runs vacio"><p>Sin incursiones anotadas.</p></div>`;
    if (LB.run == null || LB.run >= R.length) LB.run = 0; const r = R[LB.run];
    const lista = R.map((x, i) => `<button class="it${i === LB.run ? ' on' : ''}" data-a="run" data-v="${i}" style="--e:${x.fin === 'completó' ? '120,190,110' : x.fin === 'cayó' ? '200,90,70' : '170,160,130'}"><span>${x.tema ?? 'Incursión'}${x.tier ? ` · tier ${x.tier}` : ''}</span><u>${finRun(x)}</u></button>`).join('');
    const hab = (r.habs ?? []).map(([k, lanz, golpes, dano, ctl]) => ({ k, lanz, golpes, dano, ctl })).sort((a, b) => b.dano - a.dano), tot = hab.reduce((a, h) => a + h.dano, 0);
    const filas = hab.map(h => { const [n, e] = nombreClave(h.k), pc = 100 * h.dano / Math.max(1, tot); return `<tr><td>${n}<small style="width:${pc}%;background:rgb(${ELEMENTOS[e]?.base ?? '200,180,120'})"></small></td><td>${h.lanz || '–'}</td><td>${miles(h.dano)}</td><td>${h.lanz ? miles(h.dano / h.lanz) : '–'}</td><td>${Math.round(pc)} %</td></tr>`; }).join('');
    const cab = `<h3>${r.tema ?? 'Incursión'}${r.tier ? ` · dificultad ${r.tier}` : ''}</h3><p class="sub">${finRun(r)} · sala ${r.sala}${r.de ? ` de ${r.de}` : ''} · ${r.seg} s · nivel ${r.pj ?? '–'} · ${r.bajas ?? 0} bajas · +${r.monedas ?? 0} monedas</p>`;
    const tabla = hab.length ? `<table class="tabH"><tr><th>Habilidad</th><th>Usos</th><th>Daño total</th><th>Daño por uso</th><th>% del total</th></tr>${filas}<tr class="tot"><td>Total</td><td>${hab.reduce((a, h) => a + h.lanz, 0)}</td><td>${miles(tot)}</td><td></td><td>100 %</td></tr></table>` : '<p class="vacio">Run anterior a este registro: sin detalle por habilidad.</p>';
    const ramas = Object.entries(r.aporte ?? {}).filter(([k]) => STATS[k]).map(([k, [v, pc]]) => `<tr><td>${STATS[k].nombre}</td><td>${miles(v)}</td><td>${pc} %</td></tr>`).join('');
    const tablaR = ramas ? `<h4 class="subR">Daño por rama</h4><table class="tabH"><tr><th>Rama</th><th>Daño aportado</th><th>% del total</th></tr>${ramas}</table><p class="nota">Ya está incluido en el daño de cada habilidad.</p>` : '';
    return `<div class="libroAb2 runsAb"><div class="izq"><h2>MIS INCURSIONES</h2><p class="cuenta">${R.length === 1 ? 'Última incursión' : 'Últimas ' + R.length + ' incursiones'}</p><div class="filas">${lista}</div></div><div class="der"><div class="detRun">${cab}${tabla}${tablaR}</div></div></div>`;
  }
  /* ---------- Pantalla ---------- */
  // Mini inventario de Mage's Room: 8 ranuras solo para objetos de misión. Las hojas sueltas de Magnus se apilan en una; los objetos de los rifts ocupan una cada uno.
  const objetosInv = () => Object.values(OBJETOS).filter(o => PARTIDA.objetos?.[o.k]);
  const ranurasUsadas = () => ((PARTIDA.inv?.hoja | 0) > 0 ? 1 : 0) + objetosInv().length;
  const hayLugarHoja = () => (PARTIDA.inv?.hoja | 0) > 0 || ranurasUsadas() < 8;
  function usarHoja(f) {
    const I = PARTIDA.inv ??= {}, p = PARTIDA.tengo[f]; if (!(I.hoja > 0) || !FORMAS[f] || FORMAS[f].rol < 0) return false;
    if (p && p.copias >= COPIAS_MAX) { frase('Esa página ya no admite más copias.'); return false; }
    if (!p) { PARTIDA.tengo[f] = { nivel: 1, copias: 0 }; const h = FORMAS[f].rol; if (!PARTIDA.equipo[h]) { PARTIDA.equipo[h] = f; ajustarUlti?.(); } } else p.copias++;
    I.hoja--; LB.flash = f; ranurasListas?.(); guardarPartida(); return true;
  }
  const filaInv = () => { const hoja = PARTIDA.inv?.hoja | 0, os = objetosInv(), cas = []; if (hoja > 0) cas.push(`<span class="slL inv hoja" title="Hoja suelta de Magnus: se usa desde el libro, en la página de cualquier habilidad"><b>📜</b><i>×${hoja}</i></span>`); if ((PARTIDA.plumas | 0) > 0) cas.push(`<span class="slL inv" title="Pluma de Pergamino: se gasta en el libro (E) para abrir una página"><b>🪶</b><i>×${PARTIDA.plumas}</i></span>`); for (const p of prendasPuestas()) cas.push(`<span class="slL inv prenda" title="${p.n}: ${p.e}"><b>${p.svg ?? p.i}</b><i>${p.r ?? p.c}</i></span>`); for (const o of os) cas.push(`<span class="slL inv" title="${o.n}"><b>◆</b><i>${o.n.split(' ')[0]}</i></span>`); while (cas.length < 8) cas.push('<span class="slL inv vacia"></span>'); return `<div class="caja inv8"><small>Objetos de misión · ${ranurasUsadas()} de 8</small>${cas.join('')}</div>`; };
  const precioTxt = () => PARTIDA.gratis > 0 ? 'gratis' : `${AVENTURA.precioCofre} monedas`;
  // La misión de Pergamino: lo que quiere ahora y qué da a cambio
  const BOSS1 = ['ogro', 'bosque', 'pantano'];
  function mision() {
    const A = PARTIDA, nom = t => ENEMIGOS[RUNS[t].boss].nombre, ab = Object.values(ultisAb()).filter(Boolean).length, fi = A.ultiFichas | 0, mon = A.moneda ?? [];
    if (!A.equipo.some(Boolean)) return { t: 'Primera página', d: 'Tres páginas de la tecla 1, una por elemento. Se escoge una.' };
    if (mon.length) { const [t, tier] = mon[0].split('|'), da = ab + fi < 3 && +tier === 1 && BOSS1.includes(t); return { t: `Entregar la moneda de ${nom(t)}`, d: `Pergamino se queda la moneda y entrega ${+tier >= 2 ? '2 hojas sueltas' : 'una hoja suelta'} de Magnus, comodín para cualquier habilidad${da ? '. También abre una ulti' : ''}.${mon.length > 1 ? ` Hay ${mon.length} monedas.` : ''}`, b: 'Entregar', a: 'moneda', oro: 1 }; }
    if (fi > 0) return { t: 'Elegir una ulti', d: `${fi === 1 ? 'Hay 1 ulti abierta' : `Hay ${fi} ultis abiertas`}, esperando elección. Se ve qué hace cada una en la pantalla del mago.`, b: 'Elegir ulti', a: 'ulti', oro: 1 };
    if (ab < 3) { const falta = BOSS1.filter(t => !(A.mon ?? {})[t + '|1'] && !A.vencidos?.[t]).map(nom); return { t: ab ? 'Abrir otra ulti' : 'Conseguir la primera ulti', d: `Pergamino sabe abrirlas: cambia la moneda de un jefe de dificultad 1 por una ulti. ${ab} de 3 abiertas.${falta.length ? ` Falta vencer a ${falta.join(', ')}.` : ''}` }; }
    const e = window.encargo?.(); if (e) return { t: e.t, d: e.d, f: e.f, p: e.premio, va: e.b > 1 ? [e.a, e.b] : null, ...(e.listo ? { b: `Cobrar ${e.premio} monedas`, a: 'encargo', oro: 1 } : {}) };
    return { t: 'Sin misión pendiente', d: 'Las tres ultis están abiertas. Los jefes de dificultad 2 traen monedas con más páginas.' };
  }
  function menuBuho() {
    const n = cuantosJuntos(), oro = doradoListo(), azar = completa() ? 'Colección completa' : oro ? 'Página dorada · gratis' : `Página al azar · ${precioTxt()}`, M = mision();
    const sub2 = completa() ? 'Todas las páginas están anotadas.' : oro ? 'Cualquiera, a elección.' : 'Tres páginas, una por elemento. Se escoge 1.';
    return `<div class="cab"><img class="buho" id="libroBuho" src="sprites/buho.png" alt=""><p class="frase">${LB.frase}</p><span class="monedas"><i></i>${PARTIDA.monedas}</span><button class="x" data-a="cierra" aria-label="Cerrar">✕</button></div>
      <div class="menuB"><img class="buhoG" src="sprites/buho.png" alt="Pergamino">
      <div class="ops"><div class="mision${M.oro ? ' hay' : ''}"><small>Misión</small><b>${M.t}</b><span>${M.d}</span>${M.f ? `<em>${M.f}</em>` : ''}${M.va ? `<div class="vaM"><i style="width:${100 * M.va[0] / M.va[1]}%"></i><u>${M.va[0]} de ${M.va[1]}</u></div>` : ''}${M.p && !M.a ? `<strong>Premio: ${M.p} monedas</strong>` : ''}${M.a ? `<button class="op oro" data-a="${M.a}">${M.b}</button>` : ''}</div>
      <p class="sec2">Páginas</p>
      <button class="op oro" data-a="pedir"${completa() ? ' disabled' : ''}><b>${azar}</b><small>${sub2}</small></button>
      ${n >= 2 && !completa() ? `<button class="op" data-a="serie"><b>Varias seguidas · ${n} páginas</b><small>Una tras otra. Cada página se paga al abrirse.</small></button>` : ''}
      ${typeof hayTier3 === 'function' && hayTier3() ? `<button class="op" data-a="tinta"${PARTIDA.monedas >= TIER3.precioTinta ? '' : ' disabled'}><b>Tinta · ${TIER3.precioTinta} monedas</b><small>Reescribe una habilidad en otro elemento, desde el libro del atril. Disponibles: ${PARTIDA.tinta | 0}.</small></button>` : ''}</div></div>`;
  }
  function pintar() {
    const baja = LB.bajaSec === LB.sec ? L.querySelector('.stats, .filas')?.scrollTop ?? 0 : 0; LB.bajaSec = LB.sec;   // al poner un punto la lista no vuelve arriba
    if (LB.vista === 'menu') { L.innerHTML = menuBuho(); buhoCara(L.querySelector('#libroBuho')); return; }
    if (LB.vista === 'runs') { L.innerHTML = `<div class="cab"><p class="frase">${LB.frase}</p><span class="monedas"><i></i>${PARTIDA.monedas}</span><button class="x" data-a="cierra" aria-label="Cerrar">✕</button></div><div class="cuerpo"><section class="seccion">${libroRuns()}</section></div><div class="pie"><button class="atras" data-a="cierra">Cerrar</button></div>`; buhoCara(L.querySelector('#libroBuho')); return; }
    if (LB.vista === 'cuaderno') {
      LB.sec = 'bestia';
      L.innerHTML = `<div class="cab"><p class="frase">${LB.frase}</p><span class="monedas"><i></i>${PARTIDA.monedas}</span><button class="x" data-a="cierra" aria-label="Cerrar">✕</button></div><div class="cuerpo cuaderno"><section class="seccion">${libroBestia()}</section></div><div class="pie"><button class="atras" data-a="cierra">Cerrar</button></div>`;
      L.querySelectorAll('canvas[data-sp]').forEach(pintaBicho); return;
    }
    const ranura = i => { const f = PARTIDA.equipo[i]; return `<button class="slL${f ? '' : ' vacia'}"${f ? ` data-a="sel" data-f="${f}" title="${FORMAS[f].nombre}"` : ' disabled'}>${f ? `<canvas data-ic="${f}" data-t="48" data-bare="1"></canvas>` : '<span class="mas">+</span>'}<i>${nombreTecla('a' + (i + 1))}</i></button>`; };
    const rail = SEC.map(([k, t]) => `<button data-a="sec" data-v="${k}" class="${LB.sec === k ? 'on' : ''}" style="--c:${COLOR_MARCA[k]}">${t}</button>`).join('');
    const cuerpo = ES.includes(LB.sec) ? libroHab() : libroBestia();
    L.innerHTML = `<div class="cab"><p class="frase">${LB.frase}</p><span class="monedas"><i></i>${PARTIDA.monedas}</span><button class="x" data-a="cierra" aria-label="Cerrar">✕</button></div>
      <div class="cuerpo"><nav class="marcas">${rail}</nav><section class="seccion">${cuerpo}</section></div>
      <div class="pie"><div class="llevo"><div class="caja"><small>Equipadas</small>${[0, 1, 2, 3].map(ranura).join('')}${(() => { const el = PARTIDA.ulti, ok = tieneUlti(); return `<span class="slL ulti${ok ? '' : ' sello'}" title="${ok ? 'Ulti de ' + ELEMENTOS[el].nombre.toLowerCase() : 'Ulti sellada: Pergamino la abre con la moneda de un jefe'}"><canvas data-ul="${el}"${ok ? '' : ' data-sello="1"'}></canvas><i>${nombreTecla('ulti')}</i></span>`; })()}</div>${filaInv()}<div class="caja"><small class="ayuda">Para cambiar de tecla: elegir la habilidad en la lista y usar «Equipar en tecla».</small></div></div>
      <button class="atras" data-a="cierra">Cerrar</button></div>`;
    L.querySelectorAll('canvas[data-ic]').forEach(pintaIcono); L.querySelectorAll('canvas[data-ul]').forEach(pintaUltiCasilla); L.querySelectorAll('canvas[data-sp]').forEach(pintaBicho); buhoCara(L.querySelector('#libroBuho')); LB.dir = 0;
    const lista = L.querySelector('.stats, .filas'); if (lista) lista.scrollTop = baja;
  }
  // La carita de Pergamino
  function buhoCara(c) { if (!c || !c.getContext) return;
    const q = c.getContext('2d'), R = (col, x, y, w, h) => { q.fillStyle = col; q.fillRect(x, y, w, h); }, body = '#8a6a46', dk = '#4d3926', gold = '#e8b84c'; q.imageSmoothingEnabled = false;
    R(dk, 6, 3, 4, 4); R(dk, 20, 3, 4, 4); R(body, 5, 6, 20, 14); R(dk, 5, 6, 20, 1);
    for (const ex of [7, 16]) { R('#f6e8b8', ex, 9, 7, 7); R('#1b140c', ex + 2, 11, 3, 3); R(gold, ex - 1, 8, 9, 1); R(gold, ex - 1, 16, 9, 1); R(gold, ex - 1, 8, 1, 9); R(gold, ex + 7, 8, 1, 9); }
    R(gold, 14, 12, 2, 1); R('#e39a4c', 14, 16, 2, 3); R(body, 7, 21, 16, 10); R('#dcc9a0', 11, 22, 8, 9);
  }
  const frase = f => { LB.frase = f; const e = L.querySelector('.frase'); if (e) e.textContent = f; };

  /* ---------- Abrir y cerrar ---------- */
  function abrir(v = 'menu') {
    if (CARTA || !L.hidden) return;
    if (v !== 'menu') { LB.frase = v === 'runs' ? 'Mis incursiones' : v === 'cuaderno' ? 'El cuaderno de Magnus' : 'Libro de habilidades'; LB.vista = v; if (v === 'runs') LB.run = 0; }
    else { LB.frase = PARTIDA.vuelve ? fraseBuho(PARTIDA.vuelve === 'jefe' && PARTIDA.ultimoJefe === 'mago' ? 'llega' : PARTIDA.vuelve) : primera ? (guiaOn() ? 'Elija una página y vuelva al Rift.' : FRASES[0]) : (PARTIDA.finalVisto && Math.random() < .4 ? frasePara('bf', BUHO_FINAL) : fraseBuho('llega')); if (PARTIDA.vuelve) { PARTIDA.vuelve = null; guardarPartida(); } primera = false; LB.vista = 'menu'; } pintar(); L.hidden = false; raiz.classList.add('libroAbierto'); pausar(true);
  }
  function cerrar() { L.hidden = true; raiz.classList.remove('libroAbierto'); pausar(false); }
  window.abrirLibro = abrir;
  function pedir(serie) {
    if (completa()) return frase('Ya está todo anotado. Qué aburrido.');
    if (PARTIDA.equipo.some(Boolean) && !doradoListo() && PARTIDA.gratis <= 0 && PARTIDA.monedas < AVENTURA.precioCofre) return frase(fraseBuho('falta'));
    if (!doradoListo() && typeof comprarPluma === 'function') { cerrar(); return comprarPluma(serie); }
    cerrar(); if (serie) abrirSerie(); else abrirCofre();
  }

  /* ---------- Toques ---------- */
  L.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const d = b.dataset;
    switch (d.a) {
      case 'cierra': return cerrar();
      case 'pedir': return pedir();
      case 'serie': return pedir(true);
      case 'rift': LB.rift = +d.v; break;
      case 'bicho': LB.bk = d.k; break;
      case 'cobra': { const k = d.k, pr = BEST[tipoBest(k)].premio; if ((PARTIDA.bestia?.[k] || 0) < BEST[tipoBest(k)].meta) break; PARTIDA.bestPag ??= {}; if (PARTIDA.bestPag[k]) break; PARTIDA.bestPag[k] = 1; PARTIDA.monedas += pr; guardarPartida(); frase('Premio del bestiario cobrado.'); break; }
      case 'menu': LB.vista = 'menu'; break;
      case 'libro': LB.vista = 'libro'; break;
      case 'encargo': if (window.cobrarEncargo?.()) frase('Pagado. Que no se repita... tan seguido.'); break;
      case 'ulti': cerrar(); if (window.abrirMagoUlti) window.abrirMagoUlti(); return;
      case 'hoja': if (usarHoja(d.f)) frase('Una hoja menos. La página queda en su sitio.'); break;
      case 'moneda': { if (!hayLugarHoja()) { frase('Su inventario está lleno. Yo le guardo la moneda hasta que haga espacio.'); break; } const k = PARTIDA.moneda.shift(), [t, tier] = k.split('|'); (PARTIDA.inv ??= {}).hoja = (PARTIDA.inv.hoja | 0) + (+tier >= 2 ? 2 : 1); if (+tier === 1 && BOSS1.includes(t) && Object.values(ultisAb()).filter(Boolean).length + (PARTIDA.ultiFichas | 0) < 3) PARTIDA.ultiFichas = (PARTIDA.ultiFichas | 0) + 1; guardarPartida(); frase((MONEDA_DICE[t] ?? 'Una moneda antigua. Ahora es mía.') + (HOJA_DICE[t] && +tier === 1 ? ' ' + HOJA_DICE[t] : '')); break; }
      case 'runs': LB.vista = 'runs'; LB.run = 0; break;
      case 'run': LB.run = +d.v; break;
      case 'sec': LB.sec = d.v; LB.flash = null; break;
      case 'sel': LB.sel = d.f; LB.sec = FORMAS[d.f].casa; LB.flash = null; break;
      case 'sube': subir(d.f); LB.flash = d.f; break;
      case 'reescribe': if (reescribir(d.f, d.el)) { LB.sec = d.el; LB.sel = d.f; LB.flash = d.f; } break;
      case 'tinta': frase(comprarTinta() ? 'Tinta de la buena. No derrame.' : fraseBuho('falta')); break;
      case 'eq': equipar(d.f); break;
    }
    pintar();
  });
  // El menú ☰ queda para pausa y ajustes: se abre directo en Sala

  /* ---------- Pergamino en el pueblo ---------- */
  const ordenAv = window.ordenAventura;
  window.ordenAventura = function ordenAventura(orden) {
    ordenAv(orden); if (modo !== 'aventura' || grupo !== 'campamento' || !PARTIDA) return;
    if (ZSEG) return; const x = BUHO.x, y = BUHO.y; orden.push({ y, p: () => pintaBuho(x, y) });
  };
  const IMG_BUHO = new Image(); IMG_BUHO.src = 'sprites/buho.png';
  function pintaBuho(x, y) {
    const hay = PARTIDA.gratis > 0 || doradoListo() || (PARTIDA.moneda ?? []).length > 0, bob = Math.round(Math.sin(T * 2.2)) * .5;
    const pz = window.PZ?.on(); sombra(x, y, pz ? 26 : 70);
    if (IMG_BUHO.complete && IMG_BUHO.naturalWidth) { const h = pz ? 132 : 270, w = h * IMG_BUHO.naturalWidth / IMG_BUHO.naturalHeight; g.drawImage(IMG_BUHO, Math.round(x - w / 2), Math.round(y + 14 - h + bob), w, h); }
    if (pz) { texto('Pergamino', x, y + 24, 15, '#e6dcc4'); if (hay) { const r = 3 * Math.sin(T * 4); g.fillStyle = '#f0d48a'; g.beginPath(); g.arc(x, y - 140 + r, 8, 0, TAU); g.fill(); texto('!', x, y - 136 + r, 13, '#2a2012'); } return; }
    const fx = x + Math.cos(T * 1.3) * 52, fy = y - 70 + Math.sin(T * 2) * 8; g.fillStyle = '#2b1d12'; g.fillRect(Math.round(fx) - 8, Math.round(fy), 16, 11); g.fillStyle = '#2f5a6b'; g.fillRect(Math.round(fx) - 6, Math.round(fy) + 2, 12, 7); g.fillStyle = '#e8d28a'; g.fillRect(Math.round(fx) - 4, Math.round(fy) + 5, 6, 2);
    texto('Pergamino', x, y + 34, 19, '#cfc6b2');
    { const oro = doradoListo(), v = Math.min(AVENTURA.doradoCada, PARTIDA.sinDorado);
      texto(completa() ? 'Colección completa' : oro ? 'Página dorada: sin costo, a elección' : PARTIDA.gratis ? (PARTIDA.gratis > 1 ? `Debe ${PARTIDA.gratis} páginas` : 'Debe una página') : (guiaOn() ? '' : `Cobra ${AVENTURA.precioCofre} monedas por página`), x, y + 56, 15, oro || PARTIDA.gratis ? '#ffe9a8' : '#cfc6b2');
      if (!oro && !completa() && !guiaOn()) texto(`Página dorada: ${v} de ${AVENTURA.doradoCada}`, x, y + 75, 14, '#a89f8c'); } if (hay) { const r = 4 * Math.sin(T * 4); g.fillStyle = '#f0d48a'; g.beginPath(); g.arc(x, y - 270 + r, 12, 0, TAU); g.fill(); texto('!', x, y - 264 + r, 19, '#2a2012'); }
  }
  addEventListener('keydown', ev => {
    if (L.hidden) return;
    if (ev.key === 'Escape') { ev.stopImmediatePropagation(); ev.preventDefault(); cerrar(); }
    else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && LB.vista !== 'menu' && ES.includes(LB.sec)) { ev.preventDefault(); const O = listaEl(), k = O.indexOf(LB.sel) + (ev.key === 'ArrowDown' ? 1 : -1); LB.sel = O[(k + O.length) % O.length]; LB.flash = null; pintar(); const on = L.querySelector('.it.on'); on && on.scrollIntoView({ block: 'nearest' }); }
    else if (ev.key.toLowerCase() === 'e' && LB.vista === 'menu') { ev.stopImmediatePropagation(); ev.preventDefault(); }
  }, true);
})();
