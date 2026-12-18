'use client';
import { useState } from 'react';
import { ACCEPT, DEFAULTS, LIMITS, VERSION, type Fmt, type Item, type Settings } from '@/lib/config';
import { runJob } from '@/lib/run';
import Uploader from '@/components/Uploader';
import Controls from '@/components/Controls';
import Viewer from '@/components/Viewer';

const toBlob = (c: HTMLCanvasElement, f: Fmt) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Encoding failed'))), 'image/' + f, 0.95));
let uid = 0;

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [curId, setCurId] = useState<number | null>(null);
  const [S, setS] = useState<Settings>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  const [status, setStatus] = useState('');
  const [msg, setMsg] = useState<{ t: string; err?: boolean }>({ t: '' });
  const patch = (id: number, p: Partial<Item>) => setItems((a) => a.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const cur = items.find((i) => i.id === curId) || null;

  async function add(files: File[]) {
    const ok: Item[] = []; let err = '';
    for (const f of files) {
      if (!ACCEPT.test(f.type)) { err = `${f.name}: unsupported format. Use PNG, JPG or WEBP.`; continue; }
      try {
        const bm = await createImageBitmap(f), w = bm.width, h = bm.height; bm.close();
        if (w * h > LIMITS.maxIn) { err = `${f.name}: image is larger than 25 megapixels.`; continue; }
        ok.push({ id: ++uid, file: f, url: URL.createObjectURL(f), w, h, st: 'ready' });
      } catch { err = `${f.name}: could not be read as an image.`; }
    }
    setMsg({ t: err, err: !!err });
    setItems((a) => [...a, ...ok]); setCurId((c) => c ?? ok[0]?.id ?? null);
  }

  function remove(id: number) {
    if (busy) return;
    const it = items.find((i) => i.id === id); if (it) URL.revokeObjectURL(it.url);
    setItems((a) => a.filter((i) => i.id !== id)); if (curId === id) setCurId(null);
  }
  function clear() { items.forEach((i) => URL.revokeObjectURL(i.url)); setItems([]); setCurId(null); setProg(0); setStatus(''); setMsg({ t: '' }); }

  async function enhance() {
    if (busy || !items.length) return;
    setBusy(true); setMsg({ t: '' }); setProg(0);
    const list = [...items]; let ok = 0;
    for (let i = 0; i < list.length; i++) {
      const it = list[i]; patch(it.id, { st: 'processing…' });
      try {
        const eff = Math.min(S.factor, Math.sqrt(LIMITS.maxOut / (it.w * it.h)));
        if (eff < 1) throw new Error(`${it.file.name} is too large to process (output limit is about 12 megapixels).`);
        const dw = Math.round(it.w * eff), dh = Math.round(it.h * eff);
        const img = new Image(); img.src = it.url; await img.decode();
        const c = document.createElement('canvas'); c.width = it.w; c.height = it.h;
        const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0);
        const id = x.getImageData(0, 0, it.w, it.h);
        const { sharp, denoise, contrast, clarity, edge, method } = S;
        const r = await runJob({ buf: id.data.buffer as ArrayBuffer, w: it.w, h: it.h, dw, dh, P: { sharp, denoise, contrast, clarity, edge, method } },
          (m) => { setProg((i + m.p) / list.length); setStatus(`Image ${i + 1} of ${list.length}: ${m.s}…`); });
        const oc = document.createElement('canvas'); oc.width = r.w; oc.height = r.h;
        oc.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(r.buf), r.w, r.h), 0, 0);
        const blob = await toBlob(oc, S.fmt);
        patch(it.id, { st: `enhanced ${eff.toFixed(eff % 1 ? 2 : 0)}x`, res: { canvas: oc, w: r.w, h: r.h, eff, req: S.factor, blob, fmt: S.fmt } });
        if (++ok === 1) setCurId(it.id);
      } catch (e) { patch(it.id, { st: 'failed' }); setMsg({ t: (e as Error).message, err: true }); }
    }
    setProg(1); setStatus(ok ? `Done. ${ok} of ${list.length} enhanced.` : ''); setBusy(false);
  }

  async function save(it: Item) {
    const r = it.res!; let b = r.blob;
    if (!b || r.fmt !== S.fmt) { b = await toBlob(r.canvas, S.fmt); patch(it.id, { res: { ...r, blob: b, fmt: S.fmt } }); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b);
    a.download = `${it.file.name.replace(/\.[^.]+$/, '')}-chyenn-${r.w}x${r.h}.${S.fmt === 'jpeg' ? 'jpg' : S.fmt}`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function saveAll() { for (const it of items) if (it.res) { await save(it); await new Promise((r) => setTimeout(r, 400)); } }

  const showRes = cur && cur.res;
  return (
    <>
      <header><div className="w"><a className="logo" href="#top"><i />Chyenn Atelier</a><nav><a href="#work">Enhance</a><a href="#about">About</a></nav></div></header>
      <div className="hero" id="top"><div className="w"><h1>Enhance Your Trading Screenshots.</h1><p>Precision image enhancement for clearer charts and sharper details.</p></div></div>
      <section id="work"><div className="w"><div className="grid">
        <Uploader items={items} curId={curId} msg={msg} onAdd={add} onSelect={setCurId} onRemove={remove} />
        <Controls S={S} setS={setS} busy={busy} canRun={items.length > 0} prog={prog} status={status}
          onGo={enhance} onReset={() => setS(DEFAULTS)} onClear={clear} />
      </div></div></section>
      {showRes && <section id="result"><div className="w"><h2>Result</h2><Viewer item={cur!} onSave={() => save(cur!)} onSaveAll={saveAll} /></div></section>}
      <section id="about" className="alt"><div className="w"><h2>About</h2>
        <p>Chyenn Atelier enlarges and sharpens screenshots without inventing detail. It uses classic image processing: edge-aware denoising, Lanczos or bicubic resampling, and luminance-only sharpening, so candle colors, wick lengths and price labels stay where they were.</p>
        <p>No AI model is used. Everything runs in your browser. Your images are never uploaded.</p></div></section>
      <footer><div className="w"><span>Chyenn Atelier</span><span>Images stay on your device. Nothing is uploaded.</span><span>Version {VERSION}</span></div></footer>
    </>
  );
}
