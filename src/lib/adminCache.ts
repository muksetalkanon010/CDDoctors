'use client';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const cache = new Map<string, CacheEntry<any>>();
const inflight = new Map<string, Promise<any>>();
const DEFAULT_TTL_MS = 60_000; // 60 seconds

export function getAdminCache<T = any>(key: string, ttlMs = DEFAULT_TTL_MS): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > ttlMs) {
    return null;
  }
  return entry.data as T;
}

export function setAdminCache<T = any>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() });
}

export async function fetchWithAdminCache<T = any>(url: string, ttlMs = DEFAULT_TTL_MS): Promise<T> {
  const cached = getAdminCache<T>(url, ttlMs);
  if (cached) return cached;

  const existing = inflight.get(url);
  if (existing) return existing;

  const req = fetch(url)
    .then((r) => r.json())
    .then((data) => {
      if (data && !data.error) {
        setAdminCache(url, data);
      }
      return data as T;
    })
    .finally(() => {
      inflight.delete(url);
    });

  inflight.set(url, req);
  return req;
}

export function prefetchAdminApi(url: string): void {
  if (getAdminCache(url)) return;
  fetchWithAdminCache(url).catch(() => null);
}
