'use strict';
// Etapa 2 de Mage's Room: tres rifts elementales que castigan jugar con un solo elemento.
// Cada rift resiste (x0,3) el elemento de su tema y es frágil (x1,3) a otro. Los enemigos son los de otros rifts con otro nombre,
// y cada jefe usa el guion de uno ya hecho. Se prueba con RES_ELEM; poner 1 en los tres números apaga el castigo.
const RES_ELEM = { resiste: .3, frágil: 1.3 };
const ELEMENTALES = {
  fundicion: { nombre: 'La fundición', color: '#d2672f', resiste: 'fuego', fragil: 'hielo', despues: 'cruce',
    horda: [['orco', 'Orco de forja'], ['golemito', 'Golem de escoria'], ['chaman', 'Chamán de brasas']], minis: [['capitan', 'Capataz de la forja'], ['golemHierro', 'Golem de hierro al rojo'], ['chamanMayor', 'Chamán de la fragua']],
    boss: ['goulem', 'Fornax', 'Magnus encendió esta forja para templar magia pura y el horno cobró vida. Fornax traga cualquier llama que le lancen; solo el frío logra quebrarlo.'],
    curva: { dano: 1.6, jefe: 1.5, vida: 1.2, cd: .92 } },
  camara: { nombre: 'La cámara fría', color: '#7fc6e6', resiste: 'hielo', fragil: 'fuego', despues: 'golems',
    horda: [['esqueleto', 'Esqueleto escarchado'], ['zombi', 'Zombi congelado'], ['arquero', 'Arquero de hielo']], minis: [['centinela', 'Centinela de escarcha'], ['tirador', 'Tirador glacial'], ['nigromante', 'Nigromante del frío']],
    boss: ['unsunny', 'Crioth', 'Magnus selló aquí un experimento fallido en hielo puro para que no estallara. El frío le hace cosquillas; solo el fuego logra derretir su coraza.'],
    curva: { dano: 1.35, jefe: 1.3, vida: 1.05, cd: .92 } },
  geoda: { nombre: 'La geoda', color: '#b58a52', resiste: 'tierra', fragil: 'hielo', despues: 'guardia',
    horda: [['guijarros', 'Guijarro de geoda'], ['cristal', 'Cristal vivo'], ['golemito', 'Golem de cuarzo']], minis: [['golemArena', 'Golem de arena roja'], ['golemHierro', 'Golem de cobre'], ['golemCristal', 'Golem de amatista']],
    boss: ['humud', 'Geodon', 'Nació cuando Magnus intentó comprimir el suelo del Rift en una gema perfecta. La piedra resbala sobre su coraza, pero el frío la agrieta por dentro.'],
    curva: { dano: 1.8, jefe: 1.4, vida: 1.2, cd: .85 } }
};
for (const [t, R] of Object.entries(ELEMENTALES)) {
  const res = k => ({ [R.resiste]: RES_ELEM.resiste, [R.fragil]: RES_ELEM.frágil }), nom = [];
  const clon = (k, nombre, r) => { const n = `${t}_${k}`; ENEMIGOS[n] = { ...ENEMIGOS[k], nombre, res: r }; if (typeof RASGO !== 'undefined' && RASGO[k]) RASGO[n] = RASGO[k]; if (typeof IA !== 'undefined' && IA[k]) IA[n] = IA[k]; return n; };
  const horda = R.horda.map(([k, nombre]) => clon(k, nombre, res())), minis = R.minis.map(([k, nombre]) => clon(k, nombre, res()));
  const llama = {}; minis.forEach((m, i) => { llama[m] = [horda[i % horda.length], horda[(i + 1) % horda.length]]; });
  const [bk, bnombre, lore] = R.boss, bn = `${t}_${bk}`;
  ENEMIGOS[bn] = { ...ENEMIGOS[bk], nombre: bnombre, res: res() }; if (JEFE[bk]) { JEFE[bn] = JEFE[bk]; DUREZA[bn] = DUREZA[bk]; } if (IA[bk]) IA[bn] = IA[bk]; if (RASGO[bk]) RASGO[bn] = RASGO[bk];
  GRUPOS[bn] = { nombre: bnombre, solo: true, tema: t, lista: [[bn, 0, -120]], lore };
  RUNS[t] = { tier: 1, nombre: R.nombre, boss: bn, color: R.color, horda, minis, llama, elemental: { resiste: R.resiste, fragil: R.fragil } };
  CURVA[1][t] = R.curva; CURVA[2][t] = { dano: R.curva.dano * .65, jefe: R.curva.jefe * .85, cd: .75 };
}
