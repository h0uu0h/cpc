/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";
import "./MirrorButton.css";

const MirrorButton = ({ onClick, children }) => {
    const videoRef = useRef(null);

    useEffect(() => {
        let stream;
        async function setupCamera() {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 640, height: 480 },
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error("摄像头获取失败", err);
            }
        }
        setupCamera();

        return () => {
            if (stream) {
                stream.getTracks().forEach((t) => t.stop());
            }
        };
    }, []);

    return (
        <button onClick={onClick} className="mirror-button">
            {/* 反射视频层 */}
            <video ref={videoRef} autoPlay muted playsInline className="mirror-video" />

            {/* 高光层 */}
            <div className="mirror-highlight" />

            {/* 内容层 */}
            <div className="mirror-content">{children}</div>
        </button>
    );
};

export default MirrorButton;
