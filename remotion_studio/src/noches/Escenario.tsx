import { random } from "remotion";
import { Camara, Capa } from "../re4/Escenario";
import { SUELO } from "../re4/tiempo";

const rango = (n: number) => new Array(n).fill(0).map((_, i) => i);

export const Cielo: React.FC<{ camara: Camara; frame: number; medio: string; horizonte: string }> = ({ camara, frame, medio, horizonte }) => (
  <>
    <defs>
      <linearGradient id="nb-cielo" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#111a3d" />
        <stop offset="0.36" stopColor={medio} />
        <stop offset="0.62" stopColor={horizonte} />
      </linearGradient>
      <radialGradient id="nb-halo">
        <stop offset="0" stopColor="#ffd58a" stopOpacity="0.75" />
        <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nb-niebla">
        <stop offset="0" stopColor="#dbe4f5" stopOpacity="0.55" />
        <stop offset="1" stopColor="#dbe4f5" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="nb-vineta" cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.55" stopColor="#04050d" stopOpacity="0" />
        <stop offset="1" stopColor="#04050d" stopOpacity="0.72" />
      </radialGradient>
    </defs>
    <rect x={-40} y={-40} width={1160} height={2000} fill="url(#nb-cielo)" />
    {rango(45).map((i) => (
      <circle
        key={i}
        cx={random(`sx${i}`) * 1080}
        cy={random(`sy${i}`) * 520}
        r={1 + random(`sr${i}`) * 2}
        fill="#fff"
        opacity={0.25 + 0.25 * Math.sin(frame / 18 + i)}
      />
    ))}
    <circle cx={850 - camara.x * 0.02} cy={450} r={150} fill="url(#nb-halo)" opacity={0.45} />
    <circle cx={850 - camara.x * 0.02} cy={450} r={55} fill="#f6efdc" opacity={0.9} />
  </>
);

/** Silueta lejana de San Petersburgo (cúpula, agujas) y fachadas con ventanas. */
export const Ciudad: React.FC<{ camara: Camara; frame: number }> = ({ camara, frame }) => (
  <>
    <Capa camara={camara} f={0.3}>
      <g fill="#2c3766" opacity={0.85}>
        {rango(16).map((i) => (
          <rect key={i} x={-700 + i * 190} y={SUELO - 240 - random(`l${i}`) * 110} width={200} height={460} />
        ))}
        {/* catedral con cúpula */}
        <rect x={180} y={SUELO - 430} width={220} height={430} />
        <path d={`M205 ${SUELO - 430} a85 100 0 0 1 170 0 Z`} />
        <path d={`M290 ${SUELO - 525} v-75 M275 ${SUELO - 580} h30`} stroke="#2c3766" strokeWidth={10} />
        {/* agujas */}
        {[760, 1500].map((x) => (
          <path key={x} d={`M${x - 45} ${SUELO} V${SUELO - 400} h25 L${x} ${SUELO - 760} L${x + 20} ${SUELO - 400} h25 V${SUELO} Z`} />
        ))}
      </g>
    </Capa>
    <Capa camara={camara} f={0.62}>
      {rango(13).map((i) => {
        const w = 330;
        const x = -700 + i * 345;
        const h = 330 + random(`f${i}`) * 130;
        return (
          <g key={i}>
            <rect x={x} y={SUELO - h} width={w} height={h} fill={["#3b3358", "#2f3357", "#43344f"][i % 3]} />
            <rect x={x - 8} y={SUELO - h - 16} width={w + 16} height={20} fill="#211d38" />
            {rango(12).map((v) => {
              const luz = random(`v${i}-${v}`) > 0.72;
              return (
                <rect
                  key={v}
                  x={x + 30 + (v % 4) * 76}
                  y={SUELO - h + 40 + Math.floor(v / 4) * 86}
                  width={36}
                  height={54}
                  rx={16}
                  fill={luz ? "#ffcf7d" : "#181a33"}
                  opacity={luz ? 0.75 + 0.1 * Math.sin(frame / 23 + v + i) : 0.9}
                />
              );
            })}
          </g>
        );
      })}
    </Capa>
  </>
);

