# Competitive-Comparative Research (DomiBox)

| Status | Versi | Tanggal | Penulis | Dokumen Terkait |
| --- | --- | --- | --- | --- |
| PROPOSED | 1.0 | 2026-12-04 | leadbot/research-q002 | `docs/00-governance/open-questions.md` (Q-002)<br>`docs/00-governance/decision-log.md` (DEC-003, DEC-009)<br>`docs/01-product/prd/product-requirements-document.md` (§1.1, §5)<br>`docs/09-research/ux-pattern-benchmark.md` (§2)<br>`docs/09-research/problem-value-research.md` (Q-001, masih placeholder) |

> Tanggal akses seluruh URL dalam dokumen ini: **2026-12-04** (kecuali dinyatakan lain). Riset dibatasi pada dokumentasi resmi, halaman publik produk, dan halaman harga vendor. Tidak ada login/akun uji, tidak ada pembelian paket berbayar, tidak ada pengujian langsung terhadap layanan kompetitor, dan tidak ada kode proprietary yang disalin. Harga adalah snapshot per 2026-12-04 dan dapat berubah — periksa halaman harga vendor sebelum mengutip ke pihak luar.

---

## 1. Pertanyaan Riset (Q-002)

Q-002: *What are the verified source findings for Competitive-Comparative Research?*

Dokumen ini menggantikan placeholder v0.1 (14 Nov 2026) yang dibuat per DEC-003 — placeholder eksplisit daripada memfabrikasi riset — dengan matriks kompetitor bersumber, perbandingan harga, dan analisis diferensiasi untuk MVP DomiBox.

Ruang lingkup dokumen ini: lanskap kompetitor, matriks fitur, harga/positioning yang dapat diverifikasi, kekuatan/kelemahan tiap kompetitor, peluang diferensiasi, dan implikasi untuk MVP. Di luar lingkup: riset nilai masalah pengguna (Q-001, masih placeholder), pengujian performa/deliverability, dan ulasan keamanan mendalam tiap kompetitor.

---

## 2. Metodologi & Klasifikasi Bukti

### 2.1 Metode

| Metode | Deskripsi | Dipakai untuk |
| --- | --- | --- |
| **Studi dokumentasi resmi** | Membaca dokumentasi API dan dokumentasi pengguna yang dipublikasikan vendor | Model data, alur quick-create, expiry, kontrak token |
| **Observasi halaman publik** | Meninjau halaman publik tanpa login (landing page, halaman bantuan, halaman harga) | Positioning, harga, batasan paket |
| **Riset sekunder terverifikasi silang** | Membaca perbandingan independen yang mengutip halaman vendor, hanya dipakai bila ≥ 2 sumber independen cocok | Harga yang tidak tercantum di halaman harga vendor |
| **Penggunaan kembali riset internal** | `docs/09-research/ux-pattern-benchmark.md` (§2, diakses 2026-11-14) sebagai sumber primer pola UX dan model tiap produk | Fakta model/UX yang sudah terverifikasi di sana; tidak diduplikasi, dirujuk |

### 2.2 Klasifikasi bukti

| Label | Arti |
| --- | --- |
| **Terverifikasi** | Ada URL sumber primer (vendor) + tanggal akses 2026-12-04, atau dirujuk dari `ux-pattern-benchmark.md` yang sudah memverifikasi sumber primer pada 2026-11-14 |
| **Sekunder** | Dari perbandingan independen; dipakai hanya bila ≥ 2 sumber independen cocok, dan ditandai sebagai sekunder |
| **Konflik** | Sumber-sumber yang kredibel tidak sepakat; kedua angka dicantumkan dan yang perlu dicek ditulis eksplisit |
| **Tidak Diketahui** | Tidak ada sumber; ditulis eksplisit beserta apa yang perlu dicek |

### 2.3 Keterbatasan riset

- **Tidak ada login/akun uji.** Fitur yang hanya terlihat setelah masuk dibaca dari dokumentasi, bukan dari pengujian langsung.
- **Tidak ada pembelian.** Harga paket berbayar dibaca dari halaman harga/terms vendor atau perbandingan sekunder; tidak ada transaksi yang dilakukan.
- **Harga adalah snapshot.** Vendor mengubah harga tanpa pemberitahuan; harga di dokumen ini berlaku per 2026-12-04.
- **Satu fetch gagal.** `https://relay.firefox.com/faq` gagal di-fetch pada 2026-12-04 (network error, bukan penolakan akses); fakta Firefox Relay di bawah ini bersandar pada `ux-pattern-benchmark.md` (§2.7) dan perbandingan sekunder November 2026.

---

## 3. Lanskap Kompetitor: Dua Paradigma

Mengikuti klasifikasi `ux-pattern-benchmark.md` §2, produk acuan terbagi ke dalam dua paradigma — dan DomiBox berdiri di antara keduanya:

- **Paradigma A — "Inbox disposable":** pengguna datang, mendapat satu alamat sekali pakai, membaca di tempat, lalu alamat dibuang. (1secmail, mail.tm, temp-mail.org, temp-mail.io, Guerrilla Mail)
- **Paradigma B — "Alias permanen":** pengguna memasang identitas email sekali, lalu membuat banyak alias yang *meneruskan* ke inbox sungguhan. (SimpleLogin, addy.io, Firefox Relay, DuckDuckGo Email Protection)

