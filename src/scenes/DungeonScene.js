// ===== Escena de la Cripta: combate, enemigos, jefe, oro, XP =====
import {
  PLAYER_R, PLAYER_SPEED, INVULN_MS, REGEN_PER_SEC, REGEN_PCT, POTION_HEAL, DODGE_SPEED, DODGE_MS, DODGE_CD, VOLTERETA, RECALL_MS,
  HITSTOP_MS, FLASH_MS, SHAKE_MS, SHAKE_POWER, CLASSES, SLASH, FAN, SHOCK, POWER_CAST_MS, ARROW, POWER, PUSH,
  MISSILE, FIREBALL, BLAST, FURIOSOS, SKILL_RANGE, WARN_COLOR, ENEMY_TYPES, xpToNext, maxHpFor, levelDmgFor, skillPower, skillCost, skillMultOf, skillCd, POTION_DROP, RESPAWN_MS, RESPAWN_FAR, JEFE_REAPARECE_MS, WEAPONS,
  maxManaFor, statsOf, aprenderPorNivel, MANA_POR_FLECHA, POCION_ESPERA_MS, POCION_MANA_DROP, BOSS_EXTRAS, FURIA
} from '../config.js';
import { COMBATE, statsCriatura, danoFinal, tipoDanoClase, colorNivel } from '../combate.js';
import { CRITICO, BOTIN_EQUIPO, tirarRareza, baseParaBotin, crearObjeto } from '../data/equipo.js';
import HotBar from '../ui/HotBar.js';
import Minimap from '../ui/Minimap.js';
import MisionHud from '../ui/MisionHud.js';
import { ARTESANOS, ARTESANO_IDS, curaPocion, manaPocion, sumaAfin } from '../data/oficios.js';
import { crearMapa } from '../data/cripta.js';
import { makeTiles } from '../tiles.js';
import { CLASS_SPRITE, charSprite, setMoving, setFacing, playAttack, playWindup, cancelAttack, playDeath } from '../art.js';
// Animación que usa cada ataque de jefe (si el sprite no la tiene, usa la suya)
const ANIM_ATAQUE = { basic: 'slash', slam: 'slash', stomp: 'slash', lunge: 'thrust', chain: 'thrust', fan: 'shoot', tiro: 'shoot', volley: 'shoot', snipe: 'shoot', nova: 'spellcast', spit: 'spellcast', summon: 'spellcast', orb: 'spellcast', blink: 'spellcast' };
import { crearProyectil, moverProyectil, impacto, explosionFuego, tajo, onda, brilloCura } from '../fx.js';
import { getChar, persist } from '../save.js';
import { seguimiento, pisoAnotado, etiquetaJefe } from '../data/misiones.js';
import PlayerPanel from '../ui/PlayerPanel.js';
import { giveAndEquip, giveItem, countItem, takeItem } from '../inventory.js';
import { ITEMS } from '../data/items.js';
import { HALLAZGOS, PISOS, MAX_PISO, HUESO_DROP, BOTIN, BOTIN_JEFE, BASURA_RIFT, BOTIN_PURGADO, HABITANTES_PURGADO, jefesDePiso, riftPurgado, tramoRift, claseArma, escaleraLibre } from '../data/pisos.js';
import { makeItemIcons } from '../data/items.js';
import Loot from '../loot.js';
import { T } from '../ui/Touch.js';
import { crearBarras, setBarra, setNivel } from '../ui/BarrasHud.js';
import { regIniciar, regMuerte, regXp, regPocion, regBajar, regTerminar } from '../registro.js';

// Idea en pausa (Matías, 7-dic): penalidad por muerte progresiva desde el piso 6. Apagada hasta que se defina bien.
const MUERTE_PROGRESIVA = false;

export default class DungeonScene extends Phaser.Scene {
  constructor() { super('Dungeon'); }
  init(data) {
    this.piso = Math.max(1, Math.min(MAX_PISO, (data && data.piso) || 1));
    this.char = getChar();
    this.pisoCfg = Object.assign({}, PISOS[this.piso]);
    // Cada jefe con sala propia ocupa una de las salas lejanas; los que pelean al lado de otro (junto) o vigilan a un artesano no gastan sala
    this.puestos = null;
    let ns = 0; this.salaJefe = this.pisoCfg.jefes.map(j => (j.junto !== undefined || j.artesano) ? -1 : ns++);
    this.M = crearMapa(this.piso, ns);   // cada piso tiene su propio trazado
    if (riftPurgado(this.char, this.piso)) { if (this.piso <= 5) this.pisoCfg.tint = null; this.pisoCfg.sustituye = HABITANTES_PURGADO[this.piso] || {}; this.pisoCfg.limpia = true; this.pisoCfg.jefes = jefesDePiso(this.char, this.piso); }   // el Rift se calmó en este tramo: criaturas normales
    this.cls = this.char.clase;
    this.char.cripta.alcanzado = Math.max(this.char.cripta.alcanzado || 1, this.piso);   // el más hondo al que llegaste: desde el pueblo se puede entrar directo
    this.llegaArriba = !!(data && data.desdeAbajo);   // se viene subiendo desde el piso de abajo: aparece junto a la escalera de bajada
    this.regSigue = !!(data && data.sigue);   // se viene bajando por la escalera: misma expedición
  }

