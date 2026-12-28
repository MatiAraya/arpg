/* Audio de la Sala de magos. Un solo archivo: no depende de nada más que de los globales del juego
   (HACER, ulti, mago, RUN, empezado). Sonidos CC0 de opengameart.org (ver LEEME.md). */
(() => {
  'use strict';
  const RUTA = 'audio/', CLAVE = 'salaMagosAudio';
  // forma -> [archivo, volumen, tono]. Las rápidas van más suaves y agudas para no cansar; las grandes, más graves.
  const SONIDOS = {
    rebote: ['hielo-2', .5, 1.4], cubo: ['hielo-3', .75, .85], fresco: ['hielo', .55, 1.3], tiempo: ['hielo-3', .9, .65],
    chispa: ['fuego-3', .4, 1.3], tiro: ['fuego-4', .65, .85], racha: ['fuego-4', .55, 1.15], flash: ['fuego-2', .85, .7],
    ola: ['tierra', .7, .9], arena: ['tierra-4', .65, .7], piedra: ['tierra-2', .7, .8], iman: ['tierra', .85, .75],
    lanza: ['hielo-2', .55, 1.15], esquirlas: ['hielo-2', .5, 1.3], cono: ['hielo', .7, 1], paredes: ['hielo', .7, .9],
    zona: ['hielo-3', .7, 1], copia: ['hielo-2', .65, .85], estrella: ['hielo-3', .75, .9], bloque: ['hielo-3', .9, .75], quiebre: ['hielo', .85, .8],
    orbe: ['fuego-1', .55, 1], rafaga: ['fuego-3', .45, 1.1], arco: ['fuego-2', .65, 1], cruz: ['fuego-2', .65, .9],
    estela: ['fuego-4', .45, 1.1], carga: ['fuego-4', .6, 1], alfombra: ['fuego-4', .5, .9], meteoros: ['fuego-2', .8, .75], bola: ['fuego-2', .8, .8],
    puas: ['tierra-3', .6, 1.1], latigo: ['tierra-4', .6, 1.1], muro: ['tierra-2', .75, 1], roca: ['tierra-3', .75, .85],
    salto: ['tierra', .75, 1], tunel: ['tierra-4', .65, .8], erupcion: ['tierra', .9, .85], grieta: ['tierra-2', .9, .8]
  };
  const PORELEMENTO = { hielo: ['hielo', .7, 1], fuego: ['fuego-2', .7, 1], tierra: ['tierra', .7, 1] };
  const ULTI = { hielo: ['hielo-3', 1, .7], fuego: ['fuego-2', 1, .65], tierra: ['tierra-2', 1, .65] };
  // Sucesos del juego -> [archivo, volumen, tono, espera mínima en segundos, siempre suena]
  const SUCESOS = {
    jefeEntra: ['jefe-entra', .9, 1, 2, true], jefeGolpe: ['jefe-golpe', .7, 1, .3], jefeCae: ['jefe-cae', .9, 1, 2, true], miniEntra: ['mini-entra', .6, 1, 2, true],
    victoria: ['victoria', .8, 1, 3, true], derrota: ['derrota', .7, 1, 3, true], nivel: ['nivel', .6, 1, 2, true],
    dano: ['dano', .65, 1, .25], pocion: ['pocion', .8, 1, .3, true], moneda: ['moneda', .3, 1, .18], monedas: ['monedas', .7, 1, .3],
    pagina: ['pagina', .7, 1, .1], ventana: ['ventana', .6, 1, .1], buho: ['buho', .6, 1, 1.5]
  };
  const VOL_PISTA = { pueblo: 1, rift: .6, boss: .9 };
  const MAX_VOCES = 6, ESPERA_MIN = .07; // tope de sonidos a la vez y separación mínima entre dos iguales

  let cfg = { musica: .6, efectos: .8, silencio: false };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(CLAVE))); } catch { }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(cfg)); } catch { } };

  let ctx = null, gMusica = null, gEfectos = null, musica = null, gPista = null, pista = null, cambio = 0, voces = [], ultimo = {};
  const buffers = {}, cargando = {};
  const dbg = window.AUDIO_DEBUG = { sonados: 0, descartados: 0, cuales: {}, musica: 'no', ctx: 'no' };

  function iniciar() {
    if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); gMusica = ctx.createGain(); gEfectos = ctx.createGain(); gMusica.connect(ctx.destination); gEfectos.connect(ctx.destination); volumenes();
    iniciarMusica(); precargar(); dbg.ctx = ctx.state;
  }
  function volumenes() { if (!ctx) return; const m = cfg.silencio ? 0 : 1; gMusica.gain.value = cfg.musica * .7 * m; gEfectos.gain.value = cfg.efectos * m; }
  function cargar(n) {
    if (buffers[n]) return Promise.resolve(buffers[n]); if (cargando[n]) return cargando[n];
    return cargando[n] = fetch(RUTA + n + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => buffers[n] = b).catch(() => null);
  }
  function precargar() { const s = new Set(); for (const k in SONIDOS) s.add(SONIDOS[k][0]); for (const k in PORELEMENTO) s.add(PORELEMENTO[k][0]); for (const k in ULTI) s.add(ULTI[k][0]); for (const k in SUCESOS) s.add(SUCESOS[k][0]); s.forEach(cargar); }

  function sonar([n, vol, tono, espera = ESPERA_MIN, fijo = false]) {
    if (!ctx || cfg.silencio || ctx.state !== 'running') return; const b = buffers[n]; if (!b) return;
    const t = ctx.currentTime; voces = voces.filter(v => v.fin > t);
    if (t - (ultimo[n] ?? -9) < espera) { dbg.descartados++; return; }
    if (!fijo && voces.length >= MAX_VOCES) { // si hay mucho ruido, solo entran los más fuertes que el más suave que suena
      const suave = voces.reduce((a, v) => v.vol < a.vol ? v : a); if (vol <= suave.vol) { dbg.descartados++; return; } try { suave.g.gain.setTargetAtTime(0, t, .03); suave.src.stop(t + .15); } catch { } voces.splice(voces.indexOf(suave), 1);
    }
    const src = ctx.createBufferSource(), g = ctx.createGain(), p = tono * (fijo ? 1 : 1 + (Math.random() - .5) * .12);
    src.buffer = b; src.playbackRate.value = p; g.gain.value = vol * (.92 + Math.random() * .16); src.connect(g); g.connect(gEfectos); src.start(t);
    ultimo[n] = t; if (!fijo) voces.push({ src, g, vol, fin: t + b.duration / p }); dbg.sonados++; dbg.cuales[n] = (dbg.cuales[n] || 0) + 1;
  }

  // ----- Enganche a las habilidades: se envuelve cada HACER[forma], sin tocar el código del juego -----
  function enganchar() {
    if (typeof HACER === 'undefined' || HACER.__audio) return; HACER.__audio = true;
    for (const f of Object.keys(HACER)) { const orig = HACER[f]; if (typeof orig !== 'function') continue;
      HACER[f] = function (c) { try { sonar((typeof casa0 !== 'undefined' && c?.el !== casa0[f] ? PORELEMENTO[c?.el] : null) ?? SONIDOS[f] ?? PORELEMENTO[c?.el] ?? PORELEMENTO[mago]); } catch { } return orig.apply(this, arguments); }; }
    if (typeof ulti === 'function') { const u = ulti; window.ulti = function () { const antes = typeof M !== 'undefined' ? M.ultis : 0; const r = u.apply(this, arguments); try { if (typeof M !== 'undefined' && M.ultis > antes) sonar(ULTI[mago] ?? ULTI.fuego); } catch { } return r; }; }
  }

  // ----- Sucesos: se envuelven funciones globales del juego y se compara el antes y el después -----
  const suceso = (k, espera = 0) => { const f = () => { if (SUCESOS[k]) sonar(SUCESOS[k]); }; espera ? setTimeout(f, espera * 1000) : f(); };
  // antes(args) devuelve un dato; despues(dato, args, resultado) decide si suena
  function envolver(nombre, antes, despues) {
    const orig = window[nombre]; if (typeof orig !== 'function') { dbg.faltan.push(nombre); return; }
    window[nombre] = function (...a) { let d; try { d = antes(a); } catch { } const r = orig.apply(this, a); try { despues(d, a, r); } catch { } return r; };
  }
  dbg.faltan = [];
  function engancharSucesos() {
    envolver('herir', () => P.hp, hp => { if (P.hp < hp) suceso('dano'); });
    envolver('tomarPocion', () => RUN?.pociones, n => { if (RUN && RUN.pociones < n) suceso('pocion'); });
    envolver('ganarXp', () => infoNivel().n, n => { if (infoNivel().n > n) suceso('nivel'); });
    envolver('ganarMonedas', () => 0, () => suceso('moneda'));
    envolver('abrirCofre', () => PARTIDA.monedas, (m, a, r) => { if (!r) return; if (PARTIDA.monedas < m) suceso('monedas'); suceso('pagina', .25); });
    envolver('entrarSala', () => 0, () => { if (RUN && RUN.sala > salasRun()) suceso('jefeEntra', .3); });
    envolver('soltarHorda', () => E.length, n => { if (E.slice(n).some(e => e.d.jefe)) suceso('miniEntra'); });
    envolver('resolverAviso', () => 0, (d, [a]) => { if (a.de?.d?.solo && (a.k === 'circulo' || a.k === 'cono') && a.dano) suceso('jefeGolpe'); });
    envolver('vencer', () => 0, () => suceso('jefeCae'));
    envolver('cerrarRun', () => !!RUN && !RUN.cerrada, (abierta, [fin]) => { if (!abierta) return; if (fin === 'completó') suceso('victoria', 1.4); else if (fin === 'cayó') suceso('derrota', .4); });
    // Ventanas: suenan al aparecer, sin importar qué tecla o botón las abrió
    const mirar = (id, alAbrir) => { const n = document.getElementById(id); if (!n) { dbg.faltan.push('#' + id); return; } let oculta = n.hidden; new MutationObserver(() => { if (n.hidden === oculta) return; oculta = n.hidden; if (!oculta) alAbrir(n); }).observe(n, { attributes: true, attributeFilter: ['hidden'] }); };
    mirar('libro', n => { suceso(n.querySelector('.menuB') ? 'buho' : 'pagina'); }); mirar('pmago', () => suceso('ventana')); mirar('menuJ', () => suceso('ventana'));
    document.getElementById('libro')?.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'cobra' || b.dataset.a === 'moneda') suceso('monedas'); else if (!['cierra', 'pedir', 'serie'].includes(b.dataset.a)) suceso('pagina'); }, true);
  }
  engancharSucesos();

  // ----- Música: pueblo, rift o boss según dónde esté el mago. Un solo reproductor, que baja, cambia de pista y sube -----
  function iniciarMusica() {
    if (musica || !ctx) return; musica = new Audio(RUTA + 'pueblo.mp3'); musica.loop = true; pista = 'pueblo';
    const s = ctx.createMediaElementSource(musica); gPista = ctx.createGain(); gPista.gain.value = 0; s.connect(gPista); gPista.connect(gMusica);
    musica.play().catch(() => { }); // dentro del toque: el iPhone lo exige para poder seguir sonando después
  }
  function queSuena() {
    if (cfg.silencio || document.hidden || typeof empezado === 'undefined' || !empezado) return null;
    if (RUN) return RUN.cerrada ? null : RUN.sala > salasRun() ? 'boss' : 'rift';
    return grupo === 'campamento' ? 'pueblo' : GRUPOS[grupo]?.solo ? 'boss' : 'rift';
  }
  function tic() {
    enganchar(); if (!ctx || !musica) return; dbg.ctx = ctx.state; const q = ctx.state === 'running' ? queSuena() : null, t = ctx.currentTime;
    if (cambio > Date.now()) return;
    const bajar = () => { gPista.gain.cancelScheduledValues(t); gPista.gain.setTargetAtTime(0, t, .25); cambio = Date.now() + 900; dbg.musica = 'bajando'; };
    if (q !== pista && !musica.paused && gPista.gain.value > .02) return bajar();
    if (!q) { if (!musica.paused) musica.pause(); dbg.musica = 'detenida'; return; }
    if (q !== pista) { pista = q; musica.src = RUTA + q + '.mp3'; }
    if (musica.paused) musica.play().catch(() => { });
    gPista.gain.setTargetAtTime(VOL_PISTA[q], t, .7); dbg.musica = q;
  }
  // El audio parte con el primer toque o tecla (los navegadores lo exigen) y se pausa al cambiar de pestaña.
  const despertar = () => { iniciar(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, despertar, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { ctx.suspend().catch(() => { }); musica?.pause(); } else ctx.resume().catch(() => { }); });
  setInterval(tic, 250);

  // ----- Controles en el Menú: música, efectos y silencio, que se recuerdan -----
  const css = document.createElement('style'); css.textContent = `#audioMenu{margin-top:6px;padding-top:12px;border-top:1px solid #6b4a28;text-align:left;color:#cfc6b2;font-size:15px}
#audioMenu h2{margin:0 0 8px;font:600 16px Cinzel,serif;color:#f0d48a;letter-spacing:.05em}#audioMenu label{display:flex;align-items:center;gap:10px;margin:6px 0}
#audioMenu label span{width:70px}#audioMenu input[type=range]{flex:1;accent-color:#e0b04a}#audioMenu .sil{justify-content:flex-start}`; document.head.appendChild(css);
  function pintarMenu(sec) {
    if (sec.querySelector('#audioMenu')) return; const d = document.createElement('div'); d.id = 'audioMenu';
    d.innerHTML = `<h2>Sonido</h2><label><span>Música</span><input type="range" min="0" max="1" step=".05" id="aM"></label><label><span>Efectos</span><input type="range" min="0" max="1" step=".05" id="aE"></label><label class="sil"><input type="checkbox" id="aS"><span style="width:auto">Silencio</span></label>`;
    sec.appendChild(d); const m = d.querySelector('#aM'), e = d.querySelector('#aE'), s = d.querySelector('#aS'); m.value = cfg.musica; e.value = cfg.efectos; s.checked = cfg.silencio;
    m.oninput = () => { cfg.musica = +m.value; volumenes(); guardar(); }; e.oninput = () => { cfg.efectos = +e.value; volumenes(); guardar(); };
    e.onchange = () => sonar(PORELEMENTO.hielo); s.onchange = () => { cfg.silencio = s.checked; volumenes(); guardar(); };
  }
  const iniMenu = () => { const M = document.getElementById('menuJ'); if (!M) return setTimeout(iniMenu, 300); new MutationObserver(() => { const s = M.querySelector('section'); if (s) pintarMenu(s); }).observe(M, { childList: true, subtree: true }); };
  iniMenu();
})();
