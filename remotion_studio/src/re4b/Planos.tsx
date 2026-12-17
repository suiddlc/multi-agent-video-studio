import { random } from "remotion";
import { Stickman } from "../re4/Personajes";
import { AMARILLO, ROJO, SUELO, tramo } from "../re4/tiempo";

/** Corte de la casa de dos pisos, visto desde dentro. ms relativo a los golpes. */
export const Interior: React.FC<{ ms: number; frame: number; bloqueo: number; golpes: number; rotura: number; sube: number }> = ({
  ms,
  frame,
  bloqueo,
  golpes,
  rotura,
  sube,
}) => {
  const sacude = golpes * Math.max(0, Math.sin(ms / 95)) * 16;
  const ventana = (x: number, y: number, k: number) => (
    <g key={k} transform={`translate(${x + (random(`w${k}${frame}`) - 0.5) * sacude} ${y})`}>
      <rect width={230} height={210} fill="#5a1620" stroke="#2a1b10" strokeWidth={18} />
      <g fill="#0b0709" opacity={golpes}>
        <circle cx={115} cy={92} r={44} />
        <path d="M45 210 Q50 130 115 130 Q180 130 185 210 Z" />
        <circle cx={100} cy={88} r={7} fill="#ff3b30" />
        <circle cx={130} cy={88} r={7} fill="#ff3b30" />
      </g>
      {rotura > k * 0.25 ? (
        <g>
          <path d="M20 20 L110 100 L70 180 M110 100 L200 50 M110 100 L190 170" stroke="#eef6ff" strokeWidth={6} fill="none" />
          <path d={`M${250 - rotura * 90} 150 L110 ${120 + Math.sin(frame / 3 + k) * 14}`} stroke="#0b0709" strokeWidth={30} strokeLinecap="round" />
        </g>
      ) : (
        <path d="M115 0 V210 M0 105 H230" stroke="#8a6a46" strokeWidth={10} />
      )}
      <path d="M-20 40 L250 90 M-20 170 L250 130" stroke="#8a6a46" strokeWidth={26} opacity={bloqueo} />
    </g>
  );
  return (
    <g>
      <rect width={1080} height={1920} fill="#0d0809" />
      <path d="M40 470 L540 290 L1040 470 Z" fill="#33211c" />
      <rect x={70} y={470} width={940} height={830} fill="#4e3826" stroke="#1d140e" strokeWidth={14} />
      {new Array(13).fill(0).map((_, i) => (
        <path key={i} d={`M70 ${500 + i * 62} H1010`} stroke="#000" strokeOpacity={0.2} strokeWidth={6} />
      ))}
      <rect x={70} y={862} width={940} height={34} fill="#2a1b10" />
      {ventana(150, 560, 0)}
      {ventana(700, 560, 1)}
      {ventana(720, 960, 2)}
      {/* escalera */}
      <path d="M560 1300 L400 896" stroke="#2a1b10" strokeWidth={30} />
      {new Array(7).fill(0).map((_, i) => (
        <path key={i} d={`M${560 - i * 23 - 50} ${1270 - i * 56} h80`} stroke="#8a6a46" strokeWidth={14} />
      ))}
      {/* puerta que tiembla y armario que la bloquea */}
      <g transform={`translate(${110 + sacude} 930)`}>
        <rect width={210} height={370} fill="#6b4a2c" stroke="#1d140e" strokeWidth={14} />
        <path d="M70 0 V370 M140 0 V370" stroke="#3a2716" strokeWidth={8} />
      </g>
      <g transform={`translate(${620 - bloqueo * 320 + sacude * 0.6} 1020)`}>
        <rect width={170} height={280} fill="#7a5230" stroke="#1d140e" strokeWidth={12} />
        <path d="M85 0 V280 M65 140 h-8 M105 140 h8" stroke="#1d140e" strokeWidth={10} />
      </g>
      <g transform={`translate(0 ${(1 - sube) * 0 - sube * 438})`}>
        <Stickman
          x={bloqueo < 1 ? 870 - bloqueo * 320 : 550 - sube * 70}
          mira={bloqueo < 1 || sube > 0.99 ? -1 : 1}
          fase={ms / 90}
          paso={bloqueo > 0 && bloqueo < 1 ? 1 : 0}
          foto={0}
          susto={0}
          llama={0}
          pistola={tramo(sube, 0.5, 0.5)}
          cabeza={0}
          respira={Math.sin(frame / 7)}
        />
      </g>
      <rect y={SUELO} width={1080} height={620} fill="#171012" />
    </g>
  );
};

