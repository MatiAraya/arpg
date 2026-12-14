// ===== Pisos de la Cripta (el Rift del primer pueblo) =====
// Por ahora todos los pisos reutilizan el mapa de la cripta; cambian los jefes, la fuerza de las criaturas y el color.
// xp: multiplicador de experiencia. La vida y el golpe de las criaturas salen de su NIVEL (src/combate.js: nivelPiso). jefes: posiciones de los jefes en la sala del fondo.
export const MAX_PISO = 15;   // pisos de la Cripta: se desbloquean de a 5 (el 5 se abre con la llave de 3 piezas)

export const PISOS = {
  // jefes: primero los guardianes menores (mini) y al final el jefe del piso. drop = pieza de equipo que suelta el guardián (una vez)
  1: { nombre: 'Piso 1', xp: 1, tint: null,
       jefes: [{ t: 'mini_c1', mini: true, tema: 'melee', drop: 'casco_cripta' }, { t: 'mini_c2', mini: true, tema: 'mago', drop: 'armadura_cripta' }, { t: 'mini_c3', mini: true, tema: 'arquero', drop: 'perneras_cripta' },
               { t: 'jefe', tema: 'melee', kit: ['slam', 'lunge', 'chain'] }], cofre: 'arma' },
  // tema: tipo/afinidad del jefe (melee = guerrero, mago, arquero): cuando suelta un arma, la de esa clase es 50 % más probable (ver claseArma).
  // Regla (Matías, 9-dic): cada piso tiene un jefe de cada tipo (guerrero, arquero, mago); los pisos 5, 10 y 15 suman un supremo.
  2: { nombre: 'Piso 2', xp: 1.15, tint: 0xd2c4ff, sustituye: { soldado: 'zombi' },
       jefes: [{ t: 'mini_p2a', mini: true, tema: 'melee' }, { t: 'mini_p2b', mini: true, tema: 'arquero' }, { t: 'jefe_zombi', tema: 'mago', mision: 'caja_mercader' }], cofre: 'oro' },
  3: { nombre: 'Piso 3', xp: 1.3, tint: 0xc4ffe0, sustituye: { soldado: 'orco', arquero: 'chaman' },
       jefes: [{ t: 'mini_p3a', mini: true, tema: 'mago' }, { t: 'mini_p3b', mini: true, tema: 'arquero' }, { t: 'jefe_ogro', tema: 'melee' }], cofre: 'oro' },
  4: { nombre: 'Piso 4', xp: 1.5, tint: 0xffcbb8, sustituye: { soldado: 'orco', arquero: 'chaman' },
       jefes: [{ t: 'jefe_t1', tema: 'melee' }, { t: 'jefe_t2', tema: 'mago' }, { t: 'jefe_t3', tema: 'arquero' }], cofre: 'oro', llave: true, todos: true }
};

// ---- Pisos 5 a 15 ----
// Piso 5: el corazón del Rift roto. Al vencerlo la Cripta "se limpia": los pisos 1-5 vuelven a la normalidad.
// Pisos 6-15: criaturas más duras; el Rift sigue corrompido (no-muertos) hasta purgar su tramo (supremos del 10 y del 15). Tres jefes por piso (guerrero, arquero, mago; el principal rota) y un supremo en el 10 y el 15.
// Pisos 6-10 (Matías, 9-dic): dos jefes comparten sala (junto = índice del jefe con el que pelea al lado). Vencerlos es opcional; solo el supremo cierra la escalera.
// Sub jefes (Matías, 9-dic: "es muy poco"): desde el piso 6, además dos sub jefes (escolta) en salas propias. En los pisos con un artesano
// atrapado, uno de ellos es su carcelero y está en la sala del artesano (artesano: true). Sueltan menos botín que un jefe (BOTIN_JEFE).
export const PISOS_ARTESANO = [6, 8, 10, 11, 13, 14];   // = oficios.js ARTESANOS[].piso
const TINTES = [0xd8ffd0, 0xffd8c0, 0xc8d8ff, 0xffe0f0, 0xd0f0ff];
PISOS[5] = { nombre: 'Piso 5 · Corazón del Rift', xp: 1.8, tint: 0xe8b8ff, sustituye: { soldado: 'orco', arquero: 'chaman' },
  jefes: [{ t: 'mini_rift1', mini: true, tema: 'melee' }, { t: 'mini_rift2', mini: true, tema: 'mago' }, { t: 'mini_rift3', mini: true, tema: 'arquero' }, { t: 'jefe_rift' }], cofre: 'oro', rift: true };   // el supremo cierra el piso (los guardianes son opcionales)
