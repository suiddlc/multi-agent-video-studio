import { Audio } from "@remotion/media";
import { AbsoluteFill, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Anillo, Etiqueta, Recuadro } from "./Enfoques";
import { Bosque, Camara, Camino, Capa, Cartel, Cielo, Montes, Niebla, Pueblo, RaccoonCity } from "./Escenario";
import { Aldeano, PoseStickman, Silueta, Stickman } from "./Personajes";
import { AMARILLO, crearReloj, FUENTE, Palabra, pista, RE4Props, Reloj, ROJO, SUELO, tramo, visible } from "./tiempo";

/* ---------- coreografía: cámara y stickman sobre un mundo continuo ---------- */

/** Altura de cámara que deja el suelo en y=1250 de la pantalla. */
const piso = (z: number) => SUELO - 390 / z;
const clave = (ms: number, x: number, z: number, y = piso(z)) => [ms, x, y, z];

const clavesCamara = ({ ini, fin, palabra }: Reloj) => [
  clave(0, 540, 1.04),
  clave(ini("borro"), 540, 0.97),
  clave(ini("misil"), 540, 0.9),
  clave(ini("anos"), 560, 0.95),
  clave(ini("anos", 1100), 1330, 1.05),
  clave(ini("mision"), 1420, 1.15),
  clave(ini("hija", 600), 1610, 1.22),
  clave(ini("solo"), 1590, 1.25),
  clave(ini("solo", 600), 1450, 1.6),
  clave(ini("chaqueta", 700), 1475, 2.35, 1135),
  clave(fin("chaqueta"), 1480, 2.55, 1140),
  clave(ini("pista", 900), 1800, 1.0),
  clave(ini("carretera"), 2180, 1.06),
  clave(ini("bosque", 300), 2920, 0.92),
  clave(ini("pajaro"), 3430, 1.25),
  clave(fin("pajaro", 500), 3550, 1.4),
  clave(ini("pueblo", 1500), 4880, 0.62),
  clave(ini("silencio", 1200), 4900, 0.67),
  clave(ini("ninos", 150), 4830, 1.1),
  clave(ini("musica", 250), 5140, 0.98),
  clave(ini("saludos", 250), 5500, 1.08),
  clave(ini("puerta", 500), 6140, 1.4),
  clave(ini("foto", 900), 6215, 1.7),
  clave(ini("mira", 600), 6270, 2.3, 1120),
  clave(palabra(/hacha/i, -250), 6270, 2.5, 1130),
  clave(palabra(/hacha/i, 300), 6120, 1.45),
  clave(ini("reunen"), 6150, 1.3),
  clave(ini("reunen", 1400), 6680, 0.62),
  clave(fin("reunen"), 6720, 0.65),
  clave(ini("corriendo", 600), 5960, 1.15),
  clave(ini("nopuede"), 5970, 1.22),
  clave(ini("entrar"), 6020, 1.4),
  clave(ini("elsolo"), 6320, 1.15),
  clave(ini("lobo"), 6820, 0.9),
  clave(fin("lobo", 1300), 6980, 1.0),
];

const clavesStickman = ({ ini, fin, palabra }: Reloj) => [
  [0, 1450],
  [ini("pista"), 1450],
  [ini("carretera"), 2130],
  [ini("bosque", 300), 2860],
  [ini("pajaro"), 3400],
  [fin("pajaro", 300), 3480],
  [ini("pueblo", 1700), 4350],
  [ini("ninos", -200), 4640],
  [ini("musica", 100), 4735],
  [ini("saludos", 250), 5230],
  [ini("puerta"), 5960],
  [ini("puerta", 600), 6130],
  [palabra(/hacha/i), 6130],
  [palabra(/hacha/i, 380), 5940],
  [ini("corriendo"), 5940],
  [fin("corriendo"), 5860],
  [ini("entrar", 300), 5880],
  [ini("lobo"), 6620],
  [fin("lobo", 1100), 6960],
];

