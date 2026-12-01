# 📊 Diagram Aliran Data (DFD) — TemuBarang

Sistem Informasi Barang Hilang dan Barang Temuan Berbasis AI & Geolokasi
Kecamatan Sambikerep, Surabaya

---

## 1. Kesimpulan: DFD sampai level berapa?

> **Rekomendasi: DFD Level 0 → Level 2 (3 tingkat).**
> **Level 3 tidak diperlukan.**

Alasannya, dengan acuan Complexity Index (DeMarco) dan struktur nyata kode:

| Level | Isi | Kebutuhan | Alasan |
|---|---|---|---|
| **Level 0** | Diagram Konteks — 1 proses ("Sistem TemuBarang") | **Wajib** | Meny communicates batas sistem: apa yang keluar-masuk dari organisasi. Sering diminta terpisah dalamSidang/Ta. |
| **Level 1** | 8 proses utama + 9 data store | **Wajib** | Ini "peta besar" alur bisnis. Semua use case pada `use-case-diagram.mmd` dipetakan ke sini. |
| **Level 2** | Pemecahan 4 proses kompleks | **Sangat disarankan** | 4 proses punya ≥ 3 sub-proses + banyak aturan bisnis, tidak terbaca di Level 1. |
| **Level 3** | Pemecahan sub-proses Level 2 | **Tidak perlu** | Sub-proses yang tersisa (mis. "Validasi & Moderasi") sudah berupa fungsi tunggal yang map-nya jelas ke controller/service. Menggambar Level 3 = memetakan baris kode, bukan memodelkan sistem. |

### Kenapa Level 2 sudah cukup?

DeMarco/maximum DFD level yang sehat biasanya **3–4 level**, dan level harus ditetapkan
berdasarkan **kompleksitas proses**, bukan karena "pokoknya bisa digambar". Di TemuBarang:

- **Proses simple** (1.0 Manajemen Akun, 5.0 Pencarian, 8.0 Notifikasi) → tidak dipecah.
  Pemecahan menjadi "Input / Validasi / Simpan" hanya mengulang kode, tidak menambah insight.
- **Proses kompleks** → dipecah di Level 2:

| Proses | Dipecah jadi | Alasan kompleksitas |
|---|---|---|
| **2.0 Pelaporan Barang** | 2.1 Validasi & Moderasi → 2.2 Penyimpanan Foto & Sanitasi → 2.3 Deteksi PII & Penyamaran → 2.4 Simpan & Notifikasi | Rantai 4 langkah dengan 2 branch (publik/buram) + 2QD fallback (kategori sensitif + hasil AI) |
| **4.0 Pencocokan AI** | 4.1 Kandidat → 4.2 Skor Teks → 4.3 Skor Foto (CV/CNN) → 4.4 Gabung & Label → 4.5 Cache & Notifikasi | 5 sub-proses, ada cache, ada override IMEI (skor = 100% tanpa AI), ada ambang 60 |
| **6.0 Klaim & Serah Terima** | 6.1 Pengajuan → 6.4 Tebus → 6.2 Verifikasi Admin → 6.3 Serah Terima | 2 jalur (klaim biasa vs tebus), aturan berlapis (≤3x ditolak, 1 laporan hilang = 1 klaim, IMEI wajib, barang harus sudah diterima) |
| **7.0 Masa Klaim & Tindak Lanjut** | 7.1 Pemantauan Deadline → 7.2 Peringatan/Kedaluwarsa/Eskalasi → 7.3 Berita Acara & Pelepasan | Non-deterministic (scheduler + on-read), side-effect hapus data sensitif, 3 tingkat notifikasi |

**Level 3 akan diptykan oleh** `4.1` (sudah menarik kandidat), `4.4` (sudah hitung satu baris
formula), dan `7.3` (sudah satu transaksi berita acara). Menarik further hanya jadi
"Activity Diagram" — pakai **Use Case / Activity Diagram** untuk detail itu, bukan DFD.

---

## 2. Daftar File

