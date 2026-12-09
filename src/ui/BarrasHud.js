// Barras de vida, maná/furia y experiencia: mismas en el pueblo y la cripta, con los números dentro de la barra.
export const BARRA_W = 220;
const COLOR = { vida: 0xc83232, mana: 0x3a6fd8, furia: 0xd0562a, xp: 0xe0b020 };

function barra(s, hud, ff, y, h, color, fs) {
  hud(s.add.rectangle(16, y, BARRA_W, h, 0x12121a).setOrigin(0, 0.5).setStrokeStyle(1, 0x000000)).setDepth(20);
  const bar = hud(s.add.rectangle(16, y, BARRA_W, h, color).setOrigin(0, 0.5)).setDepth(21);
  const txt = hud(s.add.text(16 + BARRA_W / 2, y, '', { fontFamily: ff, fontSize: fs, fontStyle: '600', color: '#ffffff', stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5)).setDepth(22);
  return { bar, txt, h };
}

// Crea nombre + clase/nivel + tres barras. Devuelve { nivel, hp, mana, xp } para actualizarlas con setBarra.
export function crearBarras(s, hud, ff, char, C) {
  const hex = '#' + C.color.toString(16).padStart(6, '0');
  hud(s.add.text(16, 5, char.nombre, { fontFamily: ff, fontSize: '17px', fontStyle: '600', color: '#ffffff', stroke: '#000', strokeThickness: 3 })).setDepth(20);
  const nivel = hud(s.add.text(16, 26, '', { fontFamily: ff, fontSize: '12px', color: hex, stroke: '#000', strokeThickness: 3 })).setDepth(20);
  const o = { nivel, claseTxt: C.nombre.toUpperCase() };
  o.hp = barra(s, hud, ff, 58, 22, COLOR.vida, '14px');
  o.mana = barra(s, hud, ff, 82, 20, C.furia ? COLOR.furia : COLOR.mana, '13px');
  o.xp = barra(s, hud, ff, 102, 16, COLOR.xp, '11px');
  setNivel(o, char.nivel);
  return o;
}
export function setNivel(o, n) { o.nivel.setText(o.claseTxt + ' · Nivel ' + n); }
export function setBarra(b, frac, texto) {
  b.bar.setSize(Math.max(0.01, BARRA_W * Math.min(1, Math.max(0, frac))), b.h);
  b.txt.setText(texto);
}
