// ===== Sprites: pixel art dibujado por código (sin archivos externos, por ahora) =====
// ===== Sprites: pixel art dibujado por código (sin archivos externos) =====
// Cada sprite es una cuadrícula de 16x16; cada letra es un color de la paleta.
export const SPRITE_SCALE = 2;   // cada "pixel" mide 2x2 píxeles reales -> sprite de 32x32
const PALETTE = {
  k: 0x15171d, s: 0xf1c79b, e: 0x1a1a22, w: 0xf2f6fa, y: 0xf2c14e, g: 0x8a5a2b, n: 0x5b3a1a, u: 0x8a5a2b,
  h: 0xaab4c4, b: 0x3a7bd5, d: 0x24508f,          // guerrero: casco, armadura, sombra
  l: 0x58c26a, m: 0x2f8a40,                        // arquero: capucha, sombra
  p: 0x9a5be0, q: 0x6a35b0, o: 0xff8a2a,           // mago: túnica, sombra, orbe
  r: 0xd8312b, t: 0x8f1d1d, v: 0xffd84d,           // enemigo: cuerpo, sombra, ojos
  a: 0x4a3320, c: 0x8a6a40, x: 0x5f4526            // aldeano: pelo, tela, tela en sombra
};
const SPRITES = {
  guerrero: [
    '................',
    '......kkkk....w.',
    '.....khhhhk...w.',
    '.....khyyhk...w.',
    '.....ksesek...w.',
    '......kssk...kwk',
    '....kkbbbbkk.kgk',
    '...kbbbbbbbbkkg.',
    '...kbbyyyybbk.g.',
    '...ksbbbbbbsk...',
    '...kkbbddbbkk...',
    '.....kbbbbk.....',
    '.....kddddk.....',
    '.....kd..dk.....',
    '....kkk..kkk....',
    '................'
  ],
  arquero: [
    '................',
    '......kkkk......',
    '.....kllllk...u.',
    '....kllllllk.u..',
    '....klssssk.uk..',
    '....klsesek.u.k.',
    '.....ksssskuk...',
    '....kllllllk.k..',
    '...kllmmmmllkuk.',
    '...ksllllllsk.u.',
    '....klllllk..u..',
    '.....kmmmmk.u...',
    '.....kllllk.....',
    '.....km..mk.....',
    '....kkk..kkk....',
    '................'
  ],
  mago: [
    '.......k........',
    '......kpk.....o.',
    '.....kpppk...ooo',
    '....kppppqk..koo',
    '...kkkkkkkkk.gk.',
    '.....ksssk...g..',
    '.....ksesk...g..',
    '......kssk..kg..',
    '....kkppppkkkg..',
    '...kppppppppkg..',
    '...kppyyyyppkg..',
    '...ksppppppsk...',
    '....kpppppqk....',
    '....kppqqppk....',
    '...kkqqqqqqkk...',
    '................'
  ],
  enemigo: [
    '................',
    '..k..........k..',
    '..kk........kk..',
    '..krk......krk..',
    '...krrrrrrrrk...',
    '..krrrrrrrrrrk..',
    '.krrvvrrrrvvrrk.',
    '.krrvekrrkevrrk.',
    '.krrrrrrrrrrrrk.',
    '.krrrkwwwwkrrrk.',
    '..krrrkkkkrrrk..',
    '..kttrrrrrrttk..',
    '...kttttttttk...',
    '...krk....krk...',
    '..kkkk....kkkk..',
    '................'
  ],
  aldeano: [
    '................',
    '......kkkk......',
    '.....kaaaak.....',
    '....kaaaaaak....',
    '....kassssak....',
    '.....ksesek.....',
    '......kssk......',
    '....kkcccckk....',
    '...kcccccccck...',
    '...kcxyyyyxck...',
    '...ksccccccsk...',
    '....kccxxcck....',
    '....kccxxcck....',
    '....kcccccck....',
    '....kxxkkxxk....',
    '....kkk..kkk....'
  ],
  pocion: [
    '................',
    '.......nn.......',
    '......knnk......',
    '.......kk.......',
    '......kwwk......',
    '.....kwrrwk.....',
    '....kwrrrrwk....',
    '....kwrvrrwk....',
    '....kwrrrrwk....',
    '....kwrrrrwk....',
    '.....kwrrwk.....',
    '......kkkk......',
    '................',
    '................',
    '................',
    '................'
  ]
};
// Texturas: nombre, cuadrícula base, y colores que cambian (para variantes de color)
const TEXTURES = [
  ['spr_guerrero', 'guerrero', {}],
  ['spr_arquero', 'arquero', {}],
  ['spr_mago', 'mago', {}],
  ['spr_enemigo', 'enemigo', {}],
  ['spr_enemigo_arq', 'arquero', { l: 0xd9722b, m: 0x8f4518 }],
  ['spr_jefe', 'enemigo', { r: 0x6a35c0, t: 0x3a1c78, v: 0xff4040 }],
  ['spr_pocion', 'pocion', {}],
  ['spr_npc_alcalde', 'aldeano', { c: 0x7a7a88, x: 0x555566, a: 0xd0d0d0 }],
  ['spr_npc_mercader', 'aldeano', { c: 0x9a6b2f, x: 0x6b4a1f, a: 0x2a1a0a }],
  ['spr_npc_guerrero', 'aldeano', { c: 0x3a7bd5, x: 0x24508f, a: 0x3a2a1a }],
  ['spr_npc_arquero', 'aldeano', { c: 0x58c26a, x: 0x2f8a40, a: 0x6a4a22 }],
  ['spr_npc_mago', 'aldeano', { c: 0x9a5be0, x: 0x6a35b0, a: 0xdddddd }]
];
export function makeSprites(scene) {
  TEXTURES.forEach(([tex, grid, over]) => {
    if (scene.textures.exists(tex)) return;
    const pal = Object.assign({}, PALETTE, over);
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    SPRITES[grid].forEach((row, y) => {
      for (let x = 0; x < 16; x++) {
        const c = pal[row[x]];
        if (c === undefined) continue;
        g.fillStyle(c, 1);
        g.fillRect(x * SPRITE_SCALE, y * SPRITE_SCALE, SPRITE_SCALE, SPRITE_SCALE);
      }
    });
    g.generateTexture(tex, 16 * SPRITE_SCALE, 16 * SPRITE_SCALE);
    g.destroy();
  });
}
