# Steel2 Todo

## Build Android APK debug dengan Capacitor

Android memakai adapter Supabase di WebView Capacitor; aplikasi Electron tetap memakai preload dan IPC yang sudah ada. Adapter Android hanya menerima `VITE_PROJECT_URL` dan `VITE_PUBLISHABLE_KEY`; jangan memasukkan service-role key atau secret ke file konfigurasi maupun APK. Operasi admin tetap melalui Edge Functions yang sudah ada di Supabase.

### Build lokal

1. Pastikan Node.js 22, Java 21, Android SDK, dan variabel `VITE_PROJECT_URL` serta `VITE_PUBLISHABLE_KEY` tersedia (di environment atau `.env` lokal).
2. Jalankan `npm ci`.
3. Generate aset web dan sinkronkan proyek Android:

   ```sh
   npm run android:sync
   ```

4. Jalankan `npm run android:debug`. APK debug dibuat di `android/app/build/outputs/apk/debug/app-debug.apk`.

### GitHub Actions

Workflow **Android debug APK** membangun APK pada push, pull request, atau permintaan manual dan mengunggahnya sebagai artifact `steel2-todo-debug-apk`. Tambahkan repository Actions Variables bernama `VITE_PROJECT_URL` dan `VITE_PUBLISHABLE_KEY` agar APK dapat terhubung ke project Supabase. Keduanya adalah konfigurasi publik aplikasi; jangan gunakan `service_role`, secret key, atau masukkan credential privileged ke Actions Variables/Secrets untuk build klien.

Di Supabase Auth, tambahkan `steel2todo://auth/reset-password` ke daftar redirect URL yang diizinkan. Alur ini membuka kembali aplikasi Android dan mendukung tautan reset password; Electron tetap memakai protokol desktop yang sudah terdaftar.

## Menambahkan shop pada todo

Jalankan `supabase\sql\add_shops.sql` melalui Supabase SQL Editor sebelum menggunakan fitur shop. Skrip ini membuat tabel `shops`, menambahkan relasi opsional `todos.shop_id`, dan mengatur akses baca untuk pengguna login serta akses tambah/edit untuk manager dan supervisor. Todo lama tetap tersimpan tanpa shop; todo baru harus memilih shop.

Setelah SQL berhasil dijalankan, buka kembali aplikasi. Manager dan supervisor dapat menambah atau mengedit shop dari menu **Shop**. Shop dapat dipilih saat membuat todo dan digunakan sebagai filter daftar todo.

## Membuat aplikasi portable Windows dengan PowerShell

Langkah berikut menyalin runtime Electron yang sudah terpasang dan file aplikasi ke folder `release\Steel2Todo`. Cara ini tidak membutuhkan `electron-builder` dan menghasilkan folder portable, bukan installer atau satu file `.exe` mandiri.

### Prasyarat

- Jalankan PowerShell dari komputer Windows.
- Dependency project sudah terpasang, termasuk `node_modules\electron\dist\electron.exe`.
- File `.env` tersedia di root project dan berisi `VITE_PROJECT_URL` serta `VITE_PUBLISHABLE_KEY`.
- Jangan masukkan `service_role` key atau secret Supabase ke `.env`.

### Build

Buka PowerShell, pindah ke root project, lalu jalankan seluruh blok berikut:

```powershell
Set-Location "D:\laragon\www\steel2_todo"
$ErrorActionPreference = "Stop"

if (!(Test-Path ".\node_modules\electron\dist\electron.exe")) {
  throw "Electron belum tersedia. Pastikan dependency project sudah terpasang."
}
if (!(Test-Path ".\.env")) {
  throw "File .env tidak ditemukan di root project."
}

$out = Join-Path (Get-Location) "release\Steel2Todo"
$app = Join-Path $out "resources\app"
$runtimeModules = Join-Path $app "node_modules"

New-Item -ItemType Directory -Force $runtimeModules | Out-Null
Copy-Item ".\node_modules\electron\dist\*" $out -Recurse -Force
Copy-Item ".\node_modules\*" $runtimeModules -Recurse -Force

$electronModule = Join-Path $runtimeModules "electron"
if (Test-Path $electronModule) {
  Remove-Item $electronModule -Recurse -Force
}

Copy-Item -Path @(
  ".\index.js",
  ".\preload.js",
  ".\renderer.js",
  ".\renderer.html",
  ".\styles.css",
  ".\package.json",
  ".\.env"
) -Destination $app -Force
Copy-Item ".\components" $app -Recurse -Force
Copy-Item (Join-Path $out "electron.exe") (Join-Path $out "Steel2Todo.exe")
```

### Menjalankan dan membagikan

- Jalankan `release\Steel2Todo\Steel2Todo.exe` untuk mencoba aplikasi.
- Bagikan seluruh folder `release\Steel2Todo`, bukan file `.exe` saja. Folder tersebut dapat dikompres menjadi ZIP.
- File `.env` diperlukan agar aplikasi terhubung ke Supabase. Pastikan hanya berisi URL project dan publishable key, bukan secret key.
