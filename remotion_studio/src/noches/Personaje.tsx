import { SUELO } from "../re4/tiempo";

type Punto = [number, number];
/** Punto a `largo` px de `o`; ángulo desde la vertical hacia abajo (positivo = hacia delante). */
const desde = ([x, y]: Punto, largo: number, ang: number): Punto => [x + Math.sin(ang) * largo, y + Math.cos(ang) * largo];
const linea = (...p: Punto[]) => "M" + p.map(([x, y]) => `${x} ${y}`).join(" L");

// ---- emociones: [ceja interior (+ sube), apertura del ojo, curva de la boca (+ sonríe), mirada abajo]
const EMOCIONES = {
  neutro: [0, 1, 0, 0],
  soledad: [6, 0.8, -4, 4],
  tristeza: [11, 0.65, -9, 4],
  ilusion: [3, 1.15, 12, -1],
  desgarro: [15, 1.25, -13, 1],
  enfado: [-10, 0.9, -5, 0],
};
export type Emocion = keyof typeof EMOCIONES;

// ---- brazos: [hombro delantero, codo delantero, hombro trasero, codo trasero]
const POSES = {
  caido: [0.16, 0.34, -0.18, 0.02],
  bolsillos: [0.5, -0.45, -0.5, 0.35],
  llorando: [0.95, 2.95, 0.7, 2.85],
  senalar: [1.5, 1.62, -0.2, 0.05],
  abrazo: [1.45, 1.9, 1.15, 1.75],
  carta: [0.55, 1.95, 0.35, 1.75],
  pecho: [0.55, 2.45, -0.18, 0.05],
  tender: [0.95, 1.5, -0.2, 0.05],
};
export type Brazos = keyof typeof POSES;

/** Mezcla encadenada: parte de la primera y aplica cada cambio con su peso 0..1. */
export const mezclar = <T extends string>(base: T, ...cambios: [T, number][]) => [base, cambios] as const;
export type Mezcla<T extends string> = T | ReturnType<typeof mezclar<T>>;

const resolver = <T extends string>(tabla: Record<T, number[]>, m: Mezcla<T>) => {
  if (typeof m === "string") {
    return tabla[m];
  }
  const [base, cambios] = m;
  return cambios.reduce((v, [nombre, t]) => v.map((a, i) => a + (tabla[nombre][i] - a) * t), tabla[base]);
};

export type Aspecto = "narrador" | "nastenka" | "borracho" | "prometido";

const ROPA = {
  narrador: { abrigo: "#34466b", manga: "#3d5180", pierna: "#232733", pelo: "#3a2a22" },
  nastenka: { abrigo: "#8e2f49", manga: "#a23a56", pierna: "#3a2630", pelo: "#5a3520" },
  borracho: { abrigo: "#4d5a3a", manga: "#5b6a45", pierna: "#2c2b22", pelo: "#4a3b2a" },
  prometido: { abrigo: "#15151f", manga: "#1d1d2a", pierna: "#101018", pelo: "#111" },
};

export type PosePersonaje = {
  quien: Aspecto;
  x: number;
  mira: 1 | -1;
  frame: number;
  paso?: number; // 0 quieto, 1 caminando
  emocion?: Mezcla<Emocion>;
  brazos?: Mezcla<Brazos>;
  habla?: number;
  cabeza?: number; // + mira abajo, - arriba (grados)
  lagrimas?: number;
  inclina?: number; // torso
  opacidad?: number;
  escala?: number;
  silueta?: boolean;
};

const Miembro: React.FC<{ puntos: Punto[]; ancho: number; color: string; borde: string }> = ({ puntos, ancho, color, borde }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={linea(...puntos)} stroke={borde} strokeWidth={ancho + 6} />
    <path d={linea(...puntos)} stroke={color} strokeWidth={ancho} />
  </g>
);

