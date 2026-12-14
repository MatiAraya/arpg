# Balance del juego

> **Archivo generado.** No lo edites a mano: cambia los datos en el código y corre `node tools/generar-balance.mjs` (desde la carpeta ARPG).
> Fuentes: `src/config.js`, `src/data/pisos.js`, `src/data/items.js`, `src/data/misiones.js`, `src/data/oficios.js` y la lógica de botín de `src/scenes/DungeonScene.js`.
> Para la idea general de nivel contra equipo, ver [balance-poder.md](balance-poder.md).

Índice: [1. Personajes](#1-personajes) · [2. Habilidades](#2-habilidades) · [3. Equipo](#3-equipo) · [4. Monstruos](#4-monstruos) · [5. Pisos](#5-pisos) · [6. Guardianes y jefes](#6-guardianes-y-jefes) · [7. Tabla de botín](#7-tabla-de-botín) · [8. Misiones](#8-misiones) · [9. Constantes generales](#9-constantes-generales)

## 1. Personajes

Valores base de cada clase. Fórmula: `base + sube × (nivel − 1)`; desde el nivel 20 cada nivel rinde la mitad (SOFT_NIVEL).
Daño: cada punto de ataque (guerrero, arquero) o inteligencia (mago) sobre el del nivel 1 suma **+4,5 %** de daño. Sin arma se pega al 70 %.
Armadura (contra daño físico) y resistencia mágica (RM, contra daño mágico): reducen el daño en `def / (def + 20 + 4 × nivel del atacante)`, con tope de 75 %. Diferencia de nivel: −4 % de daño por cada nivel que el otro te supera (máx. −40 %), +2 % por cada nivel que tú lo superas (máx. +10 %). Cada golpe varía al azar ±10 %. Detalle en [combate-sistema.md](combate-sistema.md).

| Clase | Vida | Ataque | Armadura | RM | Intel. | Maná | Regen. maná/s | Daño escala con |
|---|---|---|---|---|---|---|---|---|
| Guerrero | 120 (+9) | 10 (+2,6) | 6 (+1,6) | 3 (+0,8) | 2 (+0,3) | Furia 0-100 | – | Ataque |
| Arquero | 70 (+6) | 10 (+2,8) | 3 (+0,7) | 3 (+0,8) | 3 (+0,6) | 60 (+10) | 1 | Ataque |
| Mago | 60 (+5) | 3 (+0,5) | 2 (+0,5) | 5 (+1,4) | 10 (+2,9) | 100 (+10) | 1,4 | Inteligencia |

Entre paréntesis: lo que sube por nivel. Valores calculados con la función real `statsOf` del juego (con el arma inicial equipada):

**Guerrero**

| Nivel | Vida | Ataque | Armadura | RM | Intel. | Furia | Mult. de daño | Reducción física / mágica (vs. su nivel) | XP para subir |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 120 | 11 | 6 | 3 | 2 | 100 | ×1,04 | 20 % / 11,1 % | 160 |
| 5 | 156 | 21 | 12 | 6 | 3 | 100 | ×1,5 | 23,1 % / 13 % | 2899 |
| 10 | 201 | 34 | 20 | 10 | 4 | 100 | ×2,08 | 25 % / 14,3 % | 10095 |
| 15 | 246 | 47 | 28 | 14 | 6 | 100 | ×2,67 | 25,9 % / 14,9 % | 20945 |
| 20 | 291 | 60 | 36 | 18 | 7 | 100 | ×3,25 | 26,5 % / 15,3 % | 35154 |
| 30 | 336 | 73 | 44 | 22 | 9 | 100 | ×3,83 | 23,9 % / 13,6 % | 72935 |

**Arquero**

| Nivel | Vida | Ataque | Armadura | RM | Intel. | Maná | Mult. de daño | Reducción física / mágica (vs. su nivel) | XP para subir |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 70 | 11 | 3 | 3 | 3 | 60 | ×1,04 | 11,1 % / 11,1 % | 160 |
| 5 | 94 | 22 | 5 | 5 | 5 | 100 | ×1,54 | 11,1 % / 11,1 % | 2899 |
| 10 | 124 | 36 | 9 | 9 | 8 | 150 | ×2,17 | 13 % / 13 % | 10095 |
| 15 | 154 | 50 | 12 | 12 | 11 | 200 | ×2,8 | 13 % / 13 % | 20945 |
| 20 | 184 | 64 | 16 | 16 | 14 | 250 | ×3,43 | 13,8 % / 13,8 % | 35154 |
| 30 | 214 | 78 | 19 | 19 | 17 | 300 | ×4,06 | 11,9 % / 11,9 % | 72935 |

**Mago**

| Nivel | Vida | Ataque | Armadura | RM | Intel. | Maná | Mult. de daño | Reducción física / mágica (vs. su nivel) | XP para subir |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 60 | 3 | 2 | 5 | 11 | 100 | ×1,04 | 7,7 % / 17,2 % | 160 |
| 5 | 80 | 5 | 4 | 10 | 22 | 157 | ×1,54 | 9,1 % / 20 % | 2899 |
| 10 | 105 | 7 | 6 | 17 | 37 | 229 | ×2,21 | 9,1 % / 22,1 % | 10095 |
| 15 | 130 | 10 | 9 | 24 | 51 | 300 | ×2,84 | 10,1 % / 23,1 % | 20945 |
| 20 | 155 | 12 | 11 | 31 | 66 | 373 | ×3,52 | 9,9 % / 23,7 % | 35154 |
| 30 | 180 | 15 | 14 | 38 | 80 | 444 | ×4,15 | 9,1 % / 21,3 % | 72935 |

XP para subir de nivel: `160 × nivel^1,8`.

Regeneración de vida: en la cripta 0,4/s o el 0,5 % de la vida máxima por segundo (lo mayor), solo sin enemigos alertados; en el pueblo 3/s; en la plaza protegida 16/s.

## 2. Habilidades

Todas las clases consiguen sus habilidades igual: la **1.ª** con el libro del alcalde (al 50 % de poder) y el tomo de maestría del piso 2 (100 %); la **2.ª** con el maestro al nivel 5. (El antiguo **refuerzo** de nivel 5, −25 % de recarga y +30 % de poder, ya no se elige; quien lo eligió lo conserva.)
El daño de la tabla es el **base**: en juego se multiplica por el multiplicador de daño del personaje (sección 1).

**Guerrero**

| Tecla | Nombre | Daño base | Costo | Recarga | Efecto |
|---|---|---|---|---|---|
| Básico | Espadazo (clic) | 24 | – | 1,2 s | Un solo objetivo, alcance 50 px. No empuja. |
| Hab. 1 | Sed de sangre | – | 20 furia | 10 s | Gasta toda la furia; cura 0,12 % de la vida máx. por punto (100 = 12 %). |
| Hab. 2 | Golpes furiosos | 3 × 32 | 40 furia | 6 s | Área 78 px alrededor, un golpe cada 0,64 s. |
| Reservada | Onda | 17 | 40 furia | 8 s | Radio 95 px, aturde 2 s. Aún no se puede conseguir. |

**Arquero**

| Tecla | Nombre | Daño base | Costo | Recarga | Efecto |
|---|---|---|---|---|---|
| Básico | Flecha dirigida (clic) | 14 | – | 0,8 s | Alcance 290 px. Solo dispara quieto. |
| Hab. 1 | Potente | 75 | 15 maná | 8 s | La siguiente flecha sale cargada (frena 250 ms). |
| Hab. 2 | Flecha lastrante | 50 | 25 maná | 7 s | Al impactar: círculo de 110 px que ralentiza 50 % por 3 s (jefes la mitad). |
| Hab. 3 (nivel 4) | Disparo múltiple | 10 × 5 | 20 maná | 5 s | Abanico de 5 flechas en 40°, 70 % del daño de la flecha cada una (se aprende solo al nivel 4). |
| Hab. 4 (nivel 9) | Flecha aturdidora | 35 | 20 maná | 9 s | 250 % de la flecha; aturde 1,2 s (jefes la mitad que a los demás); se aprende sola al nivel 9. |
| Hab. 5 (nivel 11) | Trampa de púas | 42 | 25 maná | 10 s | Hasta 2 trampas a la vez; al pisarlas, 300 % de la flecha en 80 px y enraízan 1,5 s (jefes la mitad). |
| Hab. 6 (nivel 16) | Lluvia de flechas | 6 × 8 | 35 maná | 12 s | Zona de 120 px donde apuntas (hasta 300 px): 8 golpes de 45 % en 4 s y ralentiza 20 %. |
| Hab. 7 (nivel 18) | Marca del cazador | – | 15 maná | 10 s | Marca 8 s: +25 % de daño recibido; si muere marcado, 15 % de vida y 20 de maná, y la marca salta al más cercano. |
| Esquiva (nivel 7) | Voltereta | – | 10 maná | 6 s | Reemplaza la esquiva: salto atrás de 140 px, invulnerable; la siguiente flecha básica es crítica segura (5 s para usarla). El arquero lleva 4 ranuras de habilidad. |

**Mago**

| Tecla | Nombre | Daño base | Costo | Recarga | Efecto |
|---|---|---|---|---|---|
| Básico | Misil dirigido (clic) | 10 | – | 1,35 s | Alcance 250 px. Dispara caminando. |
| Hab. 1 | Bola | 52 | 20 maná | 6 s | Apuntada con el mouse, alcance 460 px; salpica 35 en 70 px. |
| Hab. 2 | Meteorito | 110 | 30 maná | 8 s | Zona de 100 px a máx. 340 px; cae tras 0,7 s. |

**Nivel de habilidad.** Toda habilidad parte en nivel 1. Al calmar el Corazón del Rift (misión m5) el maestro entrega un **tomo de técnica**: el jugador elige UNA habilidad y la sube un nivel. Igual para las 3 clases. Máximo hoy: nivel 2. El costo de maná sube un 30 % de lo que sube el poder (las de furia no cambian).

| Nivel | Poder | Espera |
|---|---|---|
| 1 | 100 % | 100 % |
| 2 | 125 % | 85 % |

Furia del guerrero: gana 30 % del daño que pega; tras 5 s sin pelear pierde 4 por segundo.

## 3. Equipo

### Armas iniciales y del piso 1

| Objeto | Clase | Bonos |
|---|---|---|
| Espada oxidada | Guerrero | Ataque +1 |
| Arco astillado | Arquero | Ataque +1 |
| Bastón nudoso | Mago | Intel. +1 |
| Espada de la guardia | Guerrero | Vida +2, Ataque +2 |
| Arco de la guardia | Arquero | Vida +1, Ataque +2 |
| Bastón de la guardia | Mago | Vida +1, Intel. +2, Maná +1 |
| Casco de la cripta | Todas | Vida +2, Armadura +1, RM +1, Maná +2 |
| Armadura de la cripta | Todas | Vida +4, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +3 |
| Perneras de la cripta | Todas | Vida +2, Armadura +1, RM +1, Maná +2 |

### Equipo de los pisos 2 a 5 (lo sueltan guardianes y jefes)

| Piso | Objeto | Clase | Bonos |
|---|---|---|---|
| Piso 2 | Espada templada | Guerrero | Vida +2, Ataque +2 |
| Piso 2 | Arco templado | Arquero | Vida +1, Ataque +2 |
| Piso 2 | Bastón templado | Mago | Vida +1, Intel. +2, Maná +1 |
| Piso 2 | Casco reforzado | Todas | Vida +2, Armadura +1, RM +1, Maná +2 |
| Piso 2 | Armadura reforzada | Todas | Vida +4, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +3 |
| Piso 2 | Perneras reforzadas | Todas | Vida +2, Armadura +1, RM +1, Maná +2 |
| Piso 3 | Espada de la cripta | Guerrero | Vida +3, Ataque +3 |
| Piso 3 | Arco de la cripta | Arquero | Vida +2, Ataque +3 |
| Piso 3 | Bastón de la cripta | Mago | Vida +1, Intel. +3, Maná +1 |
| Piso 3 | Casco de hierro negro | Todas | Vida +2, Armadura +1, RM +1, Maná +2 |
| Piso 3 | Armadura de hierro negro | Todas | Vida +4, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +4 |
| Piso 3 | Perneras de hierro negro | Todas | Vida +3, Armadura +1, RM +1, Maná +2 |
| Piso 4 | Espada del guardián | Guerrero | Vida +3, Ataque +3 |
| Piso 4 | Arco del guardián | Arquero | Vida +2, Ataque +3 |
| Piso 4 | Bastón del guardián | Mago | Vida +2, Intel. +3, Maná +2 |
| Piso 4 | Casco del guardián | Todas | Vida +2, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +2 |
| Piso 4 | Armadura del guardián | Todas | Vida +5, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +4 |
| Piso 4 | Perneras del guardián | Todas | Vida +3, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +3 |
| Piso 5 | Espada del Rift | Guerrero | Vida +4, Ataque +4 |
| Piso 5 | Arco del Rift | Arquero | Vida +2, Ataque +5 |
| Piso 5 | Bastón del Rift | Mago | Vida +2, Intel. +5, Maná +2 |
| Piso 5 | Casco del Rift | Todas | Vida +3, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +3 |
| Piso 5 | Armadura del Rift | Todas | Vida +6, Armadura +1, RM +1, Ataque +2, Intel. +2, Maná +6 |
| Piso 5 | Perneras del Rift | Todas | Vida +4, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +4 |

Casco, armadura y perneras de los pisos 2-5 sirven a todas las clases (dan ataque e inteligencia; cada clase usa el que le corresponde).

### Equipo fabricado (artesanos del pueblo)

Lo fabricado sale **Normal** y con el nivel del piso donde se rescató al artesano, subiendo con la afinidad (tope 19: el tier III es de los pisos 16 en adelante). Con afinidad 4 el artesano ofrece la **pieza fina**: Raro garantizado con la propiedad de la pool 1 que se elige, por +2 esencias y +50 % de oro.

| Artesano | Afinidad 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Bruno (equipo básico Tier I, hasta que lleguen Gorm y Kara) | nv 8 | nv 8 | nv 9 | nv 10 | nv 11 |
| Gorm (casco, armadura, perneras) | nv 17 | nv 17 | nv 18 | nv 18 | nv 19 |
| Kara (armas) | nv 18 | nv 18 | nv 18 | nv 18 | nv 18 |

Stats que da un set normal del arquero según el nivel del equipo (armadura / arma):

| Nivel | Tier | Armadura | Arma |
|---|---|---|---|
| 8 | Tier I | Vida +11, Armadura +2, RM +2, Ataque +3 | Vida +4, Ataque +8 |
| 10 | Tier I | Vida +17, Armadura +4, RM +4, Ataque +5 | Vida +6, Ataque +14 |
| 11 | Tier I | Vida +19, Armadura +4, RM +4, Ataque +6 | Vida +7, Ataque +17 |
| 17 | Tier II | Vida +39, Armadura +10, RM +10, Ataque +13 | Vida +15, Ataque +39 |
| 18 | Tier II | Vida +44, Armadura +11, RM +11, Ataque +15 | Vida +16, Ataque +44 |
| 19 | Tier II | Vida +49, Armadura +13, RM +13, Ataque +17 | Vida +18, Ataque +50 |
Accesorios de Bruno (sirven a todas las clases; se desbloquean al hablar con él tras rescatar a Gorm; anillo con afinidad 2, amuleto con afinidad 3):
| Nivel | Anillo | Amuleto |
|---|---|---|
| 8 | Vida +2, Ataque +1, Intel. +1, Maná +2 | Vida +5, Armadura +1, RM +1, Maná +5 |
| 9 | Vida +3, Ataque +2, Intel. +2, Maná +2 | Vida +7, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +6 |
| 10 | Vida +3, Ataque +2, Intel. +2, Maná +3 | Vida +8, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +8 |
| 11 | Vida +4, Ataque +3, Intel. +3, Maná +3 | Vida +9, Armadura +1, RM +1, Ataque +1, Intel. +1, Maná +9 |

Mejoras de Tobías (oro): afinidad 3, Mochila más grande: +4 espacios en la mochila (20 → 24). 1200 oro; afinidad 4, Bodega más grande: +4 espacios en la bodega (60 → 64). 900 oro. Afinidad 5, Elixir de reserva (vida): +10 % de vida máxima, 10 min, 450 oro; Afinidad 5, Elixir de reserva (maná): +10 % de maná máximo, 10 min, 450 oro.
Escolta de Bruno (pisos 6 a 15, una de cada 4 entradas si ya lo rescataste): hablas con él y lo cuidas 30 s; vienen 3 oleadas de 3 criaturas (4 desde el piso 10) con 60 % de vida, que le quitan vida si lo alcanzan (100 de vida). Si termina: 40 + 12 × piso de oro, 2 esencias, +1 de afinidad con Bruno y 50 % de un accesorio raro (si ya usas accesorios). Si cae, vuelve solo al pueblo y no pasa nada más.
Élites y hordas (criaturas normales, no jefes): Élite (desde el piso 3, 8 % de las criaturas): doble vida, anillo dorado y una estrella en el nivel; aura al azar: rápida (+30 % de velocidad), blindada (+60 % de armadura y resistencia mágica) o vampírica (recupera la mitad del daño que te hace). Da el doble de experiencia, más oro, una segunda tirada de botín y hueso extra. Horda (desde el piso 6, 6 % de los puestos, máximo 3 por piso y solo al entrar): 7 a 10 criaturas con 35 % de vida, 40 % de experiencia, sin oro, pociones ni botín de equipo.
Elixires de Elena (10 minutos, uno activo a la vez; la afinidad abre cada uno):
| Afinidad | Elixir | Efecto | Pide |
|---|---|---|---|
| 2 | Elixir de vigor | +10 % de vida máxima | 4 × Hueso antiguo, 3 × Tela rústica + 60 oro |
| 3 | Elixir de claridad | +30 % de regeneración de maná | 4 × Hueso antiguo, 4 × Tela rústica + 80 oro |
| 4 | Elixir de sangre | +3 % de robo de vida | 6 × Hueso antiguo, 1 × Esencia del Rift + 120 oro |
| 5 | Elixir del cazador | +10 % de daño | 6 × Hueso antiguo, 6 × Tela rústica, 1 × Esencia del Rift + 200 oro |
Refuerzo de Lyra (mejora la pieza, no la ranura; viaja con ella): cada nivel +1 a +5 sube un 6 % los números principales (arma y anillo: ataque; piezas: armadura y vida; amuleto: vida y maná). Esencias = paso (1, 2, 4, 7, 11) × tier (Cripta 1, I 2, II 3, III 5) × rareza (Normal 1, Raro 3, Épico 8); oro = esencias × 40. +4 sale el 70 % de las veces y +5 el 45 %; si falla se pierde el oro y la mitad de las esencias (la pieza no baja). Las partidas con runas antiguas las convierten en refuerzo de la pieza puesta.
| Pieza (Tier I) | +1 | +2 | +3 | +4 | +5 | Total esencias |
|---|---|---|---|---|---|---|
| normal | 2 | 4 | 8 | 14 | 22 | 50 |
| raro | 6 | 12 | 24 | 42 | 66 | 150 |
| epico | 16 | 32 | 64 | 112 | 176 | 400 |

## 4. Monstruos

Valores **base** (piso 1). En cada piso se multiplican vida, daño y XP (sección 5). El daño que recibes se reduce después por tu defensa.

| Monstruo | Tipo | Vida | Daño | Golpe cada | Velocidad | Alerta (px) | XP | Oro |
|---|---|---|---|---|---|---|---|---|
| Soldado | Cuerpo a cuerpo | 180 | 15 | 1,15 s | 70 | 170 | 12 | 1-3 |
| Arquero enemigo | A distancia (320 px) | 75 | 12 | 1,8 s | 70 | 230 | 18 | 2-4 |
| Zombi | Cuerpo a cuerpo | 240 | 17 | 1,35 s | 56 | 170 | 18 | 2-4 |
| Zombi menor | Cuerpo a cuerpo | 60 | 8 | 1,18 s | 68 | 400 | 4 | 0-1 |
| Orco enmascarado | Cuerpo a cuerpo | 230 | 18 | 0,98 s | 82 | 185 | 22 | 3-5 |
| Chamán orco | A distancia (360 px) | 85 | 14 | 1,5 s | 70 | 240 | 26 | 3-6 |
| Duende | Cuerpo a cuerpo | 160 | 16 | 0,86 s | 78 | 195 | 24 | 3-6 |
| Diablillo | A distancia (380 px) | 100 | 16 | 1,4 s | 72 | 250 | 30 | 4-7 |
| Zombi siervo | Cuerpo a cuerpo | 130 | 14 | 1,18 s | 66 | 400 | 0 | 0-1 |
| Orco bruto | Cuerpo a cuerpo | 290 | 24 | 1,38 s | 64 | 175 | 28 | 3-6 |
| Arquero orco | A distancia (340 px) | 90 | 14 | 1,7 s | 72 | 240 | 24 | 3-5 |
| Duende menor | Cuerpo a cuerpo | 60 | 8 | 1,18 s | 68 | 400 | 4 | 0-1 |
| Duende de la banda | Cuerpo a cuerpo | 130 | 14 | 1,18 s | 66 | 400 | 0 | 0-1 |

Reaparición: las criaturas vuelven a los 240 s si estás a más de 700 px. "Golpe cada" en cuerpo a cuerpo = aviso + recuperación.

## 5. Pisos

Cada piso tiene un **nivel de criatura** (`src/combate.js`). Guardianes y sub jefes tienen +1, jefes +2 y supremos +4 niveles: ahí están los muros. La vida y el golpe de las criaturas crecen con el nivel del piso.

| Piso | Nivel criaturas | Nivel guardián / jefe / supremo | Vida × | Golpe × | XP × | Monstruos comunes | Jefes | Cofre |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 2 / 3 / 5 | 0,85 | 1 | 1 | Soldado, Arquero enemigo | 4 | arma |
| 2 | 2 | 3 / 4 / 6 | 1,04 | 1,13 | 1,15 | Zombi, Arquero enemigo | 3 | oro |
| 3 | 4 | 5 / 6 / 8 | 1,41 | 1,39 | 1,3 | Orco enmascarado, Chamán orco | 3 | oro |
| 4 | 5 | 6 / 7 / 9 | 1,6 | 1,52 | 1,5 | Orco enmascarado, Chamán orco | 3 | oro |
| 5 | 6 | 7 / 8 / 10 | 1,78 | 1,65 | 1,8 | Orco enmascarado, Chamán orco | 4 | oro |
| 6 | 8 | 9 / 10 / 12 | 2,16 | 1,91 | 2,15 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 7 | 9 | 10 / 11 / 13 | 2,35 | 2,04 | 2,5 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 8 | 10 | 11 / 12 / 14 | 2,53 | 2,17 | 2,85 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 9 | 11 | 12 / 13 / 15 | 2,72 | 2,3 | 3,2 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 10 | 13 | 14 / 15 / 17 | 3,09 | 2,56 | 3,55 | Soldado, Zombi, Arquero enemigo | 6 | esencia |
| 11 | 14 | 15 / 16 / 18 | 3,28 | 2,69 | 3,9 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 12 | 15 | 16 / 17 / 19 | 3,47 | 2,82 | 4,25 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 13 | 17 | 18 / 19 / 21 | 3,84 | 3,08 | 4,6 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 14 | 18 | 19 / 20 / 22 | 4,03 | 3,21 | 4,95 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 15 | 19 | 20 / 21 / 23 | 4,22 | 3,34 | 5,3 | Soldado, Zombi, Arquero enemigo | 6 | esencia |

Monstruos comunes por piso (ya multiplicados):

| Piso | Monstruo | Nivel | Vida | Daño (antes de tu defensa) | Armadura / RM | XP |
|---|---|---|---|---|---|---|
| 1 | Soldado | 1 | 84 | 15 | 4 / 4 | 12 |
| 1 | Arquero enemigo | 1 | 35 | 12 | 2 / 3 | 18 |
| 2 | Zombi | 2 | 137 | 19 | 5 / 5 | 21 |
| 2 | Arquero enemigo | 2 | 43 | 14 | 4 / 4 | 21 |
| 3 | Orco enmascarado | 4 | 178 | 25 | 8 / 8 | 29 |
| 3 | Chamán orco | 4 | 66 | 19 (mágico) | 4 / 12 | 34 |
| 4 | Orco enmascarado | 5 | 202 | 27 | 10 / 10 | 33 |
| 4 | Chamán orco | 5 | 75 | 21 (mágico) | 5 / 14 | 39 |
| 5 | Orco enmascarado | 6 | 226 | 30 | 11 / 11 | 40 |
| 5 | Chamán orco | 6 | 83 | 23 (mágico) | 6 / 17 | 47 |
| 6 | Soldado | 8 | 214 | 29 | 14 / 14 | 26 |
| 6 | Zombi | 8 | 285 | 32 | 14 / 14 | 39 |
| 6 | Arquero enemigo | 8 | 89 | 23 | 10 / 11 | 39 |
| 7 | Soldado | 9 | 232 | 31 | 16 / 16 | 30 |
| 7 | Zombi | 9 | 310 | 35 | 16 / 16 | 45 |
| 7 | Arquero enemigo | 9 | 97 | 24 | 11 / 12 | 45 |
| 8 | Soldado | 10 | 251 | 33 | 17 / 17 | 34 |
| 8 | Zombi | 10 | 334 | 37 | 17 / 17 | 51 |
| 8 | Arquero enemigo | 10 | 104 | 26 | 12 / 14 | 51 |
| 9 | Soldado | 11 | 269 | 35 | 19 / 19 | 38 |
| 9 | Zombi | 11 | 359 | 39 | 19 / 19 | 58 |
| 9 | Arquero enemigo | 11 | 112 | 28 | 13 / 15 | 58 |
| 10 | Soldado | 13 | 306 | 38 | 22 / 22 | 43 |
| 10 | Zombi | 13 | 408 | 44 | 22 / 22 | 64 |
| 10 | Arquero enemigo | 13 | 128 | 31 | 15 / 17 | 64 |
| 11 | Soldado | 14 | 325 | 40 | 23 / 23 | 47 |
| 11 | Zombi | 14 | 433 | 46 | 23 / 23 | 70 |
| 11 | Arquero enemigo | 14 | 135 | 32 | 16 / 18 | 70 |
| 12 | Soldado | 15 | 343 | 42 | 25 / 25 | 51 |
| 12 | Zombi | 15 | 458 | 48 | 25 / 25 | 77 |
| 12 | Arquero enemigo | 15 | 143 | 34 | 17 / 20 | 77 |
| 13 | Soldado | 17 | 380 | 46 | 28 / 28 | 55 |
| 13 | Zombi | 17 | 507 | 52 | 28 / 28 | 83 |
| 13 | Arquero enemigo | 17 | 158 | 37 | 19 / 22 | 83 |
| 14 | Soldado | 18 | 399 | 48 | 29 / 29 | 59 |
| 14 | Zombi | 18 | 532 | 55 | 29 / 29 | 89 |
| 14 | Arquero enemigo | 18 | 166 | 39 | 20 / 23 | 89 |
| 15 | Soldado | 19 | 417 | 50 | 31 / 31 | 64 |
| 15 | Zombi | 19 | 557 | 57 | 31 / 31 | 95 |
| 15 | Arquero enemigo | 19 | 174 | 40 | 21 / 24 | 95 |

Cofre: `arma` = arma de la guardia de tu clase (piso 1, una vez); `oro` = 25 + 15 × (piso − 1) monedas; `materiales`/`esencia` (piso 5+) = 30 + 8 × piso monedas y 2-4 de cada material crudo (+3 Esencia del Rift en el cofre `esencia`).

El Rift se limpia por tramos (supremo del piso 5 → pisos 1-5; del 10 → 6-10; del 15 → 11-15). Con su tramo calmado, cada piso cambia de habitantes (cada aparición elige uno al azar): piso 1: Duende, Orco enmascarado, Arquero orco, Chamán orco; piso 2: Duende, Orco enmascarado, Arquero orco, Chamán orco; piso 3: Orco enmascarado, Orco bruto, Duende, Chamán orco, Arquero orco; piso 4: Orco enmascarado, Orco bruto, Duende, Chamán orco, Arquero orco; piso 5: Orco bruto, Orco enmascarado, Chamán orco, Arquero orco; piso 6: Orco enmascarado, Orco bruto, Chamán orco, Arquero orco; piso 7: Orco enmascarado, Orco bruto, Chamán orco, Arquero orco; piso 8: Duende, Orco bruto, Chamán orco, Arquero orco; piso 9: Duende, Orco bruto, Chamán orco, Arquero orco; piso 10: Duende, Orco bruto, Chamán orco, Arquero orco; piso 11: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 12: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 13: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 14: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 15: Orco enmascarado, Orco bruto, Diablillo, Arquero orco.

Monstruos nuevos del Rift calmado (sin multiplicar): Orco bruto (vida 290, daño 24, XP 28); Arquero orco (vida 90, daño 14, XP 24).

Jefes con el Rift calmado (mismo tipo, vida y ataques; otro aspecto, y los que invocan llaman duendes): Jefe → Caudillo orco; Guardián de la armadura → Guardián de la armadura; Guardián de las perneras → Guardián de las perneras; Centinela menor → Bruto enmascarado; Tirador de hueso → Tirador orco; Coloso putrefacto → Ogro de la ciénaga; Centinela de la llave → Centinela de la llave; Nigromante de la llave → Brujo de la llave; Guardián espectral → Guardián minotauro; Corazón del Rift → Corazón del Rift; Tirano del abismo → Tirano del abismo; Soberano del Rift → Soberano del Rift; Capitán enmascarado → Capitán enmascarado; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Ogro de guerra → Ogro de guerra; Cazador de sombra → Cazador de sombra; Nigromante → Chamán de guerra; Minotauro → Minotauro; Tirador de hueso → Tirador orco; Brujo orco → Brujo orco; Gran duende → Gran duende; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Verdugo orco → Verdugo orco; Cazador de sombra → Cazador de sombra; Nigromante → Chamán de guerra; Capitán enmascarado → Capitán enmascarado; Tirador de hueso → Tirador orco; Brujo orco → Brujo orco; Ogro de guerra → Ogro de guerra; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Minotauro → Minotauro; Cazador de sombra → Cazador de sombra; Nigromante → Chamán de guerra; Gran duende → Gran duende; Tirador de hueso → Tirador orco; Brujo orco → Brujo orco; Verdugo orco → Verdugo orco; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Carcelero del osario → Carcelero orco; Centinela del osario → Centinela orco; Vigía del osario → Vigía orco; Acólito del osario → Acólito orco; Carcelero del osario → Carcelero orco; Centinela del osario → Centinela orco; Vigía del osario → Vigía orco; Acólito del osario → Acólito orco; Carcelero del osario → Carcelero orco; Centinela del osario → Centinela orco; Vigía del osario → Vigía orco; Acólito del osario → Acólito orco; Carcelero del osario → Carcelero orco; Centinela del osario → Centinela orco; Vigía del osario → Vigía orco; Acólito del osario → Acólito orco; Carcelero del osario → Carcelero orco; Centinela del osario → Centinela orco; Vigía del osario → Vigía orco; Acólito del osario → Acólito orco; Carcelero de las profundidades → Carcelero orco; Centinela de las profundidades → Centinela orco; Vigía de las profundidades → Vigía orco; Acólito de las profundidades → Acólito orco; Carcelero de las profundidades → Carcelero orco; Centinela de las profundidades → Centinela orco; Vigía de las profundidades → Vigía orco; Acólito de las profundidades → Acólito orco; Carcelero de las profundidades → Carcelero orco; Centinela de las profundidades → Centinela orco; Vigía de las profundidades → Vigía orco; Acólito de las profundidades → Acólito orco; Carcelero de las profundidades → Carcelero orco; Centinela de las profundidades → Centinela orco; Vigía de las profundidades → Vigía orco; Acólito de las profundidades → Acólito orco; Carcelero de las profundidades → Carcelero orco; Centinela de las profundidades → Centinela orco; Vigía de las profundidades → Vigía orco; Acólito de las profundidades → Acólito orco.

## 6. Guardianes y jefes

Cada piso tiene un jefe de cada tipo (guerrero, arquero, mago); los pisos 5, 10 y 15 suman un supremo. Desde el piso 6 hay además dos sub jefes en salas propias (en los pisos con artesano atrapado, uno es su carcelero y está en su sala). Arqueros y magos guardan distancia y disparan entre habilidades. Bajar es libre salvo del 4 al 5 (llave) y en los pisos de supremo (hay que vencerlo).

Vida y daño **ya calculados con el nivel del piso**; el nivel propio del jefe pesa además por la diferencia de nivel y su armadura/RM. Con menos de la mitad de vida los jefes se enfurecen y suman la Nova. Aturdimientos y ralentizaciones les afectan a la mitad. Un jefe vencido vuelve a los 300 s (reloj real).

| Piso | Nombre | Rango | Nivel | Vida | Armadura / RM | Ataques (daño) | XP | Oro |
|---|---|---|---|---|---|---|---|---|
| 1 | Guardián del casco | Guardián · guerrero | 2 | 281 | 8 / 3 | Golpe 25; Embestida 25 | 70 | 25-40 |
| 1 | Guardián de la armadura | Guardián · mago | 2 | 247 | 3 / 8 | Orbe 14 × 1; Teletransporte (sin daño) | 70 | 25-40 |
| 1 | Guardián de las perneras | Guardián · arquero | 2 | 230 | 4 / 4 | Abanico de proyectiles 12; Tiro cargado 22 | 70 | 25-40 |
| 1 | Jefe | Jefe · guerrero | 3 | 595 | 10 / 3 | Golpe 25; Embestida 25; Cadenas (arrastra y aturde) 12 | 150 | 25-40 |
| 2 | Centinela menor | Guardián · guerrero | 3 | 415 | 10 / 3 | Golpe 28; Embestida 28 | 115 | 25-40 |
| 2 | Tirador de hueso | Guardián · arquero | 3 | 353 | 5 / 5 | Abanico de proyectiles 14; Lluvia de flechas 18 × 4; Tiro cargado 34 | 115 | 25-40 |
| 2 | Coloso putrefacto | Jefe · mago | 4 | 1348 | 4 / 12 | Golpe 38; Escupitajo 14 × 5; Invoca 2 × Zombi siervo; Nova (anillo) 15 × 10 | 173 | 25-40 |
| 3 | Chamán mayor | Guardián · mago | 5 | 522 | 5 / 14 | Orbe 25 × 1; Nova (anillo) 14 × 10; Teletransporte (sin daño) | 182 | 25-40 |
| 3 | Cazador orco | Guardián · arquero | 5 | 536 | 7 / 8 | Abanico de proyectiles 17; Lluvia de flechas 22 × 4; Tiro cargado 42 | 182 | 25-40 |
| 3 | Ogro de la cripta | Jefe · guerrero | 6 | 1270 | 17 / 6 | Golpe 42; Embestida 35; Pisotón (anillo) 19 × 10 | 195 | 25-40 |
| 4 | Centinela de la llave | Jefe · guerrero | 7 | 1151 | 19 / 6 | Golpe 38; Embestida 38; Pisotón (anillo) 21 × 10 | 240 | 25-40 |
| 4 | Nigromante de la llave | Jefe · mago | 7 | 991 | 6 / 19 | Orbe 27 × 1; Nova (anillo) 15 × 10; Teletransporte (sin daño); Invoca 2 × Zombi menor | 240 | 25-40 |
| 4 | Tirador de la llave | Jefe · arquero | 7 | 959 | 9 / 10 | Abanico de proyectiles 18; Lluvia de flechas 24 × 4; Tiro cargado 46 | 240 | 25-40 |
| 5 | Guardián espectral | Guardián · guerrero | 7 | 1160 | 19 / 6 | Golpe 41; Embestida 41; Pisotón (anillo) 23 × 10 | 360 | 30-50 |
| 5 | Guardián de ceniza | Guardián · mago | 7 | 1000 | 6 / 19 | Orbe 30 × 2; Nova (anillo) 17 × 10; Teletransporte (sin daño) | 360 | 30-50 |
| 5 | Guardián de sombra | Guardián · arquero | 7 | 964 | 9 / 10 | Abanico de proyectiles 20; Lluvia de flechas 26 × 4; Tiro cargado 50 | 360 | 30-50 |
| 5 | Corazón del Rift | Jefe · supremo | 10 | 3035 | 17 / 17 | Golpe 56; Embestida 50; Pisotón (anillo) 23 × 10; Lluvia de flechas 26 × 4; Orbe 30 × 1; Nova (anillo) 21 × 12; Invoca 2 × Zombi menor; Teletransporte (sin daño) | 900 | 60-90 |
| 6 | Carcelero del osario | Sub jefe (carcelero) · guerrero | 9 | 1166 | 23 / 8 | Golpe 48; Embestida 48; Pisotón (anillo) 27 × 10 | 409 | 25-40 |
| 6 | Vigía del osario | Sub jefe · arquero | 9 | 950 | 11 / 12 | Abanico de proyectiles 23; Lluvia de flechas 31 × 4; Tiro cargado 57 | 409 | 25-40 |
| 6 | Rastreador orco | Guardián · arquero | 9 | 1382 | 11 / 12 | Abanico de proyectiles 23; Lluvia de flechas 31 × 4; Tiro cargado 57 | 645 | 25-40 |
| 6 | Brujo de ceniza | Guardián · mago | 9 | 1339 | 8 / 23 | Orbe 34 × 1; Nova (anillo) 19 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 645 | 25-40 |
| 6 | Capitán enmascarado | Jefe · guerrero | 10 | 1641 | 26 / 9 | Golpe 48; Embestida 48; Pisotón (anillo) 27 × 10; Abanico de proyectiles 23 | 645 | 25-40 |
| 7 | Centinela del osario | Sub jefe · guerrero | 10 | 1220 | 26 / 9 | Golpe 51; Embestida 51; Abanico de proyectiles 24 | 513 | 25-40 |
| 7 | Acólito del osario | Sub jefe · mago | 10 | 1009 | 9 / 26 | Orbe 37 × 1; Nova (anillo) 20 × 10; Teletransporte (sin daño) | 513 | 25-40 |
| 7 | Ogro de guerra | Guardián · guerrero | 10 | 1783 | 26 / 9 | Golpe 51; Embestida 51; Pisotón (anillo) 29 × 10; Abanico de proyectiles 24 | 813 | 25-40 |
| 7 | Nigromante | Guardián · mago | 10 | 1455 | 9 / 26 | Orbe 37 × 1; Nova (anillo) 20 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 813 | 25-40 |
| 7 | Cazador de sombra | Jefe · arquero | 11 | 1501 | 13 / 15 | Abanico de proyectiles 24; Lluvia de flechas 33 × 4; Tiro cargado 61 | 813 | 25-40 |
| 8 | Carcelero del osario | Sub jefe (carcelero) · guerrero | 11 | 1368 | 28 / 9 | Golpe 54; Embestida 54; Pisotón (anillo) 30 × 10 | 627 | 25-40 |
| 8 | Centinela del osario | Sub jefe · guerrero | 11 | 1317 | 28 / 9 | Golpe 54; Embestida 54; Abanico de proyectiles 26 | 627 | 25-40 |
| 8 | Minotauro | Guardián · guerrero | 11 | 1925 | 28 / 9 | Golpe 54; Embestida 54; Pisotón (anillo) 30 × 10; Abanico de proyectiles 26 | 998 | 25-40 |
| 8 | Tirador de hueso | Guardián · arquero | 11 | 1621 | 13 / 15 | Abanico de proyectiles 26; Lluvia de flechas 35 × 4; Tiro cargado 65 | 998 | 25-40 |
| 8 | Brujo orco | Jefe · mago | 12 | 1570 | 10 / 30 | Orbe 39 × 1; Nova (anillo) 22 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 998 | 25-40 |
| 9 | Vigía del osario | Sub jefe · arquero | 12 | 1197 | 14 / 16 | Abanico de proyectiles 28; Lluvia de flechas 37 × 4; Tiro cargado 69 | 752 | 25-40 |
| 9 | Acólito del osario | Sub jefe · mago | 12 | 1170 | 10 / 30 | Orbe 41 × 1; Nova (anillo) 23 × 10; Teletransporte (sin daño) | 752 | 25-40 |
| 9 | Rastreador orco | Guardián · arquero | 12 | 1741 | 14 / 16 | Abanico de proyectiles 28; Lluvia de flechas 37 × 4; Tiro cargado 69 | 1200 | 25-40 |
| 9 | Brujo de ceniza | Guardián · mago | 12 | 1686 | 10 / 30 | Orbe 41 × 1; Nova (anillo) 23 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 1200 | 25-40 |
| 9 | Gran duende | Jefe · guerrero | 13 | 2067 | 32 / 11 | Golpe 57; Embestida 57; Pisotón (anillo) 32 × 10; Abanico de proyectiles 28 | 1200 | 25-40 |
| 10 | Carcelero del osario | Sub jefe (carcelero) · guerrero | 14 | 1671 | 35 / 12 | Golpe 64; Embestida 64; Pisotón (anillo) 36 × 10 | 888 | 25-40 |
| 10 | Centinela del osario | Sub jefe · guerrero | 14 | 1609 | 35 / 12 | Golpe 64; Embestida 64; Abanico de proyectiles 31 | 888 | 25-40 |
| 10 | Verdugo orco | Guardián · guerrero | 14 | 2351 | 35 / 12 | Golpe 64; Embestida 64; Pisotón (anillo) 36 × 10; Abanico de proyectiles 31 | 1420 | 25-40 |
| 10 | Nigromante | Guardián · mago | 14 | 1918 | 12 / 35 | Orbe 46 × 1; Nova (anillo) 26 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 1420 | 25-40 |
| 10 | Cazador de sombra | Guardián · arquero | 14 | 1980 | 16 / 18 | Abanico de proyectiles 31; Lluvia de flechas 41 × 4; Tiro cargado 77 | 1420 | 25-40 |
| 10 | Tirano del abismo | Jefe · supremo | 17 | 6188 | 28 / 28 | Golpe 92; Embestida 64; Pisotón (anillo) 36 × 10; Lluvia de flechas 41 × 4; Orbe 46 × 1; Nova (anillo) 26 × 10; Invoca 2 × Zombi siervo; Teletransporte (sin daño) | 3195 | 90-130 |
| 11 | Carcelero de las profundidades | Sub jefe (carcelero) · guerrero | 15 | 1772 | 37 / 12 | Golpe 67; Embestida 67; Pisotón (anillo) 38 × 10 | 1034 | 25-40 |
| 11 | Centinela de las profundidades | Sub jefe · guerrero | 15 | 1706 | 37 / 12 | Golpe 67; Embestida 67; Abanico de proyectiles 32 | 1034 | 25-40 |
| 11 | Capitán enmascarado | Guardián · guerrero | 15 | 2494 | 37 / 12 | Golpe 67; Embestida 67; Pisotón (anillo) 38 × 10; Abanico de proyectiles 32 | 1658 | 25-40 |
| 11 | Tirador de hueso | Guardián · arquero | 15 | 2100 | 17 / 20 | Abanico de proyectiles 32; Lluvia de flechas 43 × 4; Tiro cargado 81 | 1658 | 25-40 |
| 11 | Brujo orco | Jefe · mago | 16 | 2034 | 13 / 39 | Orbe 48 × 1; Nova (anillo) 27 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 1658 | 25-40 |
| 12 | Vigía de las profundidades | Sub jefe · arquero | 16 | 1526 | 18 / 21 | Abanico de proyectiles 34; Lluvia de flechas 45 × 4; Tiro cargado 85 | 1190 | 25-40 |
| 12 | Acólito de las profundidades | Sub jefe · mago | 16 | 1491 | 13 / 39 | Orbe 51 × 1; Nova (anillo) 28 × 10; Teletransporte (sin daño) | 1190 | 25-40 |
| 12 | Rastreador orco | Guardián · arquero | 16 | 2220 | 18 / 21 | Abanico de proyectiles 34; Lluvia de flechas 45 × 4; Tiro cargado 85 | 1913 | 25-40 |
| 12 | Brujo de ceniza | Guardián · mago | 16 | 2150 | 13 / 39 | Orbe 51 × 1; Nova (anillo) 28 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 1913 | 25-40 |
| 12 | Ogro de guerra | Jefe · guerrero | 17 | 2636 | 41 / 14 | Golpe 71; Embestida 71; Pisotón (anillo) 39 × 10; Abanico de proyectiles 34 | 1913 | 25-40 |
| 13 | Carcelero de las profundidades | Sub jefe (carcelero) · guerrero | 18 | 2075 | 44 / 15 | Golpe 77; Embestida 77; Pisotón (anillo) 43 × 10 | 1357 | 25-40 |
| 13 | Centinela de las profundidades | Sub jefe · guerrero | 18 | 1998 | 44 / 15 | Golpe 77; Embestida 77; Abanico de proyectiles 37 | 1357 | 25-40 |
| 13 | Minotauro | Guardián · guerrero | 18 | 2920 | 44 / 15 | Golpe 77; Embestida 77; Pisotón (anillo) 43 × 10; Abanico de proyectiles 37 | 2185 | 25-40 |
| 13 | Nigromante | Guardián · mago | 18 | 2382 | 15 / 44 | Orbe 55 × 1; Nova (anillo) 31 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 2185 | 25-40 |
| 13 | Cazador de sombra | Jefe · arquero | 19 | 2459 | 21 / 24 | Abanico de proyectiles 37; Lluvia de flechas 49 × 4; Tiro cargado 92 | 2185 | 25-40 |
| 14 | Carcelero de las profundidades | Sub jefe (carcelero) · guerrero | 19 | 2176 | 46 / 15 | Golpe 80; Embestida 80; Pisotón (anillo) 45 × 10 | 1535 | 25-40 |
| 14 | Centinela de las profundidades | Sub jefe · guerrero | 19 | 2095 | 46 / 15 | Golpe 80; Embestida 80; Abanico de proyectiles 39 | 1535 | 25-40 |
| 14 | Gran duende | Guardián · guerrero | 19 | 3062 | 46 / 15 | Golpe 80; Embestida 80; Pisotón (anillo) 45 × 10; Abanico de proyectiles 39 | 2475 | 25-40 |
| 14 | Tirador de hueso | Guardián · arquero | 19 | 2579 | 21 / 24 | Abanico de proyectiles 39; Lluvia de flechas 51 × 4; Tiro cargado 96 | 2475 | 25-40 |
| 14 | Brujo orco | Jefe · mago | 20 | 2498 | 16 / 48 | Orbe 58 × 1; Nova (anillo) 32 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 2475 | 25-40 |
| 15 | Vigía de las profundidades | Sub jefe · arquero | 20 | 1855 | 22 / 26 | Abanico de proyectiles 40; Lluvia de flechas 53 × 4; Tiro cargado 100 | 1723 | 25-40 |
| 15 | Acólito de las profundidades | Sub jefe · mago | 20 | 1813 | 16 / 48 | Orbe 60 × 1; Nova (anillo) 33 × 10; Teletransporte (sin daño) | 1723 | 25-40 |
| 15 | Rastreador orco | Guardián · arquero | 20 | 2698 | 22 / 26 | Abanico de proyectiles 40; Lluvia de flechas 53 × 4; Tiro cargado 100 | 2783 | 25-40 |
| 15 | Brujo de ceniza | Guardián · mago | 20 | 2614 | 16 / 48 | Orbe 60 × 1; Nova (anillo) 33 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 2783 | 25-40 |
| 15 | Verdugo orco | Guardián · guerrero | 20 | 3204 | 48 / 16 | Golpe 84; Embestida 84; Pisotón (anillo) 47 × 10; Abanico de proyectiles 40 | 2783 | 25-40 |
| 15 | Soberano del Rift | Jefe · supremo | 23 | 10118 | 37 / 37 | Golpe 134; Embestida 84; Pisotón (anillo) 47 × 10; Lluvia de flechas 53 × 4; Orbe 60 × 1; Nova (anillo) 33 × 10; Invoca 2 × Zombi; Teletransporte (sin daño) | 7420 | 120-180 |

## 7. Tabla de botín

### Equipo que sueltan las criaturas (todas, según su rol)

Cada criatura suelta según su ficha, no según el piso. El **nivel oculto** del objeto es el nivel de las criaturas del piso donde cayó (sin el extra del jefe) y define su tier y sus stats base. Si suelta: 40 % arma, 60 % pieza (casco, armadura o perneras). La clase del arma (y de la pieza desde el tier I) es al azar, con +50 % para la clase afín al jefe.

| Quién | Suelta equipo | Normal | Raro | Épico |
|---|---|---|---|---|
| Monstruo normal | 1 % | 90 % | 10 % | 0 % |
| Guardián | 20 % | 70 % | 23 % | 7 % |
| Sub jefe | 20 % | 70 % | 23 % | 7 % |
| Jefe | 35 % | 60 % | 30 % | 10 % |
| Supremo | 100 % | 40 % | 40 % | 20 % |

### Rarezas y propiedades

| Rareza | Stats base | Propiedades extra |
|---|---|---|
| Normal | ×1 | ninguna |
| Raro | ×1,15 | 1 de la pool 1 |
| Épico | ×1,3 | 1 de la pool 1 + 1 de la pool 2 |

Tier según el nivel oculto: nv 1 → Cripta, nv 7 → Cripta, nv 8 → Tier I, nv 13 → Tier I, nv 14 → Tier II, nv 19 → Tier II, nv 20 → Tier III.

Pool 1 (casco, armadura, perneras):

| Propiedad | Cripta | Tier I | Tier II | Tier III | Tope |
|---|---|---|---|---|---|
| vida | 2 a 4 | 5 a 10 | 11 a 22 | 23 a 40 | – |
| maná | 2 a 4 | 5 a 12 | 13 a 28 | 29 a 50 | – |
| armadura | 1 | 2 a 3 | 4 a 7 | 8 a 12 | – |
| resistencia mágica | 1 | 2 a 3 | 4 a 7 | 8 a 12 | – |

Pool 1 (armas):

| Propiedad | Cripta | Tier I | Tier II | Tier III | Tope |
|---|---|---|---|---|---|
| poder (%) | 1 a 2 | 3 a 5 | 6 a 9 | 10 a 15 | – |
| vida | 2 a 4 | 5 a 10 | 11 a 22 | 23 a 40 | – |
| maná | 2 a 4 | 5 a 12 | 13 a 28 | 29 a 50 | – |

Pool 2 (casco, armadura, perneras), solo épicos:

| Propiedad | Cripta | Tier I | Tier II | Tier III | Tope |
|---|---|---|---|---|---|
| resistencia al fuego (%) | 1 a 2 | 3 a 5 | 6 a 9 | 10 a 16 | 50 % |
| resistencia al hielo (%) | 1 a 2 | 3 a 5 | 6 a 9 | 10 a 16 | 50 % |
| reducción de cooldown (%) | – | 1 | 2 a 3 | 4 a 5 | 15 % |
| reducción de daño (%) | – | 1 | 2 | 3 | 9 % |

Pool 2 (armas), solo épicos:

| Propiedad | Cripta | Tier I | Tier II | Tier III | Tope |
|---|---|---|---|---|---|
| del golpe como fuego (%) | 5 a 9 | 10 a 14 | 15 a 24 | 25 a 35 | – |
| del golpe como hielo (%) | 5 a 9 | 10 a 14 | 15 a 24 | 25 a 35 | – |
| de crítico (%) | 1 a 2 | 3 a 4 | 5 a 7 | 8 a 12 | 50 % |
| de penetración (%) | 1 a 2 | 3 a 4 | 5 a 7 | 8 a 12 | 50 % |

Crítico: ×1,5. Reparto nivel / equipo (fracción que aporta un set normal de ese nivel): nv 1 20 %, nv 5 20 %, nv 10 40 %, nv 15 50 %, nv 20 60 %, nv 25 70 %.

### Elementos de las criaturas

| Criatura | Su magia es de | Daño que recibe por elemento |
|---|---|---|
| Chamán orco (`chaman`) | hielo | hielo -50 %, fuego +25 % |
| Diablillo (`diablillo`) | fuego | fuego -50 %, hielo +25 % |
| Coloso putrefacto (`jefe_zombi`) | hielo | hielo -50 %, fuego +40 % |
| Guardián de la armadura (`mini_c2`) | hielo | hielo -50 %, fuego +40 % |
| Chamán mayor (`mini_p3a`) | fuego | fuego -50 %, hielo +40 % |
| Nigromante de la llave (`jefe_t2`) | fuego | fuego -50 %, hielo +40 % |
| Guardián de ceniza (`mini_rift2`) | hielo | hielo -50 %, fuego +40 % |
| Corazón del Rift (`jefe_rift`) | fuego | neutro |
| Brujo de ceniza (`p6_m`) | hielo | hielo -50 %, fuego +40 % |
| Nigromante (`p7_m`) | fuego | fuego -50 %, hielo +40 % |
| Brujo orco (`p8_m`) | hielo | hielo -50 %, fuego +40 % |
| Brujo de ceniza (`p9_m`) | fuego | fuego -50 %, hielo +40 % |
| Nigromante (`p10_m`) | hielo | hielo -50 %, fuego +40 % |
| Brujo orco (`p11_m`) | fuego | fuego -50 %, hielo +40 % |
| Brujo de ceniza (`p12_m`) | hielo | hielo -50 %, fuego +40 % |
| Nigromante (`p13_m`) | fuego | fuego -50 %, hielo +40 % |
| Brujo orco (`p14_m`) | hielo | hielo -50 %, fuego +40 % |
| Brujo de ceniza (`p15_m`) | fuego | fuego -50 %, hielo +40 % |
| Acólito del osario (`e6_m`) | fuego | fuego -50 %, hielo +40 % |
| Acólito del osario (`e7_m`) | hielo | hielo -50 %, fuego +40 % |
| Acólito del osario (`e8_m`) | fuego | fuego -50 %, hielo +40 % |
| Acólito del osario (`e9_m`) | hielo | hielo -50 %, fuego +40 % |
| Acólito del osario (`e10_m`) | fuego | fuego -50 %, hielo +40 % |
| Acólito de las profundidades (`e11_m`) | hielo | hielo -50 %, fuego +40 % |
| Acólito de las profundidades (`e12_m`) | fuego | fuego -50 %, hielo +40 % |
| Acólito de las profundidades (`e13_m`) | hielo | hielo -50 %, fuego +40 % |
| Acólito de las profundidades (`e14_m`) | fuego | fuego -50 %, hielo +40 % |
| Acólito de las profundidades (`e15_m`) | hielo | hielo -50 %, fuego +40 % |
| Tirano del abismo (`supremo_10`) | fuego | neutro |
| Soberano del Rift (`supremo_15`) | fuego | neutro |

### Botín único y de misión

| Piso | Fuente | Objeto | Probabilidad |
|---|---|---|---|
| 1 | Guardián del casco | Casco de la cripta | 100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía) |
| 1 | Guardián de la armadura | Armadura de la cripta | 100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía) |
| 1 | Guardián de las perneras | Perneras de la cripta | 100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía) |
| 1 | Cofre del jefe | Arma de la guardia de tu clase | 100 % (una vez) |
| 2 | Sala cercana a la entrada | Tomo de maestría | Con la misión del tomo |
| 2 | Coloso putrefacto | Caja de caudales de Tobías | 100 % con el encargo de Tobías activo |
| 4 | Centinela de la llave | Fragmento de llave | 100 % (una vez cada uno) |
| 4 | Nigromante de la llave | Fragmento de llave | 100 % (una vez cada uno) |
| 4 | Tirador de la llave | Fragmento de llave | 100 % (una vez cada uno) |

