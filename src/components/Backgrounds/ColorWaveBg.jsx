/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";

// ─── 工具函数 ─────────────────────────────────────────────────────────────────
function hexToRgb(hex) {
    return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
}

function buildLUT(stops) {
    const lut = new Uint32Array(256);
    const sorted = [...stops].sort((a,b) => a.stop - b.stop);
    for (let i = 0; i < 256; i++) {
        const t = i / 255;
        let lo = sorted[0], hi = sorted[sorted.length-1];
        for (let s = 0; s < sorted.length - 1; s++) {
            if (t >= sorted[s].stop && t <= sorted[s+1].stop) { lo = sorted[s]; hi = sorted[s+1]; break; }
        }
        const span = hi.stop - lo.stop || 1;
        const f = Math.max(0, Math.min(1, (t - lo.stop) / span));
        const [lr,lg,lb] = hexToRgb(lo.color);
        const [hr,hg,hb] = hexToRgb(hi.color);
        lut[i] = (255<<24) | (((lb+(hb-lb)*f)|0)<<16) | (((lg+(hg-lg)*f)|0)<<8) | ((lr+(hr-lr)*f)|0);
    }
    return lut;
}

// ─── 预设调色板 ───────────────────────────────────────────────────────────────
const PRESETS = {
    ocean:   [{stop:0.0,color:"#020b18"},{stop:0.2,color:"#04305a"},{stop:0.5,color:"#0e6e9e"},{stop:0.75,color:"#29c4d0"},{stop:1.0,color:"#e8f8ff"}],
    lava:    [{stop:0.0,color:"#0a0000"},{stop:0.25,color:"#6b0000"},{stop:0.5,color:"#c43000"},{stop:0.75,color:"#ff8c00"},{stop:1.0,color:"#fff5a0"}],
    aurora:  [{stop:0.0,color:"#0d0020"},{stop:0.3,color:"#1a0080"},{stop:0.55,color:"#00a878"},{stop:0.8,color:"#00e8c0"},{stop:1.0,color:"#e0fff8"}],
    terrain: [{stop:0.0,color:"#06235e"},{stop:0.3,color:"#1a7abf"},{stop:0.45,color:"#d4b97a"},{stop:0.6,color:"#3a8c3f"},{stop:0.8,color:"#7db87f"},{stop:1.0,color:"#f5f5f5"}],
    neon:    [{stop:0.0,color:"#050010"},{stop:0.3,color:"#5500cc"},{stop:0.6,color:"#ff00aa"},{stop:0.85,color:"#00ffee"},{stop:1.0,color:"#ffffff"}],
};

let _uid = 0;
const uid = () => ++_uid;
const withIds = (stops) => stops.map(s => ({ ...s, id: uid() }));

