// ===== Pantalla del jugador (tecla I): equipo, estadísticas y mochila =====
import { TIER_TXT, textoProp } from '../data/equipo.js';
import { ARROW, elixirDe, CLASSES, xpToNext, statsOf, levelDmgFor, defReduction, rmReduction, barraDe, skillPower, skillCost, skillCd, skillNivel, SKILL_NIVELES, SKILL_NIVEL_MAX, PASIVAS, PASIVA_MEJORAS, pasivaNivel } from '../config.js';
import { ITEMS, SLOTS_TODOS, ACCES, SLOT_NOMBRE, invSize, makeItemIcons, rarezaDe } from '../data/items.js';
import { equipFromInv, unequip, puedeUsar, takeItem, countItem } from '../inventory.js';
import { CLASS_SPRITE, charSprite } from '../art.js';
import { persist } from '../save.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', D = 60;

export default class PlayerPanel {
  // onChange: se llama cuando cambia el equipo (para recalcular vida y daño en la escena)
  constructor(scene, char, onChange) {
    this.scene = scene; this.char = char; this.onChange = onChange || (() => {});
    this.open = false; this.items = [];
    makeItemIcons(scene);
    scene.input.keyboard.on('keydown-I', () => this.toggle());
    scene.input.keyboard.on('keydown-ESC', () => { if (this.open) { this.close(); scene.escGate = scene.time.now + 250; } });   // el Esc que cierra la ventana no debe contar también para salir al título
  }

  toggle() { this.open ? this.close() : this.show(); }
  close() { this.open = false; this.clear(); }
  clear() { this.items.forEach(o => o.destroy()); this.items = []; }
  add(o) { o.setScrollFactor(0); this.items.push(o); return o; }
  txt(x, y, s, size, color, extra) {
    return this.add(this.scene.add.text(x, y, s, Object.assign({ fontFamily: FONT, fontSize: size + 'px', color }, extra)).setDepth(D + 2));
  }

  show() { if (this.canOpen && !this.canOpen()) return; this.open = true; this.msg = null; this.eligiendo = false; this.render(); }

  icon(it, x, y, size) {
    const s = this.scene;
    const img = it.icon.dng ? s.add.image(x, y, 'dng', it.icon.dng) : s.add.image(x, y, it.icon.tex);
    if (it.icon.tint) img.setTint(it.icon.tint);
    img.setScale(Math.min(size / img.width, size / img.height)).setDepth(D + 3);
    return this.add(img);
  }