DomiBox (per PRD §1.2, DEC-005, DEC-007): mailbox **ditampilkan di tempat** seperti Paradigma A, tetapi dapat bersifat **permanen** seperti Paradigma B, di atas **domain sendiri** (`sintaksis.biz.id`), dengan **panel OTP** dan **Bot Telegram** — kombinasi yang tidak dimiliki satu pun dari 9 kompetitor di bawah ini (lihat §7).

---

## 4. Matriks Perbandingan

### 4.1 Matriks fitur

| Produk | Paradigma | Inbox internal | Alias permanen | Domain sendiri | Panel OTP khusus | Kirim/balas | API | Bot Telegram | Self-hostable | Open source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1secmail | A | Ya | Tidak | Ya (berbayar) | Tidak | Tidak | Ya (token; API key masih dalam pengembangan) | Tidak | Tidak | Tidak |
| mail.tm | A | Ya | Tidak | Tidak | Tidak | Tidak | Ya (gratis, tanpa key) | Tidak | Tidak | Tidak |
| temp-mail.org | A | Ya | Tidak | Ya (Premium) | Tidak | Tidak | Ya (via RapidAPI) | Ya | Tidak | Tidak |
| temp-mail.io | A | Ya | Tidak | Ya (Premium) | Tidak | Tidak | Ya (key wajib; API butuh Premium) | Tidak Diketahui | Tidak | Tidak |
| Guerrilla Mail | A | Ya | Tidak | Ya ($9,99/thn) | Tidak | **Ya** | Ya (JSON, gratis) | Tidak | Tidak | Tidak |
| SimpleLogin | B | Tidak (forward) | Ya | Ya (Premium) | Tidak | Ya (reverse alias) | Ya | Tidak | Ya | Ya |
| addy.io | B | Tidak (forward) | Ya | Ya (Lite+) | Tidak | Ya (Lite+) | Ya | Tidak | Ya | Ya (AGPL-3.0) |
| Firefox Relay | B | Tidak (forward) | Ya (mask) | Tidak (subdomain saja) | Tidak | Ya (Premium) | Tidak Diketahui | Tidak | Tidak | Ya (aplikasi) |
| DuckDuckGo EP | B | Tidak (forward) | Ya | Tidak | Tidak | Ya (sekunder) | Tidak | Tidak | Tidak | Tidak |
| **DomiBox (MVP)** | **A + B** | **Ya** | **Ya** | **Ya** | **Ya (≤ 3 dtk)** | **Tidak (N-GOAL-001)** | **Ya (OpenAPI 3.1)** | **Ya** | **Ya (VPS sendiri)** | **Tidak** |

### 4.2 Matriks masa berlaku & retensi

| Produk | Masa berlaku alamat | Retensi pesan | Bukti |
| --- | --- | --- | --- |
| 1secmail | `expire_at` dari server; nilai default **Tidak Diketahui** | Sekunder: umumnya terhapus setelah 24 jam | Benchmark §2.1; thegeeksclub.com/platforms/1secmail/ (Okt 2026) |
| mail.tm | Berlaku sampai dihapus pengguna | 7 hari | Vendor FAQ (mail.tm/en/faq) |
| temp-mail.org | Tidak Diketahui (alamat vs retensi pesan dibedakan di terms) | Gratis 1–2 jam; Premium 1 bulan | Terms vendor via perbandingan sekunder Okt–Nov 2026 |
| temp-mail.io | **Tidak Diketahui** | TTL di respons pembuatan, contoh 86400 dtk (24 jam) | Benchmark §2.3 |
| Guerrilla Mail | Alamat tidak kedaluwarsa; **pesan** dihapus setelah 60 menit | 60 menit; extend +1 jam, maks. 2 jam | Benchmark §2.4; vendor About/FAQ |
| SimpleLogin | Tidak kedaluwarsa (standar) | N/A (forward) | Benchmark §2.5 |
| addy.io | Tidak kedaluwarsa (standar) | N/A (forward) | Benchmark §2.6 |
| Firefox Relay | Tidak kedaluwarsa | N/A (forward) | Benchmark §2.7 |
| DuckDuckGo EP | Tidak kedaluwarsa selama akun aktif | N/A (forward; vendor tidak menyimpan pesan) | Vendor help pages via benchmark §2.8 |
| **DomiBox (MVP)** | TTL 10 mnt / 1 jam / 24 jam / 7 hari (MBX-001) atau permanen (MBX-003) | Auto-purge ≤ 5 mnt pasca-kedaluwarsa (OPS-001) | PRD §5.2, §5.7 |

### 4.3 Matriks harga (USD, snapshot 2026-12-04)

