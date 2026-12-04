import { makeSprites } from '../sprites.js';
import { loadSave } from '../save.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    makeSprites(this);
    this.add.text(400, 300, 'Cargando...', { fontFamily: 'monospace', fontSize: '18px', color: '#888' }).setOrigin(0.5);
    loadSave().then(() => this.scene.start('Title'));
  }
}
