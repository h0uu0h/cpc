import { useEffect, useRef } from "react";
import gsap from "gsap";

function PixelRainBg() {
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    // 用来存储当前所有的波纹实例
    const ripplesRef = useRef([]);
    const ctxRef = useRef(null);

    // 配置项
    const config = {
        gridSize: 1, // 像素块大小 (值越大，像素感越强)
        spawnRate: 0.1, // 生成雨滴的频率 (秒)
        maxRadius: 100, // 波纹扩散的最大半径（以格子为单位）
        rippleDuration: 10, // 波纹持续时间
        baseColor: "#000000ff", // 水面背景色
        rippleColor: "#3a3a3aff", // 波纹颜色
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        const ctx = canvas.getContext("2d");
        ctxRef.current = ctx;

        // 1. 初始化尺寸
        const resize = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;
            // 处理高清屏模糊问题
            const dpr = window.devicePixelRatio || 1;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.scale(dpr, dpr);

            // 存储逻辑网格宽高
            canvas.gridCols = Math.ceil(width / config.gridSize);
            canvas.gridRows = Math.ceil(height / config.gridSize);
        };
        resize();
        window.addEventListener("resize", resize);

        // 2. 绘制函数 (每一帧调用)
        const render = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;

            // 清空背景 (或填充深色水面)
            ctx.fillStyle = config.baseColor;
            ctx.fillRect(0, 0, width, height);

            // 遍历所有波纹并绘制
            // 我们只绘制“存活”的波纹
            ripplesRef.current.forEach((ripple) => {
                if (!ripple.active) return;

                ctx.fillStyle = config.rippleColor;

                // 计算圆环：遍历以中心为原点的正方形区域
                // 优化：只遍历波纹半径附近的区域，而不是全图
                const r = Math.floor(ripple.radius);
                const cx = ripple.gridX;
                const cy = ripple.gridY;

                // 简单的圆环算法：x^2 + y^2 接近 r^2
                // 这里为了像素风，我们用一种简单的容差判断
                for (let y = -r; y <= r; y++) {
                    for (let x = -r; x <= r; x++) {
                        const dist = Math.sqrt(x * x + y * y);

                        // 判定是否在圆环边缘 (形成空心圆)
                        // dist >= r - 0.5 且 dist <= r + 0.5 意味着这大概是圆的边界
                        if (dist >= r - 0.5 && dist <= r + 1) {
                            // 计算透明度 (根据 GSAP 动画的 alpha 值)
                            // ctx.globalAlpha = ripple.alpha;

                            // 绘制像素块
                            ctx.fillRect(
                                (cx + x) * config.gridSize,
                                (cy + y) * config.gridSize,
                                config.gridSize, // -1 产生像素间隙，更有Grid感
                                config.gridSize
                            );
                        }
                    }
                }
                // 重置透明度
                ctx.globalAlpha = 1.0;
            });
        };

        // 3. 将渲染循环绑定到 GSAP 的 ticker 上 (比 requestAnimationFrame 更好管理)
        gsap.ticker.add(render);

        // 4. 雨滴生成器
        const spawnRipple = () => {
            const cols = canvas.gridCols || 10;
            const rows = canvas.gridRows || 10;

            const ripple = {
                gridX: Math.floor(Math.random() * cols),
                gridY: Math.floor(Math.random() * rows),
                radius: 0,
                alpha: 1,
                active: true,
            };

            ripplesRef.current.push(ripple);

            // GSAP 核心动画
            gsap.to(ripple, {
                radius: config.maxRadius, // 扩散到最大半径
                alpha: 0, // 慢慢消失
                duration: config.rippleDuration,
                // 关键点：steps 缓动让它看起来像像素逐帧动画，而不是平滑缩放
                ease: `steps(${config.maxRadius * 2})`,
                onComplete: () => {
                    ripple.active = false;
                    // 清理数组 (简单的清理策略，防止内存泄漏)
                    ripplesRef.current = ripplesRef.current.filter((r) => r.active);
                },
            });

            // 循环调用
            gsap.delayedCall(config.spawnRate + Math.random() * 0.2, spawnRipple);
        };

        // 启动生成
        spawnRipple();

        // 清理函数
        return () => {
            window.removeEventListener("resize", resize);
            gsap.ticker.remove(render);
            gsap.killTweensOf(spawnRipple); // 停止生成循环
            ripplesRef.current.forEach((r) => gsap.killTweensOf(r)); // 停止所有波纹
            ripplesRef.current = [];
        };
    }, []);

    return (
        <div
            ref={containerRef}
            style={{
                width: "400px",
                height: "200px",
                overflow: "hidden",
                imageRendering: "pixelated", // CSS 强制像素化
            }}>
            <canvas ref={canvasRef} style={{ display: "block" }} />
        </div>
    );
}

export default PixelRainBg;
