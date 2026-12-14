// ===== Tema visual común de las ventanas (estilo "Piedra y oro tenue", elegido por Matías el 10-dic) =====
// Todo lo que sea ventana (diálogo, comercio, panel del personaje, fichas) debe sacar de aquí sus colores,
// letras y marcos, para que el pueblo tenga una sola identidad. No dibujar rectángulos sueltos en las escenas.

export const COL = {
  fondo: 0x14161c, fondoHex: '#14161c', fondo2: 0x1d2027,
  oro: 0xc9a659, oroHex: '#c9a659', oroOsc: 0x8c7440, oroTenue: 0x3c3424,
  texto: '#e9e3d5', suave: '#a39d90', apagado: '#6f6a60',
  verde: '#8fbf86', rojo: '#cf7a70', azul: '#9cc0ee',
  tinta: 0x0c0d11
};

export const FUENTE = {
  titulo: '"Cormorant Garamond", Georgia, serif',
  texto: '"Alegreya Sans", "Fira Sans", system-ui, sans-serif',
  rotulo: '"Alegreya SC", "Alegreya Sans", Georgia, serif'
};

// Estilos de texto listos (se mezclan con Object.assign({}, EST.x, {...}))
export const EST = {
  titulo: { fontFamily: FUENTE.titulo, fontStyle: 'bold', fontSize: '24px', color: COL.oroHex },
  nombre: { fontFamily: FUENTE.titulo, fontStyle: 'bold', fontSize: '22px', color: '#d9b96a' },
  rotulo: { fontFamily: FUENTE.rotulo, fontSize: '13px', color: COL.suave },
  texto: { fontFamily: FUENTE.texto, fontSize: '16px', color: COL.texto, lineSpacing: 3 },
  opcion: { fontFamily: FUENTE.texto, fontSize: '15px', color: COL.texto },
  pequeno: { fontFamily: FUENTE.texto, fontSize: '12px', color: COL.suave },
  ambiente: { fontFamily: FUENTE.texto, fontStyle: 'italic', fontSize: '12px', color: COL.suave }
};

