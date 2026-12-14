// ===== Catálogo de objetos =====
// slot: ranura de equipo ('arma','casco','armadura','perneras') o null si es material/misión.
// bonus: { hp: vida máxima extra, dmg: daño extra (0.05 = +5 %) }. Las estadísticas se ampliarán más adelante.
export const SLOTS = ['arma', 'casco', 'armadura', 'perneras'];
export const SLOT_NOMBRE = { arma: 'Arma', casco: 'Casco', armadura: 'Armadura', perneras: 'Perneras', anillo: 'Anillo', amuleto: 'Amuleto' };
// Accesorios (Matías, 14-dic): los hace Bruno y se pueden usar recién cuando él te cuenta del tema (c.accesorios). No llevan runas.
export const ACCES = ['anillo', 'amuleto'];
export const SLOTS_TODOS = [...SLOTS, ...ACCES];

export const ITEMS = {
  espada_vieja:   { nombre: 'Espada oxidada', slot: 'arma', clase: 'guerrero', icon: { dng: 'weapon_rusty_sword' }, bonus: { atk: 1 }, desc: 'Una hoja vieja y mellada. Sirve para empezar, nada más.' },
  arco_viejo:     { nombre: 'Arco astillado', slot: 'arma', clase: 'arquero', icon: { dng: 'weapon_bow' }, bonus: { atk: 1 }, desc: 'Un arco gastado, con la cuerda remendada.' },
  baston_viejo:   { nombre: 'Bastón nudoso', slot: 'arma', clase: 'mago', icon: { dng: 'weapon_green_magic_staff' }, bonus: { int: 1 }, desc: 'Una rama retorcida. Apenas canaliza magia.' },
  espada_guardia: { nombre: 'Espada de la guardia', slot: 'arma', clase: 'guerrero', icon: { dng: 'weapon_regular_sword' }, bonus: { atk: 5, hp: 10 }, desc: 'Una espada sencilla pero bien cuidada.' },
  arco_guardia:   { nombre: 'Arco de la guardia',   slot: 'arma', clase: 'arquero',  icon: { dng: 'weapon_bow' },           bonus: { atk: 5, hp: 6 }, desc: 'Un arco corto de la guardia del pueblo.' },
  baston_guardia: { nombre: 'Bastón de la guardia', slot: 'arma', clase: 'mago',     icon: { dng: 'weapon_green_magic_staff' }, bonus: { int: 5, hp: 6, mana: 14 }, desc: 'Un bastón sencillo con una gema verde.' },
  casco_cripta:     { nombre: 'Casco de la cripta',     slot: 'casco',    icon: { tex: 'ico_casco' },    bonus: { hp: 8, def: 2 },  desc: 'Metal gastado que aún resiste golpes.' },
  armadura_cripta:  { nombre: 'Armadura de la cripta',  slot: 'armadura', icon: { tex: 'ico_armadura' }, bonus: { hp: 20, def: 4 }, desc: 'Pesada, abollada y confiable.' },
  perneras_cripta:  { nombre: 'Perneras de la cripta',  slot: 'perneras', icon: { tex: 'ico_perneras' }, bonus: { hp: 12, def: 3 }, desc: 'Protegen las piernas en la oscuridad.' },
  // Libros de habilidad: se leen desde la mochila. El primero enseña la habilidad al 50 % de su poder.
  libro_abanico: { nombre: 'Libro: Golpes furiosos', slot: null, clase: 'guerrero', ensena: 'abanico', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Tres golpes fuertes en área, a cambio de furia. Léelo para aprenderla.' },
  libro_sangre: { nombre: 'Libro: Sed de sangre', slot: null, clase: 'guerrero', ensena: 'sangre', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Convierte tu furia en vida. Léelo para aprenderla (al 50 % de su poder).' },
  libro_potente: { nombre: 'Libro: Flecha potente', slot: null, clase: 'arquero', ensena: 'potente', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Carga la siguiente flecha con fuerza extra. Léelo para aprenderla (al 50 % de su poder).' },
  libro_bola: { nombre: 'Libro: Bola de fuego', slot: null, clase: 'mago', ensena: 'bola', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Lanza una bola de fuego al objetivo. Léelo para aprenderla (al 50 % de su poder).' },
  tomo_tecnica: { nombre: 'Tomo de técnica', slot: null, mejora: 'nivel', icon: { tex: 'ico_tomo_tecnica' }, bonus: {}, desc: 'Tu maestro ató a este tomo la esencia que dejó el Corazón del Rift. Léelo y elige una habilidad: sube a nivel 2 (+25 % de poder, -15 % de espera).' },
  tomo_maestria: { nombre: 'Tomo de maestría', slot: null, mejora: true, icon: { tex: 'ico_tomo' }, bonus: {}, desc: 'Un tomo antiguo escondido en la cripta. Léelo para llevar tu primera habilidad al 100 % de su poder.' },
  hueso_antiguo: { nombre: 'Hueso antiguo', slot: null, icon: { tex: 'ico_hueso' }, bonus: {}, desc: 'Material: lo sueltan las criaturas no-muertas de la cripta.' },
  caja_mercader: { nombre: 'Caja de caudales de Tobías', slot: null, icon: { tex: 'ico_sello' }, bonus: {}, desc: 'La caja que Tobías perdió en la cripta. Devuélvesela para que reabra su tienda.' },
  llave_pieza: { nombre: 'Fragmento de llave', slot: null, icon: { tex: 'ico_llave' }, bonus: {}, desc: 'Uno de los tres fragmentos de la llave del piso 5. Cada jefe del piso 4 guarda uno.' }
};

// ---- Materiales (los sueltan las criaturas; sirven para fabricar y para vender al mercader) ----
const mat = (nombre, tex, desc, precio) => ({ nombre, slot: null, icon: { tex }, bonus: {}, desc, precio });
Object.assign(ITEMS, {
  mineral_hierro: mat('Mineral de hierro', 'ico_mineral', 'Material crudo. Hay que refinarlo antes de trabajarlo.', 3),
  cuero_crudo:    mat('Cuero crudo', 'ico_cuero', 'Material crudo. Hay que curtirlo antes de trabajarlo.', 3),
  tela_rustica:   mat('Tela rústica', 'ico_tela', 'Material crudo. Hay que tejerla antes de usarla.', 3),
  lingote_hierro: mat('Lingote de hierro', 'ico_lingote', 'Hierro refinado, listo para forjar.', 9),
  cuero_curtido:  mat('Cuero curtido', 'ico_cuero2', 'Cuero curtido, listo para coser.', 9),
  tela_tejida:    mat('Tela tejida', 'ico_tela2', 'Tela bien tejida, lista para confeccionar.', 9),
  esencia_rift:   mat('Esencia del Rift', 'ico_esencia', 'Energía pura del Rift. Los encantadores la pagan muy bien.', 25),
  hueso_antiguo_: null
});
delete ITEMS.hueso_antiguo_;
// ---- Restos de no-muertos: botín del Rift corrompido (pisos 1-5). Solo sirven para vender al mercader ----
const resto = (nombre, tex, desc, precio) => ({ nombre, slot: null, icon: { tex }, bonus: {}, desc, precio, basura: true });
Object.assign(ITEMS, {
  ceniza_funeraria: resto('Ceniza funeraria', 'ico_ceniza', 'Resto de un no-muerto. No sirve para fabricar: véndela al mercader.', 4),
  colmillo_podrido: resto('Colmillo podrido', 'ico_colmillo', 'Resto de un no-muerto. Alguien en el mercado lo paga.', 6),
  mortaja_raida:    resto('Mortaja raída', 'ico_mortaja', 'Trapos funerarios del Rift corrompido. Tienen algo de valor para coleccionistas.', 5),
  sello_oxidado:    resto('Sello oxidado', 'ico_sello', 'Sello de un guardián de la cripta. Vale buen oro.', 22),
  amuleto_marchito: resto('Amuleto marchito', 'ico_amuleto', 'Amuleto corrompido por el Rift. Raro y bien pagado.', 40)
});
// ---- Rift purgado (pisos 1-5 tras vencer al Corazón del Rift): trofeos de criaturas comunes, de poco valor, para vender ----
const trofeo = (nombre, tex, desc, precio) => ({ nombre, slot: null, icon: { tex }, bonus: {}, desc, precio, basura: true });
Object.assign(ITEMS, {
  cuerno_duende: trofeo('Cuerno de duende', 'ico_colmillo', 'Trofeo de caza de los duendes que volvieron a la cripta. Se vende por unas pocas monedas.', 5),
  colmillo_orco: trofeo('Colmillo de orco', 'ico_colmillo', 'Trofeo de caza. Los talladores del mercado lo pagan poco, pero lo pagan.', 7),
  trapo_tosco:   trofeo('Trapo tosco', 'ico_mortaja', 'Retazos de ropa de las criaturas de la cripta. Casi no valen nada.', 3),
  totem_tosco:   trofeo('Tótem tosco', 'ico_amuleto', 'Baratija de chamán. Poco valor, pero siempre hay quien la compra.', 18)
});
ITEMS.hueso_antiguo.precio = 4;

// ---- Equipo fabricado: tier 1 (pisos 6-10, ayudante de herrero) y tier 2 (pisos 11-15, herrero y armero) ----
// Cada clase usa su propio material: hierro (guerrero), cuero (arquero), tela (mago).
export const TIERS = {
  1: { tinte: { guerrero: 0xb8c2d6, arquero: 0xc89860, mago: 0x88a8ff }, k: 1 },
  2: { tinte: { guerrero: 0xe8eefc, arquero: 0xe8b070, mago: 0xb8c8ff }, k: 1.9 }
};
const NOM = { guerrero: { casco: 'Yelmo', armadura: 'Coraza', perneras: 'Grebas' }, arquero: { casco: 'Capucha', armadura: 'Jubón', perneras: 'Polainas' }, mago: { casco: 'Capelo', armadura: 'Túnica', perneras: 'Calzas' } };
const MATN = { guerrero: 'de hierro', arquero: 'de cuero', mago: 'de tela' };
const TXT = { casco: 'ico_casco', armadura: 'ico_armadura', perneras: 'ico_perneras' };
const BASE = { casco: { def: 2, hp: 5 }, armadura: { def: 4, hp: 12 }, perneras: { def: 3, hp: 8 } };
export const EQUIPO_FAB = [];
['guerrero', 'arquero', 'mago'].forEach(cl => [1, 2].forEach(t => {
  const k = TIERS[t].k, rom = t === 1 ? ' I' : ' II';
  ['casco', 'armadura', 'perneras'].forEach(sl => {
    const b = BASE[sl], id = `${sl}_${cl}_t${t}`;
    const bonus = { def: Math.round(b.def * k + (t === 2 ? 1 : 0)), hp: Math.round(b.hp * k) };
    if (cl === 'mago') { bonus.int = Math.round((sl === 'armadura' ? 2 : 1) * k * (t === 1 ? 4 : 8)); bonus.mana = Math.round((sl === 'armadura' ? 8 : 4) * k); }
    else bonus.atk = Math.round((sl === 'armadura' ? 2 : 1) * k * (t === 1 ? 4 : 8));
    ITEMS[id] = { nombre: NOM[cl][sl] + ' ' + MATN[cl] + rom, slot: sl, clase: cl, icon: { tex: TXT[sl], tint: TIERS[t].tinte[cl] }, bonus, desc: 'Equipo fabricado por los artesanos del pueblo (tier ' + t + ').' };
    EQUIPO_FAB.push(id);
  });
  const W = { guerrero: ['Espada', 'weapon_regular_sword', 'atk'], arquero: ['Arco', 'weapon_bow', 'atk'], mago: ['Bastón', 'weapon_green_magic_staff', 'int'] }[cl];
  const wid = `arma_${cl}_t${t}`, wb = { hp: Math.round(6 * k) };
  wb[W[2]] = t === 1 ? 18 : 36;
  if (cl === 'mago') wb.mana = Math.round(12 * k);
  ITEMS[wid] = { nombre: W[0] + (t === 1 ? ' de acero' : ' maestra') + rom, slot: 'arma', clase: cl, icon: { dng: W[1], tint: TIERS[t].tinte[cl] }, bonus: wb, desc: 'Arma fabricada por los artesanos del pueblo (tier ' + t + ').' };
  EQUIPO_FAB.push(wid);
}));

// ---- Equipo de los pisos 2 a 5: lo sueltan, con poca probabilidad, los jefes y guardianes menores según su temática ----
export const PISO_EQ = { 2: { k: 1.8, n: 'reforzad', col: 0xc8d4ff }, 3: { k: 2.7, n: 'de hierro negro', col: 0xa0a8c0 }, 4: { k: 3.7, n: 'del guardián', col: 0xffd890 }, 5: { k: 4.6, n: 'del Rift', col: 0xe0b8ff } };
const BASE_C = { casco: { hp: 8, def: 2, atk: 1 }, armadura: { hp: 20, def: 4, atk: 2 }, perneras: { hp: 12, def: 3, atk: 1 } };
const NOM_C = { casco: ['Casco', 'o'], armadura: ['Armadura', 'a'], perneras: ['Perneras', 'as'] };
[2, 3, 4, 5].forEach(n => {
  const P = PISO_EQ[n];
  ['casco', 'armadura', 'perneras'].forEach(sl => {
    const b = BASE_C[sl], suf = n === 2 ? NOM_C[sl][1] : '';
    ITEMS[`${sl}_p${n}`] = { nombre: NOM_C[sl][0] + ' ' + (n === 2 ? 'reforzad' + suf : P.n), slot: sl, icon: { tex: TXT[sl], tint: P.col },
      bonus: { hp: Math.round(b.hp * P.k), def: Math.round(b.def * P.k), atk: Math.round(b.atk * (n - 1) * 0.6), int: Math.round(b.atk * (n - 1) * 0.6), mana: sl === 'armadura' ? Math.round(6 * P.k) : 0 },
      desc: 'Equipo que sueltan los jefes de la cripta (piso ' + n + ').' };
  });
  [['guerrero', 'Espada', 'weapon_regular_sword', 'atk'], ['arquero', 'Arco', 'weapon_bow', 'atk'], ['mago', 'Bastón', 'weapon_green_magic_staff', 'int']].forEach(([cl, nm, fr, st]) => {
    const bonus = { hp: Math.round(8 * P.k) }; bonus[st] = [0, 0, 7, 9, 12, 15][n]; if (cl === 'mago') bonus.mana = Math.round(14 * P.k);
    ITEMS[`arma_${cl}_p${n}`] = { nombre: nm + ['', '', ' templad' + (cl === 'mago' ? 'o' : cl === 'arquero' ? 'o' : 'a'), ' de la cripta', ' del guardián', ' del Rift'][n], slot: 'arma', clase: cl, icon: { dng: fr, tint: P.col }, bonus, desc: 'Arma que sueltan los jefes de la cripta (piso ' + n + ').' };
  });
});
// Accesorios base (sirven a todas las clases; sus números salen de equipo.js según el nivel)
ITEMS.anillo_t1 = { nombre: 'Anillo de Bruno', slot: 'anillo', icon: { tex: 'ico_anillo' }, bonus: {}, desc: 'Un aro de metal engarzado a mano por Bruno. Afina el golpe.' };
ITEMS.amuleto_t1 = { nombre: 'Amuleto de Bruno', slot: 'amuleto', icon: { tex: 'ico_amuleto' }, bonus: {}, desc: 'Un colgante sencillo que protege a quien lo lleva.' };
export const ARMA_INICIAL = { guerrero: 'espada_vieja', arquero: 'arco_viejo', mago: 'baston_viejo' };

export const INV_SIZE = 20;
export const BODEGA_SIZE = 60;
// Mejoras de Tobías (14-dic): la mochila y la bodega se amplían comprándolas (c.mejoras.mochila / c.mejoras.bodega)
export const MOCHILA_EXTRA = 4, BODEGA_EXTRA = 4;
export const invSize = c => INV_SIZE + (c && c.mejoras && c.mejoras.mochila ? MOCHILA_EXTRA : 0);
export const bodegaSize = c => BODEGA_SIZE + (c && c.mejoras && c.mejoras.bodega ? BODEGA_EXTRA : 0);
export const LIBRO_DE_CLASE = { guerrero: 'libro_sangre', arquero: 'libro_potente', mago: 'libro_bola' };

export const RUNA_BONO = { arma: { atk: 2, int: 2 }, casco: { def: 1 }, armadura: { def: 2, hp: 6 }, perneras: { def: 1, hp: 4 } };
// Bonos totales del equipo puesto (incluye las runas del encantador)
export function bonosEquipo(c) {
  const b = { hp: 0, dmg: 0, atk: 0, def: 0, rm: 0, int: 0, mana: 0, resFuego: 0, resHielo: 0, cdr: 0, dr: 0, crit: 0, pen: 0, elemFuego: 0, elemHielo: 0 };   // ver src/data/equipo.js
  const eq = c.equipo || {};
  SLOTS_TODOS.forEach(s => { const it = ITEMS[eq[s]]; if (it && it.bonus) Object.keys(b).forEach(k => { b[k] += it.bonus[k] || 0; }); });
  return b;
}

// Texturas de iconos dibujadas por código (16x16) para lo que los paquetes no traen
export function makeItemIcons(scene) {
  const mk = (key, draw) => {
    if (scene.textures.exists(key)) return;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    draw(g); g.generateTexture(key, 16, 16); g.destroy();
  };
  const R = (g, c, x, y, w, h) => { g.fillStyle(c, 1); g.fillRect(x, y, w, h); };
  mk('ico_casco', g => {
    R(g, 0x20242c, 2, 3, 12, 11); R(g, 0x8a93a4, 3, 2, 10, 10); R(g, 0xb6bfd0, 4, 3, 8, 3); R(g, 0x20242c, 4, 8, 8, 3); R(g, 0x5a6272, 7, 8, 2, 6); R(g, 0xcc3333, 7, 0, 2, 3);
  });
  mk('ico_armadura', g => {
    R(g, 0x20242c, 1, 2, 14, 13); R(g, 0x7d8696, 3, 2, 10, 12); R(g, 0x7d8696, 1, 3, 3, 5); R(g, 0x7d8696, 12, 3, 3, 5);
    R(g, 0xaab3c4, 4, 3, 8, 3); R(g, 0x5a6272, 7, 6, 2, 8); R(g, 0x5a6272, 4, 11, 8, 2); R(g, 0x20242c, 6, 2, 4, 2);
  });
  mk('ico_perneras', g => {
    R(g, 0x20242c, 2, 1, 12, 14); R(g, 0x6e5a40, 3, 1, 10, 4); R(g, 0x8a93a4, 3, 5, 4, 8); R(g, 0x8a93a4, 9, 5, 4, 8);
    R(g, 0xaab3c4, 3, 5, 2, 6); R(g, 0xaab3c4, 9, 5, 2, 6); R(g, 0x3a3f4a, 3, 13, 4, 2); R(g, 0x3a3f4a, 9, 13, 4, 2);
  });
  mk('ico_hueso', g => {
    R(g, 0x20242c, 1, 6, 14, 5); R(g, 0xe8e0c8, 3, 7, 10, 3); R(g, 0xe8e0c8, 1, 5, 4, 3); R(g, 0xe8e0c8, 1, 9, 4, 3); R(g, 0xe8e0c8, 11, 5, 4, 3); R(g, 0xe8e0c8, 11, 9, 4, 3); R(g, 0xb8b090, 4, 9, 8, 1);
  });
  mk('ico_libro', g => {
    R(g, 0x20242c, 1, 2, 14, 13); R(g, 0x7a2a2a, 2, 3, 12, 11); R(g, 0xb04a4a, 3, 3, 10, 10); R(g, 0xe8dcb0, 12, 4, 2, 9); R(g, 0xe0b030, 5, 6, 5, 2); R(g, 0xe0b030, 7, 5, 1, 5);
  });
  mk('ico_tomo', g => {
    R(g, 0x20242c, 1, 2, 14, 13); R(g, 0x2a3a7a, 2, 3, 12, 11); R(g, 0x4a64c0, 3, 3, 10, 10); R(g, 0xe8dcb0, 12, 4, 2, 9); R(g, 0xffe070, 5, 5, 6, 6); R(g, 0x2a3a7a, 6, 6, 4, 4); R(g, 0xffe070, 7, 7, 2, 2);
  });
  mk('ico_tomo_tecnica', g => {
    R(g, 0x20242c, 1, 2, 14, 13); R(g, 0x3a2058, 2, 3, 12, 11); R(g, 0x5a3a88, 3, 3, 10, 10); R(g, 0xe8dcb0, 12, 4, 2, 9); R(g, 0xd8b860, 5, 5, 6, 6); R(g, 0x3a2058, 6, 6, 4, 4); R(g, 0xb888ff, 7, 7, 2, 2);
  });
  mk('ico_mineral', g => { R(g, 0x20242c, 2, 4, 12, 10); R(g, 0x7a7f8c, 3, 5, 10, 8); R(g, 0xa8aebb, 4, 5, 4, 3); R(g, 0xc88a50, 9, 8, 3, 3); R(g, 0x555a66, 3, 11, 10, 2); });
  mk('ico_cuero', g => { R(g, 0x20242c, 2, 3, 12, 11); R(g, 0x8a5a30, 3, 4, 10, 9); R(g, 0xa87a48, 4, 5, 6, 3); R(g, 0x6a4020, 3, 11, 10, 2); });
  mk('ico_tela', g => { R(g, 0x20242c, 2, 3, 12, 11); R(g, 0x7a86b8, 3, 4, 10, 9); R(g, 0xa0acd8, 4, 5, 6, 3); R(g, 0x5a6690, 3, 11, 10, 2); });
  mk('ico_lingote', g => { R(g, 0x20242c, 1, 5, 14, 8); R(g, 0xb8c0d0, 2, 6, 12, 5); R(g, 0xe8eef8, 3, 6, 8, 2); R(g, 0x7a828f, 2, 10, 12, 1); });
  mk('ico_cuero2', g => { R(g, 0x20242c, 1, 3, 14, 11); R(g, 0xb87838, 2, 4, 12, 9); R(g, 0xd89a58, 3, 5, 7, 3); R(g, 0x8a5424, 2, 11, 12, 2); R(g, 0xe8c070, 12, 6, 1, 4); });
  mk('ico_tela2', g => { R(g, 0x20242c, 1, 3, 14, 11); R(g, 0x5a78d8, 2, 4, 12, 9); R(g, 0x88a4f0, 3, 5, 7, 3); R(g, 0x3a54a8, 2, 11, 12, 2); R(g, 0xe8c070, 12, 6, 1, 4); });
  mk('ico_esencia', g => { R(g, 0x20242c, 4, 1, 8, 14); R(g, 0x7a3ad8, 5, 2, 6, 12); R(g, 0xb888ff, 6, 3, 3, 8); R(g, 0xe8d0ff, 7, 4, 1, 3); R(g, 0x4a1a98, 5, 11, 6, 2); });
  mk('ico_ceniza', g => { R(g, 0x20242c, 2, 6, 12, 8); R(g, 0x6a6a72, 3, 7, 10, 6); R(g, 0x9a9aa4, 5, 6, 6, 3); R(g, 0x3a3a42, 3, 11, 10, 2); });
  mk('ico_colmillo', g => { R(g, 0x20242c, 5, 1, 6, 14); R(g, 0xb8b090, 6, 2, 4, 11); R(g, 0xe0d8b0, 7, 3, 2, 6); R(g, 0x6a6448, 7, 12, 2, 2); });
  mk('ico_mortaja', g => { R(g, 0x20242c, 2, 2, 12, 13); R(g, 0x8a8f88, 3, 3, 10, 11); R(g, 0xb0b5ac, 4, 4, 5, 3); R(g, 0x20242c, 5, 11, 2, 3); R(g, 0x20242c, 9, 12, 2, 2); });
  mk('ico_sello', g => { R(g, 0x20242c, 3, 3, 10, 10); R(g, 0x8a6a2a, 4, 4, 8, 8); R(g, 0xc8a050, 5, 5, 6, 6); R(g, 0x20242c, 7, 7, 2, 2); });
  mk('ico_amuleto', g => { R(g, 0x20242c, 6, 1, 4, 3); R(g, 0x20242c, 4, 4, 8, 10); R(g, 0x5a3a8a, 5, 5, 6, 8); R(g, 0xa070e0, 6, 6, 3, 4); });
  mk('ico_anillo', g => { R(g, 0x20242c, 3, 5, 10, 9); R(g, 0xd8b45a, 4, 6, 8, 7); R(g, 0x20242c, 6, 8, 4, 3); R(g, 0x20242c, 6, 2, 4, 4); R(g, 0x6ab0ff, 7, 3, 2, 2); R(g, 0xfff0b0, 5, 7, 2, 1); });
  mk('ico_pocion_hp', g => { R(g, 0x20242c, 4, 1, 8, 14); R(g, 0xd84a4a, 5, 6, 6, 8); R(g, 0xff8888, 6, 7, 2, 4); R(g, 0xd8d0c0, 6, 2, 4, 4); });
  mk('ico_pocion_mp', g => { R(g, 0x20242c, 4, 1, 8, 14); R(g, 0x4a7ae0, 5, 6, 6, 8); R(g, 0x88b0ff, 6, 7, 2, 4); R(g, 0xd8d0c0, 6, 2, 4, 4); });
  mk('ico_llave', g => {
    R(g, 0x20242c, 1, 1, 9, 9); R(g, 0xe0b030, 2, 2, 7, 7); R(g, 0x20242c, 4, 4, 3, 3); R(g, 0xe0b030, 8, 8, 3, 7); R(g, 0xe0b030, 8, 12, 5, 2); R(g, 0xfff0a0, 3, 3, 2, 2);
  });
}

// ---- Rareza: color con que se ve un objeto en el suelo, en el aviso de botín y en la mochila (sobrio, estilo Guild Wars) ----
export const RAREZAS = {
  comun:  { nombre: 'Común',      color: '#c4bfb2', hex: 0xc4bfb2, n: 0 },
  poco:   { nombre: 'Poco común', color: '#7ea7d8', hex: 0x7ea7d8, n: 1 },
  raro:   { nombre: 'Raro',       color: '#b48fdc', hex: 0xb48fdc, n: 2 },
  unico:  { nombre: 'Único',      color: '#d8b45a', hex: 0xd8b45a, n: 3 }
};
// Rareza del equipo (Normal, Raro, Épico; ver src/data/equipo.js)
export const RAREZAS_EQUIPO = {
  normal: { nombre: 'Normal', color: '#c4bfb2', hex: 0xc4bfb2, n: 0 },
  raro:   { nombre: 'Raro',   color: '#7ea7d8', hex: 0x7ea7d8, n: 1 },
  epico:  { nombre: 'Épico',  color: '#b48fdc', hex: 0xb48fdc, n: 2 }
};
export function rarezaDe(id) {
  const it = ITEMS[id];
  if (!it) return RAREZAS.comun;
  if (it.slot && it.nivelObj) return RAREZAS_EQUIPO[it.rareza || 'normal'];
  if (it.ensena || it.mejora || ['llave_pieza', 'caja_mercader'].includes(id)) return RAREZAS.unico;
  if (id === 'esencia_rift' || /_(p4|p5|t2)$/.test(id)) return RAREZAS.raro;
  if (it.slot || ['lingote_hierro', 'cuero_curtido', 'tela_tejida'].includes(id) || (it.basura && it.precio >= 15)) return RAREZAS.poco;
  return RAREZAS.comun;
}