| Produk | Gratis | Paket berbayar termurah | Paket berbayar tertinggi (individu) | Sumber harga |
| --- | --- | --- | --- | --- |
| 1secmail | Ya (3 domain, 3 inbox, 3 pesan tersimpan) | Standard $4,99/bln | Diamond $45,98/thn; Pro API key $10/bln | **Sekunder** (thegeeksclub, Okt 2026) |
| mail.tm | Ya (tanpa batas paket) | — (tidak ada paket berbayar) | — | **Terverifikasi** (dok. API: gratis, tanpa tier berbayar) |
| temp-mail.org | Ya (domain gratis, pesan 1–2 jam) | Premium web $10/bln atau $60/thn | Premium web $60/thn | **Sekunder** (3+ sumber cocok, Okt–Nov 2026); harga aplikasi berbeda |
| temp-mail.io | Ya (receive-only, beriklan) | Premium $2,99/bln atau $29,90/thn | Premium $2,99/bln | **Terverifikasi** (blog vendor temp-mail.io, 2026) |
| Guerrilla Mail | Ya (tanpa paket berbayar) | Domain sendiri $9,99/thn | Domain sendiri $9,99/thn | **Terverifikasi** (vendor About/FAQ via benchmark §2.4) |
| SimpleLogin | Ya (10 alias, 1 mailbox) | Premium $36/thn atau $4/bln | Premium $36/thn | **Sekunder** (halaman harga vendor dibaca 1 Des 2026, via chronicle.fi + 3 sumber Nov 2026 cocok) |
| addy.io | Ya (alias standar tanpa batas, 10 alias shared-domain, 10 MB/bln) | Lite $1/bln ditagih tahunan ($12/thn) | Pro $3/bln tahunan ($36/thn) atau $4/bln | **Terverifikasi** (addy.io/pricing, diakses 2026-12-04) |
| Firefox Relay | Ya (5 mask — lihat Konflik §6.1) | Email protection $0,99/bln tahunan ($11,88/thn) atau $1,99/bln | Email + phone $3,99/bln tahunan (AS/Kanada) | **Sekunder** (Nov 2026, beberapa sumber cocok) |
| DuckDuckGo EP | Ya (tanpa batas alamat privat) | — (tidak ada paket berbayar) | — | **Sekunder** (tidak ada tier berbayar yang dilaporkan) |
| **DomiBox (MVP)** | N/A (single-owner, bukan layanan publik — N-GOAL-002) | N/A (biaya = VPS sendiri) | N/A | PRD §2.2 |

---

## 5. Profil Kompetitor

### 5.1 1secmail — Paradigma A

- **Sumber:** <https://github.com/1sec-mail/1secmail-api> (README API, diakses 2026-11-14 via benchmark §2.1); thegeeksclub.com/platforms/1secmail/ (Okt 2026).
- **Model:** API berbasis token. `POST /api/emails/{apiKey}` mengembalikan `email`, `domain`, `expire_at`, `created_at`, `id`, `email_token`. Varian `1sec-mail.com` meminta API key; API lawas `1secmail.com` tidak mewajibkan kunci (arsip 2024-12-23). **Terverifikasi** (benchmark).
- **Gratis:** 3 domain sendiri, 3 inbox record, 3 pesan tersimpan (sekunder). **Sekunder.**
- **Berbayar:** Standard $4,99/bln (5 domain, 30 inbox, 30 pesan tersimpan); Premium $9,99/bln (10 domain, 50 inbox, 50 pesan tersimpan); Pro API key $10/bln (unlimited request, fair use) — namun fitur API key **masih dalam pengembangan** menurut halaman vendor; Gold $35,99/thn; Diamond $45,98/thn; penyimpanan extended 100 MB, tanpa iklan. **Sekunder.**
- **Masa berlaku:** `expire_at` dikembalikan server sebagai ISO-8601; nilai default **Tidak Diketahui** dari sumber primer. Sekunder menyatakan alamat dan pesan umumnya terhapus setelah 24 jam. **Konflik ringan:** beberapa sumber sekunder menyebut inbox bertahan "menit" vs panduan "24 jam" — yang diverifikasi hanya field `expire_at` dari server.
- **Kelemahan vs DomiBox:** ketergantungan penuh pada API key (varian berbayar); tidak ada konsep alias/pengguna; tidak ada panel OTP; dua varian domain/produk (`1secmail.com` vs `1secmail.cc`) membingungkan; tidak ada domain sendiri gratis.

### 5.2 mail.tm — Paradigma A

- **Sumber:** <https://docs.mail.tm/api/accounts>, <https://docs.mail.tm/api/domains>, <https://mail.tm/en/faq/> (vendor, via benchmark §2.2 dan verifikasi 2026-12-04).
- **Model:** Akun/password + token bearer. `POST /accounts` membuat akun dengan `address` dan `password`; API tanpa kunci, mengikuti OpenAPI 3.1. **Terverifikasi.**
- **Gratis:** tanpa batas paket — dokumentasi API menyatakan akses gratis tanpa tier berbayar. **Terverifikasi.**
- **Masa berlaku:** mailbox berlaku sampai dihapus pengguna; pesan disimpan **7 hari** (vendor FAQ: "We store messages for 7 days only"). Password dibuat di browser dan **tidak dapat di-reset** — kehilangan password berarti kehilangan mailbox. **Terverifikasi.**
- **Fitur kunci:** satu mailbox per akun tanpa label/tag; tidak ada forwarding; tidak ada pengiriman email; kuota API 8 query/detik per IP. Webhook dilaporkan oleh sumber sekunder, **Tidak Diketahui** dari dokumentasi yang dibaca.
- **Kelemahan vs DomiBox:** tidak ada domain sendiri; lifetime alamat tidak eksplisit di dokumentasi; tidak ada panel OTP; tidak ada Bot Telegram; konten HTML mentah perlu disanitasi di sisi klien.

