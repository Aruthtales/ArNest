-- ArNest migrasi 000005: hitungan pecahan uang fisik per dompet.
-- Fitur "Hitung uang fisik" (20-12-2026): dompet tunai menyimpan
-- hitungan lembar per pecahan + kapan dihitung, supaya terlihat
-- uang fisiknya terdiri dari apa dan bisa dibandingkan dengan
-- saldo tercatat. Kolom JSONB di wallets (bukan tabel baru):
-- hitungan melekat pada dompetnya, RLS per pengguna yang sudah
-- ada di wallets berlaku apa adanya. Penanda baseline versi 5
-- ada di penanda-baseline.json. Aplikasi tetap aman sebelum
-- migrasi ini jalan: kolom ini dilepas dari kiriman dan entri
-- penuhnya menunggu di antrean (pola migrasi 000004).

alter table public.wallets
  add column hitungan_fisik jsonb;
