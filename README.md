# Chyenn Atelier — Image Enhancer

Website peningkat kualitas screenshot (khusus chart trading) berbasis **Next.js 14 + TypeScript**.
Seluruh pemrosesan berjalan di browser pengguna (Web Worker). Tidak ada gambar yang diunggah ke server.

> **Catatan jujur:** aplikasi ini **tidak** memakai AI Super Resolution. Metodenya adalah image processing klasik:
> denoise yang menjaga tepi, resampling Lanczos-3 / Bicubic, lalu unsharp mask pada luminansi saja
> (warna candle tidak berubah). Tidak ada API atau model AI yang dipanggil.

## Fitur
Preset (Trading Chart, Text & Screenshot, General Image, Maximum Detail), upscale 2x/4x/8x, 5 slider (sharpness, denoise,
contrast, clarity, edge), Before/After slider, zoom 100/200/400%, pan, fullscreen, upload banyak file, drag and drop,
output PNG/JPG/WEBP, download satu atau semua.

## Struktur
```
app/            layout, halaman, CSS global
components/     Uploader, Controls, Viewer (UI)
lib/config.ts   preset, batas, tipe
lib/engine.ts   engine image processing (murni, tanpa DOM)
lib/engine.worker.ts  pembungkus Web Worker
lib/run.ts      menjalankan engine di worker (fallback main thread)
vercel.json     konfigurasi deployment
```

## Instalasi lokal
Butuh Node.js 18.18 atau lebih baru.
```bash
npm install
npm run dev      # buka http://localhost:3000
npm run lint     # cek tipe TypeScript
npm run build && npm start
```

## Deploy ke Vercel (URL publik)
**Cara 1 — lewat GitHub (disarankan)**
1. Buat akun di github.com dan vercel.com (login dengan GitHub).
2. Buat repository baru, lalu dari folder proyek:
   ```bash
   git init && git add . && git commit -m "Chyenn Atelier"
   git branch -M main
   git remote add origin https://github.com/USERNAME/chyenn-atelier.git
   git push -u origin main
   ```
3. Di Vercel: **Add New → Project**, pilih repository tadi, biarkan pengaturan bawaan (Framework: Next.js), klik **Deploy**.
4. Setelah selesai, Anda mendapat URL seperti `https://chyenn-atelier.vercel.app`. Setiap `git push` berikutnya otomatis deploy ulang.

**Cara 2 — Vercel CLI**
```bash
npm i -g vercel
vercel login
vercel --prod
```

**Domain sendiri:** Vercel → Project → Settings → Domains → Add, lalu ikuti petunjuk DNS.

## Batas teknis
- Gambar input maksimal 25 megapiksel; output dibatasi sekitar 12 megapiksel agar memori ponsel Android aman.
  Jika faktor 4x/8x melebihi batas, faktor dikurangi otomatis dan ditampilkan di hasil.
- Lanczos dapat menimbulkan sedikit ringing di garis tajam; gunakan Bicubic atau turunkan Edge enhancement.
