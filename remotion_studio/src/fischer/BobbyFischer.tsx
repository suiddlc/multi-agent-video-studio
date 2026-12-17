import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { C, FischerProps, TITULAR, msF, muelle } from "./base";
import { Escena1, Escena2 } from "./escenas12";
import { Escena3, Escena4 } from "./escenas34";
import { Escena5, Escena6 } from "./escenas56";
import { Tiempos, tiempos } from "./tiempo";

const ESCENAS = [Escena1, Escena2, Escena3, Escena4, Escena5, Escena6];
const FUNDIDO = 7;
const BUCLE = 20; // frames finales que regresan al inicio

const Escenas: React.FC<{ t: Tiempos; total: number }> = ({ t, total }) => {
  const f = useCurrentFrame();
  return (
    <>
      {ESCENAS.map((Escena, i) => {
        const ini = t.cortes[i];
        const fin = t.cortes[i + 1];
        if (f < ini || f >= fin + (i < 5 ? FUNDIDO : 0)) return null;
        const op = i === 0 ? 1 : Math.min(1, (f - ini + 1) / FUNDIDO);
        return (
          <AbsoluteFill key={i} style={{ opacity: op }}>
            <Escena f={f} t={t} />
          </AbsoluteFill>
        );
      })}
      {f >= total - BUCLE && (
        <AbsoluteFill style={{ opacity: (f - (total - BUCLE) + 1) / BUCLE }}>
          <Escena1 f={f - total} t={t} />
        </AbsoluteFill>
      )}
    </>
  );
};

/** Max. 2 lineas; el borde inferior queda a 420 px del borde del video. */
const Subtitulos: React.FC<{ bloques: FischerProps["bloques"] }> = ({ bloques }) => {
  const f = useCurrentFrame();
  const i = bloques.findIndex((b, n) => {
    const desde = msF(b[0].inicioMs) - 2;
    const siguiente = bloques[n + 1] ? msF(bloques[n + 1][0].inicioMs) - 2 : Infinity;
    return f >= desde && f < Math.min(siguiente, msF(b[b.length - 1].finMs) + 12);
  });
  if (i < 0) return null;
  const bloque = bloques[i];
  const k = muelle(f, msF(bloque[0].inicioMs) - 3, 15, 220);
  return (
    <div style={{ position: "absolute", left: 80, width: 920, bottom: 420, textAlign: "center", scale: String(0.9 + 0.1 * k) }}>
      <div
        style={{
          display: "inline-block",
          fontFamily: TITULAR,
          fontWeight: 700,
          fontSize: 62,
          lineHeight: 1.18,
          padding: "10px 30px 14px",
          borderRadius: 24,
          background: "rgba(20,27,43,0.78)",
          color: "#fff",
        }}
      >
        {bloque.map((p, n) => {
          const activa = f >= msF(p.inicioMs) - 1 && (n === bloque.length - 1 || f < msF(bloque[n + 1].inicioMs) - 1);
          return (
            <React.Fragment key={n}>
              <span style={{ color: activa ? C.ambar : "#fff" }}>{p.texto}</span>{" "}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export const BobbyFischer: React.FC<FischerProps> = (props) => {
  const t = tiempos(props);
  return (
    <AbsoluteFill style={{ background: C.pizarra }}>
      <Escenas t={t} total={props.durationInFrames} />
      <Subtitulos bloques={props.bloques} />
      {props.audio ? <Audio src={staticFile(props.audio)} /> : null}
    </AbsoluteFill>
  );
};
