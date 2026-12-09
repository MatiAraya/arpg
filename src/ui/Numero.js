// ===== Campo para tipear un número sobre el juego =====
// Al tocar el número de cantidad en el mercader se abre un pequeño campo de texto HTML justo encima,
// para escribir la cantidad exacta. En el celular abre el teclado numérico. Enter o tocar fuera confirma; Esc cancela.
// Mientras se tipea, cada tecla avisa el número nuevo (alCambiar) para que el precio total se actualice en vivo.

let abierto = null;

export function cerrarNumero(confirmar) { if (abierto) abierto(confirmar); }

// x, y, w, h: rectángulo en coordenadas del juego (800x600). valor: número inicial. listo(n) recibe el número tipeado (o null si se canceló).
// alCambiar(n) (opcional) se llama en cada tecla con el número que hay escrito en ese momento.
export function editarNumero(game, x, y, w, h, valor, listo, alCambiar) {
  cerrarNumero(false);
  const r = game.canvas.getBoundingClientRect(), sx = r.width / 800, sy = r.height / 600;
  const inp = document.createElement('input');
  inp.type = 'text'; inp.inputMode = 'numeric'; inp.pattern = '[0-9]*'; inp.maxLength = 3; inp.value = String(valor);
  inp.setAttribute('autocomplete', 'off');
  Object.assign(inp.style, {
    position: 'fixed', left: (r.left + x * sx) + 'px', top: (r.top + y * sy) + 'px', width: (w * sx) + 'px', height: (h * sy) + 'px',
    boxSizing: 'border-box', zIndex: 40, textAlign: 'center', padding: '0', margin: '0',
    font: '600 ' + Math.max(16, Math.round(14 * sy)) + 'px system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif',   // 16 px mínimo: así el iPhone no hace zoom
    background: '#0d0d13', color: '#ffffff', border: '2px solid #b0c8e8', outline: 'none', borderRadius: '0',
    WebkitUserSelect: 'text', userSelect: 'text'
  });
  let hecho = false;
  const fin = ok => {
    if (hecho) return; hecho = true; abierto = null;
    const n = parseInt(inp.value, 10);
    inp.remove();
    listo(ok && !isNaN(n) ? n : null);
  };
  abierto = fin;
  inp.addEventListener('input', () => {
    inp.value = inp.value.replace(/[^0-9]/g, '');
    const n = parseInt(inp.value, 10);
    if (alCambiar && !hecho && !isNaN(n)) alCambiar(n);
  });
  inp.addEventListener('keydown', e => {
    e.stopPropagation();   // que las teclas no muevan al personaje ni cierren el panel
    if (e.key === 'Enter') { e.preventDefault(); fin(true); }
    else if (e.key === 'Escape') { e.preventDefault(); fin(false); }
  });
  inp.addEventListener('keyup', e => e.stopPropagation());
  inp.addEventListener('blur', () => fin(true));
  document.body.appendChild(inp);
  inp.focus(); inp.select();
}
