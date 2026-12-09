// ===== Efectos visuales de combate y curación =====
// Estilo sobrio: colores apagados, brillos suaves y cortos, nada de destellos chillones.

// Texturas que se dibujan una sola vez por código
function texturas(scene) {
  if (scene.textures.exists('fx_flecha')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  // Flecha de 26x8 apuntando a la derecha: plumas, asta de madera y punta de hierro
  g.fillStyle(0xd9d2bf, 1); g.fillTriangle(0, 1, 6, 4, 3, 4); g.fillTriangle(0, 7, 6, 4, 3, 4);
  g.fillStyle(0x7a5a36, 1); g.fillRect(3, 3, 17, 2);
  g.fillStyle(0x9aa3ad, 1); g.fillTriangle(18, 0, 26, 4, 18, 8);
  g.fillStyle(0xd6dde4, 1); g.fillTriangle(19, 2, 25, 4, 19, 4);
  g.generateTexture('fx_flecha', 26, 8); g.clear();
  // Brillo redondo suave (blanco, se tiñe al usarlo)
  for (let r = 16; r >= 1; r--) { g.fillStyle(0xffffff, 0.06 + 0.94 * Math.pow(1 - r / 16, 2.2)); g.fillCircle(16, 16, r); }
  g.generateTexture('fx_brillo', 32, 32); g.clear();
  // Chispa pequeña
  g.fillStyle(0xffffff, 1); g.fillCircle(3, 3, 3);
  g.generateTexture('fx_chispa', 6, 6);
  g.destroy();
}

// ---------- Proyectiles ----------
// Devuelve un contenedor que se mueve igual que el antiguo punto (x, y, destroy)
export function crearProyectil(scene, x, y, tipo, ang = 0) {
  texturas(scene);
  const c = scene.add.container(x, y).setDepth(4);
  c.fxTipo = tipo; c.fxEstela = 0;
  if (tipo === 'flecha' || tipo === 'flecha_fuerte') {
    const f = scene.add.image(0, 0, 'fx_flecha').setOrigin(0.75, 0.5);
    if (tipo === 'flecha_fuerte') { f.setScale(1.25); c.add(scene.add.image(4, 0, 'fx_brillo').setScale(0.9, 0.45).setTint(0xe8e4cf).setAlpha(0.35).setBlendMode('ADD')); }
    c.add(f);
  } else {
    const fuego = tipo === 'fuego';
    const col = fuego ? 0xff8a3a : 0xa98cff, nucleo = fuego ? 0xffe2b0 : 0xeee6ff, esc = fuego ? 1.15 : 0.62;
    const halo = scene.add.image(0, 0, 'fx_brillo').setTint(col).setScale(esc * 1.5).setAlpha(0.55).setBlendMode('ADD');
    const centro = scene.add.image(0, 0, 'fx_brillo').setTint(nucleo).setScale(esc * 0.6).setBlendMode('ADD');
    c.add([halo, centro]);
    scene.tweens.add({ targets: halo, scale: esc * 1.75, alpha: 0.42, duration: 180, yoyo: true, repeat: -1 });
  }
  c.rotation = ang;
  c.fxColor = tipo === 'fuego' ? 0xff8a3a : tipo === 'misil' ? 0xa98cff : 0xe8e4cf;
  return c;
}

// Llamar cada cuadro tras mover el proyectil: lo orienta y deja una estela corta
export function moverProyectil(scene, c, ang, dt) {
  c.rotation = ang;
  const flecha = c.fxTipo !== 'fuego' && c.fxTipo !== 'misil';
  c.fxEstela -= dt * 1000;
  if (c.fxEstela > 0) return;
  c.fxEstela = flecha ? 22 : 16;
  if (flecha) {   // estela muy tenue detrás de la flecha
    const s = scene.add.image(c.x - Math.cos(ang) * 14, c.y - Math.sin(ang) * 14, 'fx_brillo').setScale(0.5, 0.14).setRotation(ang).setTint(0xe8e4cf).setAlpha(0.28).setDepth(3.9).setBlendMode('ADD');
    scene.tweens.add({ targets: s, alpha: 0, scaleX: 0.2, duration: 160, onComplete: () => s.destroy() });
    return;
  }
  const fuego = c.fxTipo === 'fuego';
  const s = scene.add.image(c.x + Phaser.Math.Between(-2, 2), c.y + Phaser.Math.Between(-2, 2), 'fx_brillo')
    .setTint(c.fxColor).setScale(fuego ? 0.55 : 0.32).setAlpha(fuego ? 0.5 : 0.45).setDepth(3.9).setBlendMode('ADD');
  scene.tweens.add({ targets: s, alpha: 0, scale: 0.08, y: s.y - (fuego ? 6 : 0), duration: fuego ? 320 : 240, onComplete: () => s.destroy() });
}

// Impacto pequeño del proyectil (flecha: astillas claras; misil: destello violeta suave)
export function impacto(scene, x, y, tipo, ang = 0) {
  texturas(scene);
  const flecha = tipo !== 'fuego' && tipo !== 'misil';
  const col = tipo === 'fuego' ? 0xff8a3a : tipo === 'misil' ? 0xa98cff : 0xd9d2bf;
  if (!flecha) {
    const b = scene.add.image(x, y, 'fx_brillo').setTint(col).setScale(0.6).setAlpha(0.7).setDepth(4).setBlendMode('ADD');
    scene.tweens.add({ targets: b, scale: 1.4, alpha: 0, duration: 220, onComplete: () => b.destroy() });
  }
  for (let k = 0; k < (flecha ? 3 : 5); k++) {
    const a = ang + Math.PI + Phaser.Math.FloatBetween(-0.9, 0.9), d = Phaser.Math.Between(8, 16);
    const s = scene.add.image(x, y, 'fx_chispa').setTint(col).setScale(flecha ? 0.35 : 0.45).setAlpha(0.8).setDepth(4);
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 200, onComplete: () => s.destroy() });
  }
}

