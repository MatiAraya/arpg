# Balance de poder: niveles contra equipo

Idea de Matías: al principio manda el nivel; hacia el final del juego manda el equipo.

## Cómo sube el ataque (guerrero; arquero casi igual, mago usa inteligencia)
- Nivel: base 10 + 2,6 por nivel. Desde el nivel 20 cada nivel rinde la mitad.
- Cada punto de ataque suma +4,5 % de daño.

| Etapa | Nivel típico | Ataque por nivel | Ataque por equipo | Peso del equipo |
|---|---|---|---|---|
| Piso 1 | 3 a 5 | +5 a +10 | 5 (arma de la guardia) | ~35 % |
| Pisos 2 a 4 | 6 a 14 | +13 a +34 | 7 a 16 | ~30 % |
| Pisos 6 a 10 (equipo tier 1) | 15 a 25 | +36 a +50 | 34 | ~40 % |
| Pisos 11 a 15 (equipo tier 2) | 25 a 35 | +50 a +69 | 96 | ~58 % |

El equipo también da vida y defensa (eso pesa más que el ataque en los pisos 1 a 4).
Para mover el balance: `sube` en STATS (config.js), `SOFT_NIVEL`, y las tablas de items.js.

Todos los números actuales (tablas completas): [balance.md](balance.md), se regenera con `node tools/generar-balance.mjs`.
