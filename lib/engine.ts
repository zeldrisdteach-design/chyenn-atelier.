import type { Method, Params } from './config';
export interface Job { buf: ArrayBuffer; w: number; h: number; dw: number; dh: number; P: Params }
export interface Progress { p: number; s: string }

const K: Record<Method, (x: number) => number> = {
  lanczos: (x) => { x = Math.abs(x); if (x < 1e-8) return 1; if (x >= 3) return 0; const p = Math.PI * x; return (3 * Math.sin(p) * Math.sin(p / 3)) / (p * p); },
  bicubic: (x) => { x = Math.abs(x); return x < 1 ? 1.5 * x * x * x - 2.5 * x * x + 1 : x < 2 ? -0.5 * x * x * x + 2.5 * x * x - 4 * x + 2 : 0; },
};

function weights(n: number, m: number, kind: Method) {
  const sup = kind === 'lanczos' ? 3 : 2, T = 2 * sup, st = new Int32Array(m), W = new Float32Array(m * T), k = K[kind];
  for (let i = 0; i < m; i++) {
    const c = ((i + 0.5) * n) / m - 0.5, f = Math.floor(c) - sup + 1; st[i] = f; let s = 0;
    for (let t = 0; t < T; t++) { const v = k(c - (f + t)); W[i * T + t] = v; s += v; }
    for (let t = 0; t < T; t++) W[i * T + t] /= s;
  }
  return { st, W, T };
}

/** Separable Lanczos-3 / Bicubic (Catmull-Rom) resampling. */
export function resample(src: Uint8ClampedArray, sw: number, sh: number, dw: number, dh: number, kind: Method) {
  const X = weights(sw, dw, kind), Y = weights(sh, dh, kind);
  const tmp = new Uint8ClampedArray(dw * sh * 4), out = new Uint8ClampedArray(dw * dh * 4);
  for (let y = 0; y < sh; y++) {
    const rb = y * sw * 4, ob = y * dw * 4;
    for (let x = 0; x < dw; x++) {
      let r = 0, g = 0, b = 0, a = 0; const f = X.st[x];
      for (let t = 0; t < X.T; t++) {
        let i = f + t; i = i < 0 ? 0 : i >= sw ? sw - 1 : i;
        const w = X.W[x * X.T + t], p = rb + i * 4; r += src[p] * w; g += src[p + 1] * w; b += src[p + 2] * w; a += src[p + 3] * w;
      }
      const o = ob + x * 4; tmp[o] = r; tmp[o + 1] = g; tmp[o + 2] = b; tmp[o + 3] = a;
    }
  }
  for (let y = 0; y < dh; y++) {
    const f = Y.st[y];
    for (let x = 0; x < dw; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let t = 0; t < Y.T; t++) {
        let j = f + t; j = j < 0 ? 0 : j >= sh ? sh - 1 : j;
        const w = Y.W[y * Y.T + t], p = (j * dw + x) * 4; r += tmp[p] * w; g += tmp[p + 1] * w; b += tmp[p + 2] * w; a += tmp[p + 3] * w;
      }
      const o = (y * dw + x) * 4; out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
    }
  }
  return out;
}

/** Edge-preserving range filter: only blends neighbours that are close in color. */
export function denoise(d: Uint8ClampedArray, w: number, h: number, s: number) {
  if (s <= 0) return;
  const sg = 2 + s * 0.5, lut = new Float32Array(195076);
  for (let i = 0; i < lut.length; i++) lut[i] = Math.exp(-i / (2 * sg * sg));
  const c = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = (y * w + x) * 4, r0 = c[p], g0 = c[p + 1], b0 = c[p + 2];
    let r = 0, g = 0, b = 0, ws = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const q = p + (dy * w + dx) * 4, dr = c[q] - r0, dg = c[q + 1] - g0, db = c[q + 2] - b0, k = lut[dr * dr + dg * dg + db * db];
      r += c[q] * k; g += c[q + 1] * k; b += c[q + 2] * k; ws += k;
    }
    d[p] = r / ws; d[p + 1] = g / ws; d[p + 2] = b / ws;
  }
}

function boxH(a: Float32Array, o: Float32Array, w: number, h: number, r: number) {
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const b = y * w; let s = a[b] * (r + 1);
    for (let i = 1; i < r; i++) s += a[b + Math.min(i, w - 1)];
    for (let x = 0; x < w; x++) { s += a[b + Math.min(x + r, w - 1)]; o[b + x] = s / n; s -= a[b + Math.max(x - r, 0)]; }
  }
}
function boxV(a: Float32Array, o: Float32Array, w: number, h: number, r: number) {
  const n = 2 * r + 1;
  for (let x = 0; x < w; x++) {
    let s = a[x] * (r + 1);
    for (let i = 1; i < r; i++) s += a[x + Math.min(i, h - 1) * w];
    for (let y = 0; y < h; y++) { s += a[x + Math.min(y + r, h - 1) * w]; o[x + y * w] = s / n; s -= a[x + Math.max(y - r, 0) * w]; }
  }
}

/** Luminance-only unsharp mask (sharpness, edge, clarity) + contrast. Hue and saturation are untouched. */
export function enhance(d: Uint8ClampedArray, w: number, h: number, P: Params, f: number) {
  const n = w * h, Y = new Float32Array(n), D = new Float32Array(n), T = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) Y[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
  const um = (r: number, k: number) => {
    if (k <= 0) return;
    boxH(Y, T, w, h, r); boxV(T, B, w, h, r); boxH(B, T, w, h, r); boxV(T, B, w, h, r);
    for (let i = 0; i < n; i++) D[i] += k * (Y[i] - B[i]);
  };
  um(Math.max(1, Math.round(f * 0.7)), (P.sharp / 100) * 1.2);
  um(Math.max(1, Math.round(f * 0.35)), (P.edge / 100) * 0.9);
  um(Math.min(40, Math.max(3, Math.round(Math.max(w, h) / 150))), (P.clarity / 100) * 0.5);
  const cf = 1 + (P.contrast - 50) * 0.006;
  for (let i = 0; i < n; i++) {
    let dl = D[i];
    if (Math.abs(dl) < 1.2) dl = 0; else if (dl > 70) dl = 70; else if (dl < -70) dl = -70;
    for (let c = 0; c < 3; c++) { const p = 4 * i + c; d[p] = (d[p] + dl - 128) * cf + 128; }
  }
}

export function processImage(job: Job, post: (p: Progress) => void): Uint8ClampedArray {
  const { w, h, dw, dh, P } = job;
  const d = new Uint8ClampedArray(job.buf);
  post({ p: 0.05, s: 'Reducing noise' }); denoise(d, w, h, P.denoise);
  let o = d;
  if (dw !== w || dh !== h) { post({ p: 0.2, s: `Resampling (${P.method})` }); o = resample(d, w, h, dw, dh, P.method); }
  post({ p: 0.7, s: 'Sharpening luminance' }); enhance(o, dw, dh, P, dw / w);
  return o;
}
