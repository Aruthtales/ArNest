import { KATEGORI_BAWAAN } from "@/domain/kategori-bawaan";
import type { Dompet, Kategori } from "@/domain/tipe";

// Identitas + pengenalan data bawaan lokal. Dompet/kategori bawaan
// dibuat otomatis saat aplikasi pertama dibuka di perangkat baru;
// mereka BUKAN data pengguna sampai pengguna menyentuhnya (mengisi
// saldo, mengganti nama, dst). Bug 19-12-2026: klaim login pertama
// di HP mengunggah dompet bawaan kosong (saldo_awal null, cap waktu
// sekarang) dan menimpa saldo server yang nyata. Modul ini jadi
// satu-satunya tempat mengenali "bawaan yang belum disentuh"
// supaya klaim dan penggabungan bisa memperlakukannya dengan benar.

const POLA_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(nilai: string): boolean {
  return POLA_UUID.test(nilai);
}

// UUID deterministik dari teks (gaya v5): id bawaan lokal seperti
// "dompet-tunai" selalu menjadi UUID yang sama di perangkat mana
// pun, jadi klaim data lokal ke akun tidak menduplikasi dompet/
// kategori bawaan saat perangkat kedua ikut login.
export function uuidDeterministik(teks: string): string {
  const bagian: string[] = [];
  for (let benih = 0; benih < 4; benih++) {
    let h1 = 0xdeadbeef ^ benih;
    let h2 = 0x41c6ce57 ^ benih;
    for (let i = 0; i < teks.length; i++) {
      const kode = teks.charCodeAt(i);
      h1 = Math.imul(h1 ^ kode, 2654435761);
      h2 = Math.imul(h2 ^ kode, 1597334677);
    }
    h1 =
      Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
      Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 =
      Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
      Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    bagian.push(
      (h2 >>> 0).toString(16).padStart(8, "0") +
        (h1 >>> 0).toString(16).padStart(8, "0"),
    );
  }
  const hex = bagian.join("").slice(0, 32).split("");
  hex[12] = "5"; // versi
  hex[16] = "8"; // varian
  const gabung = hex.join("");
  return `${gabung.slice(0, 8)}-${gabung.slice(8, 12)}-${gabung.slice(12, 16)}-${gabung.slice(16, 20)}-${gabung.slice(20)}`;
}

export function petakanId(id: string): string {
  return isUuid(id) ? id : uuidDeterministik(`arnest:${id}`);
}

export const DOMPET_BAWAAN: { idLokal: string; nama: string }[] = [
  { idLokal: "dompet-tunai", nama: "Tunai" },
  { idLokal: "dompet-dana", nama: "DANA" },
  { idLokal: "dompet-ovo", nama: "OVO" },
];

function idCocok(id: string, idLokal: string): boolean {
  return id === idLokal || id === petakanId(idLokal);
}

// Dompet bawaan yang belum pernah disentuh pengguna: id + nama
// persis bawaan, saldo awal masih null (belum diisi), dan tidak
// pernah tercap perubahan. Begitu pengguna mengisi saldo/mengubah
// apa pun, capPerubahan memberi diperbaruiPada dan dompet ini
// menjadi data nyata yang wajib selamat.
export function isDompetBawaanBelumDisentuh(dompet: Dompet): boolean {
  if (dompet.saldoAwal !== null || dompet.diperbaruiPada) return false;
  if (dompet.hitunganFisik) return false;
  return DOMPET_BAWAAN.some(
    (bawaan) => bawaan.nama === dompet.nama && idCocok(dompet.id, bawaan.idLokal),
  );
}

export function isKategoriBawaanBelumDisentuh(kategori: Kategori): boolean {
  if (kategori.diperbaruiPada) return false;
  return KATEGORI_BAWAAN.some(
    (bawaan, indeks) =>
      bawaan.nama === kategori.nama &&
      bawaan.jenis === kategori.jenis &&
      bawaan.warna === kategori.warna &&
      idCocok(kategori.id, `kategori-bawaan-${indeks + 1}`),
  );
}

export function namaSama(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
