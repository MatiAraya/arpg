// ===== Genera docs/balance.md a partir de los datos reales del juego =====
// Uso (desde la carpeta ARPG):   node tools/generar-balance.mjs
// No inventa números: todo sale de src/config.js, src/data/*.js y de DungeonScene.js (lógica de botín).
// Si cambias algo de balance, vuelve a correrlo y commitea docs/balance.md junto con el cambio.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(path.join(RAIZ, p));
const C = await imp('src/config.js');
const PI = await imp('src/data/pisos.js');
const IT = await imp('src/data/items.js');
const MI = await imp('src/data/misiones.js');
const OF = await imp('src/data/oficios.js');
const CB = await imp('src/combate.js');
const EQ = await imp('src/data/equipo.js');
const ESC = fs.readFileSync(path.join(RAIZ, 'src/scenes/DungeonScene.js'), 'utf8');

const { STATS, CLASSES, CLASS_IDS, ENEMY_TYPES } = C;
const { PISOS, MAX_PISO } = PI;
const { ITEMS } = IT;

// ---------- utilidades ----------
const num = v => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(2)).replace('.', ',')) : String(v));
const pct = p => (Math.round(p * 1000) / 10).toString().replace('.', ',') + ' %';
const seg = ms => num(ms / 1000) + ' s';
const tabla = (cab, filas) => ['| ' + cab.join(' | ') + ' |', '|' + cab.map(() => '---').join('|') + '|', ...filas.map(f => '| ' + f.map(x => (x === undefined || x === null || x === '' ? '–' : x)).join(' | ') + ' |')].join('\n');
const nombreItem = id => (ITEMS[id] ? ITEMS[id].nombre : id === 'pocion_vida' ? 'Poción de vida' : id === 'pocion_mana' ? 'Poción de maná' : id);
const NOMBRE_CLASE = { guerrero: 'Guerrero', arquero: 'Arquero', mago: 'Mago' };
const STAT_N = { hp: 'Vida', atk: 'Ataque', def: 'Armadura', rm: 'RM', int: 'Intel.', mana: 'Maná', dmg: 'Daño' };
const bonusTxt = b => Object.entries(b || {}).filter(([, v]) => v).map(([k, v]) => (STAT_N[k] || k) + ' +' + (k === 'dmg' ? pct(v) : num(v))).join(', ');
const out = [];
const h = s => out.push('', s, '');
const p = s => out.push(s);

// ---------- encabezado ----------
p('# Balance del juego');
p('');
p('> **Archivo generado.** No lo edites a mano: cambia los datos en el código y corre `node tools/generar-balance.mjs` (desde la carpeta ARPG).');
p('> Fuentes: `src/config.js`, `src/data/pisos.js`, `src/data/items.js`, `src/data/misiones.js`, `src/data/oficios.js` y la lógica de botín de `src/scenes/DungeonScene.js`.');
p('> Para la idea general de nivel contra equipo, ver [balance-poder.md](balance-poder.md).');
p('');
p('Índice: [1. Personajes](#1-personajes) · [2. Habilidades](#2-habilidades) · [3. Equipo](#3-equipo) · [4. Monstruos](#4-monstruos) · [5. Pisos](#5-pisos) · [6. Guardianes y jefes](#6-guardianes-y-jefes) · [7. Tabla de botín](#7-tabla-de-botín) · [8. Misiones](#8-misiones) · [9. Constantes generales](#9-constantes-generales)');

// ---------- 1. Personajes ----------
h('## 1. Personajes');
p('Valores base de cada clase. Fórmula: `base + sube × (nivel − 1)`; desde el nivel ' + C.SOFT_NIVEL + ' cada nivel rinde la mitad (SOFT_NIVEL).');
p('Daño: cada punto de ' + 'ataque (guerrero, arquero) o inteligencia (mago) sobre el del nivel 1 suma **+' + pct(C.DMG_PER_POINT) + '** de daño. Sin arma se pega al ' + pct(C.UNARMED_MULT) + '.');
p('Armadura (contra daño físico) y resistencia mágica (RM, contra daño mágico): reducen el daño en `def / (def + ' + CB.COMBATE.defK(0) + ' + 4 × nivel del atacante)`, con tope de ' + pct(CB.COMBATE.defTope) + '. Diferencia de nivel: −' + pct(CB.COMBATE.difArriba) + ' de daño por cada nivel que el otro te supera (máx. −' + pct(CB.COMBATE.difArriba * CB.COMBATE.difMaxArriba) + '), +' + pct(CB.COMBATE.difAbajo) + ' por cada nivel que tú lo superas (máx. +' + pct(CB.COMBATE.difAbajo * CB.COMBATE.difMaxAbajo) + '). Cada golpe varía al azar ±' + pct(CB.COMBATE.azar) + '. Detalle en [combate-sistema.md](combate-sistema.md).');
p('');
p(tabla(['Clase', 'Vida', 'Ataque', 'Armadura', 'RM', 'Intel.', 'Maná', 'Regen. maná/s', 'Daño escala con'],
  CLASS_IDS.map(cl => { const S = STATS[cl]; const f = k => num(S[k].base) + ' (+' + num(S[k].sube) + ')';
    return [NOMBRE_CLASE[cl], f('hp'), f('atk'), f('def'), f('rm'), f('int'), CLASSES[cl].furia ? 'Furia 0-100' : f('mana'), CLASSES[cl].furia ? '–' : num(S.manaRegen), S.poder === 'atk' ? 'Ataque' : 'Inteligencia']; })));
