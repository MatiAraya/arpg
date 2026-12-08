import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import CreateScene from './scenes/CreateScene.js';
import TownScene from './scenes/TownScene.js';
import DungeonScene from './scenes/DungeonScene.js';
import { T, iniciarTactil } from './ui/Touch.js';

iniciarTactil();   // antes de crear el juego, para que la pantalla tome el tamaño del teléfono

window.__game = new Phaser.Game({
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#111111',
  pixelArt: true,
  // En celular la pantalla del juego se ajusta al tamaño del teléfono; en el computador queda igual que siempre
  scale: T.on ? { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH } : undefined,
  input: { activePointers: 3 },
  scene: [BootScene, TitleScene, CreateScene, TownScene, DungeonScene]
});
