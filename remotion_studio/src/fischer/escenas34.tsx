import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Bano, C, Camara, Capa, FPS, Lampara, Polvo, SERIF, TITULAR, Vineta, kf, lerp, muelle, parpadeo, poses } from "./base";
import { Corona, Mesa, Pieza, Reloj, TipoPieza } from "./objetos";
import { Fischer, Gesto } from "./rig";
import { EscenaProps, placa } from "./escenas12";
import { eventos } from "./tiempo";

/* ---------------- ESCENA 3: Reikiavik ---------------- */
const Sovietico: React.FC<{ f: number; x: number; y: number; k: number; i: number; golpe: number }> = ({ f, x, y, k, i, golpe }) => {
  const r = Math.sin(f / 19 + i * 2) * 4;
  return (
    <g transform={`translate(${x} ${y + r + golpe * 26}) scale(${k})`}>
      <path d="M -130 420 L -118 110 Q -100 40 -40 34 L 40 34 Q 100 40 118 110 L 130 420 Z" fill="#323c55" />
      <g transform={`rotate(${golpe * (i % 2 ? 14 : -14)} 0 30)`}>
        <ellipse cx={0} cy={-36} rx={62} ry={76} fill="#323c55" />
        <path d="M -62 -52 Q -60 -124 8 -116 Q 66 -110 62 -52 Q 20 -84 -62 -52 Z" fill="#252d42" />
        <path d="M -34 -36 h 24 M 12 -36 h 24" stroke="#aebdd6" strokeWidth={8} strokeLinecap="round" opacity={parpadeo(f, `bf-sov${i}`)} />
      </g>
      <path d="M -18 40 L 0 120 L 18 40 Z" fill="#aebdd6" />
      <path d="M -6 56 L 6 56 L 10 120 L 0 134 L -10 120 Z" fill="#a8363a" />
      <path d="M 66 64 Q 112 110 124 220" stroke="#8fa3c4" strokeWidth={6} fill="none" opacity={0.6} />
    </g>
  );
};

