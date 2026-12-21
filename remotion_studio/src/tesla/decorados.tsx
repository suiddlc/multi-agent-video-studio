import React from "react";
import { random } from "remotion";
import { Arco, C, lerp } from "./base";

/** Cielo nocturno electrico: degradado, estrellas, nubes y relampagos lejanos. */
export const Cielo: React.FC<{ frame: number; uid: string }> = ({ frame, uid }) => {
  const destello = Math.floor(frame / 47);
  const activo = frame % 47 < 8 && random(`d${destello}`) > 0.3;
  const bx = 120 + random(`bx${destello}`) * 840;
  return (
    <g>
      <linearGradient id={`${uid}-cielo`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={C.noche} />
        <stop offset="0.35" stopColor={C.noche2} />
        <stop offset="0.62" stopColor={C.violeta} />
        <stop offset="1" stopColor={C.petroleo} />
      </linearGradient>
      <rect x={-200} y={-200} width={1480} height={2320} fill={`url(#${uid}-cielo)`} />
      {Array.from({ length: 90 }, (_, i) => (
        <circle key={i} cx={random(`sx${i}`) * 1180 - 50} cy={random(`sy${i}`) * 900} r={1 + random(`sr${i}`) * 2.2} fill={C.hueso}
          opacity={0.35 + 0.35 * Math.sin(frame / 11 + i)} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse key={i} cx={((i * 310 + frame * (0.5 + i * 0.12)) % 1700) - 300} cy={180 + i * 130} rx={330} ry={55} fill="#f2b8a0" opacity={0.3} />
      ))}
      {activo && (
        <g>
          <rect x={-200} y={-200} width={1480} height={2320} fill={C.cian} opacity={0.07} />
          <Arco de={[bx, -40]} a={[bx + (random(`ex${destello}`) - 0.5) * 300, 620]} frame={frame} semilla="cielo" amp={220} grosor={0.6} />
        </g>
      )}
    </g>
  );
};

/** Horizonte de Nueva York, 1943: rascacielos art deco, depositos de agua y ventanas. */
export const Horizonte: React.FC<{ base: number; frame: number }> = ({ base, frame }) => (
  <g>
    {Array.from({ length: 17 }, (_, i) => {
      const x = -200 + i * 90;
      const h = 150 + random(`h${i}`) * 330 + (i === 8 ? 260 : 0);
      const w = 78 + random(`w${i}`) * 30;
      const top = base - h;
      return (
        <g key={i}>
          <rect x={x} y={top} width={w} height={h + 1100} fill="#2c4f70" />
          <rect x={x + w * 0.18} y={top - 40} width={w * 0.64} height={42} fill="#2c4f70" />
          {i % 4 === 0 && <path d={`M${x + w / 2} ${top - 150}l9 110h-18z`} fill="#2c4f70" />}
          {i % 5 === 2 && (
            <g fill="#2c4f70" stroke="#2c4f70" strokeWidth={5}>
              <rect x={x + 14} y={top - 92} width={44} height={38} />
              <path d={`M${x + 12} ${top - 92}l24 -22l24 22zM${x + 20} ${top - 54}l-4 18M${x + 52} ${top - 54}l4 18`} />
            </g>
          )}
          {Array.from({ length: 36 }, (_, j) => {
            const on = random(`v${i}-${j}-${Math.floor(frame / 120)}`) > 0.72;
            return on ? <rect key={j} x={x + 10 + (j % 4) * ((w - 24) / 4)} y={top + 18 + Math.floor(j / 4) * 34} width={9} height={15} fill="#ffe09a" opacity={0.95} /> : null;
          })}
        </g>
      );
    })}
  </g>
);

/** Hotel New Yorker: torre escalonada con rotulo en la azotea. */
export const Hotel: React.FC<{ frame: number; resaltar: number }> = ({ frame, resaltar }) => {
  const niveles: [number, number, number][] = [[140, 800, 1100], [230, 620, 190], [320, 440, 170], [400, 280, 130]];
  let y = 1980;
  const bloques = niveles.map(([x, w, h], i) => {
    y -= h;
    const cols = Math.floor((w - 50) / 62);
    return (
      <g key={i}>
        <rect x={x} y={y} width={w} height={h} fill="#566094" />
        <rect x={x} y={y} width={w} height={14} fill="#8c84b8" />
        {Array.from({ length: cols * Math.floor((h - 30) / 62) }, (_, j) => {
          const on = random(`hot${i}-${j}`) > 0.62;
          return <rect key={j} x={x + 30 + (j % cols) * 62} y={y + 36 + Math.floor(j / cols) * 62} width={26} height={38} rx={3} fill={on ? C.oro : "#2b3358"} opacity={on ? 0.85 : 1} />;
        })}
      </g>
    );
  });
  const top = y;
  // ventana de la habitacion 3327
  const vx = 512;
  const vy = 760;
  return (
    <g>
      {bloques}
      <g>
        <path d={`M430 ${top}v-60M650 ${top}v-60`} stroke="#8c84b8" strokeWidth={10} />
        <rect x={300} y={top - 150} width={480} height={96} fill="#1d2444" stroke={C.rojo} strokeWidth={6} />
        <text x={540} y={top - 82} textAnchor="middle" fontFamily="Bahnschrift, Arial" fontWeight={700} fontSize={66} letterSpacing={6} fill={C.rojo}
          opacity={frame % 70 < 3 ? 0.4 : 1}>NEW YORKER</text>
      </g>
      <g opacity={resaltar}>
        <circle cx={vx + 28} cy={vy + 30} r={90 + 10 * Math.sin(frame / 5)} fill="none" stroke={C.cian} strokeWidth={7} strokeDasharray="30 18" />
        <rect x={vx} y={vy} width={56} height={62} fill={C.cian} />
      </g>
    </g>
  );
};

/** Interior de la habitacion 3327 con ventana (el cielo se ve a traves). */
export const Habitacion: React.FC<{ frame: number; uid: string; placa?: boolean }> = ({ frame, uid, placa = true }) => (
  <g>
    <mask id={`${uid}-hueco`}>
      <rect x={-200} y={-200} width={1480} height={2320} fill="#fff" />
      <path d="M70 800V400Q250 230 430 400V800Z" fill="#000" />
    </mask>
    <g mask={`url(#${uid}-hueco)`}>
      <rect x={-200} y={-200} width={1480} height={2320} fill="#3f6b80" />
      {Array.from({ length: 19 }, (_, i) => (
        <g key={i}>
          <rect x={-200 + i * 80} y={-200} width={26} height={1600} fill="#4b7c91" />
          {Array.from({ length: 11 }, (_, j) => (
            <path key={j} d={`M${-147 + i * 80} ${40 + j * 130}l13 20l-13 20l-13 -20z`} fill="#86afb9" />
          ))}
        </g>
      ))}
      <rect x={-200} y={1400} width={1480} height={720} fill="#5a3f48" />
      <rect x={-200} y={1385} width={1480} height={30} fill="#a8704a" />
    </g>
    <path d="M70 800V400Q250 230 430 400V800Z" fill="none" stroke="#ffc65c" strokeWidth={70} opacity={0.28} />
    <path d="M70 800V400Q250 230 430 400V800Z" fill="none" stroke="#7a5237" strokeWidth={26} />
    <path d="M250 316V800M70 560H430" stroke="#7a5237" strokeWidth={9} />
    <rect x={40} y={800} width={420} height={30} rx={6} fill="#a06c46" />
    <path d="M40 285Q120 520 30 860H-30V285ZM460 285Q390 520 470 860H520V285Z" fill="#8c3550" />
    <rect x={20} y={265} width={480} height={22} rx={11} fill={C.cobre} />
    {/* placa de la habitacion */}
    <g transform="translate(850 330)" opacity={placa ? 1 : 0}>
      <rect x={-125} y={-70} width={250} height={140} rx={16} fill="#12101f" stroke={C.oro} strokeWidth={7} />
      <text y={-22} textAnchor="middle" fontFamily="Bahnschrift, Arial" fontSize={30} letterSpacing={5} fill={C.hueso}>HABITACIÓN</text>
      <text y={48} textAnchor="middle" fontFamily="Bahnschrift, Arial" fontWeight={700} fontSize={70} fill={C.oro}>3327</text>
    </g>
    {/* lampara de pared */}
    <circle cx={880} cy={640} r={260 + 8 * Math.sin(frame / 9)} fill={C.oro} opacity={0.22} />
    <path d="M840 650L862 580H918L940 650Z" fill={C.oro} opacity={0.85} />
    <path d="M890 650V730H980" stroke={C.cobre} strokeWidth={9} fill="none" />
  </g>
);

/** Torre Wardenclyffe (base en x=0,y=0; altura ~900). caida: 0 en pie, 1 derrumbada. */
export const Torre: React.FC<{ caida: number; frame: number }> = ({ caida, frame }) => {
  const ancho = (y: number) => 230 - (-y / 700) * 130; // semiancho a la altura y
  const tramo = (y0: number, y1: number) => {
    const a = ancho(y0);
    const b = ancho(y1);
    return (
      <g stroke="#c58a58" strokeWidth={11} fill="none" strokeLinecap="round">
        <path d={`M${-a} ${y0}L${-b} ${y1}M${a} ${y0}L${b} ${y1}M${-a / 3} ${y0}L${-b / 3} ${y1}M${a / 3} ${y0}L${b / 3} ${y1}`} />
        <path d={`M${-a} ${y0}H${a}M${-b} ${y1}H${b}`} />
        <path strokeWidth={5} d={`M${-a} ${y0}L${-b / 3} ${y1}L${a / 3} ${y0}L${b} ${y1}M${a} ${y0}L${b / 3} ${y1}L${-a / 3} ${y0}L${-b} ${y1}`} />
      </g>
    );
  };
  const c = (ini: number) => {
    const t = Math.max(0, Math.min(1, (caida - ini) / (1 - ini)));
    return t * t;
  };
  const sec = (ini: number, px: number, py: number, rot: number, dx: number, dy: number, hijo: React.ReactNode) => (
    <g transform={`translate(${dx * c(ini)} ${dy * c(ini)}) rotate(${rot * c(ini)} ${px} ${py})`}>{hijo}</g>
  );
  return (
    <g>
      {sec(0.3, 230, 0, 24, 60, 40, tramo(0, -240))}
      {sec(0.15, 170, -240, 58, 130, 200, tramo(-240, -470))}
      {sec(0.05, 120, -470, 82, 190, 390, tramo(-470, -700))}
      {sec(0, 100, -700, 105, 280, 660,
        <g>
          <path d="M-250 -720C-250 -880 -140 -930 0 -930C140 -930 250 -880 250 -720C160 -680 -160 -680 -250 -720Z" fill="#3d476e" stroke="#c9d2ee" strokeWidth={8} />
          <path d="M-205 -712Q-190 -900 0 -925M-105 -696Q-100 -900 0 -925M0 -690V-925M105 -696Q100 -900 0 -925M205 -712Q190 -900 0 -925M-240 -780Q0 -730 240 -780" stroke="#c9d2ee" strokeWidth={4} fill="none" />
          <ellipse cx={0} cy={-700} rx={190} ry={22} fill="#1f2440" />
          <circle cx={0} cy={-940} r={20} fill={C.cian} opacity={0.7 + 0.3 * Math.sin(frame / 3)} />
        </g>,
      )}
    </g>
  );
};

/** Laboratorio de ladrillo de Wardenclyffe (suelo en y). */
export const Laboratorio: React.FC<{ y: number }> = ({ y }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M520 0V-260L800 -370L1180 -260V0Z" fill="#94524f" />
    <path d="M505 -255L800 -385L1190 -255" stroke="#1c1228" strokeWidth={30} fill="none" />
    <rect x={770} y={-470} width={56} height={120} fill="#94524f" />
    <rect x={760} y={-485} width={76} height={20} fill="#1c1228" />
    {[570, 690, 810, 930, 1050].map((x) => (
      <path key={x} d={`M${x} -60V-180Q${x + 35} -225 ${x + 70} -180V-60Z`} fill="#ffdc8a" opacity={1} stroke="#1c1228" strokeWidth={10} />
    ))}
    <rect x={-200} y={0} width={1480} height={900} fill="#27475f" />
    <path d="M-200 0H1280" stroke={C.cianOsc} strokeWidth={5} opacity={0.5} />
  </g>
);

export const Polvo: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) =>
  t <= 0 ? null : (
    <g>
      {Array.from({ length: 34 }, (_, i) => {
        const a = random(`pa${i}`);
        return <circle key={i} cx={x + (a - 0.3) * 760 * Math.min(1, t * 1.3)} cy={y - random(`pb${i}`) * 230 * t} r={20 + random(`pc${i}`) * 90 * t}
          fill={i % 2 ? "#8b7b8f" : "#5d5470"} opacity={lerp(t, 0.3, 1.8, 0.6, 0)} />;
      })}
    </g>
  );

/** Almacen federal: estanterias, ventanas altas y lamparas colgantes. */
export const Almacen: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    <rect x={-200} y={-200} width={1480} height={2320} fill="#3a566e" />
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x={-180 + i * 125} y={-200} width={20} height={1500} fill="#4d6c85" />
    ))}
    {[240, 540, 840].map((x, i) => {
      const s = Math.sin(frame / 25 + i * 2) * 4;
      return (
        <g key={x} transform={`rotate(${s} ${x} -100)`}>
          <path d={`M${x} -100V230`} stroke="#44516e" strokeWidth={5} />
          <path d={`M${x} 260L${x - 230} 1400H${x + 230}Z`} fill="#ffd27a" opacity={0.24} />
          <path d={`M${x - 60} 270Q${x} 190 ${x + 60} 270Z`} fill="#44516e" />
          <ellipse cx={x} cy={272} rx={44} ry={18} fill="#fff0c0" />
        </g>
      );
    })}
    <rect x={-200} y={1290} width={1480} height={830} fill="#2a4056" />
  </g>
);
