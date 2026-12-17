import React from "react";
import { C, lerp, parpadeo } from "./base";

export type Mano = "abierta" | "puno" | "indice" | "pinza";
export type Ropa = "cuello" | "chaqueta" | "nino";

export type Gesto = {
  cejaY?: number; // negativo sube
  cejaAng?: number; // positivo = enfado (interior baja)
  ojos?: number; // apertura
  pupila?: number; // tamano
  miraX?: number;
  miraY?: number;
  boca?: number; // curva: + sonrisa, - mueca
  abre?: number; // 0..1
  inclina?: number; // grados de cabeza
  giro?: number; // -1..1 giro 2.5D
  cabezaY?: number;
};

type P = [number, number];

/** Cinematica inversa de dos huesos; el codo se abre hacia fuera y abajo. */
const ik = (s: P, t: P, a: number, b: number, lado: number): { codo: P; fin: P } => {
  const dx = t[0] - s[0];
  const dy = t[1] - s[1];
  const real = Math.hypot(dx, dy) || 1;
  const d = Math.min(a + b - 0.5, Math.max(Math.abs(a - b) + 0.5, real));
  const base = Math.atan2(dy, dx);
  const ang = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const c1: P = [s[0] + Math.cos(base + ang) * a, s[1] + Math.sin(base + ang) * a];
  const c2: P = [s[0] + Math.cos(base - ang) * a, s[1] + Math.sin(base - ang) * a];
  const nota = (c: P) => c[0] * lado + c[1] * 1.3;
  return { codo: nota(c1) > nota(c2) ? c1 : c2, fin: [s[0] + Math.cos(base) * d, s[1] + Math.sin(base) * d] };
};

const ROPAS = {
  cuello: { base: "#2b3b57", luz: "#4c648c", sombra: "#1d2a40" },
  chaqueta: { base: "#8a5a3c", luz: "#b98258", sombra: "#63402c" },
  nino: { base: "#2f8a84", luz: "#56b6a8", sombra: "#216460" },
};

const DibujoMano: React.FC<{ p: P; ang: number; tipo: Mano; lado: number; k: number }> = ({ p, ang, tipo, lado, k }) => {
  const dedo = (x: number, y: number, largo: number, rot: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={0} y={-10} width={largo} height={20} rx={10} fill={C.piel} stroke={C.pielSombra} strokeWidth={3} />
    </g>
  );
  return (
    <g transform={`translate(${p[0]} ${p[1]}) rotate(${ang}) scale(${k} ${k * lado})`}>
      {tipo === "abierta" && [dedo(30, -26, 52, -14, "a"), dedo(36, -8, 60, -4, "b"), dedo(36, 12, 58, 5, "c"), dedo(30, 30, 46, 16, "d"), dedo(6, -30, 44, -62, "e")]}
      {tipo === "indice" && [dedo(34, -18, 72, -2, "a"), dedo(30, 2, 26, 30, "b"), dedo(26, 20, 24, 45, "c"), dedo(8, -24, 34, -30, "e")]}
      {tipo === "pinza" && [dedo(30, -20, 52, 14, "a"), dedo(14, -30, 44, -5, "e"), dedo(32, 4, 28, 40, "b"), dedo(26, 22, 24, 55, "c")]}
      <ellipse cx={24} cy={0} rx={38} ry={34} fill={C.piel} stroke={C.pielSombra} strokeWidth={3} />
      {tipo === "puno" && (
        <>
          {[-20, -2, 16].map((y) => (
            <path key={y} d={`M 30 ${y} q 22 2 24 12`} stroke={C.pielSombra} strokeWidth={4} fill="none" strokeLinecap="round" />
          ))}
          {dedo(12, -26, 34, 8, "e")}
        </>
      )}
    </g>
  );
};