### 5.3 temp-mail.org — Paradigma A

- **Sumber:** Terms vendor via thegeeksclub.com/platforms/temp-mail-org/, specifiction.org/tools/temp-mail-org/, tmailor.com (Okt–Nov 2026, ketiganya cocok).
- **Model:** Alamat sekali pakai tanpa registrasi; layanan receive-only (tidak mengirim email); operator Privatix LTD. **Sekunder.**
- **Gratis:** domain gratis, receive-only, pesan disimpan **1–2 jam**, lampiran didukung dan dapat diunduh sebagai EML. **Sekunder.**
- **Berbayar:** Premium web **$10/bln** atau **$60/thn** (auto-renew, desktop web saja): hingga 10 mailbox simultan, premium domain, private address, penyimpanan pesan 1 bulan, 100 MB, tanpa iklan, dukungan prioritas. Harga aplikasi seluler **berbeda** ($7,99/bln atau $58,99/thn via in-app purchase) dan tidak berlaku lintas platform — **Konflik harga antar kanal**, dicatat bukan disamakan. **Sekunder.**
- **Fitur kunci:** API via RapidAPI; ekstensi Chrome/Firefox; aplikasi iOS/Android; **Bot Telegram resmi**. **Sekunder.**
- **Kelemahan vs DomiBox:** pesan di sistem gratis dapat dilihat oleh pengguna lain (terms) — tidak ada privasi per-sesi; retensi gratis 1–2 jam terlalu singkat untuk alur verifikasi yang tertunda; tidak ada panel OTP; tidak ada mailbox permanen; tidak ada domain sendiri di paket gratis.

### 5.4 temp-mail.io — Paradigma A

- **Sumber:** <https://docs.temp-mail.io/docs/getting-started> (via benchmark §2.3); <https://temp-mail.io/blog/temp-mail-mcp-server> (vendor, 2026).
- **Model:** API key wajib (`X-API-Key`); akun premium diperlukan untuk memakai API. **Terverifikasi** (benchmark).
- **Gratis:** alamat sekali pakai receive-only, beriklan; beberapa alamat simultan; forwarding pesan didukung. **Sekunder.**
- **Berbayar:** Premium **mulai $2,99/bln atau $29,90/thn** (vendor blog) — termurah di antara layanan disposable berbayar yang dicakup. Harga API terpisah: Free 1.000 request/bln, Basic $9/bln, Pro $29/bln (publicapis.io, Feb 2026 — **Sekunder, sudah berumur**). **Konflik ringan:** beberapa perbandingan menyebut $2,99/bln sebagai harga Premium, sementara harga API memakai skema berbeda — keduanya dicantumkan terpisah karena produknya berbeda (Premium pengguna vs API developer).
- **Masa berlaku:** `ttl` dalam detik pada respons pembuatan (contoh 86400 = 24 jam); apakah TTL dapat dipilih saat pembuatan **Tidak Diketahui**. **Terverifikasi** (benchmark).
- **Fitur kunci:** endpoint `GET /v1/messages/{id}/source` (berguna untuk debugging/ekstraksi kode); MCP server adalah fitur Premium. **Terverifikasi.**
- **Kelemahan vs DomiBox:** butuh akun berbayar + API key (hambatan tinggi untuk trial); tidak ada panel OTP; tidak ada mailbox permanen; tidak ada domain sendiri di paket gratis; ada kebingungan nama dengan temp-mail.org (produk berbeda).

### 5.5 Guerrilla Mail — Paradigma A

- **Sumber:** <https://www.guerrillamail.com/GuerrillaMailAPI.html> (dokumentasi API JSON v1.0, 19 Apr 2011), <https://www.guerrillamail.com/about> (via benchmark §2.4); iankim.net (Okt 2026).
- **Model:** Sesi berbasis cookie (`PHPSESSID`); tanpa akun pengguna; berjalan sejak 2006. **Terverifikasi** (benchmark).
- **Gratis:** tanpa paket berbayar; didanai iklan display. **Terverifikasi.**
- **Berbayar:** hanya layanan domain sendiri **$9,99/thn** (Bitcoin dan PayPal diterima). **Terverifikasi.**
- **Masa berlaku:** alamat **tidak kedaluwarsa**; **pesan dihapus setelah 60 menit**; fungsi `extend` menambah 1 jam, maksimum perpanjangan 2 jam; sesi idle kedaluwarsa ~18 menit. **Terverifikasi** (benchmark + vendor).
- **Fitur kunci:** satu-satunya kompetitor Paradigma A yang **dapat mengirim dan menerima email**; API JSON gratis; scramble toggle (hash username terlihat); sanitasi konten di server (JavaScript/iframe dibuang, gambar diblokir default). **Terverifikasi.**
- **Kelemahan vs DomiBox:** siapa pun yang tahu inbox ID dapat mengakses inbox (tanpa privasi per-sesi); tidak ada panel OTP; tidak ada mailbox permanen; tidak ada Bot Telegram; retensi 60 menit terlalu singkat untuk email verifikasi yang tertunda.

