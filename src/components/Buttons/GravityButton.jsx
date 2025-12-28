/* eslint-disable react/prop-types */
import { useRef, useEffect } from "react";
import gsap from "gsap";
import "./GravityButton.css";

const GravityButton = ({ children = "Gravity Drop", onClick, ...props }) => {
    const buttonRef = useRef(null);
    const charsRef = useRef([]);

    // 初始化：拆解文字
    useEffect(() => {
        if (!buttonRef.current || typeof children !== "string") return;
        const textContainer = buttonRef.current.querySelector(".gravity-text");
        textContainer.innerHTML = "";
        charsRef.current = [];

        Array.from(children).forEach((char, index) => {
            const span = document.createElement("span");
            span.innerText = char;
            span.style.display = "inline-block";
            span.style.whiteSpace = "pre";
            textContainer.appendChild(span);
            charsRef.current[index] = span;
        });
    }, [children]);

    const handleMouseEnter = () => {
        // ⬇️ 掉落动画
        gsap.to(charsRef.current, {
            // y: 15 表示向下掉落 15px (根据按钮高度调整，正好落在底部边缘)
            y: 15,
            // x: 随机微调，模拟散落不整齐的感觉
            x: () => gsap.utils.random(-2, 2),
            // 随机歪倒
            rotation: () => gsap.utils.random(-30, 30),
            // 持续时间
            duration: 0.8,
            // 🌟 核心：弹跳缓动，模拟撞击地板
            ease: "bounce.out",
            // 让字母一个接一个掉，不要同时掉
            stagger: { amount: 0.1, from: "random" },
            overwrite: true,
        });
    };

    const handleMouseLeave = () => {
        // ⬆️ 恢复动画
        gsap.to(charsRef.current, {
            y: 0,
            x: 0,
            rotation: 0,
            duration: 0.4,
            // 回去的时候用普通的平滑过渡
            ease: "power2.out",
            stagger: { amount: 0.1 },
            overwrite: true,
        });
    };

    return (
        <button ref={buttonRef} className="gravity-btn" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} onClick={onClick} {...props}>
            <span className="gravity-text">{children}</span>
        </button>
    );
};

export default GravityButton;