// ─── 组件 ─────────────────────────────────────────────────────────────────────
const ColorWaveBg = ({ width = "400px", height = "200px", gridSize = 2 }) => {
    const canvasRef = useRef(null);
    const rafRef    = useRef(null);
    const mouseRef  = useRef({ x:-1, y:-1, active:false });

    // Animation 读取的 ref（避免 stale closure）
    const lutRef    = useRef(buildLUT(PRESETS.ocean));
    const modeRef   = useRef("gentle");
    const physRef   = useRef({ tension:0.03, damping:0.985, waveAmp:0.14, speed:1.0, heightRange:0.3, heightBias:0.5 });
    const reshapeRef= useRef(false);

    // UI 状态
    const [stops, setStops]               = useState(() => withIds(PRESETS.ocean));
    const [mode, setMode]                 = useState("gentle");
    const [activePalette, setActivePalette] = useState("ocean");
    const [phys, setPhys]                 = useState({ waveAmp:0.14, speed:1.0, heightRange:0.3, heightBias:0.5 });

    // 同步 state → ref
    useEffect(() => { lutRef.current = buildLUT(stops); }, [stops]);
    useEffect(() => { modeRef.current = mode; reshapeRef.current = true; }, [mode]);
    useEffect(() => { physRef.current = { ...physRef.current, ...phys }; }, [phys]);

    // 动画主循环（只挂载一次）
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx    = canvas.getContext("2d", { alpha: false });
        let cols = 0, rows = 0, h, v, imgData, buf32;

        function reshape() {
            const pw = canvas.parentElement.clientWidth;
            const ph = canvas.parentElement.clientHeight;
            if (!pw || !ph) return;
            cols = Math.ceil(pw / gridSize);
            rows = Math.ceil(ph / gridSize);
            canvas.width  = cols;
            canvas.height = rows;
            canvas.style.width  = pw + "px";
            canvas.style.height = ph + "px";
            h = new Float32Array(cols * rows);
            v = new Float32Array(cols * rows);
            imgData = ctx.createImageData(cols, rows);
            buf32   = new Uint32Array(imgData.data.buffer);
        }

        const ro = new ResizeObserver(() => { reshapeRef.current = true; });
        ro.observe(canvas.parentElement);
        reshape();

        let frame = 0;

        function step() {
            if (reshapeRef.current) { reshapeRef.current = false; reshape(); }
            if (!cols || !rows) { rafRef.current = requestAnimationFrame(step); return; }

            const p = physRef.current;
            const m = modeRef.current;
            frame += p.speed;
            const t = frame * 0.02;

            // 波源注入
            if (m === "gentle") {
                for (let y=0;y<rows;y++) { const off=y*cols,yf=y*0.1; for(let x=0;x<cols;x++) h[off+x]+=Math.sin(t+x*0.15+yf)*p.waveAmp; }
            } else if (m === "storm") {
                for (let y=0;y<rows;y++) { const off=y*cols; for(let x=0;x<cols;x++) h[off+x]+=(Math.sin(x*0.05+t*0.5)+Math.cos((x+y)*0.1+t))*p.waveAmp*0.6; }
            } else if (m === "center") {
                const cx=cols/2,cy=rows/2;
                for (let y=0;y<rows;y++) { const off=y*cols; for(let x=0;x<cols;x++) { const d=Math.sqrt((x-cx)**2+(y-cy)**2); h[off+x]+=Math.sin(t*2-d*0.2)*p.waveAmp; } }
            } else if (m === "rain") {
                if (Math.random()<0.15*p.speed) { h[(Math.floor(Math.random()*(rows-2))+1)*cols+(Math.floor(Math.random()*(cols-2))+1)]+=4.0; }
            }

            // 鼠标
            const mouse = mouseRef.current;
            if (mouse.active) {
                const {x,y} = mouse;
                if (x>0&&x<cols-1&&y>0&&y<rows-1) {
                    const idx=y*cols+x;
                    h[idx]+=2.5; h[idx+1]+=1.2; h[idx-1]+=1.2; h[idx+cols]+=1.2; h[idx-cols]+=1.2;
                }
            }

            // 物理演算
            for (let y=1;y<rows-1;y++) { const off=y*cols; for(let x=1;x<cols-1;x++) {
                const i=off+x, avg=(h[i-cols]+h[i+cols]+h[i-1]+h[i+1])*0.25;
                v[i]+=(avg-h[i])*p.tension; v[i]*=p.damping; h[i]+=v[i];
            }}

            // LUT 映射渲染
            const lut = lutRef.current;
            const lo=p.heightBias-p.heightRange*0.5, rng=p.heightRange;
            for (let y=1;y<rows-1;y++) { const off=y*cols; for(let x=1;x<cols-1;x++) {
                const i=off+x;
                const val=(h[i]+h[i-cols]+h[i+cols]+h[i-1]+h[i+1])*0.2;
                buf32[i]=lut[(Math.max(0,Math.min(1,(val-lo)/rng))*255)|0];
            }}
            ctx.putImageData(imgData, 0, 0);
            rafRef.current = requestAnimationFrame(step);
        }

        step();

        const onMove  = e => { const r=canvas.getBoundingClientRect(); mouseRef.current={x:Math.floor((e.clientX-r.left)/gridSize),y:Math.floor((e.clientY-r.top)/gridSize),active:true}; };
        const onLeave = () => { mouseRef.current.active=false; };
        canvas.addEventListener("mousemove", onMove);
        canvas.addEventListener("mouseleave", onLeave);

        return () => {
            cancelAnimationFrame(rafRef.current);
            ro.disconnect();
            canvas.removeEventListener("mousemove", onMove);
            canvas.removeEventListener("mouseleave", onLeave);
        };
    }, []); // eslint-disable-line

    // ── 交互处理 ──────────────────────────────────────────────────────────────
    const selectPreset = (name) => {
        setStops(withIds(PRESETS[name]));
        setActivePalette(name);
    };

    const updateStop = (id, field, val) => {
        setStops(prev => prev.map(s => s.id===id ? { ...s, [field]: field==="stop" ? parseFloat(val) : val } : s));
        setActivePalette(null);
    };

    const removeStop = (id) => {
        if (stops.length <= 2) return;
        setStops(prev => prev.filter(s => s.id!==id));
        setActivePalette(null);
    };

    const addStop = () => {
        const sorted = [...stops].sort((a,b) => a.stop-b.stop);
        let bestStop=0.5, bestColor="#808080", maxGap=0;
        for (let i=0;i<sorted.length-1;i++) {
            const gap = sorted[i+1].stop - sorted[i].stop;
            if (gap > maxGap) {
                maxGap = gap;
                bestStop = (sorted[i].stop + sorted[i+1].stop) / 2;
                const [r1,g1,b1]=hexToRgb(sorted[i].color), [r2,g2,b2]=hexToRgb(sorted[i+1].color);
                bestColor = "#"+[((r1+r2)/2)|0,((g1+g2)/2)|0,((b1+b2)/2)|0].map(n=>n.toString(16).padStart(2,"0")).join("");
            }
        }
        setStops(prev => [...prev, { id:uid(), stop:bestStop, color:bestColor }]);
        setActivePalette(null);
    };

    // ── 渲染 ──────────────────────────────────────────────────────────────────
    const sorted = [...stops].sort((a,b) => a.stop-b.stop);
    const gradStr = sorted.map(s => `${s.color} ${(s.stop*100).toFixed(0)}%`).join(", ");

    const btnStyle = (active) => ({
        padding:"2px 8px", borderRadius:"4px", cursor:"pointer", fontSize:"11px",
        border:`1px solid ${active ? "rgba(0,195,255,0.55)" : "rgba(255,255,255,0.1)"}`,
        background: active ? "rgba(0,195,255,0.1)" : "transparent",
        color: active ? "#00C3FF" : "#6b7280",
    });

    const rowStyle = { display:"flex", alignItems:"center", gap:"6px", marginBottom:"5px" };
    const labelStyle = { fontSize:"11px", color:"#6b7280", minWidth:"52px", flexShrink:0 };

    return (
        <div style={{ width, display:"block", fontFamily:"system-ui,sans-serif" }}>

            {/* ── Canvas ── */}
            <div style={{ width, height, overflow:"hidden" }}>
                <canvas ref={canvasRef} style={{ width:"100%", height:"100%", imageRendering:"pixelated", display:"block" }} />
            </div>

            {/* ── 控制面板 ── */}
            <div style={{ background:"#0c0e14", padding:"10px 12px", boxSizing:"border-box", width }}>

                {/* 渐变预览条 */}
                <div style={{ height:"6px", borderRadius:"3px", background:`linear-gradient(to right,${gradStr})`, marginBottom:"10px" }} />

                {/* 预设 */}
                <div style={{ ...rowStyle, flexWrap:"wrap", gap:"5px", marginBottom:"7px" }}>
                    <span style={labelStyle}>预设</span>
                    {Object.keys(PRESETS).map(name => (
                        <button key={name} style={btnStyle(activePalette===name)} onClick={() => selectPreset(name)}>{name}</button>
                    ))}
                </div>

                {/* 波形模式 */}
                <div style={{ ...rowStyle, flexWrap:"wrap", gap:"5px", marginBottom:"10px" }}>
                    <span style={labelStyle}>模式</span>
                    {["gentle","storm","center","rain"].map(m => (
                        <button key={m} style={btnStyle(mode===m)} onClick={() => setMode(m)}>{m}</button>
                    ))}
                </div>

                <div style={{ height:"1px", background:"rgba(255,255,255,0.05)", margin:"8px 0" }} />

                {/* 色阶编辑器 */}
                <div style={{ fontSize:"10px", color:"#4b5563", letterSpacing:"0.05em", marginBottom:"6px" }}>色阶</div>
                {sorted.map(stop => (
                    <div key={stop.id} style={rowStyle}>
                        <input type="color" value={stop.color}
                            style={{ width:"22px", height:"20px", border:"none", borderRadius:"3px", cursor:"pointer", padding:"1px", background:"none", flexShrink:0 }}
                            onChange={e => updateStop(stop.id, "color", e.target.value)} />
                        <input type="range" min="0" max="1" step="0.01" value={stop.stop}
                            style={{ flex:1, accentColor:"#00C3FF" }}
                            onChange={e => updateStop(stop.id, "stop", e.target.value)} />
                        <span style={{ fontSize:"11px", color:"#6b7280", minWidth:"26px", textAlign:"right" }}>{stop.stop.toFixed(2)}</span>
                        <button onClick={() => removeStop(stop.id)}
                            style={{ background:"none", border:"none", color:"#374151", cursor: stops.length<=2?"not-allowed":"pointer", fontSize:"15px", padding:"0 2px", lineHeight:1 }}>×</button>
                    </div>
                ))}
                <button onClick={addStop}
                    style={{ width:"100%", background:"none", border:"1px dashed rgba(255,255,255,0.08)", borderRadius:"4px", color:"#4b5563", padding:"3px 0", fontSize:"11px", cursor:"pointer", marginTop:"3px", marginBottom:"8px" }}>
                    + 添加色阶
                </button>

                <div style={{ height:"1px", background:"rgba(255,255,255,0.05)", margin:"8px 0" }} />

                {/* 映射 / 物理 */}
                <div style={{ fontSize:"10px", color:"#4b5563", letterSpacing:"0.05em", marginBottom:"6px" }}>映射 / 物理</div>
                {[
                    ["映射范围", "heightRange", 0.05, 1,   0.01],
                    ["映射中心", "heightBias",  0,    1,   0.01],
                    ["波幅",     "waveAmp",     0.01, 0.5, 0.01],
                    ["速度",     "speed",       0.1,  3,   0.1 ],
                ].map(([label, key, min, max, step]) => (
                    <div key={key} style={rowStyle}>
                        <span style={labelStyle}>{label}</span>
                        <input type="range" min={min} max={max} step={step} value={phys[key]}
                            style={{ flex:1, accentColor:"#00C3FF" }}
                            onChange={e => setPhys(prev => ({ ...prev, [key]: parseFloat(e.target.value) }))} />
                        <span style={{ fontSize:"11px", color:"#00C3FF", minWidth:"32px", textAlign:"right" }}>{phys[key].toFixed(2)}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ColorWaveBg;
