// Uso:  node tools/simular.mjs [horasPorPiso] [segExtra] [eficiencia]
import { simular, SUPUESTOS, nombreItem } from './simulador.js';

const [h, se, ef] = process.argv.slice(2).map(Number);
const opts = {};
if (h) opts.horasPorPiso = h;
if (se) opts.segExtra = se;
if (ef) opts.eficiencia = ef;
const S = Object.assign({}, SUPUESTOS, opts);
console.log(`Supuestos: ${S.horasPorPiso} h por piso, ${S.segExtra} s extra por monstruo, eficiencia ${S.eficiencia}\n`);
for (const clase of ['guerrero', 'arquero', 'mago']) {
  console.log('== ' + clase.toUpperCase() + ' ==');
  console.log('piso  nivel   s/monstr  monstr  oro   oroAcum  XP      valorMat  materiales');
  for (const r of simular(clase, opts)) {
    const mats = Object.entries(r.mats).filter(([, n]) => n >= 0.5).map(([id, n]) => Math.round(n) + ' ' + nombreItem(id)).join(', ');
    console.log([String(r.piso).padEnd(5), (r.nivelIni + '→' + r.nivelFin).padEnd(7), r.segPorMonstruo.toFixed(1).padStart(8), String(Math.round(r.muertes)).padStart(7),
      String(Math.round(r.oro)).padStart(5), String(Math.round(r.oroAcum)).padStart(8), String(Math.round(r.xp)).padStart(7), String(Math.round(r.valorMats)).padStart(9), ' ' + mats].join(' '));
  }
  console.log('');
}
