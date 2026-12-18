'use client';
import { PRESETS, SLIDERS, type Fmt, type Method, type Settings } from '@/lib/config';

function Seg<T extends string | number>({ opts, val, on }: { opts: [T, string][]; val: T; on: (v: T) => void }) {
  return <div className="seg">{opts.map(([v, l]) => <button key={String(v)} aria-pressed={val === v} onClick={() => on(v)}>{l}</button>)}</div>;
}

interface Props { S: Settings; setS: (f: (s: Settings) => Settings) => void; busy: boolean; canRun: boolean; prog: number; status: string; onGo: () => void; onReset: () => void; onClear: () => void }

export default function Controls({ S, setS, busy, canRun, prog, status, onGo, onReset, onClear }: Props) {
  return (
    <div className="card">
      <span className="lbl">Preset</span>
      <Seg opts={Object.entries(PRESETS).map(([k, v]) => [k, v.name] as [string, string])} val={S.preset}
        on={(k) => setS((s) => ({ ...s, preset: k, ...PRESETS[k].p }))} />
      <p className="note">Trading Chart is selected by default. Maximum Detail is never chosen automatically for charts.</p>
      <span className="lbl">Upscale</span>
      <Seg opts={[[2, '2x'], [4, '4x'], [8, '8x']]} val={S.factor} on={(v) => setS((s) => ({ ...s, factor: v }))} />
      <span className="lbl">Resampling</span>
      <Seg<Method> opts={[['lanczos', 'Lanczos'], ['bicubic', 'Bicubic']]} val={S.method} on={(v) => setS((s) => ({ ...s, method: v, preset: '' }))} />
      <span className="lbl">Fine tuning</span>
      {SLIDERS.map(([k, l]) => (
        <div className="sl" key={k}>
          <label htmlFor={'s_' + k}>{l}</label>
          <input id={'s_' + k} type="range" min={0} max={100} value={S[k] as number}
            onChange={(e) => setS((s) => ({ ...s, [k]: +e.target.value, preset: '' }))} />
          <output>{S[k]}</output>
        </div>
      ))}
      <span className="lbl">Output format</span>
      <Seg<Fmt> opts={[['png', 'PNG'], ['jpeg', 'JPG'], ['webp', 'WEBP']]} val={S.fmt} on={(v) => setS((s) => ({ ...s, fmt: v }))} />
      <div className="row">
        <button className="btn gold" disabled={busy || !canRun} onClick={onGo}>Enhance images</button>
        <button className="btn" disabled={busy} onClick={onReset}>Reset settings</button>
        <button className="btn" disabled={busy} onClick={onClear}>Clear all</button>
      </div>
      <div className="bar"><i style={{ width: prog * 100 + '%' }} /></div>
      <p className="note">{status}</p>
    </div>
  );
}