for (let n = 6; n <= 15; n++) {
  const k = n - 5, tipos = [['_g', 'melee'], ['_a', 'arquero'], ['_m', 'mago']], prin = n % 3;
  const orden = [...tipos.filter((_, i) => i !== prin), tipos[prin]];
  let jefes = orden.map(([suf, tema], i) => ({ t: 'p' + n + suf, tema, mini: i < 2 }));
  if (n % 5 === 0) {   // piso de supremo: los tres pasan a guardianes y el supremo es el principal
    jefes = jefes.map(j => Object.assign(j, { mini: true }));
    jefes.push({ t: 'supremo_' + n });
    if (n === 10) { jefes[0].junto = 3; jefes[1].junto = 3; }   // dos guardianes acompañan al supremo
  } else if (n <= 9) jefes[1].junto = 2;   // dos jefes juntos en la sala del principal
  const sub = PISOS_ARTESANO.includes(n) ? [['_c', 'melee', true], orden[0]] : [orden[0], orden[1]];
  const escoltas = sub.map(([suf, tema, art]) => Object.assign({ t: 'e' + n + suf, tema, mini: true, escolta: true }, art ? { artesano: true } : {}));
  jefes.forEach(j => { if (j.junto !== undefined) j.junto += escoltas.length; });   // los sub jefes van primero: corre los índices
  jefes = [...escoltas, ...jefes];
  PISOS[n] = { nombre: 'Piso ' + n, xp: +(1.8 + 0.35 * k).toFixed(2),
    tint: TINTES[n % 5], sustituye: n <= 10 ? { soldado: ['soldado', 'zombi'], arquero: 'arquero' } : { soldado: ['soldado', 'zombi', 'zombi'], arquero: 'arquero' },   // tramo corrompido: no-muertos
    jefes, cofre: n % 5 === 0 ? 'esencia' : 'materiales' };
}

// Hallazgos (Matías, 14-dic): los pisos sin artesano esconden algo cerca de la entrada, una sola vez por personaje.
// Así todos los pisos del 6 al 15 tienen algo que buscar: artesano (6, 8, 10, 11, 13, 14), hallazgo (7, 9, 12) y supremo (10, 15).
export const HALLAZGOS = {
  7:  { hint: '[E] Abrir el alijo del arsenal', aviso: '¡Alijo del arsenal! Una pieza rara de equipo', color: '#7ea7d8' },
  9:  { hint: '[E] Recoger el tomo olvidado', aviso: '¡Un tomo de técnica! Léelo desde tu mochila (I)', color: '#c8a8ff' },
  12: { hint: '[E] Abrir el cofre del alquimista', aviso: '¡Cofre del alquimista! Esencias del Rift', color: '#b888ff' }
};

// Escaleras (Matías, 9-dic): bajar es libre, salvo del 4 al 5 (llave de 3 fragmentos) y en los pisos múltiplos de 5 (vencer al supremo)
export const escaleraLibre = (c, piso) => {
  const cr = c.cripta || {};
  if (piso >= MAX_PISO) return false;
  if (piso === 4) return !!cr.piso5;
  if (piso % 5 === 0) return !!((cr.pisos || {})[piso] || {}).completo || (cr.completado || 0) >= piso;
  return true;
};
// Piso más profundo al que se puede entrar desde el pueblo: el más hondo al que llegaste (o el siguiente al último completado), respetando los bloqueos
export const pisoMaxEntrada = c => {
  const cr = c.cripta || {};
  let max = Math.max(cr.alcanzado || 1, Math.min((cr.completado || 0) + 1, MAX_PISO));
  for (let p = 1; p < max; p++) if (!escaleraLibre(c, p) && (cr.alcanzado || 1) <= p) { max = p; break; }
  return Math.min(max, MAX_PISO);
};

