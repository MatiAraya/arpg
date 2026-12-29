'use strict';
// Pergamino avisa al acercarse a un portal elemental por primera vez (frases provisorias)
const AVISO_ELEM = AVISO_BIOMA;   // frases de Pergamino por bioma (ahora en frases.js)
{
  const base = tickInicio;
  tickInicio = function (dt) {
    base(dt);
    if (modo !== 'aventura' || RUN || TUT || CARTA || grupo !== 'campamento') return;
    PARTIDA.hint ??= {};
    for (const O of PORTALES) if (O.tema && AVISO_ELEM[O.tema] && abierto(O.tema) && !PARTIDA.hint[O.tema] && dist(P, O) < 230) { PARTIDA.hint[O.tema] = 1; msg = `Pergamino: «${AVISO_ELEM[O.tema]}»`; msgT = 5; }
  };
}
// Un solo Rift que baja: cada zona son 2 pisos de monstruos y el del jefe; hay más bichos por piso
for (const R of Object.values(RUNS)) R.salas = 2;
AVENTURA.densidad *= 1.3;
