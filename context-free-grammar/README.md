# Context Free Grammar — Website Edukasi

Website edukasi satu halaman tentang **Context Free Grammar (CFG)** dan **Pushdown Automata (PDA)** untuk mata kuliah **Teori Bahasa Formal dan Automata**.

Website ini statis: hanya HTML5, CSS3, dan Vanilla JavaScript. Tidak butuh backend, database, Node.js, npm, atau proses build. Semua font dan ikon disimpan di folder proyek, jadi website tetap tampil benar setelah dipublikasikan di GitHub Pages maupun saat dibuka tanpa internet.

## Isi Halaman

1. **Navigation Bar**: logo CFG, menu ke setiap bagian, hamburger menu di smartphone.
2. **Hero**: judul, deskripsi, tombol *Explore the Topic* dan *Learn the Concepts*, visual pohon derivasi `S → aSb`, `S → ab`.
3. **Introduction**: pendahuluan materi.
4. **Core Concepts**: tiga kartu (What / Why / How) beserta penjelasan lengkap bagian 1 dan 2.
5. **Production Rules**: rumus `A → α`, diagram perubahan simbol, dan lima tahap pembentukan bahasa.
6. **Examples**: derivasi interaktif langkah demi langkah untuk `ab`, `aabb`, `aaabbb`, `aaaabbbb`, serta bahasa `L = { aⁿbⁿ | n ≥ 1 }`.
7. **Machine Logic**: Pushdown Automata (5.1 dan 5.2), diagram komponen, dan **Stack Lab**:
   - mode **PUSH & POP** untuk mencoba stack secara langsung;
   - mode **Kenali aⁿbⁿ** yang mensimulasikan PDA membaca input langkah demi langkah (diterima/ditolak).
8. **Grammar Meets Automata**: hubungan CFG dan PDA dalam dua kolom dengan diagram penghubung.
9. **Applications**: lima kartu penerapan (7.1–7.5).
10. **Closing**: kesimpulan.
11. **Footer**: navigasi dan referensi.

## Struktur Folder

```
context-free-grammar/
├── index.html            Struktur halaman, seluruh teks materi, ilustrasi SVG
├── css/
│   └── style.css         Warna, tipografi, layout, animasi, responsive
├── js/
│   └── script.js         Navigasi mobile, smooth scroll, animasi scroll,
│                         derivasi interaktif, Stack Lab
├── assets/
│   ├── fonts/            Space Grotesk, Inter, JetBrains Mono (woff2) + lisensi OFL
│   ├── icons/
│   │   └── favicon.svg   Ikon tab browser
│   └── images/           Kosong (semua ilustrasi dibuat dengan SVG/CSS)
├── .nojekyll             Memberi tahu GitHub Pages agar tidak memproses situs dengan Jekyll
└── README.md
```

## Menjalankan Secara Lokal

Cara paling sederhana: buka file `index.html` dengan dobel klik, atau seret ke jendela browser.

Alternatif (opsional), jika ingin menjalankan lewat server lokal:

```bash
# dari dalam folder context-free-grammar
python -m http.server 8000
# lalu buka http://localhost:8000 di browser
```

## Mengunggah ke GitHub

**Cara 1: lewat situs GitHub (tanpa Git)**

1. Masuk ke [github.com](https://github.com) lalu klik **New repository**.
2. Isi nama repository, misalnya `context-free-grammar`, pilih **Public**, lalu klik **Create repository**.
3. Klik **uploading an existing file**.
4. Buka folder `context-free-grammar` di komputer, pilih **seluruh isinya** (index.html, folder css, js, assets, README.md, .nojekyll), lalu seret ke halaman upload.
   Pastikan `index.html` berada langsung di halaman utama repository, bukan di dalam subfolder.
5. Klik **Commit changes**.

> Catatan: file berawalan titik seperti `.nojekyll` kadang tersembunyi di File Explorer/Finder. File ini opsional; website tetap berjalan tanpanya.

**Cara 2: lewat Git**

```bash
cd context-free-grammar
git init
git add .
git commit -m "Website Context Free Grammar"
git branch -M main
git remote add origin https://github.com/USERNAME/context-free-grammar.git
git push -u origin main
```

Ganti `USERNAME` dengan nama akun GitHub Anda.

## Mempublikasikan dengan GitHub Pages

1. Buka repository di GitHub, lalu masuk ke **Settings → Pages**.
2. Pada **Build and deployment**, pilih **Source: Deploy from a branch**.
3. Pilih branch **main** dan folder **/ (root)**, lalu klik **Save**.
4. Tunggu sekitar 1–2 menit. Alamat website akan muncul di halaman tersebut, dengan format:
   `https://USERNAME.github.io/context-free-grammar/`

Setiap kali Anda mengunggah perubahan ke branch `main`, GitHub Pages akan memperbarui website secara otomatis.

## Mengedit Konten

- **Teks materi**: semua ada di `index.html`, dikelompokkan per bagian dengan komentar seperti `<!-- 5. PRODUCTION RULES SECTION -->`.
- **Referensi**: cari bagian `<div class="footer__refs" id="references">` di `index.html`. Tambahkan satu `<li>` untuk setiap sumber yang Anda gunakan. Contoh format ada di komentar HTML di bagian tersebut.
- **Warna**: ubah variabel di bagian atas `css/style.css` (`--indigo`, `--royal`, `--soft`, `--pale`, `--off`, `--text`).

## Fitur Aksesibilitas dan Responsif

- Semua tombol dan tautan bisa dipakai dengan mouse maupun keyboard (Tab, Enter, Spasi, tombol panah untuk tab Stack Lab, Esc untuk menutup menu).
- Tautan *Langsung ke materi* untuk pengguna keyboard dan pembaca layar.
- Animasi otomatis dikurangi jika pengguna mengaktifkan pengaturan *reduce motion* di perangkatnya.
- Layout menyesuaikan desktop, laptop, tablet, dan smartphone tanpa scroll horizontal.

## Lisensi Font

Font Space Grotesk, Inter, dan JetBrains Mono menggunakan SIL Open Font License 1.1. Salinan lisensi tersedia di `assets/fonts/`.
