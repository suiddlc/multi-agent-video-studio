import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, random, spring, staticFile, useCurrentFrame } from "remotion";
import { Arco, Bobina, C, Camara, Capa, FPS, fr, Halo, lerp, Lienzo, Particulas, Palabra, TeslaProps } from "./base";
import { Almacen, Cielo, Habitacion, Horizonte, Hotel, Laboratorio, Polvo, Torre } from "./decorados";
import { Baules, CajaFuerte, Enfoque, Paloma, Plano } from "./objetos";
import { Expresion, Tesla } from "./Personaje";
import { Subtitulos } from "./Subtitulos";

/** Fotograma en que se dice una palabra (prefijo) a partir de cierto instante. */
const buscador = (bloques: Palabra[][]) => {
  const todas = bloques.flat();
  return (prefijo: string, defecto: number, desdeMs = 0) => {
    const p = todas.find((w) => w.inicioMs >= desdeMs && w.texto.replace(/[¿¡]/g, "").toLowerCase().startsWith(prefijo));
    return fr(p ? p.inicioMs : defecto);
  };
};

const sp = (frame: number, desde: number, damping = 14) =>
  frame < desde ? 0 : spring({ frame: frame - desde, fps: FPS, config: { damping, stiffness: 110 } });

/** Pulso de luz de los arcos (0..1), compartido por bobinas y rostro. */
const pulso = (frame: number) => 0.3 + 0.7 * random(`pulso${Math.floor(frame / 3)}`);

const Gesto: React.FC<{
  x: number; y: number; escala?: number; pasos: [number, Expresion][]; luz: number; uid: string; opacidad?: number;
}> = ({ pasos, ...rest }) => {
  const frame = useCurrentFrame();
  let i = 0;
  while (i + 1 < pasos.length && frame >= pasos[i + 1][0]) i++;
  const [desde, a] = pasos[i];
  const e = rest.escala ?? 1;
  return (
    <g>
      <Halo x={rest.x} y={rest.y + 40 * e} r={600 * e} o={rest.opacidad ?? 1} />
      <Tesla {...rest} frame={frame} de={pasos[Math.max(0, i - 1)][1]} a={a} t={sp(frame, desde)} />
    </g>
  );
};

const Rotulo: React.FC<{ texto: string; sub?: string; desde: number; y?: number; color?: string }> = ({ texto, sub, desde, y = 230, color = C.cian }) => {
  const frame = useCurrentFrame();
  const t = sp(frame, desde);
  return (
    <Lienzo>
      <g transform={`translate(540 ${y}) scale(${0.7 + 0.3 * t})`} opacity={Math.min(1, t)} fontFamily="Bahnschrift, 'Segoe UI', Arial" textAnchor="middle">
        <text y={0} fontSize={84} fontWeight={700} letterSpacing={5} fill={C.hueso} stroke={C.tinta} strokeWidth={14} paintOrder="stroke">{texto}</text>
        <path d={`M${-230 * t} 30H${230 * t}`} stroke={color} strokeWidth={6} />
        {sub ? <text y={88} fontSize={44} letterSpacing={9} fill={color} stroke={C.tinta} strokeWidth={10} paintOrder="stroke">{sub}</text> : null}
      </g>
    </Lienzo>
  );
};