p('');
p('Entre paréntesis: lo que sube por nivel. Valores calculados con la función real `statsOf` del juego (con el arma inicial equipada):');
const NIVELES = [1, 5, 10, 15, 20, 30];
CLASS_IDS.forEach(cl => {
  p('');
  p('**' + NOMBRE_CLASE[cl] + '**');
  p('');
  p(tabla(['Nivel', 'Vida', 'Ataque', 'Armadura', 'RM', 'Intel.', CLASSES[cl].furia ? 'Furia' : 'Maná', 'Mult. de daño', 'Reducción física / mágica (vs. su nivel)', 'XP para subir'],
    NIVELES.map(n => {
      const ch = { clase: cl, nivel: n, equipo: { arma: IT.ARMA_INICIAL[cl] }, arma: IT.ARMA_INICIAL[cl] };
      const s = C.statsOf(ch);
      return [n, s.hp, s.atk, s.def, s.rm, s.int, CLASSES[cl].furia ? 100 : s.mana, '×' + num(+C.levelDmgFor(ch).toFixed(2)), pct(C.defReduction(ch)) + ' / ' + pct(C.rmReduction(ch)), C.xpToNext(n)];
    })));
});
p('');
p('XP para subir de nivel: `' + C.XP_BASE + ' × nivel^' + num(C.XP_EXP) + '`.');
p('');
p('Regeneración de vida: en la cripta ' + num(C.REGEN_PER_SEC) + '/s o el ' + pct(C.REGEN_PCT) + ' de la vida máxima por segundo (lo mayor), solo sin enemigos alertados; en el pueblo ' + C.TOWN_REGEN_PER_SEC + '/s; en la plaza protegida ' + C.PLAZA_REGEN_PER_SEC + '/s.');