### Pociones

| Monstruo | Poción de vida |
|---|---|
| Soldado | 1,5 % |
| Arquero enemigo | 2,5 % |
| Duende | 1,5 % |
| Diablillo | 2,5 % |
| Zombi | 1,5 % |
| Orco enmascarado | 1,5 % |
| Chamán orco | 2,5 % |
| Orco bruto | 1,5 % |
| Arquero orco | 2,5 % |

- Todo jefe y guardián suelta 1 poción de vida (100 %).
- Poción de maná: 2 % por criatura común para clases con maná; ×1,5 (3 %) si la 1.ª habilidad cuesta más de 15 de maná. Hoy: Arquero 2 %, Mago 3 %. El guerrero no recibe (usa furia).
- Curan 40 de vida / 50 de maná, y mejoran un 15 % con afinidad 3 y otro 15 % con afinidad 5 de la alquimista rescatada (hasta 52 / 65). Precio en la tienda: vida 28, maná 34 monedas.

### Materiales y restos por criatura

Cada fila se tira por separado. El botín depende del estado del Rift:

**Rift corrompido (pisos 1-5 antes de vencer al Corazón):** solo restos para vender.

| Monstruo | Botín |
|---|---|
| Soldado | Ceniza funeraria 40 %; Colmillo podrido 20 %; Mortaja raída 12 % |
| Orco enmascarado | Ceniza funeraria 35 %; Colmillo podrido 25 %; Mortaja raída 15 %; Amuleto marchito 2 % |
| Arquero enemigo | Mortaja raída 35 %; Ceniza funeraria 25 %; Colmillo podrido 10 % |
| Chamán orco | Mortaja raída 30 %; Colmillo podrido 25 %; Amuleto marchito 4 % |
| Zombi | Ceniza funeraria 40 %; Colmillo podrido 30 %; Mortaja raída 15 % |

