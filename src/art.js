// ===== Arte real: paquete 0x72 DungeonTileset II (CC0) =====
// Todo vive en una sola hoja ('dng'); cada recorte se llama por su nombre (ver assets/0x72/frames.json).

export const CLASS_SPRITE = { guerrero: 'knight_m', arquero: 'elf_m', mago: 'wizzard_m' };
export const MAESTRO_SPRITE = { guerrero: 'knight_f', arquero: 'elf_f', mago: 'wizzard_f' };

export function preloadArt(scene) {
  scene.load.image('dng', 'assets/0x72/dungeon.png');
  scene.load.json('dngframes', 'assets/0x72/frames.json');
  scene.load.image('kn', 'assets/kenney/sheet.png');   // Kenney Roguelike/RPG Pack (CC0): pueblo
}

export function setupArt(scene) {
  if (scene.anims.exists('coin_spin')) return;
  const frames = scene.cache.json.get('dngframes');
  const tex = scene.textures.get('dng');
  Object.keys(frames).forEach(n => { const [x, y, w, h] = frames[n]; tex.add(n, 0, x, y, w, h); });
  // Animaciones de cada personaje: <nombre>_idle y <nombre>_run
  const bases = new Set();
  Object.keys(frames).forEach(n => { const m = n.match(/^(.*)_(idle|run)_anim_f0$/); if (m) bases.add(m[1]); });
  bases.forEach(b => ['idle', 'run'].forEach(a => {
    const fr = [];
    for (let i = 0; frames[`${b}_${a}_anim_f${i}`]; i++) fr.push({ key: 'dng', frame: `${b}_${a}_anim_f${i}` });
    scene.anims.create({ key: `${b}_${a}`, frames: fr, frameRate: a === 'idle' ? 6 : 10, repeat: -1 });
  }));
  scene.anims.create({ key: 'coin_spin', frames: [0, 1, 2, 3].map(i => ({ key: 'dng', frame: 'coin_anim_f' + i })), frameRate: 8, repeat: -1 });
}

// Recorte de la hoja de Kenney por columna y fila (16x16, con 1 px de separación)
export function kf(scene, col, row) {
  const k = `k_${col}_${row}`, tex = scene.textures.get('kn');
  if (!tex.has(k)) tex.add(k, 0, col * 17, row * 17, 16, 16);
  return k;
}

// Personaje animado (quieto por defecto)
export function charSprite(scene, x, y, base, scale = 2) {
  return scene.add.sprite(x, y, 'dng', base + '_idle_anim_f0').setScale(scale).setOrigin(0.5, 0.68).play(base + '_idle');
}

// Cambia entre quieto y caminando sin reiniciar la animación
export function setMoving(spr, base, moving) {
  spr.anims.play(base + (moving ? '_run' : '_idle'), true);
}
