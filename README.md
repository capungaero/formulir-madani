# Formulir Madani Islamic School

Formulir online untuk Pusat Layanan Psikologi Madani Islamic School (Yayasan Garis Pena, Payakumbuh):
Data Pribadi Siswa TK/SD, SMP/SMA, Wawancara Walimurid Baru, dan halaman guru.

## Struktur
- `src2/` sumber: `wizard.js` (mesin langkah-demi-langkah), `siswa.js`, `waw.js`, `guru.js`, `kota.js`, `route.js`, `wizard.css`, `build2.py` (perakit).
- `src/kop.jpg` kop surat untuk PDF.
- `tk-sd.html`, `smp-sma.html`, `wawancara.html` hasil rakitan untuk claude.ai (Artifact).
- `vps/` versi server sendiri: `app/server.js` (Node.js tanpa paket tambahan), `install.sh`, `PANDUAN.md`, `formulir-vps.zip`.
- `arsip/` logo dan kop versi lama.

## Merakit ulang
Butuh Python 3 dan Pillow (`pip install pillow`).
```
python src2/build2.py
```
Menghasilkan ulang tiga file HTML di root dan `vps/app/public/`.
Catatan: `vps/app/public/vendor/jspdf.umd.min.js` (jsPDF 2.5.1) harus ada; salin dari paket `formulir-vps.zip` bila hilang.

## Menjalankan versi VPS secara lokal
```
set GURU_PASSWORD=rahasia123
node vps/app/server.js
```
Buka http://127.0.0.1:3000 . Pemasangan di VPS: lihat `vps/PANDUAN.md`.