### 5.6 SimpleLogin — Paradigma B

- **Sumber:** <https://simplelogin.io/docs/getting-started/create-alias>, <https://simplelogin.io/docs/custom-domain/add-domain>, <https://github.com/simple-login/app/blob/master/docs/api.md> (via benchmark §2.5); halaman harga vendor dibaca 1 Des 2026 (via chronicle.fi + cyberpresso + sumguy, ketiganya cocok).
- **Model:** Alias email permanen yang meneruskan ke satu atau beberapa mailbox milik pengguna; produk Proton AG; open source dan dapat di-self-host. **Terverifikasi.**
- **Gratis:** 10 alias, 1 mailbox, reply dari alias, TOTP/WebAuthn, ekstensi browser, aplikasi iOS/Android. **Sekunder.**
- **Berbayar:** Premium **$36/thn atau $4/bln**: alias tanpa batas, domain sendiri tanpa batas, catch-all, 5 subdomain, 50 directory, mailbox tanpa batas, enkripsi PGP, plus fitur premium Proton Pass. Harga naik dari $30/thn menjadi $35,88/thn untuk pengguna baru pada Nov 2024. **Sekunder.**
- **Masa berlaku:** alias tidak kedaluwarsa otomatis (standar); penonaktifan manual. **Terverifikasi** (benchmark).
- **Fitur kunci:** quick-create dua mode (custom/random) + on-the-fly via subdomain dan directory; reverse alias (membalas dan memulai thread baru dari alias). **Terverifikasi.**
- **Kelemahan vs DomiBox:** forward-only — **tidak ada inbox di dalam produk**; tidak ada panel OTP; butuh DNS + domain sendiri untuk manfaat penuh; tidak ada Bot Telegram.

### 5.7 addy.io — Paradigma B

- **Sumber:** <https://addy.io/pricing/> (vendor, diakses 2026-12-04); <https://addy.io/help/creating-new-email-aliases> (via benchmark §2.6).
- **Model:** Alias permanen yang meneruskan ke satu atau lebih recipient; AGPL-3.0, dapat di-self-host (kode hosted sama dengan kode yang dapat diinstal sendiri); ekstensi browser dan API REST. **Terverifikasi.**
- **Gratis:** alias standar tanpa batas pada subdomain username, 10 alias shared-domain aktif, 1 recipient, 2 alias domain, bandwidth 10 MB/bln, enkripsi GPG/OpenPGP per recipient. **Terverifikasi.**
- **Berbayar:** Lite **$1/bln ditagih tahunan ($12/thn)**: 1 domain sendiri, 5 recipient, 5 username tambahan, 50 reply/hari, 100 MB/bln, blokir tracking pixel; Pro **$3/bln tahunan ($36/thn) atau $4/bln**: 20 domain sendiri, 30 recipient, alias shared-domain tanpa batas, 200 reply/hari, bandwidth tanpa batas; Duo $4,50/bln tahunan; Family $7,50/bln tahunan. **Terverifikasi.**
- **Masa berlaku:** alias tidak kedaluwarsa (standar); aktivasi/nonaktivasi manual. **Terverifikasi** (benchmark).
- **Fitur kunci:** catch-all per domain + **alias auto-create regex** (dengan halaman "Test Alias Auto Create Regex"); on-the-fly (alias tercipta saat email pertama masuk) atau in-advance; export CSV alias dan export data penuh. **Terverifikasi.**
- **Kelemahan vs DomiBox:** forward-only — **tidak ada inbox di dalam produk**; tidak ada panel OTP; tidak ada Bot Telegram; regex yang salah dapat diam-diam memblokir email masuk (fail-open vs fail-closed harus diputuskan eksplisit — relevan untuk DomiBox, lihat §7.3).

### 5.8 Firefox Relay — Paradigma B

- **Sumber:** <https://support.mozilla.org/en-US/kb/firefox-relay-what-email-mask>, <https://relay.firefox.com/faq> (via benchmark §2.7; fetch langsung FAQ **gagal** 2026-12-04, network error — lihat §2.3); perbandingan sekunder Nov 2026 (capyrate, stateofsurveillance, dontspamme).
- **Model:** "Email mask" = alamat forwarding yang menyembunyikan alamat asli; akun Mozilla wajib. **Terverifikasi** (benchmark).
- **Gratis:** jumlah mask gratis **Konflik** — halaman dukungan Mozilla dan sebagian besar perbandingan Nov 2026 menyebut **5 mask**; catatan rilis Firefox 150.0.1 dan dontspamme (diperiksa 19 Agu 2026) menyebut **50 mask**. FAQ vendor gagal di-fetch pada 2026-12-04 sehingga konflik ini **tidak dapat diselesaikan dalam riset ini** — yang perlu dicek: halaman `relay.firefox.com` saat ini.
- **Berbayar:** Email protection **$0,99/bln ditagih tahunan ($11,88/thn)** atau **$1,99/bln** bulanan: mask tanpa batas, subdomain `mozmail.com` sendiri, reply anonim, blokir email promosi. Email + phone protection **$3,99/bln tahunan** (AS/Kanada saja). Beberapa sumber lama menyebut $0,99/bln tanpa diskon tahunan dan $9,99/thn — tidak dipakai karena tidak cocok dengan mayoritas sumber Nov 2026. **Sekunder.**
- **Masa berlaku:** mask tidak kedaluwarsa otomatis. **Terverifikasi** (benchmark).
- **Fitur kunci:** browser menawarkan mask otomatis saat mendeteksi field email; kategori/filter sebagai pengontrol noise. **Terverifikasi.**
- **Kelemahan vs DomiBox:** tidak ada inbox; tidak ada panel OTP; tidak ada domain sendiri penuh (hanya subdomain Mozilla); ketergantungan browser Mozilla untuk quick-create terbaik; pembatalan Premium menghapus alias di atas batas gratis setelah masa tenggang (dilaporkan sekunder).

