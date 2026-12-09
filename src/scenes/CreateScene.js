import { CLASSES, CLASS_IDS } from '../config.js';
import { nuevoPersonaje, setChar, elegirSlot } from '../save.js';
import { CLASS_SPRITE, charSprite } from '../art.js';
import { T, pedirTexto } from '../ui/Touch.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';
const MAX_NAME = 14;

export default class CreateScene extends Phaser.Scene {
  constructor() { super('Create'); }

  init(data) { this.slot = (data && data.slot) || 0; }

  create() {
    this.cameras.main.setBackgroundColor('#0b0b0f');
    this.nombre = '';
    this.sel = 0;
    this.add.text(400, 50, 'CREA TU PERSONAJE', { fontFamily: FONT, fontSize: '30px', color: '#d8d8e0' }).setOrigin(0.5);

    this.add.text(400, 105, T.on ? 'Nombre (toca el recuadro para escribirlo):' : 'Nombre (escríbelo con el teclado):', { fontFamily: FONT, fontSize: '14px', color: '#888899' }).setOrigin(0.5);
    const caja = this.add.rectangle(400, 140, 320, 40, 0x15151d).setStrokeStyle(2, 0x555570).setInteractive({ useHandCursor: true });
    caja.on('pointerdown', () => { if (!T.on) return; const r = pedirTexto('Nombre de tu personaje', this.nombre); if (r !== null) this.nombre = r.replace(/[^\p{L}\p{N} ]/gu, '').slice(0, MAX_NAME); });
    this.nameText = this.add.text(400, 140, '', { fontFamily: FONT, fontSize: '24px', color: '#ffffff' }).setOrigin(0.5);

    this.cards = CLASS_IDS.map((id, i) => {
      const c = CLASSES[id], x = 140 + i * 260, y = 340;
      const box = this.add.rectangle(x, y, 220, 280, 0x1c1c26).setStrokeStyle(3, 0x444458).setInteractive({ useHandCursor: true });
      charSprite(this, x, y - 72, CLASS_SPRITE[id], 2.2);
      this.add.text(x, y - 45, c.nombre, { fontFamily: FONT, fontSize: '22px', color: '#fff' }).setOrigin(0.5);
      this.add.text(x, y + 5, c.descripcion, { fontFamily: FONT, fontSize: '13px', color: '#bbb', align: 'center', wordWrap: { width: 200 } }).setOrigin(0.5);   // el texto no se sale de la tarjeta
      this.add.text(x, y + 55, 'Vida ' + c.hp, { fontFamily: FONT, fontSize: '14px', color: '#ddd' }).setOrigin(0.5);
      this.add.text(x, y + 85, c.basico, { fontFamily: FONT, fontSize: '12px', color: '#9ab8e0', align: 'center' }).setOrigin(0.5);
      this.add.text(x, y + 112, 'Habilidades: con el maestro', { fontFamily: FONT, fontSize: '11px', color: '#777788' }).setOrigin(0.5);
      box.on('pointerdown', () => { this.sel = i; this.refresh(); });
      return { box, color: c.color };
    });

    this.hint = this.add.text(400, 520, '', { fontFamily: FONT, fontSize: '15px', color: '#e0b060' }).setOrigin(0.5);
    if (T.on) {   // en celular no hay Enter ni Esc: botones
      const btn = (x, txt, fn) => { const b = this.add.rectangle(x, 566, 170, 40, 0x23232f).setStrokeStyle(2, 0x8a8aa8).setInteractive({ useHandCursor: true }); this.add.text(x, 566, txt, { fontFamily: FONT, fontSize: '18px', color: '#e8e8f0' }).setOrigin(0.5); b.on('pointerdown', fn); };
      btn(290, 'Volver', () => this.scene.start('Title'));
      btn(510, 'Comenzar', () => this.start());
    } else this.add.text(400, 572, '← → elegir clase · Enter comenzar · Esc volver', { fontFamily: FONT, fontSize: '12px', color: '#667' }).setOrigin(0.5);

    this.onKey = ev => {
      if (ev.key === 'Backspace') this.nombre = this.nombre.slice(0, -1);
      else if (ev.key === 'Enter') return this.start();
      else if (ev.key === 'Escape') return this.scene.start('Title');
      else if (ev.key === 'ArrowLeft') this.sel = (this.sel + 2) % 3;
      else if (ev.key === 'ArrowRight') this.sel = (this.sel + 1) % 3;
      else if (ev.key.length === 1 && /[\p{L}\p{N} ]/u.test(ev.key) && this.nombre.length < MAX_NAME) this.nombre += ev.key;
      this.refresh();
    };
    window.addEventListener('keydown', this.onKey);   // teclado del navegador directamente (más simple para escribir texto)
    this.events.once('shutdown', () => window.removeEventListener('keydown', this.onKey));
    this.refresh();
  }

  refresh() {
    const cursor = Math.floor(this.time.now / 500) % 2 ? '_' : ' ';
    this.nameText.setText(this.nombre + cursor);
    this.cards.forEach((c, i) => c.box.setStrokeStyle(3, i === this.sel ? c.color : 0x444458).setFillStyle(i === this.sel ? 0x23232f : 0x1c1c26));
  }

  update() { this.refresh(); }

  start() {
    const nombre = this.nombre.trim();
    if (!nombre) { this.hint.setText('Escribe un nombre para tu personaje'); return; }
    elegirSlot(this.slot);
    setChar(nuevoPersonaje(nombre, CLASS_IDS[this.sel]));
    this.scene.start('Town', {});   // datos vacíos: Phaser conserva los de la vez anterior (p. ej. salir de la cripta) y el personaje nuevo aparecía junto a su puerta
  }
}