/** Dos bobinas laterales con arcos; se dibujan detras o delante segun la capa. */
const Bobinas: React.FC<{ frame: number; y: number; h: number; dx?: number; arcoCentral?: boolean; cabeza?: [number, number]; fuerza?: number }> = ({
  frame, y, h, dx = 430, arcoCentral = true, cabeza = [540, 560], fuerza = 1,
}) => {
  const b = pulso(frame);
  const izq: [number, number] = [540 - dx, y - h];
  const der: [number, number] = [540 + dx, y - h];
  return (
    <g>
      <Bobina x={izq[0]} y={y} h={h} brillo={b} />
      <Bobina x={der[0]} y={y} h={h} brillo={b} color={C.oro} />
      {arcoCentral && <Arco de={izq} a={[cabeza[0] - 60, cabeza[1] - 110]} frame={frame} semilla="ai" opacidad={fuerza * b} amp={150} />}
      {arcoCentral && <Arco de={der} a={[cabeza[0] + 60, cabeza[1] - 110]} frame={frame + 1} semilla="ad" color={C.oro} opacidad={fuerza * b} amp={150} />}
      <Arco de={izq} a={[izq[0] + 60, izq[1] - 250]} frame={frame} semilla="li" opacidad={fuerza * 0.8} amp={90} grosor={0.7} />
      <Arco de={der} a={[der[0] - 60, der[1] - 250]} frame={frame + 1} semilla="ld" color={C.oro} opacidad={fuerza * 0.8} amp={90} grosor={0.7} />
    </g>
  );
};

/** Primer plano: mesa de laboratorio con instrumentos en los margenes. */
const Mesa: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    <path d="M-200 1640Q540 1600 1280 1640V2120H-200Z" fill="#3a2b38" />
    <path d="M-200 1640Q540 1600 1280 1640" stroke={C.cobre} strokeWidth={9} fill="none" />
    {[[90, 1], [990, -1]].map(([x, s]) => (
      <g key={x} transform={`translate(${x} 1650) scale(${s} 1)`}>
        <path d="M-60 0V-120Q-60 -190 0 -190Q60 -190 60 -120V0Z" fill={C.cian} opacity={0.14} stroke="#9fe9ff" strokeWidth={5} />
        <path d="M-22 -10V-90L0 -125L22 -90V-10" stroke={C.oro} strokeWidth={5} fill="none" opacity={0.6 + 0.4 * Math.sin(frame / 4 + x)} />
        <rect x={-72} y={-8} width={144} height={36} rx={8} fill={C.cobre} />
      </g>
    ))}
  </g>
);

type EscenaProps = { m: TeslaProps["marcas"]; w: ReturnType<typeof buscador> };

/** e1: gancho. Tesla entre sus bobinas desde el fotograma 0, con zoom de entrada. */
const Gancho: React.FC<EscenaProps> = ({ w }) => {
  const frame = useCurrentFrame();
  const confisca = w("confisc", 3333);
  const zoom = spring({ frame, fps: FPS, config: { damping: 20, stiffness: 60 } });
  const cam: Camara = { x: Math.sin(frame / 50) * 24, y: 0, z: 1 + 0.16 * zoom + lerp(frame, 0, 200, 0, 0.05) };
  const luz = 0.4 + 0.6 * pulso(frame);
  return (
    <>
      <Capa cam={cam} prof={0.2}>
        <Cielo frame={frame} uid="gan" />
        <Horizonte base={1330} frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.6}>
        <Laboratorio y={1420} />
      </Capa>
      <Capa cam={cam} prof={1.0}>
        <Gesto x={540} y={900} escala={1.08} luz={luz} uid="t1"
          pasos={[[0, "concentrado"], [w("morir", 958), "melancolia"], [confisca, "misterio"]]} />
        <Bobinas frame={frame} y={1600} h={800} dx={440} cabeza={[540, 800]} />
        <Arco de={[100, 800]} a={[980, 800]} frame={frame} semilla="gancho" amp={90} opacidad={frame < 24 ? 1 : 0.35} />
      </Capa>
      <Capa cam={cam} prof={1.45}>
        <path d="M-200 1720Q300 1640 620 1720T1280 1690V2120H-200Z" fill="#16324a" />
        <Particulas frame={frame} semilla="gan" n={55} />
      </Capa>
      {frame < confisca ? (
        <Rotulo texto="NIKOLA TESLA" desde={-12} y={250} color={C.oro} />
      ) : (
        <Rotulo texto="SUS SECRETOS" sub="CONFISCADOS" desde={confisca} y={230} color={C.rojo} />
      )}
    </>
  );
};

