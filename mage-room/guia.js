'use strict';
/* Inicio guiado. Pergamino enseña jugando, sin chat con el jugador: el juego se detiene solo en momentos tranquilos y las lecciones de combate son avisos cortos.
   g1  bajar y matar 10 orcos en grupos de 2, 3 y 5 (tecla 1 y voltereta)  -> vuelta obligada -> 2.ª habilidad
   g2  limpiar el piso 1 (al terminar se puede volver o seguir)             -> 3.ª habilidad y misión de 25 orcos
   g3  25 orcos desde que recibió la misión (puede volver o seguir)         -> vuelta obligada antes del jefe: 4.ª habilidad, relato corto, pilares
   g4  vencer a Ogchained                                                    -> g5: la moneda despierta su codicia, ulti
   Cada habilidad nueva se canjea con una pluma que se usa en el libro (E). Las partidas que ya andaban no tienen PARTIDA.guia y no pasan por esto. */
const GUIA = { n1: 10, n2: 25 };
const gEtapa = () => (guiaOn() ? PARTIDA.guia : null);
const ense = k => (PARTIDA.ense ??= {})[k], enseña = k => { (PARTIDA.ense ??= {})[k] = 1; };
let DLG = null, GP = null, TOAST = null, PRENDA_AV = null;
const enLinea = () => { const f = DLG?.L[DLG.i]?.[2]; if (typeof f === 'function') { DLG.L[DLG.i] = DLG.L[DLG.i].slice(0, 2); f(); } };
const dialogo = (L, fin) => { DLG = { L, i: 0, fin }; enLinea(); };
function avanzaDlg() { if (!DLG || cajaCompleta()) return; if (++DLG.i >= DLG.L.length) { const f = DLG.fin; DLG = null; f && f(); } else enLinea(); }

/* ---------- Atuendo: el personaje parte como una persona común y se va vistiendo de mago ---------- */
// 0 ropa común · 1 bastón de Magnus · 2 + capa · 3 + sombrero y traje (el mago de siempre). Partidas viejas: sin atuendo = mago completo, sin bonos.
const sprVestido = n => (typeof PARTIDA !== 'undefined' && PARTIDA && modo === 'aventura' && PARTIDA.atuendo < 3 && n.startsWith('mago_')) ? 'a' + (PARTIDA.atuendo | 0) : n;
const BONO_ATUENDO = [{ d: 1, v: 1 }, { d: 1.10, v: 1 }, { d: 1.10, v: 1.15 }, { d: 1.20, v: 1.25 }];
const bonoAtuendo = () => (typeof PARTIDA !== 'undefined' && PARTIDA && modo === 'aventura' && PARTIDA.atuendo != null) ? BONO_ATUENDO[Math.min(3, PARTIDA.atuendo | 0)] : { d: 1, v: 1 };
const PRENDAS = [{ n: 'Bastón de Magnus', i: '🪄', svg: `<svg class="ico-baston" viewBox="0 0 24 24" width="22" height="22"><path d="M5 21 L16 6" stroke="#8a5a2c" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M7 17 L10 18.5 M11 12 L14 13.5" stroke="#5a3a1c" stroke-width="1.4" stroke-linecap="round"/><rect x="15.5" y="1.5" width="5" height="5" fill="#7fd4ff" stroke="#e6f6ff" stroke-width="1" transform="rotate(45 18 4)"/></svg>`, c: 'Bastón', r: 'Bastón +10 % daño', e: '+10 % de daño' }, { n: 'Capa de Magnus', i: '🧥', c: 'Capa', r: 'Capa +15 % vida', e: '+15 % de vida' }, { n: 'Sombrero y traje de Magnus', i: '🎩', c: 'Traje', r: 'Traje +10 % daño y vida', e: '+10 % de daño y +10 % de vida' }];
const prendasPuestas = () => PARTIDA?.atuendo != null ? PRENDAS.slice(0, Math.min(3, PARTIDA.atuendo | 0)) : [];
function ponerPrenda(k) {
  if ((PARTIDA.atuendo | 0) >= k && PARTIDA.atuendo != null) return;
  PRENDA_AV = { txt: `${PRENDAS[k - 1].n}: ${PRENDAS[k - 1].e}`, i: PRENDAS[k - 1].i, fin: performance.now() + 6500, ini: performance.now() };
  PARTIDA.atuendo = k; const sube = vidaMaxima() - P.max; P.max += sube; if (P.hp > 0) P.hp += sube; guardarPartida(); pintarPanel();
}
function avanzaTut() { const t = TUT; if (cajaCompleta()) return; if (t?.dice && t.fase !== 'puerta') t.dice = t.cola.shift() ?? null; }
const pausaTut = () => !!TUT && !!TUT.dice && TUT.fase !== 'puerta';
const avisoG = (q, txt, seg = 9) => { TOAST = { q, txt, t: seg, t0: seg }; };