export const Farola: React.FC<{ x: number; frame: number; fuerza?: number }> = ({ x, frame, fuerza = 1 }) => {
  const titila = fuerza * (0.92 + 0.08 * Math.sin(frame / 7 + x));
  return (
    <g>
      <circle cx={x} cy={SUELO - 440} r={200} fill="url(#nb-halo)" opacity={0.75 * titila} />
      <path d={`M${x} ${SUELO} V${SUELO - 410}`} stroke="#14131f" strokeWidth={15} />
      <path d={`M${x - 26} ${SUELO} h52 M${x - 16} ${SUELO - 30} h32`} stroke="#14131f" strokeWidth={14} />
      <path d={`M${x - 30} ${SUELO - 412} L${x - 38} ${SUELO - 466} L${x} ${SUELO - 494} L${x + 38} ${SUELO - 466} L${x + 30} ${SUELO - 412} Z`} fill="#ffe2a0" opacity={titila} stroke="#14131f" strokeWidth={9} />
    </g>
  );
};

export const FAROLAS = [-220, 420, 1180, 1960, 2560, 3060, 3640];

/** Muelle, barandilla, puente de piedra y canal con reflejos animados. */
export const Canal: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    <rect x={-1500} y={SUELO + 60} width={6500} height={1500} fill="#121a38" />
    {/* reflejos de las farolas */}
    {FAROLAS.map((x) =>
      rango(13).map((i) => (
        <path
          key={`${x}-${i}`}
          d={`M${x - 34 + Math.sin(frame / 9 + i * 1.7 + x) * 20 + i} ${SUELO + 150 + i * 46} h${68 - i * 3}`}
          stroke="#ffcf7d"
          strokeWidth={11}
          strokeLinecap="round"
          opacity={0.6 - i * 0.042}
        />
      )),
    )}
    {rango(150).map((i) => (
      <path
        key={i}
        d={`M${-1400 + ((random(`ax${i}`) * 6200 + frame * (0.5 + random(`av${i}`))) % 6200)} ${SUELO + 120 + random(`ay${i}`) * 700} h${30 + random(`al${i}`) * 80}`}
        stroke="#8fb0e8"
        strokeWidth={5}
        strokeLinecap="round"
        opacity={0.12 + 0.12 * Math.sin(frame / 11 + i)}
      />
    ))}
    {/* muro del muelle y arcos del puente */}
    <rect x={-1500} y={SUELO} width={6500} height={110} fill="#3d3a52" />
    {[1150, 1500, 1850].map((x) => (
      <path key={x} d={`M${x} ${SUELO + 110} a150 85 0 0 1 300 0 Z`} fill="#121a38" stroke="#5c5773" strokeWidth={10} />
    ))}
    <path d={`M-1500 ${SUELO} H5000`} stroke="#8d86a8" strokeWidth={12} />
    <path d={`M-1500 ${SUELO + 46} H5000`} stroke="#2b293d" strokeWidth={4} strokeDasharray="70 8" />
    {/* barandilla de hierro (queda detrás de los personajes) */}
    <g stroke="#1b1a2b" strokeWidth={8}>
      <path d={`M-1500 ${SUELO - 105} H5000`} strokeWidth={13} />
      {rango(100).map((i) => (
        <path key={i} d={`M${-1200 + i * 56} ${SUELO} V${SUELO - 105}`} />
      ))}
    </g>
  </g>
);

export const Niebla: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {rango(6).map((i) => (
      <ellipse
        key={i}
        cx={((random(`nx${i}`) * 1600 + frame * (0.5 + i * 0.12)) % 1900) - 400}
        cy={960 + i * 80}
        rx={430}
        ry={75}
        fill="url(#nb-niebla)"
        opacity={0.38}
      />
    ))}
  </>
);

export const Nieve: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {rango(90).map((i) => (
      <circle
        key={i}
        cx={(random(`px${i}`) * 1080 + Math.sin(frame / 40 + i) * 30 + 1080) % 1080}
        cy={(random(`py${i}`) * 1920 + frame * (0.7 + random(`pv${i}`) * 1.5)) % 1920}
        r={1.5 + random(`pr${i}`) * 3}
        fill="#f4f1ff"
        opacity={0.2 + random(`po${i}`) * 0.45}
      />
    ))}
  </>
);