/** El hombre del saco con la motosierra. `cerca` 0..1. */
export const Motosierra: React.FC<{ frame: number; cerca: number }> = ({ frame, cerca }) => {
  const vib = (k: string) => (random(`${k}${frame}`) - 0.5) * 18;
  return (
    <g>
      <rect width={1080} height={1920} fill="#2a0509" />
      <circle cx={540} cy={850} r={520 + Math.sin(frame / 3) * 30} fill="#7d101c" opacity={0.6} />
      <g transform={`translate(${540 + vib("a")} ${1330 + vib("b")}) scale(${0.86 + cerca * 0.3})`}>
        <path d="M-260 80 Q-290 -430 -90 -500 H100 Q290 -430 270 80 Z" fill="#171012" stroke="#c96a5a" strokeWidth={9} />
        <path d="M-130 -380 H140 L170 60 H-160 Z" fill="#6b4f36" stroke="#2a1b10" strokeWidth={8} />
        <path d="M-118 -500 Q-150 -790 10 -800 Q165 -790 130 -500 Q10 -460 -118 -500 Z" fill="#b9a47c" stroke="#1b1410" strokeWidth={10} />
        <path d="M-118 -520 Q10 -470 130 -520" stroke="#4a3620" strokeWidth={16} fill="none" />
        <circle cx={-38} cy={-660} r={28} fill="#0b0506" />
        <circle cx={-38} cy={-660} r={8} fill="#ff2f2f" />
        <path d="M45 -690 l50 50 M95 -690 l-50 50 M-60 -585 h120 M-40 -603 v36 M0 -603 v36 M40 -603 v36" stroke="#1b1410" strokeWidth={9} />
        <g transform={`translate(${vib("c")} ${-240 + vib("d")}) rotate(-12)`}>
          <rect x={-230} y={-70} width={220} height={150} rx={24} fill="#c4571f" stroke="#1b1410" strokeWidth={11} />
          <path d="M-200 -70 q60 -90 150 0" fill="none" stroke="#1b1410" strokeWidth={24} />
          <path d="M-10 -40 H370 Q430 8 370 56 H-10 Z" fill="#cfd6de" stroke="#1b1410" strokeWidth={10} />
          <path d="M-10 -52 H375 Q448 8 375 68 H-10" fill="none" stroke="#eef2f6" strokeWidth={18} strokeDasharray="14 18" strokeDashoffset={-frame * 14} />
          <circle cx={-160} cy={20} r={38} fill="#f0d9c0" stroke="#1b1410" strokeWidth={8} />
          <circle cx={-30} cy={50} r={36} fill="#f0d9c0" stroke="#1b1410" strokeWidth={8} />
        </g>
      </g>
      {new Array(16).fill(0).map((_, i) => (
        <path
          key={i}
          d={`M${740 + vib(`s${i}`) * 9} ${940 + vib(`t${i}`) * 9} l${vib(`u${i}`) * 5} ${vib(`v${i}`) * 5}`}
          stroke={AMARILLO}
          strokeWidth={9}
          strokeLinecap="round"
        />
      ))}
      <rect width={1080} height={1920} fill="none" stroke={ROJO} strokeWidth={46} opacity={0.35 + 0.35 * Math.sin(frame / 2)} />
    </g>
  );
};

/** Plano de la campana con ondas expansivas; ms desde el primer tañido. */
export const Campana: React.FC<{ ms: number }> = ({ ms }) => {
  const giro = Math.sin(ms / 170) * 24;
  return (
    <g>
      <rect width={1080} height={1920} fill="#1d2a44" />
      <circle cx={860} cy={520} r={90} fill="#f4e8c8" />
      {[0, 1, 2, 3].map((i) => {
        const t = ((ms + i * 260) % 1040) / 1040;
        return <circle key={i} cx={540} cy={860} r={150 + t * 800} fill="none" stroke="#ffe9a8" strokeWidth={22 * (1 - t) + 3} opacity={(1 - t) * 0.8} />;
      })}
      <path d="M180 1920 V620 L540 330 L900 620 V1920 H760 V760 Q540 560 320 760 V1920 Z" fill="#3a3342" stroke="#14101a" strokeWidth={12} />
      <path d="M300 640 H780" stroke="#4a2f1c" strokeWidth={40} />
      <g transform={`translate(540 650) rotate(${giro})`}>
        <path d="M-40 0 h80 v50 h-80 Z" fill="#4a2f1c" />
        <path d="M-190 370 Q-130 330 -120 190 Q-110 50 0 45 Q110 50 120 190 Q130 330 190 370 Z" fill="#c79a45" stroke="#2a1b10" strokeWidth={12} />
        <path d="M-60 100 Q-90 190 -90 300" stroke="#f4d58c" strokeWidth={20} fill="none" strokeLinecap="round" />
        <g transform={`rotate(${-giro * 1.6} 0 280)`}>
          <path d="M0 280 V400" stroke="#2a1b10" strokeWidth={18} />
          <circle cx={0} cy={420} r={36} fill="#8a6a30" stroke="#2a1b10" strokeWidth={8} />
        </g>
      </g>
      <rect y={1250} width={1080} height={670} fill="#0d0a10" opacity={0.75} />
    </g>
  );
};
