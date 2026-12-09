// ===== Controles táctiles (celular y tablet) =====
// Se activan solos en pantallas táctiles (o con ?touch=1 en la dirección, para probar en el computador).
// Disposición: joystick abajo a la izquierda, botón grande de ataque abajo a la derecha con las habilidades
// en arco alrededor, pociones encima, y un menú de iconos al costado izquierdo (sobre el joystick).
// Los botones "aprietan" las mismas teclas que en el computador, así que el juego funciona igual para las 3 clases.

const params = new URLSearchParams(location.search);
const ON = params.get('touch') === '1' || (params.get('touch') !== '0' && window.matchMedia && matchMedia('(pointer: coarse)').matches);

export const T = { on: ON, attack: false, attackTap: false };

const KEYCODE = { W: 87, A: 65, S: 83, D: 68, E: 69, Q: 81, R: 82, M: 77, T: 84, I: 73, J: 74, SPACE: 32, ENTER: 13, ESC: 27, ONE: 49, TWO: 50, THREE: 51, FOUR: 52, FIVE: 53, SIX: 54 };
const KEYNAME = { SPACE: ' ', ENTER: 'Enter', ESC: 'Escape', ONE: '1', TWO: '2', THREE: '3', FOUR: '4', FIVE: '5', SIX: '6' };

function keyEvent(type, k) {
  const ev = new KeyboardEvent(type, { key: KEYNAME[k] || k.toLowerCase(), bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'keyCode', { get: () => KEYCODE[k] });   // Phaser lee keyCode, que no se puede poner al crear el evento
  Object.defineProperty(ev, 'which', { get: () => KEYCODE[k] });
  window.dispatchEvent(ev);
}
const held = new Set();
export function keyDown(k) { if (!held.has(k)) { held.add(k); keyEvent('keydown', k); } }
export function keyUp(k) { if (held.has(k)) { held.delete(k); keyEvent('keyup', k); } }
export function press(k) { keyEvent('keydown', k); setTimeout(() => keyEvent('keyup', k), 70); }
function releaseAll() { [...held].forEach(keyUp); T.attack = false; }

const escena = () => {
  const g = window.__game;
  if (!g) return null;
  return ['Dungeon', 'Town', 'Create', 'Title'].map(k => g.scene.getScene(k)).find(s => s && s.sys.isActive()) || null;
};

// ---------- Construcción ----------
const CSS = `
#tc { position: fixed; inset: 0; pointer-events: none; z-index: 10; font-family: system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif; user-select: none; -webkit-user-select: none; }
#tc.oculto .juego { display: none; }
#tc .b { position: absolute; pointer-events: auto; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-direction: column;
  background: rgba(20,20,30,0.55); border: 2px solid rgba(160,160,190,0.55); color: #e8e8f0; text-align: center; line-height: 1.05; overflow: hidden;
  touch-action: none; -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
#tc .b.on { background: rgba(70,70,100,0.75); border-color: #ffd23a; }
#tc .b.vacio { opacity: 0.25; }
#tc .b .cd { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); height: 0; }
#tc .b .t { position: relative; font-size: 2.6vmin; }
#tc .b .n { position: relative; font-size: 2.2vmin; color: #aab; }
#tc #atk { width: 21vmin; height: 21vmin; right: calc(7vmin + env(safe-area-inset-right)); bottom: 6vmin; border-width: 3px; border-color: rgba(220,200,140,0.7); }
#tc #atk .t { font-size: 3.4vmin; }
#tc .sk { width: 11.5vmin; height: 11.5vmin; }
#tc .pot { width: 10vmin; height: 10vmin; }
#tc #pq { border-color: rgba(200,70,90,0.8); } #tc #pr { border-color: rgba(80,110,220,0.8); }
#tc #stick { position: absolute; pointer-events: auto; left: env(safe-area-inset-left); bottom: 0; width: 45vmin; height: 45vmin; touch-action: none; }
#tc #base { position: absolute; width: 24vmin; height: 24vmin; left: 7vmin; bottom: 7vmin; border-radius: 50%; background: rgba(20,20,30,0.35); border: 2px solid rgba(160,160,190,0.4); }
#tc #nub { position: absolute; width: 10vmin; height: 10vmin; left: 7vmin; top: 7vmin; border-radius: 50%; background: rgba(200,200,220,0.45); }
#tc #menu { position: absolute; left: calc(1.5vmin + env(safe-area-inset-left)); top: 3vmin; display: flex; flex-direction: column; gap: 1.2vmin; pointer-events: none; }
#tc #menu .b { position: relative; width: 8vmin; height: 8vmin; border-radius: 22%; }
#tc #menu .b .t { font-size: 2vmin; }
#aviso-app { position: fixed; left: 50%; bottom: 3vmin; transform: translateX(-50%); z-index: 15; width: min(520px, 70vw); padding: 10px 14px; background: rgba(21,21,29,0.95); border: 2px solid #c8b070; color: #e8e8f0; font: 13px/1.45 monospace; text-align: center; }
#aviso-app span { color: #8a8aa0; font-size: 11px; }
#girar { display: none; position: fixed; inset: 0; z-index: 20; background: #0b0b0f; color: #ddd; font: 18px/1.5 monospace; align-items: center; justify-content: center; text-align: center; padding: 24px; }
@media (orientation: portrait) { #girar.activo { display: flex; } }
`;

function boton(id, cls, texto, sub) {
  const b = document.createElement('div');
  b.className = 'b ' + (cls || '');
  if (id) b.id = id;
  b.innerHTML = '<div class="cd"></div><div class="t"></div><div class="n"></div>';
  b.querySelector('.t').textContent = texto || '';
  b.querySelector('.n').textContent = sub || '';
  return b;
}
// Botón que se aprieta: hace algo al tocarlo y se ilumina mientras el dedo está encima
function alTocar(b, fnDown, fnUp) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* nada */ } b.classList.add('on'); fnDown && fnDown(); });
  const fin = e => { b.classList.remove('on'); fnUp && fnUp(); };
  b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', fin);
}