// Explosión de la bola de fuego: brillo cálido, anillo fino y brasas (sin destello blanco)
export function explosionFuego(scene, x, y, radio) {
  texturas(scene);
  const glow = scene.add.image(x, y, 'fx_brillo').setTint(0xff7a2e).setScale(radio / 16 * 0.5).setAlpha(0.6).setDepth(4).setBlendMode('ADD');
  scene.tweens.add({ targets: glow, scale: radio / 16 * 1.05, alpha: 0, duration: 340, ease: 'Cubic.easeOut', onComplete: () => glow.destroy() });
  const anillo = scene.add.circle(x, y, radio).setStrokeStyle(2, 0xffb070, 0.7).setDepth(4).setScale(0.4);
  scene.tweens.add({ targets: anillo, scale: 1, alpha: 0, duration: 320, ease: 'Cubic.easeOut', onComplete: () => anillo.destroy() });
  const marca = scene.add.circle(x, y, radio * 0.55, 0x1a120c, 0.28).setDepth(0.5);   // tierra chamuscada que se desvanece
  scene.tweens.add({ targets: marca, alpha: 0, delay: 300, duration: 900, onComplete: () => marca.destroy() });
  for (let k = 0; k < 9; k++) {
    const a = Math.random() * Math.PI * 2, d = radio * Phaser.Math.FloatBetween(0.4, 0.9);
    const s = scene.add.image(x, y, 'fx_chispa').setTint(k % 3 ? 0xff9a4a : 0xffd8a0).setScale(0.5).setDepth(4).setBlendMode('ADD');
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 8, alpha: 0, scale: 0.15, duration: Phaser.Math.Between(320, 480), ease: 'Quad.easeOut', onComplete: () => s.destroy() });
  }
}

