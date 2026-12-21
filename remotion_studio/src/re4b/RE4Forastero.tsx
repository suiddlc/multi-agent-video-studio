import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolateColors, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Anillo, Etiqueta, Recuadro } from "../re4/Enfoques";
import { Camara, Capa } from "../re4/Escenario";
import { Aldeano, PoseStickman, Silueta, Stickman } from "../re4/Personajes";
import { Subtitulos } from "../re4/RE4Intro";
import { AMARILLO, crearReloj, FUENTE, pista, RE4Props, Reloj, ROJO, SUELO, tramo, visible } from "../re4/tiempo";
import { Campana, Interior, Motosierra } from "./Planos";
import { Auto, Barricada, Casa, Suelo, Torre } from "./Plaza";

const piso = (z: number) => SUELO - 390 / z;
const clave = (ms: number, x: number, z: number, y = piso(z)) => [ms, x, y, z];

const clavesCamara = ({ ini, fin, palabra }: Reloj) => {
  const grito = palabra(/forastero/i, -450);
  return [
    clave(0, 420, 1.15),
    clave(ini("grita"), 900, 0.9),
    clave(grito - 150, 1150, 0.95),
    clave(grito + 250, 1525, 2.1, 1110),
    clave(fin("grita"), 1525, 2.3, 1110),
    // corte: segundos antes
    clave(ini("plaza") - 1, 1525, 2.3, 1110),
    clave(ini("plaza"), 560, 1.25),
    clave(fin("plaza"), 850, 1.1),
    clave(ini("casas", 500), 820, 1.35),
    clave(ini("casas", 1800), 1300, 0.85),
    clave(ini("puertas"), 1150, 1.1),
    clave(palabra(/abren/i, 300), 1200, 0.68),
    clave(ini("salen", 1500), 1150, 0.75),
    clave(ini("cerco", 700), 1150, 0.6),
    clave(fin("cerco"), 1150, 0.66),
    clave(ini("casa", 700), 1650, 0.95),
    clave(ini("casa", 1600), 2160, 2.6, 1150),
    clave(ini("marchan") - 1, 2160, 2.6, 1150),
    clave(ini("marchan"), 1600, 0.68),
    clave(fin("marchan"), 1400, 0.64),
    clave(ini("cierre", 500), 1700, 1.35),
    clave(ini("probando"), 1700, 1.05),
    clave(fin("probando", 1200), 1700, 1.15),
  ];
};

const clavesStickman = ({ ini, fin }: Reloj) => [
  [0, 180],
  [ini("grita"), 760],
  [fin("grita"), 900],
  [ini("plaza") - 1, 900],
  [ini("plaza"), 420],
  [fin("casas"), 1150],
  [ini("casa"), 1150],
  [ini("casa", 1600), 2160],
  [ini("marchan") - 1, 2160],
  [ini("marchan"), 2060],
  [ini("cierre", 300), 1700],
];

const CASAS = [
  { x: -420, w: 340, h: 330, tono: "#5b4a3a" },
  { x: 30, w: 320, h: 380, tono: "#66503a" },
  { x: 440, w: 300, h: 320, tono: "#4f4136" },
  { x: 1350, w: 350, h: 390, tono: "#5f4a38" },
  { x: 1950, w: 420, h: 640, tono: "#6e5540", dosPisos: true },
  { x: 2500, w: 320, h: 340, tono: "#55433a" },
];

// [puerta de salida, puesto en el cerco]
const TURBA = [
  [190, 620],
  [-250, 500],
  [590, 760],
  [190, 900],
  [1525, 1380],
  [1525, 1520],
  [2160, 1640],
  [2660, 1780],
  [2160, 1900],
  [590, 380],
  [-250, 260],
  [2660, 2040],
];

