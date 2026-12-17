import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Bano, C, Camara, Capa, SERIF, Vineta, kf, lerp, muelle, Polvo } from "./base";
import { Caminante } from "./rig";
import { EscenaProps, placa } from "./escenas12";

/* ---------------- ESCENA 5: caminata bajo la lluvia ---------------- */
const PERIODO = 40;
const ZANCADA = 170;
const ESCALA = 1.02;
/** Velocidad del suelo: igual a la del pie en apoyo para que no patine. */
const VEL = (ZANCADA / (0.6 * PERIODO)) * ESCALA;

const mod = (a: number, n: number) => ((a % n) + n) % n;

const Lluvia: React.FC<{ f: number; n: number; largo: number; vel: number; op: number; semilla: string }> = ({ f, n, largo, vel, op, semilla }) => (
  <g stroke="#e4efff" strokeLinecap="round" opacity={op}>
    {new Array(n).fill(0).map((_, i) => {
      const x = mod(random(`${semilla}x${i}`) * 1400 - f * vel * 0.22, 1400) - 160;
      const y = mod(random(`${semilla}y${i}`) * 2100 + f * vel * (0.8 + random(`${semilla}v${i}`) * 0.4), 2100) - 100;
      return <line key={i} x1={x} y1={y} x2={x - largo * 0.22} y2={y + largo} strokeWidth={2 + random(`${semilla}w${i}`) * 2} />;
    })}
  </g>
);

