# Sistema de combate (versión final)

Decidido por Matías el 10-dic, tras ver las alternativas de `docs/combate-alternativas.md`. Base: nivel de criaturas estilo WoW, armadura y resistencia mágica estilo League of Legends, azar de ±10 %. Todo vive en `src/combate.js`; los números se ven en `docs/balance.md` (se genera con `node tools/generar-balance.mjs`).

Se implementa por etapas:

| Etapa | Qué trae | Estado |
|---|---|---|
| 1 | Nivel de criaturas, armadura y resistencia mágica que escalan con el nivel, azar ±10 % | Hecha |
| 2 | Elementos (fuego y hielo), ítems con rareza y propiedades, crítico y penetración, reparto nivel/equipo, botín por ficha | Hecha (10-dic) |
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

## 6. Etapa 2: elementos, ítems con rareza y cuánto da cada nivel

Diseño aprobado por Matías el 10-dic (conversación de las 14:56 a las 16:25) e implementado ese día. Código: `src/data/equipo.js` (stats base, rarezas, pools, botín), `src/combate.js` (elementos, penetración, reducción de daño), `src/config.js` (elementos de cada criatura, topes en `statsOf`, cooldown en `skillCd`). Los números exactos generados están en `docs/balance.md`.

Detalles de la implementación:

- Hay un tier más bajo, **Cripta** (pisos 1-5), con rangos propios por debajo del tier I. En la cripta no salen reducción de cooldown ni de daño.
- Toda pieza da al menos 1 de vida y 1 de armadura y RM (o 1 de poder si es arma): en la cripta los números son chicos y el redondeo los dejaba en 0.
- Elementos: chamanes = hielo, diablillos = fuego, jefes magos de piso par = hielo e impar = fuego (el acólito usa el contrario de su piso), supremos = fuego. Cada mago resiste su elemento (−50 %) y es débil al otro (+40 % en jefes, +25 % en chamanes y diablillos).
- La bola de fuego, su explosión y el meteorito del mago son 100 % fuego.
- Los objetos con rareza se guardan en el personaje (`c.objetos`) y se registran al cargar.
- Las piezas que ya existían (cripta, pisos 2-5, fabricadas tier I y II) se recalcularon con la fórmula: el equipo actual de los personajes queda más débil, como se decidió.

### 6.1 Elementos: fuego y hielo

Partimos con 2 elementos y más adelante se suman otros (rayo, sombra...).

Las defensas van en 2 capas que se multiplican:

1. **Armadura** frena todo lo físico y **resistencia mágica (RM)** frena toda la magia. Las dos usan la misma fórmula, así ninguna rinde más que la otra.
2. Encima, el equipo da **resistencia al fuego o al hielo** en %, con tope de **50 %** por elemento.

Ejemplo: un golpe de fuego de 100 contra un jugador cuya RM frena 30 % y que tiene 20 % de resistencia al fuego: 100 × 0,7 × 0,8 = **56**.

Monstruos:

- Cada monstruo mágico pega con un elemento (por ejemplo, chamanes de hielo y diablillos de fuego).
- Cada monstruo puede resistir un elemento (−50 % de daño), ser neutro o ser débil a uno (+25 %). Los jefes pueden tener una debilidad más marcada (+40 %) para premiar a quien llega preparado.

Jugador:

- Un arma con daño elemental convierte una parte del golpe en fuego o hielo. Esa parte la frenan la RM del monstruo y su % de ese elemento, no su armadura.
- Las habilidades de fuego del mago (bola de fuego y meteorito) son 100 % fuego.

### 6.2 Nivel del objeto (oculto)

Cada ítem tiene un nivel, como en Diablo 2: **el jugador no lo ve**. Solo lo usamos nosotros para calcular sus stats. El jugador ve el **tier** (I, II y más adelante III) y la **rareza**.

| Tier | Pisos | Nivel de referencia del jugador |
|---|---|---|
| I | 6-10 | 10 |
| II | 11-15 | 15 |
| III (futuro) | 16-20 | 20 |

### 6.3 Rarezas

| Rareza | Stats base | Propiedades extra |
|---|---|---|
| Normal | ×1 | ninguna |
| Raro | ×1,15 | 1 de la pool 1 |
| Épico | ×1,30 | 1 de la pool 1 + 1 de la pool 2 |

