import { SUELO } from "./tiempo";

type Punto = [number, number];
/** Punto a `largo` px de `o`, con ángulo medido desde la vertical hacia abajo (positivo = adelante). */
const desde = ([x, y]: Punto, largo: number, ang: number): Punto => [x + Math.sin(ang) * largo, y + Math.cos(ang) * largo];
const linea = (...p: Punto[]) => "M" + p.map(([x, y]) => `${x} ${y}`).join(" L");

const Miembro: React.FC<{ puntos: Punto[]; ancho: number; color: string; borde?: string }> = ({
  puntos,
  ancho,
  color,
  borde = "#f6ecd9",
}) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={linea(...puntos)} stroke={borde} strokeWidth={ancho + 7} />
    <path d={linea(...puntos)} stroke={color} strokeWidth={ancho} />
  </g>
);

export type PoseStickman = {
  x: number;
  mira: 1 | -1;
  fase: number;
  paso: number; // 0 quieto, 1 caminando
  foto: number; // brazo delantero extendido con la foto
  susto: number; // 0..1: salto y brazos arriba
  llama: number; // golpe en la puerta
  pistola: number;
  cabeza: number; // inclinación hacia arriba
  respira: number;
};

export const Stickman: React.FC<PoseStickman> = (p) => {
  const A = 0.55 * p.paso;
  const salto = Math.sin(Math.min(p.susto, 1) * Math.PI) * 55;
  const rebote = Math.abs(Math.sin(p.fase)) * 9 * p.paso + p.respira * 2.5;
  const cadera: Punto = [0, -122 - rebote];
  const inclinacion = 6 * p.paso - 22 * p.susto;
  const cuello: Punto = [inclinacion, cadera[1] - 112];
  const hombro: Punto = [inclinacion * 0.85, cuello[1] + 20];

  const pierna = (desfase: number) => {
    const muslo = A * Math.sin(p.fase + desfase) + (desfase ? -0.07 : 0.07) * (1 - p.paso) + (desfase ? -0.3 : 0.45) * p.susto;
    const tibia = muslo - Math.max(0, Math.cos(p.fase + desfase)) * 1.1 * p.paso - 0.4 * p.susto;
    const rodilla = desde(cadera, 63, muslo);
    return [cadera, rodilla, desde(rodilla, 63, tibia)];
  };
  const brazo = (desfase: number, delantero: boolean) => {
    let alto = -A * 0.85 * Math.sin(p.fase + desfase) + (delantero ? 0.14 : -0.14) * (1 - p.paso);
    let bajo = alto + 0.3 + 0.2 * p.paso;
    const mezcla = (t: number, a: number, b: number) => {
      alto += (a - alto) * t;
      bajo += (b - bajo) * t;
    };
    if (delantero) {
      mezcla(p.pistola, 0.7, 1.55);
      mezcla(p.llama, 1.25, 1.9 + Math.sin(p.llama * 18) * 0.35);
      mezcla(p.foto, 1.15, 1.75);
    }
    mezcla(p.susto, delantero ? 2.3 : -1.9, delantero ? 2.9 : -2.6);
    const codo = desde(hombro, 56, alto);
    return [hombro, codo, desde(codo, 54, bajo)];
  };

  const trasera = pierna(Math.PI);
  const delante = pierna(0);
  const bTras = brazo(Math.PI, false);
  const bDel = brazo(0, true);
  const mano = bDel[2];
  const [cx, cy]: Punto = [cuello[0] + 2, cuello[1] - 40];
  const bota = ([, , pie]: Punto[]) => <path d={`M${pie[0] - 10} ${pie[1]} h32`} stroke="#15161a" strokeWidth={19} strokeLinecap="round" />;

  return (
    <g transform={`translate(${p.x} ${SUELO - 8 - salto}) scale(${p.mira} 1)`}>
      <ellipse cx={0} cy={8 + salto} rx={70 - salto * 0.4} ry={13} fill="#000" opacity={0.45} />
      <Miembro puntos={bTras} ancho={18} color="#5e3719" />
      <Miembro puntos={trasera} ancho={19} color="#23262d" />
      {bota(trasera)}
      <Miembro puntos={delante} ancho={20} color="#333844" />
      {bota(delante)}
      {/* chaqueta marrón con cuello de borrego */}
      <path
        d={`M${cuello[0] - 24} ${cuello[1] + 6} Q${cuello[0]} ${cuello[1] - 8} ${cuello[0] + 24} ${cuello[1] + 6}
            L${cadera[0] + 30} ${cadera[1] + 10} L${cadera[0] - 30} ${cadera[1] + 10} Z`}
        fill="#8a5129"
        stroke="#f6ecd9"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path d={linea([cuello[0] + 6, cuello[1] + 14], [cadera[0] + 7, cadera[1] + 6])} stroke="#4a2a12" strokeWidth={4} />
      <path d={`M${cadera[0] - 29} ${cadera[1] + 1} H${cadera[0] + 29}`} stroke="#3b220f" strokeWidth={9} />
      <path
        d={`M${cuello[0] - 25} ${cuello[1] + 4} Q${cuello[0]} ${cuello[1] + 30} ${cuello[0] + 25} ${cuello[1] + 4}`}
        fill="none"
        stroke="#e2c391"
        strokeWidth={13}
        strokeLinecap="round"
      />
      <g transform={`rotate(${-16 * p.cabeza} ${cx} ${cy + 26})`}>
        <circle cx={cx} cy={cy} r={35} fill="#f6ecd9" stroke="#1b1410" strokeWidth={5} />
        <path
          d={`M${cx - 36} ${cy - 2} Q${cx - 38} ${cy - 44} ${cx + 2} ${cy - 42} L${cx + 16} ${cy - 52} L${cx + 17} ${cy - 39}
              Q${cx + 38} ${cy - 30} ${cx + 34} ${cy - 12} Q${cx + 4} ${cy - 30} ${cx - 16} ${cy - 16} Q${cx - 26} ${cy - 6} ${cx - 36} ${cy - 2} Z`}
          fill="#b98a4b"
          stroke="#1b1410"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <circle cx={cx + 8} cy={cy} r={4.5 + 2.5 * p.susto} fill="#1b1410" />
        <circle cx={cx + 24} cy={cy} r={4.5 + 2.5 * p.susto} fill="#1b1410" />
        <path d={`M${cx + 1} ${cy - 11 - 7 * p.susto} l13 ${3 - 5 * p.susto} M${cx + 20} ${cy - 8 - 9 * p.susto} l12 -3`} stroke="#1b1410" strokeWidth={4} />
        {p.susto > 0.3 ? (
          <ellipse cx={cx + 16} cy={cy + 17} rx={6} ry={9} fill="#1b1410" />
        ) : (
          <path d={`M${cx + 9} ${cy + 16} h15`} stroke="#1b1410" strokeWidth={4} />
        )}
      </g>
      <Miembro puntos={bDel} ancho={20} color="#8a5129" />
      <circle cx={mano[0]} cy={mano[1]} r={11} fill="#f6ecd9" stroke="#1b1410" strokeWidth={3} />
      {p.pistola > 0.4 && p.foto < 0.3 ? (
        <path
          d={`M${mano[0] - 6} ${mano[1] - 16} h42 v13 h-25 l-4 17 h-13 z`}
          fill="#3a3f49"
          stroke="#dfe6f2"
          strokeWidth={3}
          opacity={p.pistola}
        />
      ) : null}
      {p.foto > 0.2 ? (
        <g transform={`translate(${mano[0] + 4} ${mano[1] - 52}) rotate(6)`} opacity={p.foto}>
          <rect width={54} height={66} rx={4} fill="#fbf7ec" stroke="#1b1410" strokeWidth={3} />
          <rect x={6} y={6} width={42} height={44} fill="#8fa9bd" />
          <circle cx={27} cy={25} r={10} fill="#2c2a33" />
          <path d="M12 50 Q27 30 42 50 Z" fill="#2c2a33" />
        </g>
      ) : null}
    </g>
  );
};