const TITULARES: [(r: Reloj) => number, string, boolean?][] = [
  [(r) => r.ini("nadie"), "PUEBLO MUDO"],
  [(r) => r.palabra(/forastero/i, -100), "¡UN FORASTERO!", true],
  [(r) => r.ini("plaza"), "SEGUNDOS ANTES"],
  [(r) => r.ini("casas"), "LA PLAZA"],
  [(r) => r.ini("puertas"), "SE ABREN LAS PUERTAS", true],
  [(r) => r.ini("salen"), "LA TURBA", true],
  [(r) => r.ini("cerco"), "SIN SALIDA", true],
  [(r) => r.ini("casa"), "¡A CUBIERTO!"],
  [(r) => r.ini("golpean"), "ESTÁN ENTRANDO", true],
  [(r) => r.palabra(/motosierra/i, -400), "¡MOTOSIERRA!", true],
  [(r) => r.palabra(/campana/i, -100), "LA CAMPANA"],
  [(r) => r.ini("marchan"), "SE MARCHAN"],
  [(r) => r.ini("cierre"), "NO FUE CASUAL"],
  [(r) => r.ini("probando"), "TE ESTABAN PROBANDO", true],
];

const Titular: React.FC<{ ms: number; reloj: Reloj }> = ({ ms, reloj }) => {
  const [cuando, texto, alerta] = TITULARES.filter(([c]) => c(reloj) <= ms).pop() ?? TITULARES[0];
  const s = spring({ frame: ((ms - cuando(reloj)) / 1000) * 30, fps: 30, config: { damping: 12, stiffness: 170 } });
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: 215, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FUENTE,
          fontWeight: 900,
          fontSize: 76,
          whiteSpace: "nowrap",
          padding: "6px 32px 12px",
          borderRadius: 20,
          background: alerta ? ROJO : "#fbf5e6",
          color: alerta ? "#fff" : "#17100c",
          boxShadow: "0 14px 34px rgba(0,0,0,0.55)",
          scale: String(0.6 + 0.4 * s),
          rotate: `${(1 - s) * -7 - 1.2}deg`,
        }}
      >
        {texto}
      </div>
    </div>
  );
};

