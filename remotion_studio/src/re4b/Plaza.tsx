import { random } from "remotion";
import { AMARILLO, SUELO } from "../re4/tiempo";

/** Casa rústica de madera; `abre` 0..1 gira la puerta y muestra ojos dentro. */
export const Casa: React.FC<{
  x: number;
  w: number;
  h: number;
  abre: number;
  ojos: number;
  tono: string;
  dosPisos?: boolean;
}> = ({ x, w, h, abre, ojos, tono, dosPisos }) => {
  const puerta = w / 2 - 75;
  const ventanas = dosPisos
    ? [
        [0.1, 0.82],
        [0.68, 0.82],
        [0.1, 0.4],
        [0.68, 0.4],
      ]
    : [
        [0.07, 0.72],
        [0.71, 0.72],
      ];
  return (
    <g transform={`translate(${x} ${SUELO})`}>
      <rect x={0} y={-h} width={w} height={h} fill={tono} stroke="#1d140e" strokeWidth={9} />
      {new Array(Math.floor(h / 46)).fill(0).map((_, i) => (
        <path key={i} d={`M0 ${-i * 46 - 30} H${w}`} stroke="#000" strokeOpacity={0.22} strokeWidth={5} />
      ))}
      <path d={`M-36 ${-h + 6} L${w * 0.5} ${-h - 160} L${w + 36} ${-h + 6} Z`} fill="#33211c" stroke="#c99968" strokeOpacity={0.5} strokeWidth={6} />
      {ventanas.map(([px, py]) => (
        <g key={`${px}-${py}`} transform={`translate(${w * px} ${-h * py})`}>
          <rect width={w * 0.22} height={90} fill="#150f0c" stroke="#1d140e" strokeWidth={8} />
          <g fill="#ff3b30" opacity={ojos}>
            <circle cx={w * 0.065} cy={46} r={11} />
            <circle cx={w * 0.155} cy={46} r={11} />
          </g>
          <path d={`M${w * 0.11} 0 V90 M0 68 H${w * 0.22}`} stroke="#8a6a46" strokeWidth={6} opacity={1 - ojos * 0.6} />
        </g>
      ))}
      <g transform={`translate(${puerta} 0)`}>
        <rect x={0} y={-290} width={150} height={290} fill="#0b0705" stroke="#1d140e" strokeWidth={10} />
        <g fill="#ff3b30" opacity={abre}>
          <circle cx={82} cy={-205} r={8} />
          <circle cx={112} cy={-205} r={8} />
        </g>
        <g transform={`scale(${1 - abre * 0.82} 1)`}>
          <rect x={0} y={-290} width={150} height={290} fill="#6b4a2c" stroke="#1d140e" strokeWidth={8} />
          <path d="M50 -290 V0 M100 -290 V0" stroke="#3a2716" strokeWidth={5} />
          <circle cx={128} cy={-140} r={9} fill="#d8b56a" />
        </g>
      </g>
    </g>
  );
};

export const Auto: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${SUELO})`} stroke="#1d140e" strokeWidth={8} strokeLinejoin="round">
    <path d="M-170 -40 L-165 -105 L-95 -112 L-60 -180 H60 L100 -112 L170 -100 L175 -40 Z" fill="#8c4a2a" />
    <path d="M-48 -166 H-5 V-115 H-76 Z M12 -166 H52 L80 -115 H12 Z" fill="#2b3436" />
    <path d="M-140 -80 q30 16 62 0 M40 -66 q28 -18 70 0" fill="none" stroke="#5a2a17" strokeWidth={14} />
    <circle cx={-105} cy={-36} r={38} fill="#17181b" />
    <circle cx={112} cy={-28} r={30} fill="#17181b" />
    <circle cx={-105} cy={-36} r={13} fill="#7b6a5a" />
  </g>
);

export const Torre: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${SUELO})`} opacity={0.92}>
    <path d="M-100 0 V-640 H100 V0 Z" fill="#4a4150" stroke="#1d140e" strokeWidth={8} />
    <path d="M-135 -636 L0 -860 L135 -636 Z" fill="#2a1d24" />
    <path d="M0 -860 V-930 M-28 -905 H28" stroke="#2a1d24" strokeWidth={12} />
    <rect x={-52} y={-600} width={104} height={130} rx={50} fill="#120d12" />
    <path d="M-30 -495 Q-28 -565 0 -565 Q28 -565 30 -495 Z" fill="#b58a3e" />
  </g>
);

export const Suelo: React.FC = () => (
  <>
    <rect x={-1500} y={SUELO} width={6000} height={1400} fill="#171012" />
    <rect x={-1500} y={SUELO} width={6000} height={54} fill="#4a3a2c" />
    <path d={`M-1500 ${SUELO} H4500`} stroke="#f2dfc0" strokeOpacity={0.5} strokeWidth={5} />
    {new Array(120).fill(0).map((_, i) => (
      <ellipse
        key={i}
        cx={-800 + i * 38}
        cy={SUELO + 90 + random(`pp${i}`) * 480}
        rx={6 + random(`pq${i}`) * 20}
        ry={5}
        fill="#fff"
        opacity={0.06}
      />
    ))}
  </>
);

/** Barricada que cae para cerrar una salida. */
export const Barricada: React.FC<{ x: number; caida: number }> = ({ x, caida }) =>
  caida <= 0 ? null : (
    <g transform={`translate(${x} ${SUELO - (1 - caida) * 900})`} stroke="#1d140e" strokeWidth={8}>
      <path d="M-90 0 L60 -260 M90 0 L-60 -260" stroke="#7a5230" strokeWidth={34} strokeLinecap="round" />
      <rect x={-130} y={-190} width={260} height={46} fill="#8a6a46" />
      <rect x={-130} y={-100} width={260} height={46} fill="#8a6a46" />
      <path d="M-100 -168 h200 M-100 -78 h200" stroke={AMARILLO} strokeWidth={8} strokeDasharray="26 22" />
    </g>
  );
