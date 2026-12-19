import { describe, expect, it } from "vitest";
import { petakanId } from "./bawaan-lokal";
import { buatKeadaanAwal } from "./keadaan-awal";
import type { BarisJarakJauh } from "./pemetaan-sinkron";
import { tambahTransaksi } from "./repository-lokal";
import { capPerubahan, siapkanIdUuid } from "./sinkronisasi";
import { jalankanSinkron, type KlienSinkron } from "./sinkron-supabase";

// Regresi bug 19-12-2026: login pertama di HP (perangkat baru,
// onboarding kosong) menimpa saldo_awal server menjadi null dan
// menggandakan OVO. Server palsu di memori meniru upsert/select
// PostgREST supaya urutan pull/push sungguhan yang diuji.

const T_SERVER = "2026-12-18T10:00:00.000Z";
const T_LOGIN = "2026-12-19T02:44:00.000Z";
const ID_OVO_SERVER = "11111111-2222-4333-8444-555555555555";
const ID_TEMPLATE = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

type Server = Map<string, Map<string, BarisJarakJauh>>;

function buatServerPenuh(): Server {
  const server: Server = new Map();
  const pasang = (tabel: string, baris: BarisJarakJauh) => {
    if (!server.has(tabel)) server.set(tabel, new Map());
    server.get(tabel)!.set(baris.id, { user_id: "pengguna-1", ...baris });
  };
  pasang("wallets", {
    id: petakanId("dompet-tunai"),
    nama: "Tunai",
    saldo_awal: 1700000,
    updated_at: T_SERVER,
    deleted_at: null,
  });
  pasang("wallets", {
    id: petakanId("dompet-dana"),
    nama: "DANA",
    saldo_awal: 0,
    updated_at: T_SERVER,
    deleted_at: null,
  });
  // OVO asli dibuat manual di web: id acak, bukan deterministik.
  pasang("wallets", {
    id: ID_OVO_SERVER,
    nama: "OVO",
    saldo_awal: null,
    updated_at: T_SERVER,
    deleted_at: null,
  });
  pasang("transactions", {
    id: "12345678-1234-4234-8234-123456789abc",
    wallet_id: petakanId("dompet-tunai"),
    category_id: null,
    jenis: "keluar",
    nominal: 3000,
    keterangan: "Angkot",
    terjadi_pada: T_SERVER,
    updated_at: T_SERVER,
    deleted_at: null,
  });
  pasang("savings_allocations", {
    id: "12345678-1234-4234-8234-123456789abd",
    wallet_id: petakanId("dompet-tunai"),
    arah: "kunci",
    nominal: 800000,
    terjadi_pada: T_SERVER,
    updated_at: T_SERVER,
    deleted_at: null,
  });
  pasang("templates", {
    id: ID_TEMPLATE,
    wallet_id: petakanId("dompet-tunai"),
    category_id: null,
    jenis: "keluar",
    nominal: 3000,
    keterangan: "Angkot",
    updated_at: T_SERVER,
    deleted_at: null,
  });
  pasang("profiles", {
    id: "pengguna-1",
    jam_notifikasi_rekap: "06:00:00",
    tanggal_pemasukan_berikutnya: null,
    batas_jajan_override: null,
    mode_tampilan: "gelap",
    updated_at: T_SERVER,
    deleted_at: null,
  });
  return server;
}

function klienDari(server: Server): KlienSinkron {
  return {
    from(tabel) {
      if (!server.has(tabel)) server.set(tabel, new Map());
      const barisTabel = server.get(tabel)!;
      return {
        upsert(baris) {
          for (const b of baris) {
            barisTabel.set(String(b.id), b as BarisJarakJauh);
          }
          return Promise.resolve({ error: null });
        },
        update(nilai) {
          return {
            eq: (_kolom: string, id: string) => {
              const ada = barisTabel.get(id);
              if (ada) Object.assign(ada, nilai);
              return Promise.resolve({ error: null });
            },
          };
        },
        select() {
          return {
            eq: () =>
              Promise.resolve({
                data: [...barisTabel.values()].map((b) => ({ ...b })),
                error: null,
              }),
          };
        },
      };
    },
  };
}

