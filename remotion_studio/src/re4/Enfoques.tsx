import { spring } from "remotion";
import { AMARILLO, FUENTE, ROJO } from "./tiempo";

type Base = {
  ms: number;
  a: number;
  b: number;
  x: number;
  y: number;
  z: number;
  texto?: string;
  color?: string;
};

const entrada = (ms: number, a: number) =>
  spring({ frame: ((ms - a) / 1000) * 30, fps: 30, config: { damping: 11, stiffness: 150 } });

/** Etiqueta corta: mantiene el mismo tamaño en pantalla sea cual sea el zoom. */
export const Etiqueta: React.FC<{ x: number; y: number; z: number; texto: string; color: string }> = ({
  x,
  y,
  z,
  texto,
  color,
}) => {
  const ancho = texto.length * 27 + 56;
  return (
    <g transform={`translate(${x} ${y}) scale(${1 / z})`}>
      <rect x={-ancho / 2} y={-40} width={ancho} height={70} rx={16} fill={color} stroke="#120c0e" strokeWidth={6} />
      <text y={11} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={42} fill={color === ROJO ? "#fff" : "#16110a"}>
        {texto}
      </text>
    </g>
  );
};

/** Anillo de enfoque / alerta con pulso. */
export const Anillo: React.FC<Base & { r: number; abajo?: boolean }> = ({
  ms,
  a,
  b,
  x,
  y,
  z,
  r,
  texto,
  color = AMARILLO,
  abajo,
}) => {
  if (ms < a || ms > b) {
    return null;
  }
  const s = entrada(ms, a);
  const pulso = ((ms - a) % 800) / 800;
  return (
    <g opacity={Math.min(1, (b - ms) / 180)}>
      <g transform={`translate(${x} ${y}) scale(${1.8 - 0.8 * s})`}>
        <circle r={r} fill="none" stroke="#120c0e" strokeWidth={18 / z} opacity={0.5} />
        <circle r={r} fill="none" stroke={color} strokeWidth={10 / z} strokeDasharray={`${r * 0.9} ${r * 0.35}`} transform={`rotate(${ms / 14})`} />
        <circle r={r * (1 + pulso * 0.35)} fill="none" stroke={color} strokeWidth={5 / z} opacity={1 - pulso} />
      </g>
      {texto ? <Etiqueta x={x} y={abajo ? y + r + 52 / z : y - r - 62 / z} z={z} texto={texto} color={color} /> : null}
    </g>
  );
};

/** Recuadro de enfoque: cuatro esquinas que se cierran sobre el objetivo. */
export const Recuadro: React.FC<Base & { w: number; h: number }> = ({ ms, a, b, x, y, z, w, h, texto, color = AMARILLO }) => {
  if (ms < a || ms > b) {
    return null;
  }
  const s = 1.5 - 0.5 * entrada(ms, a);
  const [mw, mh, l] = [(w / 2) * s, (h / 2) * s, Math.min(w, h) * 0.22];
  return (
    <g opacity={Math.min(1, (b - ms) / 180)}>
      <path
        d={`M${x - mw} ${y - mh + l} V${y - mh} H${x - mw + l} M${x + mw - l} ${y - mh} H${x + mw} V${y - mh + l}
            M${x + mw} ${y + mh - l} V${y + mh} H${x + mw - l} M${x - mw + l} ${y + mh} H${x - mw} V${y + mh - l}`}
        fill="none"
        stroke={color}
        strokeWidth={11 / z}
        strokeLinecap="round"
      />
      {texto ? <Etiqueta x={x} y={y - h / 2 - 55 / z} z={z} texto={texto} color={color} /> : null}
    </g>
  );
};
