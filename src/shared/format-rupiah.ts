// Rupiah selalu format Indonesia tanpa desimal (docs/DESIGN.md).
const formatRupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function tampilRupiah(nominal: number): string {
  return formatRupiah.format(nominal);
}
