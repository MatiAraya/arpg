import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import CreateScene from './scenes/CreateScene.js';
import TownScene from './scenes/TownScene.js';
import DungeonScene from './scenes/DungeonScene.js';
import { T, iniciarTactil } from './ui/Touch.js';
import { vigilarPantalla } from './ui/Pantalla.js';

iniciarTactil();   // antes de crear el juego, para que la pantalla tome el tamaño del teléfono

// Textos nítidos: se dibujan al doble de resolución y se suavizan, para que no salgan "dentados" al escalar la pantalla
const _text = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, txt, style) {
  const t = _text.call(this, x, y, txt, Object.assign({ resolution: 2 }, style || {}));
  if (t.texture && t.texture.setFilter) t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return t;
};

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
