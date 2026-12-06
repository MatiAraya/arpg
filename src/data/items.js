// ===== Catálogo de objetos =====
// slot: ranura de equipo ('arma','casco','armadura','perneras') o null si es material/misión.
// bonus: { hp: vida máxima extra, dmg: daño extra (0.05 = +5 %) }. Las estadísticas se ampliarán más adelante.
export const SLOTS = ['arma', 'casco', 'armadura', 'perneras'];
export const SLOT_NOMBRE = { arma: 'Arma', casco: 'Casco', armadura: 'Armadura', perneras: 'Perneras' };

export const ITEMS = {
  espada_guardia: { nombre: 'Espada de la guardia', slot: 'arma', clase: 'guerrero', icon: { dng: 'weapon_regular_sword' }, bonus: {}, desc: 'Una espada sencilla pero bien cuidada.' },
  arco_guardia:   { nombre: 'Arco de la guardia',   slot: 'arma', clase: 'arquero',  icon: { dng: 'weapon_bow' },           bonus: {}, desc: 'Un arco corto de la guardia del pueblo.' },
  baston_guardia: { nombre: 'Bastón de la guardia', slot: 'arma', clase: 'mago',     icon: { dng: 'weapon_green_magic_staff' }, bonus: {}, desc: 'Un bastón sencillo con una gema verde.' },
  casco_cripta:     { nombre: 'Casco de la cripta',     slot: 'casco',    icon: { tex: 'ico_casco' },    bonus: { hp: 8 },  desc: 'Metal gastado que aún resiste golpes.' },
  armadura_cripta:  { nombre: 'Armadura de la cripta',  slot: 'armadura', icon: { tex: 'ico_armadura' }, bonus: { hp: 20 }, desc: 'Pesada, abollada y confiable.' },
  perneras_cripta:  { nombre: 'Perneras de la cripta',  slot: 'perneras', icon: { tex: 'ico_perneras' }, bonus: { hp: 12 }, desc: 'Protegen las piernas en la oscuridad.' },
  // Libros de habilidad: se leen desde la mochila. El primero enseña la habilidad al 50 % de su poder.
  libro_abanico: { nombre: 'Libro: Abanico', slot: null, clase: 'guerrero', ensena: 'abanico', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Técnica de espada en arco amplio. Léelo para aprenderla (al 50 % de su poder).' },
  libro_potente: { nombre: 'Libro: Flecha potente', slot: null, clase: 'arquero', ensena: 'potente', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Carga la siguiente flecha con fuerza extra. Léelo para aprenderla (al 50 % de su poder).' },
  libro_bola: { nombre: 'Libro: Bola de fuego', slot: null, clase: 'mago', ensena: 'bola', icon: { tex: 'ico_libro' }, bonus: {}, desc: 'Lanza una bola de fuego al objetivo. Léelo para aprenderla (al 50 % de su poder).' },
  tomo_maestria: { nombre: 'Tomo de maestría', slot: null, mejora: true, icon: { tex: 'ico_tomo' }, bonus: {}, desc: 'Un tomo antiguo escondido en la cripta. Léelo para llevar tu primera habilidad al 100 % de su poder.' },
  hueso_antiguo: { nombre: 'Hueso antiguo', slot: null, icon: { tex: 'ico_hueso' }, bonus: {}, desc: 'Material: lo sueltan las criaturas no-muertas de la cripta.' },
  llave_pieza: { nombre: 'Pieza de llave', slot: null, icon: { tex: 'ico_llave' }, bonus: {}, desc: 'Una de las tres piezas de la llave del piso 5.' }
};

export const INV_SIZE = 20;
export const LIBRO_DE_CLASE = { guerrero: 'libro_abanico', arquero: 'libro_potente', mago: 'libro_bola' };

// Bonos totales del equipo puesto
export function bonosEquipo(c) {
  const b = { hp: 0, dmg: 0 };
  const eq = c.equipo || {};
  SLOTS.forEach(s => { const it = ITEMS[eq[s]]; if (it && it.bonus) { b.hp += it.bonus.hp || 0; b.dmg += it.bonus.dmg || 0; } });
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
  mk('ico_llave', g => {
    R(g, 0x20242c, 1, 1, 9, 9); R(g, 0xe0b030, 2, 2, 7, 7); R(g, 0x20242c, 4, 4, 3, 3); R(g, 0xe0b030, 8, 8, 3, 7); R(g, 0xe0b030, 8, 12, 5, 2); R(g, 0xfff0a0, 3, 3, 2, 2);
  });
}
