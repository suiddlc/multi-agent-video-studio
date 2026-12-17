import React from "react";
import { C } from "./base";

export type TipoPieza = "rey" | "peon" | "torre" | "alfil" | "caballo";

/** Pieza con la base en (x, y) y altura h. */
export const Pieza: React.FC<{ tipo: TipoPieza; x: number; y: number; h: number; negra?: boolean; rot?: number; pivote?: number }> = ({
  tipo,
  x,
  y,
  h,
  negra,
  rot = 0,
  pivote = 0,
}) => {
  const k = h / 100;
  const base = negra ? "#4a3436" : C.marfil;
  const luz = negra ? "#8a6a68" : "#fffdf2";
  const borde = negra ? "#241718" : "#a68a62";
  const cuerpo: Record<TipoPieza, string> = {
    rey: "M -22 -12 C -8 -36 -10 -54 -18 -66 L -20 -74 L 20 -74 L 18 -66 C 10 -54 8 -36 22 -12 Z M -14 -74 L -17 -88 L 17 -88 L 14 -74 Z M -4 -88 L -4 -94 L -10 -94 L -10 -100 L -4 -100 L -4 -106 L 4 -106 L 4 -100 L 10 -100 L 10 -94 L 4 -94 L 4 -88 Z",
    peon: "M -20 -12 C -8 -30 -8 -42 -12 -50 L 12 -50 C 8 -42 8 -30 20 -12 Z M 0 -80 a 16 16 0 1 0 0.1 0 Z",
    torre: "M -22 -12 L -16 -60 L -22 -62 L -22 -80 L -10 -80 L -10 -72 L -5 -72 L -5 -80 L 5 -80 L 5 -72 L 10 -72 L 10 -80 L 22 -80 L 22 -62 L 16 -60 L 22 -12 Z",
    alfil: "M -20 -12 C -6 -30 -8 -44 -13 -52 C -20 -64 -8 -80 0 -88 C 8 -80 20 -64 13 -52 C 8 -44 6 -30 20 -12 Z M 0 -97 a 6 6 0 1 0 0.1 0 Z",
    caballo: "M -22 -12 C -18 -34 -2 -40 0 -52 L -24 -46 L -28 -58 L -4 -80 L -2 -92 L 8 -82 C 26 -72 26 -42 20 -12 Z",
  };
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot} ${pivote * k} 0) scale(${k})`}>
      <ellipse cx={4} cy={1} rx={32} ry={7} fill="#000" opacity={0.22} />
      <path d={cuerpo[tipo]} fill={base} stroke={borde} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M 6 -18 C 2 -36 2 -48 6 -60" stroke={luz} strokeWidth={5} fill="none" strokeLinecap="round" />
      <rect x={-27} y={-13} width={54} height={13} rx={5} fill={base} stroke={borde} strokeWidth={2.5} />
    </g>
  );
};

/** Mesa vista de frente con tablero en perspectiva. */
export const Mesa: React.FC<{ y: number; tablero?: boolean; color?: string }> = ({ y, tablero = true, color = C.madera }) => {
  const fondo = y + 26;
  const frente = y + 196;
  const xf = (u: number, v: number) => 540 + (u - 0.5) * (640 + v * 180);
  const yf = (v: number) => fondo + v * (frente - fondo);
  return (
    <g>
      <path d={`M 10 ${y} L 1070 ${y} L 1180 ${y + 216} L -100 ${y + 216} Z`} fill={color} />
      <path d={`M 10 ${y} L 1070 ${y}`} stroke="#d99a62" strokeWidth={8} />
      <rect x={-100} y={y + 216} width={1280} height={44} fill="#b9774a" />
      <rect x={-100} y={y + 260} width={1280} height={900} fill={C.maderaOsc} />
      {[80, 330, 650, 900].map((x) => (
        <path key={x} d={`M ${x} ${y + 300} q 30 200 -8 520`} stroke="#54301f" strokeWidth={6} fill="none" opacity={0.6} />
      ))}
      {tablero && (
        <g>
          <path d={`M ${xf(-0.04, -0.06)} ${yf(-0.08)} L ${xf(1.04, -0.06)} ${yf(-0.08)} L ${xf(1.04, 1.06)} ${yf(1.08)} L ${xf(-0.04, 1.06)} ${yf(1.08)} Z`} fill="#4a2c20" />
          {new Array(48).fill(0).map((_, i) => {
            const c = i % 8;
            const r = Math.floor(i / 8);
            const u0 = c / 8;
            const u1 = (c + 1) / 8;
            const v0 = r / 6;
            const v1 = (r + 1) / 6;
            return (
              <path
                key={i}
                d={`M ${xf(u0, v0)} ${yf(v0)} L ${xf(u1, v0)} ${yf(v0)} L ${xf(u1, v1)} ${yf(v1)} L ${xf(u0, v1)} ${yf(v1)} Z`}
                fill={(c + r) % 2 ? "#8d5b3b" : "#eed7a8"}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};

/** Reloj de torneo; (x, y) es el centro de la base. */
export const Reloj: React.FC<{ x: number; y: number; k?: number; giro: number; lado: number }> = ({ x, y, k = 1, giro, lado }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <ellipse cx={0} cy={2} rx={150} ry={14} fill="#000" opacity={0.25} />
    {[-1, 1].map((l) => (
      <rect key={l} x={l * 70 - 24} y={lado === l ? -152 : -166} width={48} height={36} rx={9} fill="#e3b455" stroke="#8a6220" strokeWidth={4} />
    ))}
    <rect x={-140} y={-136} width={280} height={136} rx={22} fill="#7a3f27" stroke="#3f2015" strokeWidth={6} />
    <rect x={-128} y={-126} width={256} height={22} rx={11} fill="#a65c38" />
    {[-1, 1].map((l) => (
      <g key={l} transform={`translate(${l * 66} -56)`}>
        <circle r={47} fill="#fbf3df" stroke="#e3b455" strokeWidth={8} />
        {new Array(12).fill(0).map((_, i) => (
          <line key={i} x1={0} y1={-37} x2={0} y2={-31} stroke="#3b2a2b" strokeWidth={4} transform={`rotate(${i * 30})`} />
        ))}
        <line x1={0} y1={0} x2={0} y2={-30} stroke="#1c2433" strokeWidth={5} strokeLinecap="round" transform={`rotate(${l === lado ? giro : giro * 0.15 + 70})`} />
        <line x1={0} y1={0} x2={0} y2={-20} stroke={C.rojo} strokeWidth={6} strokeLinecap="round" transform={`rotate(${l === lado ? giro / 12 + 200 : 300})`} />
        <circle r={6} fill="#1c2433" />
      </g>
    ))}
  </g>
);

export const Corona: React.FC<{ x: number; y: number; rot: number; k?: number }> = ({ x, y, rot, k = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
    <path d="M -92 0 L -106 -104 L -52 -54 L 0 -128 L 52 -54 L 106 -104 L 92 0 Z" fill={C.oro} stroke="#8c5d10" strokeWidth={7} strokeLinejoin="round" />
    <path d="M -80 -10 L -88 -78 L -52 -40 L -2 -106" stroke="#ffe9a3" strokeWidth={8} fill="none" strokeLinecap="round" />
    <rect x={-96} y={-4} width={192} height={30} rx={8} fill="#d8951f" stroke="#8c5d10" strokeWidth={6} />
    {[-106, 0, 106].map((cx) => (
      <circle key={cx} cx={cx} cy={cx === 0 ? -132 : -108} r={13} fill="#ffe08a" stroke="#8c5d10" strokeWidth={4} />
    ))}
    {[-52, 0, 52].map((cx, i) => (
      <circle key={cx} cx={cx} cy={11} r={9} fill={i === 1 ? C.rojo : "#4fb3d9"} />
    ))}
  </g>
);
