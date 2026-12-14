// ===== Sistema de combate (decidido por Matías el 10-dic; detalle en docs/combate-sistema.md) =====
// Etapa 2: elementos (fuego, hielo), crítico, penetración y reducción de daño desde el equipo (src/data/equipo.js).
// Etapa 1: las criaturas tienen NIVEL; la armadura frena el daño físico y la resistencia mágica (RM) el mágico,
// y rinden menos cuanto más nivel tiene quien ataca; la diferencia de nivel pesa (muros); cada golpe varía ±10 % al azar.
// Todo es igual para las 3 clases: solo cambia si su daño es físico (guerrero, arquero) o mágico (mago).
// Para ajustar la dificultad se cambian los números de COMBATE (y se regenera docs/balance.md).

export const COMBATE = {
  // Nivel de las criaturas normales de cada piso (= nivel recomendado para el jugador): p1 1, p5 6, p10 13, p15 19
  nivelPiso: p => Math.max(1, Math.round(1.3 * p - 0.3)),
  // Los jefes tienen más nivel que su piso: ahí están los muros
  extraRol: { normal: 0, guardian: 1, subjefe: 1, jefe: 2, supremo: 4 },
  // Cómo crecen las criaturas con su nivel (multiplican la vida y el golpe escritos en config.js)
  vida: N => 0.85 * (1 + 0.22 * (N - 1)),   // 0,85: compensa que ahora las criaturas también tienen armadura y RM (~20 % menos daño)
  golpe: N => 1 + 0.13 * (N - 1),
  vidaNormal: 0.55,   // 14-dic: las criaturas normales tienen poco más de la mitad de vida, para que las hordas se puedan limpiar (guardianes, sub jefes y jefes no cambian)
  // Armadura y RM de las criaturas: base por nivel × perfil
  defCriatura: N => 2 + 1.5 * N,
  perfiles: {
    tanque:   { arm: 1.5, rm: 0.5 },   // guerreros, orcos, esqueletos: duros contra espada y flecha, frágiles ante la magia
    normal:   { arm: 1.0, rm: 1.0 },
    tirador:  { arm: 0.7, rm: 0.8 },   // arqueros
    lanzador: { arm: 0.5, rm: 1.5 }    // chamanes, diablillos, jefes magos: la magia les entra poco, el acero mucho
  },
  // Reducción por defensa: def / (def + K), con K según el nivel del ATACANTE; tope 75 %
  defK: nivelAtacante => 20 + 4 * nivelAtacante,
  defTope: 0.75,
  // Diferencia de nivel (defensor − atacante): cada nivel que el otro te supera, -4 % de daño (máx. -40 %);
  // cada nivel que tú lo superas, +2 % (máx. +10 %)
  difArriba: 0.04, difMaxArriba: 10, difAbajo: 0.02, difMaxAbajo: 5,
  azar: 0.10   // cada golpe: al azar entre -10 % y +10 %
};

// Reducción (0 a 0,75) que da una defensa contra un atacante de cierto nivel
export const reduccion = (def, nivelAtacante) => Math.min(COMBATE.defTope, Math.max(0, def) / (Math.max(0, def) + COMBATE.defK(nivelAtacante)));
// Multiplicador por diferencia de nivel
export function difNivel(nivelAtacante, nivelDefensor) {
  const d = nivelDefensor - nivelAtacante, C = COMBATE;
  return d >= 0 ? 1 - C.difArriba * Math.min(d, C.difMaxArriba) : 1 + C.difAbajo * Math.min(-d, C.difMaxAbajo);
}
export const azar = () => 1 + (Math.random() * 2 - 1) * COMBATE.azar;   // uniforme entre 0,9 y 1,1

// Daño final de un golpe: daño ya multiplicado por el poder del atacante → defensa → elemento → diferencia de nivel → azar
//   tipo: 'fisico' (lo frena la armadura) o 'magico' (lo frena la RM)
//   elem + fElem: parte del golpe (0 a 1) que es fuego o hielo; esa parte la frena la RM y la resistencia del defensor a ese elemento
//   res: resistencias del defensor { fuego: 0.5, hielo: -0.25 } (+ resiste, − le entra más) · pen: parte de la armadura/RM que se ignora
//   dr: reducción de daño final del defensor (equipo)
export function danoFinal(dano, { tipo = 'fisico', nivelAtacante, nivelDefensor, arm = 0, rm = 0, elem = null, fElem = 0, res = null, pen = 0, dr = 0, sinAzar = false }) {
  const red = d => 1 - reduccion(d * (1 - pen), nivelAtacante);
  const fe = elem ? Math.min(1, Math.max(0, fElem)) : 0, rElem = elem && res ? (res[elem] || 0) : 0;
  const base = (1 - fe) * red(tipo === 'magico' ? rm : arm) + fe * red(rm) * (1 - rElem);
  const d = dano * base * (1 - dr) * difNivel(nivelAtacante, nivelDefensor) * (sinAzar ? 1 : azar());
  return Math.max(1, Math.round(d));
}
export const ELEMENTOS = { fuego: { nombre: 'fuego', color: '#ff9a4a' }, hielo: { nombre: 'hielo', color: '#8cc8ff' } };

// ---- Criaturas ----
// Rol de una criatura según cómo aparece en el piso
export function rolDe(T, extra) {
  if (!T.boss) return 'normal';
  if (T.tipo === 'supremo') return 'supremo';
  if (extra && extra.escolta) return 'subjefe';
  if (extra && extra.mini) return 'guardian';
  return 'jefe';
}
export function perfilDe(T) {
  if (T.perfil) return T.perfil;
  if (T.boss) return { guerrero: 'tanque', arquero: 'tirador', mago: 'lanzador' }[T.tipo] || 'normal';
  if (T.ranged) return T.magico ? 'lanzador' : 'tirador';
  return 'normal';
}
// Nivel, vida, multiplicador de golpe, armadura y RM de una criatura de un piso
export function statsCriatura(T, piso, extra) {
  const C = COMBATE, rol = rolDe(T, extra), Np = C.nivelPiso(piso), N = Np + C.extraRol[rol], P = C.perfiles[perfilDe(T)], base = C.defCriatura(N);
  // La vida y el golpe crecen con el nivel del PISO; los niveles extra del jefe pesan por la diferencia de nivel y por su defensa
  return { rol, nivel: N, extraNivel: C.extraRol[rol], hp: Math.max(1, Math.round(T.hp * C.vida(Np) * (rol === 'normal' ? C.vidaNormal : 1))), golpe: C.golpe(Np), arm: Math.round(base * P.arm), rm: Math.round(base * P.rm) };
}
// Tipo de daño del jugador: el mago pega con magia, guerrero y arquero con acero
export const tipoDanoClase = clase => clase === 'mago' ? 'magico' : 'fisico';
// Color del nivel de una criatura respecto del tuyo (sobrio): gris = fácil, blanco = parejo, amarillo = difícil, rojo = muro
export function colorNivel(nivelJugador, nivelCriatura) {
  const d = nivelCriatura - nivelJugador;
  return d <= -4 ? '#9a9a9a' : d <= 1 ? '#e8e4d8' : d <= 4 ? '#e6c35c' : '#d9746a';
}
