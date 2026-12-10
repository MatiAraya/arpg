import { makeSprites } from '../sprites.js';
import { preloadArt, setupArt } from '../art.js';
import { loadSave } from '../save.js';
import { cargarFuentes } from '../ui/Tema.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() { preloadArt(this); }
  create() {
    setupArt(this);
    makeSprites(this);
    this.add.text(400, 300, 'Cargando...', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '18px', color: '#888' }).setOrigin(0.5);
    Promise.all([loadSave(), cargarFuentes()]).then(() => this.scene.start('Title'));   // las letras del tema (ver src/ui/Tema.js) deben estar cargadas antes de dibujar texto
  }
}
