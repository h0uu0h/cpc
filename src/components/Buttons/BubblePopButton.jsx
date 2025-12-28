/* eslint-disable react/prop-types */
import { useRef, useEffect } from "react";
import gsap from "gsap";
import "./BubblePopButton.css";

const BubblePopButton = ({ children = "Hover Me!", href, ...props }) => {
    const buttonRef = useRef(null);
    const charsRef = useRef([]);
    const bgRef = useRef(null); // 单独控制背景层

    // 初始化：拆解文字
    useEffect(() => {
        if (!buttonRef.current || typeof children !== "string") return;

        const textContainer = buttonRef.current.querySelector(".text-payload");
        textContainer.innerHTML = "";
        charsRef.current = [];

        Array.from(children).forEach((char, index) => {
            const span = document.createElement("span");
            span.innerText = char;
            span.style.display = "inline-block";
            span.style.whiteSpace = "pre";
            span.style.position = "relative"; // 相对定位，方便位移
            span.style.zIndex = 2; // 保证文字在背景之上
            textContainer.appendChild(span);
            charsRef.current[index] = span;
        });
    }, [children]);

    // 🖱️ 鼠标移入：爆炸 (Pop)
    const handleMouseEnter = () => {
        const chars = charsRef.current;
        const bg = bgRef.current;

        // 1. 背景迅速消失（气泡破裂感）
        gsap.to(bg, {
            scale: 1.2,
            opacity: 0,
            duration: 0.2,
            ease: "power2.out",
            overwrite: true,
        });

        // 2. 文字炸裂下落
        gsap.to(chars, {
            duration: 0.8,
            // 物理下落：随机掉落 30px 到 80px
            y: () => gsap.utils.random(-30, -80),
            // 横向飘散：范围大一点
            x: () => gsap.utils.random(-40, 40),
            // 随机旋转乱飞
            rotation: () => gsap.utils.random(-90, 90),
            ease: "power3.out",
            // 错开一点时间，更有层次感
            stagger: { amount: 0.1, from: "center" },
            overwrite: true, // 关键：打断可能正在进行的“收回”动画
        });
    };

    // 🔙 鼠标移出：时光倒流 (Magnet/Coalesce)
    const handleMouseLeave = () => {
        const chars = charsRef.current;
        const bg = bgRef.current;

        // 1. 背景弹回
        gsap.to(bg, {
            scale: 1,
            opacity: 1,
            duration: 0.4,
            ease: "back.out(1.7)", // 带有弹性的回归
            overwrite: true,
        });

        // 2. 文字像磁铁一样吸回原位
        gsap.to(chars, {
            duration: 0.5,
            x: 0,
            y: 0,
            rotation: 0,
            // 缓动：带有回弹效果，像被吸回去一样
            ease: "back.out(1.5)",
            stagger: { amount: 0.05 }, // 稍微错开一点点回归
            overwrite: true, // 关键：不管现在碎片在哪，直接从当前位置飞回来
        });
    };

    const Wrapper = href ? "a" : "button";

    return (
        <Wrapper href={href} ref={buttonRef} className="bubble-hover-btn" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} {...props}>
            {/* 独立的背景层，为了破裂时不影响文字布局 */}
            <div ref={bgRef} className="bubble-bg"></div>

            {/* 文字容器 */}
            <span className="text-payload">{children}</span>
        </Wrapper>
    );
};

export default BubblePopButton;
