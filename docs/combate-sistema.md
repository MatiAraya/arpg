# Sistema de combate (versión final)

Decidido por Matías el 10-dic, tras ver las alternativas de `docs/combate-alternativas.md`. Base: nivel de criaturas estilo WoW, armadura y resistencia mágica estilo League of Legends, azar de ±10 %. Todo vive en `src/combate.js`; los números se ven en `docs/balance.md` (se genera con `node tools/generar-balance.mjs`).

Se implementa por etapas:

| Etapa | Qué trae | Estado |
|---|---|---|
| 1 | Nivel de criaturas, armadura y resistencia mágica que escalan con el nivel, azar ±10 % | Hecha |
| 2 | Elementos (2 capas con la RM), crítico y penetración desde objetos o habilidades de clase | Pendiente |
| 3 | Debuffs y buffs en jefes: lentitud (slow) y prisa (haste) | Pendiente |

## 1. Nivel de las criaturas

Cada criatura tiene nivel, y se ve sobre ella ("Nv 12") con un color según la diferencia con el jugador:

- gris: 4 o más niveles por debajo (fácil)
- blanco: parejo (hasta +1)
- amarillo: 2 a 4 niveles por encima
- rojo: 5 o más por encima (muro)

Nivel de las criaturas normales de un piso: `round(1,3 × piso − 0,3)` (piso 1 = 1, piso 5 = 6, piso 10 = 13, piso 15 = 19).

Los jefes son más fuertes que el promedio del piso, y eso es lo que crea los muros:

| Rol | Nivel extra |
|---|---|
| Normal | +0 |
| Guardián, sub jefe | +1 |
| Jefe | +2 |
| Supremo | +4 |

La vida y el golpe salen del nivel del piso (no del extra del jefe, para no duplicar el castigo):

- Vida = vida base del tipo × 0,85 × (1 + 0,22 × (nivel − 1))
- Golpe = daño base del tipo × (1 + 0,13 × (nivel − 1))

## 2. Defensa: armadura y resistencia mágica

Hay dos tipos de daño:

- **Físico** (espadas, flechas, golpes cuerpo a cuerpo): lo frena la **armadura**.
- **Mágico** (hechizos del mago, chamanes, diablillos, orbes, anillos y ácido de jefes): lo frena la **resistencia mágica (RM)**.

Reducción = `defensa / (defensa + 20 + 4 × nivel del atacante)`, con tope de 75 %.

Es la fórmula de LoL con una constante que crece con el nivel de quien ataca: la misma armadura protege menos contra un monstruo de nivel alto. Por eso el equipo tiene que seguir subiendo.

Defensa de las criaturas = `2 + 1,5 × nivel`, repartida según su perfil:

| Perfil | Armadura | RM |
|---|---|---|
| Tanque (jefes guerreros) | ×1,5 | ×0,5 |
| Normal (monstruos cuerpo a cuerpo) | ×1 | ×1 |
| Tirador (arqueros, jefes arqueros) | ×0,7 | ×0,8 |
| Lanzador (chamanes, diablillos, jefes magos) | ×0,5 | ×1,5 |

Así cada clase tiene enemigos que le cuestan más: el mago sufre con los lanzadores y el guerrero y el arquero con los jefes guerreros. Un tipo de monstruo puede fijar su propio perfil con `perfil` en su ficha.

Jugador: la armadura viene del stat "Defensa" de siempre más el equipo. La RM es nueva: guerrero y arquero 3 + 0,8 por nivel, mago 5 + 1,4 por nivel. El panel del personaje (I) muestra cuánto reduce cada una.

## 3. Diferencia de nivel

- Si el que recibe el golpe es de mayor nivel: −4 % de daño por nivel de diferencia (máximo −40 %).
- Si es de menor nivel: +2 % por nivel (máximo +10 %).

Pelear muy por encima del propio nivel cuesta mucho, y bajar a pisos fáciles no regala tanto.

## 4. Azar

Cada golpe se multiplica por un número al azar entre 0,9 y 1,1 (uniforme). Mínimo 1 de daño.

## 5. Orden del cálculo

`daño final = daño × diferencia de nivel × (1 − reducción) × azar`, redondeado, mínimo 1.

## 6. Etapa 2 (pendiente): elementos, crítico y penetración

**Elementos con resistencia mágica, en 2 capas que se multiplican:**

1. La RM general frena todo el daño mágico (como ahora).
2. Cada criatura tiene además un % por elemento (fuego, hielo, rayo...): por ejemplo un elemental de fuego recibe −50 % de fuego y +25 % de hielo.

Ejemplo: bola de fuego de 100 contra una criatura con RM que reduce 30 % y −50 % al fuego: 100 × 0,7 × 0,5 = 35. La misma criatura con hielo: 100 × 0,7 × 1,25 = 87.

Así la RM sigue siendo "cuánto aguanta la magia en general" y los elementos son "debilidades y fortalezas" de cada criatura, sin que el jugador tenga que juntar 5 resistencias distintas.

**Crítico (estilo LoL):** no hay crítico base. Solo lo dan objetos o habilidades de cada clase (probabilidad y multiplicador).

**Penetración:** igual que el crítico, desde objetos o habilidades; ignora un % o una cantidad de la armadura o RM. Algunos monstruos pueden tenerla para ser especialmente peligrosos.

## 7. Etapa 3 (pendiente): lentitud y prisa

- **Lentitud (slow):** jefes magos o tiradores que ralentizan al jugador y luego lanzan un ataque en área.
- **Prisa (haste):** el jefe guerrero acelera 2-3 s para alcanzar a quien lo esquiva a distancia.

## Herramientas

- `node tools/simular-combate.mjs --modelo=actual` simula peleas con este sistema (golpes para matar, daño recibido).
- `node tools/generar-balance.mjs` regenera `docs/balance.md` con niveles, vida, armadura y RM de cada criatura y jefe.