### 5.9 DuckDuckGo Email Protection — Paradigma B

- **Sumber:** <https://duckduckgo.com/email/faq>, <https://duckduckgo.com/duckduckgo-help-pages/email-protection/duck-addresses> (via benchmark §2.8); suped.com, merlin.computer (Nov 2026).
- **Model:** Dua jenis alamat — personal Duck Address (`<nama>@duck.com`, tetap) dan private Duck Addresses (dihasilkan otomatis, mis. `amaze-gem-spider@duck.com`). **Terverifikasi** (benchmark).
- **Gratis:** tanpa paket berbayar yang dilaporkan; alamat privat praktis tanpa batas (ada batas harian generasi untuk anti-abuse, menurut vendor). **Sekunder.**
- **Masa berlaku:** private Duck Addresses **tidak kedaluwarsa** selama akun aktif dan alamat tidak di-deactivate (halaman bantuan vendor "Do private Duck Addresses expire?"). **Terverifikasi** (benchmark).
- **Fitur kunci:** tracker stripping sebelum forward (termasuk laporan tracker per pesan); alamat privat dibuat otomatis saat dibutuhkan (quick-create paling frictionless di antara produk acuan); deactivate/reactivate per alamat. **Terverifikasi.**
- **Kelemahan vs DomiBox:** tidak ada inbox (bukan mailbox); tidak ada domain sendiri (semua `@duck.com`); tidak ada panel OTP; tidak ada dashboard web (kelola lewat browser/app DDG); tidak ada Bot Telegram.

---

## 6. Konflik & Yang Tidak Ditemukan

| # | Topik | Status | Yang perlu dicek |
| --- | --- | --- | --- |
| C-001 | Jumlah mask gratis Firefox Relay: 5 vs 50 | **Konflik** | Buka `relay.firefox.com` dan baca angka saat ini; fetch FAQ gagal 2026-12-04 |
| C-002 | Harga temp-mail.org: web $10/bln/$60/thn vs aplikasi $7,99/bln/$58,99/thn | **Konflik antar kanal** | Harga dibedakan per kanal (web vs in-app); keduanya dicantumkan terpisah, bukan disamakan |
| C-003 | Harga Premium temp-mail.io: $2,99/bln (pengguna) vs $9–$29/bln (API developer) | **Bukan konflik** | Dua produk berbeda (Premium pengguna vs API); keduanya dicantumkan terpisah |
| C-004 | Durasi default 1secmail: "menit" vs "24 jam" | **Konflik ringan** | Yang diverifikasi hanya field `expire_at` dari server; durasi default tidak dinyatakan vendor |
| U-001 | Harga 1secmail (Standard/Premium/Gold/Diamond, Pro API $10/bln) | **Sekunder** | Hanya dari perbandingan independen Okt 2026; halaman harga vendor tidak berhasil diverifikasi langsung |
| U-002 | Webhook mail.tm | **Tidak Diketahui** | Dilaporkan sumber sekunder; tidak ada di dokumentasi yang dibaca 2026-11-14 |
| U-003 | Harga API temp-mail.io (Basic $9/bln, Pro $29/bln) | **Sekunder, berumur** | Dari publicapis.io Feb 2026; perlu verifikasi ulang ke halaman API vendor |
| U-004 | Apakah TTL temp-mail.io dapat dipilih saat pembuatan | **Tidak Diketahui** | Dokumentasi hanya menunjukkan TTL di respons |
| U-005 | Harga SimpleLogin Premium ($36/thn) | **Sekunder** | Halaman harga vendor dibaca 1 Des 2026 oleh 3+ sumber independen yang cocok; tidak di-fetch langsung dalam riset ini |
| U-006 | Batas harian generasi alamat privat DuckDuckGo | **Tidak Diketahui** | Vendor menyebut ada batas harian anti-abuse tanpa angka |

Tidak ada pengujian langsung (deliverability, kecepatan inbox, tingkat pemblokiran domain) yang dilakukan dalam riset ini — klaim PRD §1.1 tentang pemblokiran domain massal (Cloudflare, AWS, Google, GitHub) adalah klaim PRD sendiri dan **tidak diverifikasi secara independen** di sini.

---

## 7. Analisis Diferensiasi DomiBox

### 7.1 Celah pasar: kombinasi yang tidak dimiliki siapa pun

