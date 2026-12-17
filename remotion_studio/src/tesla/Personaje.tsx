import React from "react";
import { random } from "remotion";
import { C } from "./base";

export type Expresion = "concentrado" | "asombro" | "melancolia" | "misterio";

// apertura ojo, cejaY (izq, der), giro interior ceja, boca ancho/curva/apertura, mirada x/y
type Gesto = { ojo: number; cejaI: number; cejaD: number; giro: number; curva: number; boca: number; mx: number; my: number };
const GESTOS: Record<Expresion, Gesto> = {
  concentrado: { ojo: 0.75, cejaI: 8, cejaD: 8, giro: 11, curva: -1, boca: 0, mx: 0, my: 2 },
  asombro: { ojo: 1.45, cejaI: -20, cejaD: -20, giro: -3, curva: 0, boca: 20, mx: 0, my: -3 },
  melancolia: { ojo: 0.6, cejaI: -2, cejaD: -2, giro: -14, curva: -11, boca: 0, mx: -3, my: 6 },
  misterio: { ojo: 0.68, cejaI: 7, cejaD: -17, giro: 5, curva: 7, boca: 0, mx: 7, my: 0 },
};

const mezclar = (a: Gesto, b: Gesto, t: number): Gesto =>
  Object.fromEntries((Object.keys(a) as (keyof Gesto)[]).map((k) => [k, a[k] + (b[k] - a[k]) * t])) as Gesto;

const PIEL = "#d9b59a";
const SOMBRA = "#b08570";
const PELO = "#17141c";
const CARA = "M-128 -70C-134 -175 -70 -208 0 -208C70 -208 134 -175 128 -70C126 -10 122 32 104 82C84 138 44 182 0 184C-44 182 -84 138 -104 82C-122 32 -126 -10 -128 -70Z";

