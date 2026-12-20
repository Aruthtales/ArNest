import type {
  AlokasiTabungan,
  Dompet,
  Transaksi,
  TransferDompet,
} from "./tipe";

export function isNominalValid(nominal: number): boolean {
  return Number.isInteger(nominal) && nominal > 0;
}

export function hitungUangBebas(totalUang: number, tabungan: number): number {
  return totalUang - tabungan;
}

// Saldo dompet dihitung dari catatan, tidak disimpan dobel.
// Transfer menggeser saldo antar dompet tanpa mengubah total uang,
// dan alokasi tabungan tidak mengurangi saldo dompetnya.
export function hitungSaldoDompet(
  dompet: Dompet,
  transaksi: Transaksi[],
  transfer: TransferDompet[],
): number | null {
  if (dompet.saldoAwal === null) {
    return null;
  }
  let saldo = dompet.saldoAwal;
  for (const item of transaksi) {
    if (item.dompetId !== dompet.id) continue;
    saldo += item.jenis === "masuk" ? item.nominal : -item.nominal;
  }
  for (const item of transfer) {
    if (item.dompetTujuanId === dompet.id) saldo += item.nominal;
    if (item.dompetAsalId === dompet.id) saldo -= item.nominal;
  }
  return saldo;
}

// Bersih catatan satu dompet (transaksi + transfer) tanpa saldo
// awal: saldo akhir = saldoAwal + bersih. Dipakai penyamaan saldo
// dengan hitungan fisik.
export function hitungBersihCatatanDompet(
  dompetId: string,
  transaksi: Transaksi[],
  transfer: TransferDompet[],
): number {
  let bersih = 0;
  for (const item of transaksi) {
    if (item.dompetId !== dompetId) continue;
    bersih += item.jenis === "masuk" ? item.nominal : -item.nominal;
  }
  for (const item of transfer) {
    if (item.dompetTujuanId === dompetId) bersih += item.nominal;
    if (item.dompetAsalId === dompetId) bersih -= item.nominal;
  }
  return bersih;
}

// Tabungan terkunci satu dompet dari catatan setor/tariknya.
export function hitungTabunganDompet(
  dompetId: string,
  alokasi: AlokasiTabungan[],
): number {
  let terkunci = 0;
  for (const item of alokasi) {
    if (item.dompetId !== dompetId) continue;
    terkunci += item.arah === "setor" ? item.nominal : -item.nominal;
  }
  return terkunci;
}

export interface RingkasanKeuangan {
  totalUang: number;
  tabungan: number;
  uangBebas: number;
  // Dompet yang saldo awalnya belum diisi tidak ikut total; namanya
  // dikembalikan supaya UI bisa menampilkannya sebagai "belum diisi".
  dompetBelumDiisi: string[];
}

export function hitungRingkasanKeuangan(
  daftarDompet: Dompet[],
  transaksi: Transaksi[],
  transfer: TransferDompet[],
  alokasi: AlokasiTabungan[] = [],
): RingkasanKeuangan {
  let totalUang = 0;
  let tabungan = 0;
  const dompetBelumDiisi: string[] = [];
  for (const dompet of daftarDompet) {
    const saldo = hitungSaldoDompet(dompet, transaksi, transfer);
    if (saldo === null) {
      dompetBelumDiisi.push(dompet.nama);
      continue;
    }
    totalUang += saldo;
    tabungan += hitungTabunganDompet(dompet.id, alokasi);
  }
  return {
    totalUang,
    tabungan,
    uangBebas: hitungUangBebas(totalUang, tabungan),
    dompetBelumDiisi,
  };
}
