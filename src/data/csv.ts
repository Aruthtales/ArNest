import { tanggalJakarta } from "@/domain/rekap";
import type { JenisTransaksi, KeadaanArNest } from "@/domain/tipe";
import { buatId } from "./keadaan-awal";
import { tambahTransaksi } from "./repository-lokal";

// Ekspor/impor CSV transaksi. Format ekspor adalah format impor:
// tanggal;jenis;nominal;dompet;kategori;keterangan
// Pemisah titik koma mengikuti kebiasaan spreadsheet Indonesia;
// impor juga menerima koma. Impor membuat dompet/kategori yang
// belum ada dari namanya (saldo awal dompet baru tetap belum
// diisi, bukan dikarang).

const KEPALA = "tanggal;jenis;nominal;dompet;kategori;keterangan";

function kutipCsv(nilai: string): string {
  return /[";\n,]/.test(nilai) ? `"${nilai.replace(/"/g, '""')}"` : nilai;
}

export function eksporTransaksiCsv(keadaan: KeadaanArNest): string {
  const namaDompet = new Map(keadaan.dompet.map((item) => [item.id, item.nama]));
  const namaKategori = new Map(
    keadaan.kategori.map((item) => [item.id, item.nama]),
  );
  const baris = [...keadaan.transaksi]
    .sort((a, b) => a.terjadiPada.getTime() - b.terjadiPada.getTime())
    .map((item) =>
      [
        tanggalJakarta(item.terjadiPada),
        item.jenis,
        String(item.nominal),
        kutipCsv(namaDompet.get(item.dompetId) ?? ""),
        kutipCsv(
          item.kategoriId ? (namaKategori.get(item.kategoriId) ?? "") : "",
        ),
        kutipCsv(item.keterangan),
      ].join(";"),
    );
  return [KEPALA, ...baris].join("\n") + "\n";
}

function pecahBarisCsv(baris: string, pemisah: string): string[] {
  const hasil: string[] = [];
  let sekarang = "";
  let dalamKutip = false;
  for (let i = 0; i < baris.length; i += 1) {
    const huruf = baris[i];
    if (dalamKutip) {
      if (huruf === '"' && baris[i + 1] === '"') {
        sekarang += '"';
        i += 1;
      } else if (huruf === '"') {
        dalamKutip = false;
      } else {
        sekarang += huruf;
      }
    } else if (huruf === '"') {
      dalamKutip = true;
    } else if (huruf === pemisah) {
      hasil.push(sekarang.trim());
      sekarang = "";
    } else {
      sekarang += huruf;
    }
  }
  hasil.push(sekarang.trim());
  return hasil;
}

const JENIS_VALID: JenisTransaksi[] = ["masuk", "keluar", "jajan"];

export interface HasilImpor {
  keadaan: KeadaanArNest;
  terimpor: number;
  dilewati: number;
}

export function imporTransaksiCsv(
  keadaanAwal: KeadaanArNest,
  teks: string,
): HasilImpor {
  let keadaan = keadaanAwal;
  let terimpor = 0;
  let dilewati = 0;
  const barisDaftar = teks.split(/\r?\n/).filter((baris) => baris.trim());
  for (const baris of barisDaftar) {
    if (baris.toLowerCase().startsWith("tanggal")) continue;
    const pemisah = baris.includes(";") ? ";" : ",";
    const [tanggal, jenisMentah, nominalMentah, namaDompet, namaKategori, keterangan] =
      pecahBarisCsv(baris, pemisah);
    const jenis = jenisMentah?.toLowerCase() as JenisTransaksi;
    const nominal = Number(String(nominalMentah ?? "").replace(/[^\d]/g, ""));
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(tanggal ?? "") ||
      !JENIS_VALID.includes(jenis) ||
      !Number.isInteger(nominal) ||
      nominal <= 0 ||
      !namaDompet
    ) {
      dilewati += 1;
      continue;
    }
    let dompet = keadaan.dompet.find(
      (item) => item.nama.toLowerCase() === namaDompet.toLowerCase(),
    );
    if (!dompet) {
      dompet = { id: buatId(), nama: namaDompet, saldoAwal: null };
      keadaan = { ...keadaan, dompet: [...keadaan.dompet, dompet] };
    }
    let kategoriId: string | null = null;
    if (namaKategori) {
      let kategori = keadaan.kategori.find(
        (item) =>
          item.nama.toLowerCase() === namaKategori.toLowerCase() &&
          item.jenis === jenis,
      );
      if (!kategori) {
        kategori = {
          id: buatId(),
          nama: namaKategori,
          jenis,
          warna: "#b89b5e",
        };
        keadaan = { ...keadaan, kategori: [...keadaan.kategori, kategori] };
      }
      kategoriId = kategori.id;
    }
    try {
      keadaan = tambahTransaksi(keadaan, {
        jenis,
        nominal,
        dompetId: dompet.id,
        kategoriId,
        keterangan: keterangan ?? "",
        // Tengah hari Jakarta supaya tanggalnya tidak bergeser.
        terjadiPada: new Date(`${tanggal}T12:00:00+07:00`),
      });
      terimpor += 1;
    } catch {
      dilewati += 1;
    }
  }
  return { keadaan, terimpor, dilewati };
}
