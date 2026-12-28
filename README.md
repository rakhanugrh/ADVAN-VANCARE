# VANCARE Advan - Sistem Web Klaim Garansi Resmi

Aplikasi web manajemen klaim garansi resmi untuk produk Advan (**VANCARE**) yang terintegrasi langsung dengan:
1. **Google Drive API (Storage 400GB)**: Penyimpanan foto dan video rekaman bukti kerusakan unit secara otomatis.
2. **Nodemailer (Gmail SMTP)**: Pengiriman email tanda terima tiket dan notifikasi persetujuan (approval) dengan panduan penanganan unit ke pelanggan.
3. **Supabase Database**: Penyimpanan data klaim garansi yang cepat dan terstruktur (lengkap dengan skema SQL & fallback lokal).
4. **Dashboard Admin Modern**: Dilengkapi tabel antrean, filter status, pencarian, preview file media, mode terang/gelap, dan tombol **"⚡ Sekali Klik Approve"**.
5. **Perlindungan CAPTCHA**: Cloudflare Turnstile membantu mencegah pengiriman klaim dan percobaan login admin otomatis.
6. **Workflow Internal Admin**: Pelacakan tahapan klaim, pemeriksaan, pengiriman, dan penerimaan unit yang hanya ditampilkan kepada admin.
7. **Manajemen Produk / Perangkat**: Admin dapat mengelola kategori, model, dan status aktif produk dari dashboard.

---

## 📁 Struktur Folder & File Proyek

```
vancare-app/
├── config/
│   ├── googleDrive.js      # Integrasi Google Drive API & Service Account (Upload Foto/Video)
│   ├── mailer.js           # Integrasi Nodemailer Gmail SMTP (Email Konfirmasi & Approval)
│   └── supabase.js         # Koneksi Supabase Database (CRUD Klaim & Fallback Otomatis)
├── public/
│   ├── index.html          # Form Klaim Garansi untuk Pelanggan (Upload File, Validasi, Respon Cepat)
│   ├── admin.html          # Dashboard Admin VANCARE (Tabel Klaim, Preview Drive, 1-Click Approve)
│   └── uploads/            # Direktori penyimpanan file lokal (Fallback otomatis jika Drive offline)
├── .env                    # Variabel konfigurasi lingkungan aktif
├── .env.example            # Template konfigurasi variabel lingkungan
├── credentials.json        # File Kunci Service Account Google Cloud (Drive 400GB)
├── database.sql            # Skrip SQL untuk inisialisasi tabel di Supabase
├── package.json            # Daftar modul dependensi Express, Multer, Supabase, Nodemailer, dll.
├── server.js               # Main Express Server & REST API Endpoints
└── README.md               # Dokumentasi lengkap proyek
```

---

## 🚀 Cara Menjalankan Aplikasi

### 1. Install Dependencies
Buka terminal di direktori proyek `d:\vancare-app`, lalu jalankan:
```bash
npm install
```

### 2. Konfigurasi Lingkungan (`.env`)
Buka file `.env` dan sesuaikan parameter berikut:
```env
PORT=3000

# Supabase (Dapatkan dari https://supabase.com -> Project Settings -> API)
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Google Drive (ID Folder tujuan penyimpanan 400GB)
GOOGLE_APPLICATION_CREDENTIALS=credentials.json
GOOGLE_DRIVE_FOLDER_ID=your_shared_drive_folder_id

# Email Notifikasi Gmail (App Password 16 Digit)
EMAIL_USER=vancare.advan@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM_NAME="VANCARE Advan Customer Care"

# Cloudflare Turnstile CAPTCHA
TURNSTILE_SITE_KEY=your_turnstile_site_key
TURNSTILE_SECRET_KEY=your_turnstile_secret_key

# Kredensial Login Admin dan Teknisi
ADMIN_USERNAME=nama_pengguna_anda
ADMIN_PASSWORD=sandi_kuat_anda
# Kredensial akun teknisi (username harus berbeda dari admin)
TECHNICIAN_USERNAME=nama_teknisi
TECHNICIAN_PASSWORD=sandi_teknisi_yang_kuat
# Isi dengan nilai acak unik minimal 32 karakter
SESSION_SECRET=
ADMIN_DASHBOARD_PATH=/vancare-ops-portal-9c2f6d8a4b1e7c3d
```

> **Catatan:** Jika Supabase belum dikonfigurasi, aplikasi memakai penyimpanan lokal untuk pengujian. Jika Supabase sudah dikonfigurasi tetapi gagal menyimpan klaim, API mengembalikan error agar klaim tidak dilaporkan berhasil padahal belum tersimpan.
> Gunakan `SESSION_SECRET` acak minimal 32 karakter. Dashboard hanya disajikan setelah sesi token valid dan cookie HttpOnly tervalidasi. `ADMIN_DASHBOARD_PATH` dapat diganti dengan satu path khusus sepanjang 16-128 karakter; `/admin` dan `/admin.html` diarahkan ke halaman utama. Path khusus bukan pengganti autentikasi.
> Akun admin tetap dapat menyetujui/menolak klaim dan mengelola dashboard. Akun teknisi menggunakan `TECHNICIAN_USERNAME` dan `TECHNICIAN_PASSWORD`; akun ini hanya melihat media dan klaim yang sudah disetujui serta memperbarui tahapan/catatan teknisi.

