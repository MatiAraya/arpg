'use strict';
// Todo el balance vive aquí. Una habilidad = { forma, elemento, puntos: { dano, cooldown, cantidad } }.

// Los 3 parámetros mejorables. "cantidad" significa algo distinto según la forma (ver FORMAS.cantidad).
const PARAMETROS = {
  dano:     { nombre: 'Daño',     max: 5, porPunto: 0.15 },
  cooldown: { nombre: 'Cooldown', max: 5, porPunto: 0.08 },
  cantidad: { nombre: 'Cantidad', max: 3 }
};

// Identidad de cada elemento: un golpe siempre hace algo, sube por acumulación y al tope hace mucho más.
const ELEMENTOS = {
  hielo:  { nombre: 'Hielo',  dano: 1.0, base: '150,208,232', luz: '228,247,255', osc: '62,112,150',
            regla: 'Cada golpe suma frío: con más frío, el enemigo va más lento y recibe más daño. Con 6 se congela y se le pega 80% más; a un jefe, durante 4 s.',
            ulti: '8 s: el frío se acumula al doble y los congelados reciben 60 % más de daño.' },
  fuego:  { nombre: 'Fuego',  dano: 1.0, base: '255,132,52',  luz: '255,216,136', osc: '140,48,24',
            regla: 'Cada golpe suma una brasa: con más brasas, quema más. Con 5 estalla, y daña también a los de al lado. A un jefe le corta el ataque, como mucho una vez cada 3 s.',
            ulti: '8 s: las brasas se acumulan al doble y cada estallido pega 50 % más.' },
  tierra: { nombre: 'Tierra', dano: 1.32, base: '176,146,96',  luz: '216,192,142', osc: '92,72,46',
            regla: 'Cada impacto da escudo al mago. Según la habilidad, frena, aturde o levanta. A los aturdidos se les pega 35% más y en el aire 70% más; al caer reciben otro golpe.',
            ulti: '8 s: un escudo cubre al mago al instante, y todo escudo que gana vale el doble. Cada golpe que recibe vuelve triplicado a quien lo dio y alcanza a los que estén cerca.' }
};
const REGLAS = {
  frioTope: 6, frioPorGolpe: 2, frioDura: 4, frioLento: 0.08, frioBono: 0.06, congelaPorFrio: 1.6, bonoCongelado: 0.8,
  heladaSolo: 4,           // un boss se descongela al tiro, pero estos segundos los golpes de hielo le siguen pegando como si estuviera congelado
  brasasTope: 5, brasaDura: 4, brasaBase: 1.2, brasaPorDano: 0.03, brasaBono: 0.03, estallidoBase: 6, estallidoPorDano: 0.2, estallidoRadio: 95,
  estallidoCorta: .8, estallidoCada: 3,   // a un boss, el estallido le corta el ataque y lo aturde esos segundos; no puede repetirse antes de `estallidoCada`. estallidoCorta 0 lo apaga
  bonoAire: 0.7, bonoAturdido: 0.35, aireMax: 2.4, caidaPorDano: 0.35, caidaAturde: 0.35,
  bonoAjeno: 0.5,          // parte del bono que aprovecha un golpe de otro elemento (builds híbridas)
  bonoZona: 1.25,
  escudoBase: 3, escudoPorDano: 0.1, escudoMax: 50, escudoDura: 6,
  ccEnJefes: 0.75, ccEnSolo: 0.6, regenBoss: 0.5, escudoBoss: 0.3, // parte de cada golpe de un boss que para el escudo
   ultiDura: 8, ultiCd: 40,
  // Ulti de tierra. inicio y tope del escudo: parte de la vida máxima; todo escudo ganado vale "doble". boss: parte de cada golpe de un boss que para el escudo.
  // refleja: cuánto del golpe (antes del escudo) vuelve a quien lo dio; cerca y radio: lo que llega a los demás
  ultiTierra: { inicio: .25, tope: .5, doble: 2, boss: .6, refleja: 3, cerca: .5, radio: 160 }
};

// Qué va en cada tecla, igual para todos los elementos.
const ROLES = ['Rápida', 'Daño o control', 'Movilidad, zona o mejora', 'Grande'];

