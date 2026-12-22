import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Synchronous key/value store with the same shape as `localStorage`.
 * Values are cached in memory (hydrated once at boot) and written through to AsyncStorage.
 */
const cache = new Map<string, string>();
const PREFIX = "upliftxp";

export async function hydrateKV() {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    const pairs = await AsyncStorage.multiGet(keys);
    pairs.forEach(([k, v]) => {
      if (v != null) cache.set(k, v);
    });
  } catch {}
}

export const localStorage = {
  getItem(k: string): string | null {
    return cache.has(k) ? (cache.get(k) as string) : null;
  },
  setItem(k: string, v: any) {
    const s = String(v);
    cache.set(k, s);
    AsyncStorage.setItem(k, s).catch(() => {});
  },
  removeItem(k: string) {
    cache.delete(k);
    AsyncStorage.removeItem(k).catch(() => {});
  },
};