// ---------- 2. Habilidades ----------
h('## 2. Habilidades');
p('Todas las clases consiguen sus habilidades igual: la **1.ª** con el libro del alcalde (al 50 % de poder) y el tomo de maestría del piso 2 (100 %); la **2.ª** con el maestro al nivel 5. (El antiguo **refuerzo** de nivel 5, −25 % de recarga y +30 % de poder, ya no se elige; quien lo eligió lo conserva.)');
p('El daño de la tabla es el **base**: en juego se multiplica por el multiplicador de daño del personaje (sección 1).');
p('');
const F = C.FURIA;
const hab = {
  guerrero: [
    ['Básico', 'Espadazo (clic)', C.SLASH.damage, '–', seg(C.SLASH.cd), 'Un solo objetivo, alcance ' + C.SLASH.range + ' px. No empuja.'],
    ...CLASSES.guerrero.skills.map(sk => [sk.id === 'sangre' ? 'Hab. 1' : sk.id === 'abanico' ? 'Hab. 2' : 'Reservada', sk.nombre,
      sk.id === 'sangre' ? '–' : sk.id === 'abanico' ? '3 × ' + C.FURIOSOS.damage : C.SHOCK.damage,
      sk.rabia + ' furia', seg(sk.cd),
      sk.id === 'sangre' ? 'Gasta toda la furia; cura ' + num(F.cura * 100) + ' % de la vida máx. por punto (100 = ' + pct(F.cura * 100) + ').' :
      sk.id === 'abanico' ? 'Área ' + C.FURIOSOS.range + ' px alrededor, un golpe cada ' + seg(C.FURIOSOS.gapMs) + '.' :
      'Radio ' + C.SHOCK.radius + ' px, aturde ' + seg(C.SHOCK.stunMs) + '. Aún no se puede conseguir.'])
  ],
  arquero: [
    ['Básico', 'Flecha dirigida (clic)', C.ARROW.damage, '–', seg(C.ARROW.cd), 'Alcance ' + C.ARROW.range + ' px. Solo dispara quieto.'],
    ['Hab. 1', CLASSES.arquero.skills[0].nombre, C.POWER.damage, CLASSES.arquero.skills[0].mana + ' maná', seg(CLASSES.arquero.skills[0].cd), 'La siguiente flecha sale cargada (frena ' + C.POWER_CAST_MS + ' ms).'],
    ['Hab. 2', CLASSES.arquero.skills[1].nombre, C.PUSH.damage, CLASSES.arquero.skills[1].mana + ' maná', seg(CLASSES.arquero.skills[1].cd), 'Al impactar: círculo de ' + C.PUSH.slowRadio + ' px que ralentiza ' + pct(C.PUSH.slowPct) + ' por ' + seg(C.PUSH.slowMs) + ' (jefes la mitad).'],
    ['Hab. 3 (nivel 4)', CLASSES.arquero.skills[2].nombre, Math.round(C.ARROW.damage * 0.7) + ' × 5', CLASSES.arquero.skills[2].mana + ' maná', seg(CLASSES.arquero.skills[2].cd), 'Abanico de 5 flechas en 40°, 70 % del daño de la flecha cada una (se aprende solo al nivel 4).'],
    ['Hab. 4 (nivel 9)', CLASSES.arquero.skills[3].nombre, Math.round(C.ARROW.damage * 2.5), CLASSES.arquero.skills[3].mana + ' maná', seg(CLASSES.arquero.skills[3].cd), '250 % de la flecha; aturde 1,2 s (jefes la mitad que a los demás); se aprende sola al nivel 9.'],
    ['Hab. 5 (nivel 11)', CLASSES.arquero.skills[4].nombre, Math.round(C.ARROW.damage * 3), CLASSES.arquero.skills[4].mana + ' maná', seg(CLASSES.arquero.skills[4].cd), 'Hasta 2 trampas a la vez; al pisarlas, 300 % de la flecha en 80 px y enraízan 1,5 s (jefes la mitad).'],
    ['Hab. 6 (nivel 16)', CLASSES.arquero.skills[5].nombre, Math.round(C.ARROW.damage * 0.45) + ' × 8', CLASSES.arquero.skills[5].mana + ' maná', seg(CLASSES.arquero.skills[5].cd), 'Zona de 120 px donde apuntas (hasta 300 px): 8 golpes de 45 % en 4 s y ralentiza 20 %.'],
    ['Hab. 7 (nivel 18)', CLASSES.arquero.skills[6].nombre, '–', CLASSES.arquero.skills[6].mana + ' maná', seg(CLASSES.arquero.skills[6].cd), 'Marca 8 s: +25 % de daño recibido; si muere marcado, 15 % de vida y 20 de maná, y la marca salta al más cercano.'],
    ['Esquiva (nivel 7)', 'Voltereta', '–', C.VOLTERETA.mana + ' maná', seg(C.VOLTERETA.cd), 'Reemplaza la esquiva: salto atrás de ' + C.VOLTERETA.dist + ' px, invulnerable; la siguiente flecha básica es crítica segura (' + seg(C.VOLTERETA.critMs) + ' para usarla). El arquero lleva 4 ranuras de habilidad.']
  ],
  mago: [
    ['Básico', 'Misil dirigido (clic)', C.MISSILE.damage, '–', seg(C.MISSILE.cd), 'Alcance ' + C.MISSILE.range + ' px. Dispara caminando.'],
    ['Hab. 1', CLASSES.mago.skills[0].nombre, C.FIREBALL.damage, CLASSES.mago.skills[0].mana + ' maná', seg(CLASSES.mago.skills[0].cd), 'Apuntada con el mouse, alcance ' + C.FIREBALL.alcance + ' px; salpica ' + C.FIREBALL.splashDano + ' en ' + C.FIREBALL.splashRadio + ' px.'],
    ['Hab. 2', CLASSES.mago.skills[1].nombre, C.BLAST.damage, CLASSES.mago.skills[1].mana + ' maná', seg(CLASSES.mago.skills[1].cd), 'Zona de ' + C.BLAST.radius + ' px a máx. ' + C.BLAST.maxDist + ' px; cae tras ' + seg(C.BLAST.delayMs) + '.']
  ]
};
CLASS_IDS.forEach(cl => { p('**' + NOMBRE_CLASE[cl] + '**'); p(''); p(tabla(['Tecla', 'Nombre', 'Daño base', 'Costo', 'Recarga', 'Efecto'], hab[cl])); p(''); });
p('**Nivel de habilidad.** Toda habilidad parte en nivel 1. Al calmar el Corazón del Rift (misión m5) el maestro entrega un **tomo de técnica**: el jugador elige UNA habilidad y la sube un nivel. Igual para las 3 clases. Máximo hoy: nivel ' + C.SKILL_NIVEL_MAX + '. El costo de maná sube un 30 % de lo que sube el poder (las de furia no cambian).');
p('');
p(tabla(['Nivel', 'Poder', 'Espera'], Object.entries(C.SKILL_NIVELES).map(([n, d]) => [n, pct(d.poder), pct(d.espera)])));
p('');
p('Furia del guerrero: gana ' + pct(F.porGolpe) + ' del daño que pega; tras ' + seg(F.decaeTrasMs) + ' sin pelear pierde ' + F.decaePorSeg + ' por segundo.');

