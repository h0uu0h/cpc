import MirrorButton from "./MirrorButton";
import BubblePopButton from "./BubblePopButton";
import GravityButton from "./GravityButton";
import "./ButtonContainer.css";
function ButtonContainer() {
    return (
        <>
            <div className="btn-container">
                <button>Click</button>
                <MirrorButton onClick={() => alert("MirrorButton clicked!")}>Click</MirrorButton>
                <BubblePopButton onClick={() => alert("BubblePopButton clicked!")}>Click</BubblePopButton>
                <GravityButton onClick={() => alert("GravityButton clicked!")}>Click</GravityButton>
            </div>
        </>
    );
}
export default ButtonContainer;