// Probabilidad de que un guardián (mini) o jefe suelte equipo (Matías, 9-dic): solo desde el piso 3, sube por piso.
// Si suelta: 40 % arma de una clase al azar, 60 % casco, armadura o perneras. Piso 2 no suelta equipo.
export const PROB_EQUIPO = { 3: [0.15, 0.20], 4: [0.25, 0.30], 5: [0.30, 0.35] };   // [guardián, jefe]
export const probEquipo = (piso, mini) => (PROB_EQUIPO[piso] || [0, 0])[mini ? 0 : 1];
// Clase del arma que suelta un jefe: al azar entre las 3, pero la clase afín al jefe (su tema) pesa AFINIDAD veces más
export const AFINIDAD = 1.5;   // +50 %: con afinidad, 43 % su clase y 28,5 % cada una de las otras; sin afinidad, 33 % cada una
export const TEMA_CLASE = { melee: 'guerrero', mago: 'mago', arquero: 'arquero' };
export const pesosArma = tema => ['guerrero', 'arquero', 'mago'].map(cl => [cl, cl === TEMA_CLASE[tema] ? AFINIDAD : 1]);
export const claseArma = tema => {
  const pesos = pesosArma(tema), total = pesos.reduce((a, b) => a + b[1], 0);
  let r = Math.random() * total;
  for (const [cl, w] of pesos) { if ((r -= w) < 0) return cl; }
  return pesos[pesos.length - 1][0];
};

// Probabilidad de que las criaturas suelten un hueso antiguo (desde el piso 2)
export const HUESO_DROP = { soldado: 0.12, arquero: 0.15, zombi: 0.14, orco: 0.12, chaman: 0.15 };

// Botín de materiales por criatura: [objeto, probabilidad, desde qué piso]
// Solo se sueltan con el Rift calmado (pisos 6+ o ya vencido el piso 5). Con el Rift corrompido (pisos 1-5) se suelta BASURA_RIFT.
export const BOTIN = {
  soldado: [['mineral_hierro', 0.28, 1], ['cuero_crudo', 0.14, 1]],
  orco:    [['mineral_hierro', 0.3, 1], ['cuero_crudo', 0.25, 1]],
  arquero: [['tela_rustica', 0.18, 1], ['cuero_crudo', 0.12, 1]],
  chaman:  [['tela_rustica', 0.3, 1], ['esencia_rift', 0.04, 6]],
  zombi:   [['tela_rustica', 0.2, 1], ['mineral_hierro', 0.12, 1]],
  goblin:  [['mineral_hierro', 0.3, 1], ['tela_rustica', 0.2, 1], ['esencia_rift', 0.03, 6]],
  diablillo: [['tela_rustica', 0.3, 1], ['esencia_rift', 0.06, 6]],
  orco_bruto: [['mineral_hierro', 0.35, 1], ['cuero_crudo', 0.25, 1]],
  arquero_orco: [['cuero_crudo', 0.25, 1], ['tela_rustica', 0.15, 1]],
  zombi_menor: [],
  zombi_siervo: []
};
// Rift corrompido: restos de no-muertos, útiles solo para vender
export const BASURA_RIFT = {
  soldado: [['ceniza_funeraria', 0.4], ['colmillo_podrido', 0.2], ['mortaja_raida', 0.12]],
  orco:    [['ceniza_funeraria', 0.35], ['colmillo_podrido', 0.25], ['mortaja_raida', 0.15], ['amuleto_marchito', 0.02]],
  arquero: [['mortaja_raida', 0.35], ['ceniza_funeraria', 0.25], ['colmillo_podrido', 0.1]],
  chaman:  [['mortaja_raida', 0.3], ['colmillo_podrido', 0.25], ['amuleto_marchito', 0.04]],
  zombi:   [['ceniza_funeraria', 0.4], ['colmillo_podrido', 0.3], ['mortaja_raida', 0.15]]
};
// Rift purgado (pisos 1-5 tras vencer al Corazón): criaturas que ya no son no-muertos y solo sueltan trofeos baratos para vender
export const BOTIN_PURGADO = {
  goblin:  [['cuerno_duende', 0.35], ['trapo_tosco', 0.3]],
  orco:    [['colmillo_orco', 0.35], ['trapo_tosco', 0.25], ['totem_tosco', 0.03]],
  chaman:  [['trapo_tosco', 0.3], ['totem_tosco', 0.06]],
  orco_bruto:   [['colmillo_orco', 0.45], ['trapo_tosco', 0.25], ['totem_tosco', 0.05]],
  arquero_orco: [['colmillo_orco', 0.3], ['trapo_tosco', 0.3], ['totem_tosco', 0.03]]
};
// Criaturas de cada piso tras purgar el Rift (misma cripta, otros habitantes). Una lista = se elige al azar en cada aparición,
// para que haya variedad (Matías, 9-dic): duendes, orcos, orcos brutos, arqueros orcos y chamanes. Más arriba, más duendes; más abajo, más orcos.
export const HABITANTES_PURGADO = {
  1: { soldado: ['goblin', 'goblin', 'orco'], arquero: ['arquero_orco', 'chaman'] },
  2: { soldado: ['goblin', 'orco', 'goblin'], arquero: ['arquero_orco', 'chaman'], zombi: ['goblin', 'orco'] },
  3: { soldado: ['orco', 'orco_bruto', 'goblin'], arquero: ['chaman', 'arquero_orco'] },
  4: { soldado: ['orco', 'orco_bruto', 'goblin'], arquero: ['chaman', 'arquero_orco'] },
  5: { soldado: ['orco_bruto', 'orco', 'orco'], arquero: ['chaman', 'arquero_orco'] }
};
for (let n = 6; n <= 15; n++) HABITANTES_PURGADO[n] = n <= 7 ? { soldado: ['orco', 'orco_bruto'], arquero: ['chaman', 'arquero_orco'] }
  : n <= 10 ? { soldado: ['goblin', 'orco_bruto'], arquero: ['chaman', 'arquero_orco'] } : { soldado: ['orco', 'orco_bruto'], arquero: ['diablillo', 'arquero_orco'] };