// ---------- 3. Equipo ----------
h('## 3. Equipo');
const eqFila = id => { const it = ITEMS[id]; return [it.nombre, it.clase ? NOMBRE_CLASE[it.clase] : 'Todas', bonusTxt(it.bonus)]; };
p('### Armas iniciales y del piso 1');
p('');
p(tabla(['Objeto', 'Clase', 'Bonos'], [...Object.values(IT.ARMA_INICIAL), 'espada_guardia', 'arco_guardia', 'baston_guardia', 'casco_cripta', 'armadura_cripta', 'perneras_cripta'].map(eqFila)));
p('');
p('### Equipo de los pisos 2 a 5 (lo sueltan guardianes y jefes)');
p('');
const filasP = [];
[2, 3, 4, 5].forEach(n => ['arma_guerrero', 'arma_arquero', 'arma_mago', 'casco', 'armadura', 'perneras'].forEach(b => { const id = b + '_p' + n; if (ITEMS[id]) filasP.push(['Piso ' + n, ...eqFila(id)]); }));
p(tabla(['Piso', 'Objeto', 'Clase', 'Bonos'], filasP));
p('');
p('Casco, armadura y perneras de los pisos 2-5 sirven a todas las clases (dan ataque e inteligencia; cada clase usa el que le corresponde).');
p('');
p('### Equipo fabricado (artesanos del pueblo)');
p('');
p('Lo fabricado sale **Normal** y con el nivel del piso donde se rescató al artesano, subiendo con la afinidad (tope 19: el tier III es de los pisos 16 en adelante). Con afinidad ' + OF.FINA_AFIN + ' el artesano ofrece la **pieza fina**: Raro garantizado con la propiedad de la pool 1 que se elige, por +2 esencias y +50 % de oro.');
p('');
const nomArt = { ayudante: 'Bruno (equipo básico Tier I, hasta que lleguen Gorm y Kara)', herrero: 'Gorm (casco, armadura, perneras)', armero: 'Kara (armas)' };
p(tabla(['Artesano', 'Afinidad 1', '2', '3', '4', '5'], Object.keys(OF.NIVEL_FAB).map(k => [nomArt[k], ...OF.NIVEL_FAB[k].map(n => 'nv ' + n)])));
p('');
p('Stats que da un set normal del arquero según el nivel del equipo (armadura / arma):');
p('');
p(tabla(['Nivel', 'Tier', 'Armadura', 'Arma'], [8, 10, 11, 17, 18, 19].map(L => [L, EQ.TIER_TXT[EQ.tierDe(L)], bonusTxt(EQ.statsBase('armadura', 'arquero', L)), bonusTxt(EQ.statsBase('arma', 'arquero', L))])));
p('Accesorios de Bruno (sirven a todas las clases; se desbloquean al hablar con él tras rescatar a Gorm; anillo con afinidad 2, amuleto con afinidad 3):');
p(tabla(['Nivel', 'Anillo', 'Amuleto'], [8, 9, 10, 11].map(L => [L, bonusTxt(EQ.statsBase('anillo', null, L)), bonusTxt(EQ.statsBase('amuleto', null, L))])));
p('');
p('Mejoras de Tobías (oro): ' + OF.MEJORAS_TOBIAS.map(m => 'afinidad ' + m.afin + ', ' + m.nombre + ': ' + m.det + ' ' + m.precio + ' oro').join('; ') + '. ' + OF.ELIXIRES_TOBIAS.map(e => 'Afinidad ' + e.afin + ', ' + e.nombre + ': ' + e.efecto + ', ' + e.precio + ' oro').join('; ') + '.');
p('Escolta de Bruno (pisos 6 a 15, una de cada 4 entradas si ya lo rescataste): hablas con él y lo cuidas 30 s; vienen 3 oleadas de 3 criaturas (4 desde el piso 10) con 60 % de vida, que le quitan vida si lo alcanzan (100 de vida). Si termina: 40 + 12 × piso de oro, 2 esencias, +1 de afinidad con Bruno y 50 % de un accesorio raro (si ya usas accesorios). Si cae, vuelve solo al pueblo y no pasa nada más.');
p('Élites y hordas (criaturas normales, no jefes): Élite (desde el piso 3, 8 % de las criaturas): doble vida, anillo dorado y una estrella en el nivel; aura al azar: rápida (+30 % de velocidad), blindada (+60 % de armadura y resistencia mágica) o vampírica (recupera la mitad del daño que te hace). Da el doble de experiencia, más oro, una segunda tirada de botín y hueso extra. Horda (desde el piso 6, 6 % de los puestos, máximo 3 por piso y solo al entrar): 7 a 10 criaturas con 35 % de vida, 40 % de experiencia, sin oro, pociones ni botín de equipo.');
p('Elixires de Elena (10 minutos, uno activo a la vez; la afinidad abre cada uno):');
p(tabla(['Afinidad', 'Elixir', 'Efecto', 'Pide'], OF.ELIXIRES.map(e => [e.afin, e.nombre, e.efecto, e.pide.map(([it, n]) => n + ' × ' + IT.ITEMS[it].nombre).join(', ') + ' + ' + e.oro + ' oro'])));
p('Refuerzo de Lyra (mejora la pieza, no la ranura; viaja con ella): cada nivel +1 a +5 sube un 6 % los números principales (arma y anillo: ataque; piezas: armadura y vida; amuleto: vida y maná). Esencias = paso (1, 2, 4, 7, 11) × tier (Cripta 1, I 2, II 3, III 5) × rareza (Normal 1, Raro 3, Épico 8); oro = esencias × 40. +4 sale el 70 % de las veces y +5 el 45 %; si falla se pierde el oro y la mitad de las esencias (la pieza no baja). Las partidas con runas antiguas las convierten en refuerzo de la pieza puesta.');
p(tabla(['Pieza (Tier I)', '+1', '+2', '+3', '+4', '+5', 'Total esencias'], ['normal', 'raro', 'epico'].map(r => { const cs = [0, 1, 2, 3, 4].map(n => OF.refuerzoCosto(n, { tier: 1, rareza: r }).esencia); return [r, ...cs, cs.reduce((a, b) => a + b, 0)]; })));