export const RE4Forastero: React.FC<RE4Props> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const reloj = crearReloj(props);
  const { ini, fin, palabra } = reloj;

  const grito = palabra(/forastero/i);
  const antes = ms >= ini("plaza");
  const abren = palabra(/abren/i);
  const tSierra = palabra(/motosierra/i, -400);
  const tCampana = palabra(/campana/i, -100);
  const dentro = ms >= ini("casa", 1600) && ms < tSierra;
  const enSierra = ms >= tSierra && ms < tCampana;
  const enCampana = ms >= tCampana && ms < ini("marchan");
  const despues = ms >= ini("marchan");
  const enPlaza = !dentro && !enSierra && !enCampana;

  const sacudida = (t: number, fuerza: number) => (ms >= t && ms < t + 700 ? fuerza * (1 - (ms - t) / 700) : 0);
  const temblor =
    sacudida(grito, 26) + sacudida(abren, 22) + (dentro && ms > ini("golpean") ? 9 : 0) + (enSierra ? 14 : 0) + sacudida(tCampana, 24);

  const [camX, camY, z] = pista(clavesCamara(reloj), ms);
  const camara: Camara = { x: camX + Math.sin(frame / 47) * 6, y: camY + Math.cos(frame / 61) * 4, z };

  const claves = clavesStickman(reloj);
  const x = pista(claves, ms)[0];
  const velocidad = ms >= ini("plaza") && ms < ini("plaza", 60) ? 0 : x - pista(claves, ms - 1000 / fps)[0];
  const stick: PoseStickman = {
    x,
    mira: (despues && ms < ini("cierre", 300)) || (ms >= ini("cerco") && ms < ini("casa") && Math.floor(ms / 520) % 2 === 0) ? -1 : 1,
    fase: x / 46,
    paso: Math.min(1, Math.abs(velocidad) / 4),
    foto: 0,
    susto: visible(ms, grito + 100, grito + 1000) + visible(ms, abren, abren + 900),
    llama: 0,
    pistola: ms >= ini("salen") && ms < ini("casa") ? tramo(ms, ini("salen"), 300) : 0,
    cabeza: visible(ms, ini("casas", 1200), fin("casas", 300)),
    respira: Math.sin(frame / 11),
  };

  const abre = antes ? tramo(ms, abren, 350) * (1 - tramo(ms, fin("marchan"), 700)) : 0;
  const rodea = tramo(ms, ini("salen"), fin("cerco") - ini("salen"));
  const retira = tramo(ms, ini("marchan", 200), fin("marchan", 500) - ini("marchan", 200));
  const cielo = interpolateColors(ms, [ini("puertas"), ini("cerco"), ini("marchan"), ini("probando")], ["#b89a68", "#8c2f22", "#5a6f96", "#2b2440"]);
  const destello = sacudida(grito, 0.5) + sacudida(ini("plaza"), 0.9) + sacudida(tSierra, 0.6) + sacudida(tCampana, 0.95);
  const negro = tramo(ms, fin("probando", 700), 500);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="cielo2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#171a2e" />
            <stop offset="0.68" stopColor={cielo} />
          </linearGradient>
          <radialGradient id="vineta2" cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.72" />
          </radialGradient>
        </defs>
        <g transform={`translate(${(random(`fx${frame}`) - 0.5) * temblor} ${(random(`fy${frame}`) - 0.5) * temblor})`}>
          {enPlaza ? (
            <>
              <rect x={-30} y={-30} width={1140} height={1980} fill="url(#cielo2)" />
              <circle cx={830 - camara.x * 0.03} cy={500} r={72} fill="#f4e8c8" opacity={0.85} />
              <Capa camara={camara} f={0.55}>
                <path d={`M-900 ${SUELO} L-500 960 L0 1100 L450 900 L950 1080 L1500 930 L2300 ${SUELO} Z`} fill="#000" opacity={0.28} />
                <Torre x={690} />
              </Capa>
              <Capa camara={camara} f={1}>
                <Suelo />
                {CASAS.map((c) => (
                  <Casa key={c.x} {...c} abre={abre} ojos={ms >= ini("cierre") ? tramo(ms, ini("probando"), 700) : abre} />
                ))}
                <Auto x={860} />

                {/* el aldeano que da el grito */}
                {!antes ? (
                  <g>
                    <Aldeano x={1525} hacha={0} furia={tramo(ms, grito - 300, 200)} fase={0} />
                    {/* brazo que señala al forastero */}
                    <g
                      transform={`translate(1530 ${SUELO - 200}) rotate(${-75 * (1 - tramo(ms, palabra(/señala/i, -100), 300))})`}
                      fill="none"
                      strokeLinecap="round"
                    >
                      <path d="M0 0 L-70 -6 L-138 -16 M-138 -16 L-172 -20" stroke="#a9a482" strokeWidth={26} />
                      <path d="M0 0 L-70 -6 L-132 -15" stroke="#514d34" strokeWidth={19} />
                      <path d="M-138 -16 L-170 -20" stroke="#b5ab86" strokeWidth={15} />
                    </g>
                    {ms > grito - 200
                      ? [0, 1, 2].map((i) => {
                          const t = (((ms - grito) % 750) + 750 + i * 250) % 750 / 750;
                          return (
                            <path
                              key={i}
                              d={`M${1455 - t * 190} ${990 - t * 110} Q${1390 - t * 260} 1055 ${1455 - t * 190} ${1120 + t * 110}`}
                              fill="none"
                              stroke="#fff2c4"
                              strokeWidth={9}
                              strokeLinecap="round"
                              opacity={1 - t}
                            />
                          );
                        })
                      : null}
                    <Anillo ms={ms} a={grito - 150} b={ini("plaza")} x={1508} y={1048} r={95} z={z} color={ROJO} texto="¡FORASTERO!" />
                  </g>
                ) : null}

                {antes && ms > ini("salen") && ms < ini("cierre")
                  ? TURBA.map(([puerta, puesto], i) => {
                      const sale = tramo(ms, ini("salen", (i % 6) * 230), 2300);
                      const px = puerta + (puesto - puerta) * sale + (1150 - puesto) * 0.22 * rodea;
                      const xi = px + (1150 - px) * retira * 0.85;
                      return (
                        <g key={i} opacity={tramo(ms, ini("salen", (i % 6) * 230), 250) * (1 - tramo(retira, 0.6, 0.4))}>
                          <Silueta x={xi} escala={(0.86 + (i % 3) * 0.09) * (1 - retira * 0.35)} antorcha={i % 2 === 0} frame={despues ? frame / 3 : frame} ojos={1 - retira} />
                        </g>
                      );
                    })
                  : null}
                {antes && ms > ini("salen", 900) && ms < ini("casa", 900) ? <Aldeano x={1450} hacha={0.8} furia={1} fase={frame / 4} /> : null}

                <Barricada x={340} caida={antes && !despues ? tramo(ms, ini("cerco", 300), 300) : 0} />
                <Barricada x={1975} caida={antes && !despues ? tramo(ms, ini("cerco", 650), 300) : 0} />

                <Stickman {...stick} />

                <Recuadro ms={ms} a={ini("casas", 150)} b={ini("casas", 1100)} x={590} y={1110} w={330} h={400} z={z} texto="CASAS DE MADERA" />
                <Anillo ms={ms} a={ini("casas", 1100)} b={ini("puertas")} x={860} y={1190} r={190} z={z} texto="ÓXIDO" />
                <Anillo ms={ms} a={ini("salen", 1500)} b={ini("cerco")} x={x} y={1140} r={200} z={z} color={ROJO} />
                <Anillo ms={ms} a={ini("cerco", 700)} b={ini("casa")} x={1150} y={1140} r={230} z={z} color={ROJO} texto="RODEADO" />
                {antes && ms > ini("cerco", 800) && ms < ini("casa") ? (
                  <>
                    <Etiqueta x={530} y={950} z={z} texto="CERRADO" color={ROJO} />
                    <Etiqueta x={1770} y={950} z={z} texto="CERRADO" color={ROJO} />
                  </>
                ) : null}
                <Recuadro ms={ms} a={ini("casa", 650)} b={ini("casa", 1300)} x={2160} y={980} w={440} h={660} z={z} texto="DOS PISOS" />
              </Capa>
            </>
          ) : null}

          {dentro ? (
            <Interior
              ms={ms}
              frame={frame}
              bloqueo={tramo(ms, ini("casa", 1900), 1100)}
              golpes={tramo(ms, ini("golpean"), 300)}
              rotura={tramo(ms, palabra(/rompen/i), 900)}
              sube={tramo(ms, palabra(/trepan/i, -300), 900)}
            />
          ) : null}
          {enSierra ? <Motosierra frame={frame} cerca={tramo(ms, tSierra, tCampana - tSierra)} /> : null}
          {enCampana ? <Campana ms={ms - tCampana} /> : null}

          <rect width={1080} height={1920} fill="url(#vineta2)" />
        </g>
        <rect width={1080} height={1920} fill="#fff1c9" opacity={destello} />
        <rect width={1080} height={1920} fill="#000" opacity={negro * 0.85} />
      </svg>

      <div style={{ position: "absolute", left: 70, right: 70, top: 96, fontFamily: FUENTE }}>
        <div style={{ textAlign: "center", color: "#f6ecd9", fontSize: 34, fontWeight: 800, letterSpacing: 6, textShadow: "0 3px 10px #000" }}>
          RESIDENT EVIL 4 · LA PLAZA
        </div>
        <div style={{ marginTop: 18, height: 9, borderRadius: 9, background: "rgba(255,255,255,0.2)" }}>
          <div style={{ height: "100%", width: `${(frame / Math.max(1, durationInFrames - 1)) * 100}%`, borderRadius: 9, background: AMARILLO }} />
        </div>
      </div>
      <Titular ms={ms} reloj={reloj} />
      <Subtitulos ms={ms} bloques={props.bloques} />
      {props.audio ? <Audio src={staticFile(props.audio)} /> : null}
    </AbsoluteFill>
  );
};
