// ===== Escena del Pueblo: zona segura con NPCs y el portal a la Cripta =====
import { PLAYER_R, PLAYER_SPEED, DODGE_SPEED, DODGE_MS, DODGE_CD, CLASSES, xpToNext, maxHpFor, maxManaFor, statsOf, TOWN_REGEN_PER_SEC, PLAZA_REGEN_PER_SEC } from '../config.js';
import HotBar from '../ui/HotBar.js';
import { T } from '../ui/Touch.js';
import { crearBarras, setBarra } from '../ui/BarrasHud.js';
import ServicePanel from '../ui/ServicePanel.js';
import { ARTESANOS, ARTESANO_IDS, BODEGUERO, curaPocion, manaPocion, INTRO, nivelAfin, abreAfin, DIALOGO_ACCES, cuentaAcceso } from '../data/oficios.js';
import { ITEMS } from '../data/items.js';
import { estado } from '../data/misiones.js';
import { WORLD, BOUNDS, PLAYER_START, BUILDINGS, SOLIDS, PORTAL, NPCS, PLAZA, ARBOLES, ARBUSTOS } from '../data/pueblo.js';
import { getChar, persist } from '../save.js';
import { CLASS_SPRITE, MAESTRO_SPRITE, charSprite, setMoving, kf } from '../art.js';
import { brilloCura } from '../fx.js';
import { DIALOGOS, seguimiento } from '../data/misiones.js';
import { makeTiles } from '../tiles.js';
import PlayerPanel from '../ui/PlayerPanel.js';
import MisionHud from '../ui/MisionHud.js';
import Dialogo from '../ui/Dialogo.js';
import { MAX_PISO, pisoMaxEntrada } from '../data/pisos.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';

export default class TownScene extends Phaser.Scene {
  constructor() { super('Town'); }

  init(data) {
    this.startPos = data && data.x != null ? { x: data.x, y: data.y } : (data && data.desde === 'cripta' ? { x: PORTAL.x, y: PORTAL.y + 76 } : null);   // al salir de la cripta apareces frente a su puerta
    this.char = getChar();
    this.cls = this.char.clase;
    this.dialog = null;
    this.sel = null;
  }

