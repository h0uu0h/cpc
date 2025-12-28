/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";

function hexToUint32(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (255 << 24) | (b << 16) | (g << 8) | r;
}

const WindyBeadCurtain = ({
    width = "400px",
    height = "200px",
    pixelSize = 4,
    gap = 2,
    verticalGap = 2,
    ropeTension = 0.9,
    gravity = 0.05, // 稍微降低重力，让风更容易吹动
    friction = 0.96,
    interactionRadius = 15,
    windStrength = 0.05, // 新增：风的力度 (建议 0.05 ~ 0.2)
    windSpeed = 0.02, // 新增：风的变化速度
    beadColor = "#A9D997",
    bgColor = "#7BBA6E", // 深色背景更能凸显像素感
}) => {
    const canvasRef = useRef(null);
    const rafRef = useRef(null);
    const colorsRef = useRef({ bead: 0, bg: 0 });
    const mouseRef = useRef({ x: -1000, y: -1000 });

    // 用于计算风的相位
    const timeRef = useRef(0);

    useEffect(() => {
        colorsRef.current.bead = hexToUint32(beadColor);
        colorsRef.current.bg = hexToUint32(bgColor);
    }, [beadColor, bgColor]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { alpha: false });

        let count = 0;
        let cols, rows;
        let posData, oldPosData, pinData;
        let imgData, buf32;

        const init = () => {
            const parent = canvas.parentElement;
            const w = parent.clientWidth;
            const h_dom = parent.clientHeight;

            cols = Math.ceil(w / pixelSize);
            rows = Math.ceil(h_dom / pixelSize);
            canvas.width = cols;
            canvas.height = rows;

            imgData = ctx.createImageData(cols, rows);
            buf32 = new Uint32Array(imgData.data.buffer);

            const xStep = Math.max(1, gap + 1);
            const yStep = Math.max(1, verticalGap);
            const estimatedCount = Math.ceil(cols / xStep) * Math.ceil(rows / yStep);

            posData = new Float32Array(estimatedCount * 2);
            oldPosData = new Float32Array(estimatedCount * 2);
            pinData = new Int8Array(estimatedCount);

            count = 0;

            for (let x = 0; x < cols; x += xStep) {
                for (let y = 0; y < rows; y += yStep) {
                    const i = count;
                    const idx = i * 2;

                    posData[idx] = x;
                    posData[idx + 1] = y;
                    oldPosData[idx] = x;
                    oldPosData[idx + 1] = y;

                    if (y === 0) pinData[i] = 1;
                    else pinData[i] = 0;

                    count++;
                }
            }
        };

        init();

        const step = () => {
            const beadCol = colorsRef.current.bead;
            const bgCol = colorsRef.current.bg;
            const mx = mouseRef.current.x;
            const my = mouseRef.current.y;
            const radSq = interactionRadius * interactionRadius;

            // 1. 更新时间步进 (用于风的计算)
            timeRef.current += windSpeed;
            const t = timeRef.current;

            buf32.fill(bgCol);

            for (let i = 0; i < count; i++) {
                const idx = i * 2;

                if (pinData[i] === 1) {
                    // 固定点不动
                } else {
                    let x = posData[idx];
                    let y = posData[idx + 1];
                    const oldX = oldPosData[idx];
                    const oldY = oldPosData[idx + 1];

                    // ===== A. 施加风力 (New) =====
                    // 原理：叠加两个不同频率的正弦波，制造"伪随机"的自然摆动
                    // 1. 基础波：随高度(y)和时间(t)变化，模拟风吹过不同高度
                    // 2. 干扰波：随水平位置(x)变化，模拟风的不均匀性
                    // 3. * 0.5 + 0.5 是为了让风主要向一个方向吹，但有回弹

                    const windNoise = Math.sin(y * 0.05 - t) + Math.cos(x * 0.02 + t * 1.5) * 0.5;

                    // 越靠下的珠子受风影响越大 (杠杆原理的简单模拟)
                    // 使用 Math.min 限制最大影响，防止底部飞得太远
                    const heightFactor = Math.min(y * 0.02, 2.0);

                    // 直接修改位置来施加力 (Verlet integration 的特性)
                    x += windNoise * windStrength * heightFactor;

                    // ===== B. Verlet 积分 =====
                    const vx = (x - oldX) * friction;
                    const vy = (y - oldY) * friction;

                    oldPosData[idx] = x; // Update old position before modifying current
                    oldPosData[idx + 1] = y;

                    posData[idx] = x + vx;
                    posData[idx + 1] = y + vy + gravity;
                }

                // ===== C. 鼠标交互 =====
                if (mx > -100) {
                    const px = posData[idx];
                    const py = posData[idx + 1];
                    const dx = px - mx;
                    const dy = py - my;

                    if (Math.abs(dx) < interactionRadius && Math.abs(dy) < interactionRadius) {
                        const distSq = dx * dx + dy * dy;
                        if (distSq < radSq) {
                            const dist = Math.sqrt(distSq);
                            const force = (interactionRadius - dist) / interactionRadius;
                            const angle = Math.atan2(dy, dx);

                            if (pinData[i] === 0) {
                                posData[idx] += Math.cos(angle) * force * 2.0;
                                posData[idx + 1] += Math.sin(angle) * force * 2.0;
                            }
                        }
                    }
                }
            }

            // ===== D. 约束求解 (保持绳子长度) =====
            for (let i = 1; i < count; i++) {
                if (pinData[i] === 1) continue;

                const idx = i * 2;
                const prevIdx = (i - 1) * 2;

                const x1 = posData[idx];
                const y1 = posData[idx + 1];
                const x2 = posData[prevIdx];
                const y2 = posData[prevIdx + 1];

                const dx = x1 - x2;
                const dy = y1 - y2;
                const dist = Math.sqrt(dx * dx + dy * dy);

                const diff = dist - verticalGap;

                if (dist > 0.01) {
                    const percent = (diff / dist) * 0.5 * ropeTension;
                    const offsetX = dx * percent;
                    const offsetY = dy * percent;

                    posData[idx] -= offsetX;
                    posData[idx + 1] -= offsetY;

                    if (pinData[i - 1] === 0) {
                        posData[prevIdx] += offsetX;
                        posData[prevIdx + 1] += offsetY;
                    }
                }
            }

            // ===== E. 渲染 =====
            for (let i = 0; i < count; i++) {
                const idx = i * 2;
                const x = posData[idx] | 0;
                const y = posData[idx + 1] | 0;

                if (x >= 0 && x < cols && y >= 0 && y < rows) {
                    buf32[y * cols + x] = beadCol;
                }
            }

            ctx.putImageData(imgData, 0, 0);
            rafRef.current = requestAnimationFrame(step);
        };

        step();

        const handleResize = () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            init();
            step();
        };
        const handleMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseRef.current.x = (e.clientX - rect.left) / pixelSize;
            mouseRef.current.y = (e.clientY - rect.top) / pixelSize;
        };
        const handleLeave = () => {
            mouseRef.current.x = -1000;
        };

        window.addEventListener("resize", handleResize);
        window.addEventListener("mousemove", handleMove);
        window.addEventListener("mouseleave", handleLeave);

        return () => {
            cancelAnimationFrame(rafRef.current);
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("mousemove", handleMove);
            window.removeEventListener("mouseleave", handleLeave);
        };
    }, [pixelSize, gap, verticalGap, ropeTension, gravity, friction, interactionRadius, windStrength, windSpeed]);

    return (
        <div style={{ width, height, overflow: "hidden", background: bgColor }}>
            <canvas
                ref={canvasRef}
                style={{
                    width: "100%",
                    height: "100%",
                    imageRendering: "pixelated",
                    display: "block",
                }}
            />
        </div>
    );
};

export default WindyBeadCurtain;
