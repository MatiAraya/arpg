import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import CreateScene from './scenes/CreateScene.js';
import TownScene from './scenes/TownScene.js';
import DungeonScene from './scenes/DungeonScene.js';
import { T, iniciarTactil } from './ui/Touch.js';
import { vigilarPantalla } from './ui/Pantalla.js';
import { escalaTexto } from './ui/Nitidez.js';

iniciarTactil();   // antes de crear el juego, para que la pantalla tome el tamaño del teléfono

// Textos nítidos: se generan a la misma escala que la pantalla real (ver src/ui/Nitidez.js).
// Además, el contorno negro se mantiene fino (uno grueso "come" el espacio entre letras) y las letras
// chicas con contorno llevan un poco de aire entre ellas.
const _text = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, txt, style) {
  const st = Object.assign({}, style || {});
  const tam = parseFloat(st.fontSize) || 16;
  if (st.strokeThickness) {
    st.strokeThickness = Math.min(st.strokeThickness, Math.max(2, Math.round(tam / 7)));
    if (st.letterSpacing === undefined && tam <= 18) st.letterSpacing = 0.4;
  }
  st.resolution = escalaTexto();
  const t = _text.call(this, x, y, txt, st);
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