/** Manga continua que se estrecha de hombro a muneca, con el codo redondeado (curva de Bezier). */
const Manga: React.FC<{ a: P; c: P; b: P; anchos: [number, number, number]; ropa: { base: string; luz: string; sombra: string } }> = ({ a, c, b, anchos, ropa }) => {
  const N = 24;
  const izq: P[] = [];
  const der: P[] = [];
  const brillo: P[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0];
    const y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
    const tx = u * (c[0] - a[0]) + t * (b[0] - c[0]);
    const ty = u * (c[1] - a[1]) + t * (b[1] - c[1]);
    const n = Math.hypot(tx, ty) || 1;
    const w = t < 0.5 ? lerp(anchos[0], anchos[1], t * 2) : lerp(anchos[1], anchos[2], t * 2 - 1);
    const nx = -ty / n;
    const ny = tx / n;
    izq.push([x + nx * w, y + ny * w]);
    der.push([x - nx * w, y - ny * w]);
    const arriba = ny < 0 ? 1 : -1;
    if (i > 2 && i < N - 2) brillo.push([x + nx * w * 0.55 * arriba, y + ny * w * 0.55 * arriba]);
  }
  const linea = (p: P[]) => p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L ");
  const vuelta = [...der].reverse();
  return (
    <g>
      {/* contorno debajo y relleno encima: tapa los pliegues de la cara interior del codo */}
      <path d={`M ${linea(izq)} L ${linea(vuelta)} Z`} fill={ropa.base} stroke={ropa.sombra} strokeWidth={12} strokeLinejoin="round" />
      <path d={`M ${linea(izq)} L ${linea(vuelta)} Z`} fill={ropa.base} />
      <circle cx={a[0]} cy={a[1]} r={anchos[0]} fill={ropa.base} />
      <path d={`M ${linea(brillo.slice(0, 8))}`} stroke={ropa.luz} strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.55} />
    </g>
  );
};

