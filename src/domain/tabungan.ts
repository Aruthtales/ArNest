import { isNominalValid } from "./uang";

// Validasi setor/tarik tabungan terkunci. Mengembalikan pesan
// kesalahan berbahasa jelas, atau null bila boleh. Aturan:
// - nominal integer rupiah positif;
// - setor tidak boleh melebihi saldo dompet dikurangi yang sudah
//   terkunci (uang yang sama tidak dikunci dua kali);
// - tarik tidak boleh melebihi yang terkunci di dompet itu;
// - dompet yang saldo awalnya belum diisi tidak bisa dikunci,
//   karena saldonya belum diketahui (bukan Rp0).
export function validasiAlokasiTabungan(input: {
  arah: "setor" | "tarik";
  nominal: number;
  saldoDompet: number | null;
  terkunciDompet: number;
}): string | null {
  if (!isNominalValid(input.nominal)) {
    return "Nominal harus bilangan bulat rupiah lebih dari 0.";
  }
  if (input.arah === "setor") {
    if (input.saldoDompet === null) {
      return "Saldo awal dompet ini belum diisi, jadi belum bisa dikunci. Isi saldo awalnya dulu.";
    }
    const bisaDikunci = input.saldoDompet - input.terkunciDompet;
    if (input.nominal > bisaDikunci) {
      return `Tidak bisa mengunci melebihi saldo bebas dompet ini (${Math.max(0, bisaDikunci)} rupiah).`;
    }
    return null;
  }
  if (input.nominal > input.terkunciDompet) {
    return `Tidak bisa menarik melebihi tabungan terkunci di dompet ini (${input.terkunciDompet} rupiah).`;
  }
  return null;
}
