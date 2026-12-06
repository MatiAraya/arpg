// ===== Pisos de la Cripta (el Rift del primer pueblo) =====
// Por ahora todos los pisos reutilizan el mapa de la cripta; cambian los jefes, la fuerza de las criaturas y el color.
// hp/dmg/xp: multiplicadores sobre las criaturas. jefes: posiciones de los jefes en la sala del fondo.
export const MAX_PISO = 4;   // pisos construidos (el 5 se abre con la llave de 3 piezas, pero aún no existe)

export const PISOS = {
  1: { nombre: 'Piso 1', hp: 1, dmg: 1, xp: 1, tint: null,
       jefes: [{ t: 'jefe', x: 3000, y: 950 }], cofre: 'arma' },
  2: { nombre: 'Piso 2', hp: 1.3, dmg: 1.2, xp: 1.3, tint: 0xd2c4ff, sustituye: { soldado: 'zombi' },
       jefes: [{ t: 'jefe_zombi', x: 3000, y: 950 }], cofre: 'casco' },
  3: { nombre: 'Piso 3', hp: 1.6, dmg: 1.4, xp: 1.7, tint: 0xc4ffe0, sustituye: { soldado: 'orco', arquero: 'chaman' },
       jefes: [{ t: 'jefe_ogro', x: 3000, y: 950 }], cofre: 'armadura' },
  4: { nombre: 'Piso 4', hp: 1.8, dmg: 1.6, xp: 2.2, tint: 0xffcbb8, sustituye: { soldado: 'orco', arquero: 'chaman' },
       jefes: [{ t: 'jefe_t1', x: 2900, y: 770 }, { t: 'jefe_t2', x: 3050, y: 950 }, { t: 'jefe_t3', x: 2900, y: 1130 }], cofre: 'oro', llave: true }
};

// Probabilidad de que las criaturas suelten un hueso antiguo (desde el piso 2)
export const HUESO_DROP = { soldado: 0.12, arquero: 0.15, zombi: 0.14, orco: 0.12, chaman: 0.15 };
