# Balance del juego

> **Archivo generado.** No lo edites a mano: cambia los datos en el código y corre `node tools/generar-balance.mjs` (desde la carpeta ARPG).
> Fuentes: `src/config.js`, `src/data/pisos.js`, `src/data/items.js`, `src/data/misiones.js`, `src/data/oficios.js` y la lógica de botín de `src/scenes/DungeonScene.js`.
> Para la idea general de nivel contra equipo, ver [balance-poder.md](balance-poder.md).

Índice: [1. Personajes](#1-personajes) · [2. Habilidades](#2-habilidades) · [3. Equipo](#3-equipo) · [4. Monstruos](#4-monstruos) · [5. Pisos](#5-pisos) · [6. Guardianes y jefes](#6-guardianes-y-jefes) · [7. Tabla de botín](#7-tabla-de-botín) · [8. Misiones](#8-misiones) · [9. Constantes generales](#9-constantes-generales)

## 1. Personajes

Valores base de cada clase. Fórmula: `base + sube × (nivel − 1)`; desde el nivel 20 cada nivel rinde la mitad (SOFT_NIVEL).
Daño: cada punto de ataque (guerrero, arquero) o inteligencia (mago) sobre el del nivel 1 suma **+4,5 %** de daño. Sin arma se pega al 70 %.
Defensa: reduce el daño recibido en `def / (def + 60)`.

| Clase | Vida | Ataque | Defensa | Intel. | Maná | Regen. maná/s | Daño escala con |
|---|---|---|---|---|---|---|---|
| Guerrero | 120 (+9) | 10 (+2,6) | 6 (+1,6) | 2 (+0,3) | Furia 0-100 | – | Ataque |
| Arquero | 70 (+6) | 10 (+2,8) | 3 (+0,7) | 3 (+0,6) | 60 (+10) | 1 | Ataque |
| Mago | 60 (+5) | 3 (+0,5) | 2 (+0,5) | 10 (+2,9) | 100 (+10) | 1,4 | Inteligencia |

Entre paréntesis: lo que sube por nivel. Valores calculados con la función real `statsOf` del juego (con el arma inicial equipada):

**Guerrero**

| Nivel | Vida | Ataque | Defensa | Intel. | Furia | Mult. de daño | Reducción de daño | XP para subir |
|---|---|---|---|---|---|---|---|---|
| 1 | 120 | 11 | 6 | 2 | 100 | ×1,04 | 9,1 % | 160 |
| 5 | 156 | 21 | 12 | 3 | 100 | ×1,5 | 16,7 % | 2899 |
| 10 | 201 | 34 | 20 | 4 | 100 | ×2,08 | 25 % | 10095 |
| 15 | 246 | 47 | 28 | 6 | 100 | ×2,67 | 31,8 % | 20945 |
| 20 | 291 | 60 | 36 | 7 | 100 | ×3,25 | 37,5 % | 35154 |
| 30 | 336 | 73 | 44 | 9 | 100 | ×3,83 | 42,3 % | 72935 |

**Arquero**

| Nivel | Vida | Ataque | Defensa | Intel. | Maná | Mult. de daño | Reducción de daño | XP para subir |
|---|---|---|---|---|---|---|---|---|
| 1 | 70 | 11 | 3 | 3 | 60 | ×1,04 | 4,8 % | 160 |
| 5 | 94 | 22 | 5 | 5 | 100 | ×1,54 | 7,7 % | 2899 |
| 10 | 124 | 36 | 9 | 8 | 150 | ×2,17 | 13 % | 10095 |
| 15 | 154 | 50 | 12 | 11 | 200 | ×2,8 | 16,7 % | 20945 |
| 20 | 184 | 64 | 16 | 14 | 250 | ×3,43 | 21,1 % | 35154 |
| 30 | 214 | 78 | 19 | 17 | 300 | ×4,06 | 24,1 % | 72935 |

**Mago**

| Nivel | Vida | Ataque | Defensa | Intel. | Maná | Mult. de daño | Reducción de daño | XP para subir |
|---|---|---|---|---|---|---|---|---|
| 1 | 60 | 3 | 2 | 11 | 100 | ×1,04 | 3,2 % | 160 |
| 5 | 80 | 5 | 4 | 22 | 157 | ×1,54 | 6,3 % | 2899 |
| 10 | 105 | 7 | 6 | 37 | 229 | ×2,21 | 9,1 % | 10095 |
| 15 | 130 | 10 | 9 | 51 | 300 | ×2,84 | 13 % | 20945 |
| 20 | 155 | 12 | 11 | 66 | 373 | ×3,52 | 15,5 % | 35154 |
| 30 | 180 | 15 | 14 | 80 | 444 | ×4,15 | 18,9 % | 72935 |

XP para subir de nivel: `160 × nivel^1,8`.

Regeneración de vida: en la cripta 1,2/s o el 2 % de la vida máxima por segundo (lo mayor), solo sin enemigos alertados; en el pueblo 3/s; en la plaza protegida 16/s.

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
| Espada de la guardia | Guerrero | Ataque +5, Vida +10 |
| Arco de la guardia | Arquero | Ataque +5, Vida +6 |
| Bastón de la guardia | Mago | Intel. +5, Vida +6, Maná +14 |
| Casco de la cripta | Todas | Vida +8, Defensa +2 |
| Armadura de la cripta | Todas | Vida +20, Defensa +4 |
| Perneras de la cripta | Todas | Vida +12, Defensa +3 |

### Equipo de los pisos 2 a 5 (lo sueltan guardianes y jefes)

| Piso | Objeto | Clase | Bonos |
|---|---|---|---|
| Piso 2 | Espada templada | Guerrero | Vida +14, Ataque +7 |
| Piso 2 | Arco templado | Arquero | Vida +14, Ataque +7 |
| Piso 2 | Bastón templado | Mago | Vida +14, Intel. +7, Maná +25 |
| Piso 2 | Casco reforzado | Todas | Vida +14, Defensa +4, Ataque +1, Intel. +1 |
| Piso 2 | Armadura reforzada | Todas | Vida +36, Defensa +7, Ataque +1, Intel. +1, Maná +11 |
| Piso 2 | Perneras reforzadas | Todas | Vida +22, Defensa +5, Ataque +1, Intel. +1 |
| Piso 3 | Espada de la cripta | Guerrero | Vida +22, Ataque +9 |
| Piso 3 | Arco de la cripta | Arquero | Vida +22, Ataque +9 |
| Piso 3 | Bastón de la cripta | Mago | Vida +22, Intel. +9, Maná +38 |
| Piso 3 | Casco de hierro negro | Todas | Vida +22, Defensa +5, Ataque +1, Intel. +1 |
| Piso 3 | Armadura de hierro negro | Todas | Vida +54, Defensa +11, Ataque +2, Intel. +2, Maná +16 |
| Piso 3 | Perneras de hierro negro | Todas | Vida +32, Defensa +8, Ataque +1, Intel. +1 |
| Piso 4 | Espada del guardián | Guerrero | Vida +30, Ataque +12 |
| Piso 4 | Arco del guardián | Arquero | Vida +30, Ataque +12 |
| Piso 4 | Bastón del guardián | Mago | Vida +30, Intel. +12, Maná +52 |
| Piso 4 | Casco del guardián | Todas | Vida +30, Defensa +7, Ataque +2, Intel. +2 |
| Piso 4 | Armadura del guardián | Todas | Vida +74, Defensa +15, Ataque +4, Intel. +4, Maná +22 |
| Piso 4 | Perneras del guardián | Todas | Vida +44, Defensa +11, Ataque +2, Intel. +2 |
| Piso 5 | Espada del Rift | Guerrero | Vida +37, Ataque +15 |
| Piso 5 | Arco del Rift | Arquero | Vida +37, Ataque +15 |
| Piso 5 | Bastón del Rift | Mago | Vida +37, Intel. +15, Maná +64 |
| Piso 5 | Casco del Rift | Todas | Vida +37, Defensa +9, Ataque +2, Intel. +2 |
| Piso 5 | Armadura del Rift | Todas | Vida +92, Defensa +18, Ataque +5, Intel. +5, Maná +28 |
| Piso 5 | Perneras del Rift | Todas | Vida +55, Defensa +14, Ataque +2, Intel. +2 |

Casco, armadura y perneras de los pisos 2-5 sirven a todas las clases (dan ataque e inteligencia; cada clase usa el que le corresponde).

### Equipo fabricado (artesanos del pueblo)

| Objeto | Clase | Bonos |
|---|---|---|
| Yelmo de hierro I | Guerrero | Defensa +2, Vida +5, Ataque +4 |
| Coraza de hierro I | Guerrero | Defensa +4, Vida +12, Ataque +8 |
| Grebas de hierro I | Guerrero | Defensa +3, Vida +8, Ataque +4 |
| Espada de acero I | Guerrero | Vida +6, Ataque +18 |
| Yelmo de hierro II | Guerrero | Defensa +5, Vida +10, Ataque +15 |
| Coraza de hierro II | Guerrero | Defensa +9, Vida +23, Ataque +30 |
| Grebas de hierro II | Guerrero | Defensa +7, Vida +15, Ataque +15 |
| Espada maestra II | Guerrero | Vida +11, Ataque +36 |
| Capucha de cuero I | Arquero | Defensa +2, Vida +5, Ataque +4 |
| Jubón de cuero I | Arquero | Defensa +4, Vida +12, Ataque +8 |
| Polainas de cuero I | Arquero | Defensa +3, Vida +8, Ataque +4 |
| Arco de acero I | Arquero | Vida +6, Ataque +18 |
| Capucha de cuero II | Arquero | Defensa +5, Vida +10, Ataque +15 |
| Jubón de cuero II | Arquero | Defensa +9, Vida +23, Ataque +30 |
| Polainas de cuero II | Arquero | Defensa +7, Vida +15, Ataque +15 |
| Arco maestra II | Arquero | Vida +11, Ataque +36 |
| Capelo de tela I | Mago | Defensa +2, Vida +5, Intel. +4, Maná +4 |
| Túnica de tela I | Mago | Defensa +4, Vida +12, Intel. +8, Maná +8 |
| Calzas de tela I | Mago | Defensa +3, Vida +8, Intel. +4, Maná +4 |
| Bastón de acero I | Mago | Vida +6, Intel. +18, Maná +12 |
| Capelo de tela II | Mago | Defensa +5, Vida +10, Intel. +15, Maná +8 |
| Túnica de tela II | Mago | Defensa +9, Vida +23, Intel. +30, Maná +15 |
| Calzas de tela II | Mago | Defensa +7, Vida +15, Intel. +15, Maná +8 |
| Bastón maestra II | Mago | Vida +11, Intel. +36, Maná +23 |

Runas (por runa puesta): Arma Ataque +2, Intel. +2; Casco Defensa +1; Armadura Defensa +2, Vida +6; Perneras Defensa +1, Vida +4 (en el arma: ataque para guerrero/arquero, inteligencia para el mago).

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

| Piso | Vida × | Daño × | XP × | Monstruos comunes | Jefes | Cofre |
|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | Soldado, Arquero enemigo | 4 | arma |
| 2 | 1,3 | 1,2 | 1,15 | Zombi, Arquero enemigo | 3 | oro |
| 3 | 1,6 | 1,4 | 1,3 | Orco enmascarado, Chamán orco | 3 | oro |
| 4 | 1,8 | 1,6 | 1,5 | Orco enmascarado, Chamán orco | 3 | oro |
| 5 | 2,1 | 1,8 | 1,8 | Orco enmascarado, Chamán orco | 4 | oro |
| 6 | 2,38 | 1,92 | 2,15 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 7 | 2,66 | 2,04 | 2,5 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 8 | 2,94 | 2,16 | 2,85 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 9 | 3,22 | 2,28 | 3,2 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 10 | 3,5 | 2,4 | 3,55 | Soldado, Zombi, Arquero enemigo | 6 | esencia |
| 11 | 3,78 | 2,52 | 3,9 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 12 | 4,06 | 2,64 | 4,25 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 13 | 4,34 | 2,76 | 4,6 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 14 | 4,62 | 2,88 | 4,95 | Soldado, Zombi, Arquero enemigo | 5 | materiales |
| 15 | 4,9 | 3 | 5,3 | Soldado, Zombi, Arquero enemigo | 6 | esencia |

Monstruos comunes por piso (ya multiplicados):

| Piso | Monstruo | Vida | Daño | XP |
|---|---|---|---|---|
| 1 | Soldado | 180 | 15 | 12 |
| 1 | Arquero enemigo | 75 | 12 | 18 |
| 2 | Zombi | 312 | 20 | 21 |
| 2 | Arquero enemigo | 98 | 14 | 21 |
| 3 | Orco enmascarado | 368 | 25 | 29 |
| 3 | Chamán orco | 136 | 20 | 34 |
| 4 | Orco enmascarado | 414 | 29 | 33 |
| 4 | Chamán orco | 153 | 22 | 39 |
| 5 | Orco enmascarado | 483 | 32 | 40 |
| 5 | Chamán orco | 179 | 25 | 47 |
| 6 | Soldado | 428 | 29 | 26 |
| 6 | Zombi | 571 | 33 | 39 |
| 6 | Arquero enemigo | 179 | 23 | 39 |
| 7 | Soldado | 479 | 31 | 30 |
| 7 | Zombi | 638 | 35 | 45 |
| 7 | Arquero enemigo | 200 | 24 | 45 |
| 8 | Soldado | 529 | 32 | 34 |
| 8 | Zombi | 706 | 37 | 51 |
| 8 | Arquero enemigo | 221 | 26 | 51 |
| 9 | Soldado | 580 | 34 | 38 |
| 9 | Zombi | 773 | 39 | 58 |
| 9 | Arquero enemigo | 242 | 27 | 58 |
| 10 | Soldado | 630 | 36 | 43 |
| 10 | Zombi | 840 | 41 | 64 |
| 10 | Arquero enemigo | 263 | 29 | 64 |
| 11 | Soldado | 680 | 38 | 47 |
| 11 | Zombi | 907 | 43 | 70 |
| 11 | Arquero enemigo | 284 | 30 | 70 |
| 12 | Soldado | 731 | 40 | 51 |
| 12 | Zombi | 974 | 45 | 77 |
| 12 | Arquero enemigo | 304 | 32 | 77 |
| 13 | Soldado | 781 | 41 | 55 |
| 13 | Zombi | 1042 | 47 | 83 |
| 13 | Arquero enemigo | 326 | 33 | 83 |
| 14 | Soldado | 832 | 43 | 59 |
| 14 | Zombi | 1109 | 49 | 89 |
| 14 | Arquero enemigo | 347 | 35 | 89 |
| 15 | Soldado | 882 | 45 | 64 |
| 15 | Zombi | 1176 | 51 | 95 |
| 15 | Arquero enemigo | 368 | 36 | 95 |

Cofre: `arma` = arma de la guardia de tu clase (piso 1, una vez); `oro` = 25 + 15 × (piso − 1) monedas; `materiales`/`esencia` (piso 5+) = 30 + 8 × piso monedas y 2-4 de cada material crudo (+3 Esencia del Rift en el cofre `esencia`).

El Rift se limpia por tramos (supremo del piso 5 → pisos 1-5; del 10 → 6-10; del 15 → 11-15). Con su tramo calmado, cada piso cambia de habitantes (cada aparición elige uno al azar): piso 1: Duende, Orco enmascarado, Arquero orco, Chamán orco; piso 2: Duende, Orco enmascarado, Arquero orco, Chamán orco; piso 3: Orco enmascarado, Orco bruto, Duende, Chamán orco, Arquero orco; piso 4: Orco enmascarado, Orco bruto, Duende, Chamán orco, Arquero orco; piso 5: Orco bruto, Orco enmascarado, Chamán orco, Arquero orco; piso 6: Orco enmascarado, Orco bruto, Chamán orco, Arquero orco; piso 7: Orco enmascarado, Orco bruto, Chamán orco, Arquero orco; piso 8: Duende, Orco bruto, Chamán orco, Arquero orco; piso 9: Duende, Orco bruto, Chamán orco, Arquero orco; piso 10: Duende, Orco bruto, Chamán orco, Arquero orco; piso 11: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 12: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 13: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 14: Orco enmascarado, Orco bruto, Diablillo, Arquero orco; piso 15: Orco enmascarado, Orco bruto, Diablillo, Arquero orco.

Monstruos nuevos del Rift calmado (sin multiplicar): Orco bruto (vida 290, daño 24, XP 28); Arquero orco (vida 90, daño 14, XP 24).

Jefes con el Rift calmado (mismo tipo, vida y ataques; otro aspecto, y los que invocan llaman duendes): Jefe → Caudillo orco; Guardián de la armadura → Guardián de la armadura; Guardián de las perneras → Guardián de las perneras; Centinela de hueso → Bruto enmascarado; Tirador de hueso → Tirador orco; Coloso putrefacto → Ogro de la ciénaga; Centinela de la llave → Centinela de la llave; Nigromante de la llave → Brujo de la llave; Guardián espectral → Guardián minotauro; Corazón del Rift → Corazón del Rift; Tirano del abismo → Tirano del abismo; Soberano del Rift → Soberano del Rift; Capitán enmascarado → Capitán enmascarado; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Ogro de guerra → Ogro de guerra; Cazador de sombra → Cazador de sombra; Nigromante → Chamán de guerra; Minotauro → Minotauro; Tirador de hueso → Tirador orco; Brujo orco → Brujo orco; Gran duende → Gran duende; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Verdugo orco → Verdugo orco; Cazador de sombra → Cazador de sombra; Nigromante → Chamán de guerra; Capitán enmascarado → Capitán enmascarado; Tirador de hueso → Tirador orco; Brujo orco → Brujo orco; Ogro de guerra → Ogro de guerra; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Minotauro → Minotauro; Cazador de sombra → Cazador de sombra; Nigromante → Chamán de guerra; Gran duende → Gran duende; Tirador de hueso → Tirador orco; Brujo orco → Brujo orco; Verdugo orco → Verdugo orco; Rastreador orco → Rastreador orco; Brujo de ceniza → Brujo de ceniza; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco; Carcelero de hueso → Carcelero orco; Centinela de hueso → Centinela orco; Vigía de hueso → Vigía orco; Acólito del Rift → Acólito orco.

## 6. Guardianes y jefes

Cada piso tiene un jefe de cada tipo (guerrero, arquero, mago); los pisos 5, 10 y 15 suman un supremo. Desde el piso 6 hay además dos sub jefes en salas propias (en los pisos con artesano atrapado, uno es su carcelero y está en su sala). Arqueros y magos guardan distancia y disparan entre habilidades. Bajar es libre salvo del 4 al 5 (llave) y en los pisos de supremo (hay que vencerlo).

Vida y daño **ya multiplicados por el piso**. Con menos de la mitad de vida los jefes se enfurecen y suman la Nova. Aturdimientos y ralentizaciones les afectan a la mitad. Un jefe vencido vuelve a los 300 s (reloj real).

| Piso | Nombre | Rango | Vida | Ataques (daño) | XP | Oro |
|---|---|---|---|---|---|---|
| 1 | Guardián del casco | Guardián · guerrero | 330 | Golpe 25; Embestida 25 | 70 | 25-40 |
| 1 | Guardián de la armadura | Guardián · mago | 290 | Orbe 14 × 1; Teletransporte (sin daño) | 70 | 25-40 |
| 1 | Guardián de las perneras | Guardián · arquero | 270 | Abanico de proyectiles 12; Tiro cargado 22 | 70 | 25-40 |
| 1 | Jefe | Jefe · guerrero | 700 | Golpe 25; Embestida 25; Cadenas (arrastra y aturde) 12 | 150 | 25-40 |
| 2 | Centinela de hueso | Guardián · guerrero | 520 | Golpe 30; Embestida 30 | 115 | 25-40 |
| 2 | Tirador de hueso | Guardián · arquero | 442 | Abanico de proyectiles 14; Lluvia de flechas 19 × 4; Tiro cargado 36 | 115 | 25-40 |
| 2 | Coloso putrefacto | Jefe · mago | 1690 | Golpe 41; Escupitajo 14 × 5; Invoca 2 × Zombi siervo; Nova (anillo) 16 × 10 | 173 | 25-40 |
| 3 | Chamán mayor | Guardián · mago | 592 | Orbe 25 × 1; Nova (anillo) 14 × 10; Teletransporte (sin daño) | 182 | 25-40 |
| 3 | Cazador orco | Guardián · arquero | 608 | Abanico de proyectiles 17; Lluvia de flechas 22 × 4; Tiro cargado 42 | 182 | 25-40 |
| 3 | Ogro de la cripta | Jefe · guerrero | 1440 | Golpe 42; Embestida 35; Pisotón (anillo) 20 × 10 | 195 | 25-40 |
| 4 | Centinela de la llave | Jefe · guerrero | 1296 | Golpe 40; Embestida 40; Pisotón (anillo) 22 × 10 | 240 | 25-40 |
| 4 | Nigromante de la llave | Jefe · mago | 1116 | Orbe 29 × 1; Nova (anillo) 16 × 10; Teletransporte (sin daño); Invoca 2 × Zombi menor | 240 | 25-40 |
| 4 | Tirador de la llave | Jefe · arquero | 1080 | Abanico de proyectiles 19; Lluvia de flechas 26 × 4; Tiro cargado 48 | 240 | 25-40 |
| 5 | Guardián espectral | Guardián · guerrero | 1365 | Golpe 45; Embestida 45; Pisotón (anillo) 25 × 10 | 360 | 30-50 |
| 5 | Guardián de ceniza | Guardián · mago | 1176 | Orbe 32 × 2; Nova (anillo) 18 × 10; Teletransporte (sin daño) | 360 | 30-50 |
| 5 | Guardián de sombra | Guardián · arquero | 1134 | Abanico de proyectiles 22; Lluvia de flechas 29 × 4; Tiro cargado 54 | 360 | 30-50 |
| 5 | Corazón del Rift | Jefe · supremo | 3570 | Golpe 61; Embestida 54; Pisotón (anillo) 25 × 10; Lluvia de flechas 29 × 4; Orbe 32 × 1; Nova (anillo) 23 × 12; Invoca 2 × Zombi menor; Teletransporte (sin daño) | 900 | 60-90 |
| 6 | Carcelero de hueso | Sub jefe (carcelero) · guerrero | 1285 | Golpe 48; Embestida 48; Pisotón (anillo) 27 × 10 | 409 | 25-40 |
| 6 | Vigía de hueso | Sub jefe · arquero | 1047 | Abanico de proyectiles 23; Lluvia de flechas 31 × 4; Tiro cargado 58 | 409 | 25-40 |
| 6 | Rastreador orco | Guardián · arquero | 1523 | Abanico de proyectiles 23; Lluvia de flechas 31 × 4; Tiro cargado 58 | 645 | 25-40 |
| 6 | Brujo de ceniza | Guardián · mago | 1476 | Orbe 35 × 1; Nova (anillo) 19 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 645 | 25-40 |
| 6 | Capitán enmascarado | Jefe · guerrero | 1809 | Golpe 48; Embestida 48; Pisotón (anillo) 27 × 10; Abanico de proyectiles 23 | 645 | 25-40 |
| 7 | Centinela de hueso | Sub jefe · guerrero | 1383 | Golpe 51; Embestida 51; Abanico de proyectiles 24 | 513 | 25-40 |
| 7 | Acólito del Rift | Sub jefe · mago | 1144 | Orbe 37 × 1; Nova (anillo) 20 × 10; Teletransporte (sin daño) | 513 | 25-40 |
| 7 | Ogro de guerra | Guardián · guerrero | 2022 | Golpe 51; Embestida 51; Pisotón (anillo) 29 × 10; Abanico de proyectiles 24 | 813 | 25-40 |
| 7 | Nigromante | Guardián · mago | 1649 | Orbe 37 × 1; Nova (anillo) 20 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 813 | 25-40 |
| 7 | Cazador de sombra | Jefe · arquero | 1702 | Abanico de proyectiles 24; Lluvia de flechas 33 × 4; Tiro cargado 61 | 813 | 25-40 |
| 8 | Carcelero de hueso | Sub jefe (carcelero) · guerrero | 1588 | Golpe 54; Embestida 54; Pisotón (anillo) 30 × 10 | 627 | 25-40 |
| 8 | Centinela de hueso | Sub jefe · guerrero | 1529 | Golpe 54; Embestida 54; Abanico de proyectiles 26 | 627 | 25-40 |
| 8 | Minotauro | Guardián · guerrero | 2234 | Golpe 54; Embestida 54; Pisotón (anillo) 30 × 10; Abanico de proyectiles 26 | 998 | 25-40 |
| 8 | Tirador de hueso | Guardián · arquero | 1882 | Abanico de proyectiles 26; Lluvia de flechas 35 × 4; Tiro cargado 65 | 998 | 25-40 |
| 8 | Brujo orco | Jefe · mago | 1823 | Orbe 39 × 1; Nova (anillo) 22 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 998 | 25-40 |
| 9 | Vigía de hueso | Sub jefe · arquero | 1417 | Abanico de proyectiles 27; Lluvia de flechas 36 × 4; Tiro cargado 68 | 752 | 25-40 |
| 9 | Acólito del Rift | Sub jefe · mago | 1385 | Orbe 41 × 1; Nova (anillo) 23 × 10; Teletransporte (sin daño) | 752 | 25-40 |
| 9 | Rastreador orco | Guardián · arquero | 2061 | Abanico de proyectiles 27; Lluvia de flechas 36 × 4; Tiro cargado 68 | 1200 | 25-40 |
| 9 | Brujo de ceniza | Guardián · mago | 1996 | Orbe 41 × 1; Nova (anillo) 23 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 1200 | 25-40 |
| 9 | Gran duende | Jefe · guerrero | 2447 | Golpe 57; Embestida 57; Pisotón (anillo) 32 × 10; Abanico de proyectiles 27 | 1200 | 25-40 |
| 10 | Carcelero de hueso | Sub jefe (carcelero) · guerrero | 1890 | Golpe 60; Embestida 60; Pisotón (anillo) 34 × 10 | 888 | 25-40 |
| 10 | Centinela de hueso | Sub jefe · guerrero | 1820 | Golpe 60; Embestida 60; Abanico de proyectiles 29 | 888 | 25-40 |
| 10 | Verdugo orco | Guardián · guerrero | 2660 | Golpe 60; Embestida 60; Pisotón (anillo) 34 × 10; Abanico de proyectiles 29 | 1420 | 25-40 |
| 10 | Nigromante | Guardián · mago | 2170 | Orbe 43 × 1; Nova (anillo) 24 × 10; Teletransporte (sin daño); Invoca 2 × Zombi siervo | 1420 | 25-40 |
| 10 | Cazador de sombra | Guardián · arquero | 2240 | Abanico de proyectiles 29; Lluvia de flechas 38 × 4; Tiro cargado 72 | 1420 | 25-40 |
| 10 | Tirano del abismo | Jefe · supremo | 7000 | Golpe 86; Embestida 60; Pisotón (anillo) 34 × 10; Lluvia de flechas 38 × 4; Orbe 43 × 1; Nova (anillo) 24 × 10; Invoca 2 × Zombi siervo; Teletransporte (sin daño) | 3195 | 90-130 |
| 11 | Carcelero de hueso | Sub jefe (carcelero) · guerrero | 2041 | Golpe 63; Embestida 63; Pisotón (anillo) 35 × 10 | 1034 | 25-40 |
| 11 | Centinela de hueso | Sub jefe · guerrero | 1966 | Golpe 63; Embestida 63; Abanico de proyectiles 30 | 1034 | 25-40 |
| 11 | Capitán enmascarado | Guardián · guerrero | 2873 | Golpe 63; Embestida 63; Pisotón (anillo) 35 × 10; Abanico de proyectiles 30 | 1658 | 25-40 |
| 11 | Tirador de hueso | Guardián · arquero | 2419 | Abanico de proyectiles 30; Lluvia de flechas 40 × 4; Tiro cargado 76 | 1658 | 25-40 |
| 11 | Brujo orco | Jefe · mago | 2344 | Orbe 45 × 1; Nova (anillo) 25 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 1658 | 25-40 |
| 12 | Vigía de hueso | Sub jefe · arquero | 1786 | Abanico de proyectiles 32; Lluvia de flechas 42 × 4; Tiro cargado 79 | 1190 | 25-40 |
| 12 | Acólito del Rift | Sub jefe · mago | 1746 | Orbe 48 × 1; Nova (anillo) 26 × 10; Teletransporte (sin daño) | 1190 | 25-40 |
| 12 | Rastreador orco | Guardián · arquero | 2598 | Abanico de proyectiles 32; Lluvia de flechas 42 × 4; Tiro cargado 79 | 1913 | 25-40 |
| 12 | Brujo de ceniza | Guardián · mago | 2517 | Orbe 48 × 1; Nova (anillo) 26 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 1913 | 25-40 |
| 12 | Ogro de guerra | Jefe · guerrero | 3086 | Golpe 66; Embestida 66; Pisotón (anillo) 37 × 10; Abanico de proyectiles 32 | 1913 | 25-40 |
| 13 | Carcelero de hueso | Sub jefe (carcelero) · guerrero | 2344 | Golpe 69; Embestida 69; Pisotón (anillo) 39 × 10 | 1357 | 25-40 |
| 13 | Centinela de hueso | Sub jefe · guerrero | 2257 | Golpe 69; Embestida 69; Abanico de proyectiles 33 | 1357 | 25-40 |
| 13 | Minotauro | Guardián · guerrero | 3298 | Golpe 69; Embestida 69; Pisotón (anillo) 39 × 10; Abanico de proyectiles 33 | 2185 | 25-40 |
| 13 | Nigromante | Guardián · mago | 2691 | Orbe 50 × 1; Nova (anillo) 28 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 2185 | 25-40 |
| 13 | Cazador de sombra | Jefe · arquero | 2778 | Abanico de proyectiles 33; Lluvia de flechas 44 × 4; Tiro cargado 83 | 2185 | 25-40 |
| 14 | Centinela de hueso | Sub jefe · guerrero | 2402 | Golpe 72; Embestida 72; Abanico de proyectiles 35 | 1535 | 25-40 |
| 14 | Vigía de hueso | Sub jefe · arquero | 2033 | Abanico de proyectiles 35; Lluvia de flechas 46 × 4; Tiro cargado 86 | 1535 | 25-40 |
| 14 | Gran duende | Guardián · guerrero | 3511 | Golpe 72; Embestida 72; Pisotón (anillo) 40 × 10; Abanico de proyectiles 35 | 2475 | 25-40 |
| 14 | Tirador de hueso | Guardián · arquero | 2957 | Abanico de proyectiles 35; Lluvia de flechas 46 × 4; Tiro cargado 86 | 2475 | 25-40 |
| 14 | Brujo orco | Jefe · mago | 2864 | Orbe 52 × 1; Nova (anillo) 29 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 2475 | 25-40 |
| 15 | Carcelero de hueso | Sub jefe (carcelero) · guerrero | 2646 | Golpe 75; Embestida 75; Pisotón (anillo) 42 × 10 | 1723 | 25-40 |
| 15 | Vigía de hueso | Sub jefe · arquero | 2156 | Abanico de proyectiles 36; Lluvia de flechas 48 × 4; Tiro cargado 90 | 1723 | 25-40 |
| 15 | Rastreador orco | Guardián · arquero | 3136 | Abanico de proyectiles 36; Lluvia de flechas 48 × 4; Tiro cargado 90 | 2783 | 25-40 |
| 15 | Brujo de ceniza | Guardián · mago | 3038 | Orbe 54 × 1; Nova (anillo) 30 × 10; Teletransporte (sin daño); Invoca 2 × Zombi | 2783 | 25-40 |
| 15 | Verdugo orco | Guardián · guerrero | 3724 | Golpe 75; Embestida 75; Pisotón (anillo) 42 × 10; Abanico de proyectiles 36 | 2783 | 25-40 |
| 15 | Soberano del Rift | Jefe · supremo | 11760 | Golpe 120; Embestida 75; Pisotón (anillo) 42 × 10; Lluvia de flechas 48 × 4; Orbe 54 × 1; Nova (anillo) 30 × 10; Invoca 2 × Zombi; Teletransporte (sin daño) | 7420 | 120-180 |

## 7. Tabla de botín

### Equipo que sueltan guardianes y jefes (pisos 2-5)

El arma es de una clase al azar, pero la clase **afín al jefe** (su `tema`) pesa 1.5 veces más: 42,9 % su clase y 28,6 % cada una de las otras; sin afinidad, 33 % cada una. Un 0 % = ese piso no suelta equipo.
Si suelta equipo: 40 % arma, 60 % pieza (casco, armadura o perneras, 20 % cada una).

| Piso | Quién | Suelta equipo | Arma | Casco | Armadura | Perneras |
|---|---|---|---|---|---|---|
| 2 | Guardián | 0 % | 0 % | 0 % | 0 % | 0 % |
| 2 | Jefe | 0 % | 0 % | 0 % | 0 % | 0 % |
| 3 | Guardián | 15 % | 6 % | 3 % | 3 % | 3 % |
| 3 | Jefe | 20 % | 8 % | 4 % | 4 % | 4 % |
| 4 | Guardián | 25 % | 10 % | 5 % | 5 % | 5 % |
| 4 | Jefe | 30 % | 12 % | 6 % | 6 % | 6 % |
| 5 | Guardián | 30 % | 12 % | 6 % | 6 % | 6 % |
| 5 | Jefe | 35 % | 14 % | 7 % | 7 % | 7 % |

Afinidad de cada jefe: piso 2: Centinela de hueso → guerrero, Tirador de hueso → arquero, Coloso putrefacto → mago; piso 3: Chamán mayor → mago, Cazador orco → arquero, Ogro de la cripta → guerrero; piso 4: Centinela de la llave → guerrero, Nigromante de la llave → mago, Tirador de la llave → arquero; piso 5: Guardián espectral → guerrero, Guardián de ceniza → mago, Guardián de sombra → arquero, Corazón del Rift → ninguna.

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
- Curan 40 de vida / 50 de maná (+12 por nivel de afinidad con la alquimista rescatada). Precio en la tienda: vida 28, maná 34 monedas.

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