/** e3a: exterior del Hotel New Yorker, Nueva York. */
const Exterior: React.FC<EscenaProps & { ini: number; corte: number }> = ({ w, ini, corte }) => {
  const frame = useCurrentFrame();
  const t = lerp(frame, ini, corte, 0, 1);
  const cam: Camara = { x: Math.sin(frame / 60) * 40, y: -t * 130, z: 1 + t * t * 0.45 };
  return (
    <>
      <Capa cam={cam} prof={0.25}>
        <Cielo frame={frame} uid="ext" />
        <Horizonte base={1250} frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.8}>
        <Halo x={540} y={1100} r={760} o={0.7} />
        <g transform="translate(0 300)">
          <Hotel frame={frame} resaltar={sp(frame, w("habitación", 18000))} />
        </g>
      </Capa>
      <Capa cam={cam} prof={1.5}>
        <path d="M-200 1700H150V1620H330V1700H760V1590H900V1700H1280V2120H-200Z" fill="#16324a" />
        <path d="M-200 390Q540 560 1280 350" stroke="#16324a" strokeWidth={7} fill="none" />
        <Particulas frame={frame} semilla="ext" n={34} />
      </Capa>
      <Rotulo texto="NUEVA YORK" sub="HABITACIÓN 3327" desde={ini + 4} y={230} />
    </>
  );
};

/** e3b: habitacion 3327, paloma en la ventana. */
const Cuarto: React.FC<EscenaProps & { ini: number }> = ({ m, w, ini }) => {
  const frame = useCurrentFrame();
  const nombra = w("paloma", 21000);
  const arma = w("arma", 24400);
  const mover = sp(frame, nombra - 14, 18);
  const cam: Camara = { x: Math.sin((frame - ini) / 75) * 38, y: Math.cos(frame / 90) * 14, z: 1.03 + lerp(frame, ini, fr(m.e3.finMs), 0, 0.06) };
  const llegada = sp(frame, nombra - 6, 16);
  const tx = 540 + mover * 170;
  const luz = pulso(frame);
  return (
    <>
      <Capa cam={cam} prof={0.25}>
        <Cielo frame={frame} uid="cua" />
        <Horizonte base={820} frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.55}>
        <Habitacion frame={frame} uid="cua" placa={frame < arma} />
        {frame >= nombra - 6 && <Paloma x={225 - (1 - llegada) * 420} y={800 - (1 - llegada) * 480} frame={frame} vuelo={1 - llegada} escala={1.2} />}
      </Capa>
      <Capa cam={cam} prof={0.9}>
        <Bobina x={1010} y={1680} h={620} brillo={luz} color={C.oro} />
        <Bobina x={50} y={1680} h={560} brillo={luz} />
        <Arco de={[1010, 1060]} a={[tx + 140, 760]} frame={frame} semilla="c1" color={C.oro} opacidad={luz * 0.9} amp={110} />
        <Arco de={[50, 1120]} a={[tx - 190, 980]} frame={frame + 1} semilla="c2" opacidad={luz * 0.9} amp={120} />
        <Gesto x={tx} y={1000} escala={0.95} luz={luz} uid="t2"
          pasos={[[ini, "concentrado"], [nombra, "melancolia"], [w("fórmulas", 23000), "concentrado"], [arma, "misterio"]]} />
      </Capa>
      <Capa cam={cam} prof={1.45}>
        <Mesa frame={frame} />
        <Particulas frame={frame} semilla="cua" n={40} />
      </Capa>
      {frame >= arma ? <Rotulo texto="UN ARMA" sub="SEGÚN ÉL DECÍA" desde={arma} y={190} color={C.rojo} /> : null}
    </>
  );
};

