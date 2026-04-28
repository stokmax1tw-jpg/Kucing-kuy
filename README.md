# Kucing Web

Website galeri video dengan tema pink dan latar taman sakura. Upload video lewat
bot Telegram, kategori: **Douyin, Lokal, Cosplayer, Asia**. Pengunjung bisa
menonton dan mengunduh video langsung dari halaman utama.

Fitur utama:

- Halaman utama menampilkan video terbaru
- Filter kategori (Semua / Douyin / Lokal / Cosplayer / Asia)
- Pemutar video bawaan + tombol unduh
- Tombol kotak rounded, animasi cepat tanpa delay
- Latar taman sakura + ilustrasi anime "Alya"
- Logo mahkota
- Slot iklan **Adsterra** di header dan bawah halaman
- Bot Telegram untuk upload video
- Perintah bot `/users` untuk **cek pengguna web** (khusus admin)
- Mobile-friendly (responsif)

---

## Isi Folder

```
kucing-web/
├── server.js              # Server Express + Bot Telegram
├── package.json           # Dependensi Node.js
├── .env.example           # Contoh konfigurasi
├── .gitignore
├── README.md              # File ini
├── public/
│   ├── index.html         # Halaman utama
│   ├── style.css          # Tema pink + sakura
│   ├── script.js          # Logika frontend
│   ├── images/
│   │   ├── sakura-bg.png  # Latar taman sakura
│   │   ├── alya.png       # Ilustrasi anime Alya
│   │   └── logo-crown.png # Logo mahkota
│   └── uploads/           # Video hasil upload (otomatis terisi)
└── data/                  # Database JSON (otomatis dibuat)
```

---

## Cara Menjalankan (di server / VPS / hosting Node.js)

1. Install Node.js 18 atau lebih baru.
2. Salin `.env.example` menjadi `.env`, isi:
   - `TELEGRAM_BOT_TOKEN` - dari [@BotFather](https://t.me/BotFather)
   - `ADMIN_ID` - ID Telegram Anda (dari [@userinfobot](https://t.me/userinfobot))
   - `PUBLIC_URL` - URL publik website Anda (untuk link unduhan)
3. Install dependensi:
   ```
   npm install
   ```
4. Jalankan:
   ```
   npm start
   ```
5. Buka `http://localhost:3000` (atau domain Anda).

---

## Pasang Iklan Adsterra

Buka file `public/index.html`. Tempel kode iklan dari Adsterra di antara komentar berikut:

```html
<!-- ADSTERRA HEAD START -->
<script ...></script>
<!-- ADSTERRA HEAD END -->

<!-- ADSTERRA TOP START -->
<div id="...">...</div>
<!-- ADSTERRA TOP END -->

<!-- ADSTERRA BOTTOM START -->
<div id="...">...</div>
<!-- ADSTERRA BOTTOM END -->
```

Tidak perlu mengubah file lain.

---

## Perintah Bot Telegram

| Perintah | Fungsi |
|----------|--------|
| `/start`  | Sapaan + daftar perintah |
| `/upload` | Mulai upload video, pilih kategori, kirim file |
| `/list`   | Lihat video yang Anda upload |
| `/stats`  | Statistik website (kunjungan, unik, total video) |
| `/users`  | (Admin) Daftar uploader + log kunjungan website |
| `/help`   | Bantuan singkat |

Cara upload: kirim `/upload` -> pilih salah satu tombol kategori -> kirim file
video -> selesai, video langsung muncul di halaman utama website.

---

## Upload Project Ini ke GitHub via Termux

Panduan ini memakai Termux di HP Android untuk meng-upload folder `kucing-web`
ke akun GitHub Anda.

### 1. Install Termux & paket dasar

Install Termux dari [F-Droid](https://f-droid.org/en/packages/com.termux/) (versi
Play Store sudah lama tidak di-update). Buka Termux, lalu jalankan:

```
pkg update -y && pkg upgrade -y
pkg install git openssh nano -y
termux-setup-storage
```

Saat muncul permintaan akses penyimpanan, **tekan Izinkan**.

### 2. Buat Personal Access Token di GitHub

GitHub tidak lagi menerima password biasa untuk push. Anda butuh **token**.

1. Buka [github.com](https://github.com), login.
2. Klik foto profil (kanan atas) -> **Settings** -> scroll ke bawah ->
   **Developer settings** -> **Personal access tokens** -> **Tokens (classic)**.
3. **Generate new token (classic)**.
4. Beri nama (misal: `termux`), centang scope **repo**.
5. Klik **Generate token**, **salin token** (cuma muncul sekali).

### 3. Set identitas Git di Termux

```
git config --global user.name "Nama Anda"
git config --global user.email "email@anda.com"
git config --global credential.helper store
```

### 4. Buat repository kosong di GitHub

1. Klik tombol **New** di github.com.
2. Nama repo: `kucing-web` (atau bebas).
3. **Jangan** centang "Add a README".
4. Klik **Create repository**.

### 5. Pindahkan folder `kucing-web` ke Termux

Jika folder berada di **Download** HP setelah Anda extract ZIP:

```
cd ~/storage/downloads
ls
```

Pastikan Anda melihat folder `kucing-web`. Salin ke home Termux:

```
cp -r kucing-web ~/
cd ~/kucing-web
```

### 6. Inisialisasi Git & push ke GitHub

Ganti `USERNAME` dan `kucing-web` di bawah dengan punya Anda.

```
git init
git add .
git commit -m "Initial commit Kucing Web"
git branch -M main
git remote add origin https://github.com/USERNAME/kucing-web.git
git push -u origin main
```

Saat diminta:

- **Username:** username GitHub Anda
- **Password:** **tempel token** (bukan password GitHub)

Jika berhasil, semua file akan tampil di repository GitHub Anda.

### 7. Update setelah ada perubahan

```
cd ~/kucing-web
git add .
git commit -m "Update"
git push
```

---

## Catatan

- Folder `data/` dan `public/uploads/` sudah otomatis di-`.gitignore`,
  jadi video upload Anda tidak akan ke-push ke GitHub (aman).
- File `.env` juga di-`.gitignore`. **Jangan pernah** push token bot ke GitHub.
- Untuk hosting publik (agar bot dan website bisa diakses dari internet),
  silakan deploy ke layanan Node.js seperti Railway, Render, VPS, dll.
