# TugasKu — Aplikasi Daftar Tugas Kuliah

Aplikasi web sederhana untuk mengelola daftar tugas kuliah, dibuat dengan **TypeScript** dan **Vite**.
Tugas Pertemuan 6 — mata kuliah *Pengembangan Aplikasi Web*.

## Fitur

- Menampilkan daftar tugas kuliah per tanggal deadline (Terlambat, Hari ini, Besok, dan seterusnya)
- Kelompokkan daftar berdasarkan tanggal, prioritas, atau mata kuliah
- Menambahkan tugas baru lewat kolom cepat "Tambah tugas baru" (judul, mata kuliah, deadline, prioritas, catatan)
- Mengedit tugas lewat dialog, menghapus tugas dengan tombol **Urungkan**
- Status tugas **Belum Selesai / Selesai** (klik lingkaran di kiri tugas; warnanya menandakan prioritas)
- Menu samping: Semua tugas, Belum selesai, Selesai, dan filter per mata kuliah
- Pencarian tugas dan progress jumlah tugas selesai
- Mode terang/gelap, tampilan responsif (desktop & HP), data tersimpan di `localStorage` browser

## Menjalankan di komputer sendiri

```bash
git clone <url-repo-ini>
cd tugas-kuliah-app
npm install
cp .env.example .env   # lalu sesuaikan nilainya
npm run dev            # server development di http://localhost:5173
npm run build          # type-check (tsc) + bundle produksi ke folder dist/
npm run preview        # mencoba hasil build
```

## Struktur proyek

```
├── index.html            # halaman utama (entry point Vite)
├── src/
│   ├── main.ts           # logika tampilan & event (DOM)
│   ├── taskService.ts    # logika CRUD tugas
│   ├── storage.ts        # penyimpanan generik LocalStore<T>, groupBy, countBy
│   ├── sections.ts       # menyusun tugas menjadi bagian (per tanggal/prioritas/mata kuliah)
│   ├── format.ts         # format tanggal, warna mata kuliah, escape HTML
│   ├── toast.ts          # notifikasi singkat + tombol urungkan
│   ├── types.ts          # interface, type alias, union type
│   ├── config.ts         # membaca environment variables
│   ├── vite-env.d.ts     # tipe untuk import.meta.env
│   └── style.css
├── .env.example          # contoh konfigurasi (di-commit)
├── .env                  # konfigurasi lokal (TIDAK di-commit)
├── .gitignore
├── package.json
└── tsconfig.json
```

## Penjelasan singkat

### Git & GitHub
Git mencatat riwayat perubahan kode lewat **commit**. Fitur baru dikerjakan di **branch** terpisah
(misalnya `feature/filter-pencarian` dan `feature/...`), lalu digabung ke `main` dengan **merge**.
Saat dua branch mengubah baris yang sama, terjadi **merge conflict** yang diselesaikan manual
(memilih/menggabungkan isi), lalu di-commit. Repo disimpan di GitHub dengan `git push`,
perubahan dari GitHub diambil dengan `git pull`, dan perubahan diusulkan lewat **Pull Request**.
File `.gitignore` mencegah `node_modules/`, `dist/`, dan `.env` ikut ter-upload.

### npm
npm mengelola package proyek lewat `package.json`:
- **dependencies**: package yang dibutuhkan saat aplikasi berjalan (proyek ini tidak memerlukannya).
- **devDependencies**: package yang hanya dipakai saat development/build — di sini `vite` dan `typescript`.
- **npm scripts**: perintah singkat seperti `npm run dev` dan `npm run build`.
- **Semantic versioning** `MAJOR.MINOR.PATCH`: `^8.4.2` berarti boleh update minor/patch (8.x.x) tetapi tidak ke 9.0.0;
  `~8.4.2` hanya patch (8.4.x). `package-lock.json` mengunci versi pasti agar instalasi sama di semua komputer.

### TypeScript
TypeScript menambahkan tipe statis pada JavaScript sehingga kesalahan terdeteksi sebelum aplikasi dijalankan. Contoh di kode:
- **Primitive types**: `string`, `number`, `boolean` pada interface `Task` dan variabel di `main.ts`.
- **Array**: `Task[]`, `string[]`, `Array<[Priority, string]>`.
- **Interface**: `Task`, `TaskStats`, `AppConfig`.
- **Type alias & union type**: `type TaskStatus = 'belum' | 'selesai'`, `type Priority = 'rendah' | 'sedang' | 'tinggi'`.
- **Generics**: `class LocalStore<T>` (dipakai untuk `Task[]`, `SortBy`, dan `Theme`), `findById<T extends { id: string }>()`, `countBy<T, K>()`, `groupBy<T, K>()`.

### Vite
Vite adalah build tool: saat development menyajikan file secara cepat dengan hot reload,
dan saat `npm run build` membundel serta meminifikasi kode ke folder `dist/` yang siap di-deploy.

### Compiler, transpiler, dan bundler
- **Compiler / type checker** — `tsc` memeriksa tipe seluruh kode TypeScript (`tsc && vite build`); build gagal jika ada error tipe.
- **Transpiler** — Vite (lewat esbuild/oxc) mengubah TypeScript menjadi JavaScript biasa yang dimengerti browser, dengan membuang anotasi tipe.
- **Bundler** — Vite (Rollup/Rolldown) menggabungkan banyak modul (`main.ts`, `taskService.ts`, CSS, dll) menjadi sedikit file yang optimal untuk produksi.

### Environment variables
Konfigurasi disimpan di `.env` dan dibaca lewat `import.meta.env` (lihat `src/config.ts`).
Hanya variabel berawalan `VITE_` yang dikirim ke browser, jadi yang dipakai hanya konfigurasi non-rahasia
(`VITE_APP_NAME`, `VITE_APP_VERSION`). File `.env` di-ignore Git; yang di-commit hanya `.env.example`
sebagai contoh. Password/API key tidak pernah diberi awalan `VITE_` dan tidak ditampilkan di website.

## Deploy ke Vercel

1. Import repo ini di [vercel.com/new](https://vercel.com/new) — Vercel otomatis mendeteksi Vite
   (build command `npm run build`, output `dist`).
2. (Opsional) Tambahkan environment variables `VITE_APP_NAME` dan `VITE_APP_VERSION` di
   *Project Settings → Environment Variables*. Jika tidak diisi, aplikasi memakai nilai default.