// rol: tecla donde va (0 a 3). casa: elemento de origen (acepta cualquiera). pila: cuánto acumula cada impacto (1 = normal).
// tierra: qué hace al usarla con tierra: ['levanta' o 'aturde', segundos], ['frena', velocidad que le queda, segundos] o ['nada']. Sin definir, frena un poco. fuerza: potencia del efecto elemental; desde 1 congela o levanta de inmediato (segundos aprox.).
const FORMAS = {
  vacia:    { rol: -1, casa: null, nombre: 'Vacía', dano: 0, cd: 1, rango: 1, fuerza: 0, base: 1, paso: 0, cantidad: '', que: '' }, // tecla sin habilidad en el modo aventura
  lanza:    { rol: 0, casa: 'hielo', nombre: 'Icicle',     dano: 29, cd: 2.6, rango: 620, fuerza: 0,  base: 1, paso: 1, cantidad: 'Lanzas',
              que: 'Lanza de hielo, recta y veloz. Atraviesa a todos los que encuentra.' },
  orbe:     { rol: 0, casa: 'fuego', nombre: 'Burnerang',      dano: 13, cd: 2.6, rango: 340, fuerza: 0,  base: 1, paso: 1, cantidad: 'Orbes',
              que: 'El orbe sale, frena y regresa al mago golpeando dos veces. Al atraparlo, el mago corre 12% más por 1 s.' },
  puas:     { rol: 0, casa: 'tierra', tierra: ['nada'], nombre: 'Spikeline',      dano: 24, cd: 2.6, rango: 400, fuerza: .4, base: 1, paso: 1, cantidad: 'Líneas', cargas: 2,
              que: 'Una línea de púas brota desde el mago. Guarda 2 cargas.' },
  esquirlas:{ rol: 0, casa: 'hielo', nombre: 'Shardgun', dano: 12, cd: 2.6, rango: 300, fuerza: 0, pila: .6, base: 3, paso: 1, cantidad: 'Esquirlas',
              que: 'Abanico corto de esquirlas. De cerca, todas dan en el mismo enemigo.' },
  rafaga:   { rol: 0, casa: 'fuego', nombre: 'Hot Shots', dano: 16, cd: 2.6, rango: 480, fuerza: 0, pila: .7, base: 3, paso: 1, cantidad: 'Bolas',
              que: 'Bolas de fuego, una tras otra, hacia el cursor. Cada una golpea al primero que toca.' },
  latigo:   { rol: 0, casa: 'tierra', tierra: ['frena', .6, 2], nombre: 'Whiplash', cargas: 2, dano: 30, cd: 2.4, rango: 185, fuerza: .3, base: 1, paso: 1, cantidad: 'Latigazos',
              que: 'Un látigo de tierra barre todo lo que el mago tiene al frente, corto y ancho. Guarda 2 cargas.' },
  arco:     { rol: 1, casa: 'fuego', nombre: 'Heatwave',      dano: 36, cd: 6,  rango: 230, fuerza: .3, base: 1, paso: 1, cantidad: 'Arcos',
              que: 'Arco de fuego de 120° que se abre al avanzar y empuja un poco.' },
  cono:     { rol: 1, casa: 'hielo', tierra: ['aturde', 1.2], nombre: 'Brainfreeze',      dano: 16, cd: 7,  rango: 240, fuerza: 2,  base: 1, paso: 1, cantidad: 'Pulsos',
              que: 'Golpe corto al frente, con el efecto del elemento muy marcado.' },
  muro:     { rol: 1, casa: 'tierra', tierra: ['aturde', 1], nombre: 'Wallop',      dano: 24, cd: 9,  rango: 430, fuerza: 1.5, base: 1, paso: 1, cantidad: 'Muros',
              que: 'Una pared de tierra avanza y deja su efecto fuerte en todo lo que atraviesa.' },
  paredes:  { rol: 1, casa: 'hielo', tierra: ['aturde', 1], nombre: 'Cold Press', dano: 24, cd: 9, rango: 250, fuerza: 1.5, base: 1, paso: 1, cantidad: 'Cierres',
              que: 'Dos paredes de hielo se cierran frente al mago: juntan a los enemigos al centro y les dejan el efecto fuerte.' },
  cruz:     { rol: 1, casa: 'fuego', nombre: 'Crossfire', dano: 38, cd: 6, rango: 290, radio: 80, fuerza: .3, base: 1, paso: 1, cantidad: 'Estallidos',
              que: 'Dos látigos de fuego se cruzan donde apunta el mago y golpean todo a su paso. Medio segundo después, el cruce estalla.' },
  roca:     { rol: 1, casa: 'tierra', tierra: ['levanta', 1], nombre: "Rock 'n' Roll", dano: 30, cd: 8, rango: 520, fuerza: 1.3, base: 1, paso: 1, cantidad: 'Rocas',
              que: 'Una roca rueda en línea y deja el efecto fuerte en los que atropella.' },
  zona:     { rol: 2, casa: 'hielo', nombre: 'Below Zero',      dano: 4,  cd: 18, rango: 330, radio: 290, fuerza: 0, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
              que: 'Círculo de hielo que crece y dura 10 s. Acumula frío cada segundo, y a los de adentro les pega 25% más.' },
  estela:   { rol: 2, casa: 'fuego', nombre: 'Hotfoot',    dano: 6,  cd: 14, rango: 0,   fuerza: 0,  base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
              que: '6 s de carrera, 45% más veloz. El rastro de fuego marca a quien lo pise.' },
  salto:    { rol: 2, casa: 'tierra', nombre: 'Touchdown',     dano: 40, cd: 12, rango: 400, fuerza: 0,  base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
              que: 'El mago se lanza hacia el cursor (o hacia el enemigo más cercano a él) y levanta por el aire a los que caen cerca.' },
  carga:    { rol: 2, casa: 'fuego', tierra: ['aturde', .6], nombre: 'Wait... Boom', dano: 55, cd: 15, rango: 210, fuerza: .5, base: 1, paso: 1, cantidad: 'Novas',
              que: '10 s de carrera, 10% más veloz. Cada impacto del mago, de cualquier elemento, agranda la nova. Se suelta cuando quiera; con 10 golpes llega al máximo. Si no, estalla sola.' },
  copia:    { rol: 2, casa: 'hielo', tierra: ['aturde', .7], nombre: 'Ice Twin', dano: 45, cd: 12, rango: 190, radio: 120, fuerza: .8, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
              que: 'El mago se desliza hacia donde camina y deja una copia de hielo. Los enemigos la siguen por 3 s y luego estalla.' },
  alfombra: { rol: 2, casa: 'fuego', nombre: 'Fire Carpet', dano: 9, cd: 11, rango: 260, fuerza: 0, base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
              que: 'Un salto hacia el cursor deja una alfombra de fuego que dura 4 s y quema cada medio segundo.' },
  tunel:    { rol: 2, casa: 'tierra', nombre: 'Undermine', dano: 45, cd: 12, rango: 0, radio: 115, fuerza: 1, tierra: ['aturde', 1], base: 1, paso: 1, cantidad: 'Cargas', cargas: 1,
              que: 'Hasta 1,5 s bajo el suelo: el mago corre 50% más, nadie lo golpea y lo pierden de vista. Al volver a invocarla, o al lanzar otra habilidad, sale golpeando a los que estén encima.' },
  estrella: { rol: 3, casa: 'hielo', tierra: ['levanta', 1], nombre: 'Polaris',  dano: 82, cd: 26, rango: 190, fuerza: 1.2, base: 1, paso: 1, cantidad: 'Explosiones',
              que: 'Una estrella de hielo queda en el suelo. Al invocarla de nuevo detona; a los 5 s revienta sola.' },
  bloque:   { rol: 3, casa: 'hielo', tierra: ['levanta', 1.2], nombre: 'Icebang', dano: 125, cd: 22, rango: 420, radio: 92, fuerza: 1.8, base: 1, paso: 1, cantidad: 'Bloques',
              que: 'Un bloque enorme de hielo cae del cielo donde apunta el mago. Si apunta a un enemigo, lo sigue mientras cae. En el centro pega más del doble que en la orilla: el arma contra un jefe.' },
  meteoros: { rol: 3, casa: 'fuego', nombre: 'Hellrain',  dano: 18, cd: 20, rango: 480, fuerza: .3, pila: .8, base: 16, paso: 6, cantidad: 'Meteoros',
              que: 'Una lluvia de meteoros cubre un área grande frente al mago. Uno de cada tres busca a un enemigo; el resto cae al azar.' },
  erupcion: { rol: 3, casa: 'tierra', tierra: ['frena', .4, 3], nombre: 'Rocktopus',  dano: 78, cd: 22, rango: 200, fuerza: 1.5, base: 1, paso: 1, cantidad: 'Ondas',
              que: 'Se planta bajo los pies del mago y abre ocho tentáculos que ralentizan un 60 % a los enemigos. Tras 1 s se cierran, arrastran al centro a los que sigan dentro y los aplastan. A los jefes no los mueve.' },
  quiebre:  { rol: 3, casa: 'hielo', nombre: 'Icebreaker', dano: 50, cd: 22, rango: 330, fuerza: 0, base: 1, paso: 1, cantidad: 'Ondas',
              que: 'Una onda sale del mago y pega más mientras más cargado esté el enemigo. A los congelados o en el aire los revienta y salpica a los de al lado; a los quemados les hace estallar las brasas.' },
  bola:     { rol: 3, casa: 'fuego', tierra: ['levanta', .8], nombre: 'Hot Potato', dano: 75, cd: 22, rango: 520, fuerza: .8, base: 1, paso: 1, cantidad: 'Explosiones',
              que: 'Una bola de fuego avanza lenta, crece y quema lo que toca. Al invocarla otra vez revienta; mientras más grande, más pega.' },
  grieta:   { rol: 3, casa: 'tierra', tierra: ['levanta', 1.2], nombre: 'Faultline', dano: 75, cd: 22, rango: 600, fuerza: 1.6, base: 1, paso: 1, cantidad: 'Grietas',
              que: 'El suelo se abre en una línea larga y revienta con el efecto fuerte de la tierra.' }
};

