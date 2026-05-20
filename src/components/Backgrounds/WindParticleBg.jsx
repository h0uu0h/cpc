/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";

// ─── Perlin 噪声 ──────────────────────────────────────────────────────────────
function buildNoise() {
    const grad = [[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [p[i],p[j]]=[p[j],p[i]]; }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i&255];
    const fade = t => t*t*t*(t*(t*6-15)+10);
    const lerp = (a,b,t) => a+t*(b-a);
    const dot  = (g,x,y) => g[0]*x+g[1]*y;
    return (x,y) => {
        const X=Math.floor(x)&255, Y=Math.floor(y)&255;
        const xf=x-Math.floor(x), yf=y-Math.floor(y);
        const u=fade(xf), v=fade(yf);
        const aa=perm[perm[X]+Y], ab=perm[perm[X]+Y+1];
        const ba=perm[perm[X+1]+Y], bb=perm[perm[X+1]+Y+1];
        return lerp(lerp(dot(grad[aa&7],xf,yf),dot(grad[ba&7],xf-1,yf),u),lerp(dot(grad[ab&7],xf,yf-1),dot(grad[bb&7],xf-1,yf-1),u),v);
    };
}

function hexToRgb(hex) {
    return { r:parseInt(hex.slice(1,3),16), g:parseInt(hex.slice(3,5),16), b:parseInt(hex.slice(5,7),16) };
}

/**
 * 根据各边权重随机选择生成源，返回格子坐标和初速度。
 * spawnWeights: { bottom, left, right, top, center }  每项 0~1，归一化后抽样。
 */
function pickSpawn(cols, rows, weights) {
    const { bottom=0.55, left=0.25, right=0.2, top=0, center=0 } = weights;
    const total = bottom + left + right + top + center || 1;
    const r = Math.random() * total;
    let acc = 0;

    acc += bottom;
    if (r < acc) {
        return {
            x: Math.random() * cols,
            y: rows + 1,
            vx: (Math.random()-0.5)*0.6,
            vy: -(Math.random()*0.8+0.2),
        };
    }
    acc += left;
    if (r < acc) {
        return {
            x: -1,
            y: Math.random() * rows,
            vx: Math.random()*0.6+0.2,
            vy: (Math.random()-0.5)*0.4,
        };
    }
    acc += right;
    if (r < acc) {
        return {
            x: cols + 1,
            y: Math.random() * rows,
            vx: -(Math.random()*0.6+0.2),
            vy: (Math.random()-0.5)*0.4,
        };
    }
    acc += top;
    if (r < acc) {
        return {
            x: Math.random() * cols,
            y: -1,
            vx: (Math.random()-0.5)*0.4,
            vy: Math.random()*0.6+0.2,
        };
    }
    // center：从画布中心附近散射
    const spread = Math.min(cols, rows) * 0.25;
    return {
        x: cols/2 + (Math.random()-0.5)*spread,
        y: rows/2 + (Math.random()-0.5)*spread,
        vx: (Math.random()-0.5)*1.2,
        vy: (Math.random()-0.5)*1.2,
    };
}

