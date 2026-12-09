// ===== Tamaño de la pantalla del juego =====
// El juego mide 800x600 (4:3) y se agranda hasta caber en la ventana, con un margen alrededor.
// Antes esto lo calculaba Phaser leyendo el tamaño del marco (#juego) desde el navegador, pero en el iPhone
// abierto como app (desde la pantalla de inicio) ese tamaño llega mal y la pantalla quedaba más grande que el
// teléfono (se cortaban la vida, el maná y los bordes). Ahora se calcula aquí, con la medida más confiable de
// la ventana y respetando las zonas seguras (notch / Dynamic Island / barra de inicio).

import { ajustarNitidez } from './Nitidez.js';

const ANCHO = 800, ALTO = 600;

// Elemento invisible que lee las zonas seguras del teléfono (env(safe-area-inset-*))
let sonda = null;
function zonasSeguras() {
  if (!sonda) {
    sonda = document.createElement('div');
    sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
      'padding-top:env(safe-area-inset-top);padding-right:env(safe-area-inset-right);padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);';
    document.body.appendChild(sonda);
  }
  const cs = getComputedStyle(sonda), n = v => parseFloat(v) || 0;
  return { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
}

// Tamaño visible de la ventana. Se toma el menor de los valores que entrega el navegador, porque en el
// iPhone (app de pantalla de inicio) algunos llegan con el alto de la pantalla en vertical estando en horizontal.
function ventana(tactil) {
  const de = document.documentElement, vv = window.visualViewport;
  const anchos = [window.innerWidth, de.clientWidth], altos = [window.innerHeight, de.clientHeight];
  if (vv && vv.scale <= 1.01) { anchos.push(vv.width); altos.push(vv.height); }
  if (tactil && window.screen && screen.width && screen.height) {   // nunca más grande que la pantalla física en la orientación actual
    const horizontal = (window.innerWidth || 0) >= (window.innerHeight || 0) || (screen.orientation && /landscape/.test(screen.orientation.type));
    anchos.push(horizontal ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height));
    altos.push(horizontal ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height));
  }
  const menor = a => Math.min(...a.filter(v => v > 0));
  return { w: menor(anchos), h: menor(altos) };
}

let ultimo = '';
export function ajustarPantalla(game, tactil) {
  const juego = document.getElementById('juego'), canvas = game && game.canvas;
  if (!juego || !canvas) return;
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);   // el iPhone a veces deja la página corrida después de cerrar el teclado
  const { w, h } = ventana(tactil), z = zonasSeguras();
  // margen: 18 px en el computador; en el celular lo justo, sin meterse bajo el notch ni la barra de inicio
  const m = tactil ? { t: Math.max(6, z.t), r: Math.max(10, z.r), b: Math.max(6, z.b), l: Math.max(10, z.l) } : { t: 18, r: 18, b: 18, l: 18 };
  const libreW = Math.max(100, w - m.l - m.r), libreH = Math.max(75, h - m.t - m.b);
  const esc = Math.min(libreW / ANCHO, libreH / ALTO);
  // el lienzo toma tantos píxeles como la pantalla real (letra nítida); su tamaño se ajusta un pelo para calzar 1:1
  const n = ajustarNitidez(game, ANCHO * esc), dpr = window.devicePixelRatio || 1;
  const cw = n ? n.w : Math.floor(ANCHO * esc), ch = n ? n.h : Math.floor(ALTO * esc);
  const px = v => Math.round(v * dpr) / dpr;   // posición en un píxel real exacto
  const x = px(m.l + (libreW - cw) / 2), y = px(m.t + (libreH - ch) / 2);
  const clave = [w, h, cw, ch, x, y].join(',');
  // los controles táctiles usan exactamente la misma ventana
  const tc = document.getElementById('tc');
  if (tc) Object.assign(tc.style, { inset: 'auto', left: '0px', top: '0px', width: w + 'px', height: h + 'px' });
  if (clave === ultimo) return;
  ultimo = clave;
  Object.assign(juego.style, { inset: 'auto', left: '0px', top: '0px', width: w + 'px', height: h + 'px' });
  Object.assign(canvas.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: cw + 'px', height: ch + 'px', margin: '0' });
  game.scale.updateBounds();   // para que los toques y clics caigan en el lugar correcto
}

export function vigilarPantalla(game, tactil) {
  const f = () => ajustarPantalla(game, tactil);
  const luego = () => { f(); setTimeout(f, 120); setTimeout(f, 400); setTimeout(f, 900); };   // el iPhone tarda en informar el tamaño final al girar
  window.addEventListener('resize', luego);
  window.addEventListener('orientationchange', luego);
  window.addEventListener('pageshow', luego);
  document.addEventListener('visibilitychange', luego);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', luego);
  setInterval(f, 700);   // control de respaldo: si algo cambió sin aviso, se corrige solo
  luego();
}
