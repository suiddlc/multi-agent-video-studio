import { Easing, interpolate } from "remotion";

export type Palabra = { texto: string; inicioMs: number; finMs: number };
export type RE4Props = {
  durationInFrames: number;
  audio: string | null;
  marcas: Record<string, { inicioMs: number; finMs: number }>;
  bloques: Palabra[][];
};

/** Instante (ms) en que empieza / termina una frase del guion, y en que se dice una palabra. */
export const crearReloj = ({ marcas, bloques }: RE4Props) => {
  const palabras = bloques.flat();
  return {
    ini: (id: string, ofs = 0) => (marcas[id]?.inicioMs ?? 0) + ofs,
    fin: (id: string, ofs = 0) => (marcas[id]?.finMs ?? 0) + ofs,
    palabra: (patron: RegExp, ofs = 0) => (palabras.find((p) => patron.test(p.texto))?.inicioMs ?? 0) + ofs,
  };
};
export type Reloj = ReturnType<typeof crearReloj>;

/** 0 -> 1 entre a y a+duracion, con easing suave. */
export const tramo = (ms: number, a: number, duracion: number) =>
  interpolate(ms, [a, a + duracion], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.45, 0, 0.25, 1),
  });

/** 1 mientras ms está en [a, b], con fundido corto en los extremos. */
export const visible = (ms: number, a: number, b: number) => tramo(ms, a, 180) * (1 - tramo(ms, b - 180, 180));

/** Pista de fotogramas clave [ms, v1, v2...]; interpola cada tramo con easing. */
export const pista = (claves: number[][], ms: number): number[] => {
  let i = 0;
  while (i < claves.length - 1 && claves[i + 1][0] <= ms) {
    i++;
  }
  const a = claves[i];
  const b = claves[i + 1];
  if (!b || ms <= a[0]) {
    return a.slice(1);
  }
  const t = tramo(ms, a[0], b[0] - a[0]);
  return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t);
};

export const SUELO = 1300;
export const FUENTE = "'Segoe UI', 'Arial Black', Arial, sans-serif";
export const AMARILLO = "#ffd23f";
export const ROJO = "#ff3b3b";