// Cooldown estándar por tecla (Mage's Room): todas las habilidades de una tecla parten con el mismo cooldown, y como cada rango baja el cooldown igual en todas (hasta 32 %), el mínimo también es el mismo.
// Al igualar el cooldown se reescala el daño con la misma proporción, para que el DPS de cada habilidad no cambie.
const CD_TECLA = [2.6, 8, 14, 22];
for (const f in FORMAS) { const F = FORMAS[f]; if (F.rol < 0) continue; const k = CD_TECLA[F.rol] / F.cd; if (Math.abs(k - 1) < .001) continue; F.dano = Math.round(F.dano * k * 10) / 10; F.cd = CD_TECLA[F.rol]; }

const MAGOS = {
  hielo:  ['lanza', 'cono', 'zona', 'estrella'],
  fuego:  ['orbe', 'arco', 'carga', 'meteoros'],
  tierra: ['puas', 'muro', 'salto', 'erupcion']
};

const ENEMIGOS = {
  muneco:   { nombre: 'Muñeco',      hp: 1000, r: 18, vel: 0,  esc: 1.5 },
  zombi:    { nombre: 'Zombi',       hp: 200,  r: 18, vel: 58, esc: 1.5,  sprite: 'zombi',            ataque: 'slash',     carga: 3 },
  esqueleto:{ nombre: 'Esqueleto',   hp: 130,  r: 16, vel: 88, esc: 1.5,  sprite: 'esqueleto',        ataque: 'slash',     carga: 2 },
  arquero:  { nombre: 'Arquero',     hp: 100,  r: 16, vel: 70, esc: 1.5,  sprite: 'esqueleto_arquero',ataque: 'shoot',     carga: 9 },
  orco:     { nombre: 'Orco',        hp: 280,  r: 19, vel: 68, esc: 1.65, sprite: 'orco_guerrero',    ataque: 'slash',     carga: 2 },
  chaman:   { nombre: 'Chamán',      hp: 130,  r: 16, vel: 55, esc: 1.5,  sprite: 'chaman_orco',      ataque: 'spellcast', carga: 5 },
  caballero:{ nombre: 'Caballero',   hp: 1800, r: 34, vel: 58, esc: 2.5,  sprite: 'jefe_cripta',      ataque: 'slash',     carga: 2, jefe: true },
  nigromante:{ nombre: 'Nigromante', hp: 1600, r: 30, vel: 60, esc: 2.3,  sprite: 'nigromante',       ataque: 'spellcast', carga: 5, jefe: true },
  capitan:  { nombre: 'Capitán orco', hp: 1700, r: 30, vel: 66, esc: 2.4,  sprite: 'orco_guerrero',    ataque: 'slash',     carga: 2, jefe: true },
  // Los orcos
  duende:   { nombre: 'Duende',       hp: 130,  r: 15, vel: 112, esc: 1.45, sprite: 'duende',       ataque: 'slash',     carga: 2 },
  cazador:  { nombre: 'Cazador orco', hp: 1500, r: 28, vel: 74,  esc: 2.3,  sprite: 'cazador_orco', ataque: 'shoot',     carga: 9, jefe: true },
  chamanMayor: { nombre: 'Chamán mayor', hp: 1500, r: 28, vel: 54, esc: 2.4, sprite: 'chaman_mayor', ataque: 'spellcast', carga: 5, jefe: true },
  // La torre de Magnus
  grimorio: { nombre: 'Grimorio', hp: 110,  r: 16, vel: 112, esc: 1.35, sprite: 'grimorio', ataque: 'ataque', carga: 2, vivo: true },
  vela:     { nombre: 'Vela',     hp: 170,  r: 16, vel: 56,  esc: 1.5,  sprite: 'vela',     ataque: 'ataque', carga: 2, vivo: true },
  aprendiz: { nombre: 'Aprendiz', hp: 120,  r: 15, vel: 66,  esc: 1.5,  sprite: 'mago',     ataque: 'spellcast', carga: 5 },
  isaac:    { nombre: 'Isaac',    hp: 1450, r: 26, vel: 74,  esc: 2.3,  sprite: 'isaac',    ataque: 'spellcast', carga: 5, jefe: true, tinte: ['mago', 'rgba(170,218,242,.42)'] },
  wickard:  { nombre: 'Wickard',  hp: 1450, r: 30, vel: 66,  esc: 1.5,  sprite: 'wickard',  ataque: 'ataque', carga: 2, jefe: true, vivo: true },
  clay:     { nombre: 'Clay',     hp: 1750, r: 32, vel: 52,  esc: 1.5,  sprite: 'clay',     ataque: 'ataque', carga: 2, jefe: true },
  // Los no-muertos
  centinela:{ nombre: 'Centinela',        hp: 1500, r: 30, vel: 62, esc: 2.4, sprite: 'centinela_hueso', ataque: 'slash', carga: 2, jefe: true },
  tirador:  { nombre: 'Tirador de hueso', hp: 1400, r: 26, vel: 72, esc: 2.3, sprite: 'tirador_hueso',   ataque: 'shoot', carga: 9, jefe: true },
  // El pantano
  babosa:   { nombre: 'Babosa',       hp: 140, r: 18, vel: 62, esc: 1.5, sprite: 'babosa',     ataque: 'ataque', carga: 2, vivo: true },
  gorda:    { nombre: 'Babosa gorda', hp: 260, r: 30, vel: 46, esc: 1.5, sprite: 'gorda',      ataque: 'ataque', carga: 2, vivo: true },
  escupidora:{ nombre: 'Escupidora',  hp: 120, r: 20, vel: 58, esc: 1.4, sprite: 'escupidora', ataque: 'ataque', carga: 2 },
  madre:    { nombre: 'Babosa madre',    hp: 1650, r: 46, vel: 44, esc: 1.5, sprite: 'madre',   ataque: 'ataque', carga: 2, jefe: true, vivo: true },
  tragado:  { nombre: 'Soldado tragado', hp: 1600, r: 34, vel: 62, esc: 1.5, sprite: 'tragado', ataque: 'ataque', carga: 2, jefe: true, vivo: true },
  mano:     { nombre: 'Mano del fango',  hp: 1350, r: 34, vel: 40, esc: 1.5, sprite: 'mano',    ataque: 'ataque', carga: 2, jefe: true, vivo: true },
  pedazo:   { nombre: 'Pedazo de Humud', hp: 70,  r: 20, vel: 58, esc: 1.5, sprite: 'pedazo',  ataque: 'ataque', carga: 2, vivo: true, objeto: true },
  // Los golems
  guijarros:{ nombre: 'Guijarros',    hp: 140, r: 17, vel: 80, esc: 1.2, sprite: 'guijarros', ataque: 'ataque', carga: 2 },
  golemito: { nombre: 'Golem chico',  hp: 300, r: 24, vel: 46, esc: 1.3, sprite: 'golemito',  ataque: 'ataque', carga: 2 },
  cristal:  { nombre: 'Cristal',      hp: 130, r: 20, vel: 0,  esc: 1.1, sprite: 'cristal',   ataque: 'ataque', carga: 2, vivo: true },
  golemArena:  { nombre: 'Golem de arena',   hp: 1500, r: 34, vel: 64, esc: 1.3, sprite: 'g_arena',   ataque: 'ataque', carga: 2, jefe: true },
  golemHierro: { nombre: 'Golem de hierro',  hp: 2100, r: 38, vel: 42, esc: 1.3, sprite: 'g_hierro',  ataque: 'ataque', carga: 2, jefe: true },
  golemCristal:{ nombre: 'Golem de cristal', hp: 1450, r: 32, vel: 60, esc: 1.25, sprite: 'g_cristal', ataque: 'ataque', carga: 2, jefe: true },
  // El bosque sin sol
  ramita:   { nombre: 'Ramita',  hp: 95,  r: 14, vel: 108, esc: 1.4, sprite: 'ramita', ataque: 'ataque', carga: 2 },
  tocon:    { nombre: 'Tocón',   hp: 300, r: 24, vel: 48,  esc: 1.4, sprite: 'tocon',  ataque: 'ataque', carga: 2 },
  hongo:    { nombre: 'Hongo',   hp: 140, r: 20, vel: 0,   esc: 1.4, sprite: 'hongo',  ataque: 'ataque', carga: 2, vivo: true },
  lenador:  { nombre: 'Leñador',           hp: 1650, r: 32, vel: 64, esc: 1.45, sprite: 'lenador',    ataque: 'ataque', carga: 2, jefe: true },
  ciervo:   { nombre: 'Ciervo de corteza', hp: 1450, r: 34, vel: 84, esc: 1.45, sprite: 'ciervo',     ataque: 'ataque', carga: 2, jefe: true },
  enredadera:{ nombre: 'Enredadera',       hp: 1450, r: 34, vel: 0,  esc: 1.45, sprite: 'enredadera', ataque: 'ataque', carga: 2, jefe: true, vivo: true },
  semilla:  { nombre: 'Semilla', hp: 22,  r: 14, vel: 0, esc: 1.5, sprite: 'semilla',  ataque: 'ataque', carga: 2, vivo: true, objeto: true },
  arbol:    { nombre: 'Árbol',   hp: 170, r: 22, vel: 0, esc: 1.5, sprite: 'arbolito', ataque: 'ataque', carga: 2, vivo: true, objeto: true },
  // Bosses en solitario: los tres primeros están en bosses.js y los otros en bosses2.js
  ogro:     { nombre: 'Ogchained', hp: 2400, r: 38, vel: 95, esc: 3.1, sprite: 'ogro', ataque: 'slash', carga: 2, jefe: true, solo: true },
  magoViejo:{ nombre: 'Magnus', hp: 2300, r: 24, vel: 92, esc: 2, sprite: 'magnus_hielo', ataque: 'spellcast', carga: 5, jefe: true, solo: true },
  armadura: { nombre: 'Hollowguard', hp: 820, r: 34, vel: 70, esc: 2.7, sprite: 'jefe_cripta', ataque: 'slash', carga: 2, jefe: true, solo: true },
  humud:    { nombre: 'Humud',   hp: 2300, r: 46, vel: 60, esc: 1.6, sprite: 'humud',   ataque: 'ataque', carga: 2, jefe: true, solo: true, vivo: true },
  goulem:   { nombre: 'Goulem',  hp: 2600, r: 48, vel: 54, esc: 1.6, sprite: 'goulem',  ataque: 'ataque', carga: 2, jefe: true, solo: true },
  unsunny:  { nombre: 'Unsunny', hp: 2500, r: 48, vel: 44, esc: 1.5, sprite: 'unsunny', ataque: 'ataque', sprite: 'unsunny', ataque: 'ataque', carga: 2, jefe: true, solo: true, vivo: true },
  trifter:  { nombre: 'Trifter', hp: 2500, r: 38, vel: 105, esc: 3.1, sprite: 'ogro', ataque: 'slash', carga: 2, jefe: true, solo: true }
};

