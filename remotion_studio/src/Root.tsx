import "./index.css";
import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { ExplainerProps, VideoExplainer } from "./VideoExplainer";
import { RE4Intro } from "./re4/RE4Intro";
import { RE4Props } from "./re4/tiempo";
import { RE4Forastero } from "./re4b/RE4Forastero";
import { NochesBlancas } from "./noches/NochesBlancas";
import { NikolaTesla } from "./tesla/NikolaTesla";
import { TeslaProps } from "./tesla/base";
import { BobbyFischer } from "./fischer/BobbyFischer";
import { FischerProps } from "./fischer/base";

const vacio: ExplainerProps = { titulo: "", durationInFrames: 90, musica: null, escenas: [] };
const vacioRE4: RE4Props = { durationInFrames: 90, audio: null, marcas: {}, bloques: [] };
const vacioTesla: TeslaProps = { durationInFrames: 90, audio: null, marcas: {}, bloques: [] };
const vacioFischer: FischerProps = { durationInFrames: 90, audio: null, marcas: {}, bloques: [] };

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition
        id="VideoExplainer"
        component={VideoExplainer}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={vacio}
        calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
      />
      <Composition
        id="RE4Intro"
        component={RE4Intro}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={vacioRE4}
        calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
      />
      <Composition
        id="RE4Forastero"
        component={RE4Forastero}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={vacioRE4}
        calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
      />
      <Composition
        id="NochesBlancas"
        component={NochesBlancas}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={vacioRE4}
        calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
      />
      <Composition
        id="NikolaTesla"
        component={NikolaTesla}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={vacioTesla}
        calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
      />
      <Composition
        id="BobbyFischer"
        component={BobbyFischer}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={vacioFischer}
        calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
      />
    </>
  );
};
