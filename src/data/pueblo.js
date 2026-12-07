// ===== Datos del Pueblo (aldea medieval amurallada): mapa, edificios, NPCs y puerta de la Cripta =====

export const WORLD = { w: 1600, h: 1000 };
export const BOUNDS = { x1: 48, y1: 100, x2: 1552, y2: 930 };   // límite caminable (la muralla queda fuera)
export const PLAYER_START = { x: 800, y: 850 }   // fuera de la plaza, para que no se cure al entrar;

// Edificios (sólidos). tipo: casa (techo + muro), cementerio, ruina
export const BUILDINGS = [
  { id: 'alcalde',  tipo: 'casa', x: 640,  y: 180, w: 224, h: 160, nombre: 'Ayuntamiento', piedra: true, estandarte: 'rojo' },
  { id: 'mercado',  tipo: 'casa', x: 960,  y: 200, w: 192, h: 160, nombre: 'Mercado' },
  { id: 'maestros', tipo: 'casa', x: 280,  y: 250, w: 192, h: 160, nombre: 'Casa del maestro', piedra: true },
  { id: 'cementerio', tipo: 'cementerio', x: 1180, y: 600, w: 192, h: 128, nombre: 'Cementerio' },
  { id: 'ruina2',   tipo: 'ruina', x: 260, y: 620, w: 160, h: 96, nombre: 'Casa en ruinas' }
];

// Otros sólidos: monumento en el centro de la plaza
export const SOLIDS = [
  { x: 784, y: 674, w: 32, h: 30 },      // monumento
  { x: 1100, y: 404, w: 96, h: 28 }      // mesa de Tobías
];

// Plaza protegida: aquí la vida se recupera mucho más rápido
export const PLAZA = { x: 800, y: 690, r: 100 };

// Puerta de la cripta (en la muralla norte)
export const PORTAL = { x: 1360, y: 112, r: 40 };

// Decoración (solo adorno): árboles y arbustos
export const ARBOLES = [
  [120, 140], [190, 120], [110, 230], [1470, 860], [1400, 890], [1500, 780], [120, 860], [200, 890], [110, 780],
  [1480, 300], [1440, 380], [560, 880], [1040, 890], [420, 120], [520, 100], [1180, 130]
];
export const ARBUSTOS = [
  [330, 520], [560, 330], [920, 150], [1250, 440], [1260, 830], [700, 880], [900, 880], [160, 560], [1500, 600]
];
export const CAJAS = [[1010, 392, 'barril'], [1040, 400, 'caja'], [1100, 396, 'barril'], [1130, 398, 'caja']];

// NPCs. Los diálogos del alcalde y del maestro dependen de la misión (ver misiones.js).
export const NPCS = [
  {
    id: 'alcalde', nombre: 'Alcalde Edgar', x: 750, y: 392, sprite: 'alcalde',
    dialogo: ['...']
  },
  {
    id: 'mercader', nombre: 'Tobías, mercader', x: 1060, y: 392, sprite: 'mercader',
    dialogo: [
      'Mi puesto está casi vacío... los saqueadores se llevaron todo.',
      'Cuando reúna mercadería, podrás comprar y vender armas conmigo.',
      'Vuelve más adelante, cuando el pueblo esté más tranquilo.'
    ]
  },
  {
    id: 'expedicionario', nombre: 'Ismael, expedicionario', x: 905, y: 440, sprite: 'expedicionario',
    dialogo: ['...']
  },
  {
    id: 'maestro', nombre: '', x: 375, y: 440, sprite: null,   // se completa según la clase del jugador
    dialogo: ['...']
  }
];
