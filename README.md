# 🚀 Enterprise IAM Architecture with Keycloak & Next.js

Proyek ini adalah implementasi *Identity and Access Management* (IAM) kelas *Enterprise* menggunakan **Keycloak** sebagai tulang punggung autentikasi, yang dihubungkan dengan aplikasi *frontend* **Next.js**. 

Proyek ini mendemonstrasikan fitur-fitur tingkat lanjut seperti **User Federation (LDAP)**, **Identity Brokering (Google & Partner B2B)**, **Role-Based Access Control (RBAC)**, dan **Custom Token Validation**.

---

## 📚 Daftar Isi
1. [Persiapan Instalasi (Clone & Run)](#1-persiapan-instalasi)
2. [Panduan Konfigurasi Rahasia (.env)](#2-panduan-konfigurasi-rahasia-env)
   - [A. Mendapatkan App Password Gmail (SMTP)](#a-mendapatkan-app-password-gmail-smtp)
   - [B. Mendapatkan Client ID Google (SSO)](#b-mendapatkan-client-id-google-sso)
3. [Panduan User Federation & Sinkronisasi Atribut (LDAP)](#3-panduan-user-federation--sinkronisasi-atribut-ldap)
4. [Validasi JWT di Frontend (.env.local)](#4-validasi-jwt-di-frontend)
5. [Saran & Rekomendasi Production](#5-saran--rekomendasi-production)

---

## 1. Persiapan Instalasi

Jika Anda baru men-*clone* repositori ini, ikuti langkah berikut untuk menyalakan arsitektur ini:

1. Masuk ke folder server Keycloak:
   ```bash
   cd keycloak-server
   ```
2. Buat file `.env` dari *template* yang sudah disediakan:
   ```bash
   cp .env.example .env
   ```
3. Buka file `.env` dan isi nilai-nilainya berdasarkan panduan di **Bab 2** di bawah.
4. Jalankan arsitektur Docker:
   ```bash
   docker compose up -d
   ```
   *(Sistem akan otomatis meng-import `myrealm` dan `partner-realm` beserta seluruh konfigurasinya dari folder `keycloak-data`).*

5. Jalankan aplikasi Next.js (Light/Dark mode):
   ```bash
   cd ../simple-keycloak-next
   npm install
   npm run dev
   ```

---

## 2. Panduan Konfigurasi Rahasia (.env)

Karena alasan keamanan, rahasia seperti *password* dan *Client Secret* disensor dari file konfigurasi Git. Anda harus mengisinya secara manual di file `.env` (folder `keycloak-server`).

### A. Mendapatkan App Password Gmail (SMTP)
Agar fitur *Lupa/Reset Password* Keycloak berfungsi, sistem butuh mengirim email menggunakan akun Gmail Anda.
1. Buka akun Google Anda dan masuk ke **Manage your Google Account**.
2. Pilih menu **Security** (Keamanan).
3. Pastikan **2-Step Verification** (Verifikasi 2 Langkah) sudah **ON**.
4. Cari menu **App passwords** (Sandi Aplikasi).
5. Buat sandi baru (Pilih "Mail" dan "Mac/Windows").
6. Google akan memberikan 16 digit huruf (misal: `abcd efgh ijkl mnop`).
7. Buka `.env` Anda, lalu isi:
   ```env
   SMTP_USER=email.anda@gmail.com
   SMTP_PASSWORD=16_digit_app_password
   ```

### B. Mendapatkan Client ID Google (SSO)
Agar *user* bisa "Login with Google":
1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Buat *Project* baru.
3. Ke menu **APIs & Services** -> **OAuth consent screen**. Isi form dasar.
4. Ke menu **Credentials** -> Klik **Create Credentials** -> Pilih **OAuth client ID**.
5. Pilih **Web application**.
6. Di bagian **Authorized redirect URIs**, masukkan URL dari Keycloak Anda:
   `http://localhost:8080/realms/myrealm/broker/google/endpoint`
7. Simpan. Google akan memberikan **Client ID** dan **Client Secret**.
8. Masukkan kedua nilai tersebut ke file `.env` Anda.

### C. Konfigurasi Partner-Realm (B2B Token Exchange)
Untuk fitur *Login via Partner Realm*, Anda **TIDAK PERLU** meng-generate *Client Secret* baru karena konfigurasinya sudah dibekukan.
Cukup *copy-paste* nilai berikut ke dalam file `.env` Anda agar sinkron:
```env
PARTNER_CLIENT_SECRET=6nxItK6CGNEcwaJ1reFLy4QhsF5tLk0d
```

---

## 3. Panduan User Federation & Sinkronisasi Atribut (LDAP)

Sistem ini terhubung dengan *public test LDAP* (`ldap.forumsys.com`). Namun, data *user* dari LDAP **tidak ikut diekspor** di Git. Anda harus menarik ulang (Sinkronisasi) datanya.

### Alur Sinkronisasi LDAP:
1. Buka Keycloak Admin Console (`http://localhost:8080`).
2. Login menggunakan admin (Username: `admin`, Password: `admin`).
3. Pastikan Anda berada di **`myrealm`**.
4. Pergi ke menu **User federation** -> Klik koneksi `ldap`.
5. Di pojok kanan atas, klik **Action** -> **Sync all users**.
6. Semua pengguna ilmuwan (seperti `tesla`, `newton`, `gauss`) akan langsung tersedot ke *database* Keycloak.

### Konfigurasi Atribut Kustom (Mappers):
Proyek ini mendemonstrasikan cara menyedot atribut unik dari LDAP (seperti `sn` / nama belakang) dan mengubahnya menjadi *Custom Claim* di Token JWT.
- Jika Anda melihat pengaturan di tab **Mappers** pada koneksi LDAP, terdapat *mapper* bernama `scientis code`.
- Mapper ini menggunakan trik **"Always Read Value From LDAP: ON"** untuk membypass konflik *database* Keycloak.
- Data ini kemudian dipancarkan oleh *Client Scopes* ke dalam token JWT sebagai `kode_ilmuwan_rahasia`.

---

## 4. Validasi JWT di Frontend

Untuk memudahkan *development* dan testing di aplikasi **Next.js**, kami memberikan sedikit kelonggaran (*leeway*).
Bukannya mendownload JWKS dari Keycloak secara terus-menerus setiap kali validasi, *developer* dapat langsung menaruh konfigurasi *Client* di dalam `.env.local` aplikasi Next.js.

Di dalam *Backend Route API* Next.js (`/api/data/route.ts`), terdapat **Dummy JWT Parser** yang membedah *payload* Base64 token tersebut untuk memverifikasi kedaluwarsa dan RBAC (*Role-Based Access Control*) tanpa *overhead* kriptografi penuh di lingkungan lokal.

### 🔑 Daftar Akun Uji Coba (Default Test Users)
Sistem ini telah disuntikkan dengan akun bawaan agar Anda dapat langsung mengetes fitur otorisasi:
- **Super Admin (`myrealm`)**: Username: `admin` | Password: `password` (Mendapatkan *role* `super-admin`, akses penuh untuk CRUD).
- **Karyawan Eksternal (`partner-realm`)**: Username: `guest` | Password: `password` (Gunakan akun ini untuk mengetes tombol *Login via Partner*).
- **Karyawan LDAP (Forumsys)**: Username: `tesla` / `newton` | Password: `password` (Tersedia setelah Anda menekan tombol *Sync*, hanya memiliki akses *read-only*).

---

## 5. Saran & Rekomendasi Production

Jika Anda berencana membawa arsitektur ini ke tahap *Production* atau *Server Asli*, pertimbangkan poin-poin krusial berikut:

1. **Gunakan PostgreSQL (Persistent DB):** 
   Saat ini, `docker-compose.yml` menggunakan In-Memory DB (H2) bawaan Keycloak. Jika *container* dihapus, data berubah. Di production, wajib tambahkan *image* `postgres` ke dalam docker compose.
2. **Setup Nginx / Reverse Proxy:** 
   Keycloak di *production* mewajibkan HTTPS (SSL). Anda butuh Nginx untuk menangani sertifikat *Let's Encrypt* dan mem-proxy *traffic* ke port 8080.
3. **Pustaka Validasi JWT Asli:** 
   *Dummy JWT Parser* di Next.js saat ini harus diganti dengan pustaka seperti `jose` atau `jsonwebtoken` yang akan mengunduh Public Key (JWKS) asli Keycloak untuk memverifikasi *Signature* token secara matematis.
4. **Keamanan Next.js Client Secret:** 
   Jangan lupa mendaftarkan URL aplikasi Anda yang sebenarnya ke pengaturan *Valid redirect URIs* di Keycloak saat proyek sudah online (bukan lagi `localhost`).
