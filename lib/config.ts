export type Method = 'lanczos' | 'bicubic';
export type Fmt = 'png' | 'jpeg' | 'webp';
export interface Params { sharp: number; denoise: number; contrast: number; clarity: number; edge: number; method: Method }
export interface Settings extends Params { preset: string; factor: number; fmt: Fmt }
export interface Res { canvas: HTMLCanvasElement; w: number; h: number; eff: number; req: number; blob?: Blob; fmt?: Fmt }
export interface Item { id: number; file: File; url: string; w: number; h: number; st: string; res?: Res }

export const LIMITS = { maxOut: 12e6, maxIn: 25e6 };
export const ACCEPT = /^image\/(png|jpe?g|webp)$/;
export const VERSION = '1.0';

export const PRESETS: Record<string, { name: string; p: Params }> = {
  trading: { name: 'Trading Chart', p: { sharp: 45, denoise: 15, contrast: 50, clarity: 20, edge: 40, method: 'lanczos' } },
  text: { name: 'Text & Screenshot', p: { sharp: 60, denoise: 10, contrast: 55, clarity: 30, edge: 55, method: 'lanczos' } },
  general: { name: 'General Image', p: { sharp: 40, denoise: 40, contrast: 52, clarity: 30, edge: 25, method: 'bicubic' } },
  max: { name: 'Maximum Detail', p: { sharp: 80, denoise: 30, contrast: 55, clarity: 50, edge: 70, method: 'lanczos' } },
};
export const DEFAULTS: Settings = { preset: 'trading', factor: 4, fmt: 'png', ...PRESETS.trading.p };
export const SLIDERS: [keyof Params, string][] = [
  ['sharp', 'Sharpness'], ['denoise', 'Denoise'], ['contrast', 'Contrast'], ['clarity', 'Clarity'], ['edge', 'Edge enhancement'],
];
export const kb = (b: number) => (b > 1048576 ? (b / 1048576).toFixed(2) + ' MB' : Math.round(b / 1024) + ' KB');