// ---------- 4. Monstruos ----------
h('## 4. Monstruos');
p('Valores **base** (piso 1). En cada piso se multiplican vida, daño y XP (sección 5). El daño que recibes se reduce después por tu defensa.');
p('');
const comunes = Object.keys(ENEMY_TYPES).filter(k => !ENEMY_TYPES[k].boss);
p(tabla(['Monstruo', 'Tipo', 'Vida', 'Daño', 'Golpe cada', 'Velocidad', 'Alerta (px)', 'XP', 'Oro'],
  comunes.map(k => { const T = ENEMY_TYPES[k], a = T.melee || T.ranged;
    return [T.nombre, T.ranged ? 'A distancia (' + T.ranged.range + ' px)' : 'Cuerpo a cuerpo', T.hp, a.damage, T.ranged ? seg(T.ranged.cd) : seg(a.windup + a.recover), num(T.speed), T.aggroR, T.xp, T.gold.join('-')]; })));
p('');
p('Reaparición: las criaturas vuelven a los ' + seg(C.RESPAWN_MS) + ' si estás a más de ' + C.RESPAWN_FAR + ' px. "Golpe cada" en cuerpo a cuerpo = aviso + recuperación.');

// ---------- 5. Pisos ----------
h('## 5. Pisos');
const habitantes = n => { const s = PISOS[n].sustituye || {}; return [...new Set(['soldado', 'arquero'].flatMap(k => [].concat(s[k] || k)))]; };
const XR = CB.COMBATE.extraRol;
p('Cada piso tiene un **nivel de criatura** (`src/combate.js`). Guardianes y sub jefes tienen +' + XR.guardian + ', jefes +' + XR.jefe + ' y supremos +' + XR.supremo + ' niveles: ahí están los muros. La vida y el golpe de las criaturas crecen con el nivel del piso.');
p('');
p(tabla(['Piso', 'Nivel criaturas', 'Nivel guardián / jefe / supremo', 'Vida ×', 'Golpe ×', 'XP ×', 'Monstruos comunes', 'Jefes', 'Cofre'],
  Object.keys(PISOS).map(Number).sort((a, b) => a - b).map(n => { const P = PISOS[n], N = CB.COMBATE.nivelPiso(n);
    return [n, N, (N + XR.guardian) + ' / ' + (N + XR.jefe) + ' / ' + (N + XR.supremo), num(+CB.COMBATE.vida(N).toFixed(2)), num(+CB.COMBATE.golpe(N).toFixed(2)), num(P.xp), habitantes(n).map(k => ENEMY_TYPES[k].nombre).join(', '), P.jefes.length, P.cofre]; })));
p('');
p('Monstruos comunes por piso (ya multiplicados):');
p('');
const filasM = [];
Object.keys(PISOS).map(Number).sort((a, b) => a - b).forEach(n => { const P = PISOS[n];
  habitantes(n).forEach(k => { const T = ENEMY_TYPES[k], a = T.melee || T.ranged;
    const k2 = CB.statsCriatura(T, n);
    filasM.push([n, T.nombre, k2.nivel, k2.hp, Math.round(a.damage * k2.golpe) + (T.magico ? ' (mágico)' : ''), k2.arm + ' / ' + k2.rm, Math.round(T.xp * P.xp)]); }); });