  render() {
    this.clear();
    const s = this.scene, c = this.char, C = CLASSES[c.clase];
    // Fondo y marco (el fondo bloquea los clics hacia el juego)
    this.add(s.add.rectangle(400, 300, 800, 600, 0x000000, 0.65).setDepth(D).setInteractive());
    this.add(s.add.rectangle(400, 300, 740, 548, 0x14141c, 0.97).setStrokeStyle(2, 0x77779a).setDepth(D + 1));
    this.add(charSprite(s, 78, 62, CLASS_SPRITE[c.clase], 1.1)).setDepth(D + 2);   // retrato junto al nombre
    this.txt(104, 40, c.nombre + '  ·  ' + C.nombre + '  ·  Nivel ' + c.nivel, 18, '#e8e8f0');
    this.txt(700, 44, '[I] o [Esc] para cerrar', 11, '#888899').setOrigin(1, 0);
    const xb = this.add(s.add.rectangle(740, 52, 28, 24, 0x3a2a2a).setStrokeStyle(2, 0xaa6666).setDepth(D + 3).setInteractive({ useHandCursor: true }));
    this.txt(740, 52, 'X', 14, '#ffbbbb').setOrigin(0.5).setDepth(D + 4);
    xb.on('pointerdown', () => this.close());

    // ---- Equipo ----
    this.txt(60, 78, 'EQUIPO', 13, '#c8b070');
    const pos = { casco: [220, 112], armadura: [220, 202], perneras: [220, 292], arma: [130, 202], amuleto: [310, 112], anillo: [310, 202] };   // como en Tibia: cada pieza en su lugar
    SLOTS_TODOS.forEach(sl => {
      const [x, y] = pos[sl], id = c.equipo[sl], it = ITEMS[id];
      if (ACCES.includes(sl) && !c.accesorios) {   // hasta que Bruno te cuente del tema, las ranuras de accesorios están cerradas
        const bq = this.add(s.add.rectangle(x, y, 58, 58, 0x181820).setStrokeStyle(2, 0x34344a).setDepth(D + 2));
        this.txt(x, y, 'cerrado', 10, '#55556a').setOrigin(0.5).setDepth(D + 3);
        this.txt(x, y + 36, SLOT_NOMBRE[sl], 11, '#55556a').setOrigin(0.5, 0);
        bq.setInteractive();
        bq.on('pointerover', () => this.info({ nombre: SLOT_NOMBRE[sl], bonus: {}, desc: 'Ranura cerrada. Bruno, el ayudante de herrero, te enseñará a usar accesorios cuando Gorm esté en el pueblo.' }, 'Bloqueada'));
        bq.on('pointerout', () => this.info(null));
        return;
      }
      const box = this.add(s.add.rectangle(x, y, 58, 58, 0x20202c).setStrokeStyle(2, it ? rarezaDe(id).hex : 0x44445a, it ? 0.8 : 1).setDepth(D + 2));
      this.txt(x, y + 36, SLOT_NOMBRE[sl], 11, '#9a9ab0').setOrigin(0.5, 0);
      if (it) this.icon(it, x, y, 44);
      box.setInteractive({ useHandCursor: !!it });
      box.on('pointerover', () => this.info(it, it ? 'Clic: quitar' : 'Vacío'));
      box.on('pointerout', () => this.info(null));
      box.on('pointerdown', () => { if (it && unequip(c, sl)) this.changed(); });
    });

    // ---- Estadísticas ----
    this.txt(410, 78, 'ESTADÍSTICAS', 13, '#c8b070');
    const need = xpToNext(c.nivel), st = statsOf(c);
    const ex = (v, base) => v + (v > base ? '  (+' + (v - base) + ' equipo)' : '');
    const main = st.poder;
    const arq = c.clase === 'arquero';   // arquero (14-dic): 4 números siempre (Vida, Maná, Daño de flecha, Guardia); el resto, solo si lo tienes
    const flecha = Math.round(ARROW.damage * levelDmgFor(c));
    const pcx = v => Math.round(v * 100) + ' %';
    const filasArq = [
      ['Vida', ex(st.hp, st.baseHp)],
      ['Maná', ex(st.mana, st.baseMana) + '  ·  regenera ' + st.manaRegen.toFixed(2).replace('.', ',') + ' por s'],
      ['Daño de flecha', flecha + '  ★'],
      ['Guardia', st.def + (st.def > st.baseDef ? '  (+' + (st.def - st.baseDef) + ' equipo)' : '') + '  (-' + Math.round(defReduction(c) * 100) + ' % daño)']
    ];
    if (st.robo) filasArq.push(['Robo de vida', pcx(st.robo)]);
    if (st.crit) filasArq.push(['Crítico', pcx(st.crit)]);
    if (st.cdr) filasArq.push(['Menos espera', pcx(st.cdr)]);
    if (st.resFuego) filasArq.push(['Res. fuego', pcx(st.resFuego)]);
    if (st.resHielo) filasArq.push(['Res. hielo', pcx(st.resHielo)]);
    if (elixirDe(c)) filasArq.push(['Elixir', 'activo · ' + Math.ceil(elixirDe(c).resta / 60000) + ' min']);
    filasArq.push(['Experiencia', c.xp + ' / ' + need]);
    const filas = arq ? filasArq : [
      ['Vida', ex(st.hp, st.baseHp)],
      c.clase === 'guerrero' ? ['Furia', 'máx 100 · 30 % del daño'] : ['Maná', ex(st.mana, st.baseMana)],
      ['Ataque', ex(st.atk, st.baseAtk) + (main === 'atk' ? '  ★' : '')],
      ['Armadura', ex(st.def, st.baseDef) + '  (-' + Math.round(defReduction(c) * 100) + ' % daño físico)'],
      ['Res. mágica', ex(st.rm, st.baseRm) + '  (-' + Math.round(rmReduction(c) * 100) + ' % daño mágico)'],
      ['Inteligencia', ex(st.int, st.baseInt) + (main === 'int' ? '  ★' : '')],
      ['Daño total', Math.round(levelDmgFor(c) * 100) + ' %' + (c.arma ? '' : '  (sin arma)')],
      ['Experiencia', c.xp + ' / ' + need]
    ];
    filas.forEach((f, i) => { this.txt(410, 100 + i * 17, f[0], 12, '#9a9ab0'); this.txt(520, 100 + i * 17, f[1], 12, '#e8e8f0'); });
    this.txt(410, 238, arq ? '★ = lo que pega tu flecha básica; tus habilidades salen de ese número' : '★ = estadística que potencia tu daño', 10, '#666677');
    // Propiedades del equipo (raros y épicos): solo las que tienes
    const pc = v => Math.round(v * 100) + ' %', extras = [];
    if (st.resFuego) extras.push('Res. fuego ' + pc(st.resFuego));
    if (st.resHielo) extras.push('Res. hielo ' + pc(st.resHielo));
    if (st.crit) extras.push('Crítico ' + pc(st.crit));
    if (st.pen) extras.push('Penetración ' + pc(st.pen));
    if (st.elemFuego) extras.push('Golpe fuego ' + pc(st.elemFuego));
    if (st.elemHielo) extras.push('Golpe hielo ' + pc(st.elemHielo));
    if (st.cdr) extras.push('Cooldown -' + pc(st.cdr));
    if (st.dr) extras.push('Daño recibido -' + pc(st.dr));
    if (extras.length && !arq) this.txt(410, 252, extras.join(' · '), 10, '#b8a8e0', { wordWrap: { width: 380 } });

    // ---- Habilidades: clic = pasarla a la siguiente tecla (si está ocupada, se intercambian) ----
    // Con el tomo de técnica abierto (this.eligiendo), el clic en una habilidad la sube de nivel en vez de cambiarla de tecla
    const eligiendo = !!this.eligiendo;
    this.txt(60, 350, eligiendo ? 'TOMO DE TÉCNICA: elige qué habilidad subir de nivel' : 'HABILIDADES  (clic para cambiar de tecla)', 12, eligiendo ? '#c8a8ff' : '#c8b070');
    const barra = barraDe(c), sks = C.skills.filter(k => c.aprendidas.includes(k.id));
    // (El refuerzo de nivel 5 ya no se elige: a nivel 5 el maestro enseña la segunda técnica. Quien ya había elegido uno lo conserva)
    const elegibles = C.skills.slice(0, 2).filter(k => c.aprendidas.includes(k.id));
    if (c.refuerzo) {
      const rk = C.skills.find(k => k.id === c.refuerzo);
      this.txt(60, 366, '★ Reforzada: ' + (rk ? rk.nombre : '') + ' · -25 % espera, +30 % poder', 11, '#ffd23a');
    }
    const yBase = c.refuerzo ? 24 : 0;
    if (!sks.length) this.txt(60, 372, 'Aún no aprendes ninguna.', 11, '#666677');
    sks.forEach((sk, i) => {
      const y = 380 + yBase + i * 30, tecla = barra.indexOf(sk.id) + 1, pw = Math.round(skillPower(c, sk.id) * 100);
      const nv = skillNivel(c, sk.id), subible = eligiendo && nv < SKILL_NIVEL_MAX;
      const box = this.add(s.add.rectangle(215, y + 2, 310, 26, 0x20202c).setStrokeStyle(2, subible ? 0x9a7ad8 : 0x7a7a98, eligiendo && !subible ? 0.4 : 1).setDepth(D + 2));
      this.txt(66, y - 8, 'Tecla ' + tecla + '  ' + (c.refuerzo === sk.id ? '★ ' : '') + sk.nombre + (pw < 100 ? ' (' + pw + ' %)' : ''), 12, '#e8e8f0');
      this.txt(290, y - 8, 'Nv ' + nv, 11, nv > 1 ? '#c8a8ff' : '#77778a').setOrigin(1, 0);
      this.txt(364, y - 8, (sk.rabia ? sk.rabia + ' furia' : skillCost(c, sk) + ' maná'), 11, sk.rabia ? '#ff9a6a' : '#88b8ff').setOrigin(1, 0);
      box.setInteractive({ useHandCursor: true });
      box.on('pointerover', () => { this.msg = null; this.info(this.infoHab(sk), eligiendo ? (subible ? 'Clic: subir a nivel ' + (nv + 1) : 'Ya está en el nivel máximo') : 'Clic: cambiar de tecla'); });
      box.on('pointerout', () => this.info(null));
      box.on('pointerdown', () => {
        if (eligiendo) return subible ? this.subirNivel(sk) : null;
        if (c.clase === 'arquero' && this.scene.scene.key === 'Dungeon') { this.msg = 'Solo puedes cambiar de habilidades en el pueblo.'; return this.changed(); }
        const from = barra.indexOf(sk.id), to = (from + 1) % barra.length, otro = barra[to];
        barra[to] = sk.id; if (from >= 0) barra[from] = otro; c.barra = barra;   // una habilidad que no estaba en la barra desplaza a la de esa tecla
        this.msg = sk.nombre + ' pasó a la tecla ' + (to + 1) + '.';
        this.changed();
      });
    });

    // ---- Pasivas (arquero): se ganan por nivel; clic para mejorarlas pagando oro y esencias ----
    const pas = PASIVAS[c.clase];
    if (pas) {
      this.txt(60, 436, 'PASIVAS  (clic: mejorar)', 12, '#c8b070');
      pas.forEach((p, i) => {
        const nv = pasivaNivel(c, p.id), x = 112 + i * 104, y = 462, mej = nv >= 1 && nv < 3 ? PASIVA_MEJORAS[nv - 1] : null;
        const puede = !!mej && c.nivel >= mej.nivel && c.oro >= mej.oro && countItem(c, 'esencia_rift') >= mej.esencia;
        const box = this.add(s.add.rectangle(x, y, 100, 26, 0x20202c).setStrokeStyle(2, nv ? (puede ? 0x9a7ad8 : 0x7a7a98) : 0x34344a).setDepth(D + 2));
        this.txt(x, y, nv ? p.nombre.replace('Regeneración de maná', 'Regen. maná') + ' ' + nv : 'Nv ' + p.gana, 10, nv ? '#e8e8f0' : '#666677').setOrigin(0.5);
        box.setInteractive({ useHandCursor: puede });
        box.on('pointerover', () => {
          this.msg = null;
          const act = nv ? p.fmt(p.valores[nv - 1]) : 'Se gana en el nivel ' + p.gana + '.';
          const sig = nv && nv < 3 ? 'Nivel ' + (nv + 1) + ': ' + p.fmt(p.valores[nv]) + '. Cuesta ' + mej.oro + ' oro, ' + mej.esencia + ' esencias del Rift y nivel ' + mej.nivel + '.' : nv ? 'Nivel máximo.' : '';
          this.info({ nombre: p.nombre + (nv ? '  ·  nivel ' + nv : ''), bonus: {}, desc: act + (sig ? '\n' + sig : '') }, puede ? 'Clic: mejorar' : null);
        });
        box.on('pointerout', () => this.info(null));
        box.on('pointerdown', () => {
          if (!puede) return;
          takeItem(c, 'esencia_rift', mej.esencia); c.oro -= mej.oro;
          c.pasivas = Object.assign({}, c.pasivas, { [p.id]: nv + 1 });
          this.msg = p.nombre + ' sube al nivel ' + (nv + 1) + '.';
          this.changed();
        });
      });
    }

    // ---- Mochila ----
    const NI = invSize(c), amp = NI > 20, cols = amp ? 6 : 5, dx = amp ? 47 : 56, bs = amp ? 44 : 48;   // ampliada (Tobías): 6 columnas para que quepa
    this.txt(410, 272, 'MOCHILA  (' + c.inventario.length + '/' + NI + ')', 13, '#c8b070');
    for (let i = 0; i < NI; i++) {
      const x = (amp ? 428 : 430) + (i % cols) * dx, y = 316 + Math.floor(i / cols) * 52, e = c.inventario[i], it = e && ITEMS[e.id];
      const box = this.add(s.add.rectangle(x, y, bs, bs, 0x20202c).setStrokeStyle(2, it ? rarezaDe(e.id).hex : 0x34344a, it ? 0.7 : 1).setDepth(D + 2));
      if (!it) continue;
      this.icon(it, x, y, 38);
      if (e.n > 1) this.txt(x + 22, y + 12, String(e.n), 11, '#fff', { stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0);
      const usable = it.slot && puedeUsar(c, e.id), legible = (it.ensena || it.mejora) && (!it.clase || it.clase === c.clase);
      box.setInteractive({ useHandCursor: !!(usable || legible) });
      box.on('pointerover', () => { this.msg = null; this.info(it, it.slot ? (usable ? 'Clic: equipar' : ACCES.includes(it.slot) && !c.accesorios ? 'Aún no sabes usar accesorios' : 'No es de tu clase') : legible ? 'Clic: leer' : null); });
      box.on('pointerout', () => this.info(null));
      box.on('pointerdown', () => { if (usable && equipFromInv(c, i)) this.changed(); else if (legible) this.leer(i); });
    }
    // Oro, bajo la mochila
    this.add(s.add.rectangle(542, 540, 276, 28, 0x1c1c28).setStrokeStyle(1, 0x555570).setDepth(D + 2));
    this.add(s.add.image(424, 540, 'dng', 'coin_anim_f0').setScale(2).setDepth(D + 3));
    this.txt(442, 531, 'Oro', 13, '#9a9ab0');
    this.txt(672, 531, String(c.oro), 15, '#ffd23a').setOrigin(1, 0);
    this.infoBox = null; this.info(null);
  }

  // Cuadro de descripción (abajo a la izquierda)
  info(it, accion) {
    if (this.infoObjs) this.infoObjs.forEach(o => { o.destroy(); this.items = this.items.filter(x => x !== o); });
    this.infoObjs = [];
    const s = this.scene;
    const mk = o => { this.infoObjs.push(o); return o; };
    mk(this.add(s.add.rectangle(215, 515, 310, 70, 0x1c1c28).setStrokeStyle(1, 0x555570).setDepth(D + 2)));
    if (!it) { mk(this.txt(70, 488, this.msg || 'Pasa el ratón sobre un objeto.', 12, this.msg ? '#a8e8a8' : '#666677', { wordWrap: { width: 290 } })); return; }
    const rar = rarezaDe(Object.keys(ITEMS).find(k => ITEMS[k] === it));
    const tn = mk(this.txt(70, 484, it.nombre, 14, rar.color));
    mk(this.txt(76 + tn.width, 487, rar.nombre + (it.slot && it.tier !== undefined ? ' · ' + TIER_TXT[it.tier] : ''), 10, rar.color).setAlpha(0.75));
    const b = it.bonus || {}, partes = [];
    const arqI = this.char.clase === 'arquero' && it.slot;   // arquero: cada pieza muestra solo sus 2 números principales
    const ver = k => !arqI || (({ arma: ['atk'], anillo: ['atk', 'hp'], amuleto: ['hp', 'mana'] }[it.slot]) || ['def', 'hp']).includes(k);
    if (b.hp && ver('hp')) partes.push('+' + b.hp + ' vida');
    if (b.atk && ver('atk')) partes.push('+' + b.atk + (arqI ? ' daño' : ' ataque'));
    if (b.def && ver('def')) partes.push('+' + b.def + (arqI ? ' guardia' : ' armadura'));
    if (b.rm && !arqI) partes.push('+' + b.rm + ' res. mágica');
    if (b.int && !arqI) partes.push('+' + b.int + ' int.');
    if (b.mana && ver('mana')) partes.push('+' + b.mana + ' maná');
    if (b.dmg) partes.push('+' + Math.round(b.dmg * 100) + ' % daño');
    const props = (it.props || []).map(textoProp).join(', ');   // propiedades extra (raro, épico)
    mk(this.txt(70, 501, (props ? '' : it.desc + '\n') + partes.join(', '), 11, '#c8c8d8', { wordWrap: { width: 290 } }));
    if (props) mk(this.txt(70, 519, props, 11, rar.color, { wordWrap: { width: 290 } }));
    if (accion) mk(this.txt(70, 536, accion, 11, '#88c8ff'));
  }

  // Lee un libro o tomo: enseña la habilidad inicial o la lleva al 100 %
  leer(idx) {
    const c = this.char, e = c.inventario[idx], it = ITEMS[e.id], sk = CLASSES[c.clase].skills[0];
    if (it.mejora === 'nivel') {   // tomo de técnica: el jugador elige qué habilidad sube de nivel
      const ok = CLASSES[c.clase].skills.filter(k => c.aprendidas.includes(k.id) && skillNivel(c, k.id) < SKILL_NIVEL_MAX);
      if (!ok.length) { this.msg = 'No tienes habilidades que este tomo pueda mejorar.'; return this.render(); }
      this.eligiendo = !this.eligiendo;
      this.msg = this.eligiendo ? 'Elige a la izquierda la habilidad que quieres llevar a nivel 2. Solo puedes elegir una.' : null;
      return this.render();
    }
    if (it.ensena) {
      if (c.aprendidas.includes(it.ensena)) { this.msg = 'Ya conoces esta habilidad.'; return this.render(); }
      c.aprendidas.push(it.ensena); takeItem(c, e.id, 1);
      const idx = CLASSES[c.clase].skills.findIndex(k => k.id === it.ensena), ask = CLASSES[c.clase].skills[idx] || sk;
      this.msg = 'Aprendiste ' + ask.nombre + ' (50 % de su poder). Se usa con la tecla ' + (idx + 1) + '.';
    } else {
      if (!c.aprendidas.includes(sk.id)) { this.msg = 'Primero debes aprender tu habilidad: lee el libro del alcalde.'; return this.render(); }
      if (c.maestria[sk.id]) { this.msg = 'Ya dominas esta habilidad.'; return this.render(); }
      c.maestria[sk.id] = true; takeItem(c, e.id, 1);
      this.msg = '¡Dominas ' + sk.nombre + '! Ahora tiene el 100 % de su poder.';
    }
    this.changed();
  }
  // Sube una habilidad de nivel gastando el tomo de técnica
  subirNivel(sk) {
    const c = this.char;
    if (!takeItem(c, 'tomo_tecnica', 1)) { this.eligiendo = false; return this.render(); }
    const nv = skillNivel(c, sk.id) + 1, d = SKILL_NIVELES[nv];
    c.nivelHab = Object.assign({}, c.nivelHab, { [sk.id]: nv });
    this.eligiendo = false;
    this.msg = sk.nombre + ' sube a nivel ' + nv + ': +' + Math.round((d.poder - 1) * 100) + ' % de poder y ' + Math.round((1 - d.espera) * 100) + ' % menos de espera.';
    this.changed();
  }
  // Descripción de una habilidad para el cuadro de información (nivel, espera y costo)
  infoHab(sk) {
    const c = this.char, nv = skillNivel(c, sk.id), seg = ms => String(Math.round(ms / 100) / 10).replace('.', ',') + ' s';
    return { nombre: sk.nombre + '  ·  nivel ' + nv, bonus: {}, desc: sk.desc + '\nEspera ' + seg(skillCd(c, sk)) + (nv > 1 ? ' (nivel ' + nv + ': +' + Math.round((SKILL_NIVELES[nv].poder - 1) * 100) + ' % poder)' : '') };
  }
  changed() { persist(); this.onChange(); this.render(); }
}