/* ---------- capas de pantalla ---------- */

const TITULARES: [string, string, boolean?][] = [
  ["existe", "RACCOON CITY"],
  ["borro", "BORRADA DEL MAPA", true],
  ["misil", "UN MISIL", true],
  ["anos", "6 AÑOS DESPUÉS"],
  ["mision", "LA MISIÓN"],
  ["solo", "SIN REFUERZOS"],
  ["pista", "ESPAÑA RURAL"],
  ["bosque", "LA NIEBLA"],
  ["pajaro", "NI UN PÁJARO"],
  ["pueblo", "EL PUEBLO"],
  ["silencio", "SILENCIO"],
  ["puerta", "LA PRIMERA PUERTA"],
  ["mira", "ALGO VA MAL"],
  ["hacha", "¡CUIDADO!", true],
  ["reunen", "SE ESTÁN REUNIENDO", true],
  ["corriendo", "¿HUIR?"],
  ["nopuede", "NO HAY OPCIÓN", true],
  ["lobo", "LA BOCA DEL LOBO", true],
];

const Titular: React.FC<{ ms: number; reloj: Reloj }> = ({ ms, reloj }) => {
  const actual = TITULARES.filter(([id]) => reloj.ini(id, -80) <= ms).pop() ?? TITULARES[0];
  const [id, texto, alerta] = actual;
  const s = spring({ frame: ((ms - reloj.ini(id, -80)) / 1000) * 30, fps: 30, config: { damping: 12, stiffness: 170 } });
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 215, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FUENTE,
          fontWeight: 900,
          fontSize: 78,
          letterSpacing: 1,
          whiteSpace: "nowrap",
          padding: "6px 34px 12px",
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

const Cabecera: React.FC<{ avance: number }> = ({ avance }) => (
  <div style={{ position: "absolute", left: 70, right: 70, top: 96, fontFamily: FUENTE }}>
    <div style={{ textAlign: "center", color: "#f6ecd9", fontSize: 34, fontWeight: 800, letterSpacing: 6, textShadow: "0 3px 10px #000" }}>
      RESIDENT EVIL 4 · LA INTRO
    </div>
    <div style={{ marginTop: 18, height: 9, borderRadius: 9, background: "rgba(255,255,255,0.2)" }}>
      <div style={{ height: "100%", width: `${avance * 100}%`, borderRadius: 9, background: AMARILLO }} />
    </div>
  </div>
);

export const Subtitulos: React.FC<{ ms: number; bloques: Palabra[][] }> = ({ ms, bloques }) => {
  const bloque = bloques.filter((b) => b[0].inicioMs <= ms).pop();
  if (!bloque || ms > bloque[bloque.length - 1].finMs + 650) {
    return null;
  }
  const activa = bloque.filter((p) => p.inicioMs <= ms).length - 1;
  const s = spring({ frame: ((ms - bloque[0].inicioMs) / 1000) * 30, fps: 30, config: { damping: 14, stiffness: 220 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: 1330,
        height: 300,
        display: "flex",
        flexWrap: "wrap",
        alignContent: "center",
        justifyContent: "center",
        columnGap: 22,
        fontFamily: FUENTE,
        fontWeight: 900,
        fontSize: 100,
        lineHeight: 1.12,
        scale: String(0.86 + 0.14 * s),
      }}
    >
      {bloque.map((p, i) => (
        <span
          key={`${p.inicioMs}-${i}`}
          style={{
            color: i === activa ? AMARILLO : "#fff",
            WebkitTextStroke: "14px #100a0c",
            paintOrder: "stroke fill",
            textShadow: "0 8px 22px rgba(0,0,0,0.8)",
          }}
        >
          {p.texto}
        </span>
      ))}
    </div>
  );
};

/** Fauces: dos filas de dientes que se cierran en el remate. */
const Fauces: React.FC<{ cierre: number; frame: number }> = ({ cierre, frame }) => {
  if (cierre <= 0) {
    return null;
  }
  const dientes = (base: number, punta: number) =>
    new Array(10)
      .fill(0)
      .map((_, i) => {
        const x = -40 + i * 116;
        const largo = punta * (0.6 + random(`d${punta}${i}`) * 0.7);
        return `L${x} ${base} L${x + 58} ${base + largo} L${x + 116} ${base}`;
      })
      .join(" ");
  const arriba = -200 + 570 * cierre;
  const abajo = 2120 - 560 * cierre;
  return (
    <g>
      <path d={`M-60 -200 H1140 V${arriba} H-60 Z`} fill="#0a0305" />
      <path d={`M-40 ${arriba - 2} ${dientes(arriba - 2, 190)} Z`} fill="#0a0305" stroke="#7d1320" strokeWidth={8} />
      <path d={`M-60 2120 H1140 V${abajo} H-60 Z`} fill="#0a0305" opacity={0.92} />
      <path d={`M-40 ${abajo + 2} ${dientes(abajo + 2, -150)} Z`} fill="#0a0305" stroke="#7d1320" strokeWidth={8} />
      <g fill="#ff2f2f" opacity={cierre * (0.8 + 0.2 * Math.sin(frame / 4))}>
        <path d="M250 180 L420 232 L272 250 Z" />
        <path d="M830 180 L660 232 L808 250 Z" />
      </g>
    </g>
  );
};

/* ---------- composición ---------- */

export const RE4Intro: React.FC<RE4Props> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const reloj = crearReloj(props);
  const { ini, fin, palabra } = reloj;

  const hachazo = palabra(/hacha/i);
  const impacto = palabra(/^misil/i, 330);
  const sacudida = (t: number, fuerza: number) => (ms >= t && ms < t + 600 ? fuerza * (1 - (ms - t) / 600) : 0);
  const temblor = sacudida(impacto, 34) + sacudida(hachazo + 120, 24);

  const [camX, camY, z] = pista(clavesCamara(reloj), ms);
  const camara: Camara = { x: camX + Math.sin(frame / 47) * 7, y: camY + Math.cos(frame / 61) * 5, z };

  const claves = clavesStickman(reloj);
  const x = pista(claves, ms)[0];
  const velocidad = x - pista(claves, ms - 1000 / fps)[0];
  const retrocede = ms >= hachazo && ms < hachazo + 500;
  const huye = ms >= ini("corriendo", 100) && ms < ini("entrar");
  const stick: PoseStickman = {
    x,
    mira: huye && ms < ini("nopuede", 300) ? -1 : 1,
    fase: x / 46,
    paso: retrocede ? 0 : Math.min(1, Math.abs(velocidad) / 4),
    foto: tramo(ms, ini("foto"), 300) * (1 - tramo(ms, hachazo, 150)),
    susto: visible(ms, hachazo + 60, hachazo + 900),
    llama: visible(ms, ini("puerta", 450), fin("puerta", 350)),
    pistola: Math.max(visible(ms, palabra(/^pistola/i, -100), ini("pista", 200)), tramo(ms, ini("entrar"), 300)),
    cabeza: visible(ms, ini("pajaro"), fin("pajaro", 500)) + 0.6 * visible(ms, ini("hija"), ini("solo")),
    respira: Math.sin(frame / 11),
  };
  const aparece = spring({ frame: ((ms - ini("anos", 500)) / 1000) * fps, fps, config: { damping: 9 } });

  const xAldeano = pista([[0, 6300], [ini("reunen", 500), 6300], [fin("reunen", 300), 6900]], ms)[0];
  const hacha = tramo(ms, hachazo - 100, 320) * (1 - tramo(ms, ini("reunen"), 600));
  const avanceTurba = tramo(ms, ini("reunen", -300), 3200);
  const cierre = tramo(ms, palabra(/^boca/i, -150), 650);
  const destello = sacudida(impacto, 0.95) + sacudida(hachazo + 150, 0.35);
  const negro = tramo(ms, fin("lobo", 800), 500);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <g transform={`translate(${(random(`sx${frame}`) - 0.5) * temblor} ${(random(`sy${frame}`) - 0.5) * temblor})`}>
          <Cielo camara={camara} frame={frame} />
          <Montes camara={camara} />
          <Bosque camara={camara} />
          <Niebla camara={camara} frame={frame} f={0.5} semilla="fondo" fuerza={0.9} />
          <Camino camara={camara} />
          <Capa camara={camara} f={1}>
            <RaccoonCity ms={ms} frame={frame} reloj={reloj} />
            <Cartel ms={ms} reloj={reloj} />
            <Pueblo ms={ms} frame={frame} reloj={reloj} />

            {/* turba que se reúne y espera al final del pueblo */}
            {ms > ini("reunen", -300)
              ? [6800, 6940, 7060, 7200, 7330, 7470, 7590].map((base, i) => (
                  <Silueta
                    key={base}
                    x={base + (1 - avanceTurba) * (500 + i * 90)}
                    escala={0.82 + (i % 3) * 0.1}
                    antorcha={i % 2 === 0}
                    frame={frame}
                    ojos={tramo(ms, ini("reunen", 500 + i * 220), 200)}
                  />
                ))
              : null}

            {ms > ini("foto", 500) && ms < fin("reunen", 400) ? (
              <Aldeano
                x={xAldeano}
                hacha={hacha}
                furia={tramo(ms, hachazo - 300, 200)}
                opacidad={tramo(ms, ini("foto", 500), 400) * (1 - tramo(ms, fin("reunen", -100), 500))}
                fase={xAldeano > 6305 ? frame / 3 : 0}
              />
            ) : null}

            {ms >= ini("anos", 500) ? (
              <g transform={`translate(0 ${(1 - aparece) * -500})`}>
                <Stickman {...stick} />
              </g>
            ) : null}

            {/* ---- enfoques y etiquetas en el mundo ---- */}
            <Recuadro ms={ms} a={200} b={impacto - 100} x={540} y={960} w={960} h={760} z={z} texto="ARCHIVO · 1998" />
            <Anillo ms={ms} a={impacto + 250} b={ini("anos", 700)} x={540} y={1150} r={230} z={z} color={ROJO} texto="BORRADA" />

            {ms > ini("hija") && ms < ini("solo", 300) ? (
              <g transform={`translate(1780 ${880 + Math.sin(frame / 18) * 10}) scale(${spring({ frame: ((ms - ini("hija")) / 1000) * fps, fps, config: { damping: 12 } })}) rotate(4)`}>
                <rect x={-120} y={-150} width={240} height={300} rx={12} fill="#fbf7ec" stroke="#1b1410" strokeWidth={8} />
                <rect x={-100} y={-130} width={200} height={210} fill="#7f9bb3" />
                <circle cx={0} cy={-55} r={46} fill="#24222b" />
                <path d="M-80 80 Q0 -60 80 80 Z" fill="#24222b" />
                <text y={128} textAnchor="middle" fontSize={34} fontWeight={900} fill={ROJO} fontFamily={FUENTE}>
                  DESAPARECIDA
                </text>
              </g>
            ) : null}
            <Recuadro ms={ms} a={ini("hija", 250)} b={ini("solo")} x={1780} y={880} w={290} h={350} z={z} texto="HIJA DEL PRESIDENTE" />
            <Anillo ms={ms} a={ini("solo", 250)} b={ini("chaqueta", 250)} x={1450} y={1140} r={190} z={z} texto="SOLO" />
            <Anillo ms={ms} a={palabra(/^chaqueta/i)} b={palabra(/^pistola/i, -50)} x={1450} y={1112} r={70} z={z} texto="CHAQUETA MARRÓN" abajo />
            <Anillo ms={ms} a={palabra(/^pistola/i)} b={ini("pista", 100)} x={1550} y={1125} r={44} z={z} texto="PISTOLA" />

            <Anillo ms={ms} a={ini("pajaro", 100)} b={fin("pajaro", 500)} x={3560} y={890} r={110} z={z} texto="NADA VUELA" />
            {ms > ini("pajaro") && ms < fin("pajaro", 500) ? (
              <g transform="translate(3560 890)" fill="none" strokeLinecap="round">
                <path d="M-70 8 Q-35 -40 0 6 Q35 -40 70 8" stroke="#f6ecd9" strokeWidth={12} />
                <path d="M-62 56 L62 -56" stroke={ROJO} strokeWidth={14} />
              </g>
            ) : null}

            <Anillo ms={ms} a={ini("ninos")} b={ini("musica", 100)} x={4900} y={1190} r={95} z={z} texto="SIN NIÑOS" />
            <Anillo ms={ms} a={ini("musica", 100)} b={ini("saludos", 100)} x={5170} y={880} r={100} z={z} texto="CAMPANA MUDA" />
            <Recuadro ms={ms} a={ini("saludos", 100)} b={ini("puerta")} x={5700} y={1100} w={140} h={150} z={z} texto="CERRADO" />

            {ms > ini("puerta", 500) && ms < ini("foto") ? (
              <Etiqueta x={6280} y={880 + Math.sin(frame) * 5} z={z} texto="TOC, TOC" color="#fbf5e6" />
            ) : null}
            <Anillo ms={ms} a={ini("foto", 250)} b={ini("mira")} x={6226} y={1075} r={55} z={z} texto="LA FOTO" />
            <Recuadro ms={ms} a={ini("mira", 200)} b={hachazo - 80} x={6280} y={1050} w={140} h={130} z={z} texto="TE OBSERVA" />
            <Anillo ms={ms} a={hachazo + 150} b={ini("reunen", 100)} x={6300} y={920} r={125} z={z} color={ROJO} texto="¡HACHA!" />
            <Recuadro ms={ms} a={ini("reunen", 1400)} b={fin("reunen", 500)} x={7180} y={1120} w={740} h={440} z={z} color={ROJO} texto="ALERTA" />

            {ms > ini("corriendo", 200) && ms < ini("entrar", 200) ? (
              <g transform={`translate(${5700 - tramo(ms, ini("corriendo", 200), 700) * 30} 940)`}>
                <path d="M110 0 H-100 M-40 -60 L-105 0 L-40 60" fill="none" stroke={AMARILLO} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
                {ms > ini("nopuede") ? (
                  <path d="M-80 -90 L90 90 M90 -90 L-80 90" stroke={ROJO} strokeWidth={34} strokeLinecap="round" />
                ) : null}
              </g>
            ) : null}
            <Anillo ms={ms} a={ini("elsolo")} b={palabra(/^boca/i)} x={pista(claves, ms)[0]} y={1140} r={180} z={z} texto="SOLO" />
          </Capa>

          <Niebla camara={camara} frame={frame} f={1.3} semilla="frente" fuerza={0.55} />
          <rect width={1080} height={1920} fill="url(#vineta)" />
          <Fauces cierre={cierre} frame={frame} />
        </g>
        <rect width={1080} height={1920} fill="#fff1c9" opacity={destello} />
        <rect width={1080} height={1920} fill="#000" opacity={negro * 0.85} />
      </svg>

      <Cabecera avance={frame / Math.max(1, durationInFrames - 1)} />
      <Titular ms={ms} reloj={reloj} />
      <Subtitulos ms={ms} bloques={props.bloques} />
      {props.audio ? <Audio src={staticFile(props.audio)} /> : null}
    </AbsoluteFill>
  );
};