/** Aldeano encorvado; `hacha` 0 = bajada, 1 = en alto. */
export const Aldeano: React.FC<{ x: number; hacha: number; furia: number; opacidad?: number; fase: number }> = ({
  x,
  hacha,
  furia,
  opacidad = 1,
  fase,
}) => {
  const hombro: Punto = [-10, -198];
  const ang = 0.35 + hacha * 2.45;
  const codo = desde(hombro, 55, ang);
  const mano = desde(codo, 52, ang + 0.25);
  const punta = desde(mano, 118, ang + 0.9 - hacha * 0.25);
  const paso = Math.sin(fase) * 0.3;
  return (
    <g transform={`translate(${x} ${SUELO - 8}) scale(-1 1)`} opacity={opacidad}>
      <ellipse cx={0} cy={8} rx={72} ry={13} fill="#000" opacity={0.45} />
      <Miembro puntos={[[-8, -110], desde([-8, -110], 58, -0.2 - paso), desde([-8, -110], 112, -0.08 - paso)]} ancho={22} color="#27261f" borde="#8d8a70" />
      <Miembro puntos={[[8, -110], desde([8, -110], 58, 0.25 + paso), desde([8, -110], 112, 0.12 + paso)]} ancho={22} color="#333126" borde="#8d8a70" />
      <path d="M-34 -104 Q-46 -200 0 -222 Q40 -214 34 -104 Z" fill="#514d34" stroke="#a9a482" strokeWidth={4} />
      <circle cx={16} cy={-244} r={34} fill="#b5ab86" stroke="#1b1410" strokeWidth={5} />
      <path d="M-28 -262 H64 M-6 -264 Q14 -304 44 -266" fill="#2b2618" stroke="#1b1410" strokeWidth={11} strokeLinecap="round" />
      <circle cx={25} cy={-246} r={5} fill={furia > 0.5 ? "#ff2a2a" : "#1b1410"} />
      <circle cx={42} cy={-246} r={5} fill={furia > 0.5 ? "#ff2a2a" : "#1b1410"} />
      <path d={`M20 ${-226 + 2 * furia} q10 ${-7 + 16 * furia} 22 0`} stroke="#1b1410" strokeWidth={5} fill="none" />
      <path d={linea(mano, punta)} stroke="#8a5a2c" strokeWidth={13} strokeLinecap="round" />
      <g transform={`translate(${punta[0]} ${punta[1]}) rotate(${-((ang + 0.9 - hacha * 0.25) * 180) / Math.PI})`}>
        <path d="M-2 -20 L46 -34 Q62 -6 46 22 L-2 6 Z" fill="#cfd6de" stroke="#1b1410" strokeWidth={4} />
      </g>
      <Miembro puntos={[hombro, codo, mano]} ancho={21} color="#514d34" borde="#a9a482" />
    </g>
  );
};

