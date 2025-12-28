/* eslint-disable react/prop-types */
import { useRef, useEffect } from "react";
import gsap from "gsap";

export default function MagicLink({
    children,
    href,
    // === 这里的默认值已改回与第一版代码完全一致 ===
    baseColor = "#ffffff",
    hoverColors = ["#ff0055", "#00aaff", "#00ff88", "#ffaa00"],
    yOffset = 8, // 跳跃高度
    rotation = 8, // 摇摆角度
    duration = 0.2, // 单帧动画时长
    stagger = 0.05, // 字母间延迟
    ...props
}) {
    const ref = useRef(null);
    const animationRef = useRef(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof children !== "string") return;

        // 1. 拆分字母 (保留 Array.from 优化，防止 emoji 乱码)
        const chars = Array.from(children).map((char) => {
            const span = document.createElement("span");
            span.style.display = "inline-block";
            span.style.pointerEvents = "none";
            span.style.whiteSpace = "pre";
            span.innerText = char;
            return span;
        });

        el.innerHTML = "";
        chars.forEach((span) => el.appendChild(span));

        const getColor = (index) => hoverColors[index % hoverColors.length] || baseColor;

        // 2. 鼠标悬浮
        const onEnter = () => {
            if (animationRef.current) animationRef.current.kill();

            // 还原第一版的 5 步关键帧逻辑
            const keyframes = [
                // Step 1: 向上右歪 (变色1)
                { y: -yOffset, rotate: rotation, color: getColor(0), duration: duration, ease: "back.out(2)" },
                // Step 2: 回正 (变色2)
                { y: 0, rotate: 0, color: getColor(1), duration: duration, ease: "back.out(2)" },
                // Step 3: 向上左歪 (变色3)
                { y: -yOffset, rotate: -rotation, color: getColor(2), duration: duration, ease: "back.out(2)" },
                // Step 4: 回正 (变色4)
                { y: 0, rotate: 0, color: getColor(3), duration: duration, ease: "back.out(2)" },
                // Step 5: 最终复位 (变回原色)
                { y: 0, rotate: 0, color: baseColor, duration: duration, ease: "back.out(2)" },
            ];

            animationRef.current = gsap.fromTo(
                chars,
                { y: 0, rotate: 0, color: baseColor },
                {
                    keyframes: keyframes,
                    stagger: { each: stagger, from: "start" },
                }
            );
        };

        // 3. 鼠标移出
        const onLeave = () => {
            if (animationRef.current) {
                animationRef.current.kill();
                animationRef.current = null;
            }

            // 快速复位，防止卡在半空中
            gsap.to(chars, {
                y: 0,
                rotate: 0,
                color: baseColor,
                duration: 0.2,
                overwrite: true,
            });
        };

        el.addEventListener("mouseenter", onEnter);
        el.addEventListener("mouseleave", onLeave);

        return () => {
            el.removeEventListener("mouseenter", onEnter);
            el.removeEventListener("mouseleave", onLeave);
            if (animationRef.current) animationRef.current.kill();
        };
    }, [children, baseColor, hoverColors, yOffset, rotation, duration, stagger]);

    return (
        <a
            ref={ref}
            href={href}
            style={{
                display: "inline-block",
                textDecoration: "none",
                color: baseColor,
                cursor: "pointer",
                ...props.style,
            }}
            {...props}>
            {children}
        </a>
    );
}
