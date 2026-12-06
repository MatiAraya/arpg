// ===== Barra de habilidades siempre visible: pociones a la izquierda del 1, luego las habilidades =====
// Se usa en la Cripta y en el pueblo. Las pociones se usan con Q (vida) y R (maná); las habilidades con 1 y 2.
import { CLASSES, skillPower, barraDe } from '../config.js';
import { makeItemIcons } from '../data/items.js';

const SZ = 44, GAP = 6, Y = 576;

export default class HotBar {
  constructor(scene, char) {
    this.scene = scene; this.char = char; this.slots = []; this.pots = [];
    makeItemIcons(scene);
    const hud = o => o.setScrollFactor(0);
    const total = 2 * SZ + GAP + 14 + 6 * SZ + 5 * GAP, x0 = 400 - total / 2;
    // Pociones (Q = vida, R = maná)
    [['hp', 'Q', 0xaa3344, 'ico_pocion_hp'], ['mp', 'R', 0x3355aa, 'ico_pocion_mp']].forEach(([k, tecla, col, ico], i) => {
      const x = x0 + i * (SZ + GAP) + SZ / 2;
      const bg = hud(scene.add.rectangle(x, Y, SZ, SZ, 0x1c1c24).setStrokeStyle(2, col)).setDepth(20);
      const img = hud(scene.add.image(x, Y - 2, ico).setScale(2)).setDepth(21);
      const kt = hud(scene.add.text(x - SZ / 2 + 3, Y - SZ / 2 + 1, tecla, { fontFamily: 'monospace', fontSize: '12px', color: '#ccc' })).setDepth(23);
      const n = hud(scene.add.text(x + SZ / 2 - 3, Y + SZ / 2 - 3, '0', { fontFamily: 'monospace', fontSize: '13px', color: '#fff', stroke: '#000', strokeThickness: 3 }).setOrigin(1, 1)).setDepth(23);
      const cd = hud(scene.add.rectangle(x, Y + SZ / 2, SZ, 0, 0x000000, 0.65).setOrigin(0.5, 1)).setDepth(22);
      this.pots.push({ k, bg, img, n, cd, kt, size: SZ });
    });
    // Habilidades 1..6
    const sx = x0 + 2 * (SZ + GAP) + 8;
    for (let i = 0; i < 6; i++) {
      const x = sx + i * (SZ + GAP) + SZ / 2;
      const bg = hud(scene.add.rectangle(x, Y, SZ, SZ, 0x1c1c24).setStrokeStyle(2, 0x666677)).setDepth(20);
      const cd = hud(scene.add.rectangle(x, Y + SZ / 2, SZ, 0, 0x000000, 0.65).setOrigin(0.5, 1)).setDepth(22);
      hud(scene.add.text(x - SZ / 2 + 3, Y - SZ / 2 + 1, String(i + 1), { fontFamily: 'monospace', fontSize: '12px', color: '#ccc' })).setDepth(23);
      const label = hud(scene.add.text(x, Y + 4, '', { fontFamily: 'monospace', fontSize: '9px', color: '#fff', align: 'center' }).setOrigin(0.5)).setDepth(23);
      const costo = hud(scene.add.text(x + SZ / 2 - 3, Y - SZ / 2 + 1, '', { fontFamily: 'monospace', fontSize: '10px', color: '#88b8ff' }).setOrigin(1, 0)).setDepth(23);
      this.slots.push({ bg, cd, size: SZ, sk: null, label, costo });
    }
    if (char.clase === 'guerrero') this.pots[1].hide = [this.pots[1].bg, this.pots[1].img, this.pots[1].n, this.pots[1].cd, this.pots[1].kt].forEach(o => o.setVisible(false));   // sin maná no hay poción de maná
    this.refresh();
  }

  refresh() {
    const c = this.char, C = CLASSES[c.clase];
    const barra = barraDe(c);
    this.slots.forEach((s, i) => {
      const sk0 = C.skills.find(k => k.id === barra[i]);
      s.sk = sk0 || null;
      s.bg.setFillStyle(s.sk ? 0x2a3a55 : 0x1c1c24);
      s.label.setText(s.sk ? (s.sk.corto || s.sk.nombre) + (skillPower(c, s.sk.id) < 1 ? '\n50 %' : '') : '');
      s.costo.setText(s.sk ? String(s.sk.mana || s.sk.rabia) : '').setColor(s.sk && s.sk.rabia ? '#ff9a6a' : '#88b8ff');
    });
    this.pots[0].n.setText(String(c.pociones)); this.pots[0].img.setAlpha(c.pociones > 0 ? 1 : 0.3);
    this.pots[1].n.setText(String(c.pocionesMana)); this.pots[1].img.setAlpha(c.pocionesMana > 0 ? 1 : 0.3);
  }
}