// Hojas propias (una fila por animación: caminar, ataque, caer): ancho y alto de cada cuadro, altura del pie, centro y alto del cuerpo
const HOJAS = {
  humud: [176, 146, 138, 88, 118], pedazo: [64, 56, 50, 30, 34], babosa: [60, 52, 46, 28, 30], gorda: [96, 80, 73, 46, 56], escupidora: [76, 66, 60, 36, 46], madre: [140, 112, 104, 68, 76], tragado: [128, 112, 101, 50, 94], mano: [112, 126, 116, 54, 108],
  unsunny: [240, 222, 210, 114, 170], arbolito: [150, 122, 115, 40, 100], semilla: [40, 40, 36, 20, 28], lenador: [140, 138, 130, 60, 104], ramita: [52, 64, 59, 25, 50], tocon: [78, 72, 66, 37, 58], hongo: [66, 66, 60, 32, 54], ciervo: [152, 146, 138, 74, 96], enredadera: [132, 126, 118, 62, 98],
  grimorio: [84, 76, 92, 41, 94], vela: [54, 70, 63, 25, 56], wickard: [140, 150, 142, 68, 126], clay: [136, 142, 133, 62, 104],
  goulem: [272, 226, 212, 134, 140], goulem_i: [272, 226, 212, 134, 140], goulem_d: [272, 226, 212, 134, 140], goulem_n: [272, 226, 212, 134, 140], guijarros: [104, 70, 63, 50, 34], golemito: [120, 104, 97, 52, 66], cristal: [112, 112, 103, 56, 78], g_arena: [180, 168, 160, 84, 130], g_hierro: [196, 186, 175, 84, 130], g_cristal: [212, 200, 184, 96, 136]
};