/** e2: Wardenclyffe, el plano y el derribo de 1917. */
const Wardenclyffe: React.FC<EscenaProps & { ini: number }> = ({ w, ini }) => {
  const frame = useCurrentFrame();
  const energia = w("energía", 9400);
  const torre = w("torre", 12100);
  const derribo = w("derrib", 15200);
  const caida = lerp(frame, derribo, derribo + 46, 0, 1);
  const golpe = frame >= derribo ? Math.max(0, 1 - (frame - derribo) / 55) : 0;
  const cam: Camara = {
    x: Math.sin((frame - ini) / 80) * 45 + golpe * Math.sin(frame * 2.3) * 22,
    y: golpe * Math.cos(frame * 3.1) * 18,
    z: 1.02 + lerp(frame, ini, derribo, 0, 0.07),
  };
  const sube = sp(frame, ini, 15);
  const luz = caida > 0.4 ? 0.15 : pulso(frame);
  return (
    <>
      <Capa cam={cam} prof={0.2}>
        <Cielo frame={frame} uid="war" />
        <Horizonte base={1180} frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.65}>
        <g transform={`translate(400 ${1240 + (1 - sube) * 900}) scale(0.85)`}>
          <Torre caida={caida} frame={frame} />
          {caida === 0 && (
            <g>
              <Arco de={[0, -940]} a={[-340, -1010]} frame={frame} semilla="t1" opacidad={luz} />
              <Arco de={[0, -940]} a={[420, -930]} frame={frame + 1} semilla="t2" opacidad={luz} />
              <Arco de={[0, -940]} a={[120, -1120]} frame={frame} semilla="t3" color={C.oro} opacidad={luz} />
              {[0, 1, 2].map((i) => {
                const k = (((frame + i * 20) % 60) / 60);
                return <circle key={i} cx={0} cy={-850} r={120 + k * 480} fill="none" stroke={C.cian} strokeWidth={6} opacity={(1 - k) * 0.55 * sp(frame, energia)} />;
              })}
            </g>
          )}
        </g>
        <Laboratorio y={1240} />
        <Polvo x={560} y={1240} t={frame < derribo + 16 ? 0 : (frame - derribo - 16) / 40} />
      </Capa>
      <Capa cam={cam} prof={1.0}>
        <Gesto x={835} y={1130} escala={0.62} luz={luz} uid="t3"
          pasos={[[ini, "concentrado"], [energia, "asombro"], [w("cortaron", 13900), "misterio"], [derribo, "melancolia"]]} />
        <Plano x={235} y={1160} t={sp(frame, energia)} />
        <Bobina x={1050} y={1720} h={420} brillo={luz} />
        <Arco de={[1050, 1300]} a={[900, 960]} frame={frame} semilla="w1" opacidad={luz} amp={90} />
      </Capa>
      <Capa cam={cam} prof={1.45}>
        <path d="M-200 1700Q200 1620 520 1710T1280 1680V2120H-200Z" fill="#16324a" />
        <Particulas frame={frame} semilla="war" n={36} />
      </Capa>
      {frame < torre ? (
        <Rotulo texto="ENERGÍA" sub="SIN CABLES" desde={ini + 4} y={200} />
      ) : frame < derribo ? (
        <Rotulo texto="WARDENCLYFFE" desde={torre} y={200} />
      ) : (
        <Rotulo texto="DERRIBADA" sub="1917" desde={derribo} y={220} color={C.rojo} />
      )}
    </>
  );
};