// Jefes tras purgar el Rift: mismo tipo y ataques, sin aspecto de no-muerto (config.js: tipos '<id>_purgado')
export const JEFES_PURGADO = { jefe: 'jefe_purgado', mini_c2: 'mini_c2_purgado', mini_c3: 'mini_c3_purgado', mini_p2a: 'mini_p2a_purgado', mini_p2b: 'mini_p2b_purgado',
  jefe_zombi: 'jefe_zombi_purgado', jefe_t1: 'jefe_t1_purgado', jefe_t2: 'jefe_t2_purgado', mini_rift1: 'mini_rift1_purgado', jefe_rift: 'jefe_rift_purgado',
  supremo_10: 'supremo_10_purgado', supremo_15: 'supremo_15_purgado' };
for (let n = 6; n <= 15; n++) ['_g', '_a', '_m'].forEach(suf => { JEFES_PURGADO['p' + n + suf] = 'p' + n + suf + '_purgado'; });
for (let n = 6; n <= 15; n++) ['_c', '_g', '_a', '_m'].forEach(suf => { JEFES_PURGADO['e' + n + suf] = 'e' + n + suf + '_purgado'; });
// El Rift se limpia por tramos de 5 pisos (Matías, 9-dic): tramo 1 = pisos 1-5 (c.cripta.limpia), tramo 2 = 6-10, tramo 3 = 11-15 (c.cripta.purgados[tramo]).
export const tramoRift = p => Math.ceil(p / 5);
export const riftPurgado = (c, p) => { const cr = (c && c.cripta) || {}, t = tramoRift(p); return t === 1 ? !!cr.limpia : !!(cr.purgados || {})[t]; };
// Los jefes del piso p tal como los ve el jugador c (con el Rift purgado cambian de aspecto y nombre)
export const jefesDePiso = (c, p) => ((PISOS[p] || { jefes: [] }).jefes).map(j => riftPurgado(c, p) && JEFES_PURGADO[j.t] ? Object.assign({}, j, { t: JEFES_PURGADO[j.t] }) : j);
// Botín de jefe. Pisos 1-4 con el Rift corrompido: solo restos vendibles. Piso 5: uno de cada material básico (el primero que ve el jugador).
// Desde el piso 6: esencia del Rift y materiales.
export const BOTIN_JEFE = (piso, limpia, escolta) => {
  if (escolta && piso >= 6) return [['mineral_hierro', 2], ['cuero_crudo', 2], ['tela_rustica', 2]];   // sub jefe: sin esencia, menos materiales
  if (piso >= 6) return [['esencia_rift', 1 + (piso >= 11 ? 1 : 0)], ['mineral_hierro', 3], ['cuero_crudo', 3], ['tela_rustica', 3]];
  if (piso === 5) return [['mineral_hierro', 1], ['cuero_crudo', 1], ['tela_rustica', 1], ['amuleto_marchito', 1]];
  if (limpia) return [['totem_tosco', 2], ['colmillo_orco', 3]];   // Rift purgado: trofeos baratos
  return [['sello_oxidado', 1], ['amuleto_marchito', 1], ['ceniza_funeraria', 3]];
};
