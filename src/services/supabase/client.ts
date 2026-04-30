import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { env } from "@/src/config/env";

import type { Database } from "./database.types";

type BasicStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

function getWebStorage() {
  return (globalThis as unknown as { localStorage?: BasicStorage }).localStorage ?? null;
}

const webStorageAdapter = {
  getItem: async (key: string) => getWebStorage()?.getItem(key) ?? null,
  setItem: async (key: string, value: string) => {
    getWebStorage()?.setItem(key, value);
  },
  removeItem: async (key: string) => {
    getWebStorage()?.removeItem(key);
  },
};

const secureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient<Database>(
  env.supabaseUrl,
  env.supabaseAnonKey,
  {
    auth: {
      storage: Platform.OS === "web" ? webStorageAdapter : secureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