// [tipo, x, y] medido desde el centro de la sala
const GRUPOS = {
  campamento: { nombre: 'Campamento', oculto: true, tema: 'campamento', lista: [] }, sala: { nombre: 'Sala del Rift', oculto: true, lista: [] }, // modo aventura
  munecos: { nombre: 'Muñecos', lista: [['muneco',190,-70],['muneco',190,20],['muneco',250,-25],['muneco',-240,0]] },
  pocos:   { nombre: 'Pocos',   lista: [['zombi',-330,-120],['esqueleto',340,-160],['arquero',60,-330],['orco',-300,220],['chaman',360,240]] },
  horda:   { nombre: 'Horda',   lista: [['zombi',-380,-150],['zombi',-420,-80],['zombi',-400,20],['zombi',-440,110],['esqueleto',400,-220],['esqueleto',450,-140],['esqueleto',420,-40],['esqueleto',460,60],
                                        ['arquero',-60,-420],['arquero',120,-430],['arquero',20,430],['orco',-330,320],['orco',340,330],['chaman',520,260],['chaman',-540,-260]] },
  jefes:   { nombre: 'Jefes',   lista: [['caballero',-420,-160],['nigromante',440,-180]] },
  ogro:      { nombre: 'Ogchained', solo: true, lista: [['ogro',0,0]], tema: 'ogro',
               lore: 'Primer gran error de Magnus en el Rift. No pudo frenarlo, así que lo encadenó a cuatro pilares para tapar el paso. Lleva días furioso tirando del hierro. Consejo: cuando embiste en línea recta, hágalo chocar contra uno de los cuatro pilares; queda aturdido casi cuatro segundos.' },
  magoViejo: { nombre: 'Magnus', solo: true, lista: [['magoViejo',0,-120]], tema: 'mago',
               lore: 'Hermano del mago. Se metió al Rift hace pocos días para dominar los tres elementos de una vez. El experimento le borró la memoria, y el Rift no lo suelta.' },
  armadura:  { nombre: 'Hollowguard', solo: true, lista: [['armadura',0,-120]], tema: 'guardia',
               lore: 'Armadura animada que Magnus puso a vigilar el paso hacia su torre hasta nuevo aviso. Su creador perdió la memoria, nadie lo relevó y sigue pidiendo permiso a todos.' },
  humud:     { nombre: 'Humud', solo: true, tema: 'pantano', lista: [['humud',0,-120]],
               lore: 'Nació cuando Magnus animó barro del Rift y le prestó por error una chispa de su mente. Trata de imitar a un humano con cabeza, manos y pies, pero nunca acierta cuántos dedos van.' },
  goulem:    { nombre: 'Goulem', solo: true, tema: 'golems', lista: [['goulem',0,-120]],
               lore: 'Magnus sacó de esta cantera la piedra para los pilares de Ogchained y animó el sobrante para cargar bloques. La roca se puso de pie y ahora exige sus piedras de vuelta.' },
  unsunny:   { nombre: 'Unsunny', solo: true, tema: 'bosque', lista: [['unsunny',0,-120]],
               lore: 'Magnus dejó caer una semilla experimental aquí abajo, sin luz. Creció alimentándose del Rift hasta volverse un árbol somnoliento. Quien descansa a su sombra no despierta.' },
  trifter:   { nombre: 'Trifter', solo: true, tema: 'cruce', lista: [['trifter',0,-120]],
               lore: 'Magnus intentó fundir en uno solo los restos de Ogchained, Unsunny y Humud donde se cruzan tres rifts. Salió un cuerpo con tres voces que discuten mientras pelean.' }
};

