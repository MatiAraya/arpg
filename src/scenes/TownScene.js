// ===== Escena del Pueblo: zona segura con NPCs y el portal a la Cripta =====
import { PLAYER_R, PLAYER_SPEED, CLASSES, xpToNext, levelHp, TOWN_REGEN_PER_SEC, PLAZA_REGEN_PER_SEC, WEAPONS } from '../config.js';
import { WORLD, BOUNDS, PLAYER_START, BUILDINGS, SOLIDS, PORTAL, NPCS, PLAZA } from '../data/pueblo.js';
import { getChar, persist } from '../save.js';
import { CLASS_SPRITE, MAESTRO_SPRITE, charSprite, setMoving } from '../art.js';
import { DIALOGOS, seguimiento } from '../data/misiones.js';

const FONT = 'monospace';

export default class TownScene extends Phaser.Scene {
  constructor() { super('Town'); }

  init() {
    this.char = getChar();
    this.cls = this.char.clase;
    this.dialog = null;
  }

  create() {
    const C = CLASSES[this.cls];
    this.cameras.main.setBackgroundColor('#1d2a1d');
    this.solids = SOLIDS.concat(BUILDINGS);

    this.drawGround();
    BUILDINGS.forEach(b => this.drawBuilding(b));
    this.drawWell();
    this.drawPortal();
    this.drawPlaza();

    // ---- NPCs ----
    this.npcs = NPCS.map(n => {
      const data = Object.assign({}, n);
      if (n.id === 'maestro') { data.nombre = C.maestro; data.sprite = MAESTRO_SPRITE[this.cls]; }
      const spr = charSprite(this, data.x, data.y, data.sprite, 2).setDepth(2);
      this.add.ellipse(data.x, data.y + 14, 22, 8, 0x000000, 0.3).setDepth(1);
      this.add.text(data.x, data.y - 28, data.nombre, { fontFamily: FONT, fontSize: '11px', color: '#e8e0c0', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
      return Object.assign(data, { spr });
    });

    // ---- Jugador ----
    this.player = { x: PLAYER_START.x, y: PLAYER_START.y };
    this.pSpr = charSprite(this, this.player.x, this.player.y, CLASS_SPRITE[this.cls], 2).setDepth(3);
    this.faceLeft = false;
    this.cameras.main.setBounds(0, 0, WORLD.w, WORLD.h);
    this.cameras.main.startFollow(this.pSpr, true, 0.12, 0.12);

    // ---- Vida: se conserva entre escenas; en el pueblo se recupera, y mucho más en la plaza protegida ----
    this.maxHp = levelHp(C.hp, this.char.nivel);
    this.hp = this.char.hp == null ? this.maxHp : Math.min(this.char.hp, this.maxHp);
    this.hpAcc = 0;

    // ---- Interfaz ----
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E,SPACE,ENTER');
    const hud = o => o.setScrollFactor(0);
    hud(this.add.text(16, 8, this.char.nombre, { fontFamily: FONT, fontSize: '20px', color: '#fff' })).setDepth(20);
    this.hpText = hud(this.add.text(244, 44, '', { fontFamily: FONT, fontSize: '14px', color: '#cfe8cf' })).setDepth(20);
    hud(this.add.rectangle(16, 50, 220, 10, 0x222233).setOrigin(0, 0.5).setStrokeStyle(1, 0x555566)).setDepth(20);
    this.hpBar = hud(this.add.rectangle(16, 50, 220, 10, 0x44cc55).setOrigin(0, 0.5)).setDepth(21);
    this.potText = hud(this.add.text(16, 80, 'Pociones: ' + this.char.pociones + '\n' + (this.char.arma ? 'Arma: ' + WEAPONS[this.char.clase].nombre : 'Sin arma: pegas menos'), { fontFamily: FONT, fontSize: '13px', color: '#c8a0e0' })).setDepth(20);
    hud(this.add.text(16, 30, C.nombre + ' · Nivel ' + this.char.nivel, { fontFamily: FONT, fontSize: '12px', color: '#' + C.color.toString(16).padStart(6, '0') })).setDepth(20);
    const need = xpToNext(this.char.nivel);
    hud(this.add.rectangle(16, 68, 220, 6, 0x222233).setOrigin(0, 0.5).setStrokeStyle(1, 0x555566)).setDepth(20);
    hud(this.add.rectangle(16, 68, Math.max(0.01, 220 * this.char.xp / need), 6, 0x5a8fd0).setOrigin(0, 0.5)).setDepth(21);
    hud(this.add.text(244, 62, this.char.xp + '/' + need + ' XP', { fontFamily: FONT, fontSize: '13px', color: '#9ab8e0' })).setDepth(20);
    this.trackText = hud(this.add.text(784, 36, seguimiento(this.char), { fontFamily: FONT, fontSize: '12px', color: '#e8d8a0', align: 'right', stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0)).setDepth(20);
    hud(this.add.text(784, 8, 'ORO: ' + this.char.oro, { fontFamily: FONT, fontSize: '20px', color: '#ffd23a' }).setOrigin(1, 0)).setDepth(20);
    hud(this.add.text(784, 580, 'PUEBLO · zona segura', { fontFamily: FONT, fontSize: '11px', color: '#7a8a7a' }).setOrigin(1, 0.5)).setDepth(20);
    this.hint = hud(this.add.text(400, 540, '', { fontFamily: FONT, fontSize: '15px', color: '#ffffff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5)).setDepth(25);

    // Cuadro de diálogo
    this.dBox = hud(this.add.rectangle(400, 500, 740, 130, 0x0e0e14, 0.94).setStrokeStyle(2, 0x777790)).setDepth(40).setVisible(false);
    this.dName = hud(this.add.text(52, 450, '', { fontFamily: FONT, fontSize: '16px', color: '#ffd23a' })).setDepth(41).setVisible(false);
    this.dText = hud(this.add.text(52, 478, '', { fontFamily: FONT, fontSize: '15px', color: '#e8e8f0', wordWrap: { width: 700 }, lineSpacing: 4 })).setDepth(41).setVisible(false);
    this.dHint = hud(this.add.text(740, 548, '[E] continuar', { fontFamily: FONT, fontSize: '11px', color: '#888899' }).setOrigin(1, 0.5)).setDepth(41).setVisible(false);

    this.updateHpHud();
    persist();   // el pueblo es un punto de guardado natural
  }

  // ================= Dibujo del mundo =================
  drawGround() {
    this.add.rectangle(0, 0, WORLD.w, WORLD.h, 0x2c3f2a).setOrigin(0, 0).setDepth(-10);
    // Pasto con manchas (determinista)
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const g = this.add.graphics().setDepth(-9);
    for (let i = 0; i < 900; i++) {
      g.fillStyle(rnd() < 0.5 ? 0x344a31 : 0x263824, 1);
      g.fillRect(Math.floor(rnd() * WORLD.w / 4) * 4, Math.floor(rnd() * WORLD.h / 4) * 4, 8 + Math.floor(rnd() * 3) * 4, 4);
    }
    // Caminos de tierra: plaza y sendas
    const dirt = (x, y, w, h) => this.add.rectangle(x, y, w, h, 0x5e5236).setOrigin(0, 0).setDepth(-8);
    dirt(560, 560, 480, 260);           // plaza
    dirt(740, 340, 120, 240);           // senda al ayuntamiento
    dirt(1020, 340, 100, 280);          // senda al mercado
    dirt(1040, 470, 440, 70);           // camino al portal
    dirt(380, 400, 190, 70);            // senda al maestro
    dirt(470, 470, 100, 160);
    // Borde de árboles
    const t = this.add.graphics().setDepth(5);
    for (let x = 30; x < WORLD.w; x += 46) { this.tree(t, x, 36 + (x % 3) * 6); this.tree(t, x + 20, WORLD.h - 36 - (x % 3) * 6); }
    for (let y = 70; y < WORLD.h - 40; y += 46) { this.tree(t, 36 + (y % 3) * 6, y); this.tree(t, WORLD.w - 36 - (y % 3) * 6, y + 20); }
  }
  tree(g, x, y) {
    g.fillStyle(0x3b2a18, 1); g.fillRect(x - 3, y + 6, 6, 12);
    g.fillStyle(0x1f3a20, 1); g.fillCircle(x, y, 20);
    g.fillStyle(0x2a4d2b, 1); g.fillCircle(x - 5, y - 5, 12);
  }
  drawBuilding(b) {
    const d = -2;
    this.add.rectangle(b.x + 6, b.y + 8, b.w, b.h, 0x000000, 0.35).setOrigin(0, 0).setDepth(d);
    this.add.rectangle(b.x, b.y, b.w, b.h, b.wall).setOrigin(0, 0).setStrokeStyle(2, 0x222222).setDepth(d + 0.1);
    if (b.ruina) {
      // ruinas: muros rotos, sin techo
      this.add.rectangle(b.x + 18, b.y + 18, b.w - 36, b.h - 36, 0x2a2a2a).setOrigin(0, 0).setDepth(d + 0.2);
      this.add.rectangle(b.x + b.w * 0.4, b.y, b.w * 0.25, 12, 0x2c3f2a).setOrigin(0, 0).setDepth(d + 0.3);
      this.add.text(b.x + b.w / 2, b.y - 12, 'Ruinas', { fontFamily: FONT, fontSize: '11px', color: '#777', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
      return;
    }
    this.add.rectangle(b.x, b.y, b.w, Math.floor(b.h * 0.45), b.roof).setOrigin(0, 0).setStrokeStyle(2, 0x222222).setDepth(d + 0.2);
    this.add.rectangle(b.x + b.w / 2, b.y + b.h - 2, 34, 44, 0x2a1c10).setOrigin(0.5, 1).setStrokeStyle(2, 0x111111).setDepth(d + 0.3);
    for (let i = 0; i < 2; i++) this.add.rectangle(b.x + 28 + i * (b.w - 84), b.y + b.h * 0.62, 26, 22, 0x1a2232).setStrokeStyle(2, 0x111111).setOrigin(0, 0).setDepth(d + 0.3);
    this.add.text(b.x + b.w / 2, b.y - 12, b.nombre, { fontFamily: FONT, fontSize: '12px', color: '#d8d0b8', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
  }
  drawWell() {
    const s = SOLIDS[0];
    this.add.rectangle(s.x, s.y, s.w, s.h, 0x6a6a72).setOrigin(0, 0).setStrokeStyle(3, 0x333338).setDepth(-2);
    this.add.circle(s.x + s.w / 2, s.y + s.h / 2, 18, 0x0d1f2e).setStrokeStyle(2, 0x333338).setDepth(-1.9);
  }
  drawPlaza() {
    this.add.circle(PLAZA.x, PLAZA.y, PLAZA.r, 0x6a6a72).setStrokeStyle(4, 0x33333a).setDepth(-7);
    this.add.circle(PLAZA.x, PLAZA.y, PLAZA.r - 14, 0x585860).setStrokeStyle(2, 0x44444c).setDepth(-6.9);
    this.add.circle(PLAZA.x, PLAZA.y, 28, 0x3a3a42).setStrokeStyle(3, 0x8a8aa0).setDepth(-6.8);
    this.plazaGlow = this.add.circle(PLAZA.x, PLAZA.y, PLAZA.r - 6, 0x66ddaa, 0.22).setDepth(-6.7);
    this.tweens.add({ targets: this.plazaGlow, scale: 0.94, duration: 1600, yoyo: true, repeat: -1 });
    this.add.text(PLAZA.x, PLAZA.y + PLAZA.r + 14, 'Plaza protegida: aquí te recuperas más rápido', { fontFamily: FONT, fontSize: '11px', color: '#9fd8bc', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
  }
  drawPortal() {
    const p = PORTAL;
    this.add.circle(p.x, p.y, p.r + 14, 0x000000, 0.35).setDepth(-3);
    this.add.rectangle(p.x - 34, p.y, 22, 110, 0x4a4a52).setStrokeStyle(2, 0x222228).setDepth(-2);
    this.add.rectangle(p.x + 34, p.y, 22, 110, 0x4a4a52).setStrokeStyle(2, 0x222228).setDepth(-2);
    this.add.rectangle(p.x, p.y - 56, 90, 20, 0x55555e).setStrokeStyle(2, 0x222228).setDepth(-2);
    this.portalGlow = this.add.ellipse(p.x, p.y, 46, 100, 0x6a4cb0, 0.55).setDepth(-2.5);
    this.tweens.add({ targets: this.portalGlow, alpha: 0.25, duration: 1200, yoyo: true, repeat: -1 });
    this.add.text(p.x, p.y - 80, 'CRIPTA', { fontFamily: FONT, fontSize: '13px', color: '#b8a0e8', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
  }

  // ================= Movimiento y colisión =================
  blocked(x, y) {
    const r = PLAYER_R - 2;
    if (x - r < BOUNDS.x1 || x + r > BOUNDS.x2 || y - r < BOUNDS.y1 || y + r > BOUNDS.y2) return true;
    for (const s of this.solids) {
      const nx = Phaser.Math.Clamp(x, s.x, s.x + s.w), ny = Phaser.Math.Clamp(y, s.y, s.y + s.h);
      if (Math.hypot(x - nx, y - ny) < r) return true;
    }
    for (const n of this.npcs) if (Math.hypot(x - n.x, y - n.y) < r + 10) return true;
    return false;
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const J = Phaser.Input.Keyboard.JustDown;
    const P = this.player;

    // ---- Diálogo abierto: solo avanza ----
    if (this.dialog) {
      if (J(this.keys.E) || J(this.keys.ENTER) || J(this.keys.SPACE)) this.advanceDialog();
      return;
    }

    let dx = (this.keys.D.isDown ? 1 : 0) - (this.keys.A.isDown ? 1 : 0);
    let dy = (this.keys.S.isDown ? 1 : 0) - (this.keys.W.isDown ? 1 : 0);
    if (dx || dy) { const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
    const nx = P.x + dx * PLAYER_SPEED * dt, ny = P.y + dy * PLAYER_SPEED * dt;
    if (!this.blocked(nx, P.y)) P.x = nx;
    if (!this.blocked(P.x, ny)) P.y = ny;
    if (dx) this.faceLeft = dx < 0;
    this.pSpr.setPosition(P.x, P.y).setFlipX(this.faceLeft);
    setMoving(this.pSpr, CLASS_SPRITE[this.cls], !!(dx || dy));

    // ---- Regeneración ----
    const inPlaza = Math.hypot(P.x - PLAZA.x, P.y - PLAZA.y) < PLAZA.r;
    this.plazaGlow.setAlpha(inPlaza ? 0.5 : 0.22);
    if (this.hp < this.maxHp) {
      this.hpAcc += dt * (inPlaza ? PLAZA_REGEN_PER_SEC : TOWN_REGEN_PER_SEC);
      if (this.hpAcc >= 1) { const n = Math.floor(this.hpAcc); this.hpAcc -= n; this.hp = Math.min(this.maxHp, this.hp + n); this.updateHpHud(); }
    }

    // ---- Qué hay cerca ----
    let near = null, nd = 64;
    this.npcs.forEach(n => { const d = Math.hypot(P.x - n.x, P.y - n.y); if (d < nd) { nd = d; near = n; } });
    const portalD = Math.hypot(P.x - PORTAL.x, P.y - PORTAL.y);
    if (near) {
      this.hint.setText('[E] Hablar con ' + near.nombre);
      if (J(this.keys.E)) this.openDialog(near);
    } else if (portalD < PORTAL.r + 70) {
      this.hint.setText('[E] Entrar a la Cripta');
      if (J(this.keys.E)) { this.char.hp = Math.ceil(this.hp); persist(); this.scene.start('Dungeon'); }
    } else this.hint.setText('');
  }

  updateHpHud() {
    this.hpText.setText(Math.ceil(this.hp) + '/' + this.maxHp);
    const r = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    this.hpBar.setSize(Math.max(0.01, 220 * r), 10).setFillStyle(r > 0.5 ? 0x44cc55 : r > 0.25 ? 0xe0c030 : 0xdd3333);
    this.char.hp = Math.ceil(this.hp);
  }

  // ================= Diálogo =================
  openDialog(npc) {
    let lines = npc.dialogo, onClose = null;
    if (DIALOGOS[npc.id]) { const r = DIALOGOS[npc.id](this.char, CLASSES[this.cls]); lines = r.lines; onClose = r.onClose; }
    this.dialog = { npc, i: 0, lines, onClose };
    [this.dBox, this.dName, this.dText, this.dHint].forEach(o => o.setVisible(true));
    this.dName.setText(npc.nombre);
    this.hint.setText('');
    this.showLine();
  }
  showLine() {
    const d = this.dialog;
    this.dText.setText(d.lines[d.i]);
    this.dHint.setText(d.i < d.lines.length - 1 ? '[E] continuar' : '[E] cerrar');
  }
  advanceDialog() {
    this.dialog.i++;
    if (this.dialog.i >= this.dialog.lines.length) {
      const onClose = this.dialog.onClose;
      this.dialog = null;
      [this.dBox, this.dName, this.dText, this.dHint].forEach(o => o.setVisible(false));
      if (onClose && onClose(this.char)) { this.char.hp = Math.ceil(this.hp); persist(); this.scene.restart(); }
    } else this.showLine();
  }
}
