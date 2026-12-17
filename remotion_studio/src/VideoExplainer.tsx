import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export type Palabra = { texto: string; inicioMs: number; finMs: number };
export type Escena = {
  numero: number;
  desde: number;
  frames: number;
  audio: string;
  visual: string;
  bloques: Palabra[][];
};
export type ExplainerProps = {
  titulo: string;
  durationInFrames: number;
  musica: string | null;
  escenas: Escena[];
};

const ACENTO = "#ffc44d";
const FUENTE = "'Segoe UI', Arial, sans-serif";

const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#070b14", overflow: "hidden" }}>
      {[
        { color: "#1d4a7a", x: 200, y: 450, fase: 0 },
        { color: "#4a2a63", x: 850, y: 1300, fase: 2.4 },
      ].map((luz) => (
        <div
          key={luz.color}
          style={{
            position: "absolute",
            left: luz.x - 600 + Math.sin(frame / 70 + luz.fase) * 180,
            top: luz.y - 600 + Math.cos(frame / 90 + luz.fase) * 220,
            width: 1200,
            height: 1200,
            background: `radial-gradient(circle, ${luz.color} 0%, transparent 65%)`,
            opacity: 0.75,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: -120,
          backgroundImage:
            "linear-gradient(rgba(150,190,255,0.09) 2px, transparent 2px), linear-gradient(90deg, rgba(150,190,255,0.09) 2px, transparent 2px)",
          backgroundSize: "120px 120px",
          translate: `${(frame * 0.4) % 120}px ${(frame * 0.9) % 120}px`,
        }}
      />
      {new Array(60).fill(0).map((_, i) => {
        const tam = 3 + random(`t${i}`) * 8;
        const velocidad = 0.6 + random(`v${i}`) * 2.2;
        const y = height - ((random(`y${i}`) * height + frame * velocidad) % height);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: random(`x${i}`) * width + Math.sin(frame / 40 + i) * 24,
              top: y,
              width: tam,
              height: tam,
              borderRadius: tam,
              background: "#cfe0ff",
              opacity: 0.12 + random(`o${i}`) * 0.35,
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.7) 100%)" }}
      />
    </AbsoluteFill>
  );
};

const Tarjeta: React.FC<{ escena: Escena; indice: number; total: number }> = ({ escena, indice, total }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrada = spring({ frame, fps, config: { damping: 14, stiffness: 110 } });
  const etiqueta = spring({ frame: frame - 8, fps, config: { damping: 12 } });
  const salida = interpolate(frame, [escena.frames - 7, escena.frames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lado = indice % 2 === 0 ? 1 : -1;
  // Movimiento interior continuo: alterna acercar/alejar y el sentido del paneo.
  const avance = frame / escena.frames;
  const zoom = indice % 2 === 0 ? 1.06 + avance * 0.14 : 1.2 - avance * 0.14;
  const medio: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    scale: String(zoom),
    translate: `${lado * (avance - 0.5) * 40}px 0px`,
  };

  return (
    <AbsoluteFill style={{ opacity: 1 - salida }}>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 250,
          width: 900,
          height: 1060,
          borderRadius: 44,
          border: "6px solid rgba(235,242,255,0.92)",
          overflow: "hidden",
          background: "#000",
          boxShadow: "0 50px 110px rgba(0,0,0,0.75), 0 0 60px rgba(90,140,220,0.25)",
          opacity: Math.min(entrada * 1.5, 1),
          translate: `${(1 - entrada) * lado * 700 - salida * lado * 120}px ${Math.sin(frame / 28) * 10}px`,
          rotate: `${(1 - entrada) * lado * 8 + Math.sin(frame / 45) * 0.6}deg`,
          scale: String(0.85 + 0.15 * entrada),
        }}
      >
        {escena.visual.toLowerCase().endsWith(".mp4") ? (
          <Video src={staticFile(escena.visual)} muted loop style={medio} />
        ) : (
          <Img src={staticFile(escena.visual)} style={medio} />
        )}
      </div>
      <div
        style={{
          position: "absolute",
          left: 130,
          top: 215,
          padding: "14px 34px",
          borderRadius: 100,
          background: ACENTO,
          color: "#10131c",
          fontFamily: FUENTE,
          fontWeight: 800,
          fontSize: 36,
          letterSpacing: 3,
          boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
          scale: String(etiqueta),
        }}
      >
        ESCENA {indice + 1} / {total}
      </div>
    </AbsoluteFill>
  );
};

const Subtitulos: React.FC<{ bloques: Palabra[][] }> = ({ bloques }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  // El bloque visible es el último que ya empezó; la palabra activa, igual dentro de él.
  const bloque = bloques.filter((b) => b[0].inicioMs <= ms).pop() ?? bloques[0];
  if (!bloque) {
    return null;
  }
  const activa = bloque.filter((p) => p.inicioMs <= ms).length - 1;
  const desde = Math.round((bloque[0].inicioMs / 1000) * fps);
  const entrada = spring({ frame: frame - desde, fps, config: { damping: 15, stiffness: 180 } });

  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: 1370,
        height: 260,
        display: "flex",
        flexWrap: "wrap",
        alignContent: "center",
        justifyContent: "center",
        gap: "6px 14px",
        fontFamily: FUENTE,
        fontWeight: 900,
        fontSize: 76,
        scale: String(0.9 + 0.1 * entrada),
      }}
    >
      {bloque.map((palabra, i) => (
        <span
          key={palabra.inicioMs}
          style={{
            padding: "0 14px",
            borderRadius: 18,
            color: i === activa ? "#10131c" : "#fff",
            background: i === activa ? ACENTO : "transparent",
            textShadow: i === activa ? "none" : "0 4px 18px #000, 0 0 6px #000",
            scale: i === activa ? "1.08" : "1",
          }}
        >
          {palabra.texto}
        </span>
      ))}
    </div>
  );
};

const Cabecera: React.FC<{ titulo: string; escenas: Escena[] }> = ({ titulo, escenas }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 90, fontFamily: FUENTE }}>
      <div style={{ color: "#e8eefc", fontSize: 40, fontWeight: 700, textAlign: "center" }}>{titulo}</div>
      <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
        {escenas.map((e) => (
          <div
            key={e.numero}
            style={{ flex: e.frames, height: 8, borderRadius: 8, background: "rgba(255,255,255,0.18)" }}
          >
            <div
              style={{
                height: "100%",
                borderRadius: 8,
                background: ACENTO,
                width: `${Math.max(0, Math.min(1, (frame - e.desde) / e.frames)) * 100}%`,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export const VideoExplainer: React.FC<ExplainerProps> = ({ titulo, durationInFrames, musica, escenas }) => {
  return (
    <AbsoluteFill>
      <Fondo />
      {escenas.map((escena, i) => (
        <Sequence key={escena.numero} from={escena.desde} durationInFrames={escena.frames} premountFor={30}>
          <Tarjeta escena={escena} indice={i} total={escenas.length} />
          <Subtitulos bloques={escena.bloques} />
          <Audio src={staticFile(escena.audio)} />
        </Sequence>
      ))}
      <Cabecera titulo={titulo} escenas={escenas} />
      {musica ? (
        <Audio
          src={staticFile(musica)}
          loop
          volume={(f) =>
            interpolate(f, [0, 30, durationInFrames - 60, durationInFrames], [0, 0.1, 0.1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          }
        />
      ) : null}
    </AbsoluteFill>
  );
};
