import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, interpolateColors, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Anillo, Etiqueta } from "../re4/Enfoques";
import { Camara, Capa } from "../re4/Escenario";
import { crearReloj, FUENTE, Palabra, pista, RE4Props, Reloj, ROJO, SUELO, tramo, visible } from "../re4/tiempo";
import { Canal, Cielo, Ciudad, Farola, FAROLAS, Niebla, Nieve } from "./Escenario";
import { mezclar, Personaje } from "./Personaje";

const ORO = "#e8c36a";

/** Instantes clave (ms) sacados de la narración. */
const instantes = ({ ini, palabra }: Reloj) => ({
  e2: ini("e2"),
  e3: ini("e3"),
  e4: ini("e4"),
  e5: ini("e5"),
  e6: ini("e6"),
  llora: palabra(/llora/i, -200),
  nastenka: palabra(/nástenka/i),
  salvas: palabra(/salvas/i, -500),
  amigos: palabra(/amigos/i),
  condicion: palabra(/condición/i),
  enamores: palabra(/enamores/i, -250),
  soledad: palabra(/soledad/i),
  confiesa: palabra(/confiesa/i),
  prometido: palabra(/prometido/i),
  si: palabra(/^sí/i),
  entonces: palabra(/entonces/i),
  sombra: palabra(/sombra/i),
  esEl: palabra(/^él\.$/i, -200),
  corre: palabra(/corre/i),
  brazos: palabra(/brazos/i),
  carta: palabra(/carta/i),
  solo: palabra(/^solo/i),
  minuto: palabra(/minuto/i),
  porque: palabra(/porque/i),
});

const piso = (z: number) => SUELO - 330 / z; // suelo en pantalla ≈ y 1190
const clave = (ms: number, x: number, z: number, y = piso(z)) => [ms, x, y, z];

const clavesCamara = (t: ReturnType<typeof instantes>) => [
  clave(0, 330, 1.9),
  clave(2400, 420, 1.45),
  clave(t.e2 - 500, 520, 1.5),
  clave(t.e2 + 800, 1350, 0.95), // paneo sobre el puente
  clave(t.llora - 200, 1500, 1.15),
  clave(t.llora + 700, 1640, 2.3),
  clave(t.e3 - 300, 1630, 2.45),
  clave(t.e3 + 500, 1640, 1.45),
  clave(t.amigos, 1560, 1.7),
  clave(t.enamores, 1545, 2.3),
  clave(t.e4 - 300, 1545, 2.4),
  clave(t.e4 + 500, 1850, 1.5),
  clave(t.soledad, 2150, 1.8),
  clave(t.confiesa, 2380, 2.0),
  clave(t.e5 - 300, 2500, 1.9),
  clave(t.e5 + 500, 2880, 1.75),
  clave(t.si, 2880, 2.5),
  clave(t.entonces, 2880, 2.6),
  clave(t.sombra - 60, 2880, 2.6),
  clave(t.sombra + 250, 3300, 1.75), // golpe de zoom a la sombra
  clave(t.esEl, 3310, 1.9),
  clave(t.corre, 3100, 1.35),
  clave(t.brazos + 300, 3100, 1.4),
  clave(t.brazos + 1100, 2800, 2.5), // primer plano del desgarro
  clave(t.e6 - 100, 2800, 2.6),
  clave(t.e6 + 500, 1500, 1.9),
  clave(t.solo, 1500, 2.4),
  clave(t.minuto, 1500, 2.0),
  clave(t.porque + 3000, 1350, 1.05),
];

const Titular: React.FC<{ ms: number; lista: [number, string, boolean?][] }> = ({ ms, lista }) => {
  const [cuando, texto, alerta] = lista.filter(([c]) => c <= ms).pop() ?? lista[0];
  const s = spring({ frame: ((ms - cuando) / 1000) * 30, fps: 30, config: { damping: 13, stiffness: 160 } });
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 250, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FUENTE,
          fontWeight: 900,
          fontSize: 62,
          whiteSpace: "nowrap",
          padding: "8px 34px 13px",
          borderRadius: 18,
          background: alerta ? ROJO : "#f8efdc",
          color: alerta ? "#fff" : "#141026",
          boxShadow: "0 14px 34px rgba(0,0,0,0.5)",
          scale: String(0.7 + 0.3 * s),
          rotate: `${(1 - s) * -5 - 1}deg`,
        }}
      >
        {texto}
      </div>
    </div>
  );
};

