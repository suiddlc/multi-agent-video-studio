import React from "react";
import { spring, useCurrentFrame } from "remotion";
import { C, FPS, fr, Palabra } from "./base";

/** Borde inferior del bloque a 420 px del borde del video: por encima de la UI de Shorts. */
export const Subtitulos: React.FC<{ bloques: Palabra[][] }> = ({ bloques }) => {
  const frame = useCurrentFrame();
  const i = bloques.findIndex((b, k) => {
    const desde = fr(b[0].inicioMs) - 2;
    const sig = bloques[k + 1];
    const hasta = Math.min(fr(b[b.length - 1].finMs) + 14, sig ? fr(sig[0].inicioMs) - 2 : Infinity);
    return frame >= desde && frame < hasta;
  });
  if (i < 0) return null;
  const bloque = bloques[i];
  const entra = spring({ frame: frame - fr(bloque[0].inicioMs) + 2, fps: FPS, config: { damping: 15, stiffness: 190 } });
  return (
    <div style={{ position: "absolute", left: 90, right: 90, bottom: 420, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 22, rowGap: 0, maxWidth: 900,
          padding: "18px 34px", borderRadius: 26, background: "rgba(12,34,52,0.88)", border: `3px solid ${C.cianOsc}`,
          fontFamily: "Bahnschrift, 'Segoe UI', Arial", fontWeight: 700, fontSize: 70, lineHeight: 1.18,
          transform: `scale(${0.85 + 0.15 * entra})`,
        }}
      >
        {bloque.map((p, k) => {
          const activa = frame >= fr(p.inicioMs) && (k === bloque.length - 1 || frame < fr(bloque[k + 1].inicioMs));
          return (
            <span key={k} style={{ color: activa ? C.oro : C.hueso, textShadow: activa ? "0 0 22px rgba(255,198,92,0.7)" : "0 4px 8px #000" }}>
              {p.texto}
            </span>
          );
        })}
      </div>
    </div>
  );
};
