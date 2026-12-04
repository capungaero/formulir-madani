# Panduan Pasang Formulir di VPS

Paket ini berisi 4 halaman formulir Madani Islamic School yang berjalan di VPS sendiri:

| Halaman | Alamat | Untuk |
|---|---|---|
| Daftar formulir | `https://DOMAIN-ANDA/` | Semua |
| Data Pribadi Siswa TK/SD | `https://DOMAIN-ANDA/tk-sd` | Orang tua |
| Data Pribadi Siswa SMP/SMA | `https://DOMAIN-ANDA/smp-sma` | Orang tua |
| Wawancara Walimurid Baru | `https://DOMAIN-ANDA/wawancara` | Guru / orang tua |
| Halaman Guru | `https://DOMAIN-ANDA/guru` | Guru (pakai kata sandi) |

Bedanya dengan versi claude.ai:
- **Orang tua bisa langsung menekan Simpan tanpa login.** Tidak ada lagi tulisan "Masuk / Sign in".
- **Guru masuk dengan satu kata sandi guru.** Tombol **Masuk guru** ada di bagian ungu atas. Setelah masuk, guru bisa melihat hasil isian, mengedit pertanyaan wawancara, dan melihat hasil wawancara.

---

## Yang dibutuhkan

1. **VPS Ubuntu 20.04 atau lebih baru, atau Debian 11 atau lebih baru**, dengan akses root/sudo.
2. **Domain atau subdomain**, misalnya `formulir.madani.sch.id`.
3. **Komputer Windows** untuk mengirim file ke VPS. Bisa juga Mac atau Linux.

---

## Langkah 1 — Arahkan domain ke VPS

1. Masuk ke panel tempat Anda membeli domain, lalu buka menu **DNS**.
2. Tambahkan record:
   - **Tipe:** `A`
   - **Nama/Host:** `formulir` (atau `@` kalau memakai domain utama)
   - **Nilai/IP:** alamat IP VPS Anda
3. Tunggu 5–30 menit sampai aktif.

## Langkah 2 — Kirim file ke VPS

**Cara mudah, pakai WinSCP:**
1. Unduh dan pasang WinSCP dari https://winscp.net.
2. Buka WinSCP, lalu isi:
   - **Protocol:** SFTP
   - **Host:** IP VPS
   - **User:** `root`
   - **Password:** password VPS Anda
3. Seret file `formulir-vps.zip` ke folder `/root` di sebelah kanan.

**Atau lewat PowerShell Windows.** Ganti `IP-VPS` dengan IP VPS Anda:
```
scp formulir-vps.zip root@IP-VPS:/root/
```

## Langkah 3 — Pasang

1. Masuk ke VPS lewat PowerShell, ganti `IP-VPS` dengan IP VPS Anda:
   ```
   ssh root@IP-VPS
   ```
2. Jalankan perintah ini satu per satu. Ganti `formulir.madani.sch.id` dengan domain Anda.
   ```
   apt-get install -y unzip
   ```
   ```
   unzip -o formulir-vps.zip
   ```
   ```
   cd formulir-vps
   ```
   ```
   sudo bash install.sh formulir.madani.sch.id
   ```
3. Saat diminta, buat **kata sandi guru** (minimal 8 karakter, tanpa spasi). Catat kata sandi ini.
4. Tunggu sampai muncul **"Selesai"**. Biasanya 2–5 menit.

Script ini memasang Node.js, nginx, dan sertifikat HTTPS gratis. Formulir berjalan otomatis, termasuk setelah VPS dinyalakan ulang. Data dicadangkan setiap hari.

## Langkah 4 — Coba

1. Buka `https://DOMAIN-ANDA/tk-sd` dari HP, isi formulir, lalu tekan **Simpan**.
2. Buka `https://DOMAIN-ANDA/guru`, tekan **Masuk guru**, lalu masukkan kata sandi guru.
3. Isian tadi muncul di daftar.

---

## Perawatan

**Mengganti kata sandi guru**
```
sudo nano /etc/formulir.env
```
1. Ubah baris `GURU_PASSWORD=...`.
2. Simpan dengan Ctrl+O lalu Enter, keluar dengan Ctrl+X.
3. Jalankan:
```
sudo systemctl restart formulir
```
Semua guru yang sedang masuk akan otomatis keluar dan harus memakai kata sandi baru.

**Memperbarui aplikasi**

Unggah zip versi baru, lalu jalankan lagi:
```
unzip -o formulir-vps.zip
```
```
cd formulir-vps
```
```
sudo bash install.sh formulir.madani.sch.id
```
Data dan kata sandi guru tidak terhapus.

**Lokasi data dan cadangan**
- Data: `/opt/formulir/data/store.json`
- Berkas unggahan (KK, akte kelahiran, pas foto): `/opt/formulir/data/berkas/`. Hanya guru yang bisa membukanya lewat halaman guru. Berkas yang dihapus bersama formulirnya ikut terhapus.
- Cadangan harian: `/opt/formulir/backup/` (disimpan 30 hari)
- Sebaiknya sesekali unduh folder `backup` lewat WinSCP ke komputer sekolah.

**Kalau ada masalah**
```
sudo systemctl status formulir
```
```
sudo journalctl -u formulir -n 50
```

**HTTPS gagal di langkah 3** (biasanya karena domain belum mengarah ke VPS)

Setelah DNS benar, jalankan:
```
sudo certbot --nginx -d formulir.madani.sch.id --redirect
```
