/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";

const packColor = (r, g, b, a = 255) => {
    return (a << 24) | (b << 16) | (g << 8) | r;
};

const normalize = (x, y, z) => {
    const len = Math.sqrt(x * x + y * y + z * z);
    if (len === 0) return { x: 0, y: 0, z: 1 };
    return { x: x / len, y: y / len, z: z / len };
};

const IridescentCube = ({ width = "400px", height = "400px", pixelSize = 5, cubeSize = 30, roundness = 2, bgColorHex = "#000000" }) => {
    const canvasRef = useRef(null);
    const rafRef = useRef(null);
    const mouseRef = useRef({ x: 0, y: 0 });
    const bgPackedRef = useRef(0);

    // 1. 新增：光源距离 Ref (默认 2.5 倍大小)
    const lightDistRef = useRef(cubeSize * 2.5);

    useEffect(() => {
        const bgR = parseInt(bgColorHex.slice(1, 3), 16);
        const bgG = parseInt(bgColorHex.slice(3, 5), 16);
        const bgB = parseInt(bgColorHex.slice(5, 7), 16);
        bgPackedRef.current = packColor(bgR, bgG, bgB);
    }, [bgColorHex]);

    // 2. 新增：滚轮事件处理 (挂载在 useEffect 里以支持 non-passive 模式阻止页面滚动)
    useEffect(() => {
        const canvas = canvasRef.current;

        const handleWheel = (e) => {
            e.preventDefault(); // 阻止页面滚动

            // 滚轮灵敏度
            const step = e.deltaY * 0.5;

            // 计算新距离
            let newDist = lightDistRef.current + step;

            // ===== 范围限制逻辑 =====
            // 解释：这里设定范围为 [0.5 * cubeSize, 5.0 * cubeSize]
            // 如果你想严格限制在 "cubeSize 的正负 5" (即 155px ~ 165px)，
            // 请修改为:
            // const min = cubeSize - 5;
            // const max = cubeSize + 5;

            const min = -cubeSize * 5.0; // 最近：贴近表面
            const max = cubeSize * 5.0; // 最远：5倍距离

            if (newDist < min) newDist = min;
            if (newDist > max) newDist = max;

            lightDistRef.current = newDist;
        };

        // 添加监听器 (passive: false 允许 preventDefault)
        canvas.addEventListener("wheel", handleWheel, { passive: false });

        return () => {
            canvas.removeEventListener("wheel", handleWheel);
        };
    }, [cubeSize]); // 依赖 cubeSize 以便更新范围计算

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { alpha: false });

        let cols, rows;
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
        };

        init();

        const render = () => {
            const bgPacked = bgPackedRef.current;
            const cx = cols / 2;
            const cy = rows / 2;
            const sizePow = Math.pow(cubeSize, roundness);
            const invRoundness = 1.0 / roundness;
            const normalExp = roundness - 2.0;
            const angle = Math.PI / 6;
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);

            const mx = mouseRef.current.x;
            const my = mouseRef.current.y;

            // 3. 使用动态的光源距离
            // Z 轴使用 lightDistRef.current
            const currentLightZ = lightDistRef.current;
            const L = normalize(mx - cx, my - cy, currentLightZ);

            const V = { x: 0, y: 0, z: 1 };
            const colorShift = (mx / cols) * Math.PI;

            for (let y = 0; y < rows; y++) {
                const rowOffset = y * cols;
                const origDy = y - cy;

                for (let x = 0; x < cols; x++) {
                    const origDx = x - cx;
                    const rdx = origDx * cosA - origDy * sinA;
                    const rdy = origDx * sinA + origDy * cosA;
                    const absRdx = Math.abs(rdx);
                    const absRdy = Math.abs(rdy);

                    const dxPow = Math.pow(absRdx, roundness);
                    const dyPow = Math.pow(absRdy, roundness);
                    const currentPowSum = dxPow + dyPow;

                    if (currentPowSum > sizePow) {
                        buf32[rowOffset + x] = bgPacked;
                        continue;
                    }

                    const dzPow = sizePow - currentPowSum;
                    const dz = Math.pow(Math.max(0, dzPow), invRoundness);

                    let nxUnscaled = rdx * Math.pow(absRdx, normalExp);
                    let nyUnscaled = rdy * Math.pow(absRdy, normalExp);
                    let nzUnscaled = dz * Math.pow(dz, normalExp);
                    const nLen = Math.sqrt(nxUnscaled * nxUnscaled + nyUnscaled * nyUnscaled + nzUnscaled * nzUnscaled);
                    const safeNLen = nLen > 0.0001 ? nLen : 1;
                    const nx = nxUnscaled / safeNLen;
                    const ny = nyUnscaled / safeNLen;
                    const nz = nzUnscaled / safeNLen;

                    const t = 1.0 - nz;
                    const iriR = (0.5 + 0.5 * Math.cos(t * 5.0 + 0.0 + colorShift)) * 255;
                    const iriG = (0.5 + 0.5 * Math.cos(t * 5.0 + 2.4 + colorShift)) * 255;
                    const iriB = (0.5 + 0.5 * Math.cos(t * 5.0 + 4.5 + colorShift)) * 255;

                    const hx = L.x + V.x;
                    const hy = L.y + V.y;
                    const hz = L.z + V.z;
                    const hLen = Math.sqrt(hx * hx + hy * hy + hz * hz);

                    // 随着光源距离变化，高光的大小也应该微调 (可选)
                    // 光越近，高光越聚焦；光越远，高光越平
                    let specular = Math.pow(Math.max(0, nx * (hx / hLen) + ny * (hy / hLen) + nz * (hz / hLen)), 80);
                    let fresnel = Math.pow(t, 2.5);

                    // 注意：这里散射的角度计算也需要用到 L，所以散射也会随滚轮变化
                    let scatterAngle = nx * (-L.x * 0.9) + ny * (-L.y * 0.9) + nz * -L.z;
                    let scattering = Math.pow(Math.max(0, scatterAngle), 5);

                    const lightMod = 0.08 + scattering * 1.5;
                    const finalRBase = iriR * lightMod;
                    const finalGBase = iriG * lightMod;
                    const finalBBase = iriB * lightMod;
                    const whiteLight = specular * 255 * 2.2 + fresnel * 255 * 0.6;

                    let r = Math.min(255, finalRBase + whiteLight) | 0;
                    let g = Math.min(255, finalGBase + whiteLight) | 0;
                    let b = Math.min(255, finalBBase + whiteLight) | 0;

                    buf32[rowOffset + x] = packColor(r, g, b);
                }
            }

            ctx.putImageData(imgData, 0, 0);
            rafRef.current = requestAnimationFrame(render);
        };

        render();

        const handleResize = () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            init();
            render();
        };
        const handleMouseMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseRef.current.x = (e.clientX - rect.left) / pixelSize;
            mouseRef.current.y = (e.clientY - rect.top) / pixelSize;
        };

        window.addEventListener("resize", handleResize);
        window.addEventListener("mousemove", handleMouseMove);
        return () => {
            cancelAnimationFrame(rafRef.current);
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("mousemove", handleMouseMove);
        };
    }, [pixelSize, cubeSize, roundness]);

    return (
        <div style={{ width, height, overflow: "hidden", background: bgColorHex, cursor: "crosshair" }}>
            <canvas ref={canvasRef} style={{ width: "100%", height: "100%", imageRendering: "pixelated", display: "block" }} />
        </div>
    );
};

export default IridescentCube;
