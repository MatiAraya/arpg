import { makeSprites } from '../sprites.js';
import { preloadArt, setupArt } from '../art.js';
import { loadSave } from '../save.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() { preloadArt(this); }
  create() {
    setupArt(this);
    makeSprites(this);
    this.add.text(400, 300, 'Cargando...', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '18px', color: '#888' }).setOrigin(0.5);
    loadSave().then(() => this.scene.start('Title'));
  }
}