// ---------- Guerrero ----------
// Tajo en media luna: banda que se aclara hacia el final del movimiento, con un filo fino
export function tajo(scene, x, y, ang, reach, arcDeg, fuerte = false) {
  const g = scene.add.graphics().setPosition(x, y).setDepth(4).setBlendMode('ADD');
  const completo = arcDeg >= 360, barrido = completo ? Math.PI * 1.7 : Phaser.Math.DegToRad(arcDeg);
  const a0 = completo ? ang : ang - barrido / 2, n = 14, rIn = reach * (completo ? 0.62 : 0.5);
  const col = fuerte ? 0xf0dcc0 : 0xe6e9ee, alfa = completo ? 0.5 : 0.55;
  for (let k = 0; k < n; k++) {
    const t = (k + 1) / n, s0 = a0 + barrido * k / n, s1 = a0 + barrido * (k + 1) / n;
    const w = rIn + (reach - rIn) * (0.35 + 0.65 * t);   // la banda se ensancha hacia el filo
    g.fillStyle(col, alfa * (0.15 + 0.85 * t * t));
    g.beginPath(); g.arc(0, 0, w, s0, s1, false); g.arc(0, 0, rIn, s1, s0, true); g.closePath(); g.fillPath();
  }
  g.lineStyle(2, 0xffffff, 0.75); g.beginPath(); g.arc(0, 0, reach, a0 + barrido * 0.45, a0 + barrido, false); g.strokePath();
  scene.tweens.add({ targets: g, rotation: completo ? 0.9 : 0.18, alpha: 0, scale: 1.06, duration: completo ? 260 : 190, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
  if (completo && fuerte) polvo(scene, x, y, reach * 0.9, 10);
}

// Polvo y piedritas que salen a ras de suelo
function polvo(scene, x, y, radio, n) {
  texturas(scene);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.4;
    const s = scene.add.image(x + Math.cos(a) * radio * 0.4, y + Math.sin(a) * radio * 0.3, 'fx_chispa').setTint(0x9a8a72).setScale(Phaser.Math.FloatBetween(0.35, 0.6)).setAlpha(0.75).setDepth(2);
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * radio, y: y + Math.sin(a) * radio * 0.75, alpha: 0, duration: Phaser.Math.Between(300, 450), ease: 'Quad.easeOut', onComplete: () => s.destroy() });
  }
}

// Onda: anillo de choque a ras de suelo (perspectiva achatada), doble línea y polvo
export function onda(scene, x, y, radio) {
  const base = scene.add.ellipse(x, y + 4, radio * 2, radio * 1.5, 0xbcd2e0, 0.2).setDepth(0.5).setScale(0.3);
  scene.tweens.add({ targets: base, scale: 1, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => base.destroy() });
  [0, 70].forEach((delay, k) => {
    const r = scene.add.ellipse(x, y + 4, radio * 2, radio * 1.5).setStrokeStyle(k ? 1 : 2, 0xdbe8f0, k ? 0.45 : 0.8).setDepth(0.6).setScale(0.25);
    scene.tweens.add({ targets: r, scale: 1, alpha: 0, delay, duration: 360, ease: 'Cubic.easeOut', onComplete: () => r.destroy() });
  });
  polvo(scene, x, y, radio, 14);
}

// ---------- Curación ----------
// Brillo verde dentro del cuerpo: una copia del sprite teñida de verde que se desvanece, y unas motas que suben
export function brilloCura(scene, spr, fuerza = 1) {
  if (!spr || !spr.active) return;
  texturas(scene);
  const capa = scene.add.sprite(spr.x, spr.y, spr.texture.key, spr.frame.name)
    .setOrigin(spr.originX, spr.originY).setScale(spr.scaleX, spr.scaleY).setFlipX(spr.flipX)
    .setTintFill(0x6fe08a).setBlendMode('ADD').setAlpha(0.55 * fuerza).setDepth(spr.depth + 0.01);
  const seguir = () => {
    if (!spr.active || !capa.active) return;
    capa.setPosition(spr.x, spr.y).setDepth(spr.depth + 0.01);
    if (capa.frame.name !== spr.frame.name || capa.texture.key !== spr.texture.key) capa.setTexture(spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY);
  };
  scene.events.on('update', seguir);
  scene.tweens.add({ targets: capa, alpha: 0, duration: 650, ease: 'Sine.easeIn', onComplete: () => { scene.events.off('update', seguir); capa.destroy(); } });
  const alto = spr.displayHeight * 0.55;
  for (let k = 0; k < Math.round(5 * fuerza); k++) {
    const m = scene.add.image(spr.x + Phaser.Math.Between(-9, 9), spr.y - Phaser.Math.Between(0, alto * 0.6), 'fx_chispa')
      .setTint(0x8ff0a6).setScale(0.4).setAlpha(0).setDepth(spr.depth + 0.02).setBlendMode('ADD');
    scene.tweens.add({ targets: m, y: m.y - Phaser.Math.Between(14, 24), alpha: { from: 0.8, to: 0 }, delay: k * 60, duration: 600, ease: 'Sine.easeOut', onComplete: () => m.destroy() });
  }
}