  create() {
    const C = CLASSES[this.cls];
    makeTiles(this);   // textura 'luz' (brillo de antorchas)
    this.cameras.main.setBackgroundColor('#1d2a1d');
    // La casa en ruinas es la herrería: al rescatar a Gorm se repara (primera reconstrucción visible del pueblo)
    this.edificios = BUILDINGS.map(b => b.id !== 'ruina2' ? b : this.char.rescatados.herrero ? Object.assign({}, b, { id: 'herreria', tipo: 'casa', y: 540, h: 160, nombre: 'Herrería', piedra: true })
      : this.char.rescatados.ayudante ? Object.assign({}, b, { nombre: 'Herrería en ruinas' }) : b);
    this.solids = SOLIDS.concat(this.edificios.map(b => b.tipo === 'casa' ? { x: b.x, y: b.y, w: b.w, h: b.h } : b.tipo === 'ruina' ? { x: b.x, y: b.y + 32, w: b.w, h: b.h - 32 } : { x: b.x, y: b.y, w: b.w, h: b.h }));

    this.drawGround();
    this.edificios.forEach(b => this.drawBuilding(b));
    this.drawHerreria();
    this.drawMonument();
    this.drawGate();
    this.drawStall();
    this.drawPlaza();
    this.drawLights();
    // Filtro de atardecer: tiñe todo el mundo para armonizar los colores (la interfaz queda por encima)
    this.add.rectangle(0, 0, 800, 600, 0x9d97c4).setOrigin(0, 0).setScrollFactor(0).setDepth(15).setBlendMode(Phaser.BlendModes.MULTIPLY);

    // ---- NPCs ----
    const lista = NPCS.concat([BODEGUERO], ARTESANO_IDS.filter(k => this.char.rescatados[k]).map(k => ({ id: k, nombre: ARTESANOS[k].nombre, x: ARTESANOS[k].x, y: ARTESANOS[k].y, sprite: ARTESANOS[k].sprite, dialogo: ['...'] })));
    this.npcs = lista.map(n => {
      const data = Object.assign({}, n);
      if (n.id === 'maestro') { data.nombre = C.maestro; data.sprite = MAESTRO_SPRITE[this.cls]; }
      const spr = charSprite(this, data.x, data.y, data.sprite, 2).setDepth(1 + data.y / 2000);
      this.add.ellipse(data.x, data.y + 14, 22, 8, 0x000000, 0.3).setDepth(1);
      this.label(data.x, data.y - 62, data.nombre).setFontSize(11);
      return Object.assign(data, { spr });
    });

    // ---- Jugador ----
    this.player = this.startPos ? { x: this.startPos.x, y: this.startPos.y } : { x: PLAYER_START.x, y: PLAYER_START.y };
    this.saveAcc = 0;
    this.pSpr = charSprite(this, this.player.x, this.player.y, CLASS_SPRITE[this.cls], 2).setDepth(1 + this.player.y / 2000);
    this.faceLeft = false;
    this.cameras.main.setBounds(0, 0, WORLD.w, WORLD.h);
    this.cameras.main.startFollow(this.pSpr, true, 0.12, 0.12);

    // ---- Vida: se conserva entre escenas; en el pueblo se recupera, y mucho más en la plaza protegida ----
    this.maxHp = maxHpFor(this.char);
    this.hp = this.char.hp == null ? this.maxHp : Math.min(this.char.hp, this.maxHp);
    this.hpAcc = 0;
    this.maxMana = maxManaFor(this.char);
    this.furia = C.furia;
    this.mana = this.furia ? 0 : (this.char.mana == null ? this.maxMana : Math.min(this.char.mana, this.maxMana));
    this.manaAcc = 0;

    // ---- Interfaz ----
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,Q,R,SPACE,ENTER,ESC');
    const hud = o => { o.setScrollFactor(0); if (o.setStroke && !o.style.strokeThickness) o.setStroke('#000', 3); return o; };
    this.barras = crearBarras(this, hud, FONT, this.char, C);
    if (!T.on) hud(this.add.text(16, 540, '[I] Personaje · [J] Misiones · [Esc] Cambiar de personaje', { fontFamily: FONT, fontSize: '11px', color: '#a0a0b0', stroke: '#000', strokeThickness: 3, wordWrap: { width: 170 } })).setDepth(20);
    this.potText = { setText() {} };
    const need = xpToNext(this.char.nivel);
    setBarra(this.barras.xp, this.char.xp / need, this.char.xp + ' / ' + need + ' XP');
    this.trackText = new MisionHud(this, 16, 124, seguimiento(this.char));
    hud(this.add.text(784, 580, 'PUEBLO · zona segura', { fontFamily: FONT, fontSize: '11px', color: '#7a8a7a' }).setOrigin(1, 0.5)).setDepth(20);
    this.hint = hud(this.add.text(400, 540, '', { fontFamily: FONT, fontSize: '15px', color: '#ffffff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5)).setDepth(25);
    // Aviso de interacción en el mundo: aparece sobre la puerta de la cripta o sobre el NPC, no abajo en la pantalla
    this.aviso = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '13px', color: '#f4ecd6', stroke: '#000', strokeThickness: 3, backgroundColor: 'rgba(14,14,20,0.78)', padding: { x: 7, y: 3 } }).setOrigin(0.5).setDepth(30).setVisible(false);

    // Caja de diálogo (estilo del tema: retrato, nombre, oficio y opciones dentro de la caja)
    this.caja = new Dialogo(this);

    const sync = () => {
      this.maxHp = maxHpFor(this.char); this.hp = Math.min(this.hp, this.maxHp); this.maxMana = maxManaFor(this.char); this.mana = Math.min(this.mana, this.maxMana);
      this.updateHpHud(); this.updateManaHud(); this.trackText.setText(seguimiento(this.char)); this.hotbar.refresh();
      this.potText.setText(this.char.arma ? 'Arma: ' + ITEMS[this.char.arma].nombre : 'Sin arma: pegas menos');
    };
    this.hotbar = new HotBar(this, this.char);
    this.panel = new PlayerPanel(this, this.char, sync);
    this.panel.canOpen = () => !this.dialog && !this.svc.open;
    this.svc = new ServicePanel(this, this.char, sync);
    this.updateManaHud();
    if (!T.on) hud(this.add.text(784, 560, '[I] Personaje', { fontFamily: FONT, fontSize: '11px', color: '#7a8a7a' }).setOrigin(1, 0.5)).setDepth(20);
    this.updateHpHud();
    persist();   // el pueblo es un punto de guardado natural
  }


  // ================= Dibujo del mundo (Kenney Roguelike/RPG Pack, escala x2) =================
  img(c, r, x, y, depth = -5, flipX = false) {
    return this.add.image(x, y, 'kn', kf(this, c, r)).setOrigin(0, 0).setScale(2).setDepth(depth).setFlipX(flipX);
  }
  hash(a, b) { return ((a * 73856093) ^ (b * 19349663)) >>> 0; }

  drawGround() {
    this.add.rectangle(0, 0, WORLD.w, WORLD.h, 0x5a9a2e).setOrigin(0, 0).setDepth(-10);
    this.add.tileSprite(0, 0, WORLD.w, WORLD.h, 'kn', kf(this, 5, 0)).setOrigin(0, 0).setTileScale(2, 2).setDepth(-9);

    // Mapa de ocupación (casillas de 32 px) para no poner adornos sobre caminos o edificios
    const occ = new Set(), key = (tx, ty) => tx + ',' + ty;
    const mark = (x, y, w, h) => { for (let ty = Math.floor(y / 32); ty < Math.ceil((y + h) / 32); ty++) for (let tx = Math.floor(x / 32); tx < Math.ceil((x + w) / 32); tx++) occ.add(key(tx, ty)); };
    this.occ = occ; this.markOcc = mark;

    // Caminos de tierra: del pueblo a cada edificio y a la puerta de la cripta
    const roads = [
      [736, 330, 64, 270], [1024, 350, 64, 250], [344, 400, 64, 210],
      [344, 544, 400, 64], [860, 544, 548, 64], [1312, 96, 96, 512]
    ];
    roads.forEach(([x, y, w, h]) => {
      mark(x - 32, y - 32, w + 64, h + 64);
      for (let ty = Math.floor(y / 32); ty < Math.ceil((y + h) / 32); ty++) for (let tx = Math.floor(x / 32); tx < Math.ceil((x + w) / 32); tx++) {
        this.img(6, this.hash(tx, ty) % 5 === 0 ? 1 : 0, tx * 32, ty * 32, -8);
      }
    });

    // Plaza empedrada
    for (let ty = 0; ty < 32; ty++) for (let tx = 0; tx < 50; tx++) {
      const cx = tx * 32 + 16, cy = ty * 32 + 16;
      if (Math.hypot(cx - PLAZA.x, cy - PLAZA.y) < PLAZA.r + 12) {
        this.img(7, 2 + this.hash(tx, ty) % 2, tx * 32, ty * 32, -7.5); mark(tx * 32 - 16, ty * 32 - 16, 64, 64);
      }
    }

    // Flores y matas sueltas sobre el pasto
    this.edificios.forEach(b => mark(b.x - 32, b.y - 32, b.w + 64, b.h + 96));
    const flores = [[48, 2], [48, 3], [48, 4], [48, 6]];   // hongos pequeños
    for (let i = 0; i < 45; i++) {
      const tx = 2 + this.hash(i, 5) % 46, ty = 4 + this.hash(i, 9) % 25;
      if (occ.has(key(tx, ty))) continue;
      const f = flores[this.hash(i, 3) % flores.length];
      this.img(f[0], f[1], tx * 32 + (this.hash(i, 2) % 16), ty * 32 + (this.hash(i, 8) % 16), -8.5);
    }

    // Muralla de piedra arenisca con camino de ronda
    const W = 14;
    for (let tx = 0; tx < 50; tx++) {
      this.img(W, 14, tx * 32, 0, -1); this.img(W, 15, tx * 32, 32, -1); if (tx < 41 || tx > 43) this.img(W, 16, tx * 32, 64, -1);
      this.img(W, 14, tx * 32, 944, -1); this.img(W, 15, tx * 32, 976, -1);
    }
    for (let ty = 3; ty < 30; ty++) { this.img(W, 15, 0, ty * 32, -1); this.img(W, 15, 1568, ty * 32, -1); }
    this.add.rectangle(0, 96, WORLD.w, 10, 0x000000, 0.25).setOrigin(0, 0).setDepth(-1);   // sombra al pie de la muralla

    // Árboles (sólidos en el tronco) y arbustos
    const tipos = [13, 15, 16, 16, 13, 15, 14];
    ARBOLES.forEach(([x, y], i) => {
      const c = tipos[i % tipos.length], base = y;
      this.img(c, 10, x - 16, base - 64, 1 + base / 2000); this.img(c, 11, x - 16, base - 32, 1 + base / 2000);
      this.solids.push({ x: x - 8, y: base - 14, w: 16, h: 14 });
    });
    ARBUSTOS.forEach(([x, y], i) => this.img(i % 2 ? 13 : 15, 9, x - 16, y - 32, 1 + y / 2000));
  }

  drawBuilding(b) {
    const n = b.w / 32, d = 1 + (b.y + b.h) / 2000, fill = (this.hash(b.x, b.y) % 3);
    if (b.tipo === 'casa') {
      // Techo de 3 filas y muro de 2 filas
      const mercado = b.id === 'mercado';
      for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) {
        if (mercado) this.img(12 + c % 3, r === 1 ? 26 : 25, b.x + c * 32, b.y + r * 32, d);
        else this.img(24 + (c + r) % 3, 21 + r, b.x + c * 32, b.y + r * 32, d);
      }
      const col = b.piedra ? 21 : 14;
      for (let c = 0; c < n; c++) { this.img(col, 15, b.x + c * 32, b.y + 96, d); this.img(col, 16, b.x + c * 32, b.y + 128, d); }
      this.add.rectangle(b.x, b.y + 96, b.w, 8, 0x000000, 0.28).setOrigin(0, 0).setDepth(d + 0.01);       // sombra del alero
      this.add.rectangle(b.x - 4, b.y + b.h - 2, b.w + 8, 10, 0x000000, 0.3).setOrigin(0, 0).setDepth(d - 0.01);
      const dx = b.x + b.w / 2 - 16;
      this.img(32, 0, dx, b.y + 96, d + 0.02); this.img(32, 1, dx, b.y + 128, d + 0.02);
      this.img(42, 0, dx - 80, b.y + 112, d + 0.02); this.img(42, 0, dx + 80, b.y + 112, d + 0.02);
      if (b.estandarte) { this.img(49, 0, dx - 40, b.y + 100, d + 0.02); this.img(49, 1, dx - 40, b.y + 132, d + 0.02); this.img(49, 0, dx + 40, b.y + 100, d + 0.02); this.img(49, 1, dx + 40, b.y + 132, d + 0.02); }
      this.label(b.x + b.w / 2, b.y - 10, b.nombre);
    } else if (b.tipo === 'cementerio') {
      this.add.rectangle(b.x, b.y, b.w, b.h, 0x2c4a22, 0.45).setOrigin(0, 0).setDepth(-8);
      for (let c = 0; c < n; c++) { this.img(37, 8, b.x + c * 32, b.y - 4, d - 0.5); this.img(37, 8, b.x + c * 32, b.y + b.h - 28, d - 0.5); }
      for (let r = 1; r < 3; r++) { this.img(38, 8, b.x - 8, b.y + r * 32 - 8, d - 0.5); this.img(38, 8, b.x + b.w - 24, b.y + r * 32 - 8, d - 0.5); }
      const lapidas = [[51, 9], [52, 11], [53, 9], [51, 11], [52, 9], [53, 11]];
      lapidas.forEach((f, i) => this.img(f[0], f[1], b.x + 22 + (i % 3) * 56, b.y + 26 + Math.floor(i / 3) * 44, d - 0.4));
      this.label(b.x + b.w / 2, b.y - 14, b.nombre, '#8f9a8f');
    } else {
      // Casa en ruinas: muros rotos de piedra gris
      const base = b.y + b.h - 64;
      for (let c = 0; c < n; c++) {
        if (c === 2) continue;
        this.img(21, 16, b.x + c * 32, base + 32, d);
        if (c === 0 || c === n - 1 || c === 3) this.img(21, 15, b.x + c * 32, base, d);
      }
      this.img(22, 14, b.x, base - 32, d); this.img(21, 18, b.x + 64, base + 32 - 4, d, true);
      this.add.rectangle(b.x + 32, base + 32, b.w - 64, 32, 0x3a3a3a, 0.5).setOrigin(0, 0).setDepth(d - 0.05);
      this.label(b.x + b.w / 2, b.y - 8, b.nombre, '#8a8a8a');
    }
  }