export const Escena5: React.FC<EscenaProps> = ({ f, t }) => {
  const inicio = t.cortes[4];
  const fin = t.cortes[5];
  const arresto = t.w("e5", "arresto");
  const volvio = t.w("e5", "volvió");
  const fria = t.w("e5", "fría");
  const d = f - inicio;
  const cam: Camara = { x: Math.sin(f / 90) * 14, y: 0, z: kf(f, [[inicio, 1.0], [fin, 1.08]]) };
  const casas = ["#c4584a", "#e0b154", "#4f938c", "#7b6aa8", "#d5d0c0", "#547fb0"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #5b6d88, #8696ad 45%, #a4b1c3 70%)" }}>
      <Capa cam={cam} prof={0.15}>
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={mod(i * 340 - d * 0.7, 1600) - 260} cy={260 + (i % 3) * 110} rx={300} ry={80} fill="#54647f" opacity={0.55} />
        ))}
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M ${mod(i * 700 - d * 0.5, 2100) - 700} 990 l 260 -270 l 90 60 l 120 -130 l 300 340 Z`} fill="#687e9c" />
        ))}
      </Capa>
      <Capa cam={cam} prof={0.4}>
        {/* iglesia de Reikiavik y casas de colores */}
        <g transform={`translate(${860 - d * 1.1} 990)`}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={-28 - i * 24} y={-330 + i * 46} width={22} height={330 - i * 46} fill="#d3d8e0" />
              <rect x={28 + i * 24 - 22} y={-330 + i * 46} width={22} height={330 - i * 46} fill="#d3d8e0" />
            </g>
          ))}
          <path d="M -28 0 V -370 L 0 -430 L 28 -370 V 0 Z" fill="#e6e9ef" />
        </g>
        {new Array(12).fill(0).map((_, i) => {
          const x = mod(i * 190 - d * 2.2, 2280) - 260;
          const h = 110 + random(`bf-casa${i}`) * 90;
          return (
            <g key={i} transform={`translate(${x} 1090)`}>
              <rect x={0} y={-h} width={180} height={h} fill={casas[i % 6]} />
              <path d={`M -10 ${-h} L 90 ${-h - 80} L 190 ${-h} Z`} fill="#3c4258" />
              {[28, 110].map((wx) => (
                <rect key={wx} x={wx} y={-h + 30} width={40} height={46} fill={random(`bf-luz${i}${wx}`) > 0.4 ? "#ffd884" : "#46556f"} stroke="#f4efe2" strokeWidth={5} />
              ))}
            </g>
          );
        })}
      </Capa>
      <Capa cam={cam} prof={0.6}>
        <Lluvia f={f} n={130} largo={34} vel={24} op={0.32} semilla="bf-lf" />
      </Capa>
      <Capa cam={cam} prof={1}>
        <rect x={-200} y={1085} width={1480} height={1000} fill="#46536b" />
        <rect x={-200} y={1085} width={1480} height={20} fill="#9aa8bd" />
        {new Array(12).fill(0).map((_, i) => {
          const x = mod(i * 160 - d * VEL, 1920) - 260;
          return <path key={i} d={`M ${x} 1105 L ${x - 90} 1320`} stroke="#2f3a52" strokeWidth={6} />;
        })}
        {[0, 1, 2, 3].map((i) => {
          const x = mod(i * 520 - d * VEL, 2080) - 300;
          return (
            <g key={i}>
              <ellipse cx={x} cy={1262} rx={150} ry={22} fill="#93a9c8" opacity={0.7} />
              <ellipse cx={x} cy={1262} rx={40 + ((f * 3 + i * 17) % 80)} ry={8 + ((f * 3 + i * 17) % 80) / 9} fill="none" stroke="#dbe8fa" strokeWidth={3} opacity={1 - ((f * 3 + i * 17) % 80) / 80} />
            </g>
          );
        })}
        {/* farola calida */}
        {[0, 1].map((i) => {
          const x = mod(i * 900 + 760 - d * VEL, 1800) - 360;
          return (
            <g key={i}>
              <path d={`M ${x - 100} 446 L ${x - 40} 446 L ${x + 250} 1200 L ${x - 430} 1200 Z`} fill="#ffc766" opacity={0.27} />
              <ellipse cx={x - 90} cy={1200} rx={340} ry={40} fill="#ffc766" opacity={0.32} />
              <path d={`M ${x + 40} 1140 V 420 Q ${x + 40} 380 ${x - 60} 400`} stroke="#252c40" strokeWidth={22} fill="none" />
              <path d={`M ${x - 118} 450 L ${x - 98} 392 L ${x - 42} 392 L ${x - 22} 450 Z`} fill="#252c40" />
              <circle cx={x - 70} cy={448} r={90} fill="#ffdf9a" opacity={0.4} />
              <ellipse cx={x - 70} cy={448} rx={40} ry={16} fill="#fff4d2" />
            </g>
          );
        })}
        <ellipse cx={500} cy={1232} rx={170} ry={24} fill="#1d2438" opacity={0.5} />
        <Caminante f={d} x={470} suelo={1226} s={ESCALA} zancada={ZANCADA} periodo={PERIODO} />
        {new Array(16).fill(0).map((_, i) => {
          const ciclo = mod(f + i * 5, 14);
          const x = random(`bf-sp${i}${Math.floor((f + i * 5) / 14)}`) * 1080;
          const y = 1150 + random(`bf-spy${i}`) * 180;
          return <path key={i} d={`M ${x - ciclo * 2} ${y - ciclo} q ${ciclo * 2} ${-ciclo} ${ciclo * 4} 0`} stroke="#e4efff" strokeWidth={3} fill="none" opacity={1 - ciclo / 14} />;
        })}
        {/* orden de arresto arrastrada por el viento */}
        {f >= arresto - 20 && f < arresto + 70 && (
          <g transform={`translate(${kf(f, [[arresto - 20, 1220], [arresto, 850], [arresto + 40, 770], [arresto + 70, -260]])} ${405 + Math.sin(f / 7) * 26}) rotate(${Math.sin(f / 9) * 9})`}>
            <rect x={-150} y={-100} width={300} height={200} fill="#efe3c2" stroke="#8a6a40" strokeWidth={6} />
            <text y={-38} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={38} fill="#8d2a22">ORDEN DE</text>
            <text y={8} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={46} fill="#8d2a22">ARRESTO</text>
            <path d="M -110 38 h 220 M -110 66 h 160" stroke="#8a7a5c" strokeWidth={9} />
          </g>
        )}
      </Capa>
      <Capa cam={cam} prof={1.6}>
        <Lluvia f={f} n={110} largo={70} vel={42} op={0.55} semilla="bf-lc" />
        <Polvo f={f} x={700} y={460} alto={700} ancho={330} n={24} semilla="t" />
      </Capa>
      <Bano x={560} y={620} r={640} fuerza={0.22} />
      <Vineta />
      <div style={{ position: "absolute", top: 180, width: 1080, display: "flex", justifyContent: "center", scale: String(muelle(f, f < fria - 20 ? volvio : fria - 20)) }}>
        <div style={{ ...placa, fontSize: 56, letterSpacing: 4 }}>ISLANDIA · 2005</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- ESCENA 6: las 64 casillas ---------------- */
const CELDA = 114;
const X0 = 84;
const Y0 = 348;

export const Escena6: React.FC<EscenaProps> = ({ f, t }) => {
  const inicio = t.cortes[5];
  const sesenta = t.w("e6", "sesenta");
  const tablero = t.w("e6", "tablero");
  const odiando = t.w("e6", "odiando");
  const finFrase = odiando + 24;
  const desde = inicio + 8;
  const hasta = tablero + 6;
  const apagaResto = (i: number) => kf(f, [[tablero + 12 + (i % 16), 1], [odiando + 2 + (i % 16), 0]]);
  const ultima = kf(f, [[finFrase - 8, 1], [finFrase + 12, 0]]);
  const cam: Camara = { x: Math.sin(f / 80) * 9, y: Math.cos(f / 95) * 6, z: kf(f, [[inicio, 1.045], [finFrase, 1.0]]) };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #5a7090, #7586a0 55%, #63728c)" }}>
      <Capa cam={cam} prof={0.3}>
        {new Array(16).fill(0).map((_, i) => (
          <rect key={i} x={-200 + i * 96} y={-200} width={88} height={2320} fill={i % 2 ? "#8b6248" : "#80583f"} opacity={0.55} />
        ))}
      </Capa>
      <Capa cam={cam} prof={1}>
        <rect x={X0 - 16} y={Y0 + 18} width={8 * CELDA + 64} height={8 * CELDA + 64} rx={24} fill="#000" opacity={0.25} />
        <rect x={X0 - 32} y={Y0 - 32} width={8 * CELDA + 64} height={8 * CELDA + 64} rx={22} fill="#6e4029" stroke="#c98d57" strokeWidth={8} />
        {new Array(64).fill(0).map((_, i) => {
          const c = i % 8;
          const r = Math.floor(i / 8);
          const enc = desde + (i / 63) * (hasta - desde - 6);
          const luz = muelle(f, enc, 16, 160) * (i === 63 ? ultima : apagaResto(i));
          const oscura = (c + r) % 2 === 1;
          return (
            <g key={i} transform={`translate(${X0 + c * CELDA} ${Y0 + r * CELDA})`}>
              <rect width={CELDA} height={CELDA} fill={oscura ? "#8a5b3f" : "#d9bf91"} />
              <rect x={3} y={3} width={CELDA - 6} height={CELDA - 6} rx={8} fill={oscura ? "#f2a93b" : "#ffdf8c"} opacity={luz} />
              <rect x={3} y={3} width={CELDA - 6} height={CELDA - 6} rx={8} fill="none" stroke="#fff6d4" strokeWidth={5} opacity={luz} />
              <text x={CELDA / 2} y={CELDA / 2 + 15} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={44} fill={luz > 0.4 ? "#3a2415" : oscura ? "#f6e6c4" : "#5a3a24"}>
                {String(i + 1).padStart(2, "0")}
              </text>
            </g>
          );
        })}
        {/* resplandor de la ultima casilla */}
        <circle cx={X0 + 7.5 * CELDA} cy={Y0 + 7.5 * CELDA} r={150} fill="url(#bf-halo6)" opacity={muelle(f, hasta - 6) * ultima} />
        <defs>
          <radialGradient id="bf-halo6">
            <stop offset="0" stopColor="#fff0c0" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb84a" stopOpacity="0" />
          </radialGradient>
        </defs>
      </Capa>
      <Capa cam={cam} prof={1.6}>
        <Polvo f={f} x={540} y={150} alto={1150} ancho={520} n={60} semilla="u" />
      </Capa>
      <Bano x={540 + Math.sin(f / 40) * 90} y={760} r={760} fuerza={lerp(0.2, 0.08, 1 - ultima)} />
      <Vineta fuerza={0.4} />
      <div style={{ position: "absolute", top: 130, width: 1080, display: "flex", justifyContent: "center", scale: String(muelle(f, sesenta - 4)), opacity: kf(f, [[t.cortes[6] - 20, 1], [t.cortes[6] - 11, 0]]) }}>
        <div style={{ ...placa, fontSize: 54, padding: "14px 36px" }}>
          <span style={{ color: C.ambar }}>64</span> AÑOS · <span style={{ color: C.ambar }}>64</span> CASILLAS
        </div>
      </div>
    </AbsoluteFill>
  );
};
