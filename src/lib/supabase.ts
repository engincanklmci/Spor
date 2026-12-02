import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_SUPABASE_URL = 'iron_journal_sb_url';
const STORAGE_SUPABASE_KEY = 'iron_journal_sb_key';

export function getStoredSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

  const storedUrl = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_SUPABASE_URL) || '' : '';
  const storedKey = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_SUPABASE_KEY) || '' : '';

  const finalUrl = envUrl && !envUrl.includes('your-project') ? envUrl : storedUrl;
  const finalKey = envKey && !envKey.includes('your-anon-key') ? envKey : storedKey;

  return {
    url: finalUrl.trim(),
    anonKey: finalKey.trim()
  };
}

export function saveStoredSupabaseConfig(url: string, anonKey: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_SUPABASE_URL, url.trim());
    localStorage.setItem(STORAGE_SUPABASE_KEY, anonKey.trim());
    reinitializeSupabase();
  }
}

export function clearStoredSupabaseConfig() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_SUPABASE_URL);
    localStorage.removeItem(STORAGE_SUPABASE_KEY);
    supabaseClientInstance = null;
  }
}

let supabaseClientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (supabaseClientInstance) return supabaseClientInstance;

  const { url, anonKey } = getStoredSupabaseConfig();
  if (url && anonKey && url.startsWith('http')) {
    try {
      supabaseClientInstance = createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      return supabaseClientInstance;
    } catch (err) {
      console.warn('Supabase client creation error:', err);
      return null;
    }
  }
  return null;
}

export function reinitializeSupabase(): SupabaseClient | null {
  supabaseClientInstance = null;
  return getSupabaseClient();
}

export async function testSupabaseConnection(url: string, anonKey: string): Promise<{ success: boolean; message: string }> {
  if (!url || !anonKey) {
    return { success: false, message: 'URL ve Anon Key boş bırakılamaz.' };
  }
  try {
    const testClient = createClient(url.trim(), anonKey.trim(), {
      auth: { persistSession: false }
    });
    const { error } = await testClient.auth.getSession();
    if (error) {
      return { success: false, message: `Bağlantı hatası: ${error.message}` };
    }
    return { success: true, message: 'Supabase bağlantısı ve Auth API başarılı!' };
  } catch (err: any) {
    return { success: false, message: `Bağlantı kurulamadı: ${err?.message || 'Bilinmeyen hata'}` };
  }
}

export const SUPABASE_SCHEMA_SQL = `-- IRON JOURNAL — Supabase PostgreSQL Schema
-- SQL Editor alanına yapıştırıp "Run" butonuna basın.

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.program_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  version_number INT NOT NULL,
  version_name TEXT NOT NULL,
  change_summary TEXT,
  is_active BOOLEAN DEFAULT true,
  days_data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  program_version_id TEXT,
  program_version_name TEXT,
  day_type TEXT NOT NULL,
  day_name TEXT NOT NULL,
  session_date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_seconds INT,
  status TEXT DEFAULT 'completed' NOT NULL,
  exercises_data JSONB NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  log_date DATE NOT NULL,
  sleep_hours NUMERIC,
  sleep_quality INT,
  energy_rating INT,
  stress_rating INT,
  muscle_soreness INT,
  nutrition_notes TEXT,
  recovery_notes TEXT,
  free_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT unique_user_log_date UNIQUE (user_id, log_date)
);

CREATE TABLE IF NOT EXISTS public.body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  measurement_date DATE NOT NULL,
  weight_kg NUMERIC NOT NULL,
  body_fat_pct NUMERIC,
  waist_cm NUMERIC,
  chest_cm NUMERIC,
  arm_cm NUMERIC,
  hips_cm NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT unique_user_measurement_date UNIQUE (user_id, measurement_date)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own profile" ON public.profiles;
CREATE POLICY "Users can manage own profile" ON public.profiles FOR ALL USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can manage own programs" ON public.program_versions;
CREATE POLICY "Users can manage own programs" ON public.program_versions FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own workouts" ON public.workout_sessions;
CREATE POLICY "Users can manage own workouts" ON public.workout_sessions FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own daily logs" ON public.daily_logs;
CREATE POLICY "Users can manage own daily logs" ON public.daily_logs FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own measurements" ON public.body_measurements;
CREATE POLICY "Users can manage own measurements" ON public.body_measurements FOR ALL USING (auth.uid() = user_id);
`;
