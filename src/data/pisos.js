// ===== Pisos de la Cripta (el Rift del primer pueblo) =====
// Por ahora todos los pisos reutilizan el mapa de la cripta; cambian los jefes, la fuerza de las criaturas y el color.
// hp/dmg/xp: multiplicadores sobre las criaturas. jefes: posiciones de los jefes en la sala del fondo.
export const MAX_PISO = 15;   // pisos de la Cripta: se desbloquean de a 5 (el 5 se abre con la llave de 3 piezas)

export const PISOS = {
  // jefes: primero los guardianes menores (mini) y al final el jefe del piso. drop = pieza de equipo que suelta el guardián (una vez)
  1: { nombre: 'Piso 1', hp: 1, dmg: 1, xp: 1, tint: null,
       jefes: [{ t: 'mini_c1', mini: true, drop: 'casco_cripta' }, { t: 'mini_c2', mini: true, drop: 'armadura_cripta' }, { t: 'mini_c3', mini: true, drop: 'perneras_cripta' },
               { t: 'jefe', kit: ['slam', 'lunge', 'chain'] }], cofre: 'arma' },
  // tema: afinidad del jefe (melee = guerrero, mago, arquero): cuando suelta un arma, la de esa clase es 50 % más probable (ver claseArma)
  2: { nombre: 'Piso 2', hp: 1.3, dmg: 1.2, xp: 1.15, tint: 0xd2c4ff, sustituye: { soldado: 'zombi' },
       jefes: [{ t: 'mini_p2a', mini: true, tema: 'melee' }, { t: 'mini_p2b', mini: true, tema: 'arquero' }, { t: 'jefe_zombi', tema: 'mago', mision: 'caja_mercader' }], cofre: 'oro' },
  3: { nombre: 'Piso 3', hp: 1.6, dmg: 1.4, xp: 1.3, tint: 0xc4ffe0, sustituye: { soldado: 'orco', arquero: 'chaman' },
       jefes: [{ t: 'mini_p3a', mini: true, tema: 'mago' }, { t: 'mini_p3b', mini: true, tema: 'melee' }, { t: 'jefe_ogro', tema: 'arquero' }], cofre: 'oro' },
  4: { nombre: 'Piso 4', hp: 1.8, dmg: 1.6, xp: 1.5, tint: 0xffcbb8, sustituye: { soldado: 'orco', arquero: 'chaman' },
       jefes: [{ t: 'jefe_t1', tema: 'melee' }, { t: 'jefe_t2', tema: 'mago' }, { t: 'jefe_t3', tema: 'arquero' }], cofre: 'oro', llave: true, todos: true }
};

// ---- Pisos 5 a 15 ----
// Piso 5: el corazón del Rift roto. Al vencerlo la Cripta "se limpia": los pisos 1-5 vuelven a la normalidad.
// Pisos 6-15: criaturas más duras (sin no-muertos), un jefe por piso con su propio estilo.
const TINTES = [0xd8ffd0, 0xffd8c0, 0xc8d8ff, 0xffe0f0, 0xd0f0ff];
const KITS = [
  ['slam', 'lunge', 'fan'], ['slam', 'spit', 'nova'], ['slam', 'lunge', 'stomp'], ['slam', 'summon', 'fan'], ['lunge', 'fan', 'nova']
];
const JEFES = ['jefe_ogro', 'jefe_zombi', 'jefe_t1', 'jefe_t2', 'jefe_t3'];
PISOS[5] = { nombre: 'Piso 5 · Corazón del Rift', hp: 2.1, dmg: 1.8, xp: 1.8, tint: 0xe8b8ff, sustituye: { soldado: 'orco', arquero: 'chaman' },
  jefes: [{ t: 'mini_rift1', mini: true, tema: 'melee' }, { t: 'mini_rift2', mini: true, tema: 'mago' }, { t: 'mini_rift3', mini: true, tema: 'arquero' }, { t: 'jefe_rift' }], cofre: 'oro', rift: true, todos: true };
for (let n = 6; n <= 15; n++) {
  const k = n - 5;
  PISOS[n] = { nombre: 'Piso ' + n, hp: +(2.1 + 0.28 * k).toFixed(2), dmg: +(1.8 + 0.12 * k).toFixed(2), xp: +(1.8 + 0.35 * k).toFixed(2),
    tint: TINTES[n % 5], sustituye: n <= 7 ? { soldado: 'orco', arquero: 'chaman' } : n <= 10 ? { soldado: 'goblin', arquero: 'chaman' } : { soldado: 'orco', arquero: 'diablillo' },
    jefes: [{ t: JEFES[n % 5] + (n >= 6 ? '' : ''), x: 3000, y: 950, kit: KITS[n % 5], nombre: 'Guardián del piso ' + n }], cofre: n % 5 === 0 ? 'esencia' : 'materiales' };
}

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
  chaman:  [['trapo_tosco', 0.3], ['totem_tosco', 0.06]]
};
// Criaturas de cada piso tras purgar el Rift (misma cripta, otros habitantes)
export const HABITANTES_PURGADO = { 1: { soldado: 'goblin', arquero: 'chaman' }, 2: { soldado: 'goblin', arquero: 'chaman' }, 3: { soldado: 'orco', arquero: 'chaman' }, 4: { soldado: 'orco', arquero: 'chaman' }, 5: { soldado: 'orco', arquero: 'chaman' } };
// Botín de jefe. Pisos 1-4 con el Rift corrompido: solo restos vendibles. Piso 5: uno de cada material básico (el primero que ve el jugador).
// Desde el piso 6: esencia del Rift y materiales.
export const BOTIN_JEFE = (piso, limpia) => {
  if (piso >= 6) return [['esencia_rift', 1 + (piso >= 11 ? 1 : 0)], ['mineral_hierro', 3], ['cuero_crudo', 3], ['tela_rustica', 3]];
  if (piso === 5) return [['mineral_hierro', 1], ['cuero_crudo', 1], ['tela_rustica', 1], ['amuleto_marchito', 1]];
  if (limpia) return [['totem_tosco', 2], ['colmillo_orco', 3]];   // Rift purgado: trofeos baratos
  return [['sello_oxidado', 1], ['amuleto_marchito', 1], ['ceniza_funeraria', 3]];
};