Tidak ada satu pun dari 9 kompetitor yang menggabungkan **inbox internal + alias permanen + domain sendiri + panel OTP + Bot Telegram + self-hosted**. Benchmark §2.9 sudah menyimpulkan hal yang sama: "tidak ada satu pun produk acuan yang menggabungkan inbox internal + alias permanen + catch-all + OTP panel."

| Kombinasi | Yang memilikinya |
| --- | --- |
| Inbox internal + mailbox permanen | Hanya DomiBox (MVP, DEC-005) |
| Inbox internal + domain sendiri | 1secmail/temp-mail.org/temp-mail.io/Guerrilla Mail (berbayar) — tapi tanpa mailbox permanen |
| Alias permanen + domain sendiri + self-hostable | SimpleLogin, addy.io — tapi forward-only, tanpa inbox |
| Panel OTP khusus | Tidak ada kompetitor |
| Bot Telegram | temp-mail.org saja (di antara yang dicakup) — DomiBox juga (BOT-001/002) |
| Self-hosted + domain sendiri + inbox | Hanya DomiBox (SimpleLogin/addy.io self-hostable tapi forward-only) |

### 7.2 Ancaman kompetitif yang nyata

1. **addy.io dan SimpleLogin adalah pembanding arsitektur terdekat.** Keduanya open source dan dapat di-self-host; addy.io (AGPL-3.0) menjalankan kode yang sama dengan layanan hosted-nya. Jika pengguna hanya butuh alias permanen di domain sendiri, keduanya sudah menyelesaikan masalah tanpa perlu membangun DomiBox. Pembeda DomiBox terhadap keduanya adalah inbox internal + panel OTP + Bot Telegram — bukan aliasnya.
2. **Gratis yang kuat di Paradigma A.** mail.tm (gratis tanpa batas, API gratis, pesan 7 hari) dan Guerrilla Mail (gratis, kirim + terima) menetapkan ekspektasi "disposable = gratis". DomiBox bukan layanan publik (N-GOAL-002), jadi ia tidak bersaing harga dengan mereka — ia bersaing pada privasi dan kontrol (domain sendiri, isolasi per-sesi, auto-purge).
3. **Harga alias permanen sudah murah.** addy.io Lite $12/thn dan Firefox Relay $11,88/thn menetapkan harga referensi ~$12/thn untuk alias permanen. DomiBox tidak memungut biaya berlangganan; biaya yang dibandingkan pengguna adalah biaya VPS — positioning ini harus eksplisit di `value-proposition.md` (di luar lingkup dokumen ini).
4. **Pemblokiran domain publik adalah pembeda yang rapuh.** PRD §1.1 mengklaim domain publik kompetitor masuk blocklist. Klaim ini **tidak diverifikasi** dalam riset ini, dan pembeda ini melemah bila pengguna memakai domain premium/berbayar kompetitor. Pembeda yang lebih kokoh: privasi per-sesi (kompetitor Paradigma A umumnya memakai inbox publik) + retensi yang dikontrol pemilik.

### 7.3 Pola yang layak diadopsi (dari benchmark + riset ini)

| Pola | Sumber | Status di DomiBox |
| --- | --- | --- |
| Copy-first (alamat + OTP mudah disalin) | mail.tm, Guerrilla Mail, benchmark §2 | Sudah di FR (BOT-002, WEB-001) |
| Blokir gambar eksternal by default di viewer | Guerrilla Mail, benchmark §2.4 | Sudah di FR (WEB-002, SEC-007) |
| Deactivate/reactivate alih-alih hapus fisik | DuckDuckGo EP, benchmark §2.8 | **Belum ada di FR** — kandidat Fase 2 |
| Catch-all + auto-create regex (dengan halaman uji regex) | addy.io, benchmark §2.6 | **Belum ada di FR** — kandidat Fase 2; catatan: regex salah dapat memblokir diam-diam, jadi fail-open vs fail-closed harus diputuskan eksplisit |
| Kategori/filter pengontrol noise | Firefox Relay, benchmark §2.7 | **Belum ada di FR** — kandidat Fase 2 |
| Amplop error terstruktur + header rate-limit | temp-mail.io, benchmark §2.3 | Sudah di FR (error-catalogue, OpenAPI) |
| OTP dari subjek/body tanpa membuka email penuh | Kebutuhan DomiBox (GOAL-002) | Sudah di FR (OTP-001, target ≥ 95%) |

---

## 8. Implikasi untuk MVP

1. **Tidak ada perubahan FR yang diusulkan dari riset ini.** Seluruh pembeda inti DomiBox (inbox internal + permanen + domain sendiri + panel OTP + Bot Telegram) sudah tercakup di FR-001..FR-008 dan konsisten dengan DEC-005 (MVP dua-duanya) dan DEC-007 (hybrid: temporary anonim, permanen harus akun).
2. **Tiga pola di §7.3 dicatat sebagai kandidat Fase 2** (deactivate/reactivate, catch-all + auto-create regex, kategori/filter) — bukan perubahan MVP, dan memerlukan keputusan owner sebelum masuk backlog.
3. **Positioning harga:** DomiBox tidak bersaing pada harga berlangganan ($0–$60/thn di kompetitor) melainkan pada kontrol dan privasi dengan biaya VPS. Dokumen `value-proposition.md` perlu menyatakan ini eksplisit (tindak lanjut, bukan bagian riset ini).
4. **Risiko yang diperkuat riset ini:** RISK-004 (abuse/spam) — semua kompetitor gratis menghadapi abuse; Guerrilla Mail dan temp-mail.org mengandalkan iklan + batasan, mail.tm mengandalkan API key-less dengan kuota. RISK-005 (XSS via payload email) — Guerrilla Mail melakukan sanitasi di server; DomiBox sudah merencanakan sandboxed iframe (WEB-002). Tidak ada risiko baru yang ditambahkan dari riset ini.
5. **Q-001 tetap terbuka.** Riset ini tidak menjawab problem-value; derivasi BR/FR dari riset pengguna tetap bergantung pada Q-001.