/** Silueta de la turba: cuerpo negro, ojos encendidos y horca o antorcha. */
export const Silueta: React.FC<{ x: number; escala: number; antorcha: boolean; frame: number; ojos: number }> = ({
  x,
  escala,
  antorcha,
  frame,
  ojos,
}) => {
  const bamboleo = Math.sin(frame / 7 + x) * 4;
  return (
    <g transform={`translate(${x} ${SUELO - 14}) scale(${escala})`}>
      <g fill="#0b0709" stroke="#0b0709" strokeLinecap="round" transform={`rotate(${bamboleo * 0.4})`}>
        <path d="M-18 0 L-10 -100 M18 0 L10 -100" strokeWidth={22} />
        <path d="M-42 -90 Q-40 -205 0 -215 Q40 -205 42 -90 Z" />
        <circle cx={0} cy={-242} r={33} />
        <path d="M-52 -262 H52" strokeWidth={13} />
        <path d="M-22 -180 L-62 -150" strokeWidth={18} />
        <path d="M-64 -60 L-64 -320" strokeWidth={9} />
        {antorcha ? null : <path d="M-86 -350 V-316 H-42 V-350 M-64 -350 V-316" fill="none" strokeWidth={8} />}
      </g>
      {antorcha ? (
        <g transform={`translate(-64 -330) scale(${1 + Math.sin(frame / 3 + x) * 0.12})`}>
          <circle r={70} fill="#ff8a1e" opacity={0.18} />
          <path d="M0 -46 Q26 -12 12 8 Q0 22 -14 8 Q-24 -10 0 -46 Z" fill="#ff9a2e" />
          <path d="M0 -20 Q12 -2 4 8 Q-10 12 -8 0 Z" fill="#ffe27a" />
        </g>
      ) : null}
      <g fill="#ff3b30" opacity={ojos}>
        <circle cx={-12} cy={-242} r={5.5} />
        <circle cx={12} cy={-242} r={5.5} />
      </g>
    </g>
  );
};