  // Puestos de la herrería frente a la casa: mesa de trabajo (Bruno), yunque (Gorm) y piedra de afilar (Kara), según quién ya llegó
  drawHerreria() {
    const r = this.char.rescatados, g = this.add.graphics().setDepth(1.4);
    const A = ARTESANOS;
    if (r.ayudante) { const x = A.ayudante.x, y = A.ayudante.y + 26; g.fillStyle(0x000000, 0.3).fillRect(x - 20, y + 10, 40, 6); g.fillStyle(0x5a3f26, 1).fillRect(x - 18, y, 36, 10); g.fillStyle(0x7a5736, 1).fillRect(x - 18, y, 36, 4); g.fillStyle(0x3a2818, 1).fillRect(x - 16, y + 10, 4, 6).fillRect(x + 12, y + 10, 4, 6); }
    if (r.herrero) { const x = A.herrero.x, y = A.herrero.y + 26; g.fillStyle(0x000000, 0.3).fillRect(x - 18, y + 12, 36, 6); g.fillStyle(0x4a4e58, 1).fillRect(x - 16, y, 32, 8).fillRect(x - 8, y + 8, 16, 6); g.fillStyle(0x7a808c, 1).fillRect(x - 16, y, 32, 3).fillRect(x + 16, y, 8, 3); }
    if (r.armero) { const x = A.armero.x, y = A.armero.y + 26; g.fillStyle(0x000000, 0.3).fillRect(x - 14, y + 12, 28, 6); g.fillStyle(0x6a6e78, 1).fillRect(x - 12, y + 2, 24, 10); g.fillStyle(0x9aa0ac, 1).fillRect(x - 12, y + 2, 24, 3); g.fillStyle(0x3a2818, 1).fillRect(x - 12, y + 12, 4, 4).fillRect(x + 8, y + 12, 4, 4); }
  }