---

## 9. Sumber

Tanggal akses: 2026-12-04, kecuali dinyatakan lain. Nomor merujuk pada penggunaan di Bab 5–6.

1. `docs/09-research/ux-pattern-benchmark.md` §2 (diakses 2026-11-14) — model, pola UX, dan sumber primer 8 produk: 1secmail, mail.tm, temp-mail.io, Guerrilla Mail, SimpleLogin, addy.io, Firefox Relay, DuckDuckGo EP.
2. `docs/01-product/prd/product-requirements-document.md` §1.1, §2, §5 (2026-11-14) — konteks masalah, kompetitor yang disebut PRD, GOAL-001..004, FR-001..FR-008.
3. <https://github.com/1sec-mail/1secmail-api> — README API 1secmail (via benchmark §2.1).
4. <https://mail.tm/en/faq/> — FAQ vendor mail.tm (retensi 7 hari, mailbox sampai dihapus, password tidak dapat di-reset).
5. <https://docs.mail.tm/api/accounts> — dokumentasi API mail.tm (via benchmark §2.2).
6. <https://addy.io/pricing/> — halaman harga vendor addy.io (diakses 2026-12-04).
7. <https://temp-mail.io/blog/temp-mail-mcp-server> — blog vendor temp-mail.io (Premium mulai $2,99/bln atau $29,90/thn; MCP fitur Premium).
8. <https://docs.temp-mail.io/docs/getting-started> — dokumentasi API temp-mail.io (via benchmark §2.3).
9. <https://www.guerrillamail.com/GuerrillaMailAPI.html> — dokumentasi API Guerrilla Mail (via benchmark §2.4).
10. <https://simplelogin.io/docs/getting-started/create-alias> — dokumentasi SimpleLogin (via benchmark §2.5).
11. <https://duckduckgo.com/email/faq> — FAQ DuckDuckGo Email Protection (via benchmark §2.8).
12. thegeeksclub.com/platforms/temp-mail-org/ — Temp-Mail.org 2026: harga Premium web $10/bln atau $60/thn, retensi gratis 1–2 jam, Premium 1 bulan (Okt–Nov 2026).
13. thegeeksclub.com/platforms/1secmail/ — 1SecMail 2026: retensi 24 jam, paket Standard $4,99/bln, Premium $9,99/bln, Pro API $10/bln (Okt 2026).
14. cyberpresso.com/reviews/simplelogin-review; sumguy.com/simplelogin-vs-anonaddy/; chronicle.fi/product/simplelogin — harga SimpleLogin Premium $36/thn atau $4/bln, halaman harga vendor dibaca 1 Des 2026.
15. capyrate.com/tools/firefox-relay; stateofsurveillance.org/guides/basic/email-alias-comparison/; dontspamme.app/vs/firefox-relay — harga Firefox Relay dan konflik mask gratis 5 vs 50 (Nov 2026; Agu 2026).
16. suped.com/learn/email-deliverability/what-is-duckduckgos-email-privacy-action-and-how-does-it-affect-email-marketing; merlin.computer/blog/throwaway-email-addresses-2026 — DuckDuckGo EP gratis, alamat privat tanpa kedaluwarsa (Nov 2026).
17. moemail.app/en/alternatives/mail-tm; robots.net — mail.tm: pesan 7 hari, mailbox sampai dihapus, API gratis tanpa key (Nov 2026).
18. adziq.com/blog/best-temporary-email-services/ — temp-mail.io Premium dari $2,99/bln; produk berbeda dari temp-mail.org (13 Nov 2026).
19. publicapis.io/blog/best-temp-email-api-1se2 — harga API temp-mail.io (Feb 2026, sudah berumur).
20. iankim.net/articles/lookup/inside-guerrillamail-com/ — Guerrilla Mail: retensi 60 menit, domain sendiri $9,99/thn (Okt 2026).

---

## 10. Riwayat Perubahan Dokumen

| Versi | Tanggal | Deskripsi Perubahan | Penanggung Jawab |
| :---: | :---: | :--- | :--- |
| `0.1` | 2026-11-14 | Placeholder eksplisit per DEC-003: sumber asli tidak ditemukan, celah bukti dicatat. | Orchestrator (bootstrap) |
| `1.0` | 2026-12-04 | Riset lengkap menggantikan placeholder: matriks 9 kompetitor (5 Paradigma A + 4 Paradigma B) dengan sumber dan label confidence, matriks harga USD snapshot 2026-12-04, analisis diferensiasi, implikasi MVP. Q-002 ditutup per DEC-009. | leadbot/research-q002 |