// Carga las letras antes de dibujar texto (si no, Phaser dibuja con la letra de reemplazo y no la cambia después)
export function cargarFuentes() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const pide = ['700 24px "Cormorant Garamond"', '400 16px "Alegreya Sans"', '700 16px "Alegreya Sans"', '500 14px "Alegreya SC"'];
  return Promise.race([Promise.all(pide.map(f => document.fonts.load(f, 'AaÁáñÑ¿¡'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
}

// Marco de ventana: fondo oscuro, filete dorado apagado, doble línea interior y esquinas marcadas.
// Devuelve el Graphics (hay que destruirlo al cerrar). cx, cy = centro.
export function marco(scene, cx, cy, w, h, op = {}) {
  const g = scene.add.graphics().setScrollFactor(0).setDepth(op.depth || 40);
  const x = cx - w / 2, y = cy - h / 2, a = op.alpha === undefined ? 0.95 : op.alpha;
  if (op.sombra !== false) { g.fillStyle(0x000000, 0.35).fillRect(x + 3, y + 6, w, h); }
  g.fillStyle(COL.fondo, a).fillRect(x, y, w, h);
  g.lineStyle(1, COL.oroOsc, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.lineStyle(3, COL.tinta, 1).strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  g.lineStyle(1, COL.oroTenue, 1).strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);
  const L = 12; g.lineStyle(2, COL.oro, 1);
  g.beginPath().moveTo(x, y + L).lineTo(x, y).lineTo(x + L, y).strokePath();
  g.beginPath().moveTo(x + w - L, y).lineTo(x + w, y).lineTo(x + w, y + L).strokePath();
  g.beginPath().moveTo(x, y + h - L).lineTo(x, y + h).lineTo(x + L, y + h).strokePath();
  g.beginPath().moveTo(x + w - L, y + h).lineTo(x + w, y + h).lineTo(x + w, y + h - L).strokePath();
  return g;
}

// Línea fina dorada (separador)
export function filete(scene, x1, x2, y, depth) {
  return scene.add.graphics().setScrollFactor(0).setDepth(depth || 41).lineStyle(1, COL.oroTenue, 1).lineBetween(x1, y + 0.5, x2, y + 0.5);
}

// Recuadro para retrato o ícono, con borde dorado apagado
export function recuadro(scene, x, y, w, h, depth) {
  const g = scene.add.graphics().setScrollFactor(0).setDepth(depth || 41);
  g.fillStyle(COL.fondo2, 1).fillRect(x, y, w, h);
  g.lineStyle(1, COL.oroOsc, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.lineStyle(2, COL.tinta, 1).strokeRect(x - 1, y - 1, w + 2, h + 2);
  return g;
}

// Botón del tema. Estados: normal, sobre (mouse encima), apretado, desactivado. Devuelve {obj:[...], setTexto, setActivo, destroy}
// x, y = centro. onClick se ejecuta al soltar dentro del botón.
export function boton(scene, x, y, w, h, texto, onClick, op = {}) {
  const depth = op.depth || 42, g = scene.add.graphics().setScrollFactor(0).setDepth(depth);
  const t = scene.add.text(x, y, texto, Object.assign({}, EST.rotulo, { fontSize: op.fontSize || '14px', color: '#f1e3bf' })).setOrigin(0.5).setScrollFactor(0).setDepth(depth + 1);
  const zona = scene.add.zone(x, y, w, h).setScrollFactor(0).setDepth(depth + 2).setInteractive({ useHandCursor: true });
  const st = { sobre: false, abajo: false, activo: op.activo !== false };
  const dibuja = () => {
    g.clear();
    const bx = x - w / 2, by = y - h / 2, dy = st.abajo ? 1 : 0;
    const c1 = !st.activo ? 0x1a1c22 : st.abajo ? 0x241e14 : st.sobre ? 0x4a3d27 : 0x3a3122;
    const c2 = !st.activo ? 0x16181d : st.abajo ? 0x1d1810 : st.sobre ? 0x3a2f1e : 0x2a2419;
    g.fillGradientStyle(c1, c1, c2, c2, 1).fillRect(bx, by + dy, w, h);
    g.lineStyle(1, st.activo ? (st.sobre ? 0xe0c27a : COL.oro) : 0x3a3d46, 1).strokeRect(bx + 0.5, by + dy + 0.5, w - 1, h - 1);
    t.setY(y + dy).setColor(st.activo ? '#f1e3bf' : '#6f6a60');
  };
  zona.on('pointerover', () => { st.sobre = true; dibuja(); });
  zona.on('pointerout', () => { st.sobre = false; st.abajo = false; dibuja(); });
  zona.on('pointerdown', () => { if (st.activo) { st.abajo = true; dibuja(); } });
  zona.on('pointerup', () => { const was = st.abajo; st.abajo = false; dibuja(); if (was && st.activo && onClick) onClick(); });
  dibuja();
  return {
    obj: [g, t, zona],
    setTexto: s => t.setText(s),
    setActivo: v => { st.activo = v; dibuja(); },
    destroy: () => [g, t, zona].forEach(o => o.destroy())
  };
}

// Rombos de nivel (afinidad): lleno = alcanzado. x, y = esquina izquierda-centro.
export function rombos(scene, x, y, lleno, total, depth) {
  const g = scene.add.graphics().setScrollFactor(0).setDepth(depth || 42);
  for (let i = 0; i < total; i++) {
    const cx = x + i * 14 + 6;
    const traza = () => g.beginPath().moveTo(cx, y - 6).lineTo(cx + 6, y).lineTo(cx, y + 6).lineTo(cx - 6, y).closePath();
    if (i < lleno) { traza(); g.fillStyle(COL.oro, 1).fillPath(); }
    traza(); g.lineStyle(1, COL.oroOsc, 1).strokePath();
  }
  return g;
}

// Retrato del NPC: busto recortado de su sprite LPC (cuadro quieto mirando hacia abajo), ampliado sin suavizar, dentro de un recuadro.
// Devuelve la lista de objetos creados (hay que destruirlos al cerrar). x, y = esquina superior izquierda.
const CROP = { x: 14, y: 6, w: 36, h: 45 };
export function retratoNpc(scene, sprite, x, y, w, h, depth, LPC) {
  const m = LPC[sprite] && LPC[sprite].walk; if (!m) return [];
  const off = (m.cell - 64) / 2, d = depth || 42, out = [recuadro(scene, x, y, w, h, d)];
  const esc = Math.min((w - 4) / CROP.w, (h - 4) / CROP.h);
  const img = scene.add.image(0, 0, `lpc_${sprite}_walk`, 2 * m.frames).setOrigin(0, 0).setScale(esc).setScrollFactor(0).setDepth(d + 1);
  const cx = CROP.x + off, cy = CROP.y + off;
  img.setCrop(cx, cy, CROP.w, CROP.h);
  img.setPosition(Math.round(x + (w - CROP.w * esc) / 2 - cx * esc), Math.round(y + h - 2 - CROP.h * esc - cy * esc));
  out.push(img);
  return out;
}

// Globo de ayuda: marco chico con líneas de texto. Devuelve la lista de objetos (destruirlos al soltar el mouse).
export function globo(scene, x, y, lineas, depth, ancho = 230) {
  const d = depth || 70, t = scene.add.text(x + 10, y + 8, lineas.join('\n'), Object.assign({}, EST.pequeno, { color: COL.texto, fontSize: '13px', lineSpacing: 3, wordWrap: { width: ancho - 20 } })).setScrollFactor(0).setDepth(d + 1);
  const h = Math.round(t.height + 16), g = marco(scene, x + ancho / 2, y + h / 2, ancho, h, { depth: d, alpha: 0.98, sombra: true });
  return [g, t];
}
