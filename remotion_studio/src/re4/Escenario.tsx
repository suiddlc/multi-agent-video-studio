import { interpolate, interpolateColors, random } from "remotion";
import { AMARILLO, ROJO, Reloj, SUELO, tramo, visible } from "./tiempo";

export type Camara = { x: number; y: number; z: number };

/** Capa con paralaje: f=1 se mueve como el mundo, f=0 queda fija en el cielo. */
export const Capa: React.FC<{ camara: Camara; f: number; children: React.ReactNode }> = ({ camara, f, children }) => {
  const z = 1 + (camara.z - 1) * f;
  const sueloPantalla = 860 + (SUELO - camara.y) * camara.z;
  return <g transform={`translate(${540 - camara.x * f * z} ${sueloPantalla - SUELO * z}) scale(${z})`}>{children}</g>;
};

const TRAMOS = [0, 1500, 2400, 3400, 4900, 6200, 7100];

export const Cielo: React.FC<{ camara: Camara; frame: number }> = ({ camara, frame }) => {
  const arriba = interpolateColors(camara.x, TRAMOS, ["#1c0b12", "#0d1630", "#24394a", "#1f302e", "#2b2730", "#1d1420", "#0d0307"]);
  const abajo = interpolateColors(camara.x, TRAMOS, ["#b4462b", "#44608c", "#93a9b2", "#8fa393", "#b89a68", "#94543a", "#5c0f18"]);
  return (
    <>
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={arriba} />
          <stop offset="0.68" stopColor={abajo} />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="niebla">
          <stop offset="0" stopColor="#dfe9e6" stopOpacity="0.85" />
          <stop offset="1" stopColor="#dfe9e6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vineta" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#cielo)" />
      <circle cx={820 - camara.x * 0.025} cy={520} r={230} fill="url(#halo)" />
      <circle cx={820 - camara.x * 0.025} cy={520} r={74} fill="#f4e8c8" opacity={0.85} />
      {new Array(46).fill(0).map((_, i) => (
        <circle
          key={i}
          cx={random(`ex${i}`) * 1080}
          cy={random(`ey${i}`) * 760}
          r={1.2 + random(`er${i}`) * 2.2}
          fill="#fff"
          opacity={0.18 + 0.22 * Math.sin(frame / 14 + i)}
        />
      ))}
    </>
  );
};

export const Montes: React.FC<{ camara: Camara }> = ({ camara }) => (
  <>
    {[
      { f: 0.18, alto: 420, paso: 330, color: "#000", op: 0.22 },
      { f: 0.34, alto: 290, paso: 260, color: "#000", op: 0.36 },
    ].map((m) => (
      <Capa key={m.f} camara={camara} f={m.f}>
        <path
          d={`M-1600 ${SUELO + 300} ${new Array(22)
            .fill(0)
            .map((_, i) => `L${-1600 + i * m.paso} ${SUELO - m.alto * (0.45 + random(`m${m.f}${i}`) * 0.75)}`)
            .join(" ")} L5200 ${SUELO + 300} Z`}
          fill={m.color}
          opacity={m.op}
        />
      </Capa>
    ))}
  </>
);

const Pino: React.FC<{ x: number; alto: number; color: string }> = ({ x, alto, color }) => (
  <path
    d={`M${x} ${SUELO - alto} L${x + alto * 0.14} ${SUELO - alto * 0.66} L${x + alto * 0.08} ${SUELO - alto * 0.66}
        L${x + alto * 0.21} ${SUELO - alto * 0.38} L${x + alto * 0.12} ${SUELO - alto * 0.38} L${x + alto * 0.27} ${SUELO - alto * 0.1}
        L${x + 16} ${SUELO - alto * 0.1} V${SUELO + 30} H${x - 16} V${SUELO - alto * 0.1} L${x - alto * 0.27} ${SUELO - alto * 0.1}
        L${x - alto * 0.12} ${SUELO - alto * 0.38} L${x - alto * 0.21} ${SUELO - alto * 0.38} L${x - alto * 0.08} ${SUELO - alto * 0.66}
        L${x - alto * 0.14} ${SUELO - alto * 0.66} Z`}
    fill={color}
  />
);

