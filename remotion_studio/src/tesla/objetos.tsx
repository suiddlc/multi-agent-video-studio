import React from "react";
import { interpolate, random, spring } from "remotion";
import { C, clamp, FPS } from "./base";

const F = "Bahnschrift, 'Segoe UI', Arial";

/** Paloma blanca; (x,y) es el punto de apoyo de las patas. vuelo: 1 volando, 0 posada. */
export const Paloma: React.FC<{ x: number; y: number; frame: number; vuelo: number; escala?: number }> = ({ x, y, frame, vuelo, escala = 1 }) => {
  const ala = vuelo > 0.05 ? Math.sin(frame * 1.3) * 55 * vuelo : 0;
  const cabeceo = vuelo > 0.05 ? 0 : Math.max(0, Math.sin(frame / 9)) * 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <circle cx={0} cy={-70} r={135} fill={C.cian} opacity={0.1 + 0.04 * Math.sin(frame / 8)} />
      <path d="M-18 -18L-22 0M18 -20L20 0M-30 0H-10M12 0H32" stroke="#e0736a" strokeWidth={7} strokeLinecap="round" />
      <path d="M-55 -58L-135 -32L-128 -62L-60 -88Z" fill="#dfe5f4" />
      <ellipse cx={0} cy={-58} rx={76} ry={46} fill="#fdfcff" transform="rotate(-10 0 -58)" />
      <g transform={`translate(${cabeceo} ${cabeceo * 0.5})`}>
        <path d="M28 -82Q50 -150 90 -132Q104 -108 72 -62Z" fill="#fdfcff" />
        <circle cx={72} cy={-126} r={28} fill="#fdfcff" />
        <path d="M95 -132L126 -120L96 -112Z" fill={C.oro} />
        <circle cx={80} cy={-130} r={6} fill={C.tinta} />
        <circle cx={82} cy={-132} r={2} fill="#fff" />
      </g>
      <g transform={`rotate(${-ala} 10 -70)`}>
        <path d="M30 -78C-10 -108 -70 -90 -108 -44C-60 -30 0 -30 36 -56Z" fill="#e8ecf8" stroke="#aab4d4" strokeWidth={4} />
        <path d="M-78 -48Q-30 -48 8 -68M-62 -40Q-20 -40 20 -56" stroke="#aab4d4" strokeWidth={4} fill="none" />
      </g>
    </g>
  );
};

/** Plano enrollable de la torre. */
export const Plano: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g transform={`translate(${x} ${y}) rotate(-6) scale(${t})`} opacity={Math.min(1, t * 2)}>
    <rect x={-190} y={-135} width={380} height={270} fill="#174a7c" stroke={C.hueso} strokeWidth={8} />
    <g stroke="#a9ddff" strokeWidth={4} fill="none">
      <path d="M-100 90L-55 -40H5L50 90M-85 45H35M-70 5H20M-100 90L20 5M50 90L-70 5" />
      <path d="M-95 -40Q-25 -130 45 -40Z" />
      <path d="M65 -60h95M65 -30h95M65 0h70M65 30h95" opacity={0.6} />
    </g>
    <text x={0} y={122} textAnchor="middle" fontFamily={F} fontSize={27} letterSpacing={3} fill={C.hueso}>WARDENCLYFFE</text>
    <rect x={-210} y={-145} width={28} height={290} rx={14} fill="#d8c9a8" />
    <rect x={182} y={-145} width={28} height={290} rx={14} fill="#d8c9a8" />
  </g>
);

/** Exactamente 80 baules (8 columnas x 10 filas), apilados desde abajo. */
export const Baules: React.FC<{ frame: number; inicio: number; fin: number }> = ({ frame, inicio, fin }) => (
  <g>
    {Array.from({ length: 80 }, (_, i) => {
      const fila = Math.floor(i / 8);
      const col = i % 8;
      const nace = inicio + (i / 80) * (fin - inicio);
      if (frame < nace) return null;
      const s = spring({ frame: frame - nace, fps: FPS, config: { damping: 13, stiffness: 170 } });
      const x = 44 + col * 125 + (random(`bx${i}`) - 0.5) * 8;
      const y = 1230 - fila * 86 - (1 - s) * 80;
      const tono = ["#6e3f2c", "#3f4f63", "#7a5a32", "#52304a"][Math.floor(random(`bt${i}`) * 4)];
      return (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect width={117} height={80} rx={9} fill={tono} stroke="#140d10" strokeWidth={5} />
          <path d="M22 3V77M95 3V77" stroke="#c99b5e" strokeWidth={8} />
          <path d="M3 27H114" stroke="#140d10" strokeWidth={4} />
          <rect x={48} y={20} width={21} height={18} rx={3} fill={C.oro} />
          <text x={58} y={66} textAnchor="middle" fontFamily={F} fontSize={20} fill={C.hueso} opacity={0.85}>{String(i + 1).padStart(2, "0")}</text>
        </g>
      );
    })}
  </g>
);