| File | Isi | Format |
|---|---|---|
| `dfd-level-0-context.mmd` | Diagram Konteks | Mermaid |
| `dfd-level-1.mmd` | DFD Level 1 — 8 proses, 9 data store | Mermaid |
| `dfd-level-2-2-pelaporan.mmd` | Level 2 untuk proses 2.0 | Mermaid |
| `dfd-level-2-4-pencocokan.mmd` | Level 2 untuk proses 4.0 | Mermaid |
| `dfd-level-2-6-klaim.mmd` | Level 2 untuk proses 6.0 | Mermaid |
| `dfd-level-2-7-masa-klaim.mmd` | Level 2 untuk proses 7.0 | Mermaid |
| `dfd-diagram.dio` | Semua level dalam 1 file Draw.io (6 tab) | Draw.io |
| `DFD_DOCUMENTATION.md` | Dokumen ini: notasi, kamus data, aturan balancing | Markdown |

> Konvensi repo: diagram diletakkan di root, format ganda (Mermaid + Draw.io) — sama seperti
> `use-case-diagram.mmd` / `.dio` dan `erd-diagram.mmd` / `.xml`.

---

## 3. Notasi yang Dipakai

| Simbol | Arti | Bentuk |
|---|---|---|
| `[ Kotak ]` | **External Entity** — pihak di luar batas sistem | Persegi hijau |
| `( Bulatan )` | **Process** — transformasi data | Rounded kotak biru |
| `[ Silinder ]` | **Data Store** — gudang data | Silinder kuning |
| `→` | **Data Flow** — aliran data | Garis berlabel |
| `-.->` | Aliran kontrol / trigger | Garis putus-putus |

Semua proses bernomor dekomposisi: **1.0 → 1.1, 1.2, …**; data store bernomor **D1…D9**
(merujuk pada tabel ERD).

---

## 4. Entitas Eksternal

| Entitas | Peran | Sumber di Kode |
|---|---|---|
| **WARGA** | Pelapor barang hilang/temuan, penemu, penglaim, pemilik barang | `users` role `user` |
| **PENGUNJUNG (Anonim)** | Melihat Papan Barang Temuan publik — **tanpa login** | `PublicBoardController` |
| **ADMIN KELURAHAN** | Verifikasi/tolak laporan, catat penerimaan + nomor seri, putuskan klaim, catat serah terima, berita acara | `users` role `admin_kelurahan` |
| **SUPER ADMIN** | Manajemen pengguna & role, eskalasi keterlambatan, statistik borough | `users` role `super_admin` |
| **SERVER EMAIL (SMTP)** | Email verifikasi akun, reset password, ringkasan notifikasi | `config/mail.php`, `Mail::raw` |
| **GOOGLE MAPS API** | Render peta lokasi barang, marker, geocode alamat | `resources/js/Components/GoogleMap.jsx` |

> **Mesin AI (Python + Tesseract + OpenCV/MobileNetV2)** sengaja **tidak** digambar sebagai
> entitas eksternal — prosesnya berjalan di server yang sama dengan aplikasi, jadi ia
> **internal** sistem dan tampil sebagai sub-proses di Level 2 (`2.3`, `4.3`).

---

## 5. Data Store & Pemetaan ke Tabel

| ID | Data Store | Tabel / Lokasi | Isi |
|---|---|---|---|
| **D1** | Data Pengguna | `users`, `sessions` | Akun, hash password, role, `region_id`, status verifikasi |
| **D2** | Data Laporan | `reports` | Laporan hilang & temuan, status, koordinat, ciri khusus, IMEI, deadline, flag privasi |
| **D3** | Data Klaim | `claims` | Klaim (pending/approved/rejected), bukti, verifier, serah terima, `is_redemption` |
| **D4** | Data Notifikasi | `notifications` | Judul, pesan, tipe, tautan, status read |
| **D5** | Cache Kecocokan | `match_results` | Skor foto & teks per pasangan laporan (id-min, id-max) |
| **D6** | Data Wilayah | `regions` | Kecamatan & 4 kelurahan, koordinat & batas peta |
| **D7** | Penyimpanan Foto | `storage/app/public/reports` + `storage/app/private` | Foto publik (buram bila sensitif) & foto ASLI privat |
| **D8** | Berita Acara | `report_followups` | Tindakan pelepasan, penerima, saksi, nomor dokumen, foto bukti |
| **D9** | Log & Audit | `storage/logs/laravel.log` + kolom timestamp | Jejak status, alasan penolakan, skor, error deteksi |