// Runs temáticas: horda [básico, segundo, tercero], minibosses y boss. llama: a quiénes invoca cada miniboss. El color es el del portal.
const RUNS = {
  ogro:    { tier: 1, nombre: 'Los orcos',         boss: 'ogro',      color: '#a8763f', horda: ['duende', 'orco', 'chaman'],              minis: ['capitan', 'cazador', 'chamanMayor'],
             llama: { capitan: ['orco', 'orco'], cazador: ['duende', 'duende'], chamanMayor: ['orco', 'duende', 'duende'] } },
  mago:    { tier: 1, nombre: 'La torre de Magnus', boss: 'magoViejo', color: '#7d64a8', horda: ['grimorio', 'vela', 'aprendiz'],          minis: ['isaac', 'wickard', 'clay'],
             llama: { isaac: ['grimorio', 'grimorio'], wickard: ['vela', 'vela'], clay: ['aprendiz', 'grimorio'] }, fuerza: { dano: .8 } },
  guardia: { tier: 1, nombre: 'Los no-muertos',    boss: 'armadura',  color: '#8b97a5', horda: ['zombi', 'esqueleto', 'arquero'],         minis: ['centinela', 'tirador', 'nigromante'],
             llama: { centinela: ['esqueleto', 'esqueleto'], tirador: ['zombi', 'zombi'], nigromante: ['zombi', 'esqueleto', 'arquero'] } },
  pantano: { tier: 1, nombre: 'El pantano',        boss: 'humud',     color: '#5f9a5c', horda: ['babosa', 'gorda', 'escupidora'],         minis: ['madre', 'tragado', 'mano'],
             llama: { madre: ['gorda'], tragado: ['babosa', 'babosa'], mano: ['escupidora', 'babosa'] } },
  golems:  { tier: 1, nombre: 'Los golems',        boss: 'goulem',    color: '#6fa3ad', horda: ['guijarros', 'golemito', 'cristal'],      minis: ['golemArena', 'golemHierro', 'golemCristal'],
             llama: { golemArena: ['guijarros', 'guijarros'], golemHierro: ['golemito'], golemCristal: ['cristal', 'guijarros'] }, fuerza: { dano: .92 } },
  bosque:  { tier: 1, nombre: 'El bosque sin sol', boss: 'unsunny',   color: '#c08a3c', horda: ['ramita', 'tocon', 'hongo'],              minis: ['lenador', 'ciervo', 'enredadera'], extra: { ramita: 1.4 },
             llama: { lenador: ['tocon', 'ramita'], ciervo: ['ramita', 'ramita', 'ramita'], enredadera: ['hongo', 'ramita'] }, fuerza: { dano: .8 } },
  // mezcla: cada sala trae hordas de esos rifts y un miniboss de cada uno. cierra: se abre al vencerlos a todos, y al ganarlo todo sube al tier que sigue. fuerza: extra sobre su tier.
  cruce:   { tier: 1, nombre: 'El cruce', boss: 'trifter', color: '#b8486a', mezcla: ['ogro', 'bosque', 'pantano'], cierra: 1, fuerza: { vida: 1.3, dano: 1.2, premio: 1.3 } }
};
// Lo que cambia por tier: vida y daño de los enemigos, y monedas y experiencia
const TIERS = [{ vida: 1, dano: 1, premio: 1 }, { vida: 1.6, dano: 1.6, premio: 1.6 }];
// Curva de dificultad, por tier y rift. dano: cuánto pegan todos; jefe: vida del boss; cd: pausa del boss entre ataques (menos es más seguido).
// En tier 1 los rifts se abren en este orden. El daño de tier 2 queda siempre bajo el de tier 3. Para volver a la curva anterior: CURVA = {}.
const CURVA = {
  // Tier 1 = la historia, en línea recta (Mage's Room). Daño efectivo = TIERS x fuerza de la run x esta tabla; "vida" escala las hordas y "jefe" al boss.
  // Objetivo de daño efectivo por rift: orcos 0,75; bosque 0,9; pantano 1,15; cruce 1,45; golems 1,9; no-muertos 2,2; torre 2,5. Son un piso: el jugador escala fuerte y se afinan jugando.
  1: { ogro: { dano: .75 }, bosque: { dano: 1.35, jefe: 1.05 }, pantano: { dano: 1.32, jefe: 1.5 }, cruce: { dano: 1.21 },
       golems: { dano: 2.07, jefe: 1.6, vida: 1.4, cd: .85 }, guardia: { dano: 2.2, jefe: 1.7, vida: 1.55, cd: .8 }, mago: { dano: 3.13, jefe: 1.8, vida: 1.7, cd: .75 } },
  // Tier 2 = modo Eco: los siete rifts otra vez, después del final
  2: { mago: { dano: 1.35, jefe: 1.35 }, guardia: { dano: 1.5, jefe: 1.5, cd: .75 }, golems: { dano: 1.4, jefe: 1.5, cd: .8 },
       ogro: { dano: 1.6, jefe: 1.6, cd: .7 }, bosque: { dano: 1.35, jefe: 1.25, cd: .85 }, pantano: { dano: 1.45, jefe: 1.5, cd: .7 }, cruce: { dano: 1.35, jefe: 1.25 } }
};
// En el modo de pruebas cada run tiene un grupo con toda su gente
for (const [k, R] of Object.entries(RUNS)) if (!R.mezcla) GRUPOS['gente_' + k] = { nombre: R.nombre, tema: k, lista: [[R.horda[0], -380, -120], [R.horda[0], -420, 0], [R.horda[0], -380, 120], [R.horda[1], 400, -160], [R.horda[1], 440, 60], [R.horda[2], 60, -400], ...R.minis.map((m, i) => [m, (i - 1) * 420, 400])] };

