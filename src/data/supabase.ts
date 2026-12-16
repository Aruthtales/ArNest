import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Klien Supabase membaca env publik. Bila env belum diisi (scaffold
// baru di-clone, CI tanpa secret), klien null dan aplikasi tetap
// build/jalan dengan state kosong yang jujur — bukan error.
// Nilai env diisi Zennn sendiri dari dashboard Supabase.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseTerkonfigurasi = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseTerkonfigurasi
  ? createClient(url as string, anonKey as string)
  : null;
