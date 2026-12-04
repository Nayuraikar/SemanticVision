// Test helper (jsdom has no IndexedDB): just the calls persist.ts makes. Values are cloned, as the real one does.
export function fakeIndexedDB(): IDBFactory {
  const databases = new Map<string, Map<string, Map<string, unknown>>>();
  const later = (f: () => void) => void setTimeout(f, 0);
  const open = (database: string) => {
    const fresh = !databases.has(database);
    if (fresh) databases.set(database, new Map());
    const stores = databases.get(database)!;
    const request: Record<string, any> = {};
    const db = {
      createObjectStore: (name: string) => { stores.set(name, new Map()); },
      close: () => {},
      transaction: (name: string) => {
        const tx: Record<string, any> = {
          objectStore: () => {
            const data = stores.get(name)!;
            return {
              put: (v: unknown, k: string) => { data.set(k, structuredClone(v)); },
              clear: () => data.clear(),
              get: (k: string) => ({ result: structuredClone(data.get(k)) }),
            };
          },
        };
        later(() => tx.oncomplete?.());
        return tx;
      },
    };
    later(() => { request.result = db; if (fresh) request.onupgradeneeded?.(); request.onsuccess?.(); });
    return request;
  };
  return { open } as unknown as IDBFactory;
}
