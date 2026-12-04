// The last uploaded file and its edited labels, kept in IndexedDB so #/explore survives a reload.
import type { Labels } from "./uploadedScene";

const DB = "sv-upload", STORE = "upload";
export interface SavedUpload { name: string; bytes: ArrayBuffer; labels: Labels; manifest: string | null }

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

// writes happen in call order: a label edit must not be overtaken by the (slower) file save before it
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next;
  return next;
}

const put = (items: Record<string, unknown>) => run("readwrite", (s) => {
  for (const [k, v] of Object.entries(items)) s.put(v, k);
  return () => undefined;
});
const clear = () => run("readwrite", (s) => { s.clear(); return () => undefined; });

/** On failure the store is cleared, so that an older scene is never restored in place of this one. */
export const saveUpload = (name: string, bytes: Promise<ArrayBuffer>, labels: Labels) => inOrder(async () => {
  try { await put({ file: { name, bytes: await bytes }, labels, manifest: null }); } // an older manifest is not this file's
  catch (e) { await clear().catch(() => {}); throw e; }
});
export const saveLabels = (labels: Labels) => inOrder(() => put({ labels }));
export const saveManifest = (manifest: string) => inOrder(() => put({ manifest }));

export const readUpload = () => inOrder(() => run<SavedUpload | null>("readonly", (s) => {
  const file = s.get("file"), labels = s.get("labels"), manifest = s.get("manifest");
  return () => (file.result ? {
    ...(file.result as { name: string; bytes: ArrayBuffer }), labels: (labels.result ?? {}) as Labels,
    manifest: (manifest.result ?? null) as string | null,
  } : null);
}));
