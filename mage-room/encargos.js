'use strict';
/* Encargos de Pergamino: cuando ya no quedan ultis por abrir, siempre hay una misión. Una a la vez, con meta y premio.
   También anota cuánta vida le quedaba al boss en una derrota y el mejor intento.
   Para sacarlo: borrar este archivo y su <script> en index.html; el libro y el recuadro Objetivo vuelven solos a lo de antes. */
const ENCARGO = { premio: 40, premioTier2: 50 };      // una página cuesta 50
(() => {
  const ES3 = ['hielo', 'fuego', 'tierra'], jefe = t => ENEMIGOS[RUNS[t].boss].nombre, el = e => ELEMENTOS[e].nombre.toLowerCase();
  const TIPOS = {
    // Un boss que todavía no suelta su moneda en el tier en que está
    boss: { crear: () => { const t = Object.keys(RUNS).find(t => abierto(t) && !(PARTIDA.mon ?? {})[`${t}|${tierDe(t)}`] && !(PARTIDA.vencidos[t] && tierDe(t) === RUNS[t].tier)); return t && { t, tier: tierDe(t) }; },
      ver: q => ({ t: `Vencer a ${jefe(q.t)}`, d: `${RUNS[q.t].nombre}, dificultad ${q.tier}.`, f: '«Ese bicho le debe oro a este nido desde que Magnus lo soltó.»', tema: q.t }), premio: ENCARGO.premioTier2,
      run: (q, r) => r.gana && r.tema === q.t && r.tier >= q.tier },
    // Ganar con un solo elemento
    elemento: { crear: n => { for (let i = 0; i < 3; i++) { const e = ES3[(n + i) % 3]; if (Object.keys(PARTIDA.tengo).filter(f => FORMAS[f]?.casa === e).length >= 2) return { e }; } },
      ver: q => ({ t: `Vencer a un jefe solo con ${el(q.e)}`, d: `Cualquier rift, con 2 o más habilidades equipadas y todas de ${el(q.e)}.`, f: '«Su hermano probaba un solo elemento a la vez. Salía más barato.»' }), premio: ENCARGO.premio,
      run: (q, r) => { const K = PARTIDA.equipo.filter(Boolean); return r.gana && K.length >= 2 && K.every(f => FORMAS[f].casa === q.e); } },
    // La criatura del bestiario más cerca de completarse
    bestia: { crear: () => { const B = PARTIDA.bestia ?? {}, L = Object.values(RUNS).flatMap(R => (R.horda ?? []).map(k => [k, B[k] || 0])).filter(([k, v]) => ENEMIGOS[k] && !ENEMIGOS[k].objeto && v > 0 && v < 100).sort((a, b) => b[1] - a[1])[0]; return L && { k: L[0], de: L[1], meta: Math.min(30, 100 - L[1]) }; },
      ver: q => ({ t: `Vencer ${q.meta} ${q.meta === 1 ? 'vez' : 'veces'} a ${ENEMIGOS[q.k].nombre}`, d: 'Cuenta para el bestiario.', f: '«Faltan hojas en ese capítulo, y el papel no se paga solo.»' }), premio: ENCARGO.premio,
      va: q => [Math.min(q.meta, (PARTIDA.bestia?.[q.k] || 0) - q.de), q.meta] },
    // Ganar sin tomar pociones
    pociones: { crear: () => ({}),
      ver: () => ({ t: 'Vencer a un jefe sin pociones', d: 'Cualquier rift, de principio a fin.', f: '«Las pociones se cuentan. Todas.»' }), premio: ENCARGO.premio,
      run: (q, r) => r.gana && r.pociones >= PERSONAJE.pociones },
    // Subir de rango una habilidad que ya se lleva
    rango: { crear: () => { const f = PARTIDA.equipo.filter(Boolean).filter(f => NIVELES_HAB[nivelDe(f)]).sort((a, b) => nivelDe(a) - nivelDe(b))[0]; return f && { f, n: nivelDe(f) + 1 }; },
      ver: q => ({ t: `Subir ${FORMAS[q.f].nombre} a rango ${['', 'I', 'II', 'III', 'IV', 'V'][q.n] ?? q.n}`, d: 'Se mejora en el libro del atril, con copias y monedas.', f: '«Una página gastada vale más que una nueva. No se lo cuente a nadie.»' }), premio: ENCARGO.premio,
      va: q => [(PARTIDA.tengo[q.f]?.nivel ?? 0) >= q.n ? 1 : 0, 1] } };
  const ORDEN = ['boss', 'elemento', 'bestia', 'pociones', 'rango'];
  const libre = () => { const A = PARTIDA; return !A.tut && A.equipo.some(Boolean) && !(A.moneda ?? []).length && !(A.ultiFichas | 0) && Object.values(ultisAb()).every(Boolean); };
  function actual() {
    const A = PARTIDA; if (A.encargo && TIPOS[A.encargo.tipo] && !(A.encargo.f && !A.tengo[A.encargo.f])) return A.encargo;
    A.encargo = null; const n = A.encN | 0;
    for (let i = 0; i < ORDEN.length; i++) { const tipo = ORDEN[(n + i) % ORDEN.length], q = TIPOS[tipo].crear(n); if (q) { A.encargo = { tipo, ...q, listo: 0 }; guardarPartida(); return A.encargo; } }
    return null;
  }
  const va = q => TIPOS[q.tipo].va?.(q) ?? [q.listo ? 1 : 0, 1];
  // Lo que muestran el menú de Pergamino y el recuadro Objetivo
  window.encargo = () => {
    if (!libre()) return null; const q = actual(); if (!q) return null;
    const T = TIPOS[q.tipo], v = T.ver(q), [a, b] = va(q); return { ...v, premio: T.premio, a, b, listo: a >= b };
  };
  window.cobrarEncargo = () => {
    const e = window.encargo(); if (!e?.listo) return null;
    PARTIDA.monedas += e.premio; do PARTIDA.encN = (PARTIDA.encN | 0) + 1; while (PARTIDA.encargo && ORDEN[(PARTIDA.encN - 1) % ORDEN.length] !== PARTIDA.encargo.tipo); PARTIDA.encargo = null;      // sigue desde el tipo recién cobrado, para no repetirlo
    guardarPartida(); return e;
  };
  const _cerrar = cerrarRun; cerrarRun = function (fin) {
    if (!RUN || RUN.cerrada) return _cerrar(fin);
    const R = { gana: fin === 'completó', tema: RUN.tema, tier: RUN.tier, pociones: RUN.pociones }, b = fin === 'cayó' && GRUPOS[grupo]?.solo ? E.find(e => e.d.solo && !e.muerto) : null;
    const pide = PARTIDA.encargo ?? (libre() ? actual() : null);
    _cerrar(fin); const r = PARTIDA.runs[PARTIDA.runs.length - 1], notas = [];
    if (b && r) {
      const pc = Math.max(1, Math.ceil(100 * b.hp / b.max)), k = `${R.tema}|${R.tier}`, M = PARTIDA.intentos ??= {}, antes = M[k];
      r.jefe = { pc, antes: antes ?? null }; if (antes === undefined || pc < antes) M[k] = pc;
    }
    if (pide && !pide.listo && TIPOS[pide.tipo].run?.(pide, R)) { pide.listo = 1; if (RUN.notas) RUN.notas.push('Misión de Pergamino cumplida'); }      // aventura.js pasa RUN.notas al resumen
    guardarPartida();
  };
  window.lineaJefe = r => !r.jefe ? '' : `Al jefe le quedaba ${r.jefe.pc} % de la vida` + (r.jefe.antes === null ? '' : r.jefe.pc < r.jefe.antes ? '. Es el mejor intento' : `. Mejor intento: ${r.jefe.antes} %`);
})();
