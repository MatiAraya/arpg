// ===== Datos de la Cripta (mazmorra 1): mapa, enemigos y decoración =====
// Camino principal: Entrada → Sala de huesos → Sala de pilares → Antesala → Sala del jefe.
// Salas laterales opcionales: Biblioteca (norte), Cámara sur y Osario (norte, tras la antesala).

export const WORLD = { w: 3400, h: 1900 };

// Rectángulos de piso que se superponen un poco (room: sala grande, lleva antorchas)
export const FLOORS = [
  { x: 80,   y: 800,  w: 420, h: 320, room: true },   // 0 entrada
  { x: 480,  y: 920,  w: 180, h: 80 },                // pasillo
  { x: 640,  y: 740,  w: 460, h: 440, room: true },   // 1 sala de huesos
  { x: 830,  y: 560,  w: 80,  h: 200 },               // pasillo norte
  { x: 640,  y: 200,  w: 460, h: 380, room: true },   // 2 biblioteca (lateral)
  { x: 1080, y: 920,  w: 220, h: 80 },                // pasillo
  { x: 1280, y: 700,  w: 520, h: 520, room: true },   // 3 sala de pilares
  { x: 1500, y: 1200, w: 80,  h: 180 },               // pasillo sur
  { x: 1300, y: 1360, w: 500, h: 380, room: true },   // 4 cámara sur (lateral)
  { x: 1780, y: 920,  w: 220, h: 80 },                // pasillo
  { x: 1980, y: 760,  w: 420, h: 400, room: true },   // 5 antesala
  { x: 2180, y: 560,  w: 80,  h: 220 },               // pasillo norte
  { x: 2000, y: 160,  w: 500, h: 420, room: true },   // 6 osario (lateral)
  { x: 2380, y: 920,  w: 220, h: 80 },                // pasillo al jefe
  { x: 2580, y: 600,  w: 720, h: 700, room: true },   // 7 sala del jefe
  { x: 2440, y: 740,  w: 120, h: 190 }                // 8 sala chica de la escalera (al norte del pasillo del jefe)
];

export const PLAYER_START = { x: 210, y: 960 };
// Escalera de salida hacia el pueblo (en la sala de entrada)
export const EXIT = { x: 130, y: 960 };

// g = grupo (se alertan entre sí)
export const SPAWNS = [
  // sala de huesos
  { t: 'soldado', x: 860,  y: 860,  g: 1 },
  { t: 'soldado', x: 860,  y: 1060, g: 1 },
  // biblioteca
  { t: 'soldado', x: 870,  y: 400,  g: 2 },
  { t: 'arquero', x: 730,  y: 300,  g: 2 },
  { t: 'arquero', x: 1010, y: 300,  g: 2 },
  // sala de pilares
  { t: 'soldado', x: 1500, y: 860,  g: 3 },
  { t: 'soldado', x: 1500, y: 1060, g: 3 },
  { t: 'arquero', x: 1730, y: 850,  g: 3 },
  { t: 'arquero', x: 1730, y: 1070, g: 3 },
  // cámara sur
  { t: 'soldado', x: 1450, y: 1500, g: 4 },
  { t: 'soldado', x: 1650, y: 1500, g: 4 },
  { t: 'soldado', x: 1550, y: 1650, g: 4 },
  // antesala
  { t: 'soldado', x: 2130, y: 870,  g: 5 },
  { t: 'soldado', x: 2130, y: 1050, g: 5 },
  { t: 'arquero', x: 2320, y: 880,  g: 5 },
  { t: 'arquero', x: 2320, y: 1040, g: 5 },
  // osario
  { t: 'soldado', x: 2150, y: 290,  g: 6 },
  { t: 'soldado', x: 2350, y: 290,  g: 6 },
  { t: 'soldado', x: 2250, y: 440,  g: 6 },
  { t: 'arquero', x: 2090, y: 500,  g: 6 },
  { t: 'arquero', x: 2410, y: 500,  g: 6 },
  // sala del jefe
  { t: 'jefe',    x: 3000, y: 950,  g: 7 },
  { t: 'arquero', x: 3150, y: 700,  g: 7 },
  { t: 'arquero', x: 3150, y: 1200, g: 7 }
];

// Decoración. solid = área de choque (ancho/alto centrados en x,y); sin solid, es solo adorno.
// Con y: se coloca con el centro en (x, y).
export const PROPS = [
  // sala de pilares
  { k: 'pilar', x: 1400, y: 800,  solid: [26, 26] }, { k: 'pilar', x: 1400, y: 1120, solid: [26, 26] },
  { k: 'pilar', x: 1680, y: 800,  solid: [26, 26] }, { k: 'pilar', x: 1680, y: 1120, solid: [26, 26] },
  // entrada
  { k: 'barril', x: 130, y: 840 }, { k: 'barril', x: 160, y: 850 }, { k: 'huesos', x: 300, y: 1080 },
  // sala de huesos
  { k: 'huesos', x: 760, y: 780 }, { k: 'huesos', x: 1000, y: 1130 }, { k: 'huesos', x: 940, y: 960 }, { k: 'barril', x: 680, y: 1140, solid: [18, 18] },
  // biblioteca
  { k: 'estante', x: 740, y: 222, solid: [60, 24] }, { k: 'estante', x: 870, y: 222, solid: [60, 24] }, { k: 'estante', x: 1000, y: 222, solid: [60, 24] },
  { k: 'cofre', x: 870, y: 520, solid: [28, 20] }, { k: 'huesos', x: 700, y: 520 },
  // cámara sur
  { k: 'sarcofago', x: 1370, y: 1450, solid: [28, 50] }, { k: 'sarcofago', x: 1740, y: 1450, solid: [28, 50] },
  { k: 'barril', x: 1330, y: 1700, solid: [18, 18] }, { k: 'barril', x: 1358, y: 1708, solid: [18, 18] }, { k: 'huesos', x: 1550, y: 1560 },
  // antesala
  { k: 'pilar', x: 2060, y: 830, solid: [26, 26] }, { k: 'pilar', x: 2060, y: 1090, solid: [26, 26] },
  { k: 'huesos', x: 2230, y: 960 },
  // osario
  { k: 'sarcofago', x: 2060, y: 260, solid: [28, 50] }, { k: 'sarcofago', x: 2440, y: 260, solid: [28, 50] },
  { k: 'sarcofago', x: 2250, y: 220, solid: [28, 50] }, { k: 'huesos', x: 2150, y: 400 }, { k: 'huesos', x: 2360, y: 420 },
  // sala del jefe
  { k: 'pilar', x: 2700, y: 700,  solid: [26, 26] }, { k: 'pilar', x: 2700, y: 1200, solid: [26, 26] },
  { k: 'pilar', x: 3200, y: 700,  solid: [26, 26] }, { k: 'pilar', x: 3200, y: 1200, solid: [26, 26] },
  { k: 'huesos', x: 2850, y: 780 }, { k: 'huesos', x: 3100, y: 1100 }, { k: 'huesos', x: 2900, y: 1180 }
];