  label(x, y, text, color = '#e8dcc0') {
    return this.add.text(x, y, text, { fontFamily: FONT, fontSize: '12px', color, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(17);
  }

  drawMonument() {
    // Estatua en el centro de la plaza, sobre un pedestal
    const x = PLAZA.x - 16, y = 640;
    this.img(50, 10, x, y, 1 + 704 / 2000); this.img(50, 11, x, y + 32, 1 + 704 / 2000);
    this.add.ellipse(PLAZA.x, 706, 56, 14, 0x000000, 0.3).setDepth(-6);
  }

  drawPlaza() {
    this.plazaGlow = this.add.circle(PLAZA.x, PLAZA.y, PLAZA.r - 6, 0x66ddaa, 0.16).setStrokeStyle(2, 0x9fe8c8, 0.5).setDepth(-7);
    this.tweens.add({ targets: this.plazaGlow, scale: 0.95, duration: 1600, yoyo: true, repeat: -1 });
    this.label(PLAZA.x, PLAZA.y + PLAZA.r + 22, 'Plaza protegida: aquí te recuperas más rápido', '#9fd8bc');
  }

  drawGate() {
    const p = PORTAL;
    this.add.rectangle(p.x - 48, 64, 96, 32, 0x120e1c).setOrigin(0, 0).setDepth(-1.2);
    this.portalGlow = this.add.ellipse(p.x, 88, 58, 22, 0x7a54d0, 0.6).setDepth(-1.1);
    this.tweens.add({ targets: this.portalGlow, alpha: 0.25, duration: 1200, yoyo: true, repeat: -1 });
    for (let i = 0; i < 3; i++) this.img(17 + i, 17, p.x - 48 + i * 32, 64, -0.9);
    this.label(p.x, p.y + 22, 'CRIPTA', '#b8a0e8');
    // Antorchas a los lados
    [-76, 76].forEach(dx => {
      this.img(17, 7, p.x + dx - 16, 96, 0.5); this.img(17, 8, p.x + dx - 16, 128, 0.5);
      const luz = this.add.image(p.x + dx, 112, 'luz').setScale(2.4).setAlpha(0.75).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
      this.tweens.add({ targets: luz, alpha: 0.5, scale: 2.6, duration: 450 + Math.random() * 300, yoyo: true, repeat: -1 });
    });
  }

  drawStall() {
    // Puesto de Tobías: mesa con mercadería y cajas junto a la puerta del mercado
    [12, 13, 14].forEach((c, i) => this.img(c, 5, 1100 + i * 32, 404, 1 + 436 / 2000));
    this.img(16, 6, 944, 392, 1 + 424 / 2000); this.img(17, 6, 976, 392, 1 + 424 / 2000);
    this.img(16, 7, 1200, 396, 1 + 428 / 2000);
  }

  drawLights() {
    // Fogata en el camino de ronda y brillo cálido junto a las puertas
    [[1056, 360], [752, 340], [376, 410]].forEach(([x, y]) => {
      const luz = this.add.image(x, y - 6, 'luz').setScale(1.6).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
      this.tweens.add({ targets: luz, alpha: 0.35, duration: 700 + Math.random() * 400, yoyo: true, repeat: -1 });
    });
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

  regen(dt) {
    const P = this.player;
    const inPlaza = Math.hypot(P.x - PLAZA.x, P.y - PLAZA.y) < PLAZA.r;
    this.plazaGlow.setAlpha(inPlaza ? 0.5 : 0.22);
    if (this.hp < this.maxHp) {
      this.hpAcc += dt * (inPlaza ? PLAZA_REGEN_PER_SEC : TOWN_REGEN_PER_SEC);
      if (this.hpAcc >= 1) { const n = Math.floor(this.hpAcc); this.hpAcc -= n; this.hp = Math.min(this.maxHp, this.hp + n); this.updateHpHud(); }
    }

    if (this.mana < this.maxMana) { this.manaAcc += dt * statsOf(this.char).manaRegen * 3; if (this.manaAcc >= 1) { const n = Math.floor(this.manaAcc); this.manaAcc -= n; this.mana = Math.min(this.maxMana, this.mana + n); this.updateManaHud(); } }
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const J = Phaser.Input.Keyboard.JustDown;
    const P = this.player;

    this.regen(dt);   // la vida y el maná se recuperan siempre, también mientras hablas con un NPC o tienes una ventana abierta
    this.aviso.setVisible(false);   // se vuelve a mostrar más abajo solo si no hay nada abierto y estás cerca de algo
    if (this.panel.open || this.svc.open) return;   // pantalla del jugador o de servicios abierta
    if (this.sel) {   // selector de piso abierto
      if (J(this.keys.W) || J(this.keys.UP)) { this.sel.i = Math.max(0, this.sel.i - 1); this.drawSel(); }   // también con las flechas del teclado
      if (J(this.keys.S) || J(this.keys.DOWN)) { this.sel.i = Math.min(this.sel.max - 1, this.sel.i + 1); this.drawSel(); }
      if (J(this.keys.E) || J(this.keys.ENTER) || J(this.keys.SPACE)) { const piso = this.sel.i + 1; this.closeSel(); this.enterCrypt(piso); }
      if (J(this.keys.ESC)) this.closeSel();
      return;
    }
    if (!this.dialog && this.time.now >= (this.escGate || 0) && J(this.keys.ESC)) {   // nada abierto (el Esc del diálogo lo maneja su menú):: Esc dos veces seguidas vuelve al título
      if (this.escSalir && this.time.now < this.escSalir) { persist(); this.scene.start('Title'); return; }
      this.escSalir = this.time.now + 2000;
    }
    // ---- Diálogo abierto: solo avanza ----
    if (this.dialog) {
      const d = this.dialog;
      if (d.menuOn) {   // menú de opciones del NPC (por ahora, Ismael: elegir piso)
        const K = this.keys;
        if (J(K.W) || J(K.UP)) this.moverMenu(-1);
        if (J(K.S) || J(K.DOWN)) this.moverMenu(1);
        if (J(K.E) || J(K.ENTER) || J(K.SPACE)) this.elegirOpcion(d.sel);
        else if (J(K.ESC)) { this.closeDialog(); this.escGate = this.time.now + 300; }
        return;
      }
      if (J(this.keys.E) || J(this.keys.ENTER) || J(this.keys.SPACE)) this.advanceDialog();
      return;
    }

    let dx = (this.keys.D.isDown || this.keys.RIGHT.isDown ? 1 : 0) - (this.keys.A.isDown || this.keys.LEFT.isDown ? 1 : 0);
    let dy = (this.keys.S.isDown || this.keys.DOWN.isDown ? 1 : 0) - (this.keys.W.isDown || this.keys.UP.isDown ? 1 : 0);
    if (dx || dy) { const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
    // Esquiva (Espacio): también en el pueblo, con la misma duración y espera que en la cripta
    const ahora = this.time.now;
    if (J(this.keys.SPACE) && ahora >= (this.dashReadyAt || 0)) {
      this.dashDir = (dx || dy) ? { x: dx, y: dy } : { x: this.faceLeft ? -1 : 1, y: 0 };
      this.dashUntil = ahora + DODGE_MS; this.dashReadyAt = ahora + DODGE_CD;
    }
    const dashing = ahora < (this.dashUntil || 0);
    const vel = dashing ? DODGE_SPEED : PLAYER_SPEED, vx = dashing ? this.dashDir.x : dx, vy = dashing ? this.dashDir.y : dy;
    const nx = P.x + vx * vel * dt, ny = P.y + vy * vel * dt;
    if (!this.blocked(nx, P.y)) P.x = nx;
    if (!this.blocked(P.x, ny)) P.y = ny;
    if (dx) this.faceLeft = dx < 0;
    this.pSpr.setAlpha(dashing ? 0.7 : 1);
    this.pSpr.setPosition(P.x, P.y).setFlipX(this.faceLeft).setDepth(1 + P.y / 2000);
    setMoving(this.pSpr, CLASS_SPRITE[this.cls], !!(dx || dy));

    this.saveAcc += dt; if (this.saveAcc > 5) { this.saveAcc = 0; this.char.hp = Math.ceil(this.hp); persist(); }   // autoguardado de la vida
    if (J(this.keys.Q)) this.usePotion();
    if (J(this.keys.R)) this.useManaPotion();
    // ---- Qué hay cerca ----
    let near = null, nd = 64;
    this.npcs.forEach(n => { const d = Math.hypot(P.x - n.x, P.y - n.y); if (d < nd) { nd = d; near = n; } });
    const portalD = Math.hypot(P.x - PORTAL.x, P.y - PORTAL.y);
    const tecla = T.on ? '' : '[E] ';   // en celular se usa el botón grande
    this.cerca = near ? 'npc' : portalD < PORTAL.r + 70 ? 'portal' : null;
    if (near) {
      this.aviso.setText(tecla + 'Hablar').setPosition(near.x, near.y - 82).setVisible(true);
      if (J(this.keys.E)) this.openDialog(near);
    } else if (this.cerca === 'portal') {
      this.aviso.setText(tecla + 'Entrar a la Cripta').setPosition(PORTAL.x, PORTAL.y - 70).setVisible(true);
      if (J(this.keys.E)) this.openSel();
    }
    this.hint.setText('');
    if (this.time.now < (this.escSalir || 0)) this.hint.setText('Esc otra vez para volver al título');
  }

  // ---- Selector de piso: solo aparece si ya completaste el piso 1 ----
  enterCrypt(piso) { this.char.hp = Math.ceil(this.hp); persist(); this.scene.start('Dungeon', { piso, sigue: false }); }
  openSel() {
    const max = pisoMaxEntrada(this.char);   // el más hondo al que llegaste, respetando la llave del 5 y los supremos
    if (max <= 1) return this.enterCrypt(1);
    this.sel = { i: max - 1, max, objs: [] };   // por defecto, el piso más profundo disponible
    this.trackText.setVisible(false); this.hint.setVisible(false);   // el seguimiento de misión y la pista no se ven por detrás del selector
    this.drawSel();
  }
  closeSel() { this.sel.objs.forEach(o => o.destroy()); this.sel = null; this.trackText.setVisible(true); this.hint.setVisible(true); }
  drawSel() {
    // Solo se listan los pisos disponibles y, si hay, el siguiente sin revelar (así no se spoilea la cripta)
    const S = this.sel, done = this.char.cripta.completado, RH = 25;
    const hayMas = S.max < MAX_PISO, filas = S.max + (hayMas ? 1 : 0), H = 90 + filas * RH + 30;
    S.objs.forEach(o => o.destroy()); S.objs = [];
    const add = o => { o.setScrollFactor(0).setDepth(45); S.objs.push(o); return o; };
    add(this.add.rectangle(400, 300, 380, H, 0x0e0e14, 0.96).setStrokeStyle(2, 0x777790));
    add(this.add.text(400, 300 - H / 2 + 22, 'CRIPTA · ¿A qué piso bajas?', { fontFamily: FONT, fontSize: '16px', color: '#ffd23a' }).setOrigin(0.5));
    for (let p = 1; p <= filas; p++) {
      const y = 300 - H / 2 + 60 + (p - 1) * RH, ok = p <= S.max, sel = S.i === p - 1;
      const sellado = !ok && p === S.max + 1 && (S.max === 4 || S.max % 5 === 0);
      const hecho = !!((this.char.cripta.pisos || {})[p] || {}).completo;
      const texto = ok ? 'Piso ' + p + (hecho ? '  ✓' : '') : sellado ? 'Piso ' + p + (S.max === 4 ? '  (sellado: falta la llave)' : '  (sellado: vence al supremo)') : 'Piso ' + p + '  ???';
      const fila = add(this.add.text(400, y, (sel ? '▶ ' : '  ') + texto, { fontFamily: FONT, fontSize: '15px', color: !ok ? '#555566' : sel ? '#ffffff' : '#a8a8bc' }).setOrigin(0.5));
      if (ok) fila.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.closeSel(); this.enterCrypt(p); });   // clic en un piso: baja a ese piso
    }
    add(this.add.text(400, 300 + H / 2 - 18, '[W/S o flechas] elegir   [E] o clic: ir   [Esc] cancelar', { fontFamily: FONT, fontSize: '11px', color: '#888899' }).setOrigin(0.5));
  }

  updateManaHud() {
    const r = Phaser.Math.Clamp(this.mana / this.maxMana, 0, 1);
    setBarra(this.barras.mana, r, Math.floor(this.mana) + ' / ' + this.maxMana);
    this.char.mana = Math.floor(this.mana);
  }
  updateHpHud() {
    const r = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    setBarra(this.barras.hp, r, Math.ceil(this.hp) + ' / ' + this.maxHp);
    this.char.hp = Math.ceil(this.hp);
  }

  // ================= Diálogo =================
  openDialog(npc) {
    if (ARTESANOS[npc.id]) return this.abrirArtesano(npc);
    if (npc.id === 'bodega' || (npc.id === 'mercader' && this.char.misiones.tienda)) { this.hint.setText(''); this.svc.show(npc.id); return; }
    let lines = npc.dialogo, onClose = null, menu = null;
    if (DIALOGOS[npc.id]) { const r = DIALOGOS[npc.id](this.char, CLASSES[this.cls]); lines = r.lines; onClose = r.onClose; menu = r.menu || null; }
    this.dialog = { npc, i: 0, lines: lines || [], onClose, menu, refrescar: false };
    this.caja.abrir(this.npcCaja(npc), this.rolDe(npc), () => this.advanceDialog());
    this.hint.setText('');
    if (this.dialog.lines.length) this.showLine(); else this.finLineas();
  }
  // Artesano: la primera vez que le hablas (y cuando su afinidad sube de nivel) dice su frase; el resto de las veces la ventana se abre directo en el servicio
  abrirArtesano(npc) {
    const c = this.char, id = npc.id, lv = nivelAfin(c, id), visto = (c.vistos || {})[id] || 0;
    this.hint.setText('');
    const acceso = id === 'ayudante' && cuentaAcceso(c);   // Bruno te cuenta de los accesorios y desde ahí puedes usarlos
    if (visto >= lv && !acceso) return this.svc.show(id);
    let lines = [];
    if (visto < lv) lines = visto ? ['Ya nos conocemos mejor. Con tu confianza puedo ofrecerte más:'].concat(abreAfin(c, id, lv).map(t => '· ' + t)) : (typeof INTRO[id] === 'function' ? INTRO[id](c) : INTRO[id]);
    if (visto && visto < lv && lines.length < 2) lines = [];
    if (acceso) { lines = lines.concat(DIALOGO_ACCES); c.accesorios = true; }
    c.vistos = Object.assign({}, c.vistos); c.vistos[id] = lv; persist();
    if (!lines.length) return this.svc.show(id);
    this.dialog = { npc, i: 0, lines, onClose: null, menu: null, refrescar: false, despues: () => this.svc.show(id) };
    this.caja.abrir(this.npcCaja(npc), this.rolDe(npc), () => this.advanceDialog());
    this.showLine();
  }
  showLine() {
    const d = this.dialog;
    this.caja.linea(d.lines[d.i], !(d.i < d.lines.length - 1 || d.menu));
  }
  // Nombre y oficio para la caja: "Tobías, mercader" → Tobías / MERCADER; el maestro dice su gremio
  npcCaja(npc) { const i = npc.nombre.indexOf(', '); return { nombre: i > 0 ? npc.nombre.slice(0, i) : npc.nombre, sprite: npc.sprite }; }
  rolDe(npc) {
    const i = npc.nombre.indexOf(', ');
    if (i > 0) return npc.nombre.slice(i + 2);
    if (npc.id === 'maestro') return 'Gremio de ' + CLASSES[this.cls].nombre.toLowerCase() + 's';
    if (npc.id === 'alcalde') return 'Alcaldía';
    return '';
  }
  usePotion() {
    if (this.char.pociones > 0 && this.hp < this.maxHp) { this.char.pociones--; this.hp = Math.min(this.maxHp, this.hp + curaPocion(this.char)); this.updateHpHud(); brilloCura(this, this.pSpr); this.hotbar.refresh(); persist(); }
  }
  useManaPotion() {
    if (!this.furia && this.char.pocionesMana > 0 && this.mana < this.maxMana) { this.char.pocionesMana--; this.mana = Math.min(this.maxMana, this.mana + manaPocion(this.char)); this.updateManaHud(); this.hotbar.refresh(); persist(); }
  }
  advanceDialog() {
    if (!this.dialog || this.dialog.menuOn) return;
    if (this.caja.escribiendo()) { this.caja.completar(); return; }   // primer toque: muestra el texto completo
    this.dialog.i++;
    if (this.dialog.i >= this.dialog.lines.length) this.finLineas();
    else this.showLine();
  }
  // Se acabaron las líneas: aplica su efecto y, si el NPC tiene menú, lo muestra; si no, cierra
  finLineas() {
    const d = this.dialog;
    if (d.onClose && d.onClose(this.char)) d.refrescar = true;
    d.onClose = null;
    const menu = typeof d.menu === 'function' ? d.menu(this.char) : d.menu;
    d.menu = null;
    if (menu) this.showMenu(menu); else this.closeDialog();
  }
  closeDialog() {
    const d = this.dialog;
    this.dialog = null;
    this.caja.cerrar();
    if (d.despues) return d.despues();
    if (d.refrescar) { this.char.hp = Math.ceil(this.hp); persist(); this.scene.restart({ x: this.player.x, y: this.player.y }); }
  }
  // Menú de opciones: lista vertical como el selector de piso de la cripta (▶ marca la elegida); muestra 5 y se desplaza
  showMenu(menu) {
    const d = this.dialog;
    d.menuOn = menu;
    d.sel = Math.max(0, menu.opciones.findIndex(o => o.nuevo)); d.top = 0;
    // rueda del mouse o arrastre con dos dedos: desplaza la lista
    if (this.menuRueda) this.input.off('wheel', this.menuRueda);
    this.menuRueda = (p, objs, dx, dy) => { const dd = this.dialog; if (!dd || !dd.menuOn || !dy) return; this.moverMenu(dy > 0 ? 1 : -1); };
    this.input.on('wheel', this.menuRueda);
    this.drawMenu();
  }
  moverMenu(paso) {
    const d = this.dialog, n = d.menuOn.opciones.length;
    d.sel = Phaser.Math.Clamp(d.sel + paso, 0, n - 1);
    this.drawMenu();
  }
  drawMenu() {
    const d = this.dialog, m = d.menuOn, n = m.opciones.length, VIS = 5;
    if (d.sel < d.top) d.top = d.sel;
    if (d.sel >= d.top + VIS) d.top = d.sel - VIS + 1;
    d.top = Phaser.Math.Clamp(d.top, 0, Math.max(0, n - VIS));
    const pista = T.on ? 'Toca una opción' : 'W/S elegir   ·   E o clic aceptar   ·   Esc salir';
    this.caja.menu(m, d.sel, d.top, i => this.elegirOpcion(i), i => { if (this.dialog && this.dialog.menuOn) { this.dialog.sel = i; this.drawMenu(); } }, pista);
  }
  elegirOpcion(i) {
    const d = this.dialog;
    if (!d || !d.menuOn) return;
    const m = d.menuOn, o = m.opciones[i];
    d.menuOn = null;
    if (o.salir) return this.closeDialog();
    const r = o.elegir(this.char);
    d.lines = r.lines; d.i = 0; d.onClose = r.onClose || null; d.menu = m.despues || null;
    this.showLine();
  }
}