---

## 6. Kamus Data (Data Dictionary)

### 6.1 Level 0 — Aliran utama

| # | Dari | Ke | Data |
|---|---|---|---|
| F1 | WARGA | Sistem | Data registrasi, login, profil, data laporan, pengajuan klaim + bukti (ciri khusus, IMEI) |
| F2 | Sistem | WARGA | Token sesi, status verifikasi email, status laporan, hasil pencarian, hasil pencocokan, notifikasi |
| F3 | PENGUNJUNG | Sistem | Permintaan papan barang temuan (filter kategori / kelurahan / sisa hari) |
| F4 | Sistem | PENGUNJUNG | Daftar barang temuan aktif (tanpa ciri khusus, IMEI, atau GPS presisi) |
| F5 | ADMIN KELURAHAN | Sistem | Keputusan verifikasi/tolak, penerimaan barang + nomor seri, koreksi privasi foto, keputusan klaim, serah terima, berita acara |
| F6 | Sistem | ADMIN KELURAHAN | Antrean laporan wilayah, detail klaim + perbandingan IMEI, status masa klaim, rekomendasi tindak lanjut |
| F7 | SUPER ADMIN | Sistem | Penetapan role, hapus pengguna, penanganan eskalasi, permintaan statistik borough |
| F8 | Sistem | SUPER ADMIN | Statistik borough, notifikasi eskalasi, daftar seluruh laporan |
| F9 | Sistem | SERVER EMAIL | Tautan verifikasi email & reset password |
| F10 | SERVER EMAIL | Sistem | Status pengiriman email |
| F11 | Sistem | GOOGLE MAPS | Permintaan render peta & geocode |
| F12 | GOOGLE MAPS | Sistem | Data peta, marker, alamat ter-geocode |

### 6.2 Level 2 — Aliran kunci per proses

**2.0 Pelaporan Barang**
`Warga → 2.1` data laporan + foto · `2.1 → 2.2` data valid + berkas foto ·
`2.2 → D7` foto publik (EXIF/GPS dibuang) · `2.3 ⇄ D8x` deteksi PII ·
`2.3 → D7` foto buram + status privasi · `2.4 → D2` laporan status *pending* ·
`2.4 → 8.0` notifikasi "Laporan Baru Perlu Diverifikasi"

**4.0 Pencocokan AI**
`D2 → 4.1` pasangan *lost × found* berstatus *verified* ·
`4.1 → 4.2` pasangan kandidat · `4.1 → 4.3` pasangan + path foto ·
`4.2 → 4.4` skor teks + kriteria · `4.3 ⇄ AI` perbandingan foto ·
`D5 ⇄ 4.3` cache skor · `4.4 → 4.5` skor akhir = 50% teks + 50% foto (IMEI identik → 100%) ·
`4.5 → 8.0` notifikasi kecocokan (skor ≥ 60)

**6.0 Klaim & Serah Terima**
`Warga → 6.1` pengajuan klaim + bukti + laporan hilang yang dirujuk ·
`6.1 → D3` klaim *pending* · `Admin → 6.2` approve/reject + catatan ·
`6.2 → D2` status *matched* · `6.2 → D3` tolak otomatis klaim pesaing ·
`6.2 → 6.3` klaim disetujui & barang sudah diterima · `6.3 → D2` status *resolved* + `released_at`