Cada propiedad sale de su pool al azar, y su valor también sale al azar **dentro de un rango**. Los tramos de cada tier **no se pisan** (como en Path of Exile): un tier mejor siempre da más que el mejor valor del tier anterior. Los topes solo se alcanzan con un set épico tier III completo.

Probabilidad de cada rareza al caer: ver 6.8.

### 6.4 Pool 1 (raros y épicos)

Casco, armadura y perneras:

| Propiedad | Tier I | Tier II | Tier III (futuro) |
|---|---|---|---|
| Vida | +5 a +10 | +11 a +22 | +23 a +40 |
| Maná | +5 a +12 | +13 a +28 | +29 a +50 |
| Armadura | +1 a +3 | +4 a +7 | +8 a +12 |
| Resistencia mágica | +1 a +3 | +4 a +7 | +8 a +12 |

Armas:

| Propiedad | Tier I | Tier II | Tier III (futuro) |
|---|---|---|---|
| Poder (ataque o inteligencia) | +3 a +5 % | +6 a +9 % | +10 a +15 % |
| Vida | +5 a +10 | +11 a +22 | +23 a +40 |
| Maná | +5 a +12 | +13 a +28 | +29 a +50 |

### 6.5 Pool 2 (solo épicos)

Casco, armadura y perneras:

| Propiedad | Tier I | Tier II | Tier III (futuro) | Tope (todo el equipo) |
|---|---|---|---|---|
| Resistencia al fuego o al hielo | +3 a +5 % | +6 a +9 % | +10 a +16 % | 50 % |
| Reducción de cooldown | +1 % | +2 a +3 % | +4 a +5 % | 15 % |
| Reducción de daño (todo tipo) | +1 % | +2 % | +3 % | 9 % |

Armas:

| Propiedad | Tier I | Tier II | Tier III (futuro) |
|---|---|---|---|
| Daño de fuego o hielo (parte del golpe) | 10 a 14 % | 15 a 24 % | 25 a 35 % |
| Probabilidad de crítico (golpe ×1,5) | 3 a 4 % | 5 a 7 % | 8 a 12 % |
| Penetración (ignora parte de la armadura o RM) | 3 a 4 % | 5 a 7 % | 8 a 12 % |

El crítico y la penetración solo salen de armas épicas (y más adelante de habilidades de clase). No hay crítico base.

### 6.6 Cuánto da el nivel y cuánto el equipo

El reparto cambia a lo largo del juego: al principio manda el nivel y después manda el equipo.

| Nivel del jugador | Lo que da el nivel | Lo que da un set normal de su tier |
|---|---|---|
| 1-5 | 80 % | 20 % |
| 10 (tier I) | 60 % | 40 % |
| 15 (tier II) | 50 % | 50 % |
| 20 (tier III) | 40 % | 60 % |
| 25+ | 30 % | 70 % |

Se aplica al poder y a las defensas. La vida del equipo va a la mitad de ese reparto, para que la vida no se dispare.

Cómo se reparte entre piezas:

| Stat | Arma | Armadura | Casco | Perneras |
|---|---|---|---|---|
| Poder | 60 % | 20 % | 10 % | 10 % |
| Armadura y RM | — | 45 % | 25 % | 30 % |
| Vida | 15 % | 40 % | 20 % | 25 % |

El material decide el reparto entre armadura y RM: hierro (guerrero) 100 % / 50 %, cuero (arquero) 75 % / 75 %, tela (mago) 50 % / 100 %.

Sets normales que salen de estas reglas (sumando las 4 piezas):

| Clase | Tier | Poder | Armadura | RM | Vida |
|---|---|---|---|---|---|
| Guerrero | I | 21 | 13 | 7 | 67 |
| Guerrero | II | 47 | 28 | 14 | 123 |
| Arquero | I | 23 | 8 | 8 | 41 |
| Arquero | II | 49 | 17 | 17 | 77 |
| Mago | I | 23 | 4 | 9 | 35 |
| Mago | II | 50 | 9 | 20 | 65 |

**Problemas que corrige esto en el juego actual:**