describe("login pertama perangkat baru", () => {
  it("bawaan kosong tidak menimpa server dan tidak menggandakan OVO", async () => {
    const server = buatServerPenuh();
    const keadaanBaru = siapkanIdUuid(buatKeadaanAwal());
    const hasil = await jalankanSinkron(
      klienDari(server),
      "pengguna-1",
      keadaanBaru,
      [],
      "gelap",
      null,
      { klaimPertamaPada: T_LOGIN },
    );

    const dompetServer = [...server.get("wallets")!.values()];
    expect(saldoPerNama(dompetServer)).toEqual({
      Tunai: 1700000,
      DANA: 0,
      OVO: null,
    });
    expect(dompetServer).toHaveLength(3);
    expect(hasil.keadaan.dompet).toHaveLength(3);
    expect(
      hasil.keadaan.dompet.find((d) => d.nama === "Tunai")?.saldoAwal,
    ).toBe(1700000);
    expect(hasil.keadaan.dompet.filter((d) => d.nama === "OVO")).toHaveLength(1);
    expect(hasil.keadaan.template).toHaveLength(1);
    expect(hasil.keadaan.alokasiTabungan).toHaveLength(1);
    expect(hasil.keadaan.transaksi).toHaveLength(1);
  });

  it("catatan nyata sebelum login selamat, terunggah sekali, saldo server utuh", async () => {
    const server = buatServerPenuh();
    const awal = siapkanIdUuid(buatKeadaanAwal());
    const ovoBawaan = awal.dompet.find((d) => d.nama === "OVO")!;
    const denganCatatan = tambahTransaksi(awal, {
      jenis: "jajan",
      nominal: 15000,
      dompetId: ovoBawaan.id,
      kategoriId: null,
      keterangan: "kopi sebelum login",
      terjadiPada: new Date(T_LOGIN),
    });
    const { keadaan, entri } = capPerubahan(
      awal,
      denganCatatan,
      "gelap",
      T_LOGIN,
    );
    const hasil = await jalankanSinkron(
      klienDari(server),
      "pengguna-1",
      keadaan,
      entri,
      "gelap",
      null,
      { klaimPertamaPada: T_LOGIN },
    );

    const transaksiServer = [...server.get("transactions")!.values()];
    expect(transaksiServer).toHaveLength(2);
    const kopi = transaksiServer.find(
      (t) => t.keterangan === "kopi sebelum login",
    )!;
    // Rujukan dialihkan ke OVO asli server, bukan OVO bawaan baru.
    expect(kopi.wallet_id).toBe(ID_OVO_SERVER);
    expect([...server.get("wallets")!.values()]).toHaveLength(3);
    expect(
      [...server.get("wallets")!.values()].find((d) => d.nama === "Tunai")
        ?.saldo_awal,
    ).toBe(1700000);
    expect(hasil.keadaan.transaksi).toHaveLength(2);
    expect(hasil.keadaan.dompet.filter((d) => d.nama === "OVO")).toHaveLength(1);
  });

  it("server kosong + catatan nyata lokal: terunggah termasuk dompet rujukan", async () => {
    const server: Server = new Map();
    const awal = siapkanIdUuid(buatKeadaanAwal());
    const tunai = awal.dompet.find((d) => d.nama === "Tunai")!;
    const denganCatatan = tambahTransaksi(awal, {
      jenis: "jajan",
      nominal: 10000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "jajan pertama",
      terjadiPada: new Date(T_LOGIN),
    });
    const { keadaan, entri } = capPerubahan(
      awal,
      denganCatatan,
      "gelap",
      T_LOGIN,
    );
    await jalankanSinkron(
      klienDari(server),
      "pengguna-1",
      keadaan,
      entri,
      "gelap",
      null,
      { klaimPertamaPada: T_LOGIN },
    );
    expect([...server.get("transactions")!.values()]).toHaveLength(1);
    const dompetServer = [...server.get("wallets")!.values()];
    expect(dompetServer.map((d) => d.nama)).toEqual(["Tunai"]);
  });
});

function saldoPerNama(
  dompet: BarisJarakJauh[],
): Record<string, unknown> {
  return Object.fromEntries(dompet.map((d) => [String(d.nama), d.saldo_awal]));
}