export const Cara: React.FC<{ f: number; g: Gesto; k: number; eyeK: number; corte?: "nino" | "lado" }> = ({ f, g, k, eyeK, corte = "lado" }) => {
  const giro = (g.giro ?? 0) * 22;
  const abreOjo = (g.ojos ?? 1) * parpadeo(f, "bf-ojo");
  const rOjo = 17 * eyeK;
  const px = (g.miraX ?? 0) * 11;
  const py = (g.miraY ?? 0) * 8;
  const boca = g.boca ?? 0;
  const abre = g.abre ?? 0;
  const ceja = (lado: number) => (
    <g transform={`translate(${lado * 52 + giro} ${-38 + (g.cejaY ?? 0) - (eyeK - 1) * 14}) rotate(${-lado * (g.cejaAng ?? 0)})`}>
      <path d={`M -36 6 Q 0 -14 36 ${lado > 0 ? 4 : 6} L 34 14 Q 0 2 -34 16 Z`} fill={C.pelo} />
    </g>
  );
  const ojo = (lado: number) => {
    const id = `bf-ojo-${lado}`;
    const cx = lado * 50 + giro;
    const ry = Math.max(0.5, 21 * eyeK * abreOjo);
    return (
      <g>
        <clipPath id={id}>
          <ellipse cx={cx} cy={0} rx={30 * eyeK} ry={ry} />
        </clipPath>
        <ellipse cx={cx} cy={0} rx={30 * eyeK} ry={ry} fill="#fffaf0" />
        <g clipPath={`url(#${id})`}>
          <circle cx={cx + px} cy={py} r={rOjo} fill="#5b7a8c" />
          <circle cx={cx + px} cy={py} r={rOjo * 0.55 * (g.pupila ?? 1)} fill="#17100e" />
          <circle cx={cx + px + 6} cy={py - 6} r={4.5} fill="#fff" />
        </g>
        <path d={`M ${cx - 31 * eyeK} 0 Q ${cx} ${-ry * 2 + 1} ${cx + 31 * eyeK} 0`} stroke="#4a2c22" strokeWidth={6} fill="none" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <g transform={`translate(0 ${-148 + (g.cabezaY ?? 0)}) rotate(${g.inclina ?? 0} 0 130) scale(${k})`}>
      {/* orejas */}
      <ellipse cx={-114 + giro * 0.2} cy={12} rx={22} ry={34} fill={C.pielSombra} />
      <ellipse cx={114 + giro * 0.2} cy={12} rx={22} ry={34} fill={C.piel} />
      {/* craneo y mandibula */}
      <path d="M -112 -40 C -116 -150 116 -150 112 -40 L 108 36 C 100 100 52 144 0 146 C -52 144 -100 100 -108 36 Z" fill="url(#bf-piel)" />
      <path d="M -108 -30 L -108 36 C -100 100 -52 144 0 146 C -40 120 -78 80 -80 10 Z" fill={C.pielSombra} opacity={0.45} />
      <ellipse cx={62 + giro} cy={46} rx={28} ry={16} fill="#ef8d72" opacity={0.28} />
      <ellipse cx={-62 + giro} cy={46} rx={28} ry={16} fill="#ef8d72" opacity={0.22} />
      {ojo(-1)}
      {ojo(1)}
      {/* nariz */}
      <path d={`M ${4 + giro * 1.3} -8 Q ${10 + giro * 1.5} 34 ${22 + giro * 1.5} 52 Q ${8 + giro * 1.4} 64 ${-12 + giro * 1.3} 56`} stroke={C.pielSombra} strokeWidth={8} fill="none" strokeLinecap="round" />
      {/* boca */}
      <g transform={`translate(${giro * 1.1} 96)`}>
        {abre > 0.05 ? (
          <path d={`M -38 ${-boca * 6} Q 0 ${boca * 8 - 10 * abre} 38 ${-boca * 6} Q 0 ${boca * 14 + 40 * abre} -38 ${-boca * 6} Z`} fill="#5a2424" stroke="#8e4a40" strokeWidth={6} strokeLinejoin="round" />
        ) : (
          <path d={`M -38 ${-boca * 9} Q 0 ${boca * 17} 38 ${-boca * 9}`} stroke="#8e4a40" strokeWidth={9} fill="none" strokeLinecap="round" />
        )}
      </g>
      {/* pelo peinado de lado */}
      {corte === "lado" ? (
        <g>
          <path d="M -118 -2 C -140 -108 -96 -178 -10 -178 C 70 -196 138 -138 122 -10 L 108 -20 C 108 -52 100 -76 86 -90 C 40 -66 -20 -68 -58 -92 C -86 -72 -100 -46 -102 -4 Z" fill={C.pelo} />
          <path d="M -60 -94 C -40 -150 40 -190 108 -130 C 64 -148 4 -140 -60 -94 Z" fill={C.peloLuz} />
          <path d="M -66 -96 C -74 -128 -66 -152 -44 -170" stroke="#2f1c12" strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M -40 -108 C 0 -146 56 -150 98 -112 M -28 -88 C 14 -112 60 -116 96 -92" stroke="#a9744e" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.75} />
        </g>
      ) : (
        <g>
          <path d="M -120 6 C -142 -112 -82 -178 8 -176 C 96 -178 140 -108 120 6 L 106 -26 C 104 -54 92 -72 80 -78 C 60 -56 34 -66 22 -88 C 6 -60 -30 -56 -44 -84 C -56 -62 -84 -56 -98 -70 L -106 -10 Z" fill={C.pelo} />
          <path d="M -40 -150 C 10 -176 66 -162 92 -124 C 50 -142 10 -138 -26 -122 Z" fill={C.peloLuz} />
        </g>
      )}
      {ceja(-1)}
      {ceja(1)}
    </g>
  );
};

export type RigProps = {
  f: number;
  x: number;
  y: number; // base del cuello
  s: number;
  ropa: Ropa;
  gesto: Gesto;
  manoI: P; // posicion en pantalla
  manoD: P;
  poseI?: Mano;
  poseD?: Mano;
  edad?: number; // 0 = 6 anos, 1 = adulto
  parte?: "cuerpo" | "brazos" | "todo";
  piernas?: number; // largo de piernas visibles (coordenadas locales)
};

export const Fischer: React.FC<RigProps> = ({ f, x, y, s, ropa, gesto, manoI, manoD, poseI = "abierta", poseD = "abierta", edad = 1, parte = "todo", piernas }) => {
  const resp = Math.sin((f / 30) * Math.PI * 2 * 0.3);
  const ancho = lerp(0.74, 1, edad);
  const headK = lerp(1.14, 1, edad);
  const eyeK = lerp(1.24, 1, edad);
  const ropaC = ROPAS[ropa];
  const hombro = 158 * ancho;
  const hy = 74 - resp * 5;
  const L1 = 174 * lerp(0.82, 1, edad);
  const L2 = 164 * lerp(0.82, 1, edad);
  const local = (p: P): P => [(p[0] - x) / s, (p[1] - y) / s];

  const brazo = (lado: number, objetivo: P, pose: Mano) => {
    const hombroP: P = [lado * hombro * 0.84, hy + 14];
    const meta = local(objetivo);
    // huesos elasticos: al acercar la mano se acortan para que el codo no se cierre en zigzag
    const d = Math.hypot(meta[0] - hombroP[0], meta[1] - hombroP[1]);
    const largo = (max: number) => Math.min(max, Math.max(100, d * 0.6));
    const { codo, fin } = ik(hombroP, meta, largo(L1), largo(L2), lado);
    const ang = (Math.atan2(fin[1] - codo[1], fin[0] - codo[0]) * 180) / Math.PI;
    const k = lerp(0.82, 1, edad);
    const muneca: P = [fin[0] - (fin[0] - codo[0]) * 0.1, fin[1] - (fin[1] - codo[1]) * 0.1];
    return (
      <g key={lado}>
        <Manga a={hombroP} c={codo} b={muneca} anchos={[46 * k, 36 * k, 25 * k]} ropa={ropaC} />
        <g transform={`translate(${muneca[0]} ${muneca[1]}) rotate(${ang})`}>
          <rect x={-14} y={-28 * k} width={24} height={56 * k} rx={9} fill={ropa === "chaqueta" ? "#f1ede2" : ropaC.sombra} />
        </g>
        <DibujoMano p={fin} ang={ang} tipo={pose} lado={lado} k={k} />
      </g>
    );
  };

  const h = hombro + 30;
  const cintura = 138 * ancho;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <radialGradient id="bf-piel" cx="0.6" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#ffe0bd" />
          <stop offset="0.6" stopColor={C.piel} />
          <stop offset="1" stopColor="#dca283" />
        </radialGradient>
      </defs>
      {parte !== "brazos" && (
        <g>
          {piernas !== undefined &&
            [-1, 1].map((l) => (
              <g key={l}>
                <path d={`M ${l * 62} 440 L ${l * 82} ${440 + piernas}`} stroke="#2a3348" strokeWidth={98} strokeLinecap="round" />
                <path d={`M ${l * 82} ${456 + piernas} l ${l * 52} 8`} stroke="#1a1d27" strokeWidth={54} strokeLinecap="round" />
              </g>
            ))}
          {/* cuello */}
          <rect x={-52 * ancho} y={-44} width={104 * ancho} height={86} rx={24} fill={C.pielSombra} />
          {/* torso */}
          <path
            d={`M ${-h} ${hy + 30} C ${-h} ${18 - resp * 5} ${-h * 0.55} 6 -58 4 L 58 4 C ${h * 0.55} 6 ${h} ${18 - resp * 5} ${h} ${hy + 30} L ${cintura + resp * 3} 470 L ${-cintura - resp * 3} 470 Z`}
            fill={ropaC.base}
          />
          <path d={`M ${-h} ${hy + 30} C ${-h} 20 ${-h * 0.55} 6 -58 4 L -30 30 C -90 120 -90 300 -70 470 L ${-cintura} 470 Z`} fill={ropaC.sombra} />
          <path d={`M 60 14 C ${h * 0.6} 20 ${h - 26} 40 ${h - 22} ${hy + 40}`} stroke={ropaC.luz} strokeWidth={14} fill="none" strokeLinecap="round" />
          {ropa === "cuello" && (
            <g>
              <path d="M -66 -30 Q 0 2 66 -30 L 72 22 Q 0 56 -72 22 Z" fill={ropaC.base} stroke={ropaC.sombra} strokeWidth={5} />
              <path d="M -66 -8 Q 0 26 68 -8" stroke={ropaC.luz} strokeWidth={6} fill="none" />
            </g>
          )}
          {ropa === "chaqueta" && (
            <g>
              <path d="M -60 0 L 0 190 L 60 0 Z" fill="#f4f0e4" />
              <path d="M -14 24 L 14 24 L 22 160 L 0 194 L -22 160 Z" fill="#9c2f35" />
              <path d="M -60 -4 L -112 44 L -74 80 L -100 100 L 0 222 L -20 130 Z" fill={ropaC.luz} />
              <path d="M 60 -4 L 112 44 L 74 80 L 100 100 L 0 222 L 20 130 Z" fill={ropaC.luz} />
              <circle cx={0} cy={270} r={12} fill={ropaC.sombra} />
            </g>
          )}
          {ropa === "nino" && (
            <g>
              {[150, 215, 280].map((yy) => (
                <path key={yy} d={`M ${-cintura - 22} ${yy} Q 0 ${yy + 26} ${cintura + 22} ${yy}`} stroke="#f1c24b" strokeWidth={24} fill="none" />
              ))}
              <path d="M -54 0 L 0 46 L 54 0" stroke="#f6ead0" strokeWidth={20} fill="none" strokeLinejoin="round" />
            </g>
          )}
          <Cara f={f} g={{ ...gesto, cabezaY: (gesto.cabezaY ?? 0) - resp * 4 }} k={headK} eyeK={eyeK} corte={edad < 0.5 ? "nino" : "lado"} />
        </g>
      )}
      {parte !== "cuerpo" && (
        <g>
          {brazo(-1, manoI, poseI)}
          {brazo(1, manoD, poseD)}
        </g>
      )}
    </g>
  );
};