export const Personaje: React.FC<PosePersonaje> = ({
  quien,
  x,
  mira,
  frame,
  paso = 0,
  emocion = "neutro",
  brazos = "caido",
  habla = 0,
  cabeza = 0,
  lagrimas = 0,
  inclina = 0,
  opacidad = 1,
  escala = 1,
  silueta = false,
}) => {
  const ropa = ROPA[quien];
  const desfaseVida = quien === "nastenka" ? 37 : quien === "borracho" ? 11 : 0;
  const borde = silueta ? "#4a3f63" : "#f3e7d3";
  const piel = silueta ? "#15131f" : "#f7e8d2";
  const tinta = "#1b1418";
  const [ceja, ojo, boca, mirada] = resolver(EMOCIONES, emocion);
  const [aD, bD, aT, bT] = resolver(POSES, brazos);

  const fase = x / 34;
  const respira = Math.sin((frame + desfaseVida) / 13);
  const sollozo = lagrimas * Math.max(0, Math.sin(frame / 4.5)) * 4;
  const rebote = Math.abs(Math.sin(fase)) * 8 * paso;
  const cadera: Punto = [0, -122 - rebote];
  const cuello: Punto = [inclina + 4 * paso, cadera[1] - 108 - respira * 3 + sollozo];
  const hombro: Punto = [cuello[0] * 0.85, cuello[1] + 20];

  const pierna = (d: number) => {
    const muslo = 0.5 * paso * Math.sin(fase + d) + (d ? -0.07 : 0.07) * (1 - paso);
    const tibia = muslo - Math.max(0, Math.cos(fase + d)) * paso;
    const rodilla = desde(cadera, 63, muslo);
    return [cadera, rodilla, desde(rodilla, 63, tibia)];
  };
  const brazo = (a: number, b: number, d: number) => {
    const vaiven = -0.35 * paso * Math.sin(fase + d) + respira * 0.015;
    const codo = desde(hombro, 56, a + vaiven);
    return [hombro, codo, desde(codo, 54, b + vaiven)];
  };
  const trasera = pierna(Math.PI);
  const delante = pierna(0);
  const bTras = brazo(aT, bT, Math.PI);
  const bDel = brazo(aD, bD, 0);

  const cx = cuello[0] + 3;
  const cy = cuello[1] - 48;
  const t = (frame + desfaseVida * 3) % 97;
  const parpadeo = t < 5 ? Math.abs(t - 2) / 3 : 1;
  const abierto = Math.max(0.08, ojo * parpadeo);
  const balanceo = habla * Math.sin(frame / 5) * 3.5 + Math.sin((frame + desfaseVida) / 41) * 1.5;
  const bocaAbre = habla * Math.max(0, Math.sin(frame / 2.2)) * 7;
  const falda = quien === "nastenka";

  const bota = ([, , p]: Punto[]) => <path d={`M${p[0] - 8} ${p[1]} h28`} stroke={tinta} strokeWidth={17} strokeLinecap="round" />;
  const mano = (p: Punto) => <circle cx={p[0]} cy={p[1]} r={11} fill={piel} stroke={tinta} strokeWidth={3} />;

  return (
    <g transform={`translate(${x} ${SUELO - 8}) scale(${mira * escala} ${escala})`} opacity={opacidad}>
      <ellipse cx={0} cy={8} rx={66} ry={12} fill="#05060c" opacity={0.45} />
      <Miembro puntos={bTras} ancho={17} color={ropa.abrigo} borde={borde} />
      {mano(bTras[2])}
      <Miembro puntos={trasera} ancho={18} color={ropa.pierna} borde={borde} />
      {bota(trasera)}
      <Miembro puntos={delante} ancho={19} color={ropa.pierna} borde={borde} />
      {bota(delante)}

      {falda ? (
        <path
          d={`M${cuello[0] - 22} ${cuello[1] + 6} Q${cuello[0]} ${cuello[1] - 6} ${cuello[0] + 22} ${cuello[1] + 6}
              L${cadera[0] + 20} ${cadera[1]} L${cadera[0] + 52} ${cadera[1] + 66} Q${cadera[0]} ${cadera[1] + 82} ${cadera[0] - 52} ${cadera[1] + 66}
              L${cadera[0] - 20} ${cadera[1]} Z`}
          fill={ropa.abrigo}
          stroke={borde}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ) : (
        <path
          d={`M${cuello[0] - 25} ${cuello[1] + 6} Q${cuello[0]} ${cuello[1] - 8} ${cuello[0] + 25} ${cuello[1] + 6}
              L${cadera[0] + 36} ${cadera[1] + 40} L${cadera[0] - 36} ${cadera[1] + 40} Z`}
          fill={ropa.abrigo}
          stroke={borde}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      )}
      {quien === "narrador" ? (
        <path
          d={`M${cuello[0] - 22} ${cuello[1] + 2} q22 20 44 0 M${cuello[0] - 12} ${cuello[1] + 12} q-12 34 ${-10 - 6 * paso} ${56 + respira * 3}`}
          fill="none"
          stroke="#c9a66b"
          strokeWidth={13}
          strokeLinecap="round"
        />
      ) : null}

      <g transform={`rotate(${balanceo + cabeza} ${cx} ${cy + 40})`}>
        {falda ? (
          <path d={`M${cx - 6} ${cy - 50} Q${cx - 72} ${cy - 36} ${cx - 56 - respira * 3} ${cy + 74} Q${cx - 20} ${cy + 62} ${cx - 22} ${cy + 20} Z`} fill={ropa.pelo} stroke={tinta} strokeWidth={4} />
        ) : null}
        <circle cx={cx} cy={cy} r={46} fill={piel} stroke={tinta} strokeWidth={5} />
        {falda ? (
          <path d={`M${cx - 47} ${cy + 8} Q${cx - 50} ${cy - 56} ${cx + 4} ${cy - 54} Q${cx + 46} ${cy - 50} ${cx + 46} ${cy - 12} Q${cx + 18} ${cy - 36} ${cx - 6} ${cy - 32} Q${cx - 30} ${cy - 22} ${cx - 47} ${cy + 8} Z`} fill={ropa.pelo} stroke={tinta} strokeWidth={4} />
        ) : (
          <path d={`M${cx - 47} ${cy + 2} Q${cx - 52} ${cy - 54} ${cx + 2} ${cy - 54} Q${cx + 50} ${cy - 52} ${cx + 45} ${cy - 16} Q${cx + 10} ${cy - 40} ${cx - 22} ${cy - 24} Q${cx - 30} ${cy - 8} ${cx - 47} ${cy + 2} Z`} fill={ropa.pelo} stroke={tinta} strokeWidth={4} />
        )}
        {quien === "borracho" || quien === "prometido" ? (
          <g transform={quien === "borracho" ? `rotate(-14 ${cx} ${cy - 46})` : undefined}>
            <rect x={cx - 32} y={cy - 106} width={64} height={62} rx={6} fill="#121017" stroke={borde} strokeWidth={4} />
            <path d={`M${cx - 52} ${cy - 45} h104`} stroke="#121017" strokeWidth={13} strokeLinecap="round" />
          </g>
        ) : null}

        {silueta ? null : (
          <>
            {[2, 29].map((dx, i) => (
              <g key={dx}>
                <ellipse cx={cx + dx} cy={cy - 1} rx={9} ry={11 * abierto} fill="#fff" stroke={tinta} strokeWidth={2.5} />
                <ellipse cx={cx + dx + 2} cy={cy + Math.min(mirada, 5)} rx={5} ry={5.5 * Math.min(abierto, 1)} fill={tinta} />
                {quien === "nastenka" ? (
                  <path d={`M${cx + dx - 9} ${cy - 10 * abierto} l-6 -5`} stroke={tinta} strokeWidth={3} />
                ) : null}
                <path
                  d={`M${cx + dx - 11} ${cy - 20 - (i === 1 ? ceja : -ceja * 0.3)} L${cx + dx + 11} ${cy - 20 - (i === 0 ? ceja : -ceja * 0.3)}`}
                  stroke={tinta}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
              </g>
            ))}
            {bocaAbre > 1.5 ? (
              <ellipse cx={cx + 19} cy={cy + 25} rx={9} ry={bocaAbre} fill={tinta} />
            ) : (
              <path d={`M${cx + 7} ${cy + 26} q12 ${boca} 25 0`} fill="none" stroke={tinta} strokeWidth={4.5} strokeLinecap="round" />
            )}
            {boca > 4 || quien === "nastenka" ? (
              <circle cx={cx - 14} cy={cy + 17} r={9} fill="#ef8d8d" opacity={0.5} />
            ) : null}
            {quien === "borracho" ? <circle cx={cx + 42} cy={cy + 11} r={10} fill="#e0605a" /> : null}
            {lagrimas > 0.05
              ? [0, 1].map((i) => {
                  const q = ((frame + i * 17) % 34) / 34;
                  return (
                    <path
                      key={i}
                      d={`M${cx + 2 + i * 27} ${cy + 10 + q * 40} q7 11 0 14 q-7 -3 0 -14`}
                      fill="#9fd3ff"
                      opacity={lagrimas * (1 - q * 0.8)}
                    />
                  );
                })
              : null}
          </>
        )}
      </g>

      <Miembro puntos={bDel} ancho={19} color={ropa.manga} borde={borde} />
      {mano(bDel[2])}
    </g>
  );
};