  create() {
    const C = CLASSES[this.cls];
    const { WORLD, FLOORS, PLAYER_START, EXIT, SPAWNS, PROPS } = this.M;
    this.cameras.main.setBackgroundColor('#0b0b0f');

    // ---- Mapa: paredes (borde) y piso ----
    makeItemIcons(this);
    makeTiles(this);   // objetos dibujados por código que el paquete no trae (estantes, sarcófagos, antorchas, luz)
    // Muros y piso con el arte de 0x72: vacío oscuro, tapa de piedra, cara de ladrillo al norte y baldosas
    FLOORS.forEach(f => this.add.rectangle(f.x - 14, f.y - 40, f.w + 28, f.h + 54, 0x14111a).setOrigin(0, 0).setDepth(-5));
    FLOORS.forEach(f => this.add.rectangle(f.x - 6, f.y - 6, f.w + 12, f.h + 12, 0x3a3340).setOrigin(0, 0).setDepth(-4));
    const tint = this.pisoCfg.tint;
    FLOORS.forEach(f => { const w = this.add.tileSprite(f.x, f.y - 32, f.w, 32, 'dng', 'wall_mid').setOrigin(0, 0).setTileScale(2, 2).setDepth(-3); if (tint) w.setTint(tint); });
    FLOORS.forEach(f => { const t = this.add.tileSprite(f.x, f.y, f.w, f.h, 'dng', 'floor_1').setOrigin(0, 0).setTileScale(2, 2).setDepth(-2); if (tint) t.setTint(tint); });
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    FLOORS.forEach(f => {   // baldosas agrietadas al azar
      for (let gx = f.x; gx <= f.x + f.w - 32; gx += 32) for (let gy = f.y; gy <= f.y + f.h - 32; gy += 32) {
        if (rnd() < 0.06) this.add.image(gx, gy, 'dng', 'floor_' + (2 + Math.floor(rnd() * 7))).setOrigin(0, 0).setScale(2).setDepth(-1.9);
      }
    });
    // Objetos: frame del paquete, o textura dibujada por código
    const ART = {
      pilar:     { f: 'column', s: 2, oy: 0.88 },
      barril:    { f: 'crate', s: 1.5, oy: 0.8 },
      cofre:     { f: 'chest_full_open_anim_f0', s: 2, oy: 0.6 },
      huesos:    { f: 'skull', s: 1.5, oy: 0.5, flat: true },
      estante:   { t: 'prop_estante', s: 1, oy: 0.5 },
      sarcofago: { t: 'prop_sarcofago', s: 1, oy: 0.5 }
    };
    this.obstacles = [];
    PROPS.forEach(pr => {
      const a = ART[pr.k];
      const img = a.f ? this.add.image(pr.x, pr.y, 'dng', a.f) : this.add.image(pr.x, pr.y, a.t);
      img.setScale(a.s).setOrigin(0.5, a.oy).setDepth(a.flat ? -1 : pr.y / 10000 + 1.5);
      if (pr.solid) this.obstacles.push({ x1: pr.x - pr.solid[0] / 2, x2: pr.x + pr.solid[0] / 2, y1: pr.y - pr.solid[1] / 2, y2: pr.y + pr.solid[1] / 2 });
    });
    // Estandartes y antorchas en la cara del muro norte de cada sala grande, con luz titilante
    const BANNERS = ['red', 'blue', 'green', 'yellow'];
    FLOORS.filter(f => f.room).forEach((f, idx) => {
      this.add.image(Math.round(f.x + f.w * 0.5), f.y - 16, 'dng', 'wall_banner_' + BANNERS[idx % 4]).setScale(2).setDepth(-2.5);
      [0.22, 0.78].forEach(k => {
        const x = Math.round(f.x + f.w * k), y = f.y - 12;
        this.add.image(x, y, 'prop_antorcha').setDepth(-2.5);
        const luz = this.add.image(x, y + 40, 'luz').setDepth(-1.5).setScale(3).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: luz, alpha: 0.55, scale: 3.2, duration: 500 + Math.random() * 400, yoyo: true, repeat: -1 });
      });
    });

    // ---- Cofre del Guardián (sala del jefe): se abre cuando el jefe cae ----
    this.chest = { x: this.M.chest.x, y: this.M.chest.y, open: false };
    this.chest.spr = this.add.image(this.chest.x, this.chest.y, 'dng', 'chest_full_open_anim_f0').setScale(3).setDepth(1.4).setTint(0x8a8a9a);
    this.obstacles.push({ x1: this.chest.x - 22, x2: this.chest.x + 22, y1: this.chest.y - 16, y2: this.chest.y + 16 });

    // ---- Escalera de la entrada (una sola): en el piso 1 sale al pueblo; desde el piso 2 sube al piso anterior ----
    const alPueblo = this.piso <= 1;
    this.upPos = alPueblo ? null : { x: EXIT.x, y: EXIT.y };
    this.add.rectangle(EXIT.x, EXIT.y, 40, 46, 0x15151c).setStrokeStyle(1, 0x667080).setDepth(-1);
    for (let i = 0; i < 3; i++) this.add.rectangle(EXIT.x, EXIT.y - 13 + i * 13, 32 - i * 6, 5, 0x3a4250).setDepth(-1);
    this.add.text(EXIT.x, EXIT.y - 36, alPueblo ? 'Salida' : '↑ Piso ' + (this.piso - 1), { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#8a96a6' }).setOrigin(0.5).setDepth(-1);

    // ---- Escalera hacia el piso siguiente: en una sala chica antes de la sala del jefe; bloqueada hasta vencer al jefe ----
    this.stairsPos = { x: this.M.stairs.x, y: this.M.stairs.y };
    const sx = this.stairsPos.x, sy = this.stairsPos.y;
    this.add.rectangle(sx, sy, 56, 70, 0x0e0c14).setStrokeStyle(2, 0xc8a050).setDepth(-1);
    for (let i = 0; i < 4; i++) this.add.rectangle(sx, sy - 24 + i * 16, 46 - i * 7, 9, 0x5a4a30).setDepth(-1);
    this.add.text(sx, sy - 52, 'PISO ' + (this.piso + 1), { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#c8a050' }).setOrigin(0.5).setDepth(-1);
    this.stairBars = [];
    for (let i = 0; i < 5; i++) this.stairBars.push(this.add.rectangle(sx - 24 + i * 12, sy, 4, 70, 0x8a8a98).setDepth(0.5));
    this.stairBars.push(this.add.rectangle(sx, sy - 12, 58, 4, 0x8a8a98).setDepth(0.5), this.add.rectangle(sx, sy + 14, 58, 4, 0x8a8a98).setDepth(0.5));
    this.actualizarEscalera();

    // ---- Tomo de maestría: escondido en la biblioteca del piso 2 (no lo suelta ningún jefe) ----
    if (this.piso === 2 && !this.char.cripta.tomo) {
      this.tomo = { x: this.M.tomo.x, y: this.M.tomo.y };
      const luz = this.add.image(this.tomo.x, this.tomo.y, 'luz').setScale(1.6).setAlpha(0.7).setTint(0x88aaff).setBlendMode(Phaser.BlendModes.ADD).setDepth(1.4);
      const spr = this.add.image(this.tomo.x, this.tomo.y - 6, 'ico_tomo').setScale(3).setDepth(1.6);
      this.tweens.add({ targets: spr, y: spr.y - 6, duration: 900, yoyo: true, repeat: -1 });
      this.tweens.add({ targets: luz, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 });
      this.tomo.objs = [spr, luz];
    }

    // ---- Hallazgo del piso (7, 9 y 12): cofre escondido cerca de la entrada, una vez por personaje ----
    if (HALLAZGOS[this.piso] && !((this.char.cripta.hallazgos || {})[this.piso])) {
      this.tomo = { x: this.M.tomo.x, y: this.M.tomo.y, hallazgo: this.piso };
      const H = HALLAZGOS[this.piso], col = parseInt(H.color.slice(1), 16);
      const luz = this.add.image(this.tomo.x, this.tomo.y, 'luz').setScale(1.6).setAlpha(0.7).setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(1.4);
      const spr = this.add.image(this.tomo.x, this.tomo.y - 6, this.piso === 9 ? 'ico_tomo_tecnica' : 'ico_sello').setScale(3).setDepth(1.6);
      this.tweens.add({ targets: spr, y: spr.y - 6, duration: 900, yoyo: true, repeat: -1 });
      this.tweens.add({ targets: luz, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 });
      this.tomo.objs = [spr, luz];
    }

    // ---- Bruno en la cripta (pisos 6+, 1 de cada 4 entradas): hay que cuidarlo 30 segundos mientras junta material ----
    this.bruno = null;
    if (this.piso >= 6 && !this.tomo && this.char.rescatados.ayudante && Math.random() < 0.25) {
      const bx = this.M.tomo.x, by = this.M.tomo.y;
      this.bruno = { x: bx, y: by, estado: 'espera', hp: 100, spr: charSprite(this, bx, by, 'ayudante', 2).setDepth(2),
        luz: this.add.image(bx, by, 'luz').setScale(1.6).setAlpha(0.5).setTint(0xd9b96a).setBlendMode(Phaser.BlendModes.ADD).setDepth(1.4) };
      this.bruno.barBg = this.add.rectangle(bx, by - 52, 50, 6, 0x000000).setDepth(5).setVisible(false);
      this.bruno.bar = this.add.rectangle(bx - 25, by - 52, 50, 6, 0xd9b96a).setOrigin(0, 0.5).setDepth(5).setVisible(false);
      this.bruno.txt = this.add.text(bx, by - 70, '', { fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#f1e3bf', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(6);
    }

    // ---- Jugador ----
    this.player = this.add.circle(PLAYER_START.x, PLAYER_START.y, PLAYER_R, C.color).setVisible(false);   // área de choque (invisible)
    this.pSpr = charSprite(this, this.player.x, this.player.y, CLASS_SPRITE[this.cls], 2).setDepth(3).setAlpha(1).setVisible(true);
    if (this.llegaArriba) {   // llegas por la escalera de bajada de este piso: apareces junto a ella, hacia el lado de la sala
      const st = this.M.stairs, R = PLAYER_R;
      outer: for (const rad of [78, 96, 120]) for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, x = st.x + Math.cos(a) * rad, y = st.y + Math.sin(a) * rad;
        if (this.isFree(x, y, R + 4)) { this.player.x = x; this.player.y = y; break outer; }
      }
    }
    this.lockUntil = 0; this.invulnUntil = 0; this.dodgeUntil = 0; this.castUntil = 0;
    this.aim = this.add.circle(0, 0, 4, 0xffffff).setDepth(3);
    this.rangeRing = this.add.circle(0, 0, 10).setStrokeStyle(1, C.color, 0.18).setDepth(0);
    this.targetRing = this.add.rectangle(0, 0, 40, 40).setStrokeStyle(2, 0xffee88, 0.9).setDepth(2).setVisible(false);

    // ---- Interfaz (fija en pantalla) ----
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,Q,R,M,T,ENTER,SPACE,ONE,TWO,THREE,FOUR,FIVE,SIX');
    this.input.mouse.disableContextMenu();
    this.clickAt = -1e9;
    this.input.on('pointerdown', pt => {
      if (T.on) { if (!this.panel.open) this.selectAt(pt.worldX, pt.worldY); return; }   // en celular, tocar una criatura solo la marca (se ataca con el botón)
      if (!pt.leftButtonDown() || this.panel.open || pt.y >= 548) return;   // un clic sobre la barra de habilidades no ataca
      this.clickAt = this.time.now;
      this.selectAt(pt.worldX, pt.worldY);
    });
    const hud = o => { o.setScrollFactor(0); if (o.setStroke && !o.style.strokeThickness) o.setStroke('#000', 3); return o; };
    this.barras = crearBarras(this, hud, 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', this.char, C);
    this.pBarBg = this.add.rectangle(0, 0, 38, 6, 0x000000).setDepth(5);
    this.pBar = this.add.rectangle(0, 0, 36, 4, 0x44cc55).setOrigin(0, 0.5).setDepth(6);
    hud(this.add.text(16, 580, this.char.nombre + ' · ' + C.nombre, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '14px', color: '#' + C.color.toString(16).padStart(6, '0') })).setDepth(20);
    this.hintText = hud(this.add.text(400, 530, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '15px', color: '#ddd', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5)).setDepth(25);
    hud(this.add.text(260, 12, this.cls === 'arquero' && this.char.nivel >= VOLTERETA.nivel ? 'VOLTERETA' : 'ESQUIVA', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '14px', color: '#aaa' })).setDepth(20);
    hud(this.add.rectangle(330, 20, 100, 8, 0x333344).setOrigin(0, 0.5)).setDepth(20);
    this.dodgeBar = hud(this.add.rectangle(330, 20, 100, 8, 0x66ddff).setOrigin(0, 0.5)).setDepth(21);

    this.hotbar = new HotBar(this, this.char);
    this.slots = this.hotbar.slots;
    this.refreshSlots();
    this.trackText = new MisionHud(this, 16, 124, seguimiento(this.char));
    this.potText = { setText() {} };
    if (!T.on) hud(this.add.text(16, 546, '[I] Personaje · [J] Misiones · [T] Volver al pueblo', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#a0a0b0', stroke: '#000', strokeThickness: 3, wordWrap: { width: 170 } })).setDepth(20);
    this.goldText = hud(this.add.text(784, 126, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '13px', color: '#ffb84a' }).setOrigin(1, 0)).setDepth(20);
    this.zonaText = hud(this.add.text(784, 530, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#a89878', align: 'right' }).setOrigin(1, 0.5)).setDepth(20);
    this.inv0 = {}; this.char.inventario.forEach(e => { this.inv0[e.id] = (this.inv0[e.id] || 0) + e.n; });   // lo que llevabas al entrar: lo nuevo es lo que se arriesga
    this.runXp = 0;
    this.msg = hud(this.add.text(400, 300, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '26px', color: '#ff6666', align: 'center', wordWrap: { width: 700 } }).setOrigin(0.5)).setDepth(30);

    // ---- Estado del jugador ----
    this.maxHp = maxHpFor(this.char);
    this.maxMana = maxManaFor(this.char);
    this.furia = C.furia;   // el guerrero usa furia en vez de maná
    this.mana = this.furia ? 0 : (this.char.mana == null ? this.maxMana : Math.min(this.char.mana, this.maxMana));
    this.lastCombatAt = 0;
    this.manaAcc = 0;
    this.dmgMult = levelDmgFor(this.char);
    this.bossDead = false;
    this.leaving = false;
    this.hp = this.char.hp == null ? this.maxHp : Phaser.Math.Clamp(this.char.hp, 1, this.maxHp);
    this.hpAcc = 0;
    this.potCdUntil = 0;
    this.respawns = [];
    this.invulnUntil = 0;
    this.attackReadyAt = 0;
    this.dodgeUntil = 0;
    this.dodgeReadyAt = 0;
    this.dodgeDir = { x: 1, y: 0 };
    this.skillReadyAt = [0, 0, 0, 0, 0, 0, 0, 0];
    this.empowered = false;
    this.castUntil = 0;
    this.castFire = false;
    this.target = null;
    this.projectiles = [];
    this.enemyShots = [];
    this.pending = [];
    this.over = false;
    this.clock = 0;
    this.pAtk = null; this.pAtkVisto = null; this.lastMoveAt = 0; this.lpx = undefined; this.lpy = undefined;   // la escena se reutiliza al bajar de piso o cambiar de personaje: nada del reloj anterior debe quedar (el sprite salía desplazado y translúcido)
    this.freezeUntil = 0;
    this.faceLeft = false;
    this.gold = 0;
    regIniciar(this.char, this.piso, this.regSigue);   // registro de la expedición (economía)
    this.coins = [];
    this.loot = new Loot(this, this.char, o => this.alRecoger(o));

    // ---- Enemigos y pociones ----
    this.enemies = [];
    SPAWNS.forEach(sp => this.nacer(sp));
    const misTienda = this.char.misiones.tiendaMis === 'activa';
    this.pisoCfg.jefes.forEach((j, i) => { if (this.jefeDescansa(i) && !(j.mision && misTienda && !countItem(this.char, j.mision))) return; const bp = this.puestoJefe(i); const en = this.spawnEnemy(j.t, bp.x, bp.y, 7, j); en.idx = i; en.mini = !!j.mini; en.escolta = !!j.escolta; en.drop = j.drop; en.tema = j.tema; en.mision = j.mision; });   // los jefes del piso
    this.bossDead = this.principales().every(i => !this.enemies.some(x => x.T.boss && x.idx === i));   // jefes que ya cayeron hace poco no vuelven solo por cambiar de piso
    if (this.bossDead) {   // el cofre sigue disponible si no lo abriste después de vencerlos
      const ep = this.estadoPiso(), ult = Math.max(0, ...this.principales().map(i => ep.jefes[i] || 0));
      this.chest.spr.clearTint();
      if (ep.cofre >= ult) { this.chest.open = true; this.chest.spr.setFrame('chest_full_open_anim_f2'); }
    }

    // ---- Cámara que sigue al jugador ----
    this.cameras.main.setBounds(0, 0, WORLD.w, WORLD.h);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this.panel = new PlayerPanel(this, this.char, () => {
      this.maxHp = maxHpFor(this.char); this.maxMana = maxManaFor(this.char); this.dmgMult = levelDmgFor(this.char); this.hp = Math.min(this.hp, this.maxHp); this.mana = Math.min(this.mana, this.maxMana);
      this.updateHp(); this.updatePotText(); this.refreshSlots(); this.trackText.setText(seguimiento(this.char));
    });
    this.panel.canOpen = () => !this.over;
    this.updateHp();
    this.updateMana();
    this.crearRescatable();
    this.buildNav();
    this.mm = new Minimap(this, this.M, WORLD, this.piso, this.char.cripta.explorado[this.piso]);
    this.marcarJefes();
    this.updateGoldText();
    this.updateXpHud();
    this.updatePotText();
  }

  // Logros de exploración: al descubrir todo el mapa de un piso, aviso y Ismael tiene información nueva
  chequeaLogros(now) {
    if (!this.mm || now - (this.lastLogro || 0) < 1500) return;
    this.lastLogro = now;
    const c = this.char, k = 'explora' + this.piso;
    const pc = this.mm.porcentaje();
    c.cripta.explPct = Object.assign(c.cripta.explPct || {}, { [this.piso]: Math.min(100, Math.floor(pc / 0.95 * 100)) });   // avance de exploración (100 % = el 95 % del suelo), para que Ismael lo cuente
    if ((c.logros && c.logros[k]) || pc < 0.95) return;
    c.logros = Object.assign({}, c.logros, { [k]: true });
    this.guardarMapa(); persist();
    this.trackText.setText(seguimiento(c));
    this.bannerLogro('Exploraste por completo el piso ' + this.piso, 'Visita a Ismael, el expedicionario: tiene información nueva para ti');
  }
  // Cartel importante arriba al centro (logros, nivel 5...). Dura 'dur' ms (por defecto 7 s); si hay varios a la vez, se apilan.
  bannerLogro(titulo, sub, pref, dur) {
    this.carteles = this.carteles || 0;
    const y = 134 + this.carteles * 74; this.carteles++;
    const fondo = this.add.rectangle(400, y, 480, 62, 0x14141c, 0.94).setStrokeStyle(2, 0xffd23a).setScrollFactor(0).setDepth(45);
    const t1 = this.add.text(400, y - 16, (pref || '★ LOGRO · ') + titulo, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '15px', color: '#ffd23a' }).setOrigin(0.5).setScrollFactor(0).setDepth(46);
    const t2 = this.add.text(400, y + 8, sub, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#d8d8e8', wordWrap: { width: 460 }, align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(46);
    this.tweens.add({ targets: [fondo, t1, t2], alpha: 0, delay: dur || 7000, duration: 800, onComplete: () => { this.carteles = Math.max(0, this.carteles - 1); [fondo, t1, t2].forEach(o => o.destroy()); } });
  }
  guardarMapa() { if (this.mm) this.char.cripta.explorado[this.piso] = this.mm.serializar(); }

  // Las ranuras de habilidad se actualizan cuando lees un libro o un tomo
  refreshSlots() { this.hotbar.refresh(); }
  skillMult(i) { return skillMultOf(this.char, CLASSES[this.cls].skills[i].id); }

  updatePotText() {
    this.potText.setText((this.char.arma ? 'Arma: ' + ITEMS[this.char.arma].nombre : 'Sin arma: pegas menos') + '\n[I] Personaje');
    this.hotbar.refresh();
  }
  updateMana() {
    const r = Phaser.Math.Clamp(this.mana / this.maxMana, 0, 1);
    setBarra(this.barras.mana, r, Math.floor(this.mana) + ' / ' + this.maxMana);
    this.char.mana = Math.floor(this.mana);
  }

  updateHp() {
    const r = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    const col = r > 0.5 ? 0x44cc55 : r > 0.25 ? 0xe0c030 : 0xdd3333;
    setBarra(this.barras.hp, r, Math.ceil(this.hp) + ' / ' + this.maxHp);
    this.pBar.setSize(Math.max(0.01, 36 * r), 4).setFillStyle(col);
  }

  endGame(text, color, died) {
    this.over = true;
    this.overAt = this.time.now;
    this.died = !!died;
    this.msg.setColor(color).setText(text + '\n\nEnter: volver al pueblo');
  }

  // ----- Volver al pueblo (T): canalizas RECALL_MS sin moverte, atacar ni recibir golpes -----
  firmaAccion() { return this.attackReadyAt + '|' + this.skillReadyAt.join(',') + '|' + this.dodgeReadyAt + '|' + this.castUntil; }
  iniciarRecall(now) {
    if (this.leaving) return;
    const x = this.player.x, y = this.player.y;
    const aura = this.add.circle(x, y, 26, 0x7fa8d8, 0.12).setStrokeStyle(2, 0x9ec0e8, 0.7).setDepth(0);
    const bg = this.add.rectangle(x, y - 44, 52, 6, 0x000000, 0.75).setStrokeStyle(1, 0x9ec0e8, 0.8).setDepth(6);
    const bar = this.add.rectangle(x - 25, y - 44, 0.01, 4, 0x9ec0e8).setOrigin(0, 0.5).setDepth(7);
    const txt = this.add.text(x, y - 58, 'Volviendo al pueblo…', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#cfe0f4', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(7);
    this.recall = { start: now, x, y, firma: this.firmaAccion(), objs: [aura, bg, bar, txt], aura, bg, bar, txt };
  }
  updateRecall(now) {
    const r = this.recall, P = this.player;
    if (Math.hypot(P.x - r.x, P.y - r.y) > 2 || (this.lastMoveAt || 0) > r.start || this.firmaAccion() !== r.firma) { this.cancelarRecall('Cancelado'); return; }
    const k = Math.min(1, (now - r.start) / RECALL_MS);
    r.bar.setSize(Math.max(0.01, 50 * k), 4);
    r.aura.setRadius(26 + 6 * Math.sin(now / 160)).setAlpha(0.6 + 0.4 * k);
    r.txt.setText('Volviendo al pueblo… ' + ((RECALL_MS - (now - r.start)) / 1000).toFixed(1).replace('.', ',') + ' s');
    if (k >= 1) { r.objs.forEach(o => o.destroy()); this.recall = null; this.leaveToTown(); }
  }
  cancelarRecall(motivo) {
    const r = this.recall; if (!r) return;
    r.objs.forEach(o => o.destroy()); this.recall = null;
    if (motivo) this.floatText(this.player.x, this.player.y - 34, 'Regreso: ' + motivo.toLowerCase(), '#aab4cc');
  }

  // Volver al pueblo: si sales vivo conservas el oro de la expedición; si mueres, lo pierdes
  leaveToTown() {
    if (this.leaving) return;
    this.leaving = true; this.guardarMapa(); this.loot.rescatar();
    regTerminar(this.char, this.gold, this.died, this.perdidoOro || 0);
    this.char.hp = this.died ? Math.ceil(this.maxHp * 0.5) : Math.ceil(this.hp);   // al caer vuelves a medias
    persist();
    this.scene.start('Town', { desde: 'cripta' });
  }

  // Muerte progresiva: cuanto más profundo, más pierdes de lo reunido en ESTE piso (oro, experiencia y objetos) hasta vencer a su jefe
  riesgo() {
    if (!MUERTE_PROGRESIVA || this.bossDead) return [0, 0];
    if (this.piso <= 5) return [0, 0];   // los 5 primeros pisos son tranquilos
    return { 6: [0.2, 0], 7: [0.35, 0.1], 8: [0.5, 0.25], 9: [0.65, 0.4], 10: [0.8, 0.6] }[this.piso] || [1, 1];
  }
  aplicarMuerte() {
    const c = this.char, [fo, fi] = this.riesgo(), lineas = [];
    if (fo <= 0 && fi <= 0) return { texto: 'Conservas todo lo que reuniste.', oro: 0 };
    const oro = Math.min(c.oro, Math.round(this.gold * fo)); c.oro -= oro;
    const xp = Math.min(c.xp, Math.round((this.runXp || 0) * fo)); c.xp -= xp;
    const perdidos = [];
    const ganado = {}; c.inventario.forEach(e => { ganado[e.id] = (ganado[e.id] || 0) + e.n; });
    Object.keys(ganado).forEach(id => {
      const it = ITEMS[id]; if (!it || it.ensena || it.mejora || ['llave_pieza', 'caja_mercader', 'tomo_maestria', 'tomo_tecnica'].includes(id)) return;
      const nuevo = ganado[id] - (this.inv0[id] || 0); if (nuevo <= 0) return;
      const n = Math.min(nuevo, Math.round(nuevo * fi)); if (n > 0) { takeItem(c, id, n); perdidos.push(n + ' ' + it.nombre); }
    });
    if (oro) lineas.push('oro: -' + oro);
    if (xp) lineas.push('experiencia: -' + xp);
    if (perdidos.length) lineas.push('objetos: ' + perdidos.slice(0, 4).join(', ') + (perdidos.length > 4 ? '…' : ''));
    return { texto: lineas.length ? 'Pierdes lo que reuniste en este piso:\n' + lineas.join('\n') : 'No tenías nada en riesgo.', oro };
  }
  zonaLabel() {
    const [fo, fi] = this.riesgo();
    let r = '';
    if (MUERTE_PROGRESIVA && this.piso >= 6) r = this.bossDead ? '\nBotín a salvo (jefe vencido)' : fo >= 1 ? '\nRiesgo máximo: pierdes todo' : '\nSi caes: -' + Math.round(fo * 100) + ' % oro y XP' + (fi ? ', -' + Math.round(fi * 100) + ' % objetos' : '');
    this.zonaText.setText('CRIPTA · ' + this.pisoCfg.nombre + r);
  }
  updateGoldText() { const r = this.riesgo()[0] * this.gold; this.goldText.setText(r >= 1 ? 'Oro en riesgo: ' + Math.round(r) : ''); this.zonaLabel && this.zonaText && this.zonaLabel(); }
  updateXpHud() {
    const need = xpToNext(this.char.nivel);
    setBarra(this.barras.xp, this.char.xp / need, this.char.xp + ' / ' + need + ' XP');
    setNivel(this.barras, this.char.nivel);
  }
  gainXp(n, x, y) {
    const c = this.char;
    c.xp += n; regXp(n); this.runXp = (this.runXp || 0) + n;
    const t = this.add.text(x, y - 26, '+' + n + ' XP', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '13px', color: '#9ab8e0', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: t, y: t.y - 22, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    let up = false;
    while (c.xp >= xpToNext(c.nivel)) { c.xp -= xpToNext(c.nivel); c.nivel++; up = true; }
    if (up) {
      this.maxHp = maxHpFor(c); this.maxMana = maxManaFor(c);
      this.dmgMult = levelDmgFor(c);
      this.hp = this.maxHp; this.mana = this.maxMana;
      this.updateHp(); this.updateMana();
      const m = this.add.text(this.player.x, this.player.y - 56, 'NIVEL ' + c.nivel, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '24px', color: '#ffd23a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(9);
      this.tweens.add({ targets: m, y: m.y - 40, alpha: 0, duration: 1800, onComplete: () => m.destroy() });
      this.trackText.setText(seguimiento(c));
      const nuevas = this.cls === 'arquero' ? aprenderPorNivel(c) : [];
      nuevas.forEach(sk => { this.bannerLogro('Nueva habilidad', sk.nombre + ': ya está en tu barra (o puedes ponerla desde la pantalla del personaje, I).', '▲ ', 9000); });
      if (nuevas.length) { this.hotbar && this.hotbar.refresh && this.hotbar.refresh(); }
      if (this.cls === 'arquero' && c.nivel === VOLTERETA.nivel) this.bannerLogro('Voltereta', 'Tu esquiva (Espacio) ahora es un salto atrás de 140 px, invulnerable, y tu siguiente flecha es crítica. Cuesta 10 de maná.', '▲ ', 9000);
      if (c.nivel === 5) this.bannerLogro('Nivel 5', 'Tu maestro puede enseñarte tu segunda técnica: habla con él en el pueblo (queda anotado en tus misiones, tecla J).', '▲ ', 12000);
    }
    this.updateXpHud();
    this.char.hp = Math.ceil(this.hp);
    persist();
  }

  // ================= Mapa =================
  inFloor(x, y) {
    for (const f of this.M.FLOORS) if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) return true;
    return false;
  }
  inObstacle(x, y) {
    for (const o of this.obstacles) if (x >= o.x1 && x <= o.x2 && y >= o.y1 && y <= o.y2) return true;
    return false;
  }
  // ¿El círculo (x, y, r) toca algún objeto sólido?
  hitsObstacle(x, y, r) {
    for (const o of this.obstacles) {
      const nx = Phaser.Math.Clamp(x, o.x1, o.x2), ny = Phaser.Math.Clamp(y, o.y1, o.y2);
      if (Math.hypot(x - nx, y - ny) < r) return true;
    }
    return false;
  }
  isFree(x, y, r) {
    if (!this.inFloor(x, y) || this.hitsObstacle(x, y, r)) return false;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      if (!this.inFloor(x + Math.cos(a) * r, y + Math.sin(a) * r)) return false;
    }
    return true;
  }
  // ---- Navegación: cuadrícula de celdas transitables + campo de distancias (BFS) para rodear pilares y paredes ----
  buildNav() {
    const CELL = 24, W = this.M.WORLD, gw = Math.ceil(W.w / CELL), gh = Math.ceil(W.h / CELL);
    const walk = new Uint8Array(gw * gh);
    for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) walk[cy * gw + cx] = this.isFree(cx * CELL + CELL / 2, cy * CELL + CELL / 2, 13) ? 1 : 0;
    this.nav = { CELL, gw, gh, walk, queue: new Int32Array(gw * gh) };
    this.flowP = null; this.flowPCell = -1; this.flowPAt = -1e9;
  }
  navCell(x, y) {
    const N = this.nav; let cx = Phaser.Math.Clamp(Math.floor(x / N.CELL), 0, N.gw - 1), cy = Phaser.Math.Clamp(Math.floor(y / N.CELL), 0, N.gh - 1);
    if (N.walk[cy * N.gw + cx]) return cy * N.gw + cx;
    for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x2 = cx + dx, y2 = cy + dy;
      if (x2 >= 0 && y2 >= 0 && x2 < N.gw && y2 < N.gh && N.walk[y2 * N.gw + x2]) return y2 * N.gw + x2;
    }
    return -1;
  }
  bfs(x, y) {   // distancias (en celdas) desde (x, y) a todas las celdas transitables
    const N = this.nav, dist = new Int16Array(N.gw * N.gh).fill(-1), q = N.queue, start = this.navCell(x, y);
    if (start < 0) return dist;
    let h = 0, t = 0; q[t++] = start; dist[start] = 0;
    while (h < t) {
      const c = q[h++], cx = c % N.gw, cy = (c / N.gw) | 0, d = dist[c] + 1;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const nx = cx + ox, ny = cy + oy;
        if (nx < 0 || ny < 0 || nx >= N.gw || ny >= N.gh) continue;
        const n = ny * N.gw + nx;
        if (!N.walk[n] || dist[n] >= 0) continue;
        if (ox && oy && (!N.walk[cy * N.gw + nx] || !N.walk[ny * N.gw + cx])) continue;   // no cortar esquinas
        dist[n] = d; q[t++] = n;
      }
    }
    return dist;
  }
  // Dirección (unitaria) del siguiente paso para ir de o a la meta, según el campo de distancias
  stepDir(field, o, goal) {
    if (!field || !this.nav) return null;
    const N = this.nav, c = this.navCell(o.x, o.y);
    if (c < 0 || field[c] < 0) return null;
    if (field[c] === 0) { const dx = goal.x - o.x, dy = goal.y - o.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; }
    const cx = c % N.gw, cy = (c / N.gw) | 0; let best = -1, bd = field[c];
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue;
      const nx = cx + ox, ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= N.gw || ny >= N.gh) continue;
      const n = ny * N.gw + nx;
      if (field[n] >= 0 && field[n] < bd) { bd = field[n]; best = n; }
    }
    if (best < 0) return null;
    const tx = (best % N.gw) * N.CELL + N.CELL / 2 - o.x, ty = ((best / N.gw) | 0) * N.CELL + N.CELL / 2 - o.y, l = Math.hypot(tx, ty) || 1;
    return { x: tx / l, y: ty / l };
  }
  updateFlowP() {   // el campo hacia el jugador se recalcula al cambiar de celda
    if (!this.nav) return;
    const c = this.navCell(this.player.x, this.player.y);
    if (c !== this.flowPCell && this.clock - this.flowPAt > 150) { this.flowP = this.bfs(this.player.x, this.player.y); this.flowPCell = c; this.flowPAt = this.clock; }
  }
  // Línea de visión: sin paredes ni objetos sólidos entre los dos puntos
  hasLOS(x1, y1, x2, y2) {
    const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(d / 10));
    for (let i = 1; i < n; i++) {
      const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
      if (!this.inFloor(x, y) || this.hitsObstacle(x, y, 7)) return false;
    }
    return true;
  }
  // Si algo (empuje, esquiva, aparición) dejó a o dentro de una pared o un pilar, lo saca al punto libre más cercano
  unstick(o, r) {
    for (let rad = 4; rad <= 72; rad += 4) for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = o.x + Math.cos(a) * rad, y = o.y + Math.sin(a) * rad;
      if (this.isFree(x, y, r)) { o.x = x; o.y = y; return; }
    }
  }
  floorFree(x, y, r) {
    if (!this.inFloor(x, y)) return false;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (!this.inFloor(x + Math.cos(a) * r, y + Math.sin(a) * r)) return false; }
    return true;
  }
  pushOut(x, y, r) {   // saca el círculo (x, y, r) de los objetos sólidos
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (const o of this.obstacles) {
        const nx = Phaser.Math.Clamp(x, o.x1, o.x2), ny = Phaser.Math.Clamp(y, o.y1, o.y2), dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
        if (d >= r) continue;
        if (d > 0.0001) { x = nx + dx / d * r; y = ny + dy / d * r; }
        else { const l = x - o.x1, rr = o.x2 - x, t = y - o.y1, b = o.y2 - y, m = Math.min(l, rr, t, b); if (m === l) x = o.x1 - r; else if (m === rr) x = o.x2 + r; else if (m === t) y = o.y1 - r; else y = o.y2 + r; }
        moved = true;
      }
      if (!moved) break;
    }
    return [x, y];
  }
  moveWalls(o, vx, vy, dt, r, sinFreno = false) {
    const enemy = o !== this.player, nowMs = this.time.now;
    if (enemy && !sinFreno && o.slowUntil > this.clock) { const f = 1 - o.slowPct; vx *= f; vy *= f; }   // ralentizado (Flecha lastrante): camina y embiste más lento; el empujón no se frena
    if (!this.floorFree(o.x, o.y, r) || (!enemy && this.hitsObstacle(o.x, o.y, r))) this.unstick(o, r);   // el jugador también sale si quedó metido dentro de un pilar o estante
    const sp = Math.hypot(vx, vy);
    // Rodeando un obstáculo: sigue la dirección de desvío un momento para no oscilar contra él
    if (enemy && o.slideUntil > nowMs && sp > 0) { vx = Math.cos(o.slideAng) * sp; vy = Math.sin(o.slideAng) * sp; }
    const sx = o.x, sy = o.y;
    // Movimiento: primero las paredes del piso (por ejes); luego los objetos sólidos EMPUJAN hacia afuera, así se resbala por los bordes sin trabarse
    let tx = o.x + vx * dt, ty = o.y;
    if (!this.floorFree(tx, ty, r)) tx = o.x;
    ty = o.y + vy * dt;
    if (!this.floorFree(tx, ty, r)) ty = o.y;
    const [px, py] = this.pushOut(tx, ty, r + 0.5);
    // El jugador solo avanza a un punto realmente libre: antes, entre dos objetos muy juntos (pilar y estante) o junto a una pared, el empuje lo dejaba metido dentro y quedaba pegado
    const libre = (x, y) => this.floorFree(x, y, r) && (enemy || !this.hitsObstacle(x, y, r));
    if (libre(px, py)) { o.x = px; o.y = py; }
    else if (!enemy) {
      const x0 = o.x, y0 = o.y;   // pruebas por separado: solo en X, solo en Y (así resbala por el borde); se queda la que más avanza
      let best = null, bd = 0;
      for (const c of [this.pushOut(tx, y0, r + 0.5), this.pushOut(x0, ty, r + 0.5)]) {
        const dd = Math.abs(c[0] - x0) + Math.abs(c[1] - y0);
        if (libre(c[0], c[1]) && dd > bd) { best = c; bd = dd; }
      }
      if (best) { o.x = best[0]; o.y = best[1]; }
    }
    else { const [qx, qy] = this.pushOut(o.x, o.y, r + 0.5); if (this.floorFree(qx, qy, r)) { o.x = qx; o.y = qy; } }
    // Si chocó y no avanzó nada, busca un desvío (hacia un lado) y se compromete con él un rato
    if (enemy && sp > 0 && Math.abs(o.x - sx) + Math.abs(o.y - sy) < 0.05) {
      const base = Math.atan2(vy, vx), side = o.slideSide || (o.slideSide = Math.random() < 0.5 ? 1 : -1);
      for (const k of [1.7, 2.2, 1.2, 2.8]) {
        const a = base + side * k;
        if (this.isFree(o.x + Math.cos(a) * sp * dt, o.y + Math.sin(a) * sp * dt, r)) { o.slideAng = a; o.slideUntil = nowMs + 700; return; }
      }
      o.slideSide = -side; o.slideUntil = 0;
    }
  }

  // ================= Enemigos: creación y utilidades =================
  // Lugar para un jefe que pelea al lado de otro (pisos 6-10): a un costado del puesto del otro, en piso libre
  // Dónde se para el jefe i: su sala, al lado de otro jefe (junto) o en la sala del artesano atrapado (carcelero)
  puestoJefe(i) {
    const P = this.puestos || (this.puestos = []);
    if (P[i]) return P[i];
    const j = this.pisoCfg.jefes[i];
    if (j.junto !== undefined) return (P[i] = this.puestoJunto(j.junto, i));
    if (j.artesano) {
      const id = ARTESANO_IDS.find(k => ARTESANOS[k].piso === this.piso), b = id && this.M.salas[ARTESANOS[id].sala];
      if (b) return (P[i] = this.libreCerca(b, i, 130));
    }
    return (P[i] = this.M.jefes[this.salaJefe[i]] || this.M.jefes[this.M.jefes.length - 1]);
  }
  puestoJunto(k, i) { return this.libreCerca(this.puestoJefe(k), i, 110); }
  libreCerca(b, i, d) {
    const lado = i % 2 ? 1 : -1;
    for (const [dx, dy] of [[d * lado, 50], [-d * lado, 50], [0, d], [0, -d], [d * lado, -50]]) if (this.isFree(b.x + dx, b.y + dy, 26)) return { x: b.x + dx, y: b.y + dy };
    return { x: b.x + 40, y: b.y + 40 };
  }
  tipoDe(sp) { const v = this.pisoCfg.sustituye && this.pisoCfg.sustituye[sp.t]; return (Array.isArray(v) ? Phaser.Utils.Array.GetRandom(v) : v) || sp.t; }   // cada piso trae sus propias criaturas (una lista = al azar, para variar)   // cada piso trae sus propias criaturas
  // ---- Élites y hordas (14-dic, pedido de Matías): más peligro y más premio en las criaturas normales ----
  // Élite (desde el piso 3): doble vida y un aura (rápida, blindada o vampírica); da el doble de experiencia, más oro y otra tirada de botín.
  // Horda (desde el piso 6): un grupo de criaturas débiles (35 % de vida, 40 % de experiencia, sin oro ni botín) que despierta junta.
  nacer(sp) {
    const tipo = this.tipoDe(sp), T = ENEMY_TYPES[tipo];
    const e = this.spawnEnemy(tipo, sp.x, sp.y, sp.g); e.sp = sp;
    if (!T || T.boss || e.minion) return e;
    if (this.piso >= 6 && !this.pisoCfg.limpia && !this.reaparece && (this.nHordas || 0) < 3 && Math.random() < 0.06) {
      this.nHordas = (this.nHordas || 0) + 1;   // como mucho 3 hordas por piso, y solo al entrar (no al reaparecer)
      const n = Phaser.Math.Between(6, 9);
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = 28 + Math.random() * 34;
        let x = sp.x + Math.cos(ang) * d, y = sp.y + Math.sin(ang) * d;
        if (!this.isFree(x, y, 10)) { x = sp.x; y = sp.y; }
        const h = this.spawnEnemy(tipo, x, y, sp.g); h.horda = true; h.hp = h.maxHp = Math.max(1, Math.round(h.maxHp * 0.35));
      }
      e.horda = true; e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * 0.35));
      return e;
    }
    if (this.piso >= 3 && Math.random() < 0.08) {
      const aura = ['rapido', 'escudo', 'vampirico'][Math.floor(Math.random() * 3)];
      e.elite = aura; e.hp = e.maxHp = e.maxHp * 2;
      if (aura === 'rapido') e.T = Object.assign({}, e.T, { speed: e.T.speed * 1.3 });
      if (aura === 'escudo') { e.arm = Math.round(e.arm * 1.6); e.rm = Math.round(e.rm * 1.6); }
      e.halo = this.add.circle(e.x, e.y, e.size * 0.8).setStrokeStyle(2, 0xd9b96a, 0.9).setDepth(0);
      e.nivelTxt.setText('★ Nv ' + e.nivel);
    }
    return e;
  }
  spawnEnemy(typeKey, x, y, group, extra) {
    let T = ENEMY_TYPES[typeKey];
    if (extra && T.boss) T = Object.assign({}, T, extra.nombre ? { nombre: extra.nombre } : {}, { boss: Object.assign({}, BOSS_EXTRAS, T.boss, extra.kit ? { kit: extra.kit } : {}) });
    const e = {
      type: typeKey, T, x, y, home: { x, y }, group, size: T.size,
      state: 'idle', stateUntil: 0, face: { x: -1, y: 0 }, aim: { x: -1, y: 0 },
      kb: { x: 0, y: 0 }, flashUntil: 0, nextShotAt: 0, dead: false
    };
    Object.assign(e, statsCriatura(T, this.piso, extra)); e.maxHp = e.hp;   // nivel, vida, golpe, armadura y RM (src/combate.js)
    e.nivelTxt = this.add.text(0, 0, 'Nv ' + e.nivel, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', fontStyle: '600', color: colorNivel(this.char.nivel, e.nivel), stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0.5).setDepth(6);
    e.ring = this.add.circle(x, y, T.aggroR).setStrokeStyle(1, 0xff5544, 0.07).setDepth(-1);   // zona de aggro
    e.spr = charSprite(this, x, y, T.sprite, T.scale).setDepth(1);
    e.top = e.spr.lpc ? 64 * e.spr.scaleY * 0.62 : e.spr.displayHeight * 0.68;   // altura sobre el centro (para barras y textos)
    e.eye = this.add.circle(0, 0, 3, 0x220000).setDepth(2).setVisible(false);
    e.barBg = this.add.rectangle(0, 0, T.size + 10, 5, 0x000000).setDepth(5);
    e.bar = this.add.rectangle(0, 0, T.size + 10, 5, T.boss ? 0xcc44ff : 0xff4444).setOrigin(0, 0.5).setDepth(5);
    e.stunText = this.add.text(0, 0, '¡ATURDIDO!', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '13px', color: '#9cf' }).setOrigin(0.5).setDepth(6).setVisible(false);
    if (T.melee) {
      e.zone = this.add.circle(0, 0, T.melee.hitR, WARN_COLOR, 0.15).setStrokeStyle(2, WARN_COLOR, 0.6).setDepth(0).setVisible(false);
      e.fill = this.add.circle(0, 0, T.melee.hitR, WARN_COLOR, 0.35).setDepth(0).setVisible(false);
    }
    if (T.boss) {
      e.aimLines = [0, 1, 2].map(() => this.add.rectangle(0, 0, 400, 5, 0xff5533, 0.5).setOrigin(0, 0.5).setDepth(1).setVisible(false));
      e.label = this.add.text(0, 0, '', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '15px', color: '#ff8866', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(7).setVisible(false);
      e.nextAtkAt = 0; e.attack = null; e.enraged = false; e.lungeHit = false;
    }
    if (T.ranged) e.aimLine = this.add.rectangle(0, 0, T.ranged.range, 4, 0xff5533, 0.55).setOrigin(0, 0.5).setDepth(1).setVisible(false);
    this.enemies.push(e);
    return e;
  }

  distTo(e) {   // distancia del jugador al borde del enemigo
    const h = e.size / 2;
    const nx = Phaser.Math.Clamp(this.player.x, e.x - h, e.x + h);
    const ny = Phaser.Math.Clamp(this.player.y, e.y - h, e.y + h);
    return Math.hypot(this.player.x - nx, this.player.y - ny);
  }
  distPointTo(px, py, e) {
    const h = e.size / 2;
    const nx = Phaser.Math.Clamp(px, e.x - h, e.x + h);
    const ny = Phaser.Math.Clamp(py, e.y - h, e.y + h);
    return Math.hypot(px - nx, py - ny);
  }
  nearestEnemy(range) {
    let best = null, bd = range;
    this.enemies.forEach(e => { const d = this.distTo(e); if (d <= bd && this.hasLOS(this.player.x, this.player.y, e.x, e.y)) { bd = d; best = e; } });   // solo si lo ves (sin paredes de por medio)
    return best;
  }
  // Objetivo para disparar: el marcado si está al alcance; si no, el más cercano al alcance
  resolveTarget(range) {
    if (this.target && !this.target.dead && this.distTo(this.target) <= range && this.hasLOS(this.player.x, this.player.y, this.target.x, this.target.y)) return this.target;
    return this.nearestEnemy(range);
  }
  selectAt(wx, wy) {   // clic sobre un enemigo = marcarlo
    let best = null, bd = 14;
    this.enemies.forEach(e => { const d = this.distPointTo(wx, wy, e); if (d <= bd) { bd = d; best = e; } });
    if (best) this.target = best;
  }
  alertGroup(e) {   // cada criatura despierta por su cuenta (no arrastra a la sala entera)
    if (e.state === 'idle') e.state = 'chase';   // las que vuelven a casa no se re-alertan
  }
  anyAlerted() { return this.enemies.some(e => e.state !== 'idle' && e.state !== 'return'); }

  // ================= Bucle principal =================
  update(time, delta) {
    if (this.panel.open) return;   // la pantalla del jugador pausa el juego
    if (this.over) {
      if (this.time.now - this.overAt > 700 && (Phaser.Input.Keyboard.JustDown(this.keys.ENTER) || Phaser.Input.Keyboard.JustDown(this.keys.E))) this.leaveToTown();
      return;
    }
    if (time < this.freezeUntil) return;   // congelamiento al golpear
    const dt = Math.min(delta, 50) / 1000;
    this.saveAcc = (this.saveAcc || 0) + dt; if (this.saveAcc > 5 && !this.leaving) { this.saveAcc = 0; this.char.hp = Math.ceil(this.hp); this.guardarMapa(); persist(); }   // autoguardado de la vida
    this.clock += delta;
    const now = this.clock;
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) this.mm.toggle();
    this.mm.update(now, this.player, [{ x: this.M.EXIT.x, y: this.M.EXIT.y, color: 0x66ddff, r: 3 }, { x: this.stairsPos.x, y: this.stairsPos.y, color: this.escaleraAbierta() ? 0xffd23a : 0x886633, r: 3 }, { x: this.chest.x, y: this.chest.y, color: 0xe0a040, r: 2 }].concat(this.marcasJefes ? this.marcasJefes.map(m => Object.assign({}, m, { color: this.jefeDescansa(m.jefeIdx) ? 0x6a6a7a : 0xe0602a })) : this.enemies.filter(e => e.mini && !e.dead).map(e => ({ x: e.x, y: e.y, color: 0xe0602a, r: 2.5 }))));   // guardianes menores sin vencer; si Ismael anotó el piso, cada guardián y jefe con su nombre
    this.chequeaLogros(now);
    if (Phaser.Input.Keyboard.JustDown(this.keys.T)) { if (this.recall) this.cancelarRecall('Cancelado'); else this.iniciarRecall(now); }
    if (this.recall) this.updateRecall(now);

    if (T.on && T.attackTap) { T.attackTap = false; this.clickAt = this.time.now; }   // toque corto del botón de ataque
    const pointer = T.on ? this.touchPointer() : this.input.activePointer;
    if (this.cls === 'mago') {   // mira: se ve a dónde irá la bola de fuego
      if (!this.mira) this.mira = this.add.graphics().setDepth(9);
      pointer.updateWorldPoint(this.cameras.main);
      const g = this.mira; g.clear();
      if (!this.over) { g.lineStyle(1, 0xffaa55, 0.8).strokeCircle(pointer.worldX, pointer.worldY, 9); g.lineBetween(pointer.worldX - 13, pointer.worldY, pointer.worldX - 5, pointer.worldY); g.lineBetween(pointer.worldX + 5, pointer.worldY, pointer.worldX + 13, pointer.worldY); g.lineBetween(pointer.worldX, pointer.worldY - 13, pointer.worldX, pointer.worldY - 5); g.lineBetween(pointer.worldX, pointer.worldY + 5, pointer.worldX, pointer.worldY + 13); }
    }
    pointer.updateWorldPoint(this.cameras.main);   // la cámara se mueve aunque el mouse esté quieto: recalcula el punto apuntado
    if (pointer.y < 515) this.lastAimWorld = { x: pointer.worldX, y: pointer.worldY };   // última zona apuntada fuera de la barra (para lanzar con clic en la barra)
    const aimAng = Math.atan2(pointer.worldY - this.player.y, pointer.worldX - this.player.x);

    this.updatePlayer(now, dt, pointer, aimAng);
    if (this.over) return;
    this.enemies.slice().forEach(e => { if (!e.dead && !this.over) this.updateEnemy(e, now, dt); });
    if (this.over) return;
    this.updateBruno(dt); this.updateTrampas();
    this.separateEnemies();
    this.updateProjectiles(now, dt);
    this.updateFlowP();
    this.updateEnemyShots(now, dt);
    this.updatePending(now);
    this.loot.update(dt);
    this.updateRespawns(now);
    this.updateCoins(dt);
    this.updateRegen(dt);
    this.updateExit();
    this.updateVisuals(now, aimAng);
  }

  // ---- Celular: no hay mouse, así que se apunta al objetivo marcado, al más cercano o hacia donde caminas ----
  touchPointer() {
    const dx = (this.keys.D.isDown || this.keys.RIGHT.isDown ? 1 : 0) - (this.keys.A.isDown || this.keys.LEFT.isDown ? 1 : 0), dy = (this.keys.S.isDown || this.keys.DOWN.isDown ? 1 : 0) - (this.keys.W.isDown || this.keys.UP.isDown ? 1 : 0);
    if (dx || dy) { const l = Math.hypot(dx, dy); this.touchFace = { x: dx / l, y: dy / l }; }
    const f = this.touchFace || { x: 1, y: 0 };
    const tg = (this.target && !this.target.dead && this.distTo(this.target) < 420) ? this.target : this.nearestEnemy(380);
    const x = tg ? tg.x : this.player.x + f.x * 120, y = tg ? tg.y : this.player.y + f.y * 120;
    return { worldX: x, worldY: y, x: 400, y: 0, updateWorldPoint() {}, leftButtonDown: () => T.attack };
  }
  // Datos para los botones táctiles (habilidades y recargas)
  touchInfo() {
    const C = CLASSES[this.cls], now = this.clock || 0;
    return {
      dodge: Math.max(0, Math.min(1, (this.dodgeReadyAt - now) / (this.dodgeCd || DODGE_CD))),
      skills: (this.slots || []).map(sl => {
        if (!sl || !sl.sk) return null;
        const i = C.skills.indexOf(sl.sk), cdTot = skillCd(this.char, sl.sk);
        return { label: sl.sk.corto || sl.sk.nombre, cd: Math.max(0, Math.min(1, ((this.skillReadyAt[i] || 0) - now) / cdTot)), sinMana: this.mana < skillCost(this.char, sl.sk) };
      })
    };
  }

  // ================= Jugador =================
  updatePlayer(now, dt, pointer, aimAng) {
    const C = CLASSES[this.cls];
    let dx = (this.keys.D.isDown || this.keys.RIGHT.isDown ? 1 : 0) - (this.keys.A.isDown || this.keys.LEFT.isDown ? 1 : 0);
    let dy = (this.keys.S.isDown || this.keys.DOWN.isDown ? 1 : 0) - (this.keys.W.isDown || this.keys.UP.isDown ? 1 : 0);
    if (dx || dy) { const l = Math.hypot(dx, dy); dx /= l; dy /= l; }

    const casting = now < this.castUntil;
    if (this.castFire && !casting) {
      this.castFire = false; this.empowered = false;
      const t = this.resolveTarget(ARROW.range + 60);
      if (t) this.fire(t, { color: 0xffdd33, r: 7, speed: ARROW.speed, damage: POWER.damage * (this.empMult || 1), knockback: 150, heavy: true, tipo: 'flecha_fuerte' });
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE) && now >= this.dodgeReadyAt && !casting) {
      const volt = this.cls === 'arquero' && this.char.nivel >= VOLTERETA.nivel;   // arquero nivel 7+: la esquiva pasa a ser la Voltereta
      if (volt && this.mana < VOLTERETA.mana) { if (now > (this.noManaAt || 0)) { this.noManaAt = now + 600; this.floatText(this.player.x, this.player.y - 34, 'Sin maná', '#88b0ff'); } }
      else {
        if (volt) {   // salto atrás (lejos de donde apuntas), invulnerable; la siguiente flecha básica es crítica
          this.dodgeDir = { x: -Math.cos(aimAng), y: -Math.sin(aimAng) };
          this.dodgeUntil = now + VOLTERETA.ms; this.dodgeReadyAt = now + VOLTERETA.cd; this.dodgeCd = VOLTERETA.cd; this.dodgeSpeed = VOLTERETA.dist / (VOLTERETA.ms / 1000);
          this.mana -= VOLTERETA.mana; this.updateMana(); this.voltCritHasta = now + VOLTERETA.ms + VOLTERETA.critMs;
          this.floatText(this.player.x, this.player.y - 34, 'Voltereta', '#ffe08a');
        } else {
          this.dodgeDir = (dx || dy) ? { x: dx, y: dy } : { x: Math.cos(aimAng), y: Math.sin(aimAng) };
          this.dodgeUntil = now + DODGE_MS; this.dodgeReadyAt = now + DODGE_CD; this.dodgeCd = DODGE_CD; this.dodgeSpeed = DODGE_SPEED;
        }
      }
    }
    const dodging = now < this.dodgeUntil;

    let vx, vy;
    if (dodging) { vx = this.dodgeDir.x * (this.dodgeSpeed || DODGE_SPEED); vy = this.dodgeDir.y * (this.dodgeSpeed || DODGE_SPEED); }
    else if (casting) { vx = 0; vy = 0; }
    else { vx = dx * PLAYER_SPEED; vy = dy * PLAYER_SPEED; }
    this.moveWalls(this.player, vx, vy, dt, PLAYER_R);
    const moving = dodging || (!casting && (dx !== 0 || dy !== 0));
    if (moving || dx !== 0 || dy !== 0) this.lastMoveAt = now;   // el guerrero necesita estar quieto un instante antes de pegar (evita golpear entre toques de tecla)

    // ---- Ataque básico (clic izquierdo) ----
    const wantsClick = (pointer.leftButtonDown() && pointer.y < 548) || (this.time.now - this.clickAt) < 150;
    if (this.cls === 'guerrero') {
      if (wantsClick && now >= this.attackReadyAt && !dodging && !moving && now - (this.lastMoveAt || 0) >= 220 && now >= (this.lockUntil || 0)) {   // el guerrero solo pega de pie y quieto
        this.clickAt = -1e9;
        this.attackReadyAt = now + SLASH.cd;
        this.pAtk = { at: now, ang: aimAng };
        this.swing(this.assistAim(aimAng, SLASH.range), SLASH.range, SLASH.arc, SLASH.damage, SLASH.knockback, 0xffffff, false);
      }
    } else {
      const spec = this.cls === 'arquero' ? ARROW : MISSILE;
      const t = this.resolveTarget(spec.range);
      if (wantsClick && t && now >= this.attackReadyAt && !dodging && !casting && (C.shootMoving || !moving)) {
        this.attackReadyAt = now + spec.cd;
        this.basicRanged(t);
      }
    }

    // ---- Habilidades (teclas 1 y 2) ----
    [this.keys.ONE, this.keys.TWO, this.keys.THREE, this.keys.FOUR, this.keys.FIVE, this.keys.SIX].forEach((key, slot) => {
      if (!this.slots[slot] || !this.slots[slot].sk) return;   // tecla sin habilidad
      const sk = this.slots[slot].sk, i = C.skills.indexOf(sk);   // i = habilidad (la tecla se puede reasignar)
      const porClic = this.slotClick === slot;   // respaldo: clic en el icono de la barra = apretar la tecla
      if ((Phaser.Input.Keyboard.JustDown(key) || porClic) && now >= this.skillReadyAt[i] && !dodging && !casting) {
        let ang = aimAng, ptr = pointer;
        if (porClic) {   // el mouse está sobre la barra: apunta al objetivo marcado, al más cercano o a donde apuntabas antes
          const tg = (this.target && !this.target.dead) ? this.target : this.nearestEnemy(380), lw = this.lastAimWorld || { x: this.player.x + 120, y: this.player.y };
          const ax = tg ? tg.x : lw.x, ay = tg ? tg.y : lw.y;
          ptr = { worldX: ax, worldY: ay, updateWorldPoint() {}, leftButtonDown: () => false };
          ang = Math.atan2(ay - this.player.y, ax - this.player.x);
        }
        const minCost = skillCost(this.char, sk), cost = sk.id === 'sangre' ? Math.max(minCost, this.mana) : minCost;   // Sed de sangre gasta toda la furia
        if (this.mana < minCost) { if (now > (this.noManaAt || 0)) { this.noManaAt = now + 600; this.floatText(this.player.x, this.player.y - 34, this.furia ? 'Sin furia' : 'Sin maná', this.furia ? '#ff9a6a' : '#88b0ff'); } }
        else if (this.castSkill(i, ang, ptr)) { this.skillReadyAt[i] = now + skillCd(this.char, C.skills[i]); this.mana -= cost; this.updateMana(); }
      }
    });
    this.slotClick = -1;
  }

  // Si hay un enemigo al alcance del tajo, el espadazo se orienta hacia el más cercano
  assistAim(aimAng, range) {
    const e = this.nearestEnemy(PLAYER_R + range);
    return e ? Math.atan2(e.y - this.player.y, e.x - this.player.x) : aimAng;
  }

  basicRanged(t) {
    if (this.cls === 'arquero') {
      if (this.empowered) {
        this.castFire = true;                       // sale tras un instante, mientras estás frenado
        this.castUntil = this.clock + POWER_CAST_MS;
        this.attackReadyAt = this.clock + POWER_CAST_MS + ARROW.cd;
      } else {
        const crit = (this.voltCritHasta || 0) > this.clock;   // tras la Voltereta: la siguiente flecha es crítica segura
        if (crit) this.voltCritHasta = 0;
        this.fire(t, { color: crit ? 0xffe08a : 0xcceecc, r: crit ? 6 : 4, speed: ARROW.speed, damage: ARROW.damage * (crit ? CRITICO : 1), knockback: 0, heavy: false, tipo: 'flecha' });
      }
    } else {
      this.fire(t, { color: 0xcc99ff, r: 5, speed: MISSILE.speed, damage: MISSILE.damage, knockback: 0, heavy: false, tipo: 'misil' });
    }
  }

  // Proyectil dirigido: siempre sigue a su objetivo
  fire(target, p) {
    const fx = target ? target.x - this.player.x : Math.cos(p.dir || 0), fy = target ? target.y - this.player.y : Math.sin(p.dir || 0);
    playAttack(this.pSpr, fx, fy, this.cls === 'arquero' ? 380 : 320);
    const dot = crearProyectil(this, this.player.x, this.player.y, p.tipo || 'flecha', target ? Math.atan2(fy, fx) : (p.dir || 0));
    this.projectiles.push(Object.assign({ dot, target, stunMs: 0 }, p));
  }

  castSkill(i, aimAng, pointer) {
    if (this.cls === 'guerrero') {
      if (i === 0) {   // Sed de sangre: convierte toda la furia en vida
        const heal = Math.min(this.maxHp - this.hp, Math.round(this.maxHp * FURIA.cura * this.mana * this.skillMult(0)));
        this.hp += heal; this.updateHp();
        this.floatText(this.player.x, this.player.y - 30, '+' + heal + ' vida', '#66ff88');
        brilloCura(this, this.pSpr, 1.3);
        return true;
      }
      if (i === 1) {   // Golpes furiosos: tres golpes fuertes en área alrededor del guerrero
        const t0 = this.clock, dur = FURIOSOS.gapMs * 2 + 350;
        this.castUntil = Math.max(this.castUntil, t0 + dur); this.lockUntil = t0 + dur;   // mientras dura, no puedes caminar, esquivar ni pegar básico
        this.pAtk = { at: t0, ang: aimAng };
        [0, 1, 2].forEach(k => this.time.delayedCall(k * FURIOSOS.gapMs, () => { if (!this.over) { this.pAtk = { at: this.clock, ang: k * 2.1 }; this.swing(0, FURIOSOS.range, 360, FURIOSOS.damage * this.skillMult(1), 0, 0xff9944, k === 2); } }));
        return true;
      }
      this.shockwave(); return true;
    }
    if (this.cls === 'arquero') {
      if (i === 0) { this.empowered = true; this.empMult = this.skillMult(0); return true; }
      if (i === 2) {   // Disparo múltiple: abanico de 5 flechas de 40°, 70 % del daño de la flecha cada una
        const n = 5, abre = Phaser.Math.DegToRad(40);
        for (let k = 0; k < n; k++) this.fire(null, { color: 0xcceecc, r: 4, speed: ARROW.speed, damage: ARROW.damage * 0.7 * this.skillMult(2), knockback: 0, heavy: false, dir: aimAng - abre / 2 + abre * k / (n - 1), recorrido: 0, alcance: ARROW.range + 70, tipo: 'flecha' });
        return true;
      }
      if (i === 4) {   // Trampa de púas: hasta 2; al pisarlas, 300 % en 80 px y enraízan 1,5 s
        pointer.updateWorldPoint(this.cameras.main);
        const dx = pointer.worldX - this.player.x, dy = pointer.worldY - this.player.y, d = Math.min(Math.hypot(dx, dy), 220) || 1;
        const x = this.player.x + dx / (Math.hypot(dx, dy) || 1) * d, y = this.player.y + dy / (Math.hypot(dx, dy) || 1) * d;
        if (!this.isFree(x, y, 8)) { this.floatText(this.player.x, this.player.y - 34, 'No cabe aquí', '#ff8866'); return false; }
        this.trampas = (this.trampas || []).filter(t => !t.fin);
        if (this.trampas.length >= 2) { const v = this.trampas.shift(); v.spr.destroy(); }
        const spr = this.add.star(x, y, 8, 5, 11, 0x8a8a98, 0.9).setStrokeStyle(2, 0xd9b96a).setDepth(0.6);
        this.trampas.push({ x, y, spr, mult: this.skillMult(4), fin: false });
        return true;
      }
      if (i === 5) {   // Lluvia de flechas: 8 golpes de 45 % en 4 s sobre una zona de 120 px
        pointer.updateWorldPoint(this.cameras.main);
        const dx = pointer.worldX - this.player.x, dy = pointer.worldY - this.player.y, hy = Math.hypot(dx, dy) || 1, d = Math.min(hy, 300);
        const x = this.player.x + dx / hy * d, y = this.player.y + dy / hy * d, m = this.skillMult(5);
        const zona = this.add.circle(x, y, 120, 0xd9b96a, 0.10).setStrokeStyle(2, 0xd9b96a, 0.6).setDepth(0.5);
        this.tweens.add({ targets: zona, alpha: 0.4, duration: 500, yoyo: true, repeat: 7 });
        for (let k = 0; k < 8; k++) this.time.delayedCall(k * 500, () => {
          if (this.over) return;
          const fl = this.add.rectangle(x + Phaser.Math.Between(-100, 100), y - 120, 2, 22, 0xe8e0c0).setDepth(6); this.tweens.add({ targets: fl, y: y + Phaser.Math.Between(-60, 60), duration: 220, onComplete: () => fl.destroy() });
          this.enemies.slice().forEach(q => { if (!q.dead && this.distPointTo(x, y, q) <= 120) { this.hitEnemy(q, Math.atan2(q.y - y, q.x - x), ARROW.damage * 0.45 * m, 0, 0, false); if (!q.dead) { const mm = q.T.stunMult || 1; q.slowPct = 0.2 * mm; q.slowUntil = this.clock + 700; } } });
        });
        this.time.delayedCall(4000, () => zona.destroy());
        return true;
      }
      if (i === 6) {   // Marca del cazador: +25 % de daño recibido durante 8 s; si muere marcado, cura y salta
        const t = this.resolveTarget(SKILL_RANGE);
        if (!t) return false;
        this.marcar(t); return true;
      }
      const t = this.resolveTarget(SKILL_RANGE);
      if (!t) return false;
      if (i === 3) {   // Flecha aturdidora: 250 % del daño, aturde 1,2 s y corta lo que cargaba
        this.fire(t, { color: 0xffd23a, r: 6, speed: PUSH.speed, damage: ARROW.damage * 2.5 * this.skillMult(3), knockback: 0, heavy: true, stunMs: 1200, tipo: 'flecha_fuerte' });
        return true;
      }
      this.fire(t, { color: 0xffffff, r: 6, speed: PUSH.speed, damage: PUSH.damage * this.skillMult(1), knockback: PUSH.knockback, heavy: true, lastre: true, tipo: 'flecha_fuerte' });
      return true;
    }
    if (i === 0) {
      pointer.updateWorldPoint(this.cameras.main);
      let ax = pointer.worldX, ay = pointer.worldY;
      // Ayuda de puntería: si el mouse queda cerca de una criatura, la bola va hacia ella
      let mejor = null, mejorD = 80;
      this.enemies.forEach(q => { if (q.dead) return; const d = Math.hypot(q.x - ax, q.y - ay); if (d < mejorD && Math.hypot(q.x - this.player.x, q.y - this.player.y) < FIREBALL.alcance + 40) { mejor = q; mejorD = d; } });
      if (mejor) { ax = mejor.x; ay = mejor.y; }
      const ang = Math.atan2(ay - this.player.y, ax - this.player.x);
      this.fire(null, { color: 0xff7722, r: 14, speed: FIREBALL.speed, damage: FIREBALL.damage * this.skillMult(0), knockback: 150, heavy: true, dir: ang, recorrido: 0, alcance: FIREBALL.alcance, tipo: 'fuego', elem: 'fuego' });
      return true;
    }
    this.startBlast(pointer);
    return true;
  }

  // ----- Guerrero -----
  swing(ang, range, arcDeg, damage, knockback, color, heavy) {
    const px = this.player.x, py = this.player.y, reach = PLAYER_R + range, half = Phaser.Math.DegToRad(arcDeg / 2);
    tajo(this, px, py, ang, reach, arcDeg, heavy);

    const hits = [];
    this.enemies.slice().forEach(e => {
      if (e.dead) return;
      const edge = this.distTo(e);
      const toE = Math.atan2(e.y - py, e.x - px);
      const angDiff = Math.abs(Phaser.Math.Angle.Wrap(toE - ang));
      if (edge <= reach && (angDiff <= half + 0.25 || edge < 4)) hits.push({ e, toE, edge });
    });
    // Espadazo básico: el objetivo marcado (o el más cercano) recibe el golpe completo; los demás, solo una parte
    const single = arcDeg === SLASH.arc && damage === SLASH.damage;
    if (single) { hits.sort((a, b) => (b.e === this.target) - (a.e === this.target) || a.edge - b.edge); hits.length = Math.min(hits.length, 1); }   // el espadazo básico pega a UNA sola criatura
    hits.forEach(h => this.hitEnemy(h.e, h.toE, damage, 0, knockback, heavy));
  }

  shockwave() {
    const px = this.player.x, py = this.player.y;
    playAttack(this.pSpr, 0, 1, 320);
    onda(this, px, py, SHOCK.radius);
    this.enemies.slice().forEach(e => {
      if (!e.dead && this.distTo(e) <= SHOCK.radius) this.hitEnemy(e, Math.atan2(e.y - py, e.x - px), SHOCK.damage, SHOCK.stunMs, 0, true);
    });
  }

  // ----- Mago: explosión en el punto del mouse (la zona aparece al lanzar) -----
  startBlast(pointer) {
    pointer.updateWorldPoint(this.cameras.main);
    const ang = Math.atan2(pointer.worldY - this.player.y, pointer.worldX - this.player.x);
    playAttack(this.pSpr, Math.cos(ang), Math.sin(ang), 380);
    const d = Math.min(Math.hypot(pointer.worldX - this.player.x, pointer.worldY - this.player.y), BLAST.maxDist);
    const pt = { x: this.player.x + Math.cos(ang) * d, y: this.player.y + Math.sin(ang) * d };
    for (let k = 1; k <= 20; k++) {   // la explosión no pasa de la pared: se detiene en el último punto libre
      const f = k / 20, x = this.player.x + Math.cos(ang) * d * f, y = this.player.y + Math.sin(ang) * d * f;
      if (!this.inFloor(x, y) || this.hitsObstacle(x, y, 6)) { const g = Math.max(0, (k - 1) / 20); pt.x = this.player.x + Math.cos(ang) * d * g; pt.y = this.player.y + Math.sin(ang) * d * g; break; }
    }
    const zone = this.add.circle(pt.x, pt.y, BLAST.radius, 0xff9944, 0.18).setStrokeStyle(2, 0xff9944, 0.8).setDepth(3);
    const fill = this.add.circle(pt.x, pt.y, BLAST.radius, 0xff9944, 0.4).setDepth(3).setScale(0.01);
    this.tweens.add({ targets: fill, scale: 1, duration: BLAST.delayMs });
    this.pending.push({ at: this.clock + BLAST.delayMs, x: pt.x, y: pt.y, zone, fill, quedan: BLAST.golpes });
  }
  updatePending(now) {
    this.pending = this.pending.filter(b => {
      if (now < b.at) return true;
      if (b.quedan === BLAST.golpes) { b.zone.destroy(); b.fill.destroy(); }
      const boom = this.add.circle(b.x, b.y, BLAST.radius, 0xffcc44, 0.6).setDepth(4);
      this.tweens.add({ targets: boom, alpha: 0, scale: 1.25, duration: 250, onComplete: () => boom.destroy() });
      this.enemies.slice().forEach(e => {
        if (!e.dead && this.distPointTo(b.x, b.y, e) <= BLAST.radius) this.hitEnemy(e, Math.atan2(e.y - b.y, e.x - b.x), BLAST.damage * this.skillMult(1), 0, 250, true, 'fuego');
      });
      b.quedan--;
      if (b.quedan > 0) { b.at = now + BLAST.gapMs; return true; }   // segunda explosión en la misma zona
      return false;
    });
  }

  // ----- Proyectiles del jugador -----
  updateProjectiles(now, dt) {
    this.projectiles = this.projectiles.filter(p => {
      if (p.dir !== undefined) {   // disparo apuntado: vuela recto hacia donde apuntaste y pega al primero que toca
        const step = p.speed * dt;
        p.dot.x += Math.cos(p.dir) * step; p.dot.y += Math.sin(p.dir) * step; p.recorrido += step;
        moverProyectil(this, p.dot, p.dir, dt);
        if (p.recorrido > p.alcance || !this.inFloor(p.dot.x, p.dot.y) || this.hitsObstacle(p.dot.x, p.dot.y, 3)) { p.dot.destroy(); return false; }
        const h = this.enemies.find(q => !q.dead && this.distPointTo(p.dot.x, p.dot.y, q) < p.r + 8);
        if (h) { this.hitEnemy(h, p.dir, p.damage, 0, p.knockback, p.heavy, p.elem); if (p.elem === 'fuego') this.salpicadura(h, p.dir); p.dot.destroy(); return false; }
        return true;
      }
      const e = p.target;
      if (e.dead) { p.dot.destroy(); return false; }
      const ang = Math.atan2(e.y - p.dot.y, e.x - p.dot.x);
      const vx = Math.cos(ang) * p.speed, vy = Math.sin(ang) * p.speed;
      p.dot.x += vx * dt; p.dot.y += vy * dt;
      moverProyectil(this, p.dot, ang, dt);
      if (!this.inFloor(p.dot.x, p.dot.y) || this.hitsObstacle(p.dot.x, p.dot.y, 3)) { p.dot.destroy(); return false; }   // las paredes y los objetos detienen los disparos
      if (this.distPointTo(p.dot.x, p.dot.y, e) < p.r) {
        this.hitEnemy(e, Math.atan2(vy, vx), p.damage, p.stunMs, p.knockback, p.heavy, p.elem);
        if (p.tipo === 'flecha' && this.cls === 'arquero' && !this.furia) { this.mana = Math.min(this.maxMana, this.mana + MANA_POR_FLECHA); this.updateMana(); }   // cada flecha que acierta devuelve maná
        impacto(this, p.dot.x, p.dot.y, p.tipo, ang);
        if (p.lastre) this.circuloLastre(e.x, e.y);   // flecha lastrante: círculo de ralentización en el punto de impacto
        p.dot.destroy();
        return false;
      }
      return true;
    });
  }

  // Bola de fuego: al chocar explota y daña a los cercanos (el objetivo ya recibió el golpe completo)
  salpicadura(h, dir) {
    explosionFuego(this, h.x, h.y, FIREBALL.splashRadio);
    this.enemies.slice().forEach(q => { if (!q.dead && q !== h && this.distPointTo(h.x, h.y, q) <= FIREBALL.splashRadio) this.hitEnemy(q, Math.atan2(q.y - h.y, q.x - h.x), FIREBALL.splashDano * this.skillMult(0), 0, 120, false, 'fuego'); });
  }
  // Flecha lastrante del arquero: la flecha pega al objetivo; donde impacta queda un círculo que ralentiza a todos los monstruos dentro (sin daño ni empuje extra).
  circuloLastre(x, y) {
    const R = PUSH.slowRadio;
    const g = this.add.graphics().setDepth(0.8);   // círculo sobrio a ras de suelo, azulado tenue, que se desvanece
    g.fillStyle(0x9fb4d8, 0.14); g.fillCircle(x, y, R);
    g.lineStyle(1, 0xc8d6ee, 0.35); g.strokeCircle(x, y, R);
    this.tweens.add({ targets: g, alpha: 0, duration: 700, ease: 'Sine.easeIn', onComplete: () => g.destroy() });
    this.enemies.forEach(q => { if (!q.dead && this.distPointTo(x, y, q) <= R) this.ralentizar(q); });
  }
  // Ralentización: los jefes la resisten a medias (mismo factor que el aturdimiento)
  ralentizar(e) {
    if (e.dead) return;
    const m = e.T.stunMult || 1;
    e.slowPct = PUSH.slowPct * m;
    e.slowUntil = this.clock + PUSH.slowMs;
  }

  // elemHab: elemento de la habilidad ('fuego' = todo el golpe es fuego); si no, el arma puede convertir parte del golpe en fuego o hielo
  hitEnemy(e, dirAng, damage, stunMs = 0, knockback = 0, heavy = false, elemHab = null) {
    if (e.dead) return;
    const T = e.T, st = statsOf(this.char);
    const crit = st.crit > 0 && Math.random() < st.crit;   // crítico: solo desde armas épicas (o habilidades, a futuro)
    const elem = elemHab || (st.elemFuego > 0 ? 'fuego' : st.elemHielo > 0 ? 'hielo' : null), fElem = elemHab ? 1 : (st.elemFuego || st.elemHielo || 0);
    damage = danoFinal(damage * this.dmgMult * (e.marcaHasta > this.clock ? 1.25 : 1) * (crit ? CRITICO : 1), { tipo: tipoDanoClase(this.cls), nivelAtacante: this.char.nivel, nivelDefensor: e.nivel, arm: e.arm, rm: e.rm, elem, fElem, res: T.res, pen: st.pen });
    e.hp = Math.max(0, e.hp - damage);
    if (st.robo > 0 && damage > 0) { const h = Math.min(this.maxHp - this.hp, Math.max(1, Math.round(damage * st.robo))); if (h > 0 && this.hp > 0) { this.hp += h; this.updateHp(); } }   // robo de vida (pasiva del arquero)
    if (this.furia) { this.mana = Math.min(this.maxMana, this.mana + damage * FURIA.porGolpe); this.lastCombatAt = this.clock; this.updateMana(); }   // furia: 50 % del daño que pegas
    e.flashUntil = this.clock + FLASH_MS;
    const kbm = T.kbMult === undefined ? 1 : T.kbMult;
    e.kb = { x: Math.cos(dirAng) * knockback * kbm, y: Math.sin(dirAng) * knockback * kbm };
    this.alertGroup(e);
    if (e.state === 'idle') e.state = 'chase';   // un monstruo que regresa a su sitio no vuelve a perseguir
    if (stunMs > 0 && e.hp > 0) {
      const interrupted = e.state === 'windup' || e.state === 'lunge';   // el aturdimiento cancela el ataque en curso
      e.state = 'stun'; e.stateUntil = this.clock + stunMs * (T.stunMult || 1);
      e.attack = null; e.windupTotal = 0; e.lungeHit = true; this.quitarAviso(e);
      e.nextAtkAt = Math.max(e.nextAtkAt || 0, e.stateUntil + 500);        // y tarda un poco en volver a atacar
      e.nextShotAt = Math.max(e.nextShotAt || 0, e.stateUntil + 400);
      if (interrupted) {
        const c = this.add.text(e.x, e.y - e.top - 24, '¡CANCELADO!', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '16px', color: '#ffee66', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(9);
        this.tweens.add({ targets: c, y: c.y - 24, alpha: 0, duration: 800, onComplete: () => c.destroy() });
      }
    }

    const num = this.add.text(e.x + Phaser.Math.Between(-8, 8), e.y - e.top - 8, '-' + damage + (crit ? '!' : ''),
      { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: heavy || crit ? '20px' : '15px', color: crit ? '#ffb347' : heavy ? '#ffdd66' : '#ffffff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: num, y: num.y - 28, alpha: 0, duration: 650, onComplete: () => num.destroy() });
    if (heavy) {
      this.freezeUntil = this.time.now + HITSTOP_MS;
      this.cameras.main.shake(SHAKE_MS, SHAKE_POWER);
    }
    if (e.hp === 0) this.killEnemy(e);
  }

  killEnemy(e) {
    if (e.marcaHasta > this.clock) {   // murió marcado: curas, recuperas maná y la marca salta al más cercano
      const h = Math.min(this.maxHp - this.hp, Math.round(this.maxHp * 0.15)); if (h > 0) { this.hp += h; this.updateHp(); }
      this.mana = Math.min(this.maxMana, this.mana + 20); this.updateMana();
      this.floatText(this.player.x, this.player.y - 34, '+' + h + ' vida · +20 maná', '#ffd23a');
      const sig = this.enemies.filter(q => q !== e && !q.dead && Math.hypot(q.x - e.x, q.y - e.y) < 400).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
      e.marcaHasta = 0; if (e.marcaSpr) { e.marcaSpr.destroy(); e.marcaSpr = null; }
      if (sig) this.marcar(sig);
    }
    e.dead = true;
    this.enemies = this.enemies.filter(x => x !== e);
    if (this.target === e) this.target = null;
    [e.ring, e.eye, e.barBg, e.bar, e.nivelTxt, e.stunText, e.zone, e.fill, e.aimLine, e.label, e.halo].forEach(o => o && o.destroy());
    if (e.aimLines) e.aimLines.forEach(l => l.destroy());
    if (!e.minion) {   // los zombis levantados por un jefe no dan experiencia ni botín
      regMuerte(e.type);
      if (!e.horda) { this.dropGold(e); this.dropPotion(e); if (e.elite) { this.dropGold(e); this.dropGold(e); } }   // las hordas no sueltan oro ni pociones; el élite, más oro
      this.gainXp(Math.round(e.T.xp * this.pisoCfg.xp * (e.elite ? 2 : e.horda ? 0.4 : 1)), e.x, e.y);
      if (!e.horda) this.dropHueso(e);
      if (!e.T.boss && !e.horda) { this.dropEquipo(e); if (e.elite) { this.dropEquipo(e); this.dropHueso(e); } }   // 1 % (ver BOTIN_EQUIPO); el élite tira otra vez
      if (!e.T.boss) { const k = this.char.cripta.kills; k[this.piso] = (k[this.piso] || 0) + 1; }
    }
    if (e.sp && !e.T.boss) this.respawns.push({ at: this.clock + RESPAWN_MS, sp: e.sp });
    if (playDeath(e.spr)) {   // cae al suelo y se desvanece
      e.spr.clearTint().setDepth(0.9);
      this.tweens.add({ targets: e.spr, alpha: 0, delay: 900, duration: 600, onComplete: () => e.spr.destroy() });
    } else {
      e.spr.anims.stop();
      e.spr.setTintFill(0xffffff);
      this.tweens.add({ targets: e.spr, alpha: 0, scale: e.T.scale * 1.3, duration: 300, onComplete: () => e.spr.destroy() });
    }
    if (e.T.boss) this.onBossDown(e);
  }

  // ================= IA de enemigos =================
  updateEnemy(e, now, dt) {
    const T = e.T, P = this.player;
    const ex = P.x - e.x, ey = P.y - e.y;
    const dist = Math.hypot(ex, ey) || 1;
    const dirToP = { x: ex / dist, y: ey / dist };

    // Jefe: se enfurece con menos de la mitad de la vida
    if (T.boss && !e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      const t = this.add.text(e.x, e.y - 50, '¡EL JEFE SE ENFURECE!', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '20px', color: '#ff5555', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(9);
      this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 1600, onComplete: () => t.destroy() });
      this.cameras.main.shake(300, 0.01);
    }

    // Despertar: el jugador entra en su zona
    if (e.state === 'idle') {
      if (dist <= T.aggroR) this.alertGroup(e);
    }

    if (e.state === 'idle') {
      // quieto en su lugar
    } else if (e.state === 'return') {
      const hx = e.home.x - e.x, hy = e.home.y - e.y, hd = Math.hypot(hx, hy);
      if (hd < 6) { if (e.hp < e.maxHp) brilloCura(this, e.spr, 0.8); e.state = 'idle'; e.hp = e.maxHp; e.retSince = 0; }
      else {
        if (!e.retSince) e.retSince = now;
        if (now - e.retSince > 15000) { e.x = e.home.x; e.y = e.home.y; e.retSince = 0; }   // por si algo lo traba: vuelve de golpe
        let d = { x: hx / hd, y: hy / hd };
        if (!this.hasLOS(e.x, e.y, e.home.x, e.home.y)) { e.homeFlow = e.homeFlow || this.bfs(e.home.x, e.home.y); d = this.stepDir(e.homeFlow, e, e.home) || d; }   // rodea paredes y pilares
        e.face = d; this.moveWalls(e, d.x * T.speed * 1.6, d.y * T.speed * 1.6, dt, e.size / 2);
      }
    } else if (e.state === 'chase') {
      const homeD = Math.hypot(e.x - e.home.x, e.y - e.home.y);
      const pHome = Math.hypot(P.x - e.home.x, P.y - e.home.y);
      if (homeD > T.leashR || pHome > T.leashR + 120) { e.state = 'return'; }
      else if (T.boss) { const los = e.los = this.hasLOS(e.x, e.y, P.x, P.y); this.bossChase(e, now, dt, dist, dirToP, los ? dirToP : (this.stepDir(this.flowP, e, P) || dirToP)); }
      else if (T.melee) {
        const los = this.hasLOS(e.x, e.y, P.x, P.y), mv = los ? dirToP : (this.stepDir(this.flowP, e, P) || dirToP);
        e.face = mv;
        // Combate cuerpo a cuerpo: se pega al jugador y lo golpea seguido con golpes básicos; cada 3.º golpe es fuerte y avisa
        if (dist > T.melee.reach * 0.8) this.moveWalls(e, mv.x * T.speed, mv.y * T.speed, dt, e.size / 2);
        if (dist < T.melee.reach && los && now >= (e.nextBasicAt || 0)) {
          e.hits = (e.hits || 0) + 1; e.heavy = e.hits % 3 === 0;
          const w = e.heavy ? T.melee.windup : 380;
          e.state = 'windup'; e.stateUntil = now + w; e.windupTotal = w;
        }
      } else if (T.ranged) {
        const R = T.ranged, los = this.hasLOS(e.x, e.y, P.x, P.y);
        e.face = dirToP;
        if (!los) { const mv = this.stepDir(this.flowP, e, P) || dirToP; e.face = mv; this.moveWalls(e, mv.x * T.speed, mv.y * T.speed, dt, e.size / 2); }   // sin línea de visión: rodea la pared hasta verte
        else if (dist > R.preferred + 40) this.moveWalls(e, dirToP.x * T.speed, dirToP.y * T.speed, dt, e.size / 2);
        else if (dist < R.min) this.moveWalls(e, -dirToP.x * T.speed, -dirToP.y * T.speed, dt, e.size / 2);
        if (los && dist <= R.range && now >= e.nextShotAt) {
          e.state = 'windup'; e.stateUntil = now + R.windup; e.aim = dirToP;   // fija la dirección: se puede esquivar
        }
      }
    } else if (e.state === 'windup') {
      if (now >= e.stateUntil) {
        e.strikeAt = now;
        if (T.boss) {
          this.bossStrike(e, now, dist);
        } else if (T.melee) {
          const M = T.melee;
          if (e.heavy) {   // golpe fuerte (avisado)
            const ring = this.add.circle(e.x, e.y, M.hitR, 0xff5533, 0.45).setDepth(4);
            this.tweens.add({ targets: ring, alpha: 0, duration: 160, onComplete: () => ring.destroy() });
            if (dist <= M.hitR) this.hurtPlayer(now, M.damage, e);
            e.state = 'recover'; e.stateUntil = now + M.recover; e.nextBasicAt = now + M.recover + 300;
          } else {   // golpe básico: rápido y más débil
            const sl = this.add.circle(e.x + e.face.x * M.reach * 0.6, e.y + e.face.y * M.reach * 0.6, 14, 0xffcc99, 0.5).setDepth(4);
            this.tweens.add({ targets: sl, alpha: 0, scale: 1.6, duration: 130, onComplete: () => sl.destroy() });
            if (dist <= M.reach + 16) this.hurtPlayer(now, Math.max(1, Math.round(M.damage * 0.45)), e);
            e.state = 'recover'; e.stateUntil = now + 350; e.nextBasicAt = now + 1600;
          }
        } else {
          const R = T.ranged;
          if (this.hasLOS(e.x, e.y, P.x, P.y)) {   // solo dispara si te ve
            const dot = this.add.circle(e.x, e.y, 5, 0xff7744).setDepth(4);
            this.enemyShots.push({ dot, vx: e.aim.x * R.projSpeed, vy: e.aim.y * R.projSpeed, damage: R.damage, born: now, src: e, tipo: T.magico ? 'magico' : 'fisico', elem: T.magico ? T.elem || null : null });
            e.nextShotAt = now + R.cd;
          } else e.nextShotAt = now + 400;
          e.state = 'recover'; e.stateUntil = now + R.recover;
        }
      }
    } else if (e.state === 'lunge') {
      const L = T.boss.lunge;
      this.moveWalls(e, e.aim.x * L.speed, e.aim.y * L.speed, dt, e.size / 2);
      if (!e.lungeHit && dist < e.size / 2 + PLAYER_R + 6) { e.lungeHit = true; this.hurtPlayer(now, L.damage, e); }
      if (now >= e.stateUntil) this.bossRecover(e, now, 900);
    } else if (e.state === 'recover' || e.state === 'stun') {
      if (now >= e.stateUntil) e.state = 'chase';
    }

    // Empuje recibido
    if (e.kb.x || e.kb.y) {
      this.moveWalls(e, e.kb.x, e.kb.y, dt, e.size / 2, true);
      const damp = Math.pow(0.002, dt);
      e.kb.x *= damp; e.kb.y *= damp;
      if (Math.abs(e.kb.x) < 1 && Math.abs(e.kb.y) < 1) e.kb = { x: 0, y: 0 };
    }
  }

  // ----- Jefe -----
  bossChase(e, now, dt, dist, dirToP, mv) {
    const T = e.T, B = T.boss;
    e.face = mv || dirToP;
    const vel = T.speed * (e.enraged ? 1.3 : 1);
    if (B.estilo === 'distancia' && e.los) {   // arqueros y magos: guardan distancia y se mueven de lado
      const D = B.dist;
      if (dist < D.min) this.moveWalls(e, -dirToP.x * vel * 1.1, -dirToP.y * vel * 1.1, dt, e.size / 2);
      else if (dist > D.preferred + 60) this.moveWalls(e, dirToP.x * vel, dirToP.y * vel, dt, e.size / 2);
      else {
        if (!e.ladoHasta || now > e.ladoHasta) { e.lado = Math.random() < 0.5 ? -1 : 1; e.ladoHasta = now + 1400 + Math.random() * 1200; }
        this.moveWalls(e, -dirToP.y * e.lado * vel * 0.45, dirToP.x * e.lado * vel * 0.45, dt, e.size / 2);
      }
    } else if (dist > 62 || !e.los) this.moveWalls(e, (mv || dirToP).x * vel, (mv || dirToP).y * vel, dt, e.size / 2);
    if (now < e.nextAtkAt) {   // entre habilidades, golpea con ataques básicos si está pegado
      if (dist < T.melee.reach && now >= (e.nextBasicAt || 0)) { e.attack = 'basic'; e.aim = dirToP; e.state = 'windup'; e.windupTotal = 260; e.stateUntil = now + 260; }
      else if (B.tiro && e.los && dist < B.dist.range && now >= (e.nextBasicAt || 0)) { e.attack = 'tiro'; e.aim = dirToP; e.state = 'windup'; e.windupTotal = B.tiro.windup; e.stateUntil = now + B.tiro.windup; }   // disparo básico entre habilidades
      return;
    }
    const kit = B.kit || ['slam', 'lunge', 'fan', 'nova'], has = k => kit.includes(k), opts = [];
    if (dist < T.melee.reach) {   // pegado al jugador
      if (has('slam')) opts.push('slam', 'slam');
      if (has('fan')) opts.push('fan');
      if (has('stomp')) opts.push('stomp');
      if (has('spit')) opts.push('spit');
    } else {
      if (has('lunge') && e.los && dist > 110 && dist < 460) opts.push('lunge');
      if (has('chain') && e.los && dist > 130 && dist < B.chain.range - 20) opts.push('chain', 'chain');
      if (has('fan') && e.los && dist < 420) opts.push('fan');
      if (has('spit') && e.los && dist < 460) opts.push('spit', 'spit');
      if (has('stomp') && dist < 320) opts.push('stomp');
    }
    if (has('volley') && e.los && dist < 520) opts.push('volley');
    if (has('snipe') && e.los && dist > 150 && dist < 600) opts.push('snipe');
    if (has('orb') && e.los && dist < 520) opts.push('orb', 'orb');
    if (has('blink') && dist < (B.dist ? B.dist.min + 20 : 160)) opts.push('blink', 'blink');   // lo acorralaron: se teletransporta
    if (has('nova') && B.novaCerca && !e.enraged && e.los && dist < 220) opts.push('nova');
    if (has('summon') && dist < 520 && now >= (e.nextSummonAt || 0) && this.enemies.filter(x => x.minion && !x.dead).length < 3) opts.push('summon');
    if (e.enraged && has('nova') && e.los) opts.push('nova');
    if (!opts.length) return;
    const a = Phaser.Utils.Array.GetRandom(opts);
    const base = { slam: T.melee.windup, lunge: B.lunge.windup, chain: B.chain && B.chain.windup, fan: B.fan.windup, nova: B.nova.windup, stomp: B.stomp && B.stomp.windup, spit: B.spit && B.spit.windup, summon: B.summon && B.summon.windup, volley: B.volley && B.volley.windup, snipe: B.snipe && B.snipe.windup, orb: B.orb && B.orb.windup, blink: B.blink && B.blink.windup }[a];
    const w = base * (e.enraged ? 0.8 : 1);
    e.attack = a; e.aim = dirToP; e.state = 'windup'; e.windupTotal = w; e.stateUntil = now + w;
    if (a === 'snipe') {   // tiro cargado: una línea tenue marca hacia dónde va a disparar (se puede esquivar)
      const g = this.add.graphics().setDepth(3);
      g.lineStyle(2, 0xe8dcb0, 0.35).lineBetween(e.x, e.y, e.x + e.aim.x * 640, e.y + e.aim.y * 640);
      e.aviso = g; this.tweens.add({ targets: g, alpha: { from: 0.3, to: 1 }, duration: w });
    }
  }
  quitarAviso(e) { if (e.aviso) { this.tweens.killTweensOf(e.aviso); e.aviso.destroy(); e.aviso = null; } }
  bossRecover(e, now, ms) {
    e.state = 'recover'; e.stateUntil = now + ms;
    e.nextAtkAt = e.stateUntil + e.T.boss.gap * (e.enraged ? 0.5 : 1);
  }
  bossShot(e, ang, speed, damage, color = 0xbb55ff, op = {}) {
    let dot;
    if (op.flecha) dot = this.add.rectangle(e.x, e.y, 22, 3, 0xe6d8b0).setRotation(ang).setDepth(4);   // flecha
    else if (op.orbe) { dot = this.add.circle(e.x, e.y, op.r || 10, 0x9a7cff, 0.9).setDepth(4).setStrokeStyle(3, 0xc9b8ff, 0.5); this.tweens.add({ targets: dot, scale: { from: 0.9, to: 1.1 }, yoyo: true, repeat: -1, duration: 300 }); }
    else dot = this.add.circle(e.x, e.y, 6, color).setDepth(4);
    const tipo = op.flecha ? 'fisico' : (op.orbe || e.T.tipo === 'mago' || e.attack === 'nova' || e.attack === 'spit') ? 'magico' : 'fisico';   // flechas = físico; orbes, anillos y ácido = mágico
    this.enemyShots.push({ dot, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, damage, born: this.clock, r: op.r || 5, vida: op.vida || 2500, src: e, tipo, elem: tipo === 'magico' ? e.T.elem || null : null });
  }
  // Proyectil propio del jefe (flecha u orbe) o el de siempre
  bossProy(e, ang, speed, damage, color) { const pr = e.T.boss.proyectil; this.bossShot(e, ang, speed, damage, color, pr === 'flecha' ? { flecha: true } : pr === 'orbe' ? { orbe: true, r: 8 } : {}); }
  bossStrike(e, now, dist) {
    const T = e.T, B = T.boss;
    if (e.attack === 'basic') {
      const sl = this.add.circle(e.x + e.aim.x * T.melee.reach * 0.6, e.y + e.aim.y * T.melee.reach * 0.6, 20, 0xffcc99, 0.5).setDepth(4);
      this.tweens.add({ targets: sl, alpha: 0, scale: 1.7, duration: 140, onComplete: () => sl.destroy() });
      if (dist <= T.melee.reach + 18) this.hurtPlayer(now, Math.max(1, Math.round(T.melee.damage * 0.35)), e);
      e.state = 'recover'; e.stateUntil = now + 300; e.nextBasicAt = now + 1200;
    } else if (e.attack === 'slam') {
      const ring = this.add.circle(e.x, e.y, T.melee.hitR, 0xff5533, 0.45).setDepth(4);
      this.tweens.add({ targets: ring, alpha: 0, duration: 160, onComplete: () => ring.destroy() });
      if (dist <= T.melee.hitR) this.hurtPlayer(now, T.melee.damage, e);
      this.bossRecover(e, now, T.melee.recover);
    } else if (e.attack === 'lunge') {
      e.state = 'lunge'; e.stateUntil = now + B.lunge.dur; e.lungeHit = false;
    } else if (e.attack === 'chain') {   // cadenas: línea recta; si te alcanzan, te arrastran y te aturden
      const L = B.chain, px = this.player.x - e.x, py = this.player.y - e.y;
      const along = px * e.aim.x + py * e.aim.y, perp = Math.abs(px * e.aim.y - py * e.aim.x);
      const gfx = this.add.graphics().setDepth(5);
      const hit = along > 0 && along < L.range && perp < PLAYER_R + 12 && now >= this.dodgeUntil;
      const largo = hit ? Math.min(along, L.range) : L.range;
      gfx.lineStyle(4, 0xb8b8c8, 1).lineBetween(e.x, e.y, e.x + e.aim.x * largo, e.y + e.aim.y * largo);
      this.tweens.add({ targets: gfx, alpha: 0, duration: 420, onComplete: () => gfx.destroy() });
      if (hit) {
        this.hurtPlayer(now, L.damage, e);
        this.lockUntil = now + L.stunMs; this.castUntil = Math.max(this.castUntil, now + L.stunMs); this.dodgeUntil = 0;
        this.floatText(this.player.x, this.player.y - 36, '¡ATRAPADO!', '#cfcfe8');
        const dist = e.size / 2 + PLAYER_R + 14, tx = e.x + e.aim.x * dist, ty = e.y + e.aim.y * dist;
        if (this.isFree(tx, ty, PLAYER_R)) this.tweens.add({ targets: this.player, x: tx, y: ty, duration: 200, ease: 'Quad.easeIn' });
        this.bossRecover(e, now, 600);
      } else this.bossRecover(e, now, 1100);   // falló: queda expuesto
    } else if (e.attack === 'tiro') {   // disparo básico de arqueros y magos
      if (e.los) this.bossProy(e, Math.atan2(e.aim.y, e.aim.x), B.proyectil === 'flecha' ? 420 : 260, Math.max(4, Math.round(T.melee.damage * 0.4)));
      e.state = 'recover'; e.stateUntil = now + 260; e.nextBasicAt = now + B.tiro.cd;
    } else if (e.attack === 'snipe') {   // tiro cargado: rápido y fuerte, en la línea marcada
      this.quitarAviso(e);
      this.bossShot(e, Math.atan2(e.aim.y, e.aim.x), B.snipe.speed, B.snipe.damage, 0, { flecha: true, r: 7 });
      this.bossRecover(e, now, 900);
    } else if (e.attack === 'volley') {   // lluvia de flechas: marca zonas en el suelo y caen al rato
      const V = B.volley, P = this.player;
      for (let i = 0; i < V.count; i++) {
        const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 50 + Math.random() * V.spread;
        const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
        if (!this.inFloor(x, y)) continue;
        const marca = this.add.circle(x, y, V.radius).setStrokeStyle(2, 0xe8dcb0, 0.55).setDepth(0.5);
        const rel = this.add.circle(x, y, V.radius, 0xe8dcb0, 0.18).setDepth(0.5).setScale(0.05);
        this.tweens.add({ targets: rel, scale: 1, duration: V.delay });
        this.time.delayedCall(V.delay, () => {
          marca.destroy(); rel.destroy();
          if (this.over) return;
          for (let k = 0; k < 5; k++) { const f = this.add.rectangle(x + (Math.random() - 0.5) * V.radius, y + (Math.random() - 0.5) * V.radius - 30, 3, 16, 0xe6d8b0).setDepth(4); this.tweens.add({ targets: f, y: f.y + 30, alpha: 0, duration: 160, onComplete: () => f.destroy() }); }
          if (Math.hypot(this.player.x - x, this.player.y - y) < V.radius + PLAYER_R * 0.5) this.hurtPlayer(this.clock, V.damage, e);
        });
      }
      this.bossRecover(e, now, 700);
    } else if (e.attack === 'orb') {   // orbe lento y grande (si hay varios, en abanico)
      const O = B.orb, base = Math.atan2(e.aim.y, e.aim.x), n = O.count + (e.enraged ? 1 : 0), h = (n - 1) / 2;
      for (let i = 0; i < n; i++) this.bossShot(e, base + (i - h) * 0.35, O.speed, O.damage, 0, { orbe: true, r: O.r, vida: 4200 });
      this.bossRecover(e, now, 650);
    } else if (e.attack === 'blink') {   // se teletransporta lejos del jugador
      const P = this.player, D = B.blink.dist;
      let dest = null;
      for (let k = 0; k < 14 && !dest; k++) {
        const a = Math.atan2(e.y - P.y, e.x - P.x) + (Math.random() - 0.5) * 2.4, x = P.x + Math.cos(a) * D, y = P.y + Math.sin(a) * D;
        if (this.isFree(x, y, e.size / 2 + 4) && this.hasLOS(P.x, P.y, x, y) && Math.hypot(x - e.home.x, y - e.home.y) < e.T.leashR - 120) dest = { x, y };
      }
      if (dest) {
        const humo = (x, y) => { const c = this.add.circle(x, y, 26, 0x9a7cff, 0.35).setDepth(4); this.tweens.add({ targets: c, scale: 1.8, alpha: 0, duration: 380, onComplete: () => c.destroy() }); };
        humo(e.x, e.y); e.x = dest.x; e.y = dest.y; humo(e.x, e.y);
      }
      this.bossRecover(e, now, 450);
    } else if (e.attack === 'fan') {
      const base = Math.atan2(e.aim.y, e.aim.x);
      [-1, 0, 1].forEach(k => this.bossProy(e, base + k * B.fan.spread, B.fan.speed, B.fan.damage));
      this.bossRecover(e, now, 600);
    } else if (e.attack === 'spit') {   // escupe ácido: abanico ancho y lento
      const base = Math.atan2(e.aim.y, e.aim.x), S = B.spit, h = (S.count - 1) / 2;
      for (let i = 0; i < S.count; i++) this.bossShot(e, base + (i - h) * S.spread, S.speed, S.damage, 0x88dd33);
      this.bossRecover(e, now, 700);
    } else if (e.attack === 'stomp') {   // pisotón: anillo de ondas hacia todos lados
      const S = B.stomp, off = Math.random() * Math.PI;
      this.cameras.main.shake(220, 0.012);
      for (let i = 0; i < S.count; i++) this.bossShot(e, off + i * Math.PI * 2 / S.count, S.speed, S.damage, 0xffaa44);
      const ring = this.add.circle(e.x, e.y, 70, 0xffaa44, 0.35).setDepth(4);
      this.tweens.add({ targets: ring, alpha: 0, scale: 2, duration: 300, onComplete: () => ring.destroy() });
      this.bossRecover(e, now, 900);
    } else if (e.attack === 'summon') {   // levanta zombis menores
      for (let i = 0; i < B.summon.count; i++) {
        const ang = Math.random() * Math.PI * 2;
        let x = e.x + Math.cos(ang) * 80, y = e.y + Math.sin(ang) * 80;
        if (!this.isFree(x, y, 14)) { x = e.x; y = e.y + 40; }
        const m = this.spawnEnemy(B.summon.tipo || 'zombi_menor', x, y, e.group); m.minion = true; m.state = 'chase';
      }
      e.nextSummonAt = now + (B.summon.cdMs || 0);   // los siervos tardan en volver a levantarse
      this.bossRecover(e, now, 900);
    } else {
      const off = Math.random() * Math.PI;
      for (let i = 0; i < B.nova.count; i++) this.bossShot(e, off + i * Math.PI * 2 / B.nova.count, B.nova.speed, B.nova.damage);
      this.bossRecover(e, now, 800);
    }
  }

  // ----- Oro -----
  dropGold(e) {
    const [lo, hi] = e.T.gold;
    const total = Phaser.Math.Between(lo, hi);
    const n = e.T.boss ? 6 : Math.min(3, Math.ceil(total / 4));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, d = 10 + Math.random() * 22;
      let x = e.x + Math.cos(ang) * d, y = e.y + Math.sin(ang) * d;
      if (!this.isFree(x, y, 6)) { x = e.x; y = e.y; }
      const spr = this.add.sprite(e.x, e.y, 'dng', 'coin_anim_f0').setScale(2).setDepth(1).play('coin_spin');
      this.tweens.add({ targets: spr, x, y, duration: 250, ease: 'Cubic.easeOut' });
      this.coins.push({ spr, value: Math.max(1, Math.round(total / n)) });
    }
  }
  updateCoins(dt) {
    this.coins = this.coins.filter(c => {
      const dx = this.player.x - c.spr.x, dy = this.player.y - c.spr.y, d = Math.hypot(dx, dy);
      if (d < 70 && d > 0) { c.spr.x += dx / d * 320 * dt; c.spr.y += dy / d * 320 * dt; }   // el oro se acerca solo
      if (d > 16) return true;
      this.gold += c.value; this.char.oro += c.value;   // el oro es tuyo al recogerlo (vivas o mueras); this.gold solo cuenta para el resumen
      this.updateGoldText(); this.loot.anotar('oro', c.value, true);
      const t = this.add.text(this.player.x, this.player.y - 30, '+' + c.value, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '15px', color: '#ffd23a', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
      this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 600, onComplete: () => t.destroy() });
      c.spr.destroy();
      return false;
    });
  }

  separateEnemies() {   // que los enemigos no se amontonen en el mismo punto
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = (a.size + b.size) / 2;
      if (d < min) {
        const push = (min - d) / 2, nx = dx / d, ny = dy / d;
        if (this.isFree(a.x - nx * push, a.y - ny * push, a.size / 2)) { a.x -= nx * push; a.y -= ny * push; }
        if (this.isFree(b.x + nx * push, b.y + ny * push, b.size / 2)) { b.x += nx * push; b.y += ny * push; }
      }
    }
  }

  updateEnemyShots(now, dt) {
    this.enemyShots = this.enemyShots.filter(s => {
      s.dot.x += s.vx * dt; s.dot.y += s.vy * dt;
      let kill = now - s.born > (s.vida || 2500) || !this.inFloor(s.dot.x, s.dot.y) || this.inObstacle(s.dot.x, s.dot.y);
      if (!kill && Math.hypot(s.dot.x - this.player.x, s.dot.y - this.player.y) < PLAYER_R + (s.r || 5)) {
        this.hurtPlayer(now, s.damage, s.src, s.tipo, s.elem);
        kill = true;
      }
      if (kill) s.dot.destroy();
      return !kill && !this.over;
    });
  }

  // src = criatura que pega (su nivel y su golpe); tipo = 'fisico' (lo frena la armadura) o 'magico' (lo frena la RM)
  hurtPlayer(now, damage, src, tipo = 'fisico', elem = null) {
    if (now < this.invulnUntil || now < this.dodgeUntil) return;   // esquiva o recién golpeado: sin daño
    const st = statsOf(this.char), nv = src && src.nivel ? src.nivel : this.char.nivel;
    damage = danoFinal(damage * (src && src.golpe ? src.golpe : 1), { tipo, nivelAtacante: nv, nivelDefensor: this.char.nivel, arm: st.def, rm: st.rm,
      elem, fElem: elem ? 1 : 0, res: { fuego: st.resFuego, hielo: st.resHielo }, dr: st.dr });   // elem: el golpe mágico es de fuego o hielo; lo frena tu resistencia a ese elemento
    this.hp = Math.max(0, this.hp - damage);
    if (src && src.elite === 'vampirico' && !src.dead) src.hp = Math.min(src.maxHp, src.hp + Math.round(damage * 0.5));   // el aura vampírica le devuelve la mitad del golpe
    this.lastCombatAt = this.clock;
    if (this.recall) this.cancelarRecall('Te interrumpieron');
    this.invulnUntil = now + INVULN_MS;
    this.updateHp();
    this.danoRecibido(damage);
    this.cameras.main.shake(140, 0.01);
    if (this.hp === 0) { const m = this.aplicarMuerte(); this.perdidoOro = m.oro; this.endGame('HAS CAÍDO\n' + m.texto, '#cc9999', true); }
  }

  // Número de daño recibido sobre el personaje: rojo apagado con contorno oscuro, sube y se desvanece (igual para las 3 clases)
  danoRecibido(damage) {
    const p = this.player;
    const num = this.add.text(p.x + Phaser.Math.Between(-6, 6), p.y - 62, '-' + damage,
      { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '16px', fontStyle: '600', color: '#d9746a', stroke: '#1a0e0e', strokeThickness: 4 }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: num, y: num.y - 26, alpha: 0, duration: 800, ease: 'Sine.easeOut', onComplete: () => num.destroy() });
  }

  // ================= Pociones y recuperación =================
  // La poción es un objeto raro: solo la sueltan algunos monstruos. Se guarda y se usa con Q.
  dropMateriales(e) {
    const limpia = !!this.char.cripta.limpia, corrupto = this.piso <= 5 && !limpia;   // con el Rift corrompido solo cae basura vendible
    const purgado = limpia && this.piso <= 5;
    const tabla = purgado ? (BOTIN_PURGADO[e.type] || []).filter(b => Math.random() < b[1]) : corrupto ? (BASURA_RIFT[e.type] || []).filter(b => Math.random() < b[1]) : (BOTIN[e.type] || []).filter(b => this.piso >= b[2]).filter(b => Math.random() < b[1]);
    const lista = (e.T.boss ? BOTIN_JEFE(this.piso, limpia, e.escolta) : tabla).map(b => e.T.boss ? b : [b[0], 1]);
    lista.forEach(([id, n]) => this.loot.soltar(id, n, e.x, e.y));   // todo cae al suelo y se recoge al pasar encima
    if (!this.furia && !e.T.boss && Math.random() < POCION_MANA_DROP * (CLASSES[this.cls].skills[0].mana > 15 ? 1.5 : 1)) this.loot.soltar('pocion_mana', 1, e.x, e.y);
  }
  dropPotion(e) {
    this.dropMateriales(e);
    const n = e.T.boss ? (!e.escolta || Math.random() < 0.35 ? 1 : 0) : (Math.random() < POTION_DROP[e.type] ? 1 : 0);   // sub jefe: 35 %
    if (n) this.loot.soltar('pocion_vida', n, e.x, e.y);
  }
  // Se llama cada vez que recoges algo del suelo
  alRecoger(o) {
    if (o.equipar) { this.maxHp = maxHpFor(this.char); this.dmgMult = levelDmgFor(this.char); this.hp = Math.min(this.hp, this.maxHp); this.updateHp(); }
    this.updatePotText();
    this.trackText.setText(seguimiento(this.char));
    persist();
  }
  usePotion() {
    const now = this.clock;
    const nope = this.char.pociones <= 0 ? 'Sin pociones de vida' : this.hp >= this.maxHp ? 'Vida al máximo' : now < this.potCdUntil ? 'En espera' : null;
    if (nope !== null) { if (nope) this.floatText(this.player.x, this.player.y - 26, nope, '#aab4cc'); return; }
    this.potCdUntil = now + POCION_ESPERA_MS; this.mpCdUntil = this.potCdUntil;   // espera compartida entre vida y maná
    this.char.pociones--; regPocion('vida');
    const heal = Math.min(curaPocion(this.char), this.maxHp - this.hp);
    this.hp += heal; this.updateHp(); this.updatePotText();
    this.floatText(this.player.x, this.player.y - 26, '+' + Math.round(heal), '#66ff88');
    brilloCura(this, this.pSpr);
    persist();
  }
  useManaPotion() {
    const now = this.clock;
    if (this.furia) return;
    const nope = this.char.pocionesMana <= 0 ? 'Sin pociones de maná' : this.mana >= this.maxMana ? 'Maná al máximo' : now < (this.mpCdUntil || 0) ? 'En espera' : null;
    if (nope !== null) { if (nope) this.floatText(this.player.x, this.player.y - 26, nope, '#aab4cc'); return; }
    this.mpCdUntil = now + POCION_ESPERA_MS; this.potCdUntil = this.mpCdUntil;
    this.char.pocionesMana--; regPocion('mana');
    const g = Math.min(manaPocion(this.char), this.maxMana - this.mana);
    this.mana += g; this.updateMana(); this.updatePotText();
    this.floatText(this.player.x, this.player.y - 26, '+' + Math.round(g) + ' maná', '#88b0ff');
    persist();
  }
  floatText(x, y, s, color) {
    const t = this.add.text(x, y, s, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '16px', color, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: t, y: y - 28, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }
  // Las criaturas vuelven a aparecer con el tiempo, si el jugador no está cerca
  updateRespawns(now) {
    this.respawns = this.respawns.filter(r => {
      if (now < r.at) return true;
      if (Math.hypot(this.player.x - r.sp.x, this.player.y - r.sp.y) < RESPAWN_FAR) { r.at = now + 8000; return true; }
      this.reaparece = true; this.nacer(r.sp); this.reaparece = false;
      return false;
    });
    if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) this.usePotion();
    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) this.useManaPotion();
  }
  updateRegen(dt) {
    if (this.furia) {   // la furia decae si llevas rato sin pelear
      if (this.mana > 0 && this.clock - this.lastCombatAt > FURIA.decaeTrasMs) { this.mana = Math.max(0, this.mana - FURIA.decaePorSeg * dt); this.updateMana(); }
    } else if (this.mana < this.maxMana) { this.manaAcc += dt * statsOf(this.char).manaRegen; if (this.manaAcc >= 1) { const n = Math.floor(this.manaAcc); this.manaAcc -= n; this.mana = Math.min(this.maxMana, this.mana + n); this.updateMana(); } }
    if (this.hp >= this.maxHp || this.anyAlerted()) return;
    this.hpAcc += dt * Math.max(REGEN_PER_SEC, this.maxHp * REGEN_PCT);
    if (this.hpAcc >= 1) {
      const n = Math.floor(this.hpAcc);
      this.hpAcc -= n;
      this.hp = Math.min(this.maxHp, this.hp + n);
      this.updateHp();
    }
  }

  // ================= Jefe, cofre y salida =================
  dropHueso(e) {
    const p = HUESO_DROP[e.type];
    if (this.piso < 2 || !p || Math.random() >= p) return;
    this.loot.soltar('hueso_antiguo', 1, e.x, e.y);
  }
  onBossDown(e) {
    const c = this.char, cfg = this.pisoCfg;
    this.estadoPiso().jefes[e.idx] = Date.now();   // queda en el guardado: no reaparece hasta JEFE_REAPARECE_MS
    if (e.mini) {   // guardián menor: suelta su pieza de equipo la primera vez
      const key = this.piso + ':' + e.idx, primera = !c.cripta.minis[key];
      c.cripta.minis[key] = true;
      if (primera && e.drop) this.loot.soltar(e.drop, 1, e.x, e.y, { equipar: true });   // se viste solo al recogerlo si la ranura está vacía
    }
    this.dropEquipo(e);
    if (e.mision && c.misiones.tiendaMis === 'activa' && !countItem(c, e.mision)) this.loot.soltar(e.mision, 1, e.x, e.y);
    if (cfg.llave && !e.mini && !c.cripta.llave[e.idx]) {   // cada jefe del piso 4 suelta un fragmento de la llave (una sola vez)
      c.cripta.llave[e.idx] = true;
      this.loot.soltar('llave_pieza', 1, e.x, e.y);
    }
    if (cfg.todos) {
      if (this.enemies.some(x => x.T.boss)) this.floatText(e.x, e.y - 100, 'Quedan ' + this.enemies.filter(x => x.T.boss).length + ' jefes', '#ff8866');
      else this.pisoCompleto(e);
    } else if (!e.mini) this.pisoCompleto(e);
    this.trackText.setText(seguimiento(c));
    persist();
  }
  // Equipo (etapa 2, Matías 10-dic): cada criatura suelta según su ficha y su rol; todos los jefes, en cualquier piso (src/data/equipo.js: BOTIN_EQUIPO).
  // El nivel oculto del objeto es el del piso de la criatura (sin el extra del jefe); la rareza sale de su rol. Los monstruos normales nunca sueltan épicos.
  dropEquipo(e) {
    const B = BOTIN_EQUIPO[e.rol] || BOTIN_EQUIPO.normal;
    if (Math.random() >= B.prob) return;
    // El arma es de una clase al azar, con +50 % para la clase afín al jefe (las que no sirven quedan para vender y, más adelante, para desarmar); las piezas también
    const cl = claseArma(e.tema), slot = Math.random() < 0.4 ? 'arma' : ['casco', 'armadura', 'perneras'][Math.floor(Math.random() * 3)];
    const L = e.nivel - (e.extraNivel || 0), base = baseParaBotin(slot, cl, L, this.piso);
    if (!ITEMS[base]) return;
    this.loot.soltar(crearObjeto(this.char, base, tirarRareza(e.rol), L), 1, e.x, e.y);
  }
  pisoCompleto(e) {
    const c = this.char;
    this.bossDead = true; this.updateGoldText();
    const ep = this.estadoPiso(), primera = !ep.completo || c.cripta.completado < this.piso;
    ep.completo = true; ep.vencido = (ep.vencido || 0) + 1;
    this.chest.spr.clearTint();
    if (!primera) {   // ya lo habías logrado: solo botín, sin avisos de piso completado
      const m = this.add.text(e.x, e.y - 70, 'Jefe vencido · vuelve en ' + Math.round(JEFE_REAPARECE_MS / 60000) + ' min', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '16px', color: '#c8b070', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(9);
      this.tweens.add({ targets: m, y: m.y - 30, alpha: 0, duration: 2200, onComplete: () => m.destroy() });
      return;
    }
    c.cripta.completado = Math.max(c.cripta.completado, this.piso);
    if (this.pisoCfg.rift && !c.cripta.limpia) {
      c.cripta.limpia = true;
      this.cameras.main.flash(900, 220, 230, 255);
      this.tweens.add({ targets: this.cameras.main, zoom: 1, duration: 10 });
      const t1 = this.add.text(400, 150, 'EL RIFT SE HA CALMADO', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '28px', color: '#d8e8ff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0).setDepth(40);
      const t2 = this.add.text(400, 190, 'La esencia corrupta se disipa. Los pisos 1 a 5 vuelven a la normalidad.', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '14px', color: '#c8d8f0', stroke: '#000', strokeThickness: 4, align: 'center', wordWrap: { width: 640 } }).setOrigin(0.5).setScrollFactor(0).setDepth(40);
      this.tweens.add({ targets: [t1, t2], alpha: 0, delay: 5000, duration: 1500, onComplete: () => { t1.destroy(); t2.destroy(); } });
    }
    // Tramos más hondos (pisos 6-10 y 11-15): vencer al supremo del 10 o del 15 purga su tramo (Matías, 9-dic: se limpia por partes)
    const tr = tramoRift(this.piso);
    if (this.piso % 5 === 0 && tr > 1 && !this.pisoCfg.jefes[this.pisoCfg.jefes.length - 1].mini && !riftPurgado(c, this.piso)) {
      c.cripta.purgados = Object.assign({}, c.cripta.purgados, { [tr]: true });
      const fuente = { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', stroke: '#000' };
      const t1 = this.add.text(400, 150, 'EL RIFT SE HA CALMADO', Object.assign({ fontSize: '28px', color: '#d8e8ff', strokeThickness: 5 }, fuente)).setOrigin(0.5).setScrollFactor(0).setDepth(60);
      const t2 = this.add.text(400, 190, 'Los pisos ' + (this.piso - 4) + ' a ' + this.piso + ' quedan libres de no-muertos.', Object.assign({ fontSize: '14px', color: '#c8d8f0', strokeThickness: 4 }, fuente)).setOrigin(0.5).setScrollFactor(0).setDepth(60);
      this.tweens.add({ targets: [t1, t2], alpha: 0, delay: 5000, duration: 1500, onComplete: () => { t1.destroy(); t2.destroy(); } });
    }
    this.actualizarEscalera(this.piso % 5 === 0);   // solo los pisos de supremo tenían la escalera cerrada
    const m = this.add.text(e.x, e.y - 70, this.piso === 1 ? '¡JEFE DEL PISO 1 VENCIDO!' : '¡PISO ' + this.piso + ' COMPLETADO!', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '22px', color: '#ffd23a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(9);
    this.tweens.add({ targets: m, y: m.y - 40, alpha: 0, duration: 2600, onComplete: () => m.destroy() });
  }
  openChest() {
    const ch = this.chest, c = this.char, cfg = this.pisoCfg;
    ch.open = true; this.estadoPiso().cofre = Date.now();
    this.chest.spr.setFrame('chest_full_open_anim_f1');
    this.time.delayedCall(180, () => ch.spr.setFrame('chest_full_open_anim_f2'));
    let msg, icon = null, tex = null;
    const fl = c.cripta.cofres, ARMAS_G = ['espada_guardia', 'arco_guardia', 'baston_guardia'], INICIALES = ['espada_vieja', 'arco_viejo', 'baston_viejo'];
    const piezaId = /^armadura_p/.test(cfg.cofre) ? cfg.cofre : null;
    if (cfg.cofre === 'arma' && !fl.arma && !ARMAS_G.includes(c.equipo.arma)) {
      const w = WEAPONS[c.clase];
      if (!c.equipo.arma || INICIALES.includes(c.equipo.arma)) { c.equipo.arma = w.id; c.arma = w.id; } else giveItem(c, w.id);   // el arma inicial se reemplaza por la de la guardia
      fl.arma = true; msg = '¡' + w.nombre + '!'; icon = w.frame;
      this.maxHp = maxHpFor(c); this.dmgMult = levelDmgFor(c); this.updateHp(); this.updatePotText();
    } else if (piezaId && !fl['a' + this.piso]) {   // la primera vez que se abre el cofre del piso
      if (!giveAndEquip(c, piezaId)) { ch.open = false; this.chest.spr.setFrame('chest_full_open_anim_f0'); this.floatText(ch.x, ch.y - 40, 'Tu mochila está llena', '#ff8866'); return; }
      fl['a' + this.piso] = true; msg = '¡' + ITEMS[piezaId].nombre + '!'; tex = 'ico_armadura';
      this.maxHp = maxHpFor(c); this.dmgMult = levelDmgFor(c); this.updateHp(); this.updatePotText();
    } else if (cfg.cofre === 'esencia' || cfg.cofre === 'materiales' || this.piso >= 5) {
      const ps = [];
      if (cfg.cofre === 'esencia') { giveItem(c, 'esencia_rift', 3); ps.push('3 Esencia del Rift'); }
      ['mineral_hierro', 'cuero_crudo', 'tela_rustica'].forEach(id => { const n = 2 + Math.floor(Math.random() * 3); if (giveItem(c, id, n)) ps.push(n + ' ' + ITEMS[id].nombre); });
      const oro = 30 + this.piso * 8; this.gold += oro; this.char.oro += oro; this.updateGoldText();
      msg = '+' + oro + ' monedas y materiales\n' + ps.join(', ');
    } else {
      const oro = 25 + (this.piso - 1) * 15; this.gold += oro; this.char.oro += oro; this.updateGoldText(); msg = '+' + oro + ' monedas';
    }
    if (this.piso === 1 && c.misiones.cripta === 'activa') c.misiones = Object.assign({}, c.misiones, { cripta: 'lista' });   // la misión del alcalde se cumple al abrir el cofre, no solo al vencer al jefe
    this.trackText.setText(seguimiento(c));
    const t = this.add.text(ch.x, ch.y - 60, msg, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '18px', color: '#ffd23a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(9);
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 3200, onComplete: () => t.destroy() });
    if (icon || tex) {
      const img = icon ? this.add.image(ch.x, ch.y - 24, 'dng', icon).setScale(3) : this.add.image(ch.x, ch.y - 24, tex).setScale(3);
      img.setDepth(9);
      this.tweens.add({ targets: img, y: img.y - 50, duration: 700, ease: 'Cubic.easeOut', hold: 1500, yoyo: false, onComplete: () => this.tweens.add({ targets: img, alpha: 0, duration: 800, onComplete: () => img.destroy() }) });
    }
    persist();
  }
  // Registro persistente del piso actual (save.js → cripta.pisos)
  estadoPiso() { const P = this.char.cripta.pisos || (this.char.cripta.pisos = {}); return P[this.piso] || (P[this.piso] = { completo: false, vencido: 0, jefes: {}, cofre: 0 }); }
  // ¿Este jefe cayó hace menos de JEFE_REAPARECE_MS?
  // Marcas de Ismael: si ya le preguntaste por este piso (tras explorarlo entero), cada guardián y jefe aparece en el mapa grande
  // solo con su nombre. Punto gris = vencido hace poco, aún no reaparece.
  marcarJefes() {
    if (!pisoAnotado(this.char, this.piso)) { this.marcasJefes = null; return; }
    this.marcasJefes = this.pisoCfg.jefes.map((j, i) => {
      const e = etiquetaJefe(this.char, this.piso, j), bp = this.puestoJefe(i);
      return { x: bp.x, y: bp.y, r: j.mini ? 2.5 : 3, fijo: true, etiqueta: e.texto, jefeIdx: i, color: 0xe0602a };
    });
  }
  jefeDescansa(i) { const t = this.estadoPiso().jefes[i]; return !!t && Date.now() - t < JEFE_REAPARECE_MS; }
  // Jefes que cuentan para completar el piso: todos en los pisos 'todos'; si no, solo los que no son guardianes menores
  principales() { return this.pisoCfg.jefes.map((j, i) => (this.pisoCfg.todos || !j.mini) ? i : -1).filter(i => i >= 0); }
  // ¿La escalera de este piso está abierta? (Matías, 9-dic) Bajar es libre, salvo: del 4 al 5 hace falta la llave,
  // y del 5 al 6, del 10 al 11... hay que vencer al supremo del piso (se abre para siempre).
  escaleraAbierta() { return escaleraLibre(this.char, this.piso); }
  actualizarEscalera(recienAbierta) {
    const abierta = this.escaleraAbierta();
    this.stairBars.forEach(o => o.setVisible(!abierta));
    if (recienAbierta && abierta) {
      this.floatText(this.player.x, this.player.y - 60, '¡Se abrió la escalera al piso ' + (this.piso + 1) + '!', '#ffd23a');
      this.floatText(this.player.x, this.player.y - 36, 'Está en una sala chica al fondo de la cripta (marcada en el mapa)', '#c8a050');
    }
  }
  goDown() {
    if (this.leaving) return;
    this.leaving = true; this.guardarMapa(); this.loot.rescatar();
    regBajar(this.char, this.gold);
    this.char.hp = Math.ceil(this.hp);
    persist();
    this.scene.restart({ piso: this.piso + 1, sigue: true });
  }
  goUp() {
    if (this.leaving) return;
    this.leaving = true; this.guardarMapa(); this.loot.rescatar();
    this.char.hp = Math.ceil(this.hp);
    persist();
    this.scene.restart({ piso: this.piso - 1, sigue: true, desdeAbajo: true });
  }
  // ---- Escolta de Bruno: 3 oleadas en 30 s; las criaturas que lo alcanzan le quitan vida. Si termina, te premia; si cae, vuelve solo al pueblo ----
  empezarBruno() {
    const b = this.bruno; b.estado = 'activo'; b.t = 0; b.ola = 0;
    b.barBg.setVisible(true); b.bar.setVisible(true);
    this.floatText(b.x, b.y - 90, '«¿Me cuidas mientras saco esto?»', '#f1e3bf');
  }
  oleadaBruno() {
    const b = this.bruno, n = 3 + (this.piso >= 10 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, d = 170 + Math.random() * 60;
      let x = b.x + Math.cos(ang) * d, y = b.y + Math.sin(ang) * d;
      if (!this.isFree(x, y, 12)) { x = b.x; y = b.y + 120; if (!this.isFree(x, y, 12)) continue; }
      const SP = this.M.SPAWNS, sp = SP[Math.floor(Math.random() * SP.length)], e = this.spawnEnemy(this.tipoDe(sp), x, y, 900 + this.bruno.ola * 10 + i);
      e.horda = true; e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * 0.6)); e.state = 'chase'; e.bruno = true;
    }
    this.floatText(b.x, b.y - 90, '¡Oleada ' + (b.ola + 1) + '!', '#ffb347');
  }
  updateBruno(dt) {
    const b = this.bruno; if (!b || b.estado === 'espera' || b.estado === 'fin') return;
    b.t += dt * 1000;
    if (b.ola < 3 && b.t >= b.ola * 10000) { this.oleadaBruno(); b.ola++; }
    this.enemies.forEach(e => { if (!e.dead && e.bruno && Math.hypot(e.x - b.x, e.y - b.y) < 46) b.hp -= 9 * dt; });
    b.bar.setSize(50 * Math.max(0, b.hp) / 100, 6);
    b.txt.setText('Bruno · ' + Math.max(0, Math.ceil((30000 - b.t) / 1000)) + ' s');
    if (b.hp <= 0) return this.terminarBruno(false);
    if (b.t >= 30000 && !this.enemies.some(e => e.bruno && !e.dead)) this.terminarBruno(true);
    else if (b.t >= 30000) b.txt.setText('Bruno · acaba con las que quedan');
  }
  terminarBruno(ok) {
    const b = this.bruno, c = this.char; b.estado = 'fin';
    [b.barBg, b.bar, b.txt, b.luz].forEach(o => o && o.destroy());
    this.enemies.filter(e => e.bruno && !e.dead).forEach(e => { e.bruno = false; });
    if (!ok) {
      this.floatText(b.x, b.y - 60, '«La próxima vez me cuidas mejor»', '#ff8866');
      this.tweens.add({ targets: b.spr, alpha: 0, duration: 700, onComplete: () => b.spr.destroy() });
      return;
    }
    const L = COMBATE.nivelPiso(this.piso), oro = 40 + this.piso * 12;
    c.oro += oro; this.gold += oro; giveItem(c, 'esencia_rift', 2);
    let extra = '';
    if (c.accesorios && Math.random() < 0.5) { if (giveItem(c, crearObjeto(c, Math.random() < 0.5 ? 'anillo_t1' : 'amuleto_t1', 'raro', L))) extra = ' y un accesorio raro'; }
    c.cripta.escoltas = (c.cripta.escoltas || 0) + 1;
    sumaAfin(c, 'ayudante', 1);
    this.floatText(b.x, b.y - 60, '«¡Listo! Toma esto»', '#f1e3bf');
    this.floatText(this.player.x, this.player.y - 40, 'Bruno te da ' + oro + ' oro, 2 esencias' + extra, '#d9b96a');
    this.tweens.add({ targets: b.spr, alpha: 0, delay: 1200, duration: 700, onComplete: () => b.spr.destroy() });
    persist();
  }
  marcar(e) {
    this.enemies.forEach(q => { if (q.marcaHasta) { q.marcaHasta = 0; if (q.marcaSpr) { q.marcaSpr.destroy(); q.marcaSpr = null; } } });
    e.marcaHasta = this.clock + 8000;
    if (e.marcaSpr) e.marcaSpr.destroy();
    e.marcaSpr = this.add.circle(e.x, e.y, e.size * 0.7).setStrokeStyle(2, 0xffd23a, 0.95).setDepth(0.8);
  }
  updateTrampas() {
    (this.trampas || []).forEach(t => {
      if (t.fin) return;
      const hit = this.enemies.find(q => !q.dead && Math.hypot(q.x - t.x, q.y - t.y) < 26);
      if (!hit) return;
      t.fin = true; t.spr.destroy();
      const g = this.add.circle(t.x, t.y, 80, 0xd9b96a, 0.25).setDepth(0.7); this.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
      this.enemies.slice().forEach(q => { if (!q.dead && this.distPointTo(t.x, t.y, q) <= 80) this.hitEnemy(q, Math.atan2(q.y - t.y, q.x - t.x), ARROW.damage * 3 * t.mult, 1500, 0, true); });
    });
    this.enemies.forEach(q => { if (q.marcaSpr) { if (q.dead || this.clock > q.marcaHasta) { q.marcaSpr.destroy(); q.marcaSpr = null; q.marcaHasta = 0; } else q.marcaSpr.setPosition(q.x, q.y); } });
  }
  recogerTomo() {
    const t = this.tomo;
    if (t.hallazgo) return this.recogerHallazgo(t);
    if (!giveItem(this.char, 'tomo_maestria')) { this.floatText(t.x, t.y - 40, 'Tu mochila está llena', '#ff8866'); return; }
    this.char.cripta.tomo = true;
    t.objs.forEach(o => o.destroy()); this.tomo = null;
    this.floatText(this.player.x, this.player.y - 40, '¡Tomo de maestría! Léelo desde tu mochila (I)', '#88aaff');
    this.trackText.setText(seguimiento(this.char));
    persist();
  }
  recogerHallazgo(t) {
    const c = this.char, p = t.hallazgo, H = HALLAZGOS[p], L = COMBATE.nivelPiso(p);
    const slots = ['arma', 'casco', 'armadura', 'perneras'];
    let ok;
    if (p === 7) ok = giveItem(c, crearObjeto(c, baseParaBotin(slots[Math.floor(Math.random() * 4)], c.clase, L, p), 'raro', L));
    else if (p === 9) ok = giveItem(c, 'tomo_tecnica');
    else { ok = giveItem(c, 'esencia_rift', c.accesorios ? 4 : 6); if (ok && c.accesorios) giveItem(c, crearObjeto(c, 'amuleto_t1', 'raro', L)); }
    if (!ok) { this.floatText(t.x, t.y - 40, 'Tu mochila está llena', '#ff8866'); return; }
    c.cripta.hallazgos = Object.assign({}, c.cripta.hallazgos, { [p]: true });
    t.objs.forEach(o => o.destroy()); this.tomo = null;
    this.floatText(this.player.x, this.player.y - 40, H.aviso, H.color);
    persist();
  }
  // ---- Artesanos atrapados (pisos 6-15): se liberan con E y se mudan al pueblo ----
  crearRescatable() {
    this.rescatable = null;
    const id = ARTESANO_IDS.find(k => ARTESANOS[k].piso === this.piso && !this.char.rescatados[k]);
    if (!id) return;
    const A = ARTESANOS[id], pos = this.M.salas[A.sala];
    const bars = [];
    for (let i = -2; i <= 2; i++) bars.push(this.add.rectangle(pos.x + i * 9, pos.y - 19, 3, 76, 0x8a8a98).setDepth(2.5));
    bars.push(this.add.rectangle(pos.x, pos.y - 56, 46, 4, 0x8a8a98).setDepth(2.5), this.add.rectangle(pos.x, pos.y + 18, 46, 4, 0x8a8a98).setDepth(2.5));
    const spr = charSprite(this, pos.x, pos.y, A.sprite, 2).setDepth(2);
    const lab = this.add.text(pos.x, pos.y - 76, A.nombre + '\n(atrapado)', { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '11px', color: '#ffd23a', stroke: '#000', strokeThickness: 3, align: 'center' }).setOrigin(0.5).setDepth(8);
    this.obstacles.push({ x1: pos.x - 24, x2: pos.x + 24, y1: pos.y - 26, y2: pos.y + 18 });
    this.rescatable = { id, x: pos.x, y: pos.y, objs: bars.concat([spr, lab]), done: false };
  }
  rescatar() {
    const rs = this.rescatable, A = ARTESANOS[rs.id], c = this.char;
    rs.done = true; rs.objs.forEach(o => o.destroy());
    this.obstacles = this.obstacles.filter(o => !(o.x1 === rs.x - 24 && o.y1 === rs.y - 26));
    c.rescatados[rs.id] = true; sumaAfin(c, rs.id, 1);
    const sp = charSprite(this, rs.x, rs.y, A.sprite, 2).setDepth(2);
    const t = this.add.text(rs.x, rs.y - 62, typeof A.rescate === 'function' ? A.rescate(c) : A.rescate, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif', fontSize: '12px', color: '#fff', stroke: '#000', strokeThickness: 3, align: 'center', wordWrap: { width: 300 } }).setOrigin(0.5, 1).setDepth(9);
    this.floatText(this.player.x, this.player.y - 40, '¡' + A.corto + ' rescatado! Ahora trabaja en el pueblo', '#ffd23a');
    this.tweens.add({ targets: [sp, t], alpha: 0, delay: 4500, duration: 1000, onComplete: () => { sp.destroy(); t.destroy(); } });
    this.trackText.setText(seguimiento(c));
    persist();
  }
  updateExit() {
    const P = this.player, ch = this.chest, st = this.stairsPos;
    const nearChest = Math.hypot(P.x - ch.x, P.y - ch.y) < 80;
    const nearExit = Math.hypot(P.x - this.M.EXIT.x, P.y - this.M.EXIT.y) < 50;
    const nearStairs = Math.hypot(P.x - st.x, P.y - st.y) < 64;
    const nearTomo = this.tomo && Math.hypot(P.x - this.tomo.x, P.y - this.tomo.y) < 50;
    const nearBruno = this.bruno && this.bruno.estado === 'espera' && Math.hypot(P.x - this.bruno.x, P.y - this.bruno.y) < 60;
    const nearUp = this.upPos && Math.hypot(P.x - this.upPos.x, P.y - this.upPos.y) < 50;
    const abierta = this.escaleraAbierta();
    const safe = !this.anyAlerted(), safe0 = safe;
    let hint = '';
    if (nearBruno) hint = safe0 ? '[E] Hablar con Bruno: cuidarlo 30 s' : 'Hay enemigos cerca';
    else if (nearTomo) hint = this.tomo.hallazgo ? HALLAZGOS[this.tomo.hallazgo].hint : '[E] Recoger el tomo de maestría';
    else if (nearChest && !ch.open) hint = this.bossDead ? '[E] Abrir el cofre' : 'El cofre está sellado: los jefes lo vigilan';
    else if (nearStairs) {
      if (this.piso >= MAX_PISO) hint = 'Este es el piso más profundo (por ahora)';
      else if (this.piso === 4 && !this.char.cripta.piso5) hint = ((this.char.cripta.pisos || {})[4] || {}).completo ? 'Bloqueada: lleva los 3 fragmentos a tu maestro para forjar la llave' : 'Bloqueada: necesitas la llave del piso 5';
      else if (!abierta) hint = 'Escalera bloqueada: vence al ' + (ENEMY_TYPES[this.pisoCfg.jefes[this.pisoCfg.jefes.length - 1].t] || {}).nombre + ' de este piso';
      else hint = safe ? '[E] Bajar al piso ' + (this.piso + 1) : 'Hay enemigos cerca';
    } else if (nearUp) hint = safe ? '[E] Subir al piso ' + (this.piso - 1) : 'Hay enemigos cerca';
    else if (nearExit && !this.upPos) hint = safe ? '[E] Volver al pueblo' : 'Hay enemigos cerca';
    this.hintText.setText(hint);
    const rs = this.rescatable, nearRes = rs && !rs.done && Math.hypot(P.x - rs.x, P.y - rs.y) < 56;
    if (nearRes && !hint) hint = '[E] Liberar a ' + ARTESANOS[rs.id].nombre;
    this.hintText.setText(hint);
    if (Phaser.Input.Keyboard.JustDown(this.keys.E)) {
      if (nearBruno && safe) this.empezarBruno();
      else if (nearRes && safe) this.rescatar();
      else if (nearTomo) this.recogerTomo();
      else if (nearChest && !ch.open && this.bossDead) this.openChest();
      else if (nearStairs && abierta && safe) this.goDown();
      else if (nearUp && safe) this.goUp();
      else if (nearExit && !this.upPos && safe) this.leaveToTown();
    }
  }

  // ================= Dibujo =================
  updateVisuals(now, aimAng) {
    const C = CLASSES[this.cls];

    // Enemigos
    this.enemies.forEach(e => {
      const T = e.T, es = e.spr, windup = e.state === 'windup';
      let ox = 0, oy = 0;   // animación de ataque: se echa hacia atrás al preparar el golpe y se lanza al pegar
      const sinceStrike = now - (e.strikeAt || -1e9);
      if (sinceStrike < 160) { const k = 1 - sinceStrike / 160; ox = e.face.x * 12 * k; oy = e.face.y * 12 * k; }
      else if (windup && e.state === 'windup' && e.state !== 'lunge') { const p = Phaser.Math.Clamp(1 - (e.stateUntil - now) / (e.windupTotal || 400), 0, 1), back = (T.boss ? e.attack !== 'basic' : e.heavy) ? 10 : 7; ox = -e.face.x * back * p; oy = -e.face.y * back * p; }
      es.setPosition(e.x + ox, e.y + oy).setFlipX(e.face.x < 0).setDepth(1 + e.y / 10000);
      setFacing(es, e.face.x, e.face.y);
      if (windup && !e.enAviso) { const d = e.aim && (e.attack || T.ranged) ? e.aim : e.face; playWindup(es, d.x, d.y, Math.max(200, e.stateUntil - now), T.boss ? ANIM_ATAQUE[e.attack] : null); }   // carga durante el aviso y descarga justo al final
      else if (!windup && e.enAviso && e.state === 'stun') cancelAttack(es);   // aturdido a media carga: suelta el golpe
      e.enAviso = windup;
      setMoving(es, T.sprite, Math.hypot(e.x - (e.lx === undefined ? e.x : e.lx), e.y - (e.ly === undefined ? e.y : e.ly)) > 0.15);
      e.lx = e.x; e.ly = e.y;
      es.clearTint();
      if (now < e.flashUntil) es.setTintFill(0xffffff);
      else if (windup && (T.boss ? e.attack !== 'basic' : e.heavy)) { const p = Phaser.Math.Clamp(1 - (e.stateUntil - now) / (e.windupTotal || 400), 0, 1), k = Math.round(255 - 90 * p); es.setTint(Phaser.Display.Color.GetColor(255, Math.round(255 - 50 * p), k)); }   // ataque fuerte: se calienta de a poco (sin parpadeo)
      else if (windup) es.setTint(0xffffcc);
      else if (e.state === 'stun') es.setTint(0x88aaff);
      else if (e.slowUntil > this.clock) es.setTint(0xb4c6e4);   // ralentizado: tinte azulado suave
      else if (e.state === 'recover') es.setTint(0xbb8888);
      if (e.zone) {
        const showZone = windup && (T.boss ? e.attack === 'slam' : e.heavy);
        e.zone.setVisible(showZone).setPosition(e.x, e.y);
        e.fill.setVisible(showZone).setPosition(e.x, e.y);
        if (showZone) e.fill.setScale(Math.max(0.01, 1 - (e.stateUntil - now) / (e.windupTotal || T.melee.windup)));
      }
      if (e.aimLine) {
        e.aimLine.setVisible(windup).setPosition(e.x, e.y).setRotation(Math.atan2(e.aim.y, e.aim.x));
        if (windup) e.aimLine.setAlpha(0.25 + 0.5 * (1 - (e.stateUntil - now) / T.ranged.windup));
      }
      if (e.aimLines) {
        const base = Math.atan2(e.aim.y, e.aim.x), fanOn = windup && (e.attack === 'fan' || e.attack === 'spit'), lungeOn = windup && (e.attack === 'lunge' || e.attack === 'chain');
        const prog = windup ? 1 - (e.stateUntil - now) / (e.windupTotal || 700) : 0;
        e.aimLines.forEach((l, k) => {
          const on = k === 0 ? (fanOn || lungeOn) : fanOn;
          l.setVisible(on).setPosition(e.x, e.y).setAlpha(0.2 + 0.5 * prog);
          l.setRotation(base + (fanOn ? (k === 0 ? 0 : (k === 1 ? -1 : 1) * T.boss.fan.spread) : 0));
          l.width = lungeOn ? (e.attack === 'chain' ? T.boss.chain.range : T.boss.lunge.speed * T.boss.lunge.dur / 1000) : 380;
        });
      }
      if (e.label) {
        const names = { slam: '¡GOLPE!', lunge: '¡EMBESTIDA!', chain: '¡CADENAS!', fan: '¡ABANICO!', nova: '¡NOVA!', stomp: '¡PISOTÓN!', spit: '¡ÁCIDO!', summon: /zombi/.test((e.T.boss.summon || {}).tipo || 'zombi') ? '¡LEVANTA A LOS MUERTOS!' : '¡LLAMA A SU BANDA!', volley: '¡LLUVIA DE FLECHAS!', snipe: '¡TIRO CARGADO!', orb: '¡ORBE!', blink: '' };
        e.label.setVisible(windup).setPosition(e.x, e.y - e.top - 30).setText(names[e.attack] || '');
      }
      e.eye.setPosition(e.x + e.face.x * e.size * 0.32, e.y + e.face.y * e.size * 0.32);
      e.stunText.setVisible(e.state === 'stun').setPosition(e.x, e.y - e.top - 20);
      const bw = T.size + 10, by = e.y - e.top - 6;
      e.barBg.setPosition(e.x, by);
      e.bar.setPosition(e.x - bw / 2, by).setSize(bw * e.hp / e.maxHp, 5);
      if (e.halo) e.halo.setPosition(e.x, e.y);
      e.nivelTxt.setPosition(e.x - bw / 2 - 3, by).setColor(colorNivel(this.char.nivel, e.nivel));   // nivel a la izquierda de la barra
    });

    // Objetivo marcado
    const t = this.target && !this.target.dead ? this.target : null;
    this.targetRing.setVisible(!!t);
    if (t) this.targetRing.setPosition(t.x, t.y).setSize(t.size + 14, t.size + 14);

    // Guía del jugador según la clase
    const range = this.cls === 'arquero' ? ARROW.range : this.cls === 'mago' ? MISSILE.range : PLAYER_R + SLASH.range;
    this.rangeRing.setPosition(this.player.x, this.player.y).setRadius(range);
    this.aim.setVisible(this.cls === 'guerrero');
    this.aim.setPosition(this.player.x + Math.cos(aimAng) * (PLAYER_R + 8), this.player.y + Math.sin(aimAng) * (PLAYER_R + 8));

    // Vida: barra sobre el personaje
    this.pBarBg.setPosition(this.player.x, this.player.y + 24);
    this.pBar.setPosition(this.player.x - 18, this.player.y + 24);

    const dodging = now < this.dodgeUntil;
    const ps = this.pSpr;
    const look = t || this.nearestEnemy(600);
    if (look && Math.abs(look.x - this.player.x) > 4) this.faceLeft = look.x < this.player.x;
    let pox = 0, poy = 0;   // el guerrero se lanza un poco hacia delante al dar el espadazo
    if (this.pAtk && now >= this.pAtk.at && now - this.pAtk.at < 170) { const k = 1 - (now - this.pAtk.at) / 170; pox = Math.cos(this.pAtk.ang) * 10 * k; poy = Math.sin(this.pAtk.ang) * 10 * k; }
    ps.setPosition(this.player.x + pox, this.player.y + poy).setFlipX(this.faceLeft).setDepth(1 + this.player.y / 10000);
    if (look) setFacing(ps, look.x - this.player.x, look.y - this.player.y); else setFacing(ps, Math.cos(aimAng), Math.sin(aimAng));
    if (this.pAtk && this.pAtk.at !== this.pAtkVisto) { this.pAtkVisto = this.pAtk.at; playAttack(ps, Math.cos(this.pAtk.ang), Math.sin(this.pAtk.ang), 300); }
    setMoving(ps, CLASS_SPRITE[this.cls], Math.hypot(this.player.x - (this.lpx === undefined ? this.player.x : this.lpx), this.player.y - (this.lpy === undefined ? this.player.y : this.lpy)) > 0.2);
    this.lpx = this.player.x; this.lpy = this.player.y;
    ps.clearTint();
    if (dodging) ps.setTintFill(0xffffff); else if (this.empowered) ps.setTint(0xffdd33);
    ps.setAlpha(now < this.invulnUntil && Math.floor(now / 80) % 2 ? 0.35 : (dodging ? 0.7 : 1));

    for (let i = 0; i < 6; i++) {
      if (!this.slots[i] || !this.slots[i].sk) { if (this.slots[i]) this.slots[i].cd.setSize(this.slots[i].size, 0); continue; }
      const k = C.skills.indexOf(this.slots[i].sk);
      const left = Phaser.Math.Clamp((this.skillReadyAt[k] - now) / skillCd(this.char, this.slots[i].sk), 0, 1);
      this.slots[i].cd.setSize(this.slots[i].size, this.slots[i].size * left);
    }
    this.slots.forEach(s => { if (s.sk && s.sk.id === 'potente') s.bg.setStrokeStyle(2, this.empowered ? 0xffdd33 : 0x666677); });

    const ready = Phaser.Math.Clamp(1 - (this.dodgeReadyAt - now) / (this.dodgeCd || DODGE_CD), 0, 1);
    this.dodgeBar.setSize(100 * ready, 8).setFillStyle(ready >= 1 ? 0x66ddff : 0x557788);
  }
}

