import MirrorButton from "./MirrorButton";
import FloatingButton from "./FloatingButton";
import "./ButtonContainer.css";
function ButtonContainer() {
    return (
        <>
            <div className="btn-container">
                <button>Click</button>
                <MirrorButton onClick={() => alert("MirrorButton clicked!")}>Click</MirrorButton>
                <FloatingButton onClick={() => alert("FloatingButton clicked!")}>Click</FloatingButton>
            </div>
        </>
    );
}
export default ButtonContainer;