/** Fischer de perfil, encorvado, con ciclo de caminata (mira a la derecha). */
export const Caminante: React.FC<{ f: number; x: number; suelo: number; s: number; zancada: number; periodo: number }> = ({ f, x, suelo, s, zancada, periodo }) => {
  const fase = (((f / periodo) % 1) + 1) % 1;
  const APOYO = 0.6;
  const pie = (p: number): P => {
    if (p < APOYO) return [zancada / 2 - (p / APOYO) * zancada, 0];
    const q = (p - APOYO) / (1 - APOYO);
    return [-zancada / 2 + (0.5 - Math.cos(Math.PI * q) / 2) * zancada, -46 * Math.sin(Math.PI * q)];
  };
  const bote = Math.abs(Math.sin(fase * Math.PI * 2)) * 14;
  const cadera: P = [0, -318 - bote];
  const pierna = (p: number, color: string) => {
    const t = pie(p);
    const obj: P = [t[0], t[1] - 22];
    const { codo, fin } = ik(cadera, obj, 165, 165, 1.6);
    return (
      <g>
        <path d={`M ${cadera[0]} ${cadera[1]} L ${codo[0]} ${codo[1]} L ${fin[0]} ${fin[1]}`} stroke={color} strokeWidth={60} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M ${fin[0] - 8} ${fin[1] + 6} L ${fin[0] + 52} ${fin[1] + 8}`} stroke="#1a1d27" strokeWidth={34} strokeLinecap="round" />
      </g>
    );
  };
  const balanceo = Math.sin(fase * Math.PI * 2);
  const hombro: P = [72, -548 - bote];
  const brazo = (signo: number, color: string) => {
    const obj: P = [hombro[0] - 20 + signo * balanceo * 82, hombro[1] + 268];
    const { codo, fin } = ik(hombro, obj, 150, 140, -1);
    return (
      <g>
        <path d={`M ${hombro[0]} ${hombro[1]} L ${codo[0]} ${codo[1]} L ${fin[0]} ${fin[1]}`} stroke={color} strokeWidth={56} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={fin[0] + 3} cy={fin[1] + 20} r={24} fill={C.piel} />
      </g>
    );
  };
  const resp = Math.sin((f / 30) * Math.PI * 2 * 0.32);
  const ojo = parpadeo(f, "bf-perfil");
  const cabeceo = Math.sin(fase * Math.PI * 4) * 2;
  return (
    <g transform={`translate(${x} ${suelo}) scale(${s})`}>
      {brazo(-1, "#3c2f2c")}
      {pierna((fase + 0.5) % 1, "#232b3e")}
      {pierna(fase, "#333f5a")}
      {/* abrigo encorvado; el faldon ondea */}
      <path
        d={`M ${-70} ${-300 - bote} C ${-96 - balanceo * 10} ${-420} ${-86} ${-560 - bote} ${20} ${-606 - bote - resp * 6} C ${92} ${-630 - bote} ${138} ${-586 - bote} ${126} ${-520 - bote} C ${104} ${-440} ${78} ${-340} ${94 + balanceo * 14} ${-212} Q 0 ${-190} ${-112 - balanceo * 18} ${-214} Z`}
        fill="#6e5244"
      />
      <path d={`M ${-70} ${-300 - bote} C ${-90} ${-420} ${-80} ${-550 - bote} ${16} ${-602 - bote} C ${-30} ${-520} ${-40} ${-380} ${-30} ${-204} L ${-112 - balanceo * 18} ${-214} Z`} fill="#55403a" />
      <path d={`M ${20} ${-606 - bote - resp * 6} C ${92} ${-630 - bote} ${132} ${-592 - bote} ${128} ${-540 - bote}`} stroke="#c79a72" strokeWidth={11} fill="none" strokeLinecap="round" />
      {/* cabeza gacha */}
      <g transform={`translate(${122} ${-642 - bote}) rotate(${17 + cabeceo}) scale(0.9)`}>
        <path d="M -82 -10 C -90 -120 66 -130 82 -44 L 88 -8 L 112 30 Q 108 42 88 42 L 86 74 Q 72 106 30 102 L -20 82 C -60 70 -80 40 -82 -10 Z" fill={C.piel} />
        <path d="M -82 -10 C -108 -100 -40 -138 22 -128 C 74 -124 96 -84 84 -48 C 58 -78 14 -74 -6 -66 C -10 -20 -28 26 -66 46 Z" fill={C.pelo} />
        <path d="M -40 -114 C 0 -130 50 -118 70 -86 C 30 -100 -4 -96 -30 -84 Z" fill={C.peloLuz} />
        <ellipse cx={-12} cy={6} rx={17} ry={26} fill={C.pielSombra} />
        <ellipse cx={54} cy={-6} rx={11} ry={Math.max(1, 9 * ojo * 0.75)} fill="#fffaf0" />
        <circle cx={58} cy={-4} r={6 * ojo} fill="#22150f" />
        <path d="M 32 -34 Q 58 -40 82 -20" stroke={C.pelo} strokeWidth={12} fill="none" strokeLinecap="round" />
        <path d="M 58 72 Q 72 62 84 68" stroke="#8e4a40" strokeWidth={8} fill="none" strokeLinecap="round" />
      </g>
      {/* bufanda */}
      <path d={`M ${56} ${-596 - bote} Q ${110} ${-560 - bote} ${142} ${-590 - bote}`} stroke="#d25a44" strokeWidth={40} fill="none" strokeLinecap="round" />
      <path d={`M ${70} ${-576 - bote} q ${-40 - balanceo * 16} 50 ${-70 - balanceo * 26} 66`} stroke="#d25a44" strokeWidth={28} fill="none" strokeLinecap="round" />
      {brazo(1, "#7d5e4e")}
    </g>
  );
};
