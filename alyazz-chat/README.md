# ALYAZZ CHAT (tahap 1)
Chat Freely, Connect Easily.

## Sudah ditulis (belum diuji)
Daftar, login username/email, logout, ID ALY otomatis, cari pengguna, chat teks pribadi realtime,
status Terkirim/Dibaca, jumlah belum dibaca, RLS, tampilan HP dan komputer.

## Belum ada
Lupa password, "ingat saya" (sesi selalu diingat), media/stiker/GIF, balas/hapus/reaksi, online/mengetik,
kontak/blokir/privasi, profil, grup dan admin, notifikasi, voice/video call.

## Struktur
pages/ (UI dan API login), lib/ (klien Supabase), supabase/schema.sql (database dan RLS), styles/

## Konfigurasi
1. Database sudah dipasang di proyek AliyazChat1. Jangan jalankan schema.sql lagi di sana.
2. Authentication > Providers > Email: matikan "Confirm email". Atur password minimum 8.
3. Salin .env.example ke .env.local, isi dari Project Settings > API.
   Service role key jangan pernah diberi awalan NEXT_PUBLIC_.
4. `npm install` lalu `npm run dev`.
5. Online: deploy ke Vercel, isi environment variable yang sama, hubungkan domain di Settings > Domains,
   lalu set Site URL di Supabase Authentication.

Catatan: tanpa konfirmasi email, orang bisa mendaftar memakai email milik orang lain.
Sebelum dipakai publik, tambahkan verifikasi email dan pembatasan percobaan login.
Signaling dan TURN baru diperlukan saat fitur panggilan dibuat.

## Uji manual
Buat dua akun di dua browser, cari lewat ALY-ID, kirim pesan dua arah, cek status Dibaca,
lalu pastikan akun ketiga tidak melihat percakapan itu.
