import { CLASSES } from '../config.js';
import { getChar, exportSave, importSave, hasServer } from '../save.js';
import { CLASS_SPRITE, charSprite } from '../art.js';

const FONT = 'monospace';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setBackgroundColor('#0b0b0f');
    this.confirmNew = false;
    const ch = getChar();

    this.add.text(400, 110, 'ARPG', { fontFamily: FONT, fontSize: '64px', color: '#d8d8e0', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(400, 165, 'Un pueblo, una cripta y todo por reconstruir', { fontFamily: FONT, fontSize: '14px', color: '#777788' }).setOrigin(0.5);

    this.buttons = [];
    let y = 270;
    if (ch) {
      const C = CLASSES[ch.clase] || { nombre: ch.clase.toUpperCase(), color: 0xffffff };
      charSprite(this, 400, y - 10, CLASS_SPRITE[ch.clase] || 'knight_m', 3);
      this.addButton(400, y + 40, 'Continuar', ch.nombre + ' · ' + C.nombre + ' · Nivel ' + ch.nivel + ' · Oro ' + ch.oro, () => this.scene.start('Town'));
      y += 120;
    } else y += 40;
    this.newBtn = this.addButton(400, y, 'Nuevo personaje', ch ? 'Reemplaza al actual (se guarda un respaldo)' : '', () => this.onNew());

    this.info = this.add.text(400, 520, '', { fontFamily: FONT, fontSize: '13px', color: '#e0b060', align: 'center' }).setOrigin(0.5);
    if (!hasServer()) {
      this.info.setText('Aviso: no se encontró el servidor del juego. La partida se guarda solo en este navegador.\nAbre el juego con Jugar.command para guardarla en un archivo.');
    }

    // Respaldo manual de la partida
    const small = (x, label, fn) => this.add.text(x, 572, label, { fontFamily: FONT, fontSize: '12px', color: '#667' }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).on('pointerover', function () { this.setColor('#aab'); }).on('pointerout', function () { this.setColor('#667'); }).on('pointerdown', fn);
    if (ch) small(300, 'Exportar partida', () => exportSave());
    small(ch ? 500 : 400, 'Importar partida', async () => { if (await importSave()) this.scene.restart(); else this.flash('Archivo de partida no válido'); });

    this.keys = this.input.keyboard.addKeys('ENTER,N');
  }

  addButton(x, y, label, sub, fn) {
    const box = this.add.rectangle(x, y, 380, sub ? 66 : 50, 0x1c1c26).setStrokeStyle(2, 0x555570).setInteractive({ useHandCursor: true });
    const t = this.add.text(x, sub ? y - 12 : y, label, { fontFamily: FONT, fontSize: '22px', color: '#e8e8f0' }).setOrigin(0.5);
    const s = sub ? this.add.text(x, y + 16, sub, { fontFamily: FONT, fontSize: '12px', color: '#9a9ab0' }).setOrigin(0.5) : null;
    box.on('pointerover', () => box.setStrokeStyle(2, 0xaaaadd));
    box.on('pointerout', () => box.setStrokeStyle(2, 0x555570));
    box.on('pointerdown', fn);
    return { box, t, s };
  }

  flash(text) { this.info.setText(text); }

  onNew() {
    if (getChar() && !this.confirmNew) {
      this.confirmNew = true;
      this.newBtn.t.setText('¿Seguro? Pulsa otra vez').setColor('#ffcc66');
      this.time.delayedCall(3500, () => { this.confirmNew = false; if (this.newBtn.t.active) this.newBtn.t.setText('Nuevo personaje').setColor('#e8e8f0'); });
      return;
    }
    this.scene.start('Create');
  }

  update() {
    const J = Phaser.Input.Keyboard.JustDown;
    if (J(this.keys.ENTER)) { if (getChar()) this.scene.start('Town'); else this.scene.start('Create'); }
    if (J(this.keys.N)) this.onNew();
  }
}
