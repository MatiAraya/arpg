// ===== Arte real: paquete 0x72 DungeonTileset II (CC0) =====
// Todo vive en una sola hoja ('dng'); cada recorte se llama por su nombre (ver assets/0x72/frames.json).

// Personajes: LPC (Liberated Pixel Cup, ver assets/lpc/CREDITOS-LPC.txt). 4 direcciones, ataque y muerte animados.
// El resto (mazmorra, monedas, objetos) sigue usando 0x72.
import { LPC } from './data/lpc.js';

export const CLASS_SPRITE = { guerrero: 'guerrero', arquero: 'arquero', mago: 'mago' };
export const MAESTRO_SPRITE = { guerrero: 'maestro_guerrero', arquero: 'maestro_arquero', mago: 'maestro_mago' };
const LPC_ESCALA = 0.75;            // escala 0x72 "2" = LPC x1,5 (personajes más altos)
const LPC_DIRS = ['up', 'left', 'down', 'right'];
const LPC_ATAQUE = ['slash', 'thrust', 'shoot', 'spellcast'];
// Ataques en dos tiempos (enemigos): carga = cuadros hasta 'corte' (se sostiene la pose tensa), golpe = el resto, rápido
const LPC_CORTE = { slash: 3, thrust: 4, shoot: 9, spellcast: 5 };
export const isLpc = base => !!LPC[base];

export function preloadArt(scene) {
  scene.load.image('dng', 'assets/0x72/dungeon.png');
  scene.load.json('dngframes', 'assets/0x72/frames.json');
  scene.load.image('kn', 'assets/kenney/sheet.png');   // Kenney Roguelike/RPG Pack (CC0): pueblo
  Object.entries(LPC).forEach(([n, anims]) => Object.entries(anims).forEach(([a, m]) =>
    scene.load.spritesheet(`lpc_${n}_${a}`, `assets/lpc/${n}_${a}.png`, { frameWidth: m.cell, frameHeight: m.cell })));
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
  // LPC: lpc_<nombre>_<anim>_<dir>  (la caminata omite el cuadro 0, que es la pose quieta)
  Object.entries(LPC).forEach(([n, anims]) => Object.entries(anims).forEach(([a, m]) => {
    for (let r = 0; r < m.rows; r++) {
      const d = m.rows === 1 ? 'down' : LPC_DIRS[r], s0 = a === 'walk' ? 1 : 0;
      scene.anims.create({ key: `lpc_${n}_${a}_${d}`, frameRate: a === 'walk' ? 11 : 14, repeat: a === 'walk' ? -1 : 0,
        frames: scene.anims.generateFrameNumbers(`lpc_${n}_${a}`, { start: r * m.frames + s0, end: r * m.frames + m.frames - 1 }) });
      const k = LPC_CORTE[a];
      if (k) {   // carga y golpe por separado
        scene.anims.create({ key: `lpc_${n}_${a}_${d}_carga`, frameRate: 10, repeat: 0, frames: scene.anims.generateFrameNumbers(`lpc_${n}_${a}`, { start: r * m.frames, end: r * m.frames + k - 1 }) });
        scene.anims.create({ key: `lpc_${n}_${a}_${d}_golpe`, frameRate: 18, repeat: 0, frames: scene.anims.generateFrameNumbers(`lpc_${n}_${a}`, { start: r * m.frames + k, end: r * m.frames + m.frames - 1 }) });
      }
    }
  }));
  scene.anims.create({ key: 'coin_spin', frames: [0, 1, 2, 3].map(i => ({ key: 'dng', frame: 'coin_anim_f' + i })), frameRate: 8, repeat: -1 });
}

// Recorte de la hoja de Kenney por columna y fila (16x16, con 1 px de separación)
export function kf(scene, col, row) {
  const k = `k_${col}_${row}`, tex = scene.textures.get('kn');
  if (!tex.has(k)) tex.add(k, 0, col * 17, row * 17, 16, 16);
  return k;
}

// Personaje animado (quieto por defecto). La escala es la de 0x72 (2 = tamaño normal).
export function charSprite(scene, x, y, base, scale = 2) {
  if (!isLpc(base)) return scene.add.sprite(x, y, 'dng', base + '_idle_anim_f0').setScale(scale).setOrigin(0.5, 0.68).play(base + '_idle');
  const spr = scene.add.sprite(x, y, `lpc_${base}_walk`, 2 * LPC[base].walk.frames).setScale(scale * LPC_ESCALA);
  spr.lpc = base; spr.dir = 'down'; spr.busy = false; spr.muerto = false;
  spr.setFlipX = function () { return this; };   // los LPC tienen 4 direcciones: nunca se espejan
  lpcOrigen(spr);
  return spr;
}

// Los pies quedan 18 px (a escala 1,5) bajo el punto del personaje, igual que con 0x72
function lpcOrigen(spr) { const c = spr.frame.width; spr.setOrigin(0.5, (c === 128 ? 80 : 48) / c); }
function lpcDir(dx, dy, prev) {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return prev;
  return Math.abs(dx) >= Math.abs(dy) * 0.9 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}
