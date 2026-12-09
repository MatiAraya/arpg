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

Todas las clases consiguen sus habilidades igual: la **1.ª** con el libro del alcalde (al 50 % de poder) y el tomo de maestría del piso 2 (100 %); la **2.ª** con el maestro al nivel 5. Al nivel 5 se elige un **refuerzo** para una habilidad: −25 % de recarga y +30 % de poder (y más costo de maná).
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

Reaparición: las criaturas vuelven a los 240 s si estás a más de 700 px. "Golpe cada" en cuerpo a cuerpo = aviso + recuperación.

## 5. Pisos

| Piso | Vida × | Daño × | XP × | Monstruos comunes | Jefes | Cofre |
|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | Soldado, Arquero enemigo | 4 | arma |
| 2 | 1,3 | 1,2 | 1,15 | Zombi, Arquero enemigo | 3 | oro |
| 3 | 1,6 | 1,4 | 1,3 | Orco enmascarado, Chamán orco | 3 | oro |
| 4 | 1,8 | 1,6 | 1,5 | Orco enmascarado, Chamán orco | 3 | oro |
| 5 | 2,1 | 1,8 | 1,8 | Orco enmascarado, Chamán orco | 4 | oro |
| 6 | 2,38 | 1,92 | 2,15 | Orco enmascarado, Chamán orco | 1 | materiales |
| 7 | 2,66 | 2,04 | 2,5 | Orco enmascarado, Chamán orco | 1 | materiales |
| 8 | 2,94 | 2,16 | 2,85 | Duende, Chamán orco | 1 | materiales |
| 9 | 3,22 | 2,28 | 3,2 | Duende, Chamán orco | 1 | materiales |
| 10 | 3,5 | 2,4 | 3,55 | Duende, Chamán orco | 1 | esencia |
| 11 | 3,78 | 2,52 | 3,9 | Orco enmascarado, Diablillo | 1 | materiales |
| 12 | 4,06 | 2,64 | 4,25 | Orco enmascarado, Diablillo | 1 | materiales |
| 13 | 4,34 | 2,76 | 4,6 | Orco enmascarado, Diablillo | 1 | materiales |
| 14 | 4,62 | 2,88 | 4,95 | Orco enmascarado, Diablillo | 1 | materiales |
| 15 | 4,9 | 3 | 5,3 | Orco enmascarado, Diablillo | 1 | esencia |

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
| 6 | Orco enmascarado | 547 | 35 | 47 |
| 6 | Chamán orco | 202 | 27 | 56 |
| 7 | Orco enmascarado | 612 | 37 | 55 |
| 7 | Chamán orco | 226 | 29 | 65 |
| 8 | Duende | 470 | 35 | 68 |
| 8 | Chamán orco | 250 | 30 | 74 |
| 9 | Duende | 515 | 36 | 77 |
| 9 | Chamán orco | 274 | 32 | 83 |
| 10 | Duende | 560 | 38 | 85 |
| 10 | Chamán orco | 298 | 34 | 92 |
| 11 | Orco enmascarado | 869 | 45 | 86 |
| 11 | Diablillo | 378 | 40 | 117 |
| 12 | Orco enmascarado | 934 | 48 | 94 |
| 12 | Diablillo | 406 | 42 | 128 |
| 13 | Orco enmascarado | 998 | 50 | 101 |
| 13 | Diablillo | 434 | 44 | 138 |
| 14 | Orco enmascarado | 1063 | 52 | 109 |
| 14 | Diablillo | 462 | 46 | 149 |
| 15 | Orco enmascarado | 1127 | 54 | 117 |
| 15 | Diablillo | 490 | 48 | 159 |

Cofre: `arma` = arma de la guardia de tu clase (piso 1, una vez); `oro` = 25 + 15 × (piso − 1) monedas; `materiales`/`esencia` (piso 5+) = 30 + 8 × piso monedas y 2-4 de cada material crudo (+3 Esencia del Rift en el cofre `esencia`).

Con el Rift calmado (tras vencer el piso 5), los pisos 1-5 cambian de habitantes: piso 1: Duende y Chamán orco; piso 2: Duende y Chamán orco; piso 3: Orco enmascarado y Chamán orco; piso 4: Orco enmascarado y Chamán orco; piso 5: Orco enmascarado y Chamán orco.

## 6. Guardianes y jefes

Vida y daño **ya multiplicados por el piso**. Con menos de la mitad de vida los jefes se enfurecen y suman la Nova. Aturdimientos y ralentizaciones les afectan a la mitad. Un jefe vencido vuelve a los 300 s (reloj real).

