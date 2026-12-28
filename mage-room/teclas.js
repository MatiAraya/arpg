'use strict';
// Teclas a elección: habilidades 1 a 4, poción, ulti y voltereta. WASD, E, P y Esc quedan fijas.
// Internamente el juego sigue usando las teclas de siempre; canon() traduce lo que se pulsa.
const ACCIONES = [['a1', 'Habilidad 1', '1'], ['a2', 'Habilidad 2', '2'], ['a3', 'Habilidad 3', '3'], ['a4', 'Habilidad 4', '4'], ['pocion', 'Poción', 'q'], ['ulti', 'Ulti', 'r'], ['vol', 'Voltereta', ' ']];
const FIJAS = ['w', 'a', 's', 'd', 'e', 'f', 'p', 'c', 'escape', 'enter', 'tab', 'shift', 'control', 'alt', 'meta'];
let TECLAS = Object.fromEntries(ACCIONES.map(([id, , d]) => [id, d]));
try { Object.assign(TECLAS, JSON.parse(localStorage.getItem('salaMagosTeclas') || '{}')); } catch { }
const guardarTeclas = () => { try { localStorage.setItem('salaMagosTeclas', JSON.stringify(TECLAS)); } catch { } };
function canon(k) {
  for (const [id, , d] of ACCIONES) if (TECLAS[id] === k) return d;
  for (const [id, , d] of ACCIONES) if (d === k && TECLAS[id] !== d) return '';
  return k;
}
const nombreTecla = id => { const t = TECLAS[id]; return t === ' ' ? 'Espacio' : t.length === 1 ? t.toUpperCase() : t[0].toUpperCase() + t.slice(1); };
(() => {
  let esperando = null;
  const caja = () => document.getElementById('teclasCfg');
  const pintar = () => { const c = caja(); if (!c) return; c.innerHTML = ACCIONES.map(([id, n]) => `<div class="tk"><span>${n}</span><button data-tk="${id}"${esperando === id ? ' class="on"' : ''}>${esperando === id ? 'Pulsar tecla' : nombreTecla(id)}</button></div>`).join('') + '<button class="suave" data-tk="reset">Teclas de siempre</button>'; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-tk]'); if (!b) return; const id = b.dataset.tk; if (id === 'reset') { for (const [i, , d] of ACCIONES) TECLAS[i] = d; guardarTeclas(); esperando = null; } else esperando = esperando === id ? null : id; pintar(); });
  addEventListener('keydown', e => {
    if (!esperando) return; e.preventDefault(); e.stopImmediatePropagation(); const k = e.key.toLowerCase();
    if (k === 'escape') { esperando = null; pintar(); return; }
    if (FIJAS.includes(k) || k.length > 1 && k !== ' ') return;
    const otro = ACCIONES.find(([i]) => i !== esperando && TECLAS[i] === k); if (otro) TECLAS[otro[0]] = TECLAS[esperando];
    TECLAS[esperando] = k; guardarTeclas(); esperando = null; pintar();
  }, true);
  addEventListener('load', pintar); setInterval(() => { if (caja() && !caja().children.length) pintar(); }, 500);
})();