/** e4: los 80 baules confiscados. */
const Confiscados: React.FC<EscenaProps & { ini: number }> = ({ w, ini }) => {
  const frame = useCurrentFrame();
  const ochenta = w("ochenta", 34800, 30000);
  const inicioPila = ochenta - 8;
  const finPila = inicioPila + 48;
  const cam: Camara = { x: Math.sin((frame - ini) / 55) * 30, y: 0, z: 1.02 + lerp(frame, ini, ini + 200, 0, 0.06) };
  const n = Math.min(80, Math.max(0, Math.floor(((frame - inicioPila) / (finPila - inicioPila)) * 80) + 1));
  const luz = pulso(frame) * 0.6;
  const sale = lerp(frame, inicioPila - 6, inicioPila + 10, 1, 0);
  return (
    <>
      <Capa cam={cam} prof={0.3}>
        <Almacen frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.75}>
        {sale > 0 && <Gesto x={540} y={820 + (1 - sale) * 120} escala={0.95} luz={luz} uid="t4" opacidad={sale} pasos={[[ini, "melancolia"]]} />}
        <Baules frame={frame} inicio={inicioPila} fin={finPila} />
      </Capa>
      <Capa cam={cam} prof={1.4}>
        {/* siluetas de agentes federales */}
        {[[30, 1], [1050, -1]].map(([x, s]) => (
          <g key={x} transform={`translate(${x - s * 190 * (1 - sp(frame, w("agentes", 32400)))} 1650) scale(${s} 1)`} fill="#04050a">
            <path d="M-170 500Q-160 40 0 30Q150 40 160 500Z" />
            <ellipse cy={-40} rx={66} ry={82} />
            <ellipse cy={-100} rx={124} ry={20} />
            <path d="M-68 -104Q-62 -196 0 -176Q62 -196 68 -104Z" />
          </g>
        ))}
        <Particulas frame={frame} semilla="alm" n={24} opacidad={0.6} />
      </Capa>
      {frame >= inicioPila ? (
        <Rotulo texto={`${n} BAÚLES`} sub="CONFISCADOS" desde={inicioPila} y={230} color={C.rojo} />
      ) : (
        <Rotulo texto="ENERO 1943" desde={ini + 4} y={230} />
      )}
    </>
  );
};

/** e5: la caja fuerte, abierta y vacia. */
const Cerradura: React.FC<EscenaProps & { ini: number }> = ({ w, ini }) => {
  const frame = useCurrentFrame();
  const caja = w("caja", 41100, 40500);
  const vacia = w("desapare", 42400);
  const t = sp(frame, caja - 8, 13);
  const abre = lerp(frame, vacia - 14, vacia + 6, 0, 1);
  const cam: Camara = { x: Math.sin((frame - ini) / 70) * 30, y: 0, z: 1.02 + lerp(frame, ini, ini + 190, 0, 0.07) };
  const luz = pulso(frame);
  const desvanece = lerp(frame, vacia, vacia + 18, 0, 1);
  return (
    <>
      <Capa cam={cam} prof={0.25}>
        <Cielo frame={frame} uid="cer" />
        <Horizonte base={820} frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.55}>
        <Habitacion frame={frame} uid="cer" placa={false} />
      </Capa>
      <Capa cam={cam} prof={0.95}>
        {t < 0.98 && <Gesto x={540} y={860 - t * 80} escala={1} luz={luz} uid="t5" opacidad={1 - t} pasos={[[ini, "misterio"]]} />}
        {frame >= caja - 8 && (
          <g>
            <Halo x={540} y={900} r={720} o={t} />
            <g transform={`translate(540 ${880 + (1 - t) * 1300})`}>
              <CajaFuerte giro={lerp(frame, caja, vacia - 14, 0, 300)} abre={abre} vacia={desvanece} frame={frame} temblor={0} />
            </g>
          </g>
        )}
        <Enfoque x={540} y={900} r={185} frame={frame} t={sp(frame, vacia)} rotuloY={420} />
        {desvanece > 0 && (
          <text x={540} y={925} opacity={desvanece} textAnchor="middle" fontFamily="Bahnschrift, Arial" fontWeight={700} fontSize={70} fill={C.rojo} stroke={C.hueso} strokeWidth={12} paintOrder="stroke">
            SIN RASTRO
          </text>
        )}
      </Capa>
      <Capa cam={cam} prof={1.45}>
        <Mesa frame={frame} />
        <Particulas frame={frame} semilla="cer" n={28} />
      </Capa>
      {frame < caja - 8 ? <Rotulo texto="AÑOS DESPUÉS" desde={ini + 4} y={230} color={C.oro} /> : null}
    </>
  );
};