| Piso | Nombre | Rango | Vida | Ataques (daño) | XP | Oro |
|---|---|---|---|---|---|---|
| 1 | Guardián del casco | Guardián | 330 | Golpe 25; Embestida 25 | 70 | 25-40 |
| 1 | Guardián de la armadura | Guardián | 360 | Golpe 25; Escupitajo 9 × 5 | 70 | 25-40 |
| 1 | Guardián de las perneras | Guardián | 300 | Abanico de proyectiles 12; Embestida 25 | 70 | 25-40 |
| 1 | Jefe | Jefe | 700 | Golpe 25; Embestida 25; Cadenas (arrastra y aturde) 12 | 150 | 25-40 |
| 2 | Centinela de hueso | Guardián | 520 | Golpe 30; Embestida 30 | 115 | 25-40 |
| 2 | Demonio guardián | Guardián | 494 | Abanico de proyectiles 14; Embestida 30 | 115 | 25-40 |
| 2 | Coloso putrefacto | Jefe | 1690 | Golpe 41; Escupitajo 14 × 5; Invoca 2 × Zombi siervo; Nova (anillo) 16 × 10 | 173 | 25-40 |
| 3 | Coloso menor | Guardián | 672 | Golpe 35; Escupitajo 13 × 5 | 182 | 25-40 |
| 3 | Capataz orco | Guardián | 704 | Golpe 35; Embestida 35; Pisotón (anillo) 20 × 10 | 182 | 25-40 |
| 3 | Ogro de la cripta | Jefe | 1440 | Golpe 42; Embestida 35; Pisotón (anillo) 20 × 10 | 195 | 25-40 |
| 4 | Centinela de hueso | Jefe | 1296 | Golpe 40; Embestida 40 | 240 | 25-40 |
| 4 | Coloso menor | Jefe | 1260 | Golpe 40; Escupitajo 14 × 5 | 240 | 25-40 |
| 4 | Demonio guardián | Jefe | 1116 | Abanico de proyectiles 19; Embestida 40; Nova (anillo) 16 × 10 | 240 | 25-40 |
| 5 | Guardián espectral | Guardián | 1365 | Golpe 45; Embestida 45; Abanico de proyectiles 22 | 360 | 30-50 |
| 5 | Guardián de ceniza | Guardián | 1365 | Golpe 45; Escupitajo 16 × 5; Pisotón (anillo) 25 × 10 | 360 | 30-50 |
| 5 | Guardián de sombra | Guardián | 1176 | Abanico de proyectiles 22; Embestida 45; Nova (anillo) 18 × 10 | 360 | 30-50 |
| 5 | Corazón del Rift | Jefe | 3150 | Golpe 61; Embestida 54; Abanico de proyectiles 27; Nova (anillo) 23 × 12; Pisotón (anillo) 25 × 10; Invoca 2 × Zombi menor | 900 | 60-90 |
| 6 | Guardián del piso 6 | Jefe | 3094 | Golpe 65; Escupitajo 23 × 5; Nova (anillo) 25 × 10 | 323 | 25-40 |
| 7 | Guardián del piso 7 | Jefe | 1915 | Golpe 51; Embestida 51; Pisotón (anillo) 29 × 10 | 400 | 25-40 |
| 8 | Guardián del piso 8 | Jefe | 2058 | Golpe 54; Invoca 2 × Zombi menor; Abanico de proyectiles 26 | 456 | 25-40 |
| 9 | Guardián del piso 9 | Jefe | 1996 | Embestida 57; Abanico de proyectiles 27; Nova (anillo) 23 × 10 | 512 | 25-40 |
| 10 | Guardián del piso 10 | Jefe | 3150 | Golpe 72; Embestida 60; Abanico de proyectiles 29 | 533 | 25-40 |
| 11 | Guardián del piso 11 | Jefe | 4914 | Golpe 86; Escupitajo 30 × 5; Nova (anillo) 33 × 10 | 585 | 25-40 |
| 12 | Guardián del piso 12 | Jefe | 2923 | Golpe 66; Embestida 66; Pisotón (anillo) 37 × 10 | 680 | 25-40 |
| 13 | Guardián del piso 13 | Jefe | 3038 | Golpe 69; Invoca 2 × Zombi menor; Abanico de proyectiles 33 | 736 | 25-40 |
| 14 | Guardián del piso 14 | Jefe | 2864 | Embestida 72; Abanico de proyectiles 35; Nova (anillo) 29 × 10 | 792 | 25-40 |
| 15 | Guardián del piso 15 | Jefe | 4410 | Golpe 90; Embestida 75; Abanico de proyectiles 36 | 795 | 25-40 |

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

Afinidad de cada jefe: piso 2: Centinela de hueso → guerrero, Demonio guardián → arquero, Coloso putrefacto → mago; piso 3: Coloso menor → mago, Capataz orco → guerrero, Ogro de la cripta → arquero; piso 4: Centinela de hueso → guerrero, Coloso menor → mago, Demonio guardián → arquero; piso 5: Guardián espectral → guerrero, Guardián de ceniza → mago, Guardián de sombra → arquero, Corazón del Rift → ninguna.

### Botín único y de misión

| Piso | Fuente | Objeto | Probabilidad |
|---|---|---|---|
| 1 | Guardián del casco | Casco de la cripta | 100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía) |
| 1 | Guardián de la armadura | Armadura de la cripta | 100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía) |
| 1 | Guardián de las perneras | Perneras de la cripta | 100 % (solo la 1.ª vez; se equipa solo si la ranura está vacía) |
| 1 | Cofre del jefe | Arma de la guardia de tu clase | 100 % (una vez) |
| 2 | Sala cercana a la entrada | Tomo de maestría | Con la misión del tomo |
| 2 | Coloso putrefacto | Caja de caudales de Tobías | 100 % con el encargo de Tobías activo |
| 4 | Centinela de hueso | Fragmento de llave | 100 % (una vez cada uno) |
| 4 | Coloso menor | Fragmento de llave | 100 % (una vez cada uno) |
| 4 | Demonio guardián | Fragmento de llave | 100 % (una vez cada uno) |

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

Hueso antiguo (desde el piso 2): Soldado 12 %, Arquero enemigo 15 %, Zombi 14 %, Orco enmascarado 12 %, Chamán orco 15 %.

**Botín fijo de jefes y guardianes** (además del equipo):

| Situación | Botín |
|---|---|
| Pisos 1-4, Rift corrompido | 1 Sello oxidado, 1 Amuleto marchito, 3 Ceniza funeraria |
| Pisos 1-4, Rift calmado | 2 Tótem tosco, 3 Colmillo de orco |
| Piso 5 | 1 Mineral de hierro, 1 Cuero crudo, 1 Tela rústica, 1 Amuleto marchito |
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
