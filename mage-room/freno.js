'use strict';
// Va primero: con el Menú abierto ninguna tecla llega al juego (solo Esc, que lo cierra)
addEventListener('keydown', e => { const M = document.getElementById('menuJ'); if (M && !M.hidden && e.key !== 'Escape' && !(e.shiftKey && e.key.toLowerCase() === 'h')) e.stopImmediatePropagation(); }, true);
