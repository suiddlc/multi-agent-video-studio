import React from "react";
import { interpolate, random } from "remotion";

export type Palabra = { texto: string; inicioMs: number; finMs: number };
export type TeslaProps = {
  durationInFrames: number;
  audio: string | null;
  marcas: Record<string, { inicioMs: number; finMs: number }>;
  bloques: Palabra[][];
};

export const FPS = 30;
export const fr = (ms: number) => Math.round((ms / 1000) * FPS);

// Paleta propia del episodio: crepusculo azul petroleo y ambar, cian electrico, oro y cobre.
export const C = {
  noche: "#173a52",
  noche2: "#24607c",
  violeta: "#8d7fa6",
  petroleo: "#ffc57d",
  cian: "#6ff3ff",
  cianOsc: "#1aa9c4",
  oro: "#ffc65c",
  cobre: "#b86a35",
  rojo: "#ff3b4e",
  hueso: "#f3ead8",
  tinta: "#0b0d16",
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const lerp = (f: number, a: number, b: number, x: number, y: number) => interpolate(f, [a, b], [x, y], clamp);

/** Halo de luz calida para recortar al personaje contra el fondo. */
export const Halo: React.FC<{ x: number; y: number; r: number; o?: number }> = ({ x, y, r, o = 1 }) => (
  <g opacity={o}>
    <radialGradient id="halo-calido">
      <stop offset="0" stopColor="#ffe6a8" stopOpacity={0.95} />
      <stop offset="0.45" stopColor="#ffb547" stopOpacity={0.5} />
      <stop offset="1" stopColor="#ffa030" stopOpacity={0} />
    </radialGradient>
    <circle cx={x} cy={y} r={r} fill="url(#halo-calido)" />
  </g>
);

/** Lienzo SVG a pantalla completa, coordenadas 1080x1920. */
export const Lienzo: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...style }}>
    {children}
  </svg>
);

/** Capa de parallax: cuanto mayor la profundidad, mas se desplaza y amplia con la camara. */
export type Camara = { x: number; y: number; z: number };
export const Capa: React.FC<{ cam: Camara; prof: number; children: React.ReactNode }> = ({ cam, prof, children }) => (
  <Lienzo
    style={{
      transform: `translate(${-cam.x * prof}px, ${-cam.y * prof}px) scale(${1 + (cam.z - 1) * prof})`,
      transformOrigin: "540px 960px",
    }}
  >
    {children}
  </Lienzo>
);

const rayo = (x1: number, y1: number, x2: number, y2: number, semilla: string, amp: number) => {
  let pts: [number, number][] = [[x1, y1], [x2, y2]];
  let a = amp;
  for (let n = 0; n < 5; n++) {
    const sig: [number, number][] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [px, py] = pts[i];
      const [qx, qy] = pts[i + 1];
      const d = random(`${semilla}-${n}-${i}`) - 0.5;
      const len = Math.hypot(qx - px, qy - py) || 1;
      sig.push([(px + qx) / 2 - ((qy - py) / len) * d * a, (py + qy) / 2 + ((qx - px) / len) * d * a], pts[i + 1]);
    }
    pts = sig;
    a *= 0.55;
  }
  return pts;
};
const d = (p: [number, number][]) => "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

/** Arco electrico procedural con resplandor por capas (sin filtros, barato de renderizar). */
export const Arco: React.FC<{
  de: [number, number]; a: [number, number]; frame: number; semilla: string; color?: string; amp?: number; grosor?: number; opacidad?: number;
}> = ({ de, a, frame, semilla, color = C.cian, amp = 130, grosor = 1, opacidad = 1 }) => {
  const s = `${semilla}-${Math.floor(frame / 2)}`;
  const p = rayo(de[0], de[1], a[0], a[1], s, amp);
  const m = p[Math.floor(p.length * (0.3 + random(s + "r") * 0.4))];
  const rama = rayo(m[0], m[1], m[0] + (random(s + "x") - 0.5) * 240, m[1] + (random(s + "y") - 0.5) * 240, s + "b", amp * 0.5);
  const trazo = (dd: string, w: number, c: string, o: number) => (
    <path d={dd} fill="none" stroke={c} strokeWidth={w * grosor} strokeOpacity={o} strokeLinecap="round" strokeLinejoin="round" />
  );
  return (
    <g opacity={opacidad * (0.75 + random(s + "o") * 0.25)}>
      {trazo(d(p), 30, color, 0.12)}
      {trazo(d(p), 13, color, 0.3)}
      {trazo(d(p), 5, color, 0.95)}
      {trazo(d(p), 2, "#ffffff", 1)}
      {trazo(d(rama), 9, color, 0.18)}
      {trazo(d(rama), 2.5, "#ffffff", 0.85)}
    </g>
  );
};

/** Bobina de Tesla: base (x, y), altura h. El toroide queda en (x, y - h). */
export const Bobina: React.FC<{ x: number; y: number; h: number; brillo: number; color?: string }> = ({ x, y, h, brillo, color = C.cian }) => {
  const top = y - h;
  return (
    <g>
      <circle cx={x} cy={top} r={150} fill={color} opacity={0.05 + 0.12 * brillo} />
      <circle cx={x} cy={top} r={95} fill={color} opacity={0.05 + 0.14 * brillo} />
      <path d={`M${x - 80} ${y}h160l-18 -60h-124z`} fill="#1b1526" stroke={C.cobre} strokeWidth={4} />
      <rect x={x - 34} y={top + 30} width={68} height={h - 90} fill="#6b3a22" />
      {Array.from({ length: Math.floor((h - 90) / 13) }, (_, i) => (
        <path key={i} d={`M${x - 36} ${top + 36 + i * 13}q36 9 72 -2`} stroke={i % 2 ? C.cobre : "#e09456"} strokeWidth={5} fill="none" />
      ))}
      <rect x={x - 34} y={top + 30} width={16} height={h - 90} fill="#000" opacity={0.3} />
      <ellipse cx={x} cy={top + 6} rx={92} ry={32} fill="#8d97b5" />
      <ellipse cx={x} cy={top - 4} rx={88} ry={25} fill="#c9d2ee" />
      <ellipse cx={x} cy={top - 8} rx={40} ry={10} fill="#3c4566" />
      <ellipse cx={x - 30} cy={top - 12} rx={28} ry={7} fill="#fff" opacity={0.7} />
      <ellipse cx={x} cy={top + 26} rx={74} ry={10} fill={color} opacity={0.3 + 0.4 * brillo} />
    </g>
  );
};

/** Particulas de energia flotando hacia arriba. */
export const Particulas: React.FC<{ frame: number; n?: number; semilla: string; opacidad?: number }> = ({ frame, n = 46, semilla, opacidad = 1 }) => (
  <g opacity={opacidad}>
    {Array.from({ length: n }, (_, i) => {
      const k = `${semilla}-${i}`;
      const v = 0.8 + random(k + "v") * 2.2;
      const y = (((random(k + "y") * 2100 - frame * v) % 2100) + 2100) % 2100 - 90;
      const x = random(k + "x") * 1140 - 30 + Math.sin(frame / 22 + i) * 22;
      const r = 2 + random(k + "r") * 4;
      const c = i % 3 === 0 ? C.oro : C.cian;
      const o = 0.45 + 0.4 * Math.sin(frame / 7 + i * 2);
      return (
        <g key={i} opacity={Math.max(0.1, o)}>
          <circle cx={x} cy={y} r={r * 3.2} fill={c} opacity={0.16} />
          <circle cx={x} cy={y} r={r} fill={c} />
        </g>
      );
    })}
  </g>
);
