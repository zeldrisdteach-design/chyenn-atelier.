import { processImage, type Job, type Progress } from './engine';
export interface Out { buf: ArrayBuffer; w: number; h: number }

/** Runs the engine in a Web Worker; falls back to the main thread if workers are unavailable. */
export function runJob(job: Job, onp: (p: Progress) => void): Promise<Out> {
  return new Promise((res, rej) => {
    const main = () => setTimeout(() => {
      try { const o = processImage(job, onp); res({ buf: o.buffer as ArrayBuffer, w: job.dw, h: job.dh }); } catch (e) { rej(e); }
    }, 30);
    let wk: Worker | null = null;
    try { wk = new Worker(new URL('./engine.worker.ts', import.meta.url)); } catch { wk = null; }
    if (!wk) return main();
    const w = wk;
    w.onmessage = (e) => { const d = e.data; if (d.done) { w.terminate(); res({ buf: d.buf, w: d.w, h: d.h }); } else onp(d); };
    w.onerror = () => { w.terminate(); main(); };
    w.postMessage(job);
  });
}
