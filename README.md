# TugasKu — Aplikasi Daftar Tugas Kuliah

Aplikasi web sederhana untuk mencatat dan mengelola tugas kuliah beserta deadline-nya, dibuat dengan **TypeScript** dan **Vite**.
Tugas Pertemuan 6 mata kuliah *Pengembangan Aplikasi Web*.

**Mahasiswa:** M. Caesar Rayvha Ul Haque<br>
**NIM:** 1247050130 — S1 Teknik Informatika, Semester 5<br>
**Profil:** [Website portfolio][portfolio]

## Demo produksi dan repository

- [Live Demo — TugasKu][demo]
- [Repository GitHub — tugas-kuliah-app][repo]

## Bukti screenshot

![Tampilan TugasKu di desktop](screenshots/tampilan-desktop.png)

<p align="center">
  <img src="screenshots/tampilan-mode-gelap.png" alt="Tampilan mode gelap" width="64%">
  &nbsp;
  <img src="screenshots/tampilan-hp.png" alt="Tampilan di HP" width="30%">
</p>

## Fitur

- Menampilkan daftar tugas per tanggal deadline: **Terlambat**, **Hari ini**, **Besok**, lalu tanggal berikutnya.
- Menambahkan tugas lewat kolom "Tambah tugas baru" (judul, mata kuliah, deadline, prioritas, dan catatan).
- Mengedit tugas lewat dialog, dan menghapus tugas dengan tombol **Urungkan**.
- Mengubah status tugas antara `Belum Selesai` dan `Selesai` dengan mengklik lingkaran di kiri tugas.
- Memfilter tugas (Semua, Belum selesai, Selesai, per mata kuliah) dan mencari tugas berdasarkan kata kunci.
- Mengelompokkan daftar berdasarkan tanggal, prioritas, atau mata kuliah.
- Menampilkan progress jumlah tugas yang sudah selesai.
- Mode terang dan gelap, tampilan responsif (desktop dan HP).
- Data tersimpan di `localStorage` browser, jadi tidak perlu server atau database.

## Konsep yang diterapkan

**Git dan GitHub**

- Riwayat kode dicatat lewat commit dengan format Conventional Commits (`feat:`, `docs:`, `chore:`).
- Fitur dikerjakan di branch terpisah (`feature/filter-pencarian`, `feature/bersihkan-selesai`, `feature/redesign-ui`, `feature/desain-ulang`), lalu di-merge ke `main`.
- Merge conflict pada tagline header diselesaikan manual di commit `33e28c6`.
- Tiga fitur digabung melalui Pull Request (#1, #2, #3).
- `.gitignore` mencegah `node_modules/`, `dist/`, dan `.env` ikut ter-upload.

**npm dan Vite**

- `package.json` berisi npm scripts (`dev`, `build`, `preview`, `typecheck`) dan devDependencies `vite` serta `typescript`.
- Semantic versioning `MAJOR.MINOR.PATCH`: `^8.4.2` boleh naik ke `8.x.x` tetapi tidak ke `9.0.0`, sedangkan `~8.4.2` hanya `8.4.x`.
- `npm run build` menjalankan `tsc` (compiler/type checker), lalu Vite mentranspile TypeScript ke JavaScript dan membundelnya ke folder `dist/`.

**TypeScript**

- **Primitive types:** `string`, `number`, dan `boolean` pada interface `Task` dan di `main.ts`.
- **Array:** `Task[]`, `string[]`, `Array<[SortBy, string]>`.
- **Interface:** `Task`, `TaskStats`, `DeadlineInfo`, `TaskSection`, `AppConfig`.
- **Type alias dan union type:** `type TaskStatus = 'belum' | 'selesai'`, `type Priority = 'rendah' | 'sedang' | 'tinggi'`.
- **Generics:** `class LocalStore<T>`, `findById<T extends { id: string }>()`, `countBy<T, K>()`, `groupBy<T, K>()`.

**Environment variables**

- Konfigurasi dibaca dari `.env` lewat `import.meta.env` (lihat `src/config.ts`).
- Hanya variabel berawalan `VITE_` yang dikirim ke browser, jadi awalan itu hanya dipakai untuk nilai non-rahasia (`VITE_APP_NAME`, `VITE_APP_VERSION`).
- `.env` tidak di-commit; yang di-commit hanya `.env.example` sebagai contoh.

## Struktur folder

```
tugas-kuliah-app/
├── screenshots/            # gambar untuk README
├── src/
│   ├── main.ts             # logika tampilan & event (DOM)
│   ├── taskService.ts      # logika CRUD tugas
│   ├── sections.ts         # menyusun tugas per tanggal/prioritas/mata kuliah
│   ├── storage.ts          # penyimpanan generik LocalStore<T>, groupBy, countBy
│   ├── types.ts            # interface, type alias, union type
│   ├── config.ts           # membaca environment variables
│   ├── format.ts           # format tanggal, warna mata kuliah, escape HTML
│   ├── toast.ts            # notifikasi singkat + tombol urungkan
│   ├── vite-env.d.ts       # tipe untuk import.meta.env
│   └── style.css
├── index.html              # halaman utama (entry point Vite)
├── .env.example            # contoh konfigurasi
├── .gitignore
├── package.json
└── tsconfig.json
```

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env
npm run dev
```

Verifikasi tipe dan build produksi:

```bash
npm run typecheck
npm run build
```

<!--
  Daftar link. Untuk mengganti link portfolio, cukup ubah baris [portfolio] di bawah ini.
  Tulisan "Profil" di atas otomatis ikut memakai link yang baru.
-->
[portfolio]: https://portfolio-reyrayvha.vercel.app/
[demo]: https://tugas-kuliah-app-one.vercel.app/
[repo]: https://github.com/reyrayvha/tugas-kuliah-app