export const Tesla: React.FC<{
  x: number; y: number; escala?: number; frame: number; de: Expresion; a: Expresion; t: number;
  /** intensidad 0..1 de la luz de los arcos sobre el rostro */
  luz: number; uid: string; opacidad?: number;
}> = ({ x, y, escala = 1, frame, de, a, t, luz, uid, opacidad = 1 }) => {
  const g = mezclar(GESTOS[de], GESTOS[a], t);
  const resp = Math.sin(frame / 17); // respiracion continua
  const giro = Math.sin(frame / 41) * 2.6 + g.giro * 0.08;
  // parpadeo cada ~3 s con desfase pseudoaleatorio
  const ciclo = Math.floor(frame / 88);
  const desfase = Math.floor(random(`parp-${ciclo}`) * 40) + 24;
  const p = frame % 88;
  const parpadeo = p >= desfase && p < desfase + 6 ? Math.abs(p - desfase - 3) / 3 : 1;
  const ap = Math.max(0.06, g.ojo * parpadeo);

  const ojo = (cx: number, lado: number) => (
    <g transform={`translate(${cx} -34)`}>
      <ellipse rx={39} ry={27} fill={SOMBRA} opacity={0.45} />
      <ellipse rx={28} ry={15 * ap} fill="#f4eee4" />
      <clipPath id={`${uid}-ojo${lado}`}>
        <ellipse rx={28} ry={15 * ap} />
      </clipPath>
      <g clipPath={`url(#${uid}-ojo${lado})`}>
        <circle cx={g.mx} cy={g.my} r={12.5} fill="#3d5f78" />
        <circle cx={g.mx} cy={g.my} r={6} fill={C.tinta} />
        <circle cx={g.mx - 4} cy={g.my - 4} r={3.4} fill="#fff" />
        <circle cx={g.mx + 5} cy={g.my + 4} r={2} fill={C.cian} opacity={luz} />
      </g>
      <path d={`M-31 0Q0 ${-22 * ap - 2} 31 -1`} stroke="#4a2f2b" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={`M-24 ${14 * ap + 3}Q0 ${19 * ap + 5} 24 ${14 * ap + 3}`} stroke={SOMBRA} strokeWidth={2.5} fill="none" />
    </g>
  );
  const ceja = (cx: number, alt: number, lado: number) => (
    <path
      d="M-36 6Q-6 -10 34 0L32 8Q-6 2 -34 14Z"
      fill="#2a2228"
      transform={`translate(${cx} ${-78 + alt}) scale(${lado} 1) rotate(${-g.giro})`}
    />
  );

  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} opacity={opacidad}>
      {/* torso: respira */}
      <g transform={`translate(0 ${resp * 4}) scale(${1 + resp * 0.006} ${1 + resp * 0.004})`}>
        <path d="M-92 215C-190 245 -300 270 -340 350C-380 440 -400 700 -420 1150H420C400 700 380 440 340 350C300 270 190 245 92 215Z" fill="#181a2b" />
        <path d="M-92 215C-190 245 -300 270 -340 350C-370 420 -390 600 -404 850C-330 520 -270 370 -92 260Z" fill={C.cian} opacity={0.1 + 0.25 * luz} />
        <path d="M92 215C190 245 300 270 340 350C370 420 390 600 404 850C330 520 270 370 92 260Z" fill={C.oro} opacity={0.08 + 0.2 * luz} />
        <path d="M-88 212L0 520L88 212Z" fill="#e9e6dc" />
        <path d="M-92 212L-40 190L0 252L-48 290Z" fill="#fbf8ee" />
        <path d="M92 212L40 190L0 252L48 290Z" fill="#fbf8ee" />
        <path d="M-24 248H24L14 286L38 500L0 545L-38 500L-14 286Z" fill="#4a1630" />
        <path d="M-12 300L20 350M-18 360L26 425M-25 425L28 500" stroke={C.oro} strokeWidth={3} opacity={0.55} />
        <circle cx={0} cy={272} r={7} fill={C.oro} />
        <path d="M-96 214L-214 292L-150 330L-190 372L0 640L-60 420Z" fill="#242742" stroke="#0e0f1c" strokeWidth={4} />
        <path d="M96 214L214 292L150 330L190 372L0 640L60 420Z" fill="#242742" stroke="#0e0f1c" strokeWidth={4} />
        <path d="M-190 500h90l-6 16h-80z" fill="#e9e6dc" />
        <path d="M14 690Q90 760 176 668" stroke={C.oro} strokeWidth={5} fill="none" strokeDasharray="9 4" />
        <circle cx={0} cy={690} r={11} fill="#0e0f1c" />
      </g>
      {/* cabeza: inclinacion */}
      <g transform={`translate(0 ${resp * 2.5}) rotate(${giro} 0 190)`}>
        <path d="M-62 110L-66 222Q0 270 66 222L62 110Z" fill={SOMBRA} />
        {/* orejas */}
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M118 -46C158 -62 164 -6 148 22C140 46 122 52 112 40Z" fill={PIEL} />
            <path d="M128 -30C146 -34 146 0 128 16" stroke={SOMBRA} strokeWidth={5} fill="none" />
          </g>
        ))}
        <path d={CARA} fill={PIEL} />
        <clipPath id={`${uid}-cara`}>
          <path d={CARA} />
        </clipPath>
        <g clipPath={`url(#${uid}-cara)`}>
          {/* pomulos marcados y mandibula */}
          <path d="M-128 10Q-84 66 -58 124Q-76 150 -104 100Z" fill={SOMBRA} opacity={0.55} />
          <path d="M128 10Q84 66 58 124Q76 150 104 100Z" fill={SOMBRA} opacity={0.55} />
          {/* luz de los arcos */}
          <linearGradient id={`${uid}-luzI`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={C.cian} stopOpacity="0.95" />
            <stop offset="0.6" stopColor={C.cian} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-luzD`} x1="1" x2="0" y1="0" y2="0">
            <stop offset="0" stopColor={C.oro} stopOpacity="0.9" />
            <stop offset="0.55" stopColor={C.oro} stopOpacity="0" />
          </linearGradient>
          <rect x={-140} y={-220} width={280} height={420} fill={`url(#${uid}-luzI)`} opacity={0.2 + 0.8 * luz} />
          <rect x={-140} y={-220} width={280} height={420} fill={`url(#${uid}-luzD)`} opacity={0.15 + 0.65 * luz} />
        </g>
        {/* arrugas de la edad */}
        <path d="M-66 -130Q0 -142 66 -130M-50 -108Q0 -118 50 -108" stroke={SOMBRA} strokeWidth={3} fill="none" opacity={0.7} />
        <path d="M-52 44Q-66 76 -70 98M52 44Q66 76 70 98" stroke={SOMBRA} strokeWidth={4} fill="none" />
        {ojo(-55, -1)}
        {ojo(55, 1)}
        {ceja(-57, g.cejaI, 1)}
        {ceja(57, g.cejaD, -1)}
        {/* nariz larga y recta */}
        <path d="M-10 -40Q-16 18 -30 46Q-20 62 0 60Q20 62 30 46Q16 30 12 -6" stroke={SOMBRA} strokeWidth={5} fill="none" strokeLinecap="round" />
        {/* boca */}
        {g.boca > 2 ? (
          <ellipse cx={0} cy={110} rx={24} ry={g.boca} fill="#3a1520" />
        ) : (
          <path d={`M-38 ${108 - g.curva * 0.6}Q0 ${108 + g.curva} 38 ${108 - g.curva * 0.9}`} stroke="#7a3f3c" strokeWidth={7} fill="none" strokeLinecap="round" />
        )}
        <path d="M-22 134Q0 140 22 134" stroke={SOMBRA} strokeWidth={4} fill="none" />
        {/* bigote caracteristico, recortado y en punta */}
        <path d="M0 72C22 66 54 74 78 102C52 96 30 98 0 88C-30 98 -52 96 -78 102C-54 74 -22 66 0 72Z" fill="#2b252c" />
        <path d="M-50 86Q-30 78 -8 80M50 86Q30 78 8 80" stroke="#77707c" strokeWidth={2.5} fill="none" />
        {/* pelo peinado hacia atras con raya al medio, sienes canosas */}
        <path d="M-132 -30C-158 -168 -118 -250 0 -254C118 -250 158 -168 132 -30C124 -72 122 -100 108 -126C88 -168 40 -176 0 -218C-40 -176 -88 -168 -108 -126C-122 -100 -124 -72 -132 -30Z" fill={PELO} />
        <path d="M-132 -30Q-146 -90 -124 -140L-108 -126Q-122 -90 -122 -40ZM132 -30Q146 -90 124 -140L108 -126Q122 -90 122 -40Z" fill="#8b8794" />
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`} fill="none" strokeLinecap="round">
            <path d="M8 -220C36 -196 92 -198 122 -130M16 -234C60 -224 110 -214 138 -136M30 -246C78 -246 130 -218 144 -150" stroke="#4b4558" strokeWidth={4} />
            <path d="M6 -222C40 -192 80 -190 112 -138" stroke={s < 0 ? C.cian : C.oro} strokeWidth={3} opacity={0.25 + 0.6 * luz} />
          </g>
        ))}
        {/* reflejo de borde */}
        <path d="M-122 -20C-118 40 -98 100 -60 150" stroke={C.cian} strokeWidth={8} fill="none" opacity={0.25 + 0.65 * luz} strokeLinecap="round" />
        <path d="M122 -20C118 40 98 100 60 150" stroke={C.oro} strokeWidth={8} fill="none" opacity={0.2 + 0.55 * luz} strokeLinecap="round" />
      </g>
    </g>
  );
};