/* ---------- Frases de enseñanza (una sola vez cada una) ---------- */
const LINEA_TECLA = {
  1: 'Tecla 1: su ataque rápido. Se recarga enseguida y es la que más va a pulsar. Apunte con el ratón y no la suelte.',
  2: 'La tecla 2 suele pegar más fuerte o controlar a los enemigos. Tarda más en recargarse que la 1.',
  3: 'La tecla 3 es de movimiento o de zona: sirve para controlar el terreno y a los grupos.',
  4: 'La 4 es la más fuerte y la más lenta. Guárdela para el momento justo.'
};
const LINEA_ELEM = {
  hielo: 'El hielo suma frío con cada golpe: el enemigo va más lento y recibe más daño. Con seis golpes se congela.',
  fuego: 'El fuego suma una brasa con cada golpe. Con cinco, estalla y también daña a los de al lado.',
  tierra: 'La tierra le da un escudo con cada impacto. Según la habilidad, además frena, aturde o levanta al enemigo.'
};
function lineasNuevas(rol) {   // lo que se explica al recibir la habilidad de esa tecla: la tecla y el elemento, solo si no se dijo antes
  const f = PARTIDA.equipo[rol], L = []; if (!f) return L;
  if (!ense('tecla' + (rol + 1))) { enseña('tecla' + (rol + 1)); if (LINEA_TECLA[rol + 1]) L.push(['buho', LINEA_TECLA[rol + 1]]); }
  const el = FORMAS[f].casa; if (!ense('el_' + el)) { enseña('el_' + el); L.push(['buho', LINEA_ELEM[el]]); }
  return L;
}

