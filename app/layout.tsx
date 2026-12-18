import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import './globals.css';

const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--serif' });
const sans = Jost({ subsets: ['latin'], weight: ['300', '400', '500'], variable: '--sans' });

export const metadata: Metadata = {
  title: 'Chyenn Atelier — Image Enhancer',
  description: 'Precision image enhancement for clearer charts and sharper details. Runs entirely in your browser.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className={`${serif.variable} ${sans.variable}`}>{children}</body></html>;
}
