# Puasa Bedug

Buku Kegiatan Ramadan versi web untuk kuesioner pilot pengalaman Puasa Bedug saat masa kanak-kanak. Formulir memuat persetujuan dan enam bagian pertanyaan.

## Coba di komputer

Buka `index.html` langsung di browser. Untuk mencoba simpan draf dengan alamat lokal yang tetap, jalankan ini dari folder proyek:

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Buka [http://127.0.0.1:8765](http://127.0.0.1:8765). Selama `APPS_SCRIPT_URL` kosong, formulir berjalan dalam **mode demo lokal**. Kiriman demo terakhir disimpan di browser dan mendapat kode contoh seperti `HSE-01`. Draf tersimpan otomatis di browser yang sama sampai pengiriman berhasil.

## Hubungkan ke Google Sheets

1. Buat Google Sheet. Di URL-nya, salin ID di antara `/d/` dan `/edit`.
2. Di Sheet, buka **Ekstensi → Apps Script**. Ganti isi `Code.gs` dengan [skrip proyek](apps-script/Code.gs), isi `SPREADSHEET_ID` dengan ID tadi, lalu simpan.
3. Pilih **Deploy → New deployment → Web app**. Pada **Execute as**, pilih akunmu (**Me**). Pada **Who has access**, pilih **Anyone** supaya responden bisa mengirim tanpa masuk ke akun Google. Selesaikan permintaan izin Google, lalu salin URL yang berakhiran `/exec`. [Panduan Google Apps Script](https://developers.google.com/apps-script/guides/web)
4. Tempel URL ke `APPS_SCRIPT_URL` di [app.js](app.js). Jika skrip diubah setelah deploy, buka **Deploy → Manage deployments**, edit deployment yang sama, lalu pilih **New version**.
5. Sebelum membagikan formulir, coba dari situs HTTPS di jendela privat dengan Sheet uji. Pastikan muncul kode informan di halaman terima kasih dan satu baris baru di tab `Korpus_Puasa_Bedug`. Kirim contoh kedua untuk melihat nomor berikutnya. Apps Script membuat tab dan header saat menerima kiriman pertama. Respons JSON mengikuti pengalihan Google secara otomatis. [Panduan respons Apps Script](https://developers.google.com/apps-script/guides/content#redirects)

## Terbitkan situs

File yang perlu dipublikasikan hanya `index.html`, `styles.css`, dan `app.js`. Pilih salah satu:

- **Netlify Drop** — Tarik folder yang berisi ketiga file ke [Netlify Drop](https://app.netlify.com/drop). [Panduan Netlify](https://docs.netlify.com/start/quickstarts/netlify-drop-quickstart/)
- **GitHub Pages** — Masukkan ketiga file ke repositori. Di **Settings → Pages**, pilih **Deploy from a branch**, lalu branch yang berisi file dan folder **/(root)**. [Panduan GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- **Vercel** — Impor repositori yang berisi ketiga file, pilih preset **Other**, gunakan direktori root sebagai hasil publikasi, dan kosongkan perintah build. [Panduan Vercel](https://vercel.com/docs/builds/configure-a-build)

Bagikan tautan situs hanya kepada calon responden. Biarkan Google Sheet dalam mode terbatas. Kolom `Nama_Admin_Only` berisi nama asli; sembunyikan atau hapus kolom ini sebelum Sheet ditampilkan kepada dosen. Tag tematik berasal dari kata kunci dan membantu pembacaan awal. Baca kembali konteks cerita sebelum menjadikannya bahan analisis.
