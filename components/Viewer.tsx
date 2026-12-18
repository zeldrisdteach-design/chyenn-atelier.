'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { kb, type Item } from '@/lib/config';

type Drag = 's' | { x: number; y: number; px: number; py: number } | null;

export default function Viewer({ item, onSave, onSaveAll }: { item: Item; onSave: () => void; onSaveAll: () => void }) {
  const r = item.res!;
  const vp = useRef<HTMLDivElement>(null), ac = useRef<HTMLCanvasElement>(null), drag = useRef<Drag>(null);
  const [z, setZ] = useState(1), [pan, setPan] = useState({ x: 0, y: 0 }), [pos, setPos] = useState(50), [fs, setFs] = useState(false), [vs, setVs] = useState({ w: 1, h: 1 });

  useEffect(() => {
    const c = ac.current!; c.width = r.w; c.height = r.h; c.getContext('2d')!.drawImage(r.canvas, 0, 0);
    setZ(1); setPan({ x: 0, y: 0 }); setPos(50);
  }, [r.canvas, r.w, r.h]);
  useEffect(() => {
    const el = vp.current!, f = () => setVs({ w: el.clientWidth || 1, h: el.clientHeight || 1 });
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFs(false); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);

  const s = Math.min(vs.w / r.w, vs.h / r.h), bw = r.w * s, bh = r.h * s;
  const st = { width: bw, height: bh, transform: `translate(${(vs.w - bw * z) / 2 + pan.x}px,${(vs.h - bh * z) / 2 + pan.y}px) scale(${z})` };
  const down = (e: PointerEvent<HTMLDivElement>) => { if (drag.current) return; drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current; if (!d) return;
    if (d === 's') { const b = vp.current!.getBoundingClientRect(); setPos(Math.min(100, Math.max(0, ((e.clientX - b.left) / b.width) * 100))); }
    else setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
  };
  const up = () => { drag.current = null; };

  return (
    <div className={'vwp' + (fs ? ' fs' : '')}>
      <div className="vp" ref={vp} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="lay">{/* eslint-disable-next-line @next/next/no-img-element */}<img className="stg" src={item.url} alt="Before" style={st} /></div>
        <div className="lay" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}><canvas className="stg" ref={ac} style={st} /></div>
        <span className="tag" style={{ left: 10 }}>Before</span><span className="tag" style={{ right: 10 }}>After</span>
        <div className="dv" style={{ left: pos + '%' }}>
          <span className="hd" role="slider" aria-label="Before and after" aria-valuenow={Math.round(pos)} tabIndex={0}
            onPointerDown={(e) => { drag.current = 's'; e.currentTarget.setPointerCapture(e.pointerId); e.stopPropagation(); }}
            onPointerMove={move} onPointerUp={up}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 2)); if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 2)); }}>↔</span>
        </div>
      </div>
      <div className="row" style={{ margin: 0 }}>
        <div className="seg">{[1, 2, 4].map((v) => <button key={v} aria-pressed={z === v} onClick={() => { setZ(v); setPan({ x: 0, y: 0 }); }}>{v * 100}%</button>)}</div>
        <button className="btn" onClick={() => setFs((f) => !f)}>{fs ? 'Exit fullscreen' : 'Fullscreen'}</button>
        <button className="btn gold" onClick={onSave}>Download</button>
        <button className="btn" onClick={onSaveAll}>Download all</button>
      </div>
      <div className="info">
        <div><b>Before</b>{item.w}×{item.h} px · {kb(item.file.size)}</div>
        <div><b>After</b>{r.w}×{r.h} px{r.blob ? ` · ${kb(r.blob.size)} ${r.fmt?.toUpperCase()}` : ''}{r.eff < r.req ? ` · limited to ${r.eff.toFixed(2)}x by the 12 MP memory cap` : ''}</div>
      </div>
    </div>
  );
}
