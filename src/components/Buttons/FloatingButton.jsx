/* eslint-disable react/prop-types */
import "./FloatingButton.css";

const FloatingButton = ({ children, onClick, style }) => {
    return (
        <button className="floating-button" onClick={onClick} type="button" style={style}>
            {/* 漂浮色块容器 (用于控制混合模式) */}
            <div className="blob-container">
                <span className="floating-circle circle1"></span>
                <span className="floating-circle circle2"></span>
                <span className="floating-circle circle3"></span>
            </div>

            {/* 按钮内容 */}
            <span className="button-content">{children}</span>
        </button>
    );
};

export default FloatingButton;
