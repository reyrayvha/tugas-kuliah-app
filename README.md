<div align="center">

# ✅ TugasKu

**Catat tugas kuliah, pantau deadline, dan tandai yang sudah beres.**

[![Live demo](https://img.shields.io/badge/Live_demo-Vercel-000000?logo=vercel)][demo]
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Versi](https://img.shields.io/badge/versi-1.0.0-1d7a55)](package.json)

[Coba aplikasinya][demo] · [Portfolio saya][portfolio] · [Lihat Pull Request][pulls]

</div>

---

## Tentang proyek

TugasKu adalah aplikasi web untuk mengelola daftar tugas kuliah. Tugas otomatis tersusun menurut kedekatan deadline, sehingga yang terlambat dan yang jatuh tempo hari ini selalu tampil paling atas.

Proyek ini dibuat untuk **Tugas Pertemuan 6** mata kuliah *Pengembangan Aplikasi Web*, dengan fokus pada penggunaan Git, npm, TypeScript, Vite, dan environment variables.

| | |
|---|---|
| **Disusun oleh** | M. Caesar Rayvha Ul Haque |
| **NIM** | 1247050130 |
| **Program studi** | S1 Teknik Informatika, Semester 5 |
| **Portfolio** | [Kunjungi website portfolio][portfolio] |

## Tampilan

<table>
  <tr>
    <td width="68%"><img src="screenshots/tampilan-desktop.png" alt="TugasKu di desktop"></td>
    <td width="32%" rowspan="2"><img src="screenshots/tampilan-hp.png" alt="TugasKu di HP"></td>
  </tr>
  <tr>
    <td><img src="screenshots/tampilan-mode-gelap.png" alt="TugasKu mode gelap"></td>
  </tr>
  <tr>
    <td align="center"><sub>Desktop, mode terang dan gelap</sub></td>
    <td align="center"><sub>Layar HP</sub></td>
  </tr>
</table>

## Yang bisa dilakukan

| Kebutuhan | Cara di TugasKu |
|---|---|
| Melihat semua tugas | Daftar dikelompokkan: **Terlambat**, **Hari ini**, **Besok**, lalu tanggal berikutnya |
| Menambah tugas | Klik kolom *Tambah tugas baru*, isi judul, mata kuliah, deadline, prioritas, dan catatan |
| Menandai selesai | Klik lingkaran di kiri tugas; warnanya menunjukkan prioritas. Semua tugas selesai bisa dihapus sekaligus |
| Mengubah tugas | Tombol ikon pensil di tugas membuka dialog edit |
| Menghapus tugas | Tombol ikon tempat sampah di tugas; bisa dibatalkan lewat **Urungkan** |
| Fokus ke satu mata kuliah | Pilih mata kuliah di menu samping (di HP berupa tab yang bisa digeser) |
| Mencari tugas | Ketik kata kunci di kolom *Cari tugas* |
| Menyusun ulang daftar | *Kelompokkan* berdasarkan tanggal, prioritas, atau mata kuliah |

Data disimpan di `localStorage` browser, jadi aplikasi berjalan tanpa server atau database. Tersedia mode terang dan gelap.

## Teknologi

| Alat | Versi | Kegunaan di proyek ini |
|---|---|---|
| TypeScript | 7.0.2 | Bahasa utama, memeriksa tipe sebelum build |
| Vite | 8.4.2 | Server development dan bundler produksi |
| npm | bawaan Node.js 24 | Mengelola package dan menjalankan scripts |
| Git + GitHub | 2.56 | Riwayat kode, branch, Pull Request |
| Vercel | – | Hosting, deploy otomatis setiap push ke `main` |

Tanpa framework UI: seluruh tampilan dibangun langsung dengan DOM API.

## Arsitektur

```mermaid
flowchart LR
    html[index.html] --> main[main.ts<br/>tampilan & event]
    main --> service[taskService.ts<br/>CRUD tugas]
    main --> sections[sections.ts<br/>pengelompokan]
    main --> toast[toast.ts<br/>notifikasi + urungkan]
    main --> format[format.ts<br/>tanggal & warna]
    service --> store["storage.ts<br/>LocalStore&lt;T&gt;"]
    store --> ls[(localStorage)]
    config[config.ts] --> main
    env[(.env<br/>VITE_*)] --> config
```

Semua tipe data (`Task`, `TaskStatus`, `Priority`, dan lainnya) didefinisikan di `src/types.ts` dan dipakai bersama oleh modul-modul di atas.

## Penerapan materi Pertemuan 6

### Alur Git

Setiap fitur dikerjakan di branch sendiri, lalu digabung ke `main`. Merge pertama sengaja dibuat bentrok untuk berlatih menyelesaikan conflict, tiga berikutnya melalui Pull Request.

```mermaid
gitGraph
    commit id: "init Vite + TS"
    commit id: "tipe data"
    commit id: "env vars"
    commit id: "CRUD"
    branch filter-pencarian
    commit id: "filter & cari"
    checkout main
    commit id: "README"
    merge filter-pencarian id: "conflict selesai" type: HIGHLIGHT
    branch bersihkan-selesai
    commit id: "hapus yg selesai"
    checkout main
    merge bersihkan-selesai id: "PR #1"
    branch redesign-ui
    commit id: "urutan & grup"
    commit id: "mode gelap"
    commit id: "docs 1"
    checkout main
    merge redesign-ui id: "PR #2"
    branch desain-ulang
    commit id: "per tanggal"
    commit id: "desain to-do"
    commit id: "docs 2"
    checkout main
    merge desain-ulang id: "PR #3"
```

<sub>Nama branch di diagram disingkat; nama aslinya memakai awalan `feature/`.</sub>

### Peta ketentuan tugas

| Ketentuan | Di mana bisa dilihat |
|---|---|
| Minimal 5 commit | [Riwayat commit][commits] |
| Minimal 2 branch dan merge | [Daftar branch][branches], diagram di atas |
| Menyelesaikan merge conflict | Commit [`33e28c6`][conflict]: tagline header dari dua branch digabung manual |
| Push, pull, dan Pull Request | [PR #1, #2, #3][pulls] |
| `.gitignore` | [`.gitignore`](.gitignore): `node_modules/`, `dist/`, `.env` tidak ikut ter-upload |
| `package.json`, scripts, semantic versioning | [`package.json`](package.json): versi `1.0.0`, devDependencies `^7.0.2` dan `^8.4.2` |
| Primitive types | `string`, `number`, `boolean` di [`src/types.ts`](src/types.ts) dan [`src/main.ts`](src/main.ts) |
| Array | `Task[]`, `Array<[SortBy, string]>` |
| Interface | `Task`, `TaskStats`, `DeadlineInfo`, `TaskSection`, `AppConfig` |
| Type alias + union | `type TaskStatus = 'belum' \| 'selesai'` |
| Generics | `LocalStore<T>`, `findById<T>()`, `groupBy<T, K>()` di [`src/storage.ts`](src/storage.ts) |
| `.env` dan `.env.example` | [`.env.example`](.env.example) dan [`src/config.ts`](src/config.ts) |

### Dari TypeScript sampai siap online

```mermaid
flowchart LR
    ts[Kode .ts] -->|tsc: cek tipe| ok{Tipe benar?}
    ok -->|tidak| stop[Build dihentikan]
    ok -->|ya| tr[Vite transpile<br/>TS → JS]
    tr --> bd[Vite bundle<br/>+ minify]
    bd --> dist[(dist/)]
    dist --> vercel[Vercel]
```

`tsc` berperan sebagai **compiler / type checker**, Vite sebagai **transpiler** (membuang anotasi tipe) dan **bundler** (menggabungkan modul menjadi sedikit file di `dist/`).

## Menjalankan sendiri

Butuh Node.js 20.19+ atau 22.12+.

```bash
git clone https://github.com/reyrayvha/tugas-kuliah-app.git
cd tugas-kuliah-app
npm install
cp .env.example .env
npm run dev
```

| Script | Fungsi |
|---|---|
| `npm run dev` | Server development di `http://localhost:5173` |
| `npm run typecheck` | Hanya memeriksa tipe TypeScript |
| `npm run build` | Cek tipe, lalu bundle produksi ke `dist/` |
| `npm run preview` | Mencoba hasil build secara lokal |

### Environment variables

| Variabel | Contoh | Keterangan |
|---|---|---|
| `VITE_APP_NAME` | `TugasKu` | Nama di header aplikasi |
| `VITE_APP_VERSION` | `1.0.0` | Versi di header aplikasi |
| `VITE_STORAGE_KEY` | `tugasku.tasks` | Kunci penyimpanan di `localStorage` |
| `SECRET_API_KEY` | – | Contoh nilai rahasia: **tanpa** awalan `VITE_`, jadi tidak pernah dikirim ke browser |

Vite hanya meneruskan variabel berawalan `VITE_` ke kode browser, sehingga awalan itu hanya dipakai untuk nilai yang aman dilihat publik. File `.env` tidak di-commit; yang ada di repo hanya `.env.example`.

## Struktur folder

```
tugas-kuliah-app/
├── src/
│   ├── main.ts           # tampilan & event
│   ├── taskService.ts    # CRUD tugas
│   ├── sections.ts       # pengelompokan daftar
│   ├── storage.ts        # LocalStore<T> dan fungsi generik
│   ├── types.ts          # interface, type alias, union
│   ├── config.ts         # membaca environment variables
│   ├── format.ts         # format tanggal, warna, escape HTML
│   ├── toast.ts          # notifikasi + urungkan
│   ├── vite-env.d.ts     # tipe import.meta.env
│   └── style.css
├── screenshots/          # gambar untuk README
├── index.html
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

---

<div align="center">
<sub>Dibuat oleh M. Caesar Rayvha Ul Haque untuk Tugas Pertemuan 6 Pengembangan Aplikasi Web</sub>
</div>

<!--
  DAFTAR LINK
  Untuk mengganti link portfolio, ubah baris [portfolio] di bawah ini.
  Link "Portfolio saya" dan "Kunjungi website portfolio" di atas otomatis ikut berubah.
-->
[portfolio]: https://portfolio-reyrayvha.vercel.app/
[demo]: https://tugas-kuliah-app-one.vercel.app/
[repo]: https://github.com/reyrayvha/tugas-kuliah-app
[pulls]: https://github.com/reyrayvha/tugas-kuliah-app/pulls?q=is%3Apr
[commits]: https://github.com/reyrayvha/tugas-kuliah-app/commits/main
[branches]: https://github.com/reyrayvha/tugas-kuliah-app/branches/all
[conflict]: https://github.com/reyrayvha/tugas-kuliah-app/commit/33e28c6
