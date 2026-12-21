import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Bano, C, Camara, Capa, Lampara, Polvo, SERIF, TITULAR, Vineta, kf, lerp, muelle, poses } from "./base";
import { Mesa, Pieza, Reloj, TipoPieza } from "./objetos";
import { Fischer, Gesto } from "./rig";
import { Tiempos, eventos } from "./tiempo";

export type EscenaProps = { f: number; t: Tiempos };

const Rotulo: React.FC<{ x: number; y: number; k: number; children: React.ReactNode }> = ({ x, y, k, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 1080 - 2 * x, display: "flex", justifyContent: "center", opacity: Math.min(1, k * 1.4), translate: `0px ${(1 - k) * -60}px`, scale: String(0.85 + 0.15 * k) }}>
    {children}
  </div>
);

export const placa: React.CSSProperties = {
  fontFamily: TITULAR,
  fontWeight: 700,
  color: C.marfil,
  background: "rgba(28,36,51,0.86)",
  border: `4px solid ${C.oro}`,
  borderRadius: 22,
  padding: "16px 40px",
  textAlign: "center",
  whiteSpace: "nowrap",
  boxShadow: "0 14px 34px rgba(10,16,30,0.35)",
};

/* ---------------- ESCENA 1: el rey derribado ---------------- */
export const Escena1: React.FC<EscenaProps> = ({ f, t }) => {
  const golpe = t.ev(eventos.golpeRey);
  const aterriza = golpe + eventos.reyCaeFrames;
  const perfecto = t.w("e1", "perfección");
  const terminar = t.w("e1", "terminar");
  const piezas = t.w("e1", "piezas");
  const temblor = f >= aterriza ? Math.sin((f - aterriza) * 2.4) * Math.exp(-(f - aterriza) / 5) * 14 : 0;
  const cam: Camara = {
    x: Math.sin(f / 70) * 16 + temblor,
    y: kf(f, [[0, 0], [golpe, -6], [200, 6]]),
    z: kf(f, [[0, 1.02], [golpe - 8, 1.09], [golpe + 8, 1.04], [210, 1.09]]),
  };
  const manoD = poses(f, [712, 1062], [
    { t: 10, v: [684, 1010] },
    { t: perfecto - 4, v: [722, 992] },
    { t: terminar, v: [560, 960], s: 90 },
    { t: golpe - 5, v: [940, 1078], s: 320, d: 20 },
    { t: golpe + 16, v: [790, 1150] },
    { t: piezas, v: [700, 1180] },
  ]);
  const manoI = poses(f, [352, 1180], [
    { t: perfecto - 8, v: [330, 1010] },
    { t: terminar + 4, v: [350, 1170] },
    { t: golpe + 20, v: [300, 1140] },
    { t: piezas, v: [392, 1000] },
  ]);
  const enfado = muelle(f, terminar);
  const orgullo = muelle(f, perfecto) * (1 - enfado);
  const gesto: Gesto = {
    cejaY: -orgullo * 14 + enfado * 6,
    cejaAng: 6 + enfado * 13 - orgullo * 6,
    ojos: 1 - enfado * 0.14,
    miraX: kf(f, [[0, 0.8], [perfecto - 6, 0.8], [perfecto + 4, 0], [terminar, 0], [terminar + 8, 0.9], [golpe + 14, 0.9], [golpe + 26, 0]]),
    miraY: kf(f, [[0, 0.8], [perfecto - 6, 0.8], [perfecto + 4, -0.1], [terminar, 0], [terminar + 8, 0.8], [golpe + 14, 0.8], [golpe + 26, 0]]),
    boca: orgullo * 0.9 - enfado * 0.75,
    abre: kf(f, [[golpe - 4, 0], [golpe + 2, 0.55], [golpe + 18, 0]]),
    inclina: -orgullo * 4 + enfado * 5 - muelle(f, piezas) * 8,
    giro: kf(f, [[0, 0.45], [perfecto, 0], [terminar + 8, 0.5], [golpe + 24, 0]]),
  };
  const caida = kf(f, [[golpe, 0], [aterriza, 1]]);
  const rebote = f > aterriza ? Math.abs(Math.sin(Math.min(1, (f - aterriza) / eventos.reyRebote) * Math.PI)) : 0;
  const reyRot = caida * caida * 93 - rebote * 12;
  const reyX = 752 + caida * 34;
  const reyY = 1196 - Math.sin(Math.PI * caida) * 70 - rebote * 10 + caida * 8;
  const rig = { f, x: 510, y: 880, s: 1.2, ropa: "cuello" as const, gesto, manoI, manoD, poseD: (f < terminar ? "pinza" : "abierta") as "pinza" | "abierta", poseI: (f > piezas ? "puno" : "abierta") as "puno" | "abierta" };
  const flash = kf(f, [[golpe - 1, 0], [golpe + 2, 1], [golpe + 14, 0]]);
  const tiembla = (i: number) => (f > piezas ? Math.sin((f - piezas) * 1.3 + i) * 9 * Math.exp(-(f - piezas) / 14) : 0);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.pizarraOsc}, ${C.pizarra} 45%, ${C.tormenta})` }}>
      <Capa cam={cam} prof={0.3}>
        {/* pared con damero gigante y ventana de tormenta */}
        {new Array(40).fill(0).map((_, i) => (
          <rect key={i} x={-100 + (i % 5) * 256 + (Math.floor(i / 5) % 2) * 128} y={-100 + Math.floor(i / 5) * 176} width={128} height={176} fill="#fff" opacity={0.045} />
        ))}
        <rect x={60} y={560} width={250} height={340} rx={12} fill="#9fb4cc" stroke="#38455e" strokeWidth={18} />
        <path d="M 185 560 V 900 M 60 730 H 310" stroke="#38455e" strokeWidth={10} />
      </Capa>
      <Capa cam={cam} prof={0.6}>
        <rect x={760} y={690} width={380} height={22} fill="#7a4a30" />
        <Pieza tipo="caballo" x={830} y={690} h={110} negra />
        <Pieza tipo="torre" x={920} y={690} h={90} />
        <Pieza tipo="alfil" x={1000} y={690} h={120} negra />
        <rect x={770} y={470} width={210} height={140} fill="#d9c7a0" stroke="#5a3a28" strokeWidth={12} />
        <path d="M 790 590 L 840 520 L 880 560 L 920 500 L 965 590 Z" fill="#7a8ea6" />
      </Capa>
      <Capa cam={cam} prof={0.45}>
        <Lampara f={f} x={540} y={430} alcance={900} ancho={520} fuerza={1 + flash * 0.25} />
      </Capa>
      <Capa cam={cam} prof={1}>
        <Fischer {...rig} parte="cuerpo" />
        <Mesa y={1110} />
        <Pieza tipo="torre" x={262 + tiembla(1)} y={1180} h={104} negra />
        <Pieza tipo="peon" x={366 + tiembla(2)} y={1226} h={92} />
        <Pieza tipo="alfil" x={618 + tiembla(3)} y={1158} h={112} negra />
        <Pieza tipo="peon" x={858 + tiembla(4)} y={1160} h={84} negra />
        <Pieza tipo="caballo" x={190 + tiembla(5)} y={1262} h={108} />
        {f < golpe && <Pieza tipo="rey" x={reyX} y={reyY} h={160} rot={reyRot} pivote={24} />}
        <Fischer {...rig} parte="brazos" />
        {f >= golpe && <Pieza tipo="rey" x={reyX} y={reyY} h={160} rot={reyRot} pivote={24} />}
        {f >= golpe - 3 && f < golpe + 8 && (
          <g opacity={kf(f, [[golpe - 3, 0], [golpe, 0.9], [golpe + 8, 0]])} stroke="#fff3cf" strokeWidth={9} fill="none" strokeLinecap="round">
            <path d="M 600 960 Q 800 940 940 1040" />
            <path d="M 610 1010 Q 780 1000 890 1070" />
          </g>
        )}
        {f >= aterriza && f < aterriza + 12 &&
          new Array(10).fill(0).map((_, i) => {
            const a = Math.PI + random(`bf-chispa${i}`) * Math.PI;
            const d = (f - aterriza) * (6 + random(`bf-ch${i}`) * 8);
            return <circle key={i} cx={900 + Math.cos(a) * d} cy={1196 + Math.sin(a) * d * 0.7} r={7} fill="#ffe2a0" opacity={1 - (f - aterriza) / 12} />;
          })}
      </Capa>
      <Capa cam={cam} prof={1.5}>
        <Polvo f={f} x={540} y={440} alto={820} ancho={430} />
      </Capa>
      <Bano x={560} y={780} r={620} fuerza={0.3 + flash * 0.12} />
      <Vineta />
      <Rotulo x={60} y={170} k={f < 0 ? kf(f, [[-10, 0], [-1, 1]]) : 1}>
        <div style={{ ...placa, fontFamily: SERIF, fontSize: 70, letterSpacing: 5 }}>BOBBY FISCHER</div>
      </Rotulo>
    </AbsoluteFill>
  );
};

/* ---------------- ESCENA 2: Brooklyn, 6 y 15 anos ---------------- */
const RANURAS: [number, number][] = [[300, 1180], [400, 1222], [500, 1176], [610, 1232], [700, 1186], [800, 1224], [250, 1250], [870, 1178]];

export const Escena2: React.FC<EscenaProps> = ({ f, t }) => {
  const inicio = t.cortes[1];
  const quince = t.w("e2", "quince") - 8; // cambia al aparecer el subtitulo "A los quince"
  const folleto = t.w("e2", "folleto");
  const maestro = t.w("e2", "maestro");
  const J = eventos.jugadas;
  const j0 = t.ev(J);
  const crece = muelle(f, quince - 2, 13, 90);
  const cam: Camara = { x: kf(f, [[inicio, 34], [quince, -16], [520, -34]]), y: Math.sin(f / 60) * 6, z: kf(f, [[inicio, 1.04], [quince, 1.1], [quince + 14, 1.03], [520, 1.09]]) };

  // cada jugada: una pieza viaja a otra casilla y la mano la acompana
  const tipos: TipoPieza[] = ["peon", "caballo", "torre", "alfil", "peon", "rey"];
  const posPieza = (p: number): [number, number, number] => {
    let actual = RANURAS[p];
    let alto = 0;
    for (let i = 0; i < J.total; i++) {
      if (i % 6 !== p) continue;
      const fin = j0 + i * J.cada;
      const destino = RANURAS[(p + (Math.floor(i / 6) % 2 === 0 ? 2 : 0)) % 8];
      const k = kf(f, [[fin - 10, 0], [fin, 1]]);
      if (f > fin - 10) {
        const origen = actual;
        actual = [lerp(origen[0], destino[0], k), lerp(origen[1], destino[1], k)];
        alto = Math.sin(Math.PI * k) * 60;
      }
    }
    return [actual[0], actual[1], alto];
  };
  const activa = Math.max(0, Math.min(J.total - 1, Math.ceil((f - j0) / J.cada)));
  const obj = posPieza(activa % 6);
  const antes = posPieza(Math.max(0, activa - 1) % 6);
  const paso = kf(f, [[j0 + activa * J.cada - J.cada, 0], [j0 + activa * J.cada - 9, 1]]);
  const jugando: [number, number] = [lerp(antes[0], obj[0], paso), lerp(antes[1], obj[1], paso) - obj[2] - 100];
  const usaDer = obj[0] > 500;
  const teen = crece > 0.5;
  const rige = muelle(f, maestro - 6);
  const manoD: [number, number] = teen
    ? [lerp(usaDer ? jugando[0] + 20 : 760, 812, rige), lerp(usaDer ? jugando[1] : 1130, 830 + Math.sin(f / 8) * 8, rige)]
    : [usaDer ? jugando[0] + 20 : 720, usaDer ? jugando[1] : 1150 + Math.sin(f / 5) * 6];
  const conFolleto = muelle(f, folleto - 8) * (1 - muelle(f, quince - 8));
  const manoIBase: [number, number] = [!usaDer ? jugando[0] - 20 : 340, !usaDer ? jugando[1] : 1150 + Math.sin(f / 6) * 6];
  const manoI: [number, number] = [lerp(manoIBase[0], 262, conFolleto), lerp(manoIBase[1], 978, conFolleto)];
  const leyendo = conFolleto;
  const gesto: Gesto = {
    cejaY: -muelle(f, inicio + 6) * 6 - leyendo * 10 + rige * 4,
    cejaAng: lerp(lerp(5, -8, leyendo), 10, rige),
    miraX: lerp(lerp((obj[0] - 540) / 300, -1, leyendo), 0, rige),
    miraY: lerp(lerp(0.85, 0.1, leyendo), -0.1, rige),
    boca: lerp(0.1 + leyendo * 0.6, 0.85, rige),
    abre: kf(f, [[folleto, 0], [folleto + 6, 0.35], [folleto + 30, 0]]),
    inclina: lerp(Math.sin(f / 13) * 4 - leyendo * 8, 4, rige),
    giro: lerp((obj[0] - 540) / 700 - leyendo * 0.4, 0.1, rige),
    ojos: 1 - rige * 0.12,
  };
  const s = lerp(0.95, 1.14, crece);
  const rig = {
    f,
    x: 540,
    y: lerp(962, 900, crece),
    s,
    ropa: (teen ? "cuello" : "nino") as "cuello" | "nino",
    gesto,
    manoI,
    manoD,
    edad: lerp(0, 0.8, crece),
    poseI: (conFolleto > 0.5 ? "pinza" : "pinza") as "pinza",
    poseD: (teen && rige > 0.5 ? "puno" : "pinza") as "puno" | "pinza",
  };
  const giroReloj = (f - inicio) * 19;
  const lado = activa % 2 === 0 ? -1 : 1;
  const salto = muelle(f, quince, 9, 140);
  const paginas = Math.abs(Math.cos((f - folleto) / 7));
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #506a8c, #6d83a0 55%, #7d8ea4)" }}>
      <Capa cam={cam} prof={0.25}>
        {/* ladrillo */}
        {new Array(170).fill(0).map((_, i) => (
          <rect key={i} x={-140 + (i % 10) * 138 + (Math.floor(i / 10) % 2) * 69} y={380 + Math.floor(i / 10) * 52} width={126} height={42} rx={4} fill={random(`bf-l${i}`) > 0.5 ? "#8e7a80" : "#7f7180"} opacity={0.38} />
        ))}
      </Capa>
      <Capa cam={cam} prof={0.5}>
        {/* ventana con azoteas de Brooklyn */}
        <rect x={44} y={520} width={330} height={430} rx={8} fill="#9db6d3" />
        <path d="M 44 820 h 70 v -70 h 60 v 50 h 70 v -130 h 56 v 90 h 74 v 190 h -330 Z" fill="#54607c" />
        {new Array(16).fill(0).map((_, i) => (
          <rect key={i} x={62 + (i % 8) * 39} y={842 + Math.floor(i / 8) * 44} width={16} height={24} fill="#ffd27a" opacity={random(`bf-v${i}`) > 0.45 ? 0.95 : 0.15} />
        ))}
        <path d="M 230 690 h 40 M 236 690 v -34 h 28 v 34 M 232 656 l 18 -16 l 18 16" stroke="#3d4660" strokeWidth={8} fill="#6b5260" />
        <rect x={44} y={520} width={330} height={430} rx={8} fill="none" stroke="#e8dcc0" strokeWidth={18} />
        <path d="M 209 520 V 950 M 44 735 H 374" stroke="#e8dcc0" strokeWidth={10} />
        {/* radiador y repisa */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={812 + i * 46} y={880} width={34} height={240} rx={17} fill="#c6cdd8" stroke="#7b8598" strokeWidth={5} />
        ))}
        <rect x={790} y={640} width={300} height={20} fill="#7a4a30" />
        {["#c25b47", "#e0ad4d", "#4f8f86", "#8d6aa0", "#d8cdb0"].map((c, i) => (
          <rect key={c} x={806 + i * 46} y={540 + (i % 3) * 14} width={38} height={100 - (i % 3) * 14} fill={c} />
        ))}
      </Capa>
      <Capa cam={cam} prof={0.45}>
        <Lampara f={f} x={590} y={470} alcance={880} ancho={480} />
      </Capa>
      <Capa cam={cam} prof={1}>
        <Fischer {...rig} parte="cuerpo" />
        <Mesa y={1110} color="#a5693f" />
        <Reloj x={930} y={1140} k={0.66} giro={giroReloj} lado={lado} />
        {tipos.map((tp, p) => {
          const [px, py, alto] = posPieza(p);
          return <Pieza key={p} tipo={tp} x={px} y={py - alto} h={tp === "peon" ? 82 : 106} negra={p % 2 === 1} />;
        })}
        {/* folleto barato */}
        <g transform={`translate(${lerp(120, 196, conFolleto)} ${lerp(1262, 900, conFolleto)}) rotate(${lerp(-16, -8, conFolleto)}) scale(${lerp(0.55, 1, conFolleto)})`} opacity={teen ? 0 : 1}>
          <rect x={-104} y={-70} width={208} height={150} rx={6} fill="#efe0b4" stroke="#9a7c4a" strokeWidth={5} />
          <path d="M 0 -70 V 80" stroke="#9a7c4a" strokeWidth={4} />
          <rect x={0} y={-70} width={104 * paginas} height={150} fill="#f7ecc8" opacity={0.8} />
          <text x={-52} y={-36} fontFamily={SERIF} fontSize={22} fontWeight={700} fill="#5a3a28" textAnchor="middle">AJEDREZ</text>
          {new Array(12).fill(0).map((_, i) => (
            <rect key={i} x={-88 + (i % 4) * 18} y={-20 + Math.floor(i / 4) * 18} width={18} height={18} fill={(i + Math.floor(i / 4)) % 2 ? "#8d5b3b" : "#d9c291"} />
          ))}
          <path d="M 16 -40 h 72 M 16 -14 h 72 M 16 12 h 56 M 16 38 h 72" stroke="#8a7a5c" strokeWidth={6} />
        </g>
        <Fischer {...rig} parte="brazos" />
        {teen && rige > 0.3 && <Pieza tipo="rey" x={manoD[0] + 8} y={manoD[1] - 26} h={118 * rige} />}
      </Capa>
      <Capa cam={cam} prof={1.5}>
        <Polvo f={f} x={590} y={480} alto={780} ancho={400} semilla="q" />
      </Capa>
      <Bano x={560} y={800} r={600} />
      <Vineta />
      <Rotulo x={60} y={140} k={muelle(f, t.w("e2", "Brooklyn") - 14)}>
        <div style={{ ...placa, fontSize: 40, letterSpacing: 6 }}>BROOKLYN · NUEVA YORK</div>
      </Rotulo>
      <div style={{ position: "absolute", left: 40, top: 270, scale: String(muelle(f, inicio + 4)) }}>
        <div style={{ ...placa, width: 344, padding: "22px 12px 22px", background: "rgba(28,36,51,0.9)", scale: String(1 + Math.sin(Math.PI * Math.min(1, salto)) * 0.14) }}>
          <div style={{ fontSize: 76, lineHeight: 1.2, color: f >= quince ? C.ambar : C.marfil }}>{f >= quince ? "15 AÑOS" : "6 AÑOS"}</div>
          <div style={{ height: 14, borderRadius: 7, background: "#54647f", overflow: "hidden" }}>
            <div style={{ height: 14, width: `${lerp(40, 100, Math.min(1, crece))}%`, background: C.oro }} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 40, top: 472, scale: String(muelle(f, maestro - 4)) }}>
        <div style={{ ...placa, width: 344, fontSize: 36, padding: "8px 0", background: "#b4472f" }}>GRAN MAESTRO</div>
      </div>
    </AbsoluteFill>
  );
};