export function iniciarTactil() {
  if (!T.on) return;
  document.documentElement.classList.add('tactil');
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const girar = document.createElement('div'); girar.id = 'girar'; girar.className = 'activo';
  girar.innerHTML = '<p>Gira el teléfono para jugar en horizontal.</p>';
  document.body.appendChild(girar);

  const root = document.createElement('div'); root.id = 'tc'; root.className = 'oculto';
  const juego = document.createElement('div'); juego.className = 'juego';
  root.appendChild(juego); document.body.appendChild(root);

  // ---- Joystick ----
  const stick = document.createElement('div'); stick.id = 'stick';
  const base = document.createElement('div'); base.id = 'base';
  const nub = document.createElement('div'); nub.id = 'nub';
  base.appendChild(nub); stick.appendChild(base); juego.appendChild(stick);
  let stickId = null;
  const mover = e => {
    const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let x = e.clientX - cx, y = e.clientY - cy;
    const d = Math.hypot(x, y);
    if (d > R) { x *= R / d; y *= R / d; }
    nub.style.transform = `translate(${x}px, ${y}px)`;
    const want = new Set();
    if (d > R * 0.28) {   // 8 direcciones, igual que con WASD
      const s = Math.round(Math.atan2(y, x) / (Math.PI / 4));   // -4..4
      const dirs = { 0: 'D', 1: 'SD', 2: 'S', 3: 'SA', 4: 'A', '-4': 'A', '-3': 'WA', '-2': 'W', '-1': 'WD' };
      dirs[s].split('').forEach(k => want.add(k));
    }
    ['W', 'A', 'S', 'D'].forEach(k => want.has(k) ? keyDown(k) : keyUp(k));
  };
  const soltar = () => { stickId = null; nub.style.transform = ''; ['W', 'A', 'S', 'D'].forEach(keyUp); };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (_) { /* nada */ } mover(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) mover(e); });
  stick.addEventListener('pointerup', e => { if (e.pointerId === stickId) soltar(); });
  stick.addEventListener('pointercancel', soltar);

  // ---- Ataque y habilidades en arco ----
  const atk = boton('atk', '', 'Atacar');
  alTocar(atk, () => {
    const s = escena();
    if (s && s.sys.settings.key === 'Dungeon' && !s.over) { T.attack = true; T.attackTap = true; }
    else press('E');   // en el pueblo (o tras caer) el botón grande sirve para hablar / continuar
  }, () => { T.attack = false; });
  juego.appendChild(atk);

  const SK_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];
  const skills = SK_KEYS.map((k, i) => { const b = boton(null, 'sk', '', String(i + 1)); alTocar(b, () => press(k)); juego.appendChild(b); return b; });
  const esq = boton(null, 'sk', 'Esquiva'); alTocar(esq, () => press('SPACE')); juego.appendChild(esq);
  const usar = boton(null, 'sk', 'Usar', 'E'); alTocar(usar, () => press('E')); juego.appendChild(usar);
  const pq = boton('pq', 'pot', 'Vida', '0'); alTocar(pq, () => press('Q')); juego.appendChild(pq);
  const pr = boton('pr', 'pot', 'Maná', '0'); alTocar(pr, () => press('R')); juego.appendChild(pr);

  // Ubicación en arco alrededor del botón de ataque (en unidades vmin desde la esquina inferior derecha)
  const colocar = (b, ang, rad, tam) => {
    const cx = 7 + 10.5, cy = 6 + 10.5;   // centro del botón de ataque
    const x = cx - Math.cos(ang) * rad - tam / 2, y = cy + Math.sin(ang) * rad - tam / 2;
    b.style.right = `calc(${x}vmin + env(safe-area-inset-right))`; b.style.bottom = y + 'vmin';
  };
  const grados = a => a * Math.PI / 180;   // 0° = derecha, 90° = arriba, 180° = izquierda
  [173, 140, 107, 74].forEach((a, i) => colocar(skills[i], grados(a), 21, 11.5));   // habilidades 1 a 4 pegadas al ataque
  [168, 195].forEach((a, i) => colocar(skills[4 + i], grados(a), 35, 11.5));          // 5 y 6, más afuera
  colocar(esq, grados(208), 21, 11.5);
  colocar(usar, grados(143), 36, 11.5);
  colocar(pq, grados(125), 35, 10);
  colocar(pr, grados(100), 35, 10);

  // ---- Menú al costado ----
  const menu = document.createElement('div'); menu.id = 'menu';
  [['Equipo', 'I'], ['Misión', 'J'], ['Mapa', 'M'], ['Pueblo', 'T'], ['Menú', 'ESC']].forEach(([t, k]) => {
    const b = boton(null, '', t); alTocar(b, () => press(k)); menu.appendChild(b);
    if (k === 'M' || k === 'T') b.dataset.solo = 'Dungeon';
  });
  const el = document.documentElement;
  if (el.requestFullscreen || el.webkitRequestFullscreen) {
    const fs = boton(null, '', '⛶'); fs.querySelector('.t').style.fontSize = '4vmin';
    alTocar(fs, () => { if (document.fullscreenElement) document.exitFullscreen(); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => {}); });
    menu.appendChild(fs);
  }
  juego.appendChild(menu);

  // ---- Pantalla completa ----
  // Android: el primer toque pide pantalla completa (sin barra del navegador).
  // iPhone no lo permite en el navegador: se muestra cómo instalarlo como app (sin barra).
  const instalado = window.navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (!instalado) {
    const pedirFs = () => { if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
    document.addEventListener('pointerup', pedirFs, { once: true });
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let visto = false; try { visto = localStorage.getItem('arpg_aviso_app') === '1'; } catch (e) { /* nada */ }
    if (ios && !visto) {
      const av = document.createElement('div'); av.id = 'aviso-app';
      av.innerHTML = '<b>Para jugar en pantalla completa</b><br>Toca <b>Compartir</b> (el cuadro con la flecha) → <b>Agregar a pantalla de inicio</b>, y abre el juego desde ese ícono.<br><span>Tocar para cerrar</span>';
      av.onclick = () => { av.remove(); try { localStorage.setItem('arpg_aviso_app', '1'); } catch (e) { /* nada */ } };
      document.body.appendChild(av);
      setInterval(() => { const s = escena(); av.style.display = s && s.sys.settings.key === 'Title' && !document.getElementById('login') ? '' : 'none'; }, 300);
    }
  }

  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  // ---- Refresco: muestra los controles según la escena, y las recargas de habilidades ----
  setInterval(() => {
    const s = escena(), key = s && s.sys.settings.key, enJuego = key === 'Dungeon' || key === 'Town';
    root.classList.toggle('oculto', !enJuego);
    if (!enJuego) { releaseAll(); return; }
    const panel = (s.panel && s.panel.open) || (s.svc && s.svc.open);
    [stick, atk, esq, usar, pq, pr, ...skills].forEach(b => b.style.visibility = panel ? 'hidden' : '');   // con una ventana abierta solo queda el menú
    menu.querySelectorAll('[data-solo]').forEach(b => b.style.display = b.dataset.solo === key ? '' : 'none');
    const info = s.touchInfo ? s.touchInfo() : null;
    atk.querySelector('.t').textContent = key === 'Dungeon' ? (s.over ? 'Seguir' : 'Atacar') : (s.dialog ? 'Seguir' : s.cerca === 'portal' ? 'Entrar' : 'Hablar');
    skills.forEach((b, i) => {
      const it = info && info.skills[i];
      b.style.display = it ? '' : 'none';
      if (!it) return;
      b.querySelector('.t').textContent = it.label;
      b.querySelector('.cd').style.height = Math.round(it.cd * 100) + '%';
      b.classList.toggle('vacio', !!it.sinMana);
    });
    esq.style.display = key === 'Dungeon' ? '' : 'none';
    esq.querySelector('.cd').style.height = info ? Math.round(info.dodge * 100) + '%' : '0';
    usar.style.display = key === 'Dungeon' ? '' : 'none';
    const c = s.char;
    if (c) {
      pq.querySelector('.n').textContent = c.pociones; pq.classList.toggle('vacio', !c.pociones);
      pr.querySelector('.n').textContent = c.pocionesMana; pr.classList.toggle('vacio', !c.pocionesMana);
      pr.style.display = c.clase === 'guerrero' ? 'none' : '';
    }
  }, 120);
}

// Nombre del personaje en celular: no hay teclado físico, se usa el del sistema
export function pedirTexto(titulo, actual) {
  const r = window.prompt(titulo, actual || '');
  return r === null ? null : r;
}
