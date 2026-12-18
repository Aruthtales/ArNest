import { LocalNotifications } from "@capacitor/local-notifications";
import { hitungRekapHarian, tanggalKemarinJakarta } from "@/domain/rekap";
import type { KeadaanArNest } from "@/domain/tipe";
import { tampilRupiah } from "@/shared/format-rupiah";

// Notifikasi lokal rekap kemarin, dijadwalkan ulang setiap aplikasi
// dibuka / pengaturan berubah supaya isinya selalu dari data lokal
// terbaru. Jam mengikuti pengaturan (bawaan 06.00); perangkat di
// zona Asia/Jakarta memakai jam dinding yang sama.
const ID_NOTIFIKASI_REKAP = 1600;

export function teksRekapKemarin(keadaan: KeadaanArNest, sekarang: Date): string {
  const rekap = hitungRekapHarian(
    keadaan.transaksi,
    tanggalKemarinJakarta(sekarang),
  );
  const bagian: string[] = [];
  if (rekap.totalMasuk > 0) bagian.push(`masuk ${tampilRupiah(rekap.totalMasuk)}`);
  if (rekap.totalKeluar > 0) bagian.push(`keluar ${tampilRupiah(rekap.totalKeluar)}`);
  if (rekap.totalJajan > 0) bagian.push(`jajan ${tampilRupiah(rekap.totalJajan)}`);
  if (bagian.length === 0) return "Kemarin tidak ada transaksi tercatat.";
  return `Kemarin: ${bagian.join(", ")}.`;
}

export async function jadwalkanNotifikasiRekap(
  keadaan: KeadaanArNest,
): Promise<void> {
  const izin = await LocalNotifications.checkPermissions();
  if (izin.display !== "granted") {
    const hasil = await LocalNotifications.requestPermissions();
    if (hasil.display !== "granted") return;
  }
  const [jam, menit] = keadaan.pengaturan.jamNotifikasiRekap
    .split(":")
    .map(Number);
  await LocalNotifications.cancel({
    notifications: [{ id: ID_NOTIFIKASI_REKAP }],
  });
  await LocalNotifications.schedule({
    notifications: [
      {
        id: ID_NOTIFIKASI_REKAP,
        title: "Rekap kemarin — ArNest",
        body: teksRekapKemarin(keadaan, new Date()),
        schedule: {
          on: { hour: jam || 6, minute: menit || 0 },
          repeats: true,
          allowWhileIdle: true,
        },
      },
    ],
  });
}
