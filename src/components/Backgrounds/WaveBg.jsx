/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";

/**
 * 颜色转换辅助函数：Hex string -> ABGR Int32 (这是 Uint32Array 需要的格式)
 * 例如: "#FF0000" -> 0xFF0000FF (小端序机器)
 */
function hexToUint32(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    // alpha 固定为 255 (0xFF)
    return (255 << 24) | (b << 16) | (g << 8) | r;
}

const WaveBg = ({
    width = "400px",
    height = "200px",
    gridSize = 2, // 像素颗粒度 (越小越细腻，但性能开销越大)
    mode = "gentle", // 模式: "gentle" | "rain" | "storm" | "center"
    interactive = true, // 是否开启鼠标交互
    color = "#ffffff", // 亮部颜色 (波浪)
    bgColor = "#e3e3e3", // 暗部颜色 (背景)
    speed = 1.0, // 动画速度倍率
}) => {
    const canvasRef = useRef(null);
    const rafRef = useRef(null);
    const mouseRef = useRef({ x: -1, y: -1, active: false });

    // 使用 ref 存储颜色整数值，避免在循环中重复解析 hex
    const colorsRef = useRef({ on: 0, off: 0 });

    useEffect(() => {
        colorsRef.current.on = hexToUint32(color);
        colorsRef.current.off = hexToUint32(bgColor);
    }, [color, bgColor]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { alpha: false });

        // ===== 物理参数 (可按需微调) =====
        const tension = 0.03; // 张力：影响波传播速度
        const damping = 0.985; // 阻尼：影响波消失速度
        const threshold = 0.035; // 阈值：决定二值化的切割线
        const waveAmp = 0.12; // 基础波幅度

        let cols, rows;
        let h, v; // Float32Array
        let imgData, buf32; // 像素缓冲

        // ===== 初始化与 Resize =====
        function resize() {
            const w = canvas.parentElement.clientWidth;
            const h_dom = canvas.parentElement.clientHeight;

            // 计算逻辑分辨率
            cols = Math.ceil(w / gridSize);
            rows = Math.ceil(h_dom / gridSize);

            canvas.width = cols;
            canvas.height = rows;

            const size = cols * rows;
            h = new Float32Array(size);
            v = new Float32Array(size);

            imgData = ctx.createImageData(cols, rows);
            buf32 = new Uint32Array(imgData.data.buffer);
        }

        resize();
        window.addEventListener("resize", resize);

        // ===== 交互事件 =====
        const handleMouseMove = (e) => {
            if (!interactive) return;
            const rect = canvas.getBoundingClientRect();
            const x = Math.floor((e.clientX - rect.left) / gridSize);
            const y = Math.floor((e.clientY - rect.top) / gridSize);
            mouseRef.current = { x, y, active: true };
        };
        const handleLeave = () => {
            mouseRef.current.active = false;
        };

        if (interactive) {
            window.addEventListener("mousemove", handleMouseMove);
            window.addEventListener("mouseleave", handleLeave);
        }

        // ===== 波形生成器逻辑 =====
        let frame = 0;

        function step() {
            frame += speed; // 使用 props 控制速度
            const _cols = cols;
            const _rows = rows;
            const timeParam = frame * 0.02;

            // 1. 根据模式注入波源 (Energy Injection)
            if (mode === "gentle") {
                // 平缓的正弦波
                for (let y = 0; y < _rows; y++) {
                    const yOffset = y * _cols;
                    const yFactor = y * 0.1;
                    for (let x = 0; x < _cols; x++) {
                        h[yOffset + x] += Math.sin(timeParam + x * 0.15 + yFactor) * waveAmp;
                    }
                }
            } else if (mode === "storm") {
                // 混乱的干涉波
                for (let y = 0; y < _rows; y++) {
                    const yOffset = y * _cols;
                    for (let x = 0; x < _cols; x++) {
                        const w1 = Math.sin(x * 0.05 + timeParam * 0.5);
                        const w2 = Math.cos((x + y) * 0.1 + timeParam);
                        h[yOffset + x] += (w1 + w2) * waveAmp * 0.6;
                    }
                }
            } else if (mode === "center") {
                // 中心扩散
                const cx = _cols / 2;
                const cy = _rows / 2;
                for (let y = 0; y < _rows; y++) {
                    const yOffset = y * _cols;
                    for (let x = 0; x < _cols; x++) {
                        const dx = x - cx;
                        const dy = y - cy;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        h[yOffset + x] += Math.sin(timeParam * 2 - dist * 0.2) * waveAmp;
                    }
                }
            } else if (mode === "rain") {
                // 随机雨滴 (概率触发)
                if (Math.random() < 0.15 * speed) {
                    const rx = Math.floor(Math.random() * (_cols - 2)) + 1;
                    const ry = Math.floor(Math.random() * (_rows - 2)) + 1;
                    const ridx = ry * _cols + rx;
                    h[ridx] += 4.0; // 单点突起
                }
            }

            // 2. 鼠标交互 (独立层)
            if (interactive && mouseRef.current.active) {
                const { x, y } = mouseRef.current;
                if (x > 0 && x < _cols - 1 && y > 0 && y < _rows - 1) {
                    const idx = y * _cols + x;
                    h[idx] += 2.0; // 鼠标产生的强力波
                    // 稍微扩散一点，避免单像素太尖锐
                    h[idx + 1] += 1;
                    h[idx - 1] += 1;
                    h[idx + _cols] += 1;
                    h[idx - _cols] += 1;
                }
            }

            // 3. 物理演算 (传播与阻尼)
            for (let y = 1; y < _rows - 1; y++) {
                const rOff = y * _cols;
                for (let x = 1; x < _cols - 1; x++) {
                    const i = rOff + x;
                    const avg = (h[i - _cols] + h[i + _cols] + h[i - 1] + h[i + 1]) * 0.25;
                    v[i] += (avg - h[i]) * tension;
                    v[i] *= damping;
                    h[i] += v[i];
                }
            }

            // 4. 渲染 (Buffer 填充)
            // 提取颜色整数，避免闭包查找
            const colorOn = colorsRef.current.on;
            const colorOff = colorsRef.current.off;

            for (let y = 1; y < _rows - 1; y++) {
                const rOff = y * _cols;
                for (let x = 1; x < _cols - 1; x++) {
                    const i = rOff + x;
                    // 邻域平滑取样
                    const val = (h[i] + h[i - _cols] + h[i + _cols] + h[i - 1] + h[i + 1]) * 0.2;

                    // 赋值
                    if (val > threshold) buf32[i] = colorOn;
                    else buf32[i] = colorOff;
                }
            }

            ctx.putImageData(imgData, 0, 0);
            rafRef.current = requestAnimationFrame(step);
        }

        step();

        return () => {
            cancelAnimationFrame(rafRef.current);
            window.removeEventListener("resize", resize);
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseleave", handleLeave);
        };
    }, [gridSize, mode, interactive, speed]); // 依赖项：这些变了会重置或重算

    return (
        <div style={{ width, height, overflow: "hidden", background: bgColor }}>
            <canvas
                ref={canvasRef}
                style={{
                    width: "100%",
                    height: "100%",
                    imageRendering: "pixelated", // 关键 CSS
                    display: "block",
                }}
            />
        </div>
    );
};

export default WaveBg;