/** Caja fuerte centrada en (0,0), 560x600. giro: grados de la rueda; abre: 0 cerrada, 1 abierta. */
export const CajaFuerte: React.FC<{ giro: number; abre: number; frame: number; temblor: number; vacia?: number }> = ({ giro, abre, frame, temblor, vacia = 0 }) => {
  const cerrada = abre < 0.5;
  const sx = cerrada ? 1 - abre * 2 : (abre - 0.5) * 0.9;
  return (
    <g transform={`translate(${temblor * Math.sin(frame * 2.7) * 9} 0)`}>
      <rect x={-300} y={-320} width={600} height={640} rx={34} fill="#3a4466" stroke="#8f9ac2" strokeWidth={10} />
      <rect x={-260} y={320} width={90} height={45} fill="#242b45" />
      <rect x={170} y={320} width={90} height={45} fill="#242b45" />
      <rect x={-245} y={-265} width={490} height={530} rx={14} fill="#0a0810" />
      {abre > 0.05 && (
        <g opacity={Math.min(1, abre * 1.6)}>
          <ellipse cx={0} cy={0} rx={240} ry={250} fill={C.oro} opacity={0.22} />
          <ellipse cx={0} cy={0} rx={160} ry={170} fill={C.oro} opacity={0.25} />
          <path d="M-245 130H245" stroke="#3a4466" strokeWidth={18} />
          <path d="M-150 -105H-40L-15 -135H95V-105H150V115H-150Z" fill="none" stroke={C.hueso} strokeWidth={5} strokeDasharray="18 14" opacity={vacia} />
          <g transform="translate(0 0) rotate(-5)" opacity={1 - vacia}>
            <path d="M-150 -105H-40L-15 -135H95V-105H150V115H-150Z" fill="#c99a5b" stroke="#6b4a25" strokeWidth={6} />
            <path d="M-120 -40H120M-120 0H90M-120 40H120" stroke="#6b4a25" strokeWidth={6} />
            <circle cx={88} cy={70} r={30} fill={C.rojo} />
            <circle cx={88} cy={70} r={20} fill="none" stroke="#7d1020" strokeWidth={4} />
          </g>
        </g>
      )}
      {/* puerta con bisagra a la izquierda */}
      <g transform={`translate(-245 0) scale(${cerrada ? sx : -sx} 1)`}>
        <rect x={0} y={-265} width={490} height={530} rx={14} fill={cerrada ? "#56628c" : "#2b3350"} stroke="#a9b3d8" strokeWidth={8} />
        {cerrada && (
          <g>
            <rect x={30} y={-235} width={430} height={470} rx={10} fill="none" stroke="#3a4466" strokeWidth={8} />
            {[[55, -210], [435, -210], [55, 210], [435, 210]].map(([a, b]) => (
              <circle key={`${a},${b}`} cx={a} cy={b} r={12} fill="#a9b3d8" />
            ))}
            <g transform="translate(245 20)">
              <circle r={135} fill="#242b45" stroke={C.oro} strokeWidth={8} />
              <g transform={`rotate(${giro})`}>
                {Array.from({ length: 40 }, (_, i) => (
                  <path key={i} d={i % 5 ? "M0 -124V-108" : "M0 -126V-98"} stroke={C.hueso} strokeWidth={4} transform={`rotate(${i * 9})`} />
                ))}
                <circle r={82} fill="#8f9ac2" />
                {[0, 72, 144, 216, 288].map((a) => (
                  <path key={a} d="M0 0V-92" stroke="#d5dcf5" strokeWidth={18} strokeLinecap="round" transform={`rotate(${a})`} />
                ))}
                <circle r={32} fill="#242b45" stroke={C.oro} strokeWidth={6} />
              </g>
              <path d="M-14 -160L14 -160L0 -136Z" fill={C.rojo} />
            </g>
          </g>
        )}
      </g>
      <rect x={-268} y={-200} width={28} height={90} rx={8} fill="#a9b3d8" />
      <rect x={-268} y={110} width={28} height={90} rx={8} fill="#a9b3d8" />
    </g>
  );
};

/** Anillo rojo de enfoque + rotulo EXPEDIENTE SECRETO. */
export const Enfoque: React.FC<{ x: number; y: number; r: number; frame: number; t: number; rotuloY: number }> = ({ x, y, r, frame, t, rotuloY }) => {
  if (t <= 0) return null;
  const rr = r * interpolate(t, [0, 1], [2.2, 1], clamp);
  return (
    <g opacity={Math.min(1, t * 1.5)}>
      <g transform={`translate(${x} ${y}) rotate(${frame * 1.6})`}>
        <circle r={rr} fill="none" stroke={C.rojo} strokeWidth={26} opacity={0.22} />
        <circle r={rr} fill="none" stroke={C.rojo} strokeWidth={11} strokeDasharray={`${rr * 1.2} ${rr * 0.37}`} />
        {[0, 90, 180, 270].map((a) => (
          <path key={a} d={`M0 ${-rr - 34}V${-rr + 24}`} stroke={C.rojo} strokeWidth={9} transform={`rotate(${a})`} />
        ))}
      </g>
      <g transform={`translate(540 ${rotuloY}) scale(${t})`}>
        <rect x={-390} y={-52} width={780} height={104} rx={10} fill="#1c060c" stroke={C.rojo} strokeWidth={7} />
        <text y={21} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={60} letterSpacing={6} fill={C.hueso}>EXPEDIENTE SECRETO</text>
      </g>
    </g>
  );
};