p(tabla(['Piso', 'Monstruo', 'Nivel', 'Vida', 'Daño (antes de tu defensa)', 'Armadura / RM', 'XP'], filasM));
p('');
p('Cofre: `arma` = arma de la guardia de tu clase (piso 1, una vez); `oro` = ' + '25 + 15 × (piso − 1) monedas; `materiales`/`esencia` (piso 5+) = 30 + 8 × piso monedas y 2-4 de cada material crudo (+3 Esencia del Rift en el cofre `esencia`).');
if (PI.HABITANTES_PURGADO) {
  const nombres = s => [...new Set(Object.values(s).flat())].map(k => ENEMY_TYPES[k].nombre).join(', ');
  p(''); p('El Rift se limpia por tramos (supremo del piso 5 → pisos 1-5; del 10 → 6-10; del 15 → 11-15). Con su tramo calmado, cada piso cambia de habitantes (cada aparición elige uno al azar): ' + Object.entries(PI.HABITANTES_PURGADO).map(([n, s]) => 'piso ' + n + ': ' + nombres(s)).join('; ') + '.');
  p(''); p('Monstruos nuevos del Rift calmado (sin multiplicar): ' + ['orco_bruto', 'arquero_orco'].filter(k => ENEMY_TYPES[k]).map(k => { const T = ENEMY_TYPES[k], a = T.melee || T.ranged; return T.nombre + ' (vida ' + T.hp + ', daño ' + a.damage + ', XP ' + T.xp + ')'; }).join('; ') + '.');
  if (PI.JEFES_PURGADO) { p(''); p('Jefes con el Rift calmado (mismo tipo, vida y ataques; otro aspecto, y los que invocan llaman duendes): ' + Object.entries(PI.JEFES_PURGADO).map(([a, b]) => ENEMY_TYPES[a].nombre + ' → ' + ENEMY_TYPES[b].nombre).join('; ') + '.'); }
}

// ---------- 6. Guardianes y jefes ----------
h('## 6. Guardianes y jefes');
const ATQ = { slam: 'Golpe', lunge: 'Embestida', fan: 'Abanico de proyectiles', nova: 'Nova (anillo)', chain: 'Cadenas (arrastra y aturde)', spit: 'Escupitajo', stomp: 'Pisotón (anillo)', summon: 'Invoca', volley: 'Lluvia de flechas', snipe: 'Tiro cargado', orb: 'Orbe', blink: 'Teletransporte' };
// Texto del daño de un ataque de jefe, ya multiplicado por el piso (m)
const danoAtq = (T, k, m) => { const B = T.boss || {}; if (k === 'slam') return String(Math.round(T.melee.damage * m)); if (k === 'blink') return '(sin daño)'; if (k === 'summon') return (B.summon && B.summon.count || 2) + ' × ' + ((B.summon && B.summon.tipo) ? ENEMY_TYPES[B.summon.tipo].nombre : 'Zombi menor'); const a = B[k] || C.BOSS_EXTRAS[k]; return a ? Math.round(a.damage * m) + (a.count ? ' × ' + a.count : '') : '?'; };
p('Cada piso tiene un jefe de cada tipo (guerrero, arquero, mago); los pisos 5, 10 y 15 suman un supremo. Desde el piso 6 hay además dos sub jefes en salas propias (en los pisos con artesano atrapado, uno es su carcelero y está en su sala). Arqueros y magos guardan distancia y disparan entre habilidades. Bajar es libre salvo del 4 al 5 (llave) y en los pisos de supremo (hay que vencerlo).');
p('');
p('Vida y daño **ya calculados con el nivel del piso**; el nivel propio del jefe pesa además por la diferencia de nivel y su armadura/RM. Con menos de la mitad de vida los jefes se enfurecen y suman la Nova. Aturdimientos y ralentizaciones les afectan a la mitad. Un jefe vencido vuelve a los ' + seg(C.JEFE_REAPARECE_MS) + ' (reloj real).');
p('');
const filasJ = [];
Object.keys(PISOS).map(Number).sort((a, b) => a - b).forEach(n => { const P = PISOS[n];
  P.jefes.forEach(j => { const T = ENEMY_TYPES[j.t], kit = j.kit || (T.boss && T.boss.kit) || ['slam', 'lunge', 'fan', 'chain'];
    const k2 = CB.statsCriatura(T, n, j);
    filasJ.push([n, j.nombre || T.nombre, (j.escolta ? 'Sub jefe' + (j.artesano ? ' (carcelero)' : '') : j.mini ? 'Guardián' : 'Jefe') + (T.tipo ? ' · ' + T.tipo : ''), k2.nivel, k2.hp, k2.arm + ' / ' + k2.rm, kit.map(k => ATQ[k] + ' ' + danoAtq(T, k, k2.golpe)).join('; '), Math.round(T.xp * P.xp), T.gold.join('-')]); }); });
p(tabla(['Piso', 'Nombre', 'Rango', 'Nivel', 'Vida', 'Armadura / RM', 'Ataques (daño)', 'XP', 'Oro'], filasJ));

