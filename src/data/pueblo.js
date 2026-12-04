// ===== Datos del Pueblo: mapa, edificios, NPCs y portal a la Cripta =====

export const WORLD = { w: 1600, h: 1000 };
export const BOUNDS = { x1: 70, y1: 70, x2: 1530, y2: 930 };   // límite caminable
export const PLAYER_START = { x: 800, y: 720 };

// Edificios (sólidos). door = punto frente a la puerta (solo decorativo)
export const BUILDINGS = [
  { id: 'alcalde',  x: 640,  y: 190, w: 220, h: 150, nombre: 'Ayuntamiento', wall: 0x6b5a45, roof: 0x4a3b2c },
  { id: 'mercado',  x: 960,  y: 210, w: 200, h: 130, nombre: 'Mercado',      wall: 0x6a4a35, roof: 0x7a2f2a },
  { id: 'maestros', x: 280,  y: 260, w: 190, h: 140, nombre: 'Casa del maestro', wall: 0x5a5f66, roof: 0x3b4048 },
  { id: 'ruina1',   x: 1180, y: 520, w: 150, h: 110, nombre: 'Ruinas', wall: 0x4a4a4a, roof: 0x333333, ruina: true },
  { id: 'ruina2',   x: 260,  y: 600, w: 140, h: 110, nombre: 'Ruinas', wall: 0x4a4a4a, roof: 0x333333, ruina: true }
];

// Otros sólidos: pozo en la plaza
export const SOLIDS = [
  { x: 770, y: 470, w: 60, h: 60 }
];

// Plaza protegida: aquí la vida se recupera mucho más rápido
export const PLAZA = { x: 800, y: 690, r: 100 };

// Portal a la cripta (al este)
export const PORTAL = { x: 1470, y: 500, r: 48 };

// NPCs. Los diálogos son provisorios (Fase B les da misiones).
export const NPCS = [
  {
    id: 'alcalde', nombre: 'Alcalde Edgar', x: 750, y: 375, sprite: 'spr_npc_alcalde',
    dialogo: [
      'Bienvenido, forastero. Este pueblo fue mucho más grande en otros tiempos.',
      'Con oro y materiales podremos reconstruirlo, y traer de vuelta a los comerciantes y artesanos.',
      'Pero primero hay que despejar la cripta que está al este. Los muertos no dejan en paz a nadie.'
    ]
  },
  {
    id: 'mercader', nombre: 'Tobías, mercader', x: 1060, y: 375, sprite: 'spr_npc_mercader',
    dialogo: [
      'Mi puesto está casi vacío... los saqueadores se llevaron todo.',
      'Cuando reúna mercadería, podrás comprar y vender armas conmigo.',
      'Las pociones serán carísimas al principio: no abundan. Más adelante, con más oro, costarán menos.'
    ]
  },
  {
    id: 'maestro', nombre: '', x: 375, y: 435, sprite: null,   // se completa según la clase del jugador
    dialogo: [
      'Todavía no estás listo para aprender de mí.',
      'Gana experiencia en la cripta, ayuda al pueblo, y entonces hablaremos.'
    ]
  }
];
