import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import CreateScene from './scenes/CreateScene.js';
import TownScene from './scenes/TownScene.js';
import DungeonScene from './scenes/DungeonScene.js';

window.__game = new Phaser.Game({
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#111111',
  pixelArt: true,
  scene: [BootScene, TitleScene, CreateScene, TownScene, DungeonScene]
});
