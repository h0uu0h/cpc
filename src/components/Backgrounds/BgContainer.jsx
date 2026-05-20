import RainBg from "./RainBg";
import WaveBg from "./WaveBg";
import CurtainBg from "./CurtainBg";
import IridescentCube from "./IridescentCube";
import WindParticleBg from "./WindParticleBg";
import ColorWaveBg from "./ColorWaveBg";

const BgContainer = () => {
    return (
        <>
            <ColorWaveBg />
            <WindParticleBg />
            <RainBg />
            <WaveBg />
            <WaveBg mode="still" color="#ffffffff" bgColor="#6EC1FF"/>
            <WaveBg mode="center" color="#ffccb8ff" bgColor="#ffe469ff"/>
            <WaveBg mode="rain" color="#ff4b04ff" bgColor="#ffe469ff"/>
            <WaveBg mode="storm" gridSize={1} color="#008cffff" bgColor="#000000ff"/>
            <CurtainBg />
            <IridescentCube />
        </>
    );
};
export default BgContainer;
