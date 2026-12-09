// ===== Nitidez: el juego se dibuja a la resolución real de la pantalla =====
// El juego "piensa" en 800x600 (todas las posiciones, el HUD y los clics siguen igual), pero antes el lienzo
// también MEDÍA 800x600 píxeles y el navegador lo estiraba hasta el tamaño de la ventana. En un Mac con
// pantalla Retina eso es estirar cada píxel unas 2-3 veces: los sprites lo aguantan (son pixel art), pero la
// letra quedaba borrosa, con bordes en escalera y las letras pegadas.
//
// Ahora el lienzo tiene tantos píxeles como la pantalla (tamaño en pantalla × devicePixelRatio) y a WebGL se le
// pide dibujar cada cosa K veces más grande. Phaser no se entera: sigue trabajando en 800x600.
// Los textos se generan a esa misma escala K, así que quedan nítidos en PC y celular.

const ANCHO = 800, ALTO = 600, K_MAX = 3;
let K = 1;                 // píxeles reales por cada píxel del juego
let gl = null, game = null;
let fbPropio = false;      // true cuando Phaser dibuja en una textura interna (no se escala)

// Las baldosas vienen pegadas unas a otras dentro de cada imagen del pack de arte. Con la escala nueva (no entera)
// algún píxel real puede caer justo en el borde de una baldosa y tomar el color de la vecina: salían rayas finas
// entre baldosas. Se "achica" cada recorte una fracción mínima de píxel hacia adentro (invisible a la vista).
const MARGEN = 0.05;   // en píxeles de la imagen original
const _uvs = Phaser.Textures.Frame.prototype.updateUVs;
Phaser.Textures.Frame.prototype.updateUVs = function () {
  _uvs.call(this);
  const src = this.source, d = this.data;
  if (!src || d.rotated || src.isRenderTexture || (this.texture && this.texture.key && /^__/.test(this.texture.key))) return this;
  const du = MARGEN / src.width, dv = MARGEN / src.height;
  if (this.u1 - this.u0 > 2 * du) { this.u0 += du; this.u1 -= du; }
  if (this.v1 - this.v0 > 2 * dv) { this.v0 += dv; this.v1 -= dv; }
  return this;
};

export function escalaTexto() { return Math.max(1, K); }

// Envuelve el contexto WebGL una sola vez: viewport y scissor del lienzo principal se multiplican por K
function prepararGL(g) {
  gl = g.renderer && g.renderer.gl;
  if (!gl || gl.__nitidez) return !!gl;
  gl.__nitidez = true;
  const bind = gl.bindFramebuffer.bind(gl), vp = gl.viewport.bind(gl), sc = gl.scissor.bind(gl);
  gl.bindFramebuffer = (t, fb) => { fbPropio = !!fb; return bind(t, fb); };
  const kx = () => gl.canvas.width / ANCHO, ky = () => gl.canvas.height / ALTO;
  gl.viewport = (x, y, w, h) => fbPropio ? vp(x, y, w, h) : vp(Math.round(x * kx()), Math.round(y * ky()), Math.round(w * kx()), Math.round(h * ky()));
  gl.scissor = (x, y, w, h) => fbPropio ? sc(x, y, w, h) : sc(Math.round(x * kx()), Math.round(y * ky()), Math.round(w * kx()), Math.round(h * ky()));
  // Phaser calcula el scissor con el alto del búfer: se le entrega el alto "lógico" (600)
  const proto = Object.getPrototypeOf(gl);
  const dw = Object.getOwnPropertyDescriptor(proto, 'drawingBufferWidth'), dh = Object.getOwnPropertyDescriptor(proto, 'drawingBufferHeight');
  Object.defineProperty(gl, 'drawingBufferWidth', { get() { return dw.get.call(gl) / kx(); } });
  Object.defineProperty(gl, 'drawingBufferHeight', { get() { return dh.get.call(gl) / ky(); } });
  return true;
}

// Cambia la cantidad de píxeles del lienzo según su tamaño en pantalla (lo llama Pantalla.js).
// Devuelve el tamaño exacto (en px CSS) que debe tener el lienzo para que cada píxel calce 1:1 con la pantalla,
// o null si no se pudo (sin WebGL: se queda como antes).
export function ajustarNitidez(g, anchoCss) {
  game = g;
  if (!g || !g.renderer || g.renderer.type !== Phaser.WEBGL || !prepararGL(g)) return null;
  const dpr = window.devicePixelRatio || 1;
  const kReal = (anchoCss * dpr) / ANCHO, k = Math.max(1, Math.min(K_MAX, kReal));
  const w = Math.max(ANCHO, Math.floor(ANCHO * k)), h = Math.round(w * ALTO / ANCHO);
  // ventana muy chica o pantalla enorme: el lienzo ocupa el espacio de siempre y el navegador lo escala
  const css = kReal >= 1 && kReal <= K_MAX ? { w: w / dpr, h: h / dpr } : { w: Math.floor(anchoCss), h: Math.floor(anchoCss * ALTO / ANCHO) };
  if (g.canvas.width === w && g.canvas.height === h) return css;
  g.canvas.width = w; g.canvas.height = h;
  K = w / ANCHO;
  g.renderer.resize(ANCHO, ALTO);   // Phaser sigue en 800x600; el viewport envuelto lo lleva al tamaño real
  // los textos que ya existen se regeneran a la nueva escala
  g.scene.getScenes(false).forEach(s => s.children && s.children.list.forEach(function revisar(o) {
    if (o.type === 'Text' && o.style && o.style.resolution !== K) o.setResolution(K);
    if (o.list) o.list.forEach(revisar);
  }));
  return css;
}
