import MagicLink from "./MagicLink";
import "./LinkContainer.css";

function LinkContainer() {
    return (
        <div className="link-container">
            <MagicLink href="https://houjq.xyz" style={{ color: "#ffffff", lineHeight: "1", fontSize: "2rem" }}>
                Magic-link
            </MagicLink>
            <MagicLink
                href="https://houjq.xyz"
                yOffset={0}
                rotation={360}
                duration={1}
                hoverColors={["#000000ff", "#6c6c6cff"]}
                style={{ color: "#ffffff", lineHeight: "1", fontSize: "2rem" }}>
                Magic-link
            </MagicLink>
        </div>
    );
}

export default LinkContainer;