// Modo aventura: economía de los cofres y dificultad de las runs
const AVENTURA = {
  monedasIniciales: 0, cofresIniciales: 0,   // se parte sin habilidades: hay que abrir estos cofres antes de la primera run
  cofresPorRol: 4,              // los primeros 4 cofres dan una rápida, una de daño o control, una de movilidad y una grande (ROLES); después, azar entre las 26
  precioCofre: 50,
  pesos: {},                    // probabilidad de cada habilidad en el cofre; las que no aparecen aquí valen 1 (todas iguales)
  cartas: 2, doradoCada: 10, tanda: 10,   // cartas por cofre, cada cuántos cofres sale uno dorado y cuántos se abren seguidos con F
  monedaHorda: 1, monedaMini: 6,      // vencer al boss da un cofre gratis
  // Todas las salas son iguales: estas hordas en orden al azar y al final un miniboss de la run, sin repetir. a, b y c son el básico, el segundo y el tercero de la run.
  salas: 3,
  hordas: [ { a: 5 }, { a: 3, b: 3 }, { b: 3, c: 1 } ],
  hordaQuedan: 3, densidad: 1.4, hordaEspera: 20, hordaTope: 7,   // la siguiente llega cuando quedan 2, o a los 20 s si quedan 7 o menos; un miniboss espera a que caiga el anterior
  vidaHorda: 0.45, vidaMini: 0.5, vidaInvocado: 0.3,   // comparado con el modo de pruebas
  invocaPrimera: 3, invocaCada: 11, invocaTope: 2,     // segundos hasta que el miniboss llama a los suyos (RUNS.llama), cada cuánto repite, y con cuántos vivos todavía no llama. Los invocados no dan monedas
  cura: .2,                     // parte de la vida que se recupera al despejar una sala
  regen: .005,                  // parte de la vida que se recupera por segundo
  golpeMax: 0.9,                // ningún golpe quita más que esto de la vida máxima: con la vida llena siempre se aguanta uno
  danoSalas: 2.5, danoBoss: 2.6,    // cuánto más pegan aquí que en el modo de pruebas
  ultiBosses: 1,                // cuántos bosses hay que vencer para ganar la ulti; 0 la da desde el inicio
  ultiBase: 2, ultiPorHabilidad: 2   // segundos de ulti según cuántas habilidades de ese elemento se lleven
};

