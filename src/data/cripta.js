// ===== Datos de la Cripta (mazmorra 1): mapa, enemigos y decoración =====
// Camino principal: Entrada → Sala de huesos → Sala de pilares → Antesala → Sala del jefe.
// Salas laterales opcionales: Biblioteca (norte), Cámara sur y Osario (norte, tras la antesala).

const A_WORLD = { w: 3400, h: 1900 };

// Rectángulos de piso que se superponen un poco (room: sala grande, lleva antorchas)
const A_FLOORS = [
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

const A_START = { x: 210, y: 960 };
// Escalera de salida hacia el pueblo (en la sala de entrada)
const A_EXIT = { x: 130, y: 960 };

// g = grupo (se alertan entre sí)
const A_SPAWNS = [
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
const A_PROPS = [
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

// ===== Distribución B: "Galerías" (otra forma de recorrer: sube por la capilla, el jefe está al noreste) =====
const B_WORLD = { w: 3400, h: 1900 };
const B_FLOORS = [
  { x: 100,  y: 1400, w: 380, h: 340, room: true },   // entrada
  { x: 460,  y: 1520, w: 200, h: 80 },
  { x: 640,  y: 1300, w: 600, h: 420, room: true },   // galería
  { x: 900,  y: 1000, w: 80,  h: 320 },
  { x: 700,  y: 480,  w: 560, h: 540, room: true },   // capilla
  { x: 1240, y: 700,  w: 200, h: 80 },
  { x: 1420, y: 380,  w: 620, h: 520, room: true },   // cripta alta
  { x: 2020, y: 560,  w: 240, h: 80 },
  { x: 2240, y: 300,  w: 900, h: 560, room: true },   // sala del jefe
  { x: 1220, y: 1480, w: 240, h: 80 },
  { x: 1440, y: 1260, w: 520, h: 520, room: true },   // sala de columnas
  { x: 1940, y: 1480, w: 260, h: 80 },
  { x: 2180, y: 1240, w: 640, h: 500, room: true },   // osario sur
  { x: 2880, y: 840,  w: 140, h: 190 }                // sala chica de la escalera
];
const B_SPAWNS = [
  { t: 'soldado', x: 780,  y: 1420, g: 1 }, { t: 'soldado', x: 780,  y: 1620, g: 1 }, { t: 'arquero', x: 1150, y: 1380, g: 1 },
  { t: 'soldado', x: 850,  y: 800,  g: 2 }, { t: 'soldado', x: 1100, y: 800,  g: 2 }, { t: 'soldado', x: 980, y: 950, g: 2 }, { t: 'arquero', x: 780, y: 560, g: 2 }, { t: 'arquero', x: 1180, y: 560, g: 2 },
  { t: 'soldado', x: 1600, y: 1400, g: 3 }, { t: 'soldado', x: 1800, y: 1400, g: 3 }, { t: 'soldado', x: 1600, y: 1640, g: 3 }, { t: 'arquero', x: 1850, y: 1680, g: 3 },
  { t: 'soldado', x: 1600, y: 500,  g: 4 }, { t: 'soldado', x: 1850, y: 500,  g: 4 }, { t: 'soldado', x: 1730, y: 780, g: 4 }, { t: 'arquero', x: 1500, y: 820, g: 4 }, { t: 'arquero', x: 1960, y: 820, g: 4 },
  { t: 'soldado', x: 2350, y: 1400, g: 6 }, { t: 'soldado', x: 2650, y: 1400, g: 6 }, { t: 'soldado', x: 2500, y: 1600, g: 6 }, { t: 'arquero', x: 2260, y: 1650, g: 6 }, { t: 'arquero', x: 2740, y: 1650, g: 6 },
  { t: 'arquero', x: 2500, y: 420, g: 7 }, { t: 'arquero', x: 2500, y: 760, g: 7 }
];
const B_PROPS = [
  { k: 'barril', x: 150, y: 1440 }, { k: 'barril', x: 180, y: 1450 }, { k: 'huesos', x: 330, y: 1680 },
  { k: 'huesos', x: 760, y: 1360 }, { k: 'huesos', x: 1120, y: 1660 }, { k: 'barril', x: 680, y: 1690, solid: [18, 18] },
  { k: 'estante', x: 800, y: 502, solid: [60, 24] }, { k: 'estante', x: 980, y: 502, solid: [60, 24] }, { k: 'estante', x: 1160, y: 502, solid: [60, 24] },
  { k: 'huesos', x: 760, y: 960 }, { k: 'huesos', x: 1200, y: 900 },
  { k: 'pilar', x: 1560, y: 1380, solid: [26, 26] }, { k: 'pilar', x: 1840, y: 1380, solid: [26, 26] },
  { k: 'pilar', x: 1560, y: 1660, solid: [26, 26] }, { k: 'pilar', x: 1840, y: 1660, solid: [26, 26] },
  { k: 'sarcofago', x: 1500, y: 450, solid: [28, 50] }, { k: 'sarcofago', x: 1960, y: 450, solid: [28, 50] }, { k: 'huesos', x: 1730, y: 640 },
  { k: 'sarcofago', x: 2260, y: 1330, solid: [28, 50] }, { k: 'sarcofago', x: 2740, y: 1330, solid: [28, 50] }, { k: 'huesos', x: 2500, y: 1480 },
  { k: 'pilar', x: 2400, y: 400, solid: [26, 26] }, { k: 'pilar', x: 2400, y: 760, solid: [26, 26] },
  { k: 'pilar', x: 2900, y: 400, solid: [26, 26] }, { k: 'pilar', x: 2900, y: 760, solid: [26, 26] },
  { k: 'huesos', x: 2700, y: 700 }, { k: 'huesos', x: 3000, y: 450 }
];

const LAYOUTS = {
  A: { world: A_WORLD, floors: A_FLOORS, start: A_START, exit: A_EXIT, spawns: A_SPAWNS, props: A_PROPS,
       chest: { x: 3220, y: 950 }, stairs: { x: 2500, y: 800 }, tomo: { x: 880, y: 330 },
       salas: { biblioteca: { x: 870, y: 330 }, osario: { x: 2250, y: 330 }, camara: { x: 1600, y: 1690 } },
       jefe1: { x: 3000, y: 950 }, jefes3: [{ x: 2250, y: 380 }, { x: 1550, y: 1560 }, { x: 3000, y: 950 }], vacia3: [6, 4] },
  B: { world: B_WORLD, floors: B_FLOORS, start: { x: 230, y: 1570 }, exit: { x: 140, y: 1570 }, spawns: B_SPAWNS, props: B_PROPS,
       chest: { x: 3060, y: 580 }, stairs: { x: 2950, y: 930 }, tomo: { x: 980, y: 560 },
       salas: { biblioteca: { x: 980, y: 560 }, osario: { x: 2500, y: 1330 }, camara: { x: 1700, y: 1700 } },
       jefe1: { x: 2800, y: 580 }, jefes3: [{ x: 1730, y: 640 }, { x: 2500, y: 1500 }, { x: 2800, y: 580 }], vacia3: [4, 6] }
};
// Cada piso usa una distribución y una orientación distintas (sw = girada, fx/fy = espejo): así no se siente el mismo recorrido
const VARIANTES = [
  ['A', {}], ['B', {}], ['A', { fx: 1 }], ['B', { fy: 1 }], ['A', { fy: 1 }],
  ['B', { fx: 1 }], ['A', { sw: 1 }], ['B', { sw: 1, fx: 1 }], ['A', { sw: 1, fx: 1 }], ['B', { sw: 1, fy: 1 }]
];

export function crearMapa(piso, nJefes = 1) {
  const [id, o] = VARIANTES[(piso - 1) % VARIANTES.length], L = LAYOUTS[id];
  const W0 = L.world, W = o.sw ? { w: W0.h, h: W0.w } : W0;
  const pt = (x, y) => { if (o.sw) [x, y] = [y, x]; if (o.fx) x = W.w - x; if (o.fy) y = W.h - y; return { x, y }; };
  const rect = f => {
    let { x, y, w, h } = f; if (o.sw) { [x, y] = [y, x]; [w, h] = [h, w]; }
    if (o.fx) x = W.w - x - w; if (o.fy) y = W.h - y - h;
    return Object.assign({}, f, { x, y, w, h });
  };
  const spawns = L.spawns.filter(sp => !(nJefes > 1 && L.vacia3.includes(sp.g)) && sp.t !== 'jefe').map(sp => Object.assign({}, sp, pt(sp.x, sp.y)));
  return {
    id, WORLD: W, FLOORS: L.floors.map(rect), PLAYER_START: pt(L.start.x, L.start.y), EXIT: pt(L.exit.x, L.exit.y),
    SPAWNS: spawns,
    PROPS: L.props.map(pr => Object.assign({}, pr, pt(pr.x, pr.y), pr.solid ? { solid: o.sw ? [pr.solid[1], pr.solid[0]] : pr.solid } : {})),
    chest: pt(L.chest.x, L.chest.y), stairs: pt(L.stairs.x, L.stairs.y), tomo: pt(L.tomo.x, L.tomo.y),
    salas: Object.fromEntries(Object.entries(L.salas).map(([k, v]) => [k, pt(v.x, v.y)])),
    jefes: (nJefes > 1 ? L.jefes3 : [L.jefe1]).map(j => pt(j.x, j.y))
  };
}
