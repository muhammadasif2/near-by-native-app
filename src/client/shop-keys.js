'use client';

import { useSyncExternalStore } from 'react';

const STORAGE = 'nn_shop_keys';
const listeners = new Set();

const read = () => window.localStorage.getItem(STORAGE) ?? '[]';

function write(keys) {
  window.localStorage.setItem(STORAGE, JSON.stringify(keys));
  listeners.forEach((listener) => listener());
}

export function saveShopKey(key) {
  const keys = JSON.parse(read());
  if (!keys.includes(key)) write([...keys, key]);
}

export const forgetShopKey = (key) => write(JSON.parse(read()).filter((k) => k !== key));

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Shop keys saved in this browser. */
export function useShopKeys() {
  return JSON.parse(useSyncExternalStore(subscribe, read, () => '[]'));
}

/** The part after # never reaches the server or its logs. */
export const manageLink = (key) => `${window.location.origin}/my-shop#key=${key}`;
