// ===== Datos de la Cripta (mazmorra 1): mapa, enemigos y pociones =====

export const WORLD = { w: 2400, h: 1200 };

// Rectángulos de piso que se superponen un poco
export const FLOORS = [
  { x: 80,   y: 440, w: 420, h: 320 },   // sala 0: entrada
  { x: 480,  y: 560, w: 180, h: 80 },    // pasillo 1
  { x: 640,  y: 400, w: 420, h: 400 },   // sala 1
  { x: 1040, y: 560, w: 180, h: 80 },    // pasillo 2
  { x: 1200, y: 360, w: 460, h: 480 },   // sala 2
  { x: 1640, y: 560, w: 180, h: 80 },    // pasillo 3
  { x: 1800, y: 300, w: 500, h: 600 }    // sala 3: jefe
];

export const PLAYER_START = { x: 200, y: 600 };
// Escalera de salida hacia el pueblo (en la sala de entrada)
export const EXIT = { x: 130, y: 600 };

export const SPAWNS = [
  { t: 'soldado', x: 860,  y: 520, g: 1 },
  { t: 'soldado', x: 860,  y: 690, g: 1 },
  { t: 'soldado', x: 1420, y: 600, g: 2 },
  { t: 'arquero', x: 1520, y: 430, g: 2 },
  { t: 'arquero', x: 1520, y: 770, g: 2 },
  { t: 'jefe',    x: 2100, y: 600, g: 3 },
  { t: 'arquero', x: 2220, y: 390, g: 3 },
  { t: 'arquero', x: 2220, y: 810, g: 3 }
];

export const POTIONS = [{ x: 570, y: 600 }, { x: 1130, y: 600 }, { x: 1730, y: 600 }];
