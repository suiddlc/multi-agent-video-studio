import React from "react";
import { AbsoluteFill, interpolate, random, spring } from "remotion";

export type Palabra = { texto: string; inicioMs: number; finMs: number };
export type FischerProps = {
  durationInFrames: number;
  audio: string | null;
  marcas: Record<string, { inicioMs: number; finMs: number }>;
  bloques: Palabra[][];
};

export const FPS = 30;
export const msF = (ms: number) => Math.round((ms / 1000) * FPS);

/** Paleta propia del episodio. */
export const C = {
  pizarra: "#56708f",
  pizarraOsc: "#3d5270",
  tormenta: "#76869b",
  niebla: "#a9b8cb",
  ambar: "#ffc766",
  oro: "#f4b73c",
  marfil: "#f6ead0",
  ebano: "#3b2a2b",
  madera: "#9a5f38",
  maderaOsc: "#6b3f28",
  rojo: "#e8473b",
  tinta: "#1c2433",
  piel: "#f0c3a0",
  pielSombra: "#cf9478",
  pelo: "#5a3826",
  peloLuz: "#8a5a3a",
};

export const TITULAR = "Bahnschrift, 'Segoe UI', sans-serif";
export const SERIF = "Georgia, 'Times New Roman', serif";

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** interpolate con clamp y puntos [frame, valor]. */
export const kf = (f: number, puntos: [number, number][]) =>
  interpolate(
    f,
    puntos.map((p) => p[0]),
    puntos.map((p) => p[1]),
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

export const muelle = (f: number, inicio: number, damping = 14, stiffness = 120) =>
  spring({ frame: f - inicio, fps: FPS, config: { damping, stiffness, mass: 1 } });

/** Mezcla de poses: cada paso llega con spring desde el anterior. */
export const poses = (f: number, base: [number, number], pasos: { t: number; v: [number, number]; d?: number; s?: number }[]): [number, number] => {
  let [x, y] = base;
  for (const p of pasos) {
    const k = muelle(f, p.t, p.d ?? 15, p.s ?? 120);
    x = lerp(x, p.v[0], k);
    y = lerp(y, p.v[1], k);
  }
  return [x, y];
};

export const parpadeo = (f: number, semilla: string) => {
  const periodo = 74;
  const n = Math.floor(f / periodo);
  const t = f - n * periodo - Math.floor(random(`${semilla}${n}`) * (periodo - 8));
  return t >= 0 && t < 6 ? Math.abs(t - 3) / 3 : 1;
};

export type Camara = { x: number; y: number; z: number };

/** Plano de parallax: cuanto mayor la profundidad, mas se mueve. */
export const Capa: React.FC<{ cam: Camara; prof: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ cam, prof, children, style }) => (
  <AbsoluteFill
    style={{
      translate: `${cam.x * prof}px ${cam.y * prof}px`,
      scale: String(1 + (cam.z - 1) * prof),
      transformOrigin: "540px 860px",
      ...style,
    }}
  >
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ overflow: "visible" }}>
      {children}
    </svg>
  </AbsoluteFill>
);

/** Lampara colgante con cono ambar. (x, y) es la boca de la pantalla. */
export const Lampara: React.FC<{ f: number; x: number; y: number; alcance?: number; ancho?: number; fuerza?: number }> = ({
  f,
  x,
  y,
  alcance = 1100,
  ancho = 560,
  fuerza = 1,
}) => {
  const vaiven = Math.sin(f / 41) * 1.6;
  const luz = fuerza * (0.95 + Math.sin(f / 7) * 0.02 + Math.sin(f / 2.9) * 0.015);
  return (
    <g transform={`rotate(${vaiven} ${x} ${y - 500})`}>
      <defs>
        <linearGradient id="bf-cono" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd58a" stopOpacity="0.62" />
          <stop offset="0.55" stopColor="#ffbe5c" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffb04a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="bf-halo">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffc766" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb04a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g opacity={luz}>
        <path d={`M ${x - 80} ${y} L ${x + 80} ${y} L ${x + ancho} ${y + alcance} L ${x - ancho} ${y + alcance} Z`} fill="url(#bf-cono)" />
        <path d={`M ${x - 60} ${y} L ${x + 60} ${y} L ${x + ancho * 0.55} ${y + alcance} L ${x - ancho * 0.55} ${y + alcance} Z`} fill="url(#bf-cono)" opacity={0.5} />
        <circle cx={x} cy={y + 10} r={190} fill="url(#bf-halo)" />
      </g>
      <line x1={x} y1={y - 600} x2={x} y2={y - 90} stroke={C.tinta} strokeWidth={7} />
      <path d={`M ${x - 30} ${y - 100} Q ${x - 120} ${y - 80} ${x - 130} ${y} L ${x + 130} ${y} Q ${x + 120} ${y - 80} ${x + 30} ${y - 100} Z`} fill="#2f6b66" />
      <path d={`M ${x - 24} ${y - 94} Q ${x - 96} ${y - 74} ${x - 108} ${y - 12}`} stroke="#7fc0b4" strokeWidth={9} fill="none" strokeLinecap="round" />
      <ellipse cx={x} cy={y} rx={130} ry={14} fill="#e0a548" />
      <ellipse cx={x} cy={y + 6} rx={50} ry={20} fill="#fff6da" />
    </g>
  );
};

/** Motas de polvo dentro del haz. */
export const Polvo: React.FC<{ f: number; x: number; y: number; alto: number; ancho: number; n?: number; semilla?: string }> = ({
  f,
  x,
  y,
  alto,
  ancho,
  n = 55,
  semilla = "p",
}) => (
  <g>
    {new Array(n).fill(0).map((_, i) => {
      const r = (k: string) => random(`${semilla}${k}${i}`);
      const avance = (((r("y") + (f * (0.0006 + r("v") * 0.0012))) % 1) + 1) % 1;
      const py = y + avance * alto;
      const semiancho = 70 + (ancho - 70) * avance;
      const px = x + (r("x") * 2 - 1) * semiancho + Math.sin(f / (25 + r("s") * 30) + i) * 16;
      const brillo = Math.sin(Math.PI * avance) * (0.45 + 0.35 * Math.sin(f / 9 + i * 2));
      return <circle key={i} cx={px} cy={py} r={1.6 + r("t") * 3.4} fill="#ffe9b8" opacity={Math.max(0, brillo)} />;
    })}
  </g>
);

/** Bano de luz calida sobre cara y tablero. */
export const Bano: React.FC<{ x: number; y: number; r: number; fuerza?: number }> = ({ x, y, r, fuerza = 0.3 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(255,196,110,${fuerza}), rgba(255,180,90,${fuerza * 0.35}) 55%, rgba(255,170,80,0) 100%)`,
      mixBlendMode: "screen",
    }}
  />
);

export const Vineta: React.FC<{ fuerza?: number }> = ({ fuerza = 0.38 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(14,22,40,${fuerza}) 100%)` }} />
);
