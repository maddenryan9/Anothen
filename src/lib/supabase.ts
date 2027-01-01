import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

// Anothen's own Supabase project (Ryan's personal account). The URL and publishable key
// are public by design: Row Level Security protects the data. Env vars override them;
// set EXPO_PUBLIC_SUPABASE_URL to "off" to run in "on this device" mode with no accounts.
const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const url = envUrl === 'off' ? undefined : envUrl || 'https://xzrelpyikjtmmrbpcagg.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_dpZkA-GFpBaQe5qHAg08Rw_5lc2nJWa';

/** The public web app. Use this for links that get printed or posted, so a preview address never ends up on them. */
export const PUBLIC_URL = process.env.EXPO_PUBLIC_APP_URL ?? 'https://anothen-app.vercel.app';

/** Where the web app lives: email links and invite links open here. */
export function appUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  return PUBLIC_URL;
}

const isServer = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: isServer ? undefined : AsyncStorage,
          autoRefreshToken: true,
          persistSession: !isServer,
          detectSessionInUrl: Platform.OS === 'web',
        },
      })
    : null;

export const cloudEnabled = !!supabase;
