// Results keyed by the GLB's SHA-256 in IndexedDB. A cache that cannot be read or written is only a miss.
const DB = "sv-guided-cache", STORE = "kv";

function run<T>(mode: IDBTransactionMode, body: (s: IDBObjectStore) => () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB is not available"));
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => { open.result.createObjectStore(STORE); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const result = body(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(result()); };
      tx.onabort = tx.onerror = () => { db.close(); reject(tx.error ?? new Error("IndexedDB transaction failed")); };
    };
  });
}

export const getCached = <T>(key: string): Promise<T | null> => run("readonly", (s) => {
  const got = s.get(key);
  return () => (got.result ?? null) as T | null;
}).catch(() => null);

export const putCached = (key: string, value: unknown): Promise<void> =>
  run("readwrite", (s) => { s.put(value, key); return () => undefined; })
    .catch((e) => console.warn(`[cache] not saved: ${e instanceof Error ? e.message : String(e)}`));

/** "" when the browser cannot hash: nothing is cached then */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  try {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch { return ""; }
}
