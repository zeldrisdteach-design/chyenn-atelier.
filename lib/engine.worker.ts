import { processImage, type Job } from './engine';
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage: (m: unknown, t?: Transferable[]) => void };
ctx.onmessage = (e) => {
  const job = e.data;
  const o = processImage(job, (p) => ctx.postMessage(p));
  ctx.postMessage({ done: true, buf: o.buffer, w: job.dw, h: job.dh }, [o.buffer]);
};