**Rift calmado, pisos 1-5:** trofeos baratos.

| Monstruo | Botín |
|---|---|
| Duende | Cuerno de duende 35 %; Trapo tosco 30 % |
| Orco enmascarado | Colmillo de orco 35 %; Trapo tosco 25 %; Tótem tosco 3 % |
| Chamán orco | Trapo tosco 30 %; Tótem tosco 6 % |
| Orco bruto | Colmillo de orco 45 %; Trapo tosco 25 %; Tótem tosco 5 % |
| Arquero orco | Colmillo de orco 30 %; Trapo tosco 30 %; Tótem tosco 3 % |

**Pisos 6 en adelante:** materiales para fabricar.

| Monstruo | Botín |
|---|---|
| Soldado | Mineral de hierro 28 %; Cuero crudo 14 % |
| Orco enmascarado | Mineral de hierro 30 %; Cuero crudo 25 % |
| Arquero enemigo | Tela rústica 18 %; Cuero crudo 12 % |
| Chamán orco | Tela rústica 30 %; Esencia del Rift 4 % (piso 6+) |
| Zombi | Tela rústica 20 %; Mineral de hierro 12 % |
| Duende | Mineral de hierro 30 %; Tela rústica 20 %; Esencia del Rift 3 % (piso 6+) |
| Diablillo | Tela rústica 30 %; Esencia del Rift 6 % (piso 6+) |
| Orco bruto | Mineral de hierro 35 %; Cuero crudo 25 % |
| Arquero orco | Cuero crudo 25 %; Tela rústica 15 % |