// ---------- 7. Botín ----------
h('## 7. Tabla de botín');
// Botín de equipo (etapa 2): por rol de la criatura (src/data/equipo.js: BOTIN_EQUIPO); todos los jefes, en cualquier piso
p('### Equipo que sueltan las criaturas (todas, según su rol)');
p('');
p('Cada criatura suelta según su ficha, no según el piso. El **nivel oculto** del objeto es el nivel de las criaturas del piso donde cayó (sin el extra del jefe) y define su tier y sus stats base. Si suelta: 40 % arma, 60 % pieza (casco, armadura o perneras). La clase del arma (y de la pieza desde el tier I) es al azar, con +50 % para la clase afín al jefe.');
p('');
p(tabla(['Quién', 'Suelta equipo', 'Normal', 'Raro', 'Épico'], Object.entries(EQ.BOTIN_EQUIPO).map(([k, B]) => [{ normal: 'Monstruo normal', guardian: 'Guardián', subjefe: 'Sub jefe', jefe: 'Jefe', supremo: 'Supremo' }[k], pct(B.prob), pct(B.rareza[0]), pct(B.rareza[1]), pct(B.rareza[2])])));
p('');
p('### Rarezas y propiedades');
p('');
p(tabla(['Rareza', 'Stats base', 'Propiedades extra'], Object.values(EQ.RAREZA_EQ).map(R => [R.nombre, '×' + num(R.mult), R.pools === 0 ? 'ninguna' : R.pools === 1 ? '1 de la pool 1' : '1 de la pool 1 + 1 de la pool 2'])));
p('');
p('Tier según el nivel oculto: ' + [1, 7, 8, 13, 14, 19, 20].map(L => 'nv ' + L + ' → ' + EQ.TIER_TXT[EQ.tierDe(L)]).join(', ') + '.');
p('');
const rango = r => r ? (r[0] === r[1] ? '' + r[0] : r[0] + ' a ' + r[1]) : '–';
[1, 2].forEach(n => ['pieza', 'arma'].forEach(tp => {
  p('Pool ' + n + ' (' + (tp === 'arma' ? 'armas' : 'casco, armadura, perneras') + ')' + (n === 2 ? ', solo épicos' : '') + ':');
  p('');
  p(tabla(['Propiedad', 'Cripta', 'Tier I', 'Tier II', 'Tier III', 'Tope'], EQ.POOLS[n][tp].map(o => [o.nombre + (o.pct ? ' (%)' : ''), ...o.r.map(rango), EQ.TOPES[o.k] ? pct(EQ.TOPES[o.k]) : '–'])));
  p('');
}));
p('Crítico: ×' + num(EQ.CRITICO) + '. Reparto nivel / equipo (fracción que aporta un set normal de ese nivel): ' + [1, 5, 10, 15, 20, 25].map(L => 'nv ' + L + ' ' + pct(EQ.partEquipo(L))).join(', ') + '.');
p('');
p('### Elementos de las criaturas');
p('');
const filasEl = Object.entries(ENEMY_TYPES).filter(([k, T]) => (T.elem || T.res) && !k.endsWith('_purgado')).map(([k, T]) => [T.nombre + ' (`' + k + '`)', T.elem || '–', T.res ? Object.entries(T.res).map(([e, v]) => e + ' ' + (v > 0 ? '-' : '+') + Math.round(Math.abs(v) * 100) + ' %').join(', ') : 'neutro']);
p(tabla(['Criatura', 'Su magia es de', 'Daño que recibe por elemento'], filasEl));
p('');
p('### Botín único y de misión');
p('');
const unicos = [];
PISOS[1].jefes.filter(j => j.drop).forEach(j => unicos.push([1, ENEMY_TYPES[j.t].nombre, nombreItem(j.drop), '100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía)']));
unicos.push([1, 'Cofre del jefe', 'Arma de la guardia de tu clase', '100 % (una vez)']);
unicos.push([2, 'Sala cercana a la entrada', nombreItem('tomo_maestria'), 'Con la misión del tomo']);
Object.keys(PISOS).forEach(n => PISOS[n].jefes.filter(j => j.mision).forEach(j => unicos.push([n, ENEMY_TYPES[j.t].nombre, nombreItem(j.mision), '100 % con el encargo de Tobías activo'])));
Object.keys(PISOS).filter(n => PISOS[n].llave).forEach(n => PISOS[n].jefes.filter(j => !j.mini).forEach(j => unicos.push([n, ENEMY_TYPES[j.t].nombre, nombreItem('llave_pieza'), '100 % (una vez cada uno)'])));
p(tabla(['Piso', 'Fuente', 'Objeto', 'Probabilidad'], unicos));
p('');
p('### Pociones');
p('');
const POT = C.POTION_DROP;
p(tabla(['Monstruo', 'Poción de vida'], Object.keys(POT).map(k => [ENEMY_TYPES[k] ? ENEMY_TYPES[k].nombre : k, pct(POT[k])])));
p('');
const pmBase = C.POCION_MANA_DROP;
p('- Todo jefe y guardián suelta 1 poción de vida (100 %).');
p('- Poción de maná: ' + pct(pmBase) + ' por criatura común para clases con maná; ×1,5 (' + pct(pmBase * 1.5) + ') si la 1.ª habilidad cuesta más de 15 de maná. Hoy: ' + CLASS_IDS.filter(cl => !CLASSES[cl].furia).map(cl => NOMBRE_CLASE[cl] + ' ' + pct(pmBase * (CLASSES[cl].skills[0].mana > 15 ? 1.5 : 1))).join(', ') + '. El guerrero no recibe (usa furia).');
p('- Curan ' + C.POTION_HEAL + ' de vida / ' + C.MANA_POTION + ' de maná, y mejoran un 15 % con afinidad 3 y otro 15 % con afinidad 5 de la alquimista rescatada (hasta ' + Math.round(C.POTION_HEAL * 1.3) + ' / ' + Math.round(C.MANA_POTION * 1.3) + '). Precio en la tienda: vida ' + OF.precioPocion({}, 'vida') + ', maná ' + OF.precioPocion({}, 'mana') + ' monedas.');
p('');
p('### Materiales y restos por criatura');
p('');
p('Cada fila se tira por separado. El botín depende del estado del Rift:');
p('');
const filaTabla = (T, conPiso) => Object.entries(T).filter(([, l]) => l.length).map(([k, l]) => [ENEMY_TYPES[k] ? ENEMY_TYPES[k].nombre : k, l.map(b => nombreItem(b[0]) + ' ' + pct(b[1]) + (conPiso && b[2] > 1 ? ' (piso ' + b[2] + '+)' : '')).join('; ')]);
p('**Rift corrompido (pisos 1-5 antes de vencer al Corazón):** solo restos para vender.');
p('');
p(tabla(['Monstruo', 'Botín'], filaTabla(PI.BASURA_RIFT)));
p('');
p('**Rift calmado, pisos 1-5:** trofeos baratos.');
p('');
p(tabla(['Monstruo', 'Botín'], filaTabla(PI.BOTIN_PURGADO)));
p('');
p('**Pisos 6 en adelante:** materiales para fabricar.');
p('');
p(tabla(['Monstruo', 'Botín'], filaTabla(PI.BOTIN, true)));
p('');
p('Hueso antiguo (desde el piso 2): ' + Object.entries(PI.HUESO_DROP).map(([k, v]) => ENEMY_TYPES[k].nombre + ' ' + pct(v)).join(', ') + '.');
p('');
p('**Botín fijo de jefes y guardianes** (además del equipo):');
p('');
p(tabla(['Situación', 'Botín'], [
  ['Pisos 1-4, Rift corrompido', PI.BOTIN_JEFE(1, false).map(b => b[1] + ' ' + nombreItem(b[0])).join(', ')],
  ['Pisos 1-4, Rift calmado', PI.BOTIN_JEFE(1, true).map(b => b[1] + ' ' + nombreItem(b[0])).join(', ')],
  ['Piso 5', PI.BOTIN_JEFE(5, false).map(b => b[1] + ' ' + nombreItem(b[0])).join(', ')],
  ['Sub jefes, pisos 6-15 (además 35 % de poción de vida)', PI.BOTIN_JEFE(6, true, true).map(b => b[1] + ' ' + nombreItem(b[0])).join(', ')],
  ['Pisos 6-10', PI.BOTIN_JEFE(6, true).map(b => b[1] + ' ' + nombreItem(b[0])).join(', ')],
  ['Pisos 11-15', PI.BOTIN_JEFE(11, true).map(b => b[1] + ' ' + nombreItem(b[0])).join(', ')]
]));
p('');
p('### Precio de venta al mercader');
p('');
p(tabla(['Objeto', 'Precio'], Object.keys(ITEMS).filter(id => ITEMS[id].precio).map(id => [ITEMS[id].nombre, OF.precioVenta({}, id)])));