export const Escena3: React.FC<EscenaProps> = ({ f, t }) => {
  const inicio = t.cortes[2];
  const islandia = t.w("e3", "Islandia");
  const [golpe1, golpe2] = eventos.relojes.map((e) => t.ev(e));
  const aplasto = t.w("e3", "Aplastó");
  const rompio = t.w("e3", "rompió");
  const D = eventos.derribos;
  const d0 = t.ev(D);
  const sacude = [golpe1, golpe2].reduce((a, g) => a + (f >= g ? Math.sin((f - g) * 2.2) * Math.exp(-(f - g) / 4) * 11 : 0), 0);
  const cam: Camara = {
    x: Math.sin(f / 80) * 20,
    y: sacude,
    z: kf(f, [[inicio, 1.02], [golpe1, 1.12], [aplasto - 6, 1.13], [aplasto + 10, 1.0], [880, 1.05]]),
  };
  const boton: [number, number] = [612, 1012];
  const manoD = poses(f, [760, 1150], [
    { t: islandia, v: [770, 1010] },
    { t: golpe1 - 13, v: [700, 880], s: 100 },
    { t: golpe1 - 4, v: boton, s: 340, d: 22 },
    { t: golpe1 + 16, v: [730, 1140] },
    { t: golpe2 - 13, v: [710, 890], s: 100 },
    { t: golpe2 - 4, v: boton, s: 340, d: 22 },
    { t: aplasto, v: [800, 940] },
    { t: rompio, v: [720, 900], s: 200 },
  ]);
  const manoI = poses(f, [320, 1140], [
    { t: islandia - 4, v: [360, 1000] },
    { t: golpe1 - 10, v: [300, 1150] },
    { t: aplasto + 4, v: [290, 960] },
    { t: rompio + 16, v: [330, 1120] },
  ]);
  const reto = muelle(f, golpe1 - 12);
  const triunfo = muelle(f, aplasto);
  const gesto: Gesto = {
    cejaAng: lerp(4, 17, reto) - triunfo * 9,
    cejaY: reto * 5 - triunfo * 12,
    ojos: 1 - reto * 0.2,
    miraY: kf(f, [[golpe1 - 14, 0.2], [golpe1 - 6, 0.8], [golpe1 + 4, 0]]),
    miraX: Math.sin(f / 37) * 0.3 + kf(f, [[aplasto, 0], [aplasto + 10, 0.8], [rompio, 0]]),
    boca: -0.3 * reto + triunfo * 1.1,
    abre: kf(f, [[golpe2 - 3, 0], [golpe2 + 2, 0.4], [golpe2 + 16, 0]]),
    inclina: -reto * 6 + triunfo * 9 + Math.sin(f / 23) * 2,
    giro: Math.sin(f / 45) * 0.3,
  };
  const rig = { f, x: 480, y: 920, s: 1.14, ropa: "chaqueta" as const, gesto, manoI, manoD, poseD: (f < aplasto ? "abierta" : "puno") as "abierta" | "puno", poseI: (f > aplasto ? "puno" : "abierta") as "puno" | "abierta" };
  const lado = f < golpe1 ? 1 : f < golpe2 - 20 ? -1 : f < golpe2 ? 1 : -1;
  const abatidos = muelle(f, aplasto + 8);
  const xs = [80, 185, 290, 745, 1012, 936];
  const tipos: TipoPieza[] = ["torre", "alfil", "caballo", "alfil", "torre", "rey"];
  const ultimo = d0 + (D.total - 1) * D.cada + D.caida;
  const anillo = muelle(f, ultimo - 2, 11, 130);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #5f7697, #8497b0 52%, #6c7d98)" }}>
      <Capa cam={cam} prof={0.2}>
        {/* ventanal con montanas nevadas */}
        <rect x={-80} y={500} width={1240} height={470} fill="#b8cbe0" />
        <path d="M -80 900 L 160 660 L 300 800 L 520 590 L 760 830 L 900 700 L 1160 900 V 970 H -80 Z" fill="#7089a8" />
        <path d="M 160 660 L 205 705 L 170 695 L 150 718 L 118 702 Z M 520 590 L 588 658 L 545 645 L 520 675 L 486 648 L 456 654 Z M 900 700 L 952 738 L 912 730 L 890 750 L 858 742 Z" fill="#f2f7ff" />
        {new Array(70).fill(0).map((_, i) => (
          <circle key={i} cx={random(`bf-n${i}`) * 1200 - 60} cy={500 + ((random(`bf-ny${i}`) * 450 + f * (1 + random(`bf-nv${i}`) * 1.5)) % 450)} r={2 + random(`bf-nr${i}`) * 3} fill="#fff" opacity={0.75} />
        ))}
      </Capa>
      <Capa cam={cam} prof={0.4}>
        <path d="M -80 480 H 1160 M -80 980 H 1160 M 130 480 V 980 M 540 480 V 980 M 950 480 V 980" stroke="#44526e" strokeWidth={20} />
        <path d="M -100 420 Q 70 700 -30 1200 H -200 Z M 1180 420 Q 1010 700 1110 1200 H 1280 Z" fill="#8d3f47" />
      </Capa>
      <Capa cam={cam} prof={0.7}>
        <Sovietico f={f} x={145} y={850} k={1.02} i={0} golpe={abatidos} />
        <Sovietico f={f} x={905} y={830} k={1.1} i={1} golpe={abatidos} />
        <Sovietico f={f} x={790} y={930} k={0.8} i={2} golpe={abatidos} />
      </Capa>
      <Capa cam={cam} prof={0.45}>
        <Lampara f={f} x={480} y={470} alcance={880} ancho={500} />
      </Capa>
      <Capa cam={cam} prof={1}>
        <Fischer {...rig} parte="cuerpo" />
        <Mesa y={1110} color="#7f4b30" />
        <Reloj x={542} y={1176} k={0.96} giro={(f - inicio) * 11} lado={lado} />
        {xs.map((px, i) => {
          const ini = d0 + i * D.cada;
          const k = kf(f, [[ini, 0], [ini + D.caida, 1]]);
          const dir = px < 540 ? -1 : 1;
          const signo = i === 4 ? -1 : i === 5 ? -1 : dir;
          return <Pieza key={i} tipo={tipos[i]} x={px} y={(i === 5 ? 1262 : 1190) - Math.sin(Math.PI * k) * 26} h={i === 5 ? 140 : 112} negra rot={signo * k * k * 90} pivote={signo * 24} />;
        })}
        {f >= ultimo - 2 && (
          <g transform={`translate(866 1238) scale(${anillo * (1 + Math.sin(f / 5) * 0.04)})`}>
            <ellipse rx={112} ry={58} fill="none" stroke="#fff" strokeWidth={18} opacity={0.55} />
            <ellipse rx={112} ry={58} fill="none" stroke={C.rojo} strokeWidth={11} />
            <ellipse rx={134} ry={74} fill="none" stroke={C.rojo} strokeWidth={5} strokeDasharray="34 26" strokeDashoffset={-f * 2} />
          </g>
        )}
        <Fischer {...rig} parte="brazos" />
        {[golpe1, golpe2].map(
          (g) =>
            f >= g &&
            f < g + 9 && (
              <g key={g} opacity={1 - (f - g) / 9} stroke="#ffe6a8" strokeWidth={10} strokeLinecap="round">
                {[-160, -125, -90, -55, -20].map((a) => {
                  const c = Math.cos((a * Math.PI) / 180);
                  const s = Math.sin((a * Math.PI) / 180);
                  const r = 70 + (f - g) * 9;
                  return <line key={a} x1={612 + c * r} y1={1000 + s * r} x2={612 + c * (r + 44)} y2={1000 + s * (r + 44)} />;
                })}
              </g>
            ),
        )}
      </Capa>
      <Capa cam={cam} prof={1.5}>
        <Polvo f={f} x={480} y={480} alto={780} ancho={420} semilla="r" />
      </Capa>
      <Bano x={500} y={790} r={590} />
      <Vineta />
      {f < aplasto - 2 ? (
        <div style={{ position: "absolute", top: 210, width: 1080, display: "flex", justifyContent: "center", scale: String(muelle(f, inicio + 6)) }}>
          <div style={{ ...placa, fontSize: 66, letterSpacing: 3 }}>1972 • REIKIAVIK</div>
        </div>
      ) : (
        <div style={{ position: "absolute", top: 120, width: 1080, display: "flex", justifyContent: "center", scale: String(0.7 + 0.3 * muelle(f, aplasto - 2, 12, 150)) }}>
          <div style={{ ...placa, width: 880, padding: "18px 20px 22px", background: "rgba(22,29,44,0.94)" }}>
            <div style={{ fontSize: 50, color: C.ambar, letterSpacing: 2 }}>CAMINO AL TÍTULO (1971)</div>
            <div style={{ fontSize: 176, lineHeight: 1.04, fontFamily: SERIF, color: "#fff" }}>6 - 0</div>
            <div style={{ fontSize: 50, fontFamily: TITULAR }}>6-0 A TAIMANOV Y A LARSEN</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------------- ESCENA 4: paranoia y corona ---------------- */
const Ojos: React.FC<{ f: number; x: number; y: number; k: number; i: number; ap: number }> = ({ f, x, y, k, i, ap }) => {
  const abre = parpadeo(f + i * 23, `bf-vig${i}`) * ap;
  const dx = Math.max(-9, Math.min(9, (540 - x) / 50));
  const dy = Math.max(-5, Math.min(5, (540 - y) / 60));
  return (
    <g transform={`translate(${x + Math.sin(f / 17 + i) * 8} ${y + Math.cos(f / 23 + i) * 6}) scale(${k})`} opacity={ap}>
      <ellipse cx={0} cy={0} rx={96} ry={56} fill="#141c30" opacity={0.6} />
      {[-36, 36].map((ex) => (
        <g key={ex}>
          <path d={`M ${ex - 30} 0 Q ${ex} ${-28 * abre} ${ex + 30} 0 Q ${ex} ${22 * abre} ${ex - 30} 0 Z`} fill="#ffe7a6" />
          <circle cx={ex + dx} cy={dy * abre} r={9 * abre} fill="#5a1414" />
        </g>
      ))}
    </g>
  );
};

/** Caida de la corona: spring subamortiguado reflejado contra el suelo. */
export const caidaCorona = (f: number, inicio: number) => {
  const { masa: m, rigidez: k, amortiguacion: c } = eventos.corona;
  const t = Math.max(0, f - inicio) / FPS;
  const w0 = Math.sqrt(k / m);
  const z = c / (2 * Math.sqrt(k * m));
  const w1 = w0 * Math.sqrt(1 - z * z);
  // misma respuesta que spring() (0 -> 1), evaluada en continuo
  const resto = Math.exp(-z * w0 * t) * (Math.cos(w1 * t) + ((z * w0) / w1) * Math.sin(w1 * t));
  return 1 - Math.abs(resto);
};

export const Escena4: React.FC<EscenaProps> = ({ f, t }) => {
  const inicio = t.cortes[3];
  const paranoia = t.w("e4", "paranoia");
  const renuncio = t.w("e4", "Renunció");
  const corona = t.ev(eventos.corona);
  const millones = t.w("e4", "millones");
  const desaparecio = t.w("e4", "desapareció");
  const panico = muelle(f, paranoia - 8, 12, 110);
  const temblor = panico * (1 - muelle(f, desaparecio));
  const jx = Math.sin(f * 2.3) * 3.5 * temblor;
  const cam: Camara = { x: Math.sin(f / 50) * 18 + jx, y: 0, z: kf(f, [[inicio, 1.0], [paranoia, 1.04], [renuncio, 1.12], [millones, 1.05], [1120, 1.0]]) };
  const agarra = (lado: number): [number, number] => [540 + lado * 150 + jx + Math.sin(f / 3 + lado) * 4 * temblor, 520 + Math.cos(f / 4) * 6 * temblor];
  const manoD = poses(f, [720, 930], [
    { t: inicio + 10, v: [630, 760] },
    { t: paranoia - 9, v: agarra(1), s: 160 },
    { t: desaparecio + 6, v: [640, 880], s: 70 },
  ]);
  const manoI = poses(f, [360, 930], [
    { t: inicio + 10, v: [450, 760] },
    { t: paranoia - 6, v: agarra(-1), s: 160 },
    { t: desaparecio + 6, v: [440, 880], s: 70 },
  ]);
  const huye = muelle(f, desaparecio + 4, 20, 40);
  const gesto: Gesto = {
    cejaY: -panico * 20,
    cejaAng: lerp(9, -17, panico),
    ojos: 1 + panico * 0.35 - huye * 0.55,
    pupila: 1 + panico * 0.75,
    miraX: panico * Math.sin(Math.floor(f / 9) * 2.4) * 0.95,
    miraY: panico * Math.cos(Math.floor(f / 9) * 1.7) * 0.5 + kf(f, [[corona + 4, 0], [corona + 12, 0.9], [millones, 0]]),
    boca: -panico * 0.6,
    abre: panico * (0.4 + Math.sin(f / 6) * 0.1) * (1 - huye),
    inclina: Math.sin(f / 9) * 5 * temblor + huye * 10,
    giro: panico * Math.sin(f / 21) * 0.6,
    cabezaY: huye * 24,
  };
  const s = 0.92;
  const oy = 656;
  const cae = f >= corona ? caidaCorona(f, corona) : 0;
  const cx = lerp(540 + jx, 868, Math.min(1, Math.max(0, (f - corona) / 40)));
  const cy = lerp(oy - 284, 1238, cae);
  const crot = kf(f, [[corona, 0], [corona + 9, 44], [corona + 25, -18], [corona + 40, 14], [corona + 56, 9]]);
  const apOjos = muelle(f, paranoia - 14, 18, 60);
  const rig = { f, x: 540 + jx, y: oy, s, ropa: "cuello" as const, gesto, manoI, manoD, poseI: "abierta" as const, poseD: "abierta" as const };
  const fundido = 1 - huye * 0.55;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #43597c, #647796 50%, #76849b)" }}>
      <Capa cam={cam} prof={0.2}>
        {/* espiral de tormenta */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} cx={540} cy={760} r={250 + i * 135} fill="none" stroke="#c3d0e4" strokeWidth={34} strokeDasharray={`${190 + i * 40} ${150 + i * 20}`} opacity={0.11 + panico * 0.05} transform={`rotate(${(f * (i % 2 ? 0.7 : -0.55) * (1 + panico)) % 360} 540 760)`} />
        ))}
      </Capa>
      <Capa cam={cam} prof={0.5}>
        {[[140, 560, 0.95], [920, 500, 1.1], [150, 980, 1.15], [935, 900, 0.85], [800, 1090, 0.62], [270, 390, 0.62], [820, 330, 0.55]].map(([x, y, k], i) => (
          <Ojos key={i} f={f} x={x} y={y} k={k} i={i} ap={apOjos * muelle(f, paranoia - 14 + i * 5)} />
        ))}
      </Capa>
      <Capa cam={cam} prof={0.65}>
        {/* sombras que avanzan desde los lados */}
        {[-1, 1].map((l) => {
          const dx = 540 + l * (690 - panico * 90 + Math.sin(f / 13 + l) * 18);
          return <path key={l} d={`M ${dx + l * 500} 300 H ${dx + l * 60} Q ${dx - l * 70} 620 ${dx + l * 30} 800 Q ${dx - l * 100} 1010 ${dx} 1270 H ${dx + l * 500} Z`} fill="#1c2540" opacity={0.55 * panico} />;
        })}
      </Capa>
      <Capa cam={cam} prof={0.45}>
        <Lampara f={f} x={540} y={232} alcance={1060} ancho={470} fuerza={1 - temblor * 0.18 * (Math.sin(f * 1.7) > 0.6 ? 1 : 0)} />
      </Capa>
      <Capa cam={cam} prof={1}>
        {/* suelo */}
        <path d="M -200 1150 H 1280 V 2100 H -200 Z" fill="#5a6478" />
        {[1150, 1215, 1300, 1420, 1600].map((y) => (
          <path key={y} d={`M -200 ${y} H 1280`} stroke="#7e8aa2" strokeWidth={5} />
        ))}
        <ellipse cx={540} cy={1245} rx={300} ry={44} fill="#ffc766" opacity={0.28} />
        <ellipse cx={540} cy={1250} rx={180} ry={24} fill="#1c2540" opacity={0.45} />
        <g opacity={fundido}>
          <Fischer {...rig} parte="todo" piernas={190} />
        </g>
        {/* billetes que rechaza */}
        {f >= millones - 4 &&
          new Array(9).fill(0).map((_, i) => {
            const k = Math.max(0, f - millones + 4 - i * 2);
            const l = i % 2 ? 1 : -1;
            return (
              <g key={i} transform={`translate(${540 + l * (170 + k * (6 + random(`bf-b${i}`) * 6))} ${930 + i * 24 - k * 5 + k * k * 0.16}) rotate(${k * l * 7 + i * 30})`} opacity={k > 0 ? kf(k, [[0, 0], [4, 1], [30, 1], [44, 0]]) : 0}>
                <rect x={-56} y={-30} width={112} height={60} rx={7} fill="#8fc08a" stroke="#3f6b45" strokeWidth={5} />
                <text y={13} textAnchor="middle" fontFamily={SERIF} fontSize={40} fontWeight={700} fill="#2f5536">$</text>
              </g>
            );
          })}
        {f >= inicio && <Corona x={f < corona ? 540 + jx + Math.sin(f / 30) * 4 : cx} y={f < corona ? oy - 284 + Math.sin((f / 30) * Math.PI * 0.6) * -5 : cy} rot={f < corona ? -4 : crot} k={(f < corona ? muelle(f, inicio + 8) : 1) * 0.9} />}
      </Capa>
      <Capa cam={cam} prof={1.5}>
        <Polvo f={f} x={540} y={250} alto={940} ancho={420} semilla="s" />
      </Capa>
      <Bano x={540} y={560} r={560} fuerza={0.32} />
      <Vineta fuerza={0.3 + panico * 0.2} />
      <div style={{ position: "absolute", top: 150, width: 1080, display: "flex", justifyContent: "center", scale: String(muelle(f, renuncio - 2)) }}>
        <div style={{ ...placa, fontSize: 46, fontFamily: TITULAR }}>1975 · RENUNCIA AL TÍTULO</div>
      </div>
    </AbsoluteFill>
  );
};