**7.0 Masa Klaim & Tindak Lanjut**
`Scheduler + Baca Laporan → 7.1` pemeriksaan deadline · `7.1 → 7.2` laporan lewat masa klaim ·
`7.2 → D2` status *expired* · `7.2 → 8.0` peringatan H-5, kedaluwarsa, eskalasi ·
`Admin → 7.3` berita acara · `7.3 → D8` berita acara + foto bukti ·
`7.3 → D2` status *resolved*, `released_at` · `7.3 → D7` **hapus** foto privat, nomor seri, ciri khusus

---

## 7. Aturan Balancing (Keseimbangan antar Level)

DFD yang benar harus **balancing** — aliran data Level 1 harus tetap utuh di Level 2.

| Aturan | Status |
|---|---|
| Semua aliran F1–F12 pada Level 0 muncul kembali di Level 1 | ✅ |
| Aliran masuk/keluar 2.0 pada Level 1 (data+foto dari Warga, foto→D7, laporan→D2, notifikasi→8.0) ada di Level 2 | ✅ |
| Aliran masuk/keluar 4.0 pada Level 1 ada di Level 2 | ✅ |
| Aliran masuk/keluar 6.0 pada Level 1 ada di Level 2 | ✅ |
| Aliran masuk/keluar 7.0 pada Level 1 ada di Level 2 | ✅ |
| Tidak ada proses "black hole" (proses tanpa output) | ✅ |
| Tidak ada proses "miracle" (proses tanpa input) | ✅ |
| Tidak ada aliran masuk dari data store ke luar sistem | ✅ |

---

## 8. Keterkaitan dengan Diagram Lain

| Diagram | Isi | Hubungan |
|---|---|---|
| `use-case-diagram.mmd` | Use case per aktor | Use case dipetakan ke **proses** DFD |
| `erd-diagram.mmd` | Struktur tabel | Data store DFD dipetakan ke **tabel/folder** ERD |
| `dfd-level-*.mmd` | Aliran data | Menjawab **"data bergerak ke mana & diproses di mana"** |

Pemetaan use case → proses DFD Level 1:

| Proses DFD | Use Case terkait |
|---|---|
| 1.0 Manajemen Akun & Akses | Registrasi, Login, Logout, Lupa Password, Verifikasi Email, Kelola User, Lihat & Edit Profil |
| 2.0 Pelaporan Barang | Buat Laporan Hilang/Temuan, Edit, Hapus, Lihat Detail, Lihat Foto Asli, Filter Kata Kasar, Deteksi PII |
| 3.0 Verifikasi & Status Laporan | Verifikasi Laporan, Tolak Laporan, Catat Penerimaan, Samarkan/Buka Samaran Foto |
| 4.0 Pencocokan Berbasis AI | Pencocokan Otomatis, Notifikasi Match, Lihat Hasil Pencocokan |
| 5.0 Pencarian, Papan & Dashboard | Cari Barang, Lihat Rekomendasi, Papan Barang Temuan, Lihat Dashboard Admin/Statistik |
| 6.0 Klaim & Serah Terima | Klaim Barang, Klaim Tebus, Putuskan Klaim, Catat Serah Terima |
| 7.0 Masa Klaim & Tindak Lanjut | Hitung Masa Klaim, Notifikasi Expiry, Berita Acara Pelepasan |
| 8.0 Notifikasi | Lihat/Tandai Notifikasi, Tandai Semua Dibaca |

---

## 9. Status Laporan pada D2 (dirujuk di semua level)

```
pending ──verifikasi──> verified ──diklaim/disetujui──> matched ──serah terima──> resolved
   │                          │
   │                          ├──masa klaim habis──> expired ──berita acara──> resolved
   └──ditolak──> rejected                            │
                                                       └──tebus (sudah dilepas = tidak bisa)
```

Perubahan status ini adalah **isi dari aliran data** pada proses 3.0, 6.0, dan 7.0 —
bukan proses tersendiri, karena status adalah data, bukan transformasi data.

---

*Dokumen dibuat sebagai pelengkap `erd-diagram.mmd`, `use-case-diagram.mmd`, dan
`use-case-diagram.dio` pada repositori TemuBarang.*
