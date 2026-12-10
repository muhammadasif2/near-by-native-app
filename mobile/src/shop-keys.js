import * as SecureStore from 'expo-secure-store';

// The key is the only proof of owning a shop, so it is kept in the phone's secure storage.
const STORE = 'nn_shop_keys';

export async function loadShopKeys() {
  try {
    return JSON.parse((await SecureStore.getItemAsync(STORE)) ?? '[]');
  } catch {
    return [];
  }
}

async function save(keys) {
  await SecureStore.setItemAsync(STORE, JSON.stringify(keys));
  return keys;
}

export const addShopKey = async (key) => save([...new Set([...(await loadShopKeys()), key])]);
export const removeShopKey = async (key) => save((await loadShopKeys()).filter((k) => k !== key));

/** Accepts a whole private link or the key alone. */
export const keyFrom = (text) => /(?:key=)?([A-Za-z0-9_-]{20,})\s*$/.exec(text.trim())?.[1] ?? null;