/** Subtítulos de 2-4 palabras en la zona segura de Shorts; la palabra activa en dorado tenue. */
const Subtitulos: React.FC<{ ms: number; bloques: Palabra[][] }> = ({ ms, bloques }) => {
  const bloque = bloques.filter((b) => b[0].inicioMs <= ms).pop();
  if (!bloque || ms > bloque[bloque.length - 1].finMs + 500) {
    return null;
  }
  const activa = bloque.filter((p) => p.inicioMs <= ms).length - 1;
  const s = spring({ frame: ((ms - bloque[0].inicioMs) / 1000) * 30, fps: 30, config: { damping: 15, stiffness: 220 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 130,
        right: 130,
        top: 1240,
        height: 250,
        display: "flex",
        flexWrap: "wrap",
        alignContent: "center",
        justifyContent: "center",
        columnGap: 20,
        fontFamily: FUENTE,
        fontWeight: 900,
        fontSize: 82,
        lineHeight: 1.16,
        scale: String(0.9 + 0.1 * s),
      }}
    >
      {bloque.map((p, i) => (
        <span
          key={`${p.inicioMs}-${i}`}
          style={{
            color: i === activa ? ORO : "#fff",
            WebkitTextStroke: "12px #0d0a1c",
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

const Carta: React.FC<{ s: number; frame: number }> = ({ s, frame }) => (
  <g transform={`translate(540 ${760 + (1 - s) * 700 + Math.sin(frame / 17) * 8}) rotate(${-4 + (1 - s) * 25}) scale(${s})`}>
    <rect x={-250} y={-200} width={500} height={390} rx={14} fill="#f6ecd4" stroke="#1b1418" strokeWidth={7} />
    <path d="M-250 -186 L0 -60 L250 -186" fill="none" stroke="#c9b58c" strokeWidth={6} />
    <g fontFamily="Georgia, serif" fontStyle="italic" fill="#3a2a3f" textAnchor="middle" fontSize={40}>
      <text y={20}>«Perdóname…</text>
      <text y={82}>gracias por tu amistad.»</text>
      <text x={120} y={150} fontSize={34}>— Nástenka</text>
    </g>
  </g>
);

export const NochesBlancas: React.FC<RE4Props> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const reloj = crearReloj(props);
  const t = instantes(reloj);

  // cámara: fotogramas clave + golpe con muelle cuando aparece la sombra
  const [camX, camY, zBase] = pista(clavesCamara(t), ms);
  const golpe = spring({ frame: ((ms - t.sombra) / 1000) * fps, fps, config: { damping: 9, stiffness: 190 } });
  const z = zBase * (1 + (ms >= t.sombra ? 0.14 * golpe * (1 - tramo(ms, t.esEl, 900)) : 0));
  const camara: Camara = { x: camX + Math.sin(frame / 53) * 5, y: camY + Math.cos(frame / 67) * 3, z };
  const temblor = ms >= t.sombra && ms < t.sombra + 500 ? 24 * (1 - (ms - t.sombra) / 500) : 0;

  const hablaNarrador = visible(ms, t.amigos, t.condicion) + visible(ms, t.soledad - 900, t.confiesa - 200);
  const hablaElla = visible(ms, t.condicion - 300, t.enamores + 1400) + visible(ms, t.confiesa, t.e5) + visible(ms, t.si - 500, t.si + 700);
  const caminar = (claves: number[][]) => {
    const x = pista(claves, ms)[0];
    const v = Math.abs(x - pista(claves, ms - 1000 / fps)[0]);
    return { x, paso: Math.min(1, v / 3) };
  };
  // corte a la escena final: todos saltan de sitio a la vez que la cámara queda lejos
  const fin = ms >= t.e6 + 100;

  const yo = fin
    ? { x: 1500, paso: 0 }
    : caminar([
        [0, 120],
        [2800, 420],
        [t.e2, 460],
        [t.llora + 300, 1420],
        [t.e3 + 300, 1470],
        [t.salvas, 1470],
        [t.salvas + 700, 1680],
        [t.amigos, 1680],
        [t.amigos + 900, 1460],
        [t.e4, 1460],
        [t.e5 - 300, 2430],
        [t.e5 + 400, 2780],
      ]);
  const ella = caminar([
    [0, 1600],
    [t.amigos, 1600],
    [t.e4, 1620],
    [t.e5 - 300, 2600],
    [t.e5 + 400, 2970],
    [t.corre - 100, 2970],
    [t.brazos, 3290],
    [t.e6 - 500, 3290],
    [t.e6, 3600],
  ]);
  const ebrio = caminar([
    [t.e3, 2150],
    [t.salvas + 200, 1760],
    [t.salvas + 700, 1800],
    [t.amigos + 600, 2400],
  ]);

  const rompe = tramo(ms, t.sombra, 350);
  const oscuro = tramo(ms, t.entonces, 1500);
  const medio = interpolateColors(ms, [t.e3, t.e4, t.e5, t.sombra, t.e6], ["#4a6aa8", "#6a5f9e", "#5d5590", "#35305c", "#2b3560"]);
  const horizonte = interpolateColors(ms, [t.e3, t.e4, t.e5, t.sombra, t.e6], ["#e3c3bd", "#e0b6c6", "#d9a38f", "#6a5277", "#7d86ad"]);

  const noche = ms >= t.e4 && ms < t.e5 ? Math.min(4, 1 + Math.floor(((ms - t.e4) / (t.e5 - t.e4)) * 4)) : 0;
  const titulares: [number, string, boolean?][] = [
    [0, "26 AÑOS DE SOLEDAD"],
    [t.e2, "NOCHE BLANCA"],
    [t.nastenka - 100, "NÁSTENKA"],
    [t.e3, "EL BORRACHO", true],
    [t.amigos - 200, "EL PACTO"],
    [t.enamores, "NO TE ENAMORES", true],
    [t.e4, "CUATRO NOCHES"],
    [t.prometido - 1500, "ELLA ESPERA A OTRO"],
    [t.e5, "«ÉL NO VOLVERÁ»"],
    [t.si, "TE DICE QUE SÍ"],
    [t.sombra, "UNA SOMBRA…", true],
    [t.esEl, "ES ÉL", true],
    [t.e6, "LA CARTA"],
    [t.solo - 400, "SOLO OTRA VEZ"],
    [t.minuto - 200, "UN MINUTO DE FELICIDAD"],
  ];

  const carta = tramo(ms, t.carta - 300, 450) * (1 - tramo(ms, t.solo - 700, 450));
  const recuerdo = tramo(ms, t.porque, 1200);
  const destello = [t.e3, t.e5, t.e6].reduce((a, c) => a + 0.35 * visible(ms, c - 100, c + 260), 0) + (ms >= t.sombra && ms < t.sombra + 250 ? 0.5 * (1 - (ms - t.sombra) / 250) : 0);
  const negro = interpolate(frame, [0, 10, durationInFrames - 20, durationInFrames - 1], [0.6, 0, 0, 0.85], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#04050d" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <g transform={`translate(${(random(`x${frame}`) - 0.5) * temblor} ${(random(`y${frame}`) - 0.5) * temblor})`}>
          <Cielo camara={camara} frame={frame} medio={medio} horizonte={horizonte} />
          <Ciudad camara={camara} frame={frame} />
          <Niebla frame={frame} />
          <Capa camara={camara} f={1}>
            <Canal frame={frame} />
            {FAROLAS.map((x) => (
              <Farola key={x} x={x} frame={frame} fuerza={x === 3640 ? 1 + 0.4 * rompe : 1 - 0.25 * oscuro} />
            ))}

            {/* la sombra bajo la farola: primero silueta, luego él */}
            {ms >= t.sombra && !fin ? (
              <Personaje
                quien="prometido"
                x={3420}
                mira={-1}
                frame={frame}
                silueta={ms < t.brazos}
                escala={1.12}
                brazos={mezclar("caido", ["abrazo", tramo(ms, t.corre + 300, 500)])}
                emocion="ilusion"
                opacidad={tramo(ms, t.sombra, 180)}
              />
            ) : null}

            {ms >= t.e3 - 100 && ms < t.amigos + 600 ? (
              <Personaje
                quien="borracho"
                x={ebrio.x}
                paso={ebrio.paso}
                mira={ms > t.salvas + 800 ? 1 : -1}
                frame={frame}
                inclina={Math.sin(frame / 8) * 16}
                cabeza={Math.sin(frame / 10) * 10}
                brazos={mezclar("tender", ["caido", tramo(ms, t.salvas + 500, 400)])}
                emocion="enfado"
              />
            ) : null}

            <Personaje
              quien="narrador"
              x={yo.x}
              paso={yo.paso}
              mira={ms > t.salvas + 700 && ms < t.amigos ? 1 : ms > t.amigos + 900 || ms < t.salvas + 700 ? 1 : -1}
              frame={frame}
              habla={hablaNarrador}
              cabeza={7 * visible(ms, 0, t.e2) + 9 * tramo(ms, t.solo - 300, 600) * (1 - tramo(ms, t.porque, 900))}
              lagrimas={fin ? 0 : tramo(ms, t.brazos, 700)}
              emocion={
                fin
                  ? mezclar("tristeza", ["soledad", tramo(ms, t.solo, 500)], ["ilusion", 0.7 * recuerdo])
                  : mezclar(
                      "soledad",
                      ["neutro", tramo(ms, t.llora, 400)],
                      ["enfado", visible(ms, t.salvas, t.salvas + 1200)],
                      ["ilusion", tramo(ms, t.amigos, 400)],
                      ["tristeza", tramo(ms, t.prometido - 700, 600) * (1 - tramo(ms, t.si, 300))],
                      ["desgarro", tramo(ms, t.sombra, 250)],
                    )
              }
              brazos={
                fin
                  ? mezclar("carta", ["caido", tramo(ms, t.solo - 700, 500)], ["pecho", recuerdo])
                  : mezclar(
                      "bolsillos",
                      ["senalar", visible(ms, t.salvas + 300, t.salvas + 1700)],
                      ["pecho", visible(ms, t.soledad - 700, t.confiesa)],
                      ["tender", tramo(ms, t.si, 350) * (1 - tramo(ms, t.brazos, 800))],
                    )
              }
            />

            {!fin ? (
              <Personaje
                quien="nastenka"
                x={ella.x}
                paso={ella.paso}
                mira={ms < t.llora + 1800 ? 1 : ms < t.sombra + 500 ? -1 : 1}
                frame={frame}
                habla={hablaElla}
                cabeza={14 * (1 - tramo(ms, t.salvas, 300))}
                inclina={10 * (1 - tramo(ms, t.salvas, 300))}
                lagrimas={1 - tramo(ms, t.salvas, 400)}
                emocion={mezclar(
                  "tristeza",
                  ["desgarro", visible(ms, t.salvas - 500, t.salvas + 900)],
                  ["ilusion", tramo(ms, t.amigos, 400)],
                  ["neutro", visible(ms, t.enamores - 200, t.e4)],
                  ["tristeza", visible(ms, t.confiesa, t.e5 + 900)],
                )}
                brazos={mezclar(
                  "llorando",
                  ["caido", tramo(ms, t.salvas - 200, 400)],
                  ["senalar", 0.8 * visible(ms, t.enamores - 100, t.e4 - 300)],
                  ["pecho", visible(ms, t.confiesa, t.e5)],
                  ["tender", visible(ms, t.si - 200, t.sombra + 300)],
                  ["abrazo", tramo(ms, t.corre, 300)],
                )}
              />
            ) : null}

            <Anillo ms={ms} a={t.llora} b={t.e3 - 150} x={1600} y={960} r={95} z={z} color={ORO} />
            <Anillo ms={ms} a={t.sombra + 120} b={t.corre} x={3420} y={1100} r={215} z={z} color={ROJO} />
            {ms > t.si && ms < t.sombra ? (
              <path d="M2875 1010 c-22 -34 -70 -8 -44 28 l44 42 l44 -42 c26 -36 -22 -62 -44 -28 Z" fill="#ff6b81" opacity={visible(ms, t.si, t.sombra)} />
            ) : null}
            {ms > t.corre + 200 && ms < t.brazos + 500 ? <Etiqueta x={3100} y={850} z={z} texto="SIN MIRAR ATRÁS" color={ROJO} /> : null}
          </Capa>
          <Nieve frame={frame} />
          <rect x={-40} y={-40} width={1160} height={2000} fill="#0a0c22" opacity={0.6 * carta} />
          {carta > 0.01 ? <Carta s={carta} frame={frame} /> : null}
          {/* recuerdo: un destello cálido para «un minuto basta» */}
          <rect x={-40} y={-40} width={1160} height={2000} fill="#ffb86a" opacity={0.16 * recuerdo} />
          <rect x={-40} y={-40} width={1160} height={2000} fill="url(#nb-vineta)" />
        </g>
        <rect width={1080} height={1920} fill="#eef0ff" opacity={destello} />
        <rect width={1080} height={1920} fill="#000" opacity={negro} />
      </svg>

      <div style={{ position: "absolute", left: 90, right: 90, top: 150, fontFamily: FUENTE }}>
        <div style={{ textAlign: "center", color: "#f6ecd9", fontSize: 32, fontWeight: 800, letterSpacing: 5, textShadow: "0 3px 10px #000" }}>
          NOCHES BLANCAS · DOSTOIEVSKI
        </div>
        <div style={{ marginTop: 16, height: 8, borderRadius: 8, background: "rgba(255,255,255,0.2)" }}>
          <div style={{ height: "100%", width: `${(frame / Math.max(1, durationInFrames - 1)) * 100}%`, borderRadius: 8, background: ORO }} />
        </div>
      </div>
      <Titular ms={ms} lista={titulares} />
      {noche ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 385, display: "flex", justifyContent: "center", gap: 18 }}>
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              style={{
                width: 76,
                height: 76,
                borderRadius: 76,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FUENTE,
                fontWeight: 900,
                fontSize: 40,
                background: n <= noche ? ORO : "rgba(10,10,30,0.65)",
                color: n <= noche ? "#141026" : "#f6ecd9",
              }}
            >
              {n}
            </div>
          ))}
        </div>
      ) : null}
      <Subtitulos ms={ms} bloques={props.bloques} />
      {props.audio ? <Audio src={staticFile(props.audio)} /> : null}
    </AbsoluteFill>
  );
};