/** e6: Tesla entre sus bobinas, con la torre al fondo. */
const Final: React.FC<EscenaProps & { ini: number }> = ({ w, ini }) => {
  const frame = useCurrentFrame();
  const demasiado = w("demasiado", 49400);
  const cam: Camara = { x: Math.sin((frame - ini) / 60) * 40, y: 0, z: 1.02 + lerp(frame, ini, ini + 220, 0, 0.1) };
  const luz = pulso(frame);
  return (
    <>
      <Capa cam={cam} prof={0.2}>
        <Cielo frame={frame} uid="fin" />
        <Horizonte base={1330} frame={frame} />
      </Capa>
      <Capa cam={cam} prof={0.6}>
        <g transform="translate(190 1420) scale(0.55)" opacity={0.8}>
          <Torre caida={0} frame={frame} />
        </g>
        <Laboratorio y={1420} />
      </Capa>
      <Capa cam={cam} prof={1.0}>
        <Gesto x={540} y={900} escala={1.02} luz={luz} uid="t6"
          pasos={[[ini, "misterio"], [w("genio", 46400), "concentrado"], [w("regalar", 47800), "asombro"], [demasiado, "misterio"]]} />
        <Bobinas frame={frame} y={1600} h={780} dx={445} cabeza={[540, 800]} />
      </Capa>
      <Capa cam={cam} prof={1.45}>
        <path d="M-200 1720Q300 1640 620 1720T1280 1690V2120H-200Z" fill="#16324a" />
        <Particulas frame={frame} semilla="fin" n={55} />
      </Capa>
      {frame < demasiado ? (
        <Rotulo texto="UN GENIO" desde={w("genio", 46400)} y={230} color={C.oro} />
      ) : (
        <Rotulo texto="DEMASIADO" sub="PELIGROSO" desde={demasiado} y={230} color={C.rojo} />
      )}
    </>
  );
};

export const NikolaTesla: React.FC<TeslaProps> = ({ audio, marcas, bloques }) => {
  const frame = useCurrentFrame();
  if (!marcas.e1) return <AbsoluteFill style={{ background: C.noche }} />;
  const w = buscador(bloques);
  const inicio = (k: string) => fr(marcas[k].inicioMs) - 8;
  const cortes = [0, inicio("e2"), inicio("e3"), w("cuidaba", 20900) - 6, inicio("e4"), inicio("e5"), inicio("e6")];
  let i = cortes.length - 1;
  while (frame < cortes[i]) i--;
  const p = { m: marcas, w, ini: cortes[i] };
  const escena = [
    <Gancho key={0} {...p} />,
    <Wardenclyffe key={1} {...p} />,
    <Exterior key={2} {...p} corte={cortes[3]} />,
    <Cuarto key={3} {...p} />,
    <Confiscados key={4} {...p} />,
    <Cerradura key={5} {...p} />,
    <Final key={6} {...p} />,
  ][i];
  // destello electrico en cada corte
  const d = frame - cortes[i];
  const destello = i > 0 && d < 10 ? 1 - d / 10 : 0;
  return (
    <AbsoluteFill style={{ background: C.noche, overflow: "hidden" }}>
      {escena}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 42%, transparent 68%, rgba(10,30,52,0.35) 100%)" }} />
      {destello > 0 && (
        <AbsoluteFill>
          <AbsoluteFill style={{ background: C.cian, opacity: destello * 0.4 }} />
          <Lienzo>
            <Arco de={[0, 500]} a={[1080, 1100]} frame={frame} semilla="corte" amp={420} opacidad={destello} grosor={1.4} />
          </Lienzo>
        </AbsoluteFill>
      )}
      <Subtitulos bloques={bloques} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
