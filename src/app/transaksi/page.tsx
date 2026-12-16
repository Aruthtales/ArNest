import { DaftarTransaksi } from "@/features/transaksi";

export default function TransaksiPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Transaksi</h1>
      <DaftarTransaksi transaksi={[]} />
    </div>
  );
}
