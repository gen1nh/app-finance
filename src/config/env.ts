function requirePublicEnv(value: string | undefined, key: string) {
  if (!value) {
    throw new Error(`Variavel de ambiente ausente: ${key}`);
  }

  return value;
}

const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const env = {
  supabaseUrl: requirePublicEnv(
    process.env.EXPO_PUBLIC_SUPABASE_URL,
    "EXPO_PUBLIC_SUPABASE_URL"
  ),
  supabaseAnonKey: requirePublicEnv(
    supabaseKey,
    "EXPO_PUBLIC_SUPABASE_ANON_KEY"
  ),
  logoDevToken: process.env.EXPO_PUBLIC_LOGO_DEV_TOKEN?.trim() || null,
} as const;