Hueso antiguo (desde el piso 2): Soldado 12 %, Arquero enemigo 15 %, Zombi 14 %, Orco enmascarado 12 %, Chamán orco 15 %.

**Botín fijo de jefes y guardianes** (además del equipo):

| Situación | Botín |
|---|---|
| Pisos 1-4, Rift corrompido | 1 Sello oxidado, 1 Amuleto marchito, 3 Ceniza funeraria |
| Pisos 1-4, Rift calmado | 2 Tótem tosco, 3 Colmillo de orco |
| Piso 5 | 1 Mineral de hierro, 1 Cuero crudo, 1 Tela rústica, 1 Amuleto marchito |
| Sub jefes, pisos 6-15 (además 35 % de poción de vida) | 2 Mineral de hierro, 2 Cuero crudo, 2 Tela rústica |
| Pisos 6-10 | 1 Esencia del Rift, 3 Mineral de hierro, 3 Cuero crudo, 3 Tela rústica |
| Pisos 11-15 | 2 Esencia del Rift, 3 Mineral de hierro, 3 Cuero crudo, 3 Tela rústica |

### Precio de venta al mercader

| Objeto | Precio |
|---|---|
| Hueso antiguo | 4 |
| Mineral de hierro | 3 |
| Cuero crudo | 3 |
| Tela rústica | 3 |
| Lingote de hierro | 9 |
| Cuero curtido | 9 |
| Tela tejida | 9 |
| Esencia del Rift | 25 |
| Ceniza funeraria | 4 |
| Colmillo podrido | 6 |
| Mortaja raída | 5 |
| Sello oxidado | 22 |
| Amuleto marchito | 40 |
| Cuerno de duende | 5 |
| Colmillo de orco | 7 |
| Trapo tosco | 3 |
| Tótem tosco | 18 |