// ─── 组件 ─────────────────────────────────────────────────────────────────────
const WindParticleBg = ({
    width         = "400px",
    height        = "200px",
    gridSize      = 3,
    bgColor       = "#0d0d1a",
    particleColor = "#88ccff",
    particleCount = 240,
    spawnRate     = 0.4,
    windStrength  = 4,
    turbulence    = 2,
    lift          = 0,
    drag          = 0.99,
    lifeMax       = 160,
    trailAlpha    = 0.2,
    interactive   = true,
    // 生成源权重：每项 0~1，相对比例，自动归一化
    spawnBottom   = 0.55,   // 底部涌出
    spawnLeft     = 0.25,   // 左侧飘入
    spawnRight    = 0.20,   // 右侧飘入
    spawnTop      = 0,      // 顶部落下
    spawnCenter   = 0,      // 中心爆发
}) => {
    const canvasRef  = useRef(null);
    const rafRef     = useRef(null);
    const mouseRef   = useRef({ x:-1, y:-1, active:false });
    // 用 ref 存 spawn 权重，让 step() 闭包实时读取，不需要重启循环
    const spawnRef   = useRef({ bottom:spawnBottom, left:spawnLeft, right:spawnRight, top:spawnTop, center:spawnCenter });

    // 每次权重 prop 变化时同步到 ref
    useEffect(() => {
        spawnRef.current = { bottom:spawnBottom, left:spawnLeft, right:spawnRight, top:spawnTop, center:spawnCenter };
    }, [spawnBottom, spawnLeft, spawnRight, spawnTop, spawnCenter]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx    = canvas.getContext("2d");
        const noise  = buildNoise();

        let cols = 0, rows = 0;
        const particles = [];

        function spawnParticle() {
            const { x, y, vx, vy } = pickSpawn(cols, rows, spawnRef.current);
            particles.push({
                x, y, vx, vy,
                life:    0,
                maxLife: lifeMax * (0.5 + Math.random()*0.8),
                size:    Math.random() < 0.15 ? 2 : 1,
                phase:   Math.random() * Math.PI * 2,
            });
        }

        function init() {
            particles.length = 0;
            for (let i = 0; i < particleCount; i++) spawnParticle();
        }

        function resize() {
            const pw = canvas.parentElement.clientWidth;
            const ph = canvas.parentElement.clientHeight;
            if (!pw || !ph) return;
            cols = Math.ceil(pw / gridSize);
            rows = Math.ceil(ph / gridSize);
            canvas.width  = cols;
            canvas.height = rows;
            canvas.style.width  = pw + "px";
            canvas.style.height = ph + "px";
            cancelAnimationFrame(rafRef.current);
            init();
            rafRef.current = requestAnimationFrame(step);
        }

        const ro = new ResizeObserver(() => resize());
        ro.observe(canvas.parentElement);
        resize();
        window.addEventListener("resize", resize);

        const onMove = e => {
            if (!interactive) return;
            const rect = canvas.getBoundingClientRect();
            mouseRef.current = { x:(e.clientX-rect.left)/gridSize, y:(e.clientY-rect.top)/gridSize, active:true };
        };
        const onLeave = () => { mouseRef.current.active = false; };
        if (interactive) {
            canvas.addEventListener("mousemove", onMove);
            canvas.addEventListener("mouseleave", onLeave);
        }

        let timeOffset = 0;
        function windAt(gx, gy) {
            const nx=gx/cols, ny=gy/rows, t=timeOffset;
            const angle = noise(nx*2.5+t*0.08, ny*2.5+t*0.06) * Math.PI * 2;
            const fx = Math.cos(angle)*windStrength, fy = Math.sin(angle)*windStrength*0.5;
            const tx = noise(nx*7+t*0.18, ny*7-t*0.14)*turbulence;
            const ty = noise(nx*7-t*0.13, ny*7+t*0.19)*turbulence;
            return { fx:fx+tx, fy:fy+ty };
        }

        const bgRgb = hexToRgb(bgColor);
        const pRgb  = hexToRgb(particleColor);

        function step() {
            timeOffset += 0.5;

            ctx.fillStyle = `rgba(${bgRgb.r},${bgRgb.g},${bgRgb.b},${trailAlpha})`;
            ctx.fillRect(0, 0, cols, rows);

            const needed = particleCount - particles.length;
            const toSpawn = Math.ceil(needed * spawnRate);
            for (let i = 0; i < toSpawn; i++) spawnParticle();

            const mouse = mouseRef.current;

            for (let i = particles.length-1; i >= 0; i--) {
                const p = particles[i];
                p.life++;

                if (p.life > p.maxLife || p.x<-2 || p.x>cols+2 || p.y<-2 || p.y>rows+2) {
                    particles.splice(i, 1);
                    continue;
                }

                const { fx, fy } = windAt(p.x, p.y);
                p.vx += fx * 0.04;
                p.vy += fy * 0.04 - lift;

                if (mouse.active) {
                    const dx=p.x-mouse.x, dy=p.y-mouse.y, d2=dx*dx+dy*dy;
                    if (d2 < 900) { const d=Math.sqrt(d2)+0.001, f=(30/d)*0.25; p.vx+=(dx/d)*f; p.vy+=(dy/d)*f; }
                }

                p.vx += Math.sin(p.life*0.07+p.phase)*0.02;
                p.vx *= drag; p.vy *= drag;
                const spd = Math.sqrt(p.vx*p.vx+p.vy*p.vy);
                if (spd > 2.0) { p.vx=p.vx/spd*2.0; p.vy=p.vy/spd*2.0; }

                p.x += p.vx; p.y += p.vy;

                const lr    = p.life / p.maxLife;
                const alpha = lr<0.15 ? lr/0.15 : lr>0.75 ? (1-lr)/0.25 : 1;

                const hs = noise(p.x*0.05, p.y*0.05+timeOffset*0.01);
                const r  = Math.min(255, pRgb.r+hs*40)|0;
                const g  = Math.min(255, pRgb.g+hs*20)|0;
                const b  = Math.min(255, pRgb.b-hs*30)|0;

                ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
                ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            }

            rafRef.current = requestAnimationFrame(step);
        }

        return () => {
            cancelAnimationFrame(rafRef.current);
            ro.disconnect();
            window.removeEventListener("resize", resize);
            if (interactive) {
                canvas.removeEventListener("mousemove", onMove);
                canvas.removeEventListener("mouseleave", onLeave);
            }
        };
    }, [bgColor, particleColor, particleCount, gridSize, windStrength, turbulence, lift, drag, lifeMax, trailAlpha, interactive, spawnRate]);

    return (
        <div style={{ width, height, overflow:"hidden", background:bgColor }}>
            <canvas ref={canvasRef} style={{ width:"100%", height:"100%", imageRendering:"pixelated", display:"block" }} />
        </div>
    );
};

export default WindParticleBg;