### 3. Jalankan Server
```bash
npm start
```
Atau untuk mode pengembangan:
```bash
npm run dev
```

### 4. Buka di Browser
- **Formulir Klaim Pelanggan:https://advan-vancare.vercel.app/ **
- **Login Admin VANCARE:https://advan-vancare.vercel.app/login **

---

## 🛠️ Konfigurasi Modul Eksternal

### A. Google Drive API (Penyimpanan Foto/Video 400GB)
1. Buka [Google Cloud Console](https://console.cloud.google.com).
2. Aktifkan **Google Drive API**.
3. Buat **Service Account** di menu *IAM & Admin* > *Service Accounts*.
4. Buat kunci baru bertipe **JSON**, lalu simpan isinya ke file `credentials.json` di root folder.
5. Buka Google Drive (Folder / Shared Drive 400GB Anda), lalu bagikan (Share) folder tersebut ke email Service Account (misal: `xxx@xxx.iam.gserviceaccount.com`) dengan hak akses **Editor** / **Penyelenggara Konten**.
6. Salin ID folder dari URL browser ke variabel `GOOGLE_DRIVE_FOLDER_ID` di `.env`.

### B. Nodemailer (Gmail App Password)
1. Buka Akun Google Anda -> **Keamanan (Security)**.
2. Pastikan **Verifikasi 2 Langkah (2-Step Verification)** aktif.
3. Cari menu **Sandi Aplikasi (App Passwords)**.
4. Buat sandi baru untuk aplikasi (misal beri nama `VANCARE`), Anda akan mendapatkan kode 16 digit.
5. Masukkan email Anda ke `EMAIL_USER` dan kode 16 digit ke `EMAIL_PASS` di `.env`.

### C. Supabase Database
1. Buka [Supabase](https://supabase.com) dan buat proyek baru.
2. Buka menu **SQL Editor**, lalu jalankan query yang ada di file [database.sql](database.sql). Skrip membuat dan mengisi tabel master `device_models` dengan daftar perangkat awal. Untuk database yang sudah ada, pastikan migrasi `nama_md` dan `purchase_date` pada tabel `public.claims` ikut dijalankan agar nama MD dan tanggal pembelian dapat tersimpan.
3. Salin **Project URL** dan **Service Role Key** ke environment server (`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`). Endpoint admin mengakses tabel master lewat server dan RLS tidak memberi akses langsung kepada pengguna publik.

> **Riwayat klaim:** Kategori dan nama perangkat disalin sebagai teks ke data klaim. Tabel klaim tidak memiliki foreign key ke `device_models`, sehingga edit, nonaktifkan, atau hapus master produk tidak mengubah riwayat klaim yang sudah masuk.
> **Tanggal pembelian:** Migrasi menambahkan kolom `purchase_date` bertipe `DATE` pada tabel `public.claims` jika tabel tersebut ada. Klaim lama yang tanggalnya belum pernah tersimpan akan tetap kosong; kolom baru hanya memungkinkan data tanggal tersimpan untuk pengajuan yang masuk setelah migrasi.

### D. Cloudflare Turnstile CAPTCHA
1. Buat widget Turnstile di [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Atur hostname yang digunakan aplikasi, lalu salin **Site Key** dan **Secret Key**.
3. Simpan keduanya sebagai `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` di `.env` atau environment variables deployment.
4. CAPTCHA digunakan pada pengajuan klaim pelanggan dan login admin.

---

## ⚡ Fitur Utama

- **Validasi Lengkap & Upload Drag-and-Drop:** Pelanggan dapat mengunggah foto maupun rekaman video kendala hingga 200MB.
- **Perlindungan CAPTCHA:** Cloudflare Turnstile memverifikasi pengajuan klaim dan login admin.
- **Generate Tiket Unik Otomatis:** Format standar `VC-YYYYMMDD-XXXX`.
- **Sekali Klik Approve (One-Click Approval):** Admin cukup menekan 1 tombol untuk menyetujui klaim, otomatis mengupdate status di database dan mengirimkan email instruksi pengiriman/servis ke pelanggan.
- **Preview Media Drive:** Link langsung ke file di Google Drive untuk mempermudah pengecekan teknisi.
- **Mode Terang dan Gelap:** Admin dapat memilih tema dashboard; pilihan tema disimpan di browser.
- **Workflow Internal Admin:** Admin dapat melacak klaim melalui tahap **Klaim Masuk**, **Dalam Pemeriksaan Teknisi**, **Masuk Pengiriman**, dan **Diterima User**, serta mengisi catatan pemeriksaan dan nomor resi.
- **Manajemen Produk / Perangkat:** Tab **Kelola Produk / Perangkat** mendukung tambah, edit, pencarian/filter kategori, aktif/nonaktif, dan hapus. Kategori menyediakan pilihan **Smartphone, Laptop, PC AIO, Mini PC, Tablet**, serta opsi tulis sendiri. Form klaim mengambil kategori dan model yang memiliki perangkat aktif dari API.
- **Kontrol Workflow:** Workflow hanya dapat diubah setelah klaim disetujui. Setelah unit masuk tahap pengiriman, status tidak dapat dikembalikan ke tahap sebelumnya.
- **Privasi Informasi Internal:** Catatan teknisi dan nomor resi hanya tersedia di dashboard admin. Perubahan workflow internal tidak mengirim email atau WhatsApp otomatis kepada pelanggan. Data workflow juga disertakan dalam ekspor CSV admin.
