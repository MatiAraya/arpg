// ===== Texturas del entorno (piso, muros y objetos), dibujadas por código =====

function mk(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function makeTiles(scene) {
  // Piso de piedra: 2x2 losas de 16 px con grietas y manchas
  mk(scene, 'tile_floor', 64, 64, g => {
    const r = rng(11);
    g.fillStyle(0x2b2b37, 1); g.fillRect(0, 0, 64, 64);
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
      const shade = [0x2e2e3a, 0x2a2a35, 0x30303c, 0x282832][Math.floor(r() * 4)];
      g.fillStyle(shade, 1); g.fillRect(tx * 16 + 1, ty * 16 + 1, 15, 15);
      if (r() < 0.3) { g.fillStyle(0x23232d, 1); g.fillRect(tx * 16 + 3 + Math.floor(r() * 8), ty * 16 + 3 + Math.floor(r() * 8), 3, 1); }
    }
    g.fillStyle(0x1f1f28, 1);
    for (let i = 0; i <= 4; i++) { g.fillRect(i * 16, 0, 1, 64); g.fillRect(0, i * 16, 64, 1); }
  });
  // Muro de ladrillos
  mk(scene, 'tile_wall', 32, 32, g => {
    g.fillStyle(0x3b3b4a, 1); g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x4a4a5b, 1);
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 8 : 0;
      for (let x = -8 + off; x < 32; x += 16) g.fillRect(x + 1, row * 8 + 1, 14, 6);
    }
    g.fillStyle(0x2a2a35, 1);
    for (let row = 0; row <= 4; row++) g.fillRect(0, row * 8, 32, 1);
    for (let row = 0; row < 4; row++) { const off = row % 2 ? 8 : 0; for (let x = off; x < 32; x += 16) g.fillRect(x, row * 8, 1, 8); }
  });
  // Pilar de piedra
  mk(scene, 'prop_pilar', 32, 52, g => {
    g.fillStyle(0x000000, 0.35); g.fillEllipse(16, 46, 30, 10);
    g.fillStyle(0x5d5d6c, 1); g.fillRect(6, 8, 20, 36);
    g.fillStyle(0x7a7a8a, 1); g.fillRect(8, 8, 6, 36);
    g.fillStyle(0x484856, 1); g.fillRect(21, 8, 5, 36);
    g.fillStyle(0x6a6a7a, 1); g.fillRect(3, 2, 26, 8); g.fillRect(3, 42, 26, 6);
    g.fillStyle(0x3a3a46, 1); g.fillRect(3, 9, 26, 1); g.fillRect(3, 42, 26, 1);
  });
  // Barril
  mk(scene, 'prop_barril', 22, 26, g => {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(11, 23, 20, 7);
    g.fillStyle(0x6a4524, 1); g.fillRect(3, 3, 16, 19);
    g.fillStyle(0x84592f, 1); g.fillRect(5, 3, 5, 19);
    g.fillStyle(0x2c2c34, 1); g.fillRect(3, 7, 16, 2); g.fillRect(3, 16, 16, 2);
    g.fillStyle(0x4a2f17, 1); g.fillRect(3, 2, 16, 2);
  });
  // Cofre (solo decorativo)
  mk(scene, 'prop_cofre', 32, 26, g => {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(16, 23, 30, 7);
    g.fillStyle(0x5a3a1c, 1); g.fillRect(2, 8, 28, 14);
    g.fillStyle(0x7a5228, 1); g.fillRect(2, 3, 28, 8);
    g.fillStyle(0x2c2c34, 1); g.fillRect(2, 10, 28, 2); g.fillRect(8, 3, 2, 19); g.fillRect(22, 3, 2, 19);
    g.fillStyle(0xd9b040, 1); g.fillRect(14, 10, 4, 5);
  });
  // Huesos
  mk(scene, 'prop_huesos', 26, 14, g => {
    g.fillStyle(0xcfcab8, 1);
    g.fillRect(2, 8, 10, 2); g.fillRect(1, 7, 2, 4); g.fillRect(11, 7, 2, 4);
    g.fillRect(14, 3, 8, 2); g.fillRect(13, 2, 2, 4); g.fillRect(21, 2, 2, 4);
    g.fillCircle(19, 10, 3);
    g.fillStyle(0x15151a, 1); g.fillRect(17, 9, 1, 2); g.fillRect(20, 9, 1, 2);
  });
  // Estante con libros
  mk(scene, 'prop_estante', 64, 30, g => {
    g.fillStyle(0x4a3018, 1); g.fillRect(2, 2, 60, 26);
    g.fillStyle(0x2c1c0e, 1); g.fillRect(4, 4, 56, 10); g.fillRect(4, 16, 56, 10);
    const cols = [0x8a3030, 0x30608a, 0x3a7a3a, 0x8a7030, 0x6a3a8a];
    const r = rng(5);
    for (let row = 0; row < 2; row++) for (let x = 5; x < 58; x += 4) {
      g.fillStyle(cols[Math.floor(r() * cols.length)], 1); g.fillRect(x, 5 + row * 12, 3, 8 - Math.floor(r() * 3));
    }
  });
  // Sarcófago
  mk(scene, 'prop_sarcofago', 34, 60, g => {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(17, 55, 32, 8);
    g.fillStyle(0x5a5a68, 1); g.fillRect(3, 3, 28, 50);
    g.fillStyle(0x72727f, 1); g.fillRect(5, 5, 24, 46);
    g.fillStyle(0x4a4a58, 1); g.fillRect(9, 9, 16, 38);
    g.fillStyle(0x8a8a98, 1); g.fillRect(15, 13, 4, 20); g.fillRect(11, 19, 12, 3);
  });
  // Antorcha de pared
  mk(scene, 'prop_antorcha', 12, 26, g => {
    g.fillStyle(0x3a2a18, 1); g.fillRect(5, 10, 3, 14);
    g.fillStyle(0x55555e, 1); g.fillRect(3, 9, 7, 3);
    g.fillStyle(0xd9722b, 1); g.fillRect(4, 3, 5, 7);
    g.fillStyle(0xffd23a, 1); g.fillRect(5, 5, 3, 4);
    g.fillStyle(0xfff0a0, 1); g.fillRect(6, 7, 1, 2);
  });
  // Charco de luz suave
  mk(scene, 'luz', 128, 128, g => {
    for (let i = 10; i > 0; i--) { g.fillStyle(0xffb050, 0.018); g.fillCircle(64, 64, i * 6.2); }
  });
}