- El equipo tier II de hoy da +96 de poder, el doble de lo que da el nivel 15. Por eso con un arco fabricado se podía con todo en el piso 11.
- Las piezas que sueltan los jefes de los pisos 2-5 dan demasiado: un set del piso 5 da +41 de armadura y +184 de vida, contra +9 y +31 de un set tier I fabricado (4 y 6 veces más). Hay que pasarlas al mismo sistema (por ejemplo, como "tier 0" con referencia al nivel 5).

### 6.7 Simulación: set tier II contra jefes de los pisos 11-15

Con `tools/simular-combate.mjs` (modelo simplificado: el jugador se queda pegando, sin pociones ni esquivas). Jugador del mismo nivel que las criaturas del piso. "Épico" = set épico con buenas tiradas (+9 % de poder, +22 de vida por pieza, 7 % de crítico y 2 % de reducción de daño). La RM del equipo todavía no entra en el simulador, así que contra golpes mágicos el aguante real será algo mejor.

Margen = tiempo que tardas en morir ÷ tiempo que tardas en matarlo (más de 1 = ganas sin pociones).

| Clase | Contra | Equipo actual | Normal propuesto | Épico propuesto |
|---|---|---|---|---|
| Guerrero | Jefe piso 11 (nv 16) | 1,7 | 1,3 | 1,8 |
| Arquero | Jefe piso 11 | 1,3 | 0,8 | 1,4 |
| Mago | Jefe piso 11 | 1,0 | 0,7 | 1,4 |
| Guerrero | Jefe piso 13 (nv 19) | 1,4 | 1,3 | 2,3 |
| Arquero | Jefe piso 13 | 1,0 | 0,8 | 1,3 |
| Mago | Jefe piso 13 | 1,1 | 0,7 | 1,2 |
| Las 3 | Supremo piso 15 (nv 23) | 0,1 | 0,1 | 0,1-0,2 |

Lectura:

- Con equipo normal los jefes de los pisos 11-15 cuestan más que hoy (hay que esquivar y usar pociones). Con épicos se pasa bien. Eso crea la necesidad de grindear equipo.
- Ningún épico tier II rompe el juego: queda en el nivel del equipo actual o un poco mejor.
- El supremo del piso 15 es un muro con cualquier equipo de su tier (ya lo era). Es intencional, pero hay que probarlo jugando.

### 6.8 Botín: cada monstruo es una ficha

Aprobado por Matías el 10-dic (16:25). Como en Tibia, cada monstruo es una **ficha** con su vida, su ataque, su elemento, sus resistencias y **su propia lista de botín**. Donde sea que aparezca, la ficha es la misma. El botín ya no depende del piso.

- **Lista de botín propia:** qué puede soltar (por ejemplo "Ogro: armas de guerrero, cascos y oro") y con qué probabilidad.
- **Tier del ítem = nivel del monstruo** (nivel oculto del objeto). El mismo jefe suelta tier I en el piso 8 y tier II en el 13.
- **Todos los jefes sueltan equipo**, en cualquier piso.

| Quién | Probabilidad de soltar un ítem de equipo | Normal | Raro | Épico |
|---|---|---|---|---|
| Monstruo normal | 1 % | 90 % | 10 % | nunca |
| Guardián y sub jefe | 20 % | 70 % | 23 % | 7 % |
| Jefe | 35 % | 60 % | 30 % | 10 % |
| Supremo | 100 % (al menos 1) | 40 % | 40 % | 20 % |

Base acordada: 75 / 20 / 5 %. Los jefes van algo mejor y los monstruos normales nunca sueltan épicos. Todos estos números son para empezar y se ajustan jugando.

## 7. Etapa 3 (pendiente): lentitud y prisa

- **Lentitud (slow):** jefes magos o tiradores que ralentizan al jugador y luego lanzan un ataque en área.
- **Prisa (haste):** el jefe guerrero acelera 2-3 s para alcanzar a quien lo esquiva a distancia.

## Herramientas

- `node tools/simular-combate.mjs --modelo=actual` simula peleas con este sistema (golpes para matar, daño recibido).
- `node tools/generar-balance.mjs` regenera `docs/balance.md` con niveles, vida, armadura y RM de cada criatura y jefe.