## 8. Misiones

Misión del alcalde (jefe del piso 1): 60 monedas y 80 XP.

| Misión | Objetivo | Oro | XP |
|---|---|---|---|
| El tomo de maestría | Baja al piso 2: en una sala cercana a la entrada hay un tomo antiguo. Tráelo y léelo desde tu mochila (I) para dominar tu primera habilidad | 40 | 100 |
| Cazar en el piso 3 (I) | Mata 15 criaturas en el piso 3. Quiero ver cómo te desenvuelves | 150 | 600 |
| Tu segunda técnica | Alcanza el nivel 5 y vuelve conmigo: te enseñaré tu segunda técnica | 60 | 150 |
| Cazar en el piso 3 (II) | Mata 45 criaturas en el piso 3. Con eso estarás listo para los jefes del piso 4 | 300 | 1500 |
| La llave del piso 5 | Vence a los 3 jefes del piso 4: cada uno guarda un fragmento de la llave. Tráemelos | 160 | 600 |
| El corazón del Rift | Baja al piso 5 y vence al Corazón del Rift para calmar la Cripta | 250 | 600 |
| Los artesanos atrapados (I) | Rescata a 3 artesanos atrapados en los pisos 6 a 10 (ayudante de herrero, alquimista y refinador) | 200 | 500 |
| Los artesanos atrapados (II) | Rescata a los maestros de los pisos 11 a 15 (encantadora, herrero y armera) | 600 | 1500 |

## 9. Constantes generales

| Qué | Valor |
|---|---|
| Ritmo general (RITMO) | 1 |
| Velocidad del jugador | 120 |
| Esquiva | velocidad 520, dura 200 ms, recarga 1 s |
| Invulnerable tras recibir golpe | 800 ms |
| Volver al pueblo (T) | 4,5 s |
| Alcance de habilidades dirigidas | 400 px |
| Pisos de la Cripta | 15 |
| Mochila / bodega | 20 / 60 espacios |