export const Bosque: React.FC<{ camara: Camara }> = ({ camara }) => (
  <>
    {[
      { f: 0.55, desde: 1250, hasta: 2650, n: 26, alto: 430, color: "#24372f" },
      { f: 0.8, desde: 1950, hasta: 3450, n: 20, alto: 560, color: "#17261f" },
    ].map((c) => (
      <Capa key={c.f} camara={camara} f={c.f}>
        {new Array(c.n).fill(0).map((_, i) => (
          <Pino
            key={i}
            x={c.desde + (i * (c.hasta - c.desde)) / c.n + random(`p${c.f}${i}`) * 50}
            alto={c.alto * (0.65 + random(`a${c.f}${i}`) * 0.6)}
            color={c.color}
          />
        ))}
      </Capa>
    ))}
  </>
);

export const Niebla: React.FC<{ camara: Camara; frame: number; f: number; semilla: string; fuerza: number }> = ({
  camara,
  frame,
  f,
  semilla,
  fuerza,
}) => {
  const densidad =
    fuerza * interpolate(camara.x, [1500, 2900, 4200, 5200, 7200], [0.12, 1, 0.55, 0.3, 0.45], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  return (
    <g opacity={densidad}>
      {new Array(9).fill(0).map((_, i) => {
        const x = ((random(`${semilla}x${i}`) * 1900 + frame * (0.8 + f) - camara.x * f) % 1900 + 1900) % 1900 - 400;
        return (
          <ellipse
            key={i}
            cx={x}
            cy={1060 + random(`${semilla}y${i}`) * 280 + Math.sin(frame / 40 + i) * 18}
            rx={330 + random(`${semilla}r${i}`) * 200}
            ry={70 + random(`${semilla}s${i}`) * 60}
            fill="url(#niebla)"
          />
        );
      })}
    </g>
  );
};

const Edificio: React.FC<{ x: number; w: number; h: number; i: number; caida: number }> = ({ x, w, h, i, caida }) => {
  const alto = h * (1 - caida * (0.62 + random(`c${i}`) * 0.3));
  const giro = caida * (random(`g${i}`) - 0.5) * 22;
  return (
    <g transform={`translate(${x} ${SUELO}) rotate(${giro})`}>
      <path
        d={`M0 0 V${-alto} L${w * 0.35} ${-alto - caida * 34} L${w * 0.6} ${-alto + caida * 20} L${w} ${-alto - caida * 12} V0 Z`}
        fill={i % 2 ? "#2a1a24" : "#1e131c"}
        stroke="#e58a62"
        strokeOpacity={0.55}
        strokeWidth={4}
      />
      {new Array(Math.max(0, Math.floor(alto / 64) - 1)).fill(0).map((_, fila) =>
        [0, 1, 2].map((col) => (
          <rect
            key={`${fila}-${col}`}
            x={16 + col * ((w - 32) / 3)}
            y={-alto + 30 + fila * 64}
            width={(w - 32) / 3 - 12}
            height={30}
            fill="#ffcf7a"
            opacity={random(`v${i}-${fila}-${col}`) > 0.45 ? 0.85 * (1 - caida) : 0.08}
          />
        )),
      )}
    </g>
  );
};

export const RaccoonCity: React.FC<{ ms: number; frame: number; reloj: Reloj }> = ({ ms, frame, reloj }) => {
  const impacto = reloj.palabra(/^misil/i, 330);
  const caida = tramo(ms, impacto, 550);
  const vuelo = tramo(ms, reloj.ini("misil", -250), impacto - reloj.ini("misil", -250));
  const onda = tramo(ms, impacto, 900);
  const tachon = tramo(ms, reloj.palabra(/^borró/i), 450);
  const edificios = [
    [100, 130, 330],
    [240, 150, 520],
    [400, 120, 400],
    [530, 170, 640],
    [710, 130, 450],
    [850, 150, 300],
  ];
  return (
    <g>
      {edificios.map(([x, w, h], i) => (
        <Edificio key={x} x={x} w={w} h={h} i={i} caida={caida} />
      ))}
      {tachon > 0 && caida < 0.9 ? (
        <path
          d={`M150 720 L${150 + 780 * Math.min(1, tachon * 2)} ${720 + 500 * Math.min(1, tachon * 2)}
              ${tachon > 0.5 ? `M930 720 L${930 - 780 * (tachon * 2 - 1)} ${720 + 500 * (tachon * 2 - 1)}` : ""}`}
          stroke={ROJO}
          strokeWidth={34}
          strokeLinecap="round"
          opacity={0.9 * (1 - caida)}
        />
      ) : null}
      {vuelo > 0 && vuelo < 1 ? (
        <g transform={`translate(${1080 - 540 * vuelo} ${300 + 760 * vuelo}) rotate(35)`}>
          <path d="M-12 -240 Q0 -110 12 -240 Z" stroke="#ffb02e" strokeWidth={30} fill="#ffe27a" />
          <rect x={-28} y={-170} width={56} height={150} rx={14} fill="#d9dee6" stroke="#1b1410" strokeWidth={6} />
          <path d="M-28 -24 L0 40 L28 -24 Z" fill={ROJO} stroke="#1b1410" strokeWidth={6} />
          <path d="M-28 -130 L-62 -186 L-28 -166 M28 -130 L62 -186 L28 -166" fill="#8b94a3" stroke="#1b1410" strokeWidth={6} />
        </g>
      ) : null}
      {onda > 0 && onda < 1 ? (
        <g opacity={1 - onda}>
          <circle cx={540} cy={SUELO - 160} r={80 + onda * 760} fill="#ff9a3c" opacity={0.5} />
          <circle cx={540} cy={SUELO - 160} r={60 + onda * 900} fill="none" stroke="#fff2c4" strokeWidth={40 * (1 - onda) + 6} />
        </g>
      ) : null}
      {caida > 0
        ? new Array(14).fill(0).map((_, i) => {
            const t = ((frame + i * 11) % 90) / 90;
            return (
              <circle
                key={i}
                cx={200 + random(`h${i}`) * 700 + t * 90}
                cy={SUELO - 90 - t * 520}
                r={30 + t * 80}
                fill="#2b2028"
                opacity={caida * (1 - t) * 0.6}
              />
            );
          })
        : null}
    </g>
  );
};

const Casa: React.FC<{ x: number; w: number; h: number; puerta?: number; torcido: number; luz?: boolean }> = ({
  x,
  w,
  h,
  puerta,
  torcido,
  luz,
}) => (
  <g transform={`translate(${x} ${SUELO})`}>
    <path d={`M0 0 L${torcido} ${-h} H${w - torcido} L${w} 0 Z`} fill="#5b4a3a" stroke="#1d140e" strokeWidth={8} />
    <path d={`M-34 ${-h + 8} L${w * 0.48 + torcido * 4} ${-h - 150} L${w + 34} ${-h - 4} Z`} fill="#2f1f1b" stroke="#c99968" strokeOpacity={0.45} strokeWidth={6} />
    <path d={`M${w * 0.14} ${-h + 40} l60 24 M${w * 0.6} -30 l90 -14 M24 ${-h * 0.45} l40 6`} stroke="#2d2119" strokeWidth={6} />
    {[0.12, 0.68].map((px) => (
      <g key={px} transform={`translate(${w * px} ${-h * 0.72})`}>
        <rect width={w * 0.2} height={86} fill={luz ? "#ffb14a" : "#17110e"} stroke="#1d140e" strokeWidth={7} />
        <path d={`M0 0 L${w * 0.2} 86 M${w * 0.2} 0 L0 86`} stroke="#8a6a46" strokeWidth={9} />
      </g>
    ))}
    {puerta === undefined ? null : (
      <g transform={`translate(${puerta} 0)`}>
        <rect x={0} y={-330} width={170} height={330} fill="#0d0806" stroke="#1d140e" strokeWidth={10} />
      </g>
    )}
  </g>
);

export const Pueblo: React.FC<{ ms: number; frame: number; reloj: Reloj }> = ({ ms, frame, reloj }) => {
  const abre = tramo(ms, reloj.ini("foto", 500), 500);
  const columpio = Math.sin(frame / 22) * 9;
  return (
    <g>
      {/* cartel de entrada */}
      <path d={`M4330 ${SUELO} V${SUELO - 260}`} stroke="#3a2a1c" strokeWidth={24} />
      <path d={`M4220 ${SUELO - 300} H4440 L4480 ${SUELO - 255} L4440 ${SUELO - 210} H4220 Z`} fill="#8a6a46" stroke="#1d140e" strokeWidth={8} />
      <text x={4338} y={SUELO - 236} textAnchor="middle" fontSize={56} fontWeight={900} fill="#1d140e" fontFamily="Georgia, serif">
        PUEBLO
      </text>
      <Casa x={4480} w={300} h={300} torcido={22} />
      {/* columpio vacío */}
      <g transform={`translate(4900 ${SUELO})`}>
        <path d="M-110 0 L-60 -300 H60 L110 0" fill="none" stroke="#2a1d14" strokeWidth={18} />
        <g transform={`rotate(${columpio} 0 -300)`}>
          <path d="M-30 -300 V-92 M30 -300 V-92" stroke="#c9b48f" strokeWidth={6} />
          <rect x={-42} y={-96} width={84} height={16} fill="#8a6a46" />
        </g>
      </g>
      {/* campanario */}
      <g transform={`translate(5170 ${SUELO})`}>
        <path d="M-85 0 V-520 H85 V0 Z" fill="#665443" stroke="#1d140e" strokeWidth={8} />
        <path d="M-115 -516 L0 -700 L115 -516 Z" fill="#2f1f1b" stroke="#c99968" strokeOpacity={0.45} strokeWidth={6} />
        <rect x={-48} y={-480} width={96} height={120} fill="#130d0a" />
        <path d="M-30 -385 Q-28 -458 0 -458 Q28 -458 30 -385 Z M-8 -385 v14 h16 v-14" fill="#b58a3e" />
        <path d="M-26 -160 h52 v160 h-52 z" fill="#1a120d" />
      </g>
      <Casa x={5400} w={380} h={340} torcido={-18} />
      {/* pozo */}
      <g transform={`translate(5890 ${SUELO})`}>
        <path d="M-60 0 V-90 H60 V0 Z M-60 -45 H60 M-20 -90 V-45 M25 -45 V0" fill="#6f6a63" stroke="#1d140e" strokeWidth={7} />
        <path d="M-52 -90 V-190 M52 -90 V-190 M-80 -185 L0 -235 L80 -185 Z" fill="#3a2418" stroke="#2a1d14" strokeWidth={10} />
      </g>
      <Casa x={6060} w={430} h={400} torcido={14} puerta={145} luz />
      {/* hoja de la puerta, se abre sobre la bisagra derecha */}
      <g transform={`translate(6375 ${SUELO}) scale(${1 - abre * 0.86} 1)`}>
        <rect x={-170} y={-330} width={170} height={330} fill="#6b4a2c" stroke="#1d140e" strokeWidth={8} />
        <path d="M-125 -330 V0 M-65 -330 V0" stroke="#3a2716" strokeWidth={5} />
        <circle cx={-145} cy={-160} r={9} fill="#d8b56a" />
      </g>
      <Casa x={6640} w={320} h={300} torcido={-26} />
      <Casa x={7180} w={360} h={360} torcido={30} luz />
      <Casa x={7620} w={330} h={300} torcido={-20} />
    </g>
  );
};

export const Camino: React.FC<{ camara: Camara }> = ({ camara }) => (
  <Capa camara={camara} f={1}>
    <rect x={-900} y={SUELO} width={9600} height={1400} fill="#140e10" />
    <rect x={-900} y={SUELO} width={2700} height={46} fill="#3b2a2c" />
    <rect x={1800} y={SUELO} width={2500} height={66} fill="#343a40" />
    <path d={`M1800 ${SUELO + 33} H4300`} stroke={AMARILLO} strokeOpacity={0.75} strokeWidth={9} strokeDasharray="70 60" />
    <rect x={4300} y={SUELO} width={4400} height={52} fill="#4a3a28" />
    <path d={`M-900 ${SUELO} H8700`} stroke="#f2dfc0" strokeOpacity={0.55} strokeWidth={5} />
    {new Array(150).fill(0).map((_, i) => (
      <ellipse
        key={i}
        cx={-400 + i * 58 + random(`pi${i}`) * 40}
        cy={SUELO + 90 + random(`pj${i}`) * 480}
        rx={6 + random(`pk${i}`) * 22}
        ry={4 + random(`pl${i}`) * 8}
        fill="#fff"
        opacity={0.05}
      />
    ))}
  </Capa>
);

/** Cartel de carretera dentro del mundo. */
export const Cartel: React.FC<{ ms: number; reloj: Reloj }> = ({ ms, reloj }) => (
  <g transform={`translate(2120 ${SUELO})`} opacity={visible(ms, reloj.ini("pista", -100), reloj.ini("pueblo"))}>
    <path d="M0 0 V-300" stroke="#9aa3ad" strokeWidth={18} />
    <rect x={-195} y={-440} width={390} height={140} rx={16} fill="#1f5f46" stroke="#eef4ef" strokeWidth={8} />
    <text y={-352} textAnchor="middle" fontSize={62} fontWeight={900} fill="#fff" fontFamily="Arial">
      ESPAÑA →
    </text>
  </g>
);
