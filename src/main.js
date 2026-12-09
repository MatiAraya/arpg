import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import CreateScene from './scenes/CreateScene.js';
import TownScene from './scenes/TownScene.js';
import DungeonScene from './scenes/DungeonScene.js';
import { T, iniciarTactil } from './ui/Touch.js';
import { vigilarPantalla } from './ui/Pantalla.js';

iniciarTactil();   // antes de crear el juego, para que la pantalla tome el tamaño del teléfono

window.__game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'juego',
  width: 800,
  height: 600,
  backgroundColor: '#111111',
  pixelArt: true,
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },   // el tamaño en pantalla lo calcula src/ui/Pantalla.js (4:3 con margen y zonas seguras)
  input: { activePointers: 3 },
  scene: [BootScene, TitleScene, CreateScene, TownScene, DungeonScene]
});

vigilarPantalla(window.__game, T.on);
