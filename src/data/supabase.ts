import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Klien Supabase membaca env publik. Bila env belum diisi (proyek
// Supabase ArNest belum dibuat Zennn, CI tanpa secret), klien null
// dan aplikasi tetap build/jalan lokal-first penuh dengan label
// jujur belum sinkron — bukan error. Nilai env diisi Zennn sendiri
// dari dashboard Supabase; hanya URL + anon/publishable key yang
// boleh masuk client, service_role tidak pernah (docs/SECURITY.md).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseTerkonfigurasi = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseTerkonfigurasi
  ? createClient(url as string, anonKey as string, {
      auth: {
        // PKCE untuk OAuth Google; sesi persisten di perangkat
        // supaya aplikasi terbuka tanpa login ulang saat offline.
        // Callback ditangani eksplisit di /auth/callback.
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