// Niveles de una habilidad. copias: total juntado desde que se descubre (1, 2, 3 y 4 por nivel); dano y cd multiplican el valor base: cada nivel da 8 % menos de cooldown y 10 % más de daño, y el último además suma cantidad.
const NIVELES_HAB = [
  { copias: 0,  oro: 0,   dano: 1,   cd: 1,   cantidad: 0 },
  { copias: 1,  oro: 25,  dano: 1.1, cd: .92, cantidad: 0 },
  { copias: 3,  oro: 50,  dano: 1.2, cd: .84, cantidad: 0 },
  { copias: 6,  oro: 100, dano: 1.3, cd: .76, cantidad: 0 },
  { copias: 10, oro: 200, dano: 1.4, cd: .68, cantidad: 1 }   // el panel dice qué aumenta: lanzas, cargas, ondas...
];

// Personaje: la experiencia se gana por enemigo y nunca se pierde. Cada nivel da 1 punto y más vida.
const PERSONAJE = {
  tope: 10, maxStat: 10, nodos: [2, 5, 10],
  vidaBase: 150, vidaNivel: 20,          // 150 en el nivel 1 y 330 en el 10
  xpPrimero: 120, xpCrece: 1.33,         // cada nivel pide 33 % más que el anterior; en total unos 4.400
  xpHorda: 1, xpMini: 6, xpBoss: 40,     // sube con el tier igual que las monedas
  movilidad: ['estela', 'salto', 'copia', 'alfombra', 'tunel'],   // no cuentan ni cortan la racha de Foco y Maestría
  pociones: 2, pocionCura: .5, pocionInv: 1            // vuelven gratis al empezar cada run
};
// Números de las tres ramas; los cálculos están en personaje.js
const RAMAS = {
  foco:       { punto: .02, tope: 4, congela: 1.5, levanta: 1, radio: 115, dano: { hielo: 35, fuego: 70, tierra: 45 } },          // punto: por cada paso de racha. dano: del estallido potenciado, sube con el nivel de la habilidad
  maestria:   { punto: .06, ventana: 6, pulsoCd: 8, pulsoRadio: 230, pulsoDano: 65, pulsoLleno: 2, levanta: .6 },
  sobrecarga: { punto: .004, tope: 7, fuerza: 1.3, fuerzaPunto: .1, pura: 1.3, quema: .04, radio: 125, congela: 2.5, levanta: .9, deja: 3 }                       // punto: por cada carga del enemigo
};
const STATS = {
  foco:       { nombre: 'Foco Elemental', idea: 'El mago insiste con un mismo elemento hasta que le obedece por completo. Racha de hasta 4 lanzamientos; la movilidad no cuenta ni la corta.',
                punto: '+2 % de daño por cada paso de la racha.', 2: 'Un elemento distinto baja la racha en 1, en vez de cortarla.', 5: 'Racha en 4: el siguiente lanzamiento del mismo elemento sale potenciado y la gasta. El hielo congela 1,5 s, el fuego explota y la tierra levanta, en área.', 10: 'El lanzamiento potenciado suma una unidad más: otra lanza, otra roca, otro estallido.' },
  maestria:   { nombre: 'Maestría Elemental', idea: 'El mago salta de un elemento a otro y ninguno alcanza a apagarse.',
                punto: '+6 % de daño en cada cambio de elemento.', 2: 'Los 3 elementos en 6 s sueltan un pulso de 3 colores alrededor del mago. Recarga: 8 s.', 5: 'Cada cambio de elemento deja 1 carga extra en los enemigos que golpea.', 10: 'El pulso pega el doble, y la ulti lo suelta al instante.' },
  sobrecarga: { nombre: 'Sobrecarga Elemental', idea: 'El mago llena al enemigo de energía hasta que no la puede contener. Hielo, fuego y tierra dejan cargas que suman juntas.',
                punto: '+0,4 % de daño por cada carga del enemigo, y explosiones 10 % más fuertes.', 2: 'Los efectos ya no saltan con 5 o 6 cargas: a las 7, el enemigo explota en área. Con un solo elemento pega 30 % más; mezclada, aplica el efecto de cada uno.', 5: 'Un enemigo que muere con cargas también explota, según cuántas tenía.', 10: 'Cada explosión deja 3 cargas en los enemigos cercanos.' }
};
