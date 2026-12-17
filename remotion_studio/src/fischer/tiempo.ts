import eventos from "./eventos.json";
import { FischerProps, msF } from "./base";

const limpia = (t: string) => t.toLowerCase().replace(/[.,;:!?…¿¡]/g, "");

export const tiempos = (p: FischerProps) => {
  const palabras = p.bloques.flat();
  /** Frame de inicio de una palabra dentro de una escena. */
  const w = (escena: string, palabra: string) => {
    const desde = p.marcas[escena]?.inicioMs ?? 0;
    const hallada = palabras.find((x) => x.inicioMs >= desde && limpia(x.texto) === limpia(palabra));
    return msF(hallada ? hallada.inicioMs : desde);
  };
  const ev = (e: { escena: string; palabra: string; offset: number }) => w(e.escena, e.palabra) + e.offset;
  /** Corte a mitad de la pausa entre dos escenas. */
  const corte = (a: string, b: string) => msF(((p.marcas[a]?.finMs ?? 0) + (p.marcas[b]?.inicioMs ?? 0)) / 2);
  const cortes = [0, corte("e1", "e2"), corte("e2", "e3"), corte("e3", "e4"), corte("e4", "e5"), corte("e5", "e6"), p.durationInFrames];
  return { w, ev, cortes };
};

export type Tiempos = ReturnType<typeof tiempos>;
export { eventos };