// ---------- 8. Misiones ----------
h('## 8. Misiones');
p('Misión del alcalde (jefe del piso 1): ' + MI.REWARD_CRIPTA.oro + ' monedas y ' + MI.REWARD_CRIPTA.xp + ' XP.');
p('');
p(tabla(['Misión', 'Objetivo', 'Oro', 'XP'], Object.values(MI.MISIONES).map(m => [m.titulo, m.objetivo, m.oro, m.xp])));

// ---------- 9. Constantes ----------
h('## 9. Constantes generales');
p(tabla(['Qué', 'Valor'], [
  ['Ritmo general (RITMO)', num(C.RITMO)],
  ['Velocidad del jugador', num(C.PLAYER_SPEED)],
  ['Esquiva', 'velocidad ' + num(C.DODGE_SPEED) + ', dura ' + C.DODGE_MS + ' ms, recarga ' + seg(C.DODGE_CD)],
  ['Invulnerable tras recibir golpe', C.INVULN_MS + ' ms'],
  ['Volver al pueblo (T)', seg(C.RECALL_MS)],
  ['Alcance de habilidades dirigidas', C.SKILL_RANGE + ' px'],
  ['Pisos de la Cripta', MAX_PISO],
  ['Mochila / bodega', IT.INV_SIZE + ' / ' + IT.BODEGA_SIZE + ' espacios']
]));
p('');

const destino = path.join(RAIZ, 'docs/balance.md');
fs.writeFileSync(destino, out.join('\n'));
console.log('Escrito ' + path.relative(RAIZ, destino) + ' (' + out.length + ' líneas)');
