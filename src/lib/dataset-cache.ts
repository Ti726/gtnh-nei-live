import { get, set, del } from "idb-keyval";

export type CachedDataset = {
  key: string;
  etag: string | null;
  data: ArrayBuffer;
  atlas: ArrayBuffer | null;
  savedAt: number;
};

const COMMUNITY_KEY = "gtnh-nei-live:community";
const LOCAL_KEY = "gtnh-nei-live:local";

export async function readCommunityCache() {
  return (await get<CachedDataset>(COMMUNITY_KEY)) ?? null;
}

export async function writeCommunityCache(value: Omit<CachedDataset, "key" | "savedAt">) {
  await set(COMMUNITY_KEY, { ...value, key: COMMUNITY_KEY, savedAt: Date.now() } satisfies CachedDataset);
}

export async function readLocalDataset() {
  return (await get<CachedDataset>(LOCAL_KEY)) ?? null;
}

export async function writeLocalDataset(data: ArrayBuffer, atlas: ArrayBuffer | null) {
  await set(LOCAL_KEY, { key: LOCAL_KEY, etag: null, data, atlas, savedAt: Date.now() } satisfies CachedDataset);
}

export async function clearLocalDataset() {
  await del(LOCAL_KEY);
}
