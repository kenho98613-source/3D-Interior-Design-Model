/**
 * Imported GLB / GLTF files, kept in IndexedDB under their catalog item id.
 * They are far too large for localStorage, and their `blob:` URLs die on reload.
 */
const DB_NAME = 'kohei304-models';
const STORE = 'glb';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function saveGlb(itemId: string, file: Blob): Promise<void> {
  await run('readwrite', (store) => store.put(file, itemId));
}

export async function loadGlb(itemId: string): Promise<Blob | null> {
  const value: unknown = await run('readonly', (store) => store.get(itemId));
  return value instanceof Blob ? value : null;
}
