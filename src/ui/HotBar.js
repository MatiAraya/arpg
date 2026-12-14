// ===== Barra de habilidades siempre visible: pociones a la izquierda del 1, luego las habilidades =====
// Se usa en la Cripta y en el pueblo. Las pociones se usan con Q (vida) y R (maná); las habilidades con 1 y 2.
import { CLASSES, nRanuras, skillPower, skillCost, skillCd, skillNivel, barraDe, POTION_HEAL, MANA_POTION } from '../config.js';
import { manaPocion } from '../data/oficios.js';
import { makeItemIcons } from '../data/items.js';
import { T } from './Touch.js';

const SZ = 44, GAP = 6, Y = 576;

export default class HotBar {
  constructor(scene, char) {
    this.scene = scene; this.char = char; this.slots = []; this.pots = [];
    makeItemIcons(scene);
    const todos = [];
    const hud = o => { todos.push(o); return o.setScrollFactor(0); };
    const N = nRanuras(char);
    const total = 2 * SZ + GAP + 14 + N * SZ + (N - 1) * GAP, x0 = 400 - total / 2;
    // Pociones (Q = vida, R = maná)
    [['hp', 'Q', 0xaa3344, 'ico_pocion_hp'], ['mp', 'R', 0x3355aa, 'ico_pocion_mp']].forEach(([k, tecla, col, ico], i) => {
      const x = x0 + i * (SZ + GAP) + SZ / 2;
      const bg = hud(scene.add.rectangle(x, Y, SZ, SZ, 0x1c1c24).setStrokeStyle(2, col)).setDepth(20);
      const img = hud(scene.add.image(x, Y - 2, ico).setScale(2)).setDepth(21);
      const kt = hud(scene.add.text(x - SZ / 2 + 3, Y - SZ / 2 + 1, tecla, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#ccc' })).setDepth(23);
      const n = hud(scene.add.text(x + SZ / 2 - 3, Y + SZ / 2 - 3, '0', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '13px', color: '#fff', stroke: '#000', strokeThickness: 3 }).setOrigin(1, 1)).setDepth(23);
      const cd = hud(scene.add.rectangle(x, Y + SZ / 2, SZ, 0, 0x000000, 0.65).setOrigin(0.5, 1)).setDepth(22);
      this.pots.push({ k, bg, img, n, cd, kt, size: SZ });
    });
    // Habilidades 1..6
    const sx = x0 + 2 * (SZ + GAP) + 8;
    for (let i = 0; i < N; i++) {
      const x = sx + i * (SZ + GAP) + SZ / 2;
      const bg = hud(scene.add.rectangle(x, Y, SZ, SZ, 0x1c1c24).setStrokeStyle(2, 0x666677)).setDepth(20);
      const cd = hud(scene.add.rectangle(x, Y + SZ / 2, SZ, 0, 0x000000, 0.65).setOrigin(0.5, 1)).setDepth(22);
      hud(scene.add.text(x - SZ / 2 + 3, Y - SZ / 2 + 1, String(i + 1), { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#ccc' })).setDepth(23);
      const label = hud(scene.add.text(x, Y + 4, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '9px', color: '#fff', align: 'center' }).setOrigin(0.5)).setDepth(23);
      const costo = hud(scene.add.text(x + SZ / 2 - 3, Y - SZ / 2 + 1, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '10px', color: '#88b8ff' }).setOrigin(1, 0)).setDepth(23);
      this.slots.push({ bg, cd, size: SZ, sk: null, label, costo });
    }
    // Descripción al pasar el mouse
    this.tipBg = hud(scene.add.rectangle(0, 0, 10, 10, 0x12121a, 0.95).setStrokeStyle(1, 0x8a8aa8).setOrigin(0.5, 1)).setDepth(40).setVisible(false);
    this.tipTitle = hud(scene.add.text(0, 0, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '13px', color: '#ffd23a' }).setOrigin(0, 0)).setDepth(41).setVisible(false);
    this.tipTxt = hud(scene.add.text(0, 0, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#d8d8e8', wordWrap: { width: 250 } }).setOrigin(0, 0)).setDepth(41).setVisible(false);
    const tip = (obj, x, fn) => {
      obj.setInteractive();
      obj.on('pointerover', () => { const t = fn(); if (t) this.showTip(x, t[0], t[1]); });
      obj.on('pointerout', () => this.hideTip());
    };
    this.slots.forEach((s, i) => s.bg.on('pointerdown', () => { if (s.sk) scene.slotClick = i; }));   // clic en la habilidad = apretar su tecla
    this.slots.forEach((s, i) => tip(s.bg, s.bg.x, () => s.sk && [s.sk.nombre + (skillNivel(this.char, s.sk.id) > 1 ? ' (nivel ' + skillNivel(this.char, s.sk.id) + ')' : '') + '  [' + (i + 1) + ']', s.sk.desc + '\nCuesta ' + (s.sk.rabia ? s.sk.rabia + ' de furia' : skillCost(this.char, s.sk) + ' de maná') + ' · recarga ' + String(Math.round(skillCd(this.char, s.sk) / 100) / 10).replace('.', ',') + ' s']));
    // clic en la poción = usarla (igual que Q / R)
    this.pots[0].bg.on('pointerdown', () => scene.usePotion && scene.usePotion());
    this.pots[1].bg.on('pointerdown', () => scene.useManaPotion && scene.useManaPotion());
    tip(this.pots[0].bg, this.pots[0].bg.x, () => ['Poción de vida  [Q]', 'Recupera ' + POTION_HEAL + ' de vida. Es un objeto raro: úsala con cuidado.']);
    tip(this.pots[1].bg, this.pots[1].bg.x, () => this.char.clase !== 'guerrero' && ['Poción de maná  [R]', 'Recupera ' + manaPocion(this.char) + ' de maná.']);
    if (char.clase === 'guerrero') this.pots[1].hide = [this.pots[1].bg, this.pots[1].img, this.pots[1].n, this.pots[1].cd, this.pots[1].kt].forEach(o => o.setVisible(false));   // sin maná no hay poción de maná
    if (T.on) todos.forEach(o => o.setVisible(false));   // en celular la barra va en los botones táctiles
    this.refresh();
  }

  showTip(x, titulo, texto) {
    this.tipTitle.setText(titulo); this.tipTxt.setText(texto);
    const w = Math.max(this.tipTitle.width, this.tipTxt.width) + 16, h = this.tipTitle.height + this.tipTxt.height + 14;
    const cx = Phaser.Math.Clamp(x, w / 2 + 4, 800 - w / 2 - 4), top = Y - SZ / 2 - 8 - h;
    this.tipBg.setPosition(cx, Y - SZ / 2 - 8).setSize(w, h).setVisible(true);
    this.tipTitle.setPosition(cx - w / 2 + 8, top + 6).setVisible(true);
    this.tipTxt.setPosition(cx - w / 2 + 8, top + 10 + this.tipTitle.height).setVisible(true);
  }
  hideTip() { this.tipBg.setVisible(false); this.tipTitle.setVisible(false); this.tipTxt.setVisible(false); }

  refresh() {
    const c = this.char, C = CLASSES[c.clase];
    const barra = barraDe(c);
    this.slots.forEach((s, i) => {
      const sk0 = C.skills.find(k => k.id === barra[i]);
      s.sk = sk0 || null;
      s.bg.setFillStyle(s.sk ? 0x2a3a55 : 0x1c1c24);
      s.label.setText(s.sk ? (s.sk.corto || s.sk.nombre) + (skillPower(c, s.sk.id) < 1 ? '\n50 %' : '') : '');
      s.costo.setText(s.sk ? String(skillCost(this.char, s.sk)) : '').setColor(s.sk && s.sk.rabia ? '#ff9a6a' : '#88b8ff');
    });
    this.pots[0].n.setText(String(c.pociones)); this.pots[0].img.setAlpha(c.pociones > 0 ? 1 : 0.3);
    this.pots[1].n.setText(String(c.pocionesMana)); this.pots[1].img.setAlpha(c.pocionesMana > 0 ? 1 : 0.3);
  }
}