function lpcQuieto(spr) {
  const m = LPC[spr.lpc].walk;
  spr.anims.stop(); spr.setTexture(`lpc_${spr.lpc}_walk`, LPC_DIRS.indexOf(spr.dir) * m.frames); lpcOrigen(spr);
}

// Hacia dónde mira cuando está quieto (por ejemplo, hacia el enemigo marcado)
export function setFacing(spr, dx, dy) {
  if (!spr.lpc) { if (Math.abs(dx) > 0.01) Phaser.GameObjects.Sprite.prototype.setFlipX.call(spr, dx < 0); return; }
  spr.mira = { x: dx, y: dy };
}

// Cambia entre quieto y caminando sin reiniciar la animación
export function setMoving(spr, base, moving) {
  if (!spr.lpc) { spr.anims.play(base + (moving ? '_run' : '_idle'), true); return; }
  const dx = spr.x - (spr.px === undefined ? spr.x : spr.px), dy = spr.y - (spr.py === undefined ? spr.y : spr.py);
  spr.px = spr.x; spr.py = spr.y;
  if (spr.busy || spr.muerto) return;
  if (moving) {
    if (Math.hypot(dx, dy) > 0.3) spr.dir = lpcDir(dx, dy, spr.dir);
    spr.play(`lpc_${spr.lpc}_walk_${spr.dir}`, true); lpcOrigen(spr);
  } else {
    if (spr.mira) spr.dir = lpcDir(spr.mira.x, spr.mira.y, spr.dir);
    if (spr.anims.isPlaying || spr.frame.name !== LPC_DIRS.indexOf(spr.dir) * LPC[spr.lpc].walk.frames) lpcQuieto(spr);
  }
}

// Animación de ataque hacia (dx, dy). ms = cuánto dura (para calzar con el aviso del enemigo).
export function playAttack(spr, dx, dy, ms, anim) {
  if (!spr.lpc || spr.muerto) return;
  const a = animAtaque(spr.lpc, anim);
  if (!a) return;
  spr.dir = lpcDir(dx, dy, spr.dir);
  spr.busy = true;
  spr.play({ key: `lpc_${spr.lpc}_${a}_${spr.dir}`, duration: ms || undefined }); lpcOrigen(spr);
  spr.off('animationcomplete'); spr.once('animationcomplete', () => { spr.busy = false; if (!spr.muerto && spr.active) lpcQuieto(spr); });
}

// Qué animación de ataque usa un personaje: la pedida si la tiene; si no, la primera que tenga
export function animAtaque(base, quiere) {
  const L = LPC[base]; if (!L) return null;
  return (quiere && L[quiere]) ? quiere : LPC_ATAQUE.find(k => L[k]) || null;
}
// Ataque de enemigo en dos tiempos: se prepara durante el aviso (pose tensa sostenida) y descarga rápido justo al final.
// ms = lo que dura el aviso; anim = 'slash' | 'thrust' | 'shoot' | 'spellcast' (si no la tiene, usa la suya)
const GOLPE_MS = 200;
export function playWindup(spr, dx, dy, ms, anim) {
  if (!spr.lpc || spr.muerto) return;
  const a = animAtaque(spr.lpc, anim);
  if (!a) return;
  if (!ms || ms < 330) { playAttack(spr, dx, dy, (ms || 250) + 120, a); return; }
  spr.dir = lpcDir(dx, dy, spr.dir);
  spr.busy = true; spr.off('animationcomplete');
  const d = spr.dir, carga = Math.min(ms - GOLPE_MS / 2, Math.max(260, ms * 0.6));
  spr.play({ key: `lpc_${spr.lpc}_${a}_${d}_carga`, duration: carga }); lpcOrigen(spr);
  if (spr.golpeEv) spr.golpeEv.remove();
  spr.golpeEv = spr.scene.time.delayedCall(ms - GOLPE_MS / 2, () => {
    spr.golpeEv = null;
    if (spr.muerto || !spr.active) return;
    spr.off('animationcomplete');
    spr.play({ key: `lpc_${spr.lpc}_${a}_${d}_golpe`, duration: GOLPE_MS }); lpcOrigen(spr);
    spr.once('animationcomplete', () => { spr.busy = false; if (!spr.muerto && spr.active) lpcQuieto(spr); });
  });
}
// Corta un ataque en curso (por ejemplo, si el enemigo queda aturdido)
export function cancelAttack(spr) {
  if (!spr.lpc || spr.muerto) return;
  if (spr.golpeEv) { spr.golpeEv.remove(); spr.golpeEv = null; }
  if (spr.busy) { spr.off('animationcomplete'); spr.busy = false; lpcQuieto(spr); }
}

// Animación de caída (true si el personaje la tiene)
export function playDeath(spr) {
  if (!spr.lpc || !LPC[spr.lpc].hurt) return false;
  if (spr.golpeEv) { spr.golpeEv.remove(); spr.golpeEv = null; }
  spr.muerto = true; spr.busy = true; spr.off('animationcomplete');
  spr.play({ key: `lpc_${spr.lpc}_hurt_down`, duration: 450 }); lpcOrigen(spr);
  return true;
}
