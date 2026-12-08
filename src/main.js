import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import CreateScene from './scenes/CreateScene.js';
import TownScene from './scenes/TownScene.js';
import DungeonScene from './scenes/DungeonScene.js';
import { T, iniciarTactil } from './ui/Touch.js';

iniciarTactil();   // antes de crear el juego, para que la pantalla tome el tamaño del teléfono

window.__game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'juego',
  width: 800,
  height: 600,
  backgroundColor: '#111111',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },   // la pantalla se agranda dentro del marco con margen (#juego) (conserva la proporción 4:3)
  input: { activePointers: 3 },
  scene: [BootScene, TitleScene, CreateScene, TownScene, DungeonScene]
});