/* ---------- Escenas de la pieza ---------- */
const ESCG = {
  g1p: {
    pre: () => [['buho', 'Se calmó... pero no por mucho. Lo siento en las plumas: el Rift respira más tranquilo.'], ['buho', 'Vuelve a hincharse apenas uno baja la guardia. Hay que seguir limpiándolo.'], ['buho', 'Tome esta pluma. Acérquese al libro, pulse E y úsela: así se abre otra página.']],
    pluma: true, post: () => [...lineasNuevas(1), ['buho', 'Y esto, tómelo: un bastón viejo de mi amo. Mejor en su mano que tirado en un rincón.', () => ponerPrenda(1)], ['buho', 'Le da un poco más de daño. No lo pierda: era de él.'], ['buho', 'Ahora el piso 1. Límpielo entero; al terminar podrá volver o seguir bajando.']], sig: 'g2'
  },
  g2p: {
    pre: () => [['buho', 'El piso 1 quedó en silencio. No me gusta ese silencio, pero sirve.'], ['buho', 'Una cosa que conviene saber: cada vez que baja, el Rift cambia. Los miniboss salen al azar, así que no siempre verá los mismos. El jefe del fondo, en cambio, es siempre el mismo.'], ['buho', 'Otra pluma. Úsela en el libro.']],
    pluma: true, post: () => [...lineasNuevas(2), ['buho', 'Para mantener quieto el Rift, mate veinticinco orcos desde ahora. Puede volver cuando quiera o seguir bajando.']], sig: 'g3'
  },
  g3p: {
    pre: () => [['buho', 'Veinticinco. Ahora sí podemos hablar sin que el Rift se vuelva loco.'], ['buho', 'Y la capa de mi amo. Abriga, y aguanta algo más de vida.', () => ponerPrenda(2)], ['buho', 'Esta es la última pluma. Con cuatro hechizos, al menos no baja a ciegas.']],
    pluma: true,
    post: () => [...lineasNuevas(3), ['buho', 'Escuche, y no me pregunte más de lo que sé: hubo una luz. Su hermano gritó algo, no sé qué, y yo desperté en el suelo.'], ['buho', 'Lo demás... es como mirar a través del agua turbia. Algunas cosas creo recordarlas, otras no sé si las soñé.'], ['mago', 'Pergamino, ¿qué fue lo que gritó?'], ['buho', 'No... ¡espere! ¡El Rift se mueve otra vez! Abajo manda Ogchained, el encadenado. Embiste en línea recta: haga que se estrelle contra uno de los cuatro pilares y quedará aturdido casi cuatro segundos.'], ['buho', 'No vuelva hasta matar al jefe que lo gobierna. ¡Vaya, rápido!']],
    tiembla: true, sig: 'g4'
  },
  g5: {
    pre: () => [['buho', '¿Lo venció? ¿A Ogchained? Entonces el Rift respira de verdad por primera vez en días.'], ['buho', 'Y trae algo en la mano... ¿eso es la moneda del jefe? Déjeme verla.'], ['buho', 'Pesa... brilla... mire cómo brilla. Es oro de verdad, de esa clase que... ¿de qué hablaba yo?'], ['mago', 'De la moneda, Pergamino. Y de las hojas de Magnus.'], ['buho', 'Cierto. Las hojas. Démela, yo la guardo. Una moneda así no se anda paseando por ahí.'], ['buho', 'Pero no soy un ingrato. A cambio de esa moneda le puedo enseñar algo. Algo que vale más que ella. Casi.'], ['buho', 'Una ulti. Elíjala en la pantalla del mago (P) y úsela con R. Es un poder grande, de espera larga, que por unos segundos potencia la regla de su elemento.'], ['buho', 'Y para que al menos parezca un mago de verdad: su sombrero y su traje. Póngaselos. Le darán un poco más de todo.', () => ponerPrenda(3)], ['buho', 'Eso fue la lección. Y de aquí en adelante las páginas se pagan: cincuenta monedas cada una. La luz no es gratis.']],
    sig: 'fin'
  },
  oro: {   // a los 50 de oro: cómo comprar y cómo usar el punto libre
    pre: () => [['buho', 'Ya junta cincuenta monedas. Venga, que con eso le entrego otra pluma.'], ['buho', 'Así se compra: me pide una página a mí, yo le doy una pluma, y usted la gasta en el libro con E. Cada pluma vale cincuenta monedas y se acumulan.'], ...(puntosLibres() > 0 ? [['buho', 'Y tiene un punto de mejora sin repartir. Ábralo con P, en la pantalla del mago.']] : [])],
    pluma: true, comprada: true, sig: null
  }
};
function iniciaEsc(k) {
  const e = ESCG[k]; GP = { k, fase: 'pre' }; P.x = BUHO.x + (window.PZ?.on() ? 150 : -300); P.y = BUHO.y - (window.PZ?.on() ? 10 : 20);
  dialogo(e.pre(), () => {
    if (e.pluma) {
      if (e.comprada) { if (PARTIDA.monedas >= AVENTURA.precioCofre) PARTIDA.monedas -= AVENTURA.precioCofre; } if (!(PARTIDA.plumas > 0)) PARTIDA.plumas = (PARTIDA.plumas | 0) + 1;
      GP.fase = 'pluma'; guardarPartida(); pintarPanel(); decir('Pergamino le entrega una pluma. Úsela en el libro (E).'); msgT = 6;
    } else cierraEsc();
  });
}
function cierraEsc() {
  const e = ESCG[GP.k], post = e.post?.() ?? [];
  if (post.length && GP.fase !== 'post') { GP.fase = 'post'; if (e.tiembla) sacudir(10); return dialogo(post, cierraEsc); }
  const k = GP.k; if (k === 'oro') { enseña('oro'); PARTIDA.escOro = 0; }
  else { PARTIDA.guia = e.sig; if (e.sig === 'fin') { PARTIDA.avaro = 1; enseña('oro'); } if (k === 'g2p') PARTIDA.orcos0 = PARTIDA.orcos | 0;
    if (PARTIDA.encadena && e.sig === 'g3') { PARTIDA.encadena = 0; PARTIDA.guia = 'g3p'; } }
  GP = null; guardarPartida();
}
// Pergamino recuerda el consejo del jefe cuando el mago cae contra Ogchained
function recuerdo() { dialogo([['buho', 'Recuerde: cuando Ogchained embiste, hágalo chocar contra un pilar. Se aturde casi cuatro segundos; ahí golpee con todo.']], () => { }); PARTIDA.recuerdo = PARTIDA.runs.length; }
function tickGuia(dt) {
  if (modo !== 'aventura' || TUT || !PARTIDA) return;
  AVENTURA.precioCofre = PARTIDA.alza ? 65 : 50;
  if (TOAST && (TOAST.t -= dt) <= 0) TOAST = null;
  if (RUN && !RUN.cerrada && RUN.tema === 'ogro' && grupo === 'sala' && guiaOn()) { const F = fuerzaRun(); escDano = AVENTURA.danoSalas * F.dano * suaveDano(); escVida = F.vida * suaveVida(); }
  const k = gEtapa(); if (!guiaOn() || DLG || (typeof FIN !== 'undefined' && FIN)) return;
  if (RUN && !RUN.cerrada) return tickRiftGuia(dt, k);
  const enPieza = !RUN && !CARTA && !AVISO && grupo === 'campamento' && !ZSEG && document.getElementById('finRun')?.hidden !== false;
  if (GP && GP.fase === 'pluma' && !(PARTIDA.plumas > 0) && (CARTA || PARTIDA.pendiente)) GP.fase = 'carta';
  if (!enPieza) return;
  if (GP && GP.fase === 'carta' && !PARTIDA.pendiente) { GP.fase = 'x'; cierraEsc(); }
  else if (!GP) {
    const clave = PARTIDA.escOro ? 'oro' : k;
    if (ESCG[clave] && !(PARTIDA.escOro && clave !== 'oro')) iniciaEsc(clave);
    else if (PARTIDA.vuelve === 'derrota' && !ense('hechizo')) { enseña('hechizo'); dialogo([['buho', '¿Está bien? No se asuste: no se murió. Es el hechizo de mi amo.'], ['buho', 'Magnus dejó un conjuro en el Rift: cuando a uno le queda un hilo de vida, lo trae de vuelta a la pieza. Mi amo es tan listo, tan precavido... a veces hasta me da rabia.'], ['buho', 'Así que explore sin miedo. Aquí abajo nadie se muere de verdad; solo se pierde el tiempo.']], () => { }); }
    else if (k === 'g4' && PARTIDA.vuelve === 'derrota' && PARTIDA.recuerdo !== PARTIDA.runs.length) recuerdo();
  }
}
/* ---------- Dentro del Rift ---------- */
const portalLlamado = (x, y) => ({ entrada: 'volver', llamado: true, x, y, t: 0 });
function llamar(modo) {
  if (modo === 'opc') modo = 'forzado';   // mientras Pergamino enseña no se puede seguir bajando
  if (!RUN || RUN.llamado === 'forzado') return; RUN.llamado = modo; const c = { x: CX, y: CY };
  if (modo === 'opc') { PORTALES.push(portalLlamado(CX + 210, CY - 40)); decir('Pergamino llama desde la pieza. Puede volver (portal, E) o seguir bajando.'); }
  else { PORTALES = [portalLlamado(c.x, dist(P, c) < 110 ? c.y - 190 : c.y)]; decir('Pergamino llama: el Rift se calmó por ahora. Portal a la pieza (E).'); }
  msgT = 6;
}
function spawnOrcos(n) {
  // repartidos en un arco ancho y con distancia mínima entre sí, para que un ataque en área no los barra a todos
  const puestos = [], aMin = 170; let a0 = azar(0, TAU);
  for (let t = 0; t < 30; t++) { const x = P.x + Math.cos(a0) * 520, y = P.y + Math.sin(a0) * 460; if (x > 60 && x < MW - 60 && y > 80 && y < MH - 60) break; a0 = azar(0, TAU); }
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0;
    for (let t = 0; t < 40; t++) { const a = a0 + azar(-1.5, 1.5), d = azar(380, 700); x = lim(P.x + Math.cos(a) * d, 50, MW - 50); y = lim(P.y + Math.sin(a) * d * .85, 80, MH - 50); if (puestos.every(q => Math.hypot(q.x - x, q.y - y) > aMin) && Math.hypot(P.x - x, P.y - y) > 300) break; }
    puestos.push({ x, y }); crear('orco', x, y); const e = E[E.length - 1]; e.hp = e.max = e.max * AVENTURA.vidaHorda;
  }
}
function tickRiftGuia(dt, k) {
  const vivos = E.filter(e => !e.muerto && !e.d.objeto).length;
  if (k === 'g1' && RUN.g1) {   // los 10 primeros orcos, de a poco: 2, 3 y 5
    const s = RUN.g1; s.t += dt;
    if (s.f === 0 && s.t > .6) { spawnOrcos(2); s.f = 1; avisoG('buho', 'Pulse la tecla 1 sobre los orcos. Apunte con el ratón.', 12); }
    else if (s.f === 1 && !vivos && s.t > 2) { spawnOrcos(3); s.f = 2; avisoG('buho', 'Espacio: voltereta. Esquive justo cuando un orco levante el arma.', 12); }
    else if (s.f === 2 && !vivos) { spawnOrcos(5); s.f = 3; avisoG('buho', 'Último grupo. Combine el ataque con la voltereta.', 8); }
    if (TOAST && TOAST.txt.startsWith('Pulse la tecla 1') && (RUN.c0 | 0) >= 2) TOAST = null;
    if (TOAST && TOAST.txt.startsWith('Espacio') && (RUN.vol | 0) >= 1) TOAST = null;
  }
  if (!ense('pocion') && RUN.pociones > 0 && P.hp > 0 && P.hp < P.max * .4) { enseña('pocion'); avisoG('buho', 'Poca vida: pulse Q para beber una poción.', 9); }
  if (!ense('oro') && !RUN.llamado && k !== 'g1' && PARTIDA.monedas >= AVENTURA.precioCofre && !vivos && RUN.sala <= salasRun()) { RUN.llamado = 'forzado'; PARTIDA.escOro = 1; PORTALES = [portalLlamado(CX, dist(P, { x: CX, y: CY }) < 110 ? CY - 190 : CY)]; decir('Pergamino lo llama: ya junta cincuenta monedas. Portal a la pieza (E).'); msgT = 6; }
}
{
  const m0 = alMorir; alMorir = function (e) {
    const cuenta = modo === 'aventura' && RUN && !RUN.cerrada && RUN.tema === 'ogro' && gEtapa() && !(e.d.objeto || e.d.jefe);
    m0(e); if (!cuenta) return;
    const A = PARTIDA, k = A.guia; A.orcos = (A.orcos | 0) + 1;
    if (k === 'g1' && A.orcos >= GUIA.n1) llamar('forzado');
    else if (k === 'g3' && !RUN.llamado && A.orcos - (A.orcos0 | 0) >= GUIA.n2) llamar('opc');
  };
  // Piso de enseñanza: el chamán mayor invoca solo 1 vez (si no, el piso no termina y el conteo se infla)
  const i0 = tickInvoca; tickInvoca = function (dt) {
    const e = gEtapa() && RUN?.tema === 'ogro' ? E.find(x => x.d.jefe && !x.d.solo && !x.muerto) : null; if (!e) return i0(dt);
    const antes = e.cdL; i0(dt); if (e.cdL === AVENTURA.invocaCada && antes !== AVENTURA.invocaCada) { e.nInv = (e.nInv | 0) + 1; if (e.nInv >= 1) e.cdL = 1e9; }
  };
  const h0 = tickHordas; tickHordas = function (dt) { return RUN?.g1 ? false : h0(dt); };
  const s0 = salaLimpia; salaLimpia = function () {
    s0(); const k = gEtapa(); if (!k || !RUN || RUN.tema !== 'ogro' || RUN.sala > salasRun()) return;
    const sale = { x: CX + 210, y: CY - 40 };
    if (RUN.sala === salasRun() && ['g1', 'g2', 'g3'].includes(k)) { RUN.llamado = 'forzado'; PORTALES = [portalLlamado(CX, CY - 190)]; if (k === 'g2') PARTIDA.encadena = 1; decir('Pergamino llama: antes del jefe hay que volver a la pieza (E).'); msgT = 6; }
    else if (RUN.llamado === 'forzado') PORTALES = [portalLlamado(CX, CY - 190)];
    else if ((k === 'g2' && RUN.sala === 1) || RUN.llamado === 'opc') { RUN.llamado = 'forzado'; PORTALES = [portalLlamado(CX, CY - 190)]; decir('Pergamino llama: hay que volver a la pieza (E).'); msgT = 6; }
  };
  const e0 = empezarRun; empezarRun = function (t) {
    e0(t); const k = gEtapa(); if (!k || t !== 'ogro' || !RUN) return;
    if ((k === 'g3' || k === 'g4') && RUN.sala === 1) entrarSala(2, P.hp);   // retoma cerca de donde iba
    if (k === 'g1' && RUN.sala === 1) {
      E.length = 0; RUN.g1 = { f: -1, t: 0 }; const el = FORMAS[PARTIDA.equipo[0]]?.casa, L = [['buho', LINEA_TECLA[1]]];
      if (el && !ense('el_' + el)) { enseña('el_' + el); L.push(['buho', LINEA_ELEM[el]]); } enseña('tecla1');
      L.push(['buho', 'Vienen orcos en grupos chicos. Mate diez y el Rift se calma.']); dialogo(L, () => { RUN.g1.f = 0; });
    }
  };
  const c0 = cruzarPortal; cruzarPortal = function (O) {
    const k = gEtapa();
    if (O.llamado) { if (!PARTIDA.escOro && ['g1', 'g2', 'g3'].includes(k)) PARTIDA.guia = k + 'p'; cerrarRun('abandonó'); AVISO = null; PARTIDA.vuelve = null; msgT = 0; guardarPartida(); return campamento(); }
    if (k && !RUN && O.entrada === 'rift' && ['g2', 'g3', 'g4'].includes(k) && !faltanCofres()) return empezarRun('ogro');
    if (k === 'g4' && RUN && RUN.cerrada && RUN.tema === 'ogro') { PARTIDA.guia = 'g5'; guardarPartida(); return campamento(); }
    return c0(O);
  };
  const t0 = tickInicio; tickInicio = function (dt) { t0(dt); tickGuia(dt); };
  const a0 = actualizar; actualizar = function (dt) { if (DLG || pausaTut()) return; a0(dt); };
  const l0 = lanzar; lanzar = function (i) { const r = l0.apply(this, arguments); if (RUN && i === 0) RUN.c0 = (RUN.c0 | 0) + 1; return r; };
  const v0 = voltereta; voltereta = function () { const r = v0.apply(this, arguments); if (RUN) RUN.vol = (RUN.vol | 0) + 1; return r; };
}
/* ---------- Plumas: se compran a Pergamino y se gastan en el libro ---------- */
function comprarPluma(serie) {
  let n = 0; const tope = serie ? Math.max(1, cuantosJuntos()) : 1;
  while (n < tope) { if ((PARTIDA.gratis | 0) > 0) PARTIDA.gratis--; else if (PARTIDA.monedas >= AVENTURA.precioCofre) PARTIDA.monedas -= AVENTURA.precioCofre; else break; PARTIDA.plumas = (PARTIDA.plumas | 0) + 1; n++; }
  if (!n) return decir(`Faltan ${AVENTURA.precioCofre - PARTIDA.monedas} monedas`);
  guardarPartida(); pintarPanel(); decir(guiaOn() ? 'Pergamino le entrega una pluma. Úsela en el libro (E).' : `Pergamino le entrega ${n === 1 ? 'una pluma' : n + ' plumas'}. Úsela en el libro (E).`); msgT = 5;
}
function usarPluma() {
  if (!(PARTIDA.plumas > 0) || CARTA) return; PARTIDA.plumas--; PARTIDA.gratis = (PARTIDA.gratis | 0) + 1;
  if (!abrirCofre() || PARTIDA.pendiente?.dorado) { PARTIDA.plumas++; PARTIDA.gratis--; }
  guardarPartida();
}
/* ---------- Pantalla ---------- */
function guiaObj() {
  const k = gEtapa(); if (!k || RUN || TUT) return null; const n = PARTIDA.orcos | 0;
  if (PARTIDA.plumas > 0) return ['libro', 'Libro del atril', 'Usar la pluma (E)'];
  if (PARTIDA.escOro) return ['buho', 'Pergamino', 'Hablar con Pergamino'];
  return { g1p: ['buho', 'Pergamino', 'Hablar con Pergamino'], g2p: ['buho', 'Pergamino', 'Hablar con Pergamino'], g3p: ['buho', 'Pergamino', 'Hablar con Pergamino'], g5: ['buho', 'Pergamino', 'Hablar con Pergamino'],
    g1: ['rift', 'El Rift', `Matar 10 orcos (${Math.min(n, GUIA.n1)} de ${GUIA.n1})`], g2: ['rift', 'El Rift', 'Limpiar el piso 1'], g3: ['rift', 'El Rift', `Orcos: ${Math.min(n - (PARTIDA.orcos0 | 0), GUIA.n2)} de ${GUIA.n2}`], g4: ['rift', 'El Rift', 'Vencer a Ogchained'] }[k] ?? null;
}
function pintaGuia() {
  const k = gEtapa(); if (TUT || (typeof FIN !== 'undefined' && FIN) || !PARTIDA) return;
  if (RUN && !RUN.cerrada && ['g1', 'g2', 'g3', 'g4'].includes(k)) {
    const n = PARTIDA.orcos | 0, m = n - (PARTIDA.orcos0 | 0);
    const [a, b] = RUN.llamado === 'forzado' ? ['Portal de Pergamino abierto', 'E: volver a la pieza'] : { g1: [`Orcos: ${Math.min(n, GUIA.n1)} de ${GUIA.n1}`, 'Calme el Rift'], g2: ['Limpie el piso 1', 'Al terminar: volver a la pieza'], g3: [`Orcos: ${Math.min(m, GUIA.n2)} de ${GUIA.n2}`, RUN.llamado === 'opc' ? 'Puede volver o seguir bajando' : 'Siga limpiando el Rift'], g4: ['Venza al jefe del Rift', 'No vuelva antes'] }[k];
    const w = 250, x = VW / 2, y = 14; g.save(); g.fillStyle = 'rgba(14,11,8,.78)'; g.strokeStyle = 'rgba(240,212,138,.7)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y, w, 48, 8); g.fill(); g.stroke(); g.restore();
    texto(a, x, y + 22, 18, '#f0d48a'); texto(b, x, y + 40, 13, '#cfc6b2');
  }
  if ((PARTIDA.plumas | 0) > 0) texto(`Plumas: ${PARTIDA.plumas}`, VW - 16, 76, 15, '#f0d48a', 'right');
  if (PRENDA_AV) {   // lo que da la prenda recibida, con la cifra: no depende de la frase de Pergamino
    const n = performance.now(); if (n > PRENDA_AV.fin) PRENDA_AV = null; else { const a = Math.min(1, (n - PRENDA_AV.ini) / 300, (PRENDA_AV.fin - n) / 500); g.save(); g.globalAlpha = a; g.font = '700 20px Cinzel,serif'; const w = Math.max(360, g.measureText(PRENDA_AV.txt).width + 90), x = (VW - w) / 2, y = 78;
      g.fillStyle = 'rgba(14,11,8,.93)'; g.strokeStyle = '#f0d48a'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, 52, 10); g.fill(); g.stroke(); if (PRENDA_AV.i === '🪄') { g.strokeStyle = '#a9743c'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 20, y + 40); g.lineTo(x + 38, y + 14); g.stroke(); g.fillStyle = '#7fd4ff'; g.fillRect(x + 36, y + 8, 7, 7); } else texto(PRENDA_AV.i, x + 30, y + 34, 24, '#f0d48a'); texto(PRENDA_AV.txt, x + 56, y + 33, 20, '#f0d48a', 'left'); g.restore(); } }
  if (TOAST) {   // aviso corto de Pergamino con su cara: no detiene el juego
    const C = CARAS[TOAST.q], a = Math.min(1, TOAST.t / .5, (TOAST.t0 - TOAST.t) / .3), w = 400, h = 74, x = 20, y = VH - 250;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(14,11,8,.9)'; g.strokeStyle = C.color; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); g.stroke();
    if (C.img.complete && C.img.naturalWidth) { g.save(); g.beginPath(); g.roundRect(x + 8, y + 8, 58, 58, 6); g.clip(); const [sx, sy, sw, sh] = C.rec; g.drawImage(C.img, sx, sy, sw, sh, x + 8, y + 8, 58, 58 * sh / sw > 58 ? 58 : 58 * sh / sw); g.restore(); }
    g.font = '600 15px sans-serif'; const L = []; let l = ''; for (const p of TOAST.txt.split(' ')) { if (g.measureText(l + ' ' + p).width > w - 92 && l) { L.push(l); l = p; } else l = l ? l + ' ' + p : p; } L.push(l);
    L.forEach((s, i) => texto(s, x + 78, y + 28 + i * 20 - (L.length > 2 ? 6 : 0), 15, '#ece5d6', 'left')); g.restore();
  }
}
function pintaDlg() {
  if (!DLG) return; const [q, txt] = DLG.L[DLG.i];
  cajaDialogo(q, txt, RUN ? null : q === 'mago' ? { x: P.x, y: P.y, alto: 95 } : { x: BUHO.x, y: BUHO.y, alto: 140 });
}
{
  const h0 = hudAventura; hudAventura = function () { h0.apply(this, arguments); pintaGuia(); pintaDlg(); };
  const o0 = ordenAventura; ordenAventura = function (orden) {   // el libro brilla si hay una pluma por usar
    o0(orden); if ((PARTIDA?.plumas | 0) > 0 && !RUN && grupo === 'campamento' && !ZSEG && !CARTA) orden.push({ y: 1e9, p: () => { const p = .5 + .5 * Math.sin(T * 4); luz(COFRE.x, COFRE.y - 40, 90 + 18 * p, .35 + .25 * p, '255,224,140'); } });
  };
  addEventListener('pointerdown', ev => {
    if (modo !== 'aventura' || pausado) return;
    if (DLG) { ev.stopImmediatePropagation(); ev.preventDefault(); avanzaDlg(); }
    else if (pausaTut()) { ev.stopImmediatePropagation(); ev.preventDefault(); avanzaTut(); }
  }, true);
}
function dlgTecla(ev) {   // se llama desde el manejador de teclas de aventura.js (antes que nada)
  if (!DLG || modo !== 'aventura' || pausado) return false; const k = ev.key.toLowerCase();
  if (k === 'e' || k === ' ' || k === 'enter') { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) avanzaDlg(); return true; }
  return ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) ? (ev.stopImmediatePropagation(), true) : false;
}
