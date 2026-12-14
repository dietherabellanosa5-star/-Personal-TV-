export type StoredMedia = {
  id: string; name: string; type: string; size: number; createdAt: number;
  deletedAt: number | null; blob: Blob;
};
const DB_NAME = 'xtension-local';
const STORE = 'media';
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function listMedia(): Promise<StoredMedia[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    req.onsuccess = () => { db.close(); resolve(req.result as StoredMedia[]); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}
export async function saveMedia(file: File): Promise<StoredMedia> {
  const item: StoredMedia = { id: crypto.randomUUID(), name: file.name, type: file.type || 'application/octet-stream', size: file.size, createdAt: Date.now(), deletedAt: null, blob: file };
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readwrite').objectStore(STORE).add(item);
    req.onsuccess = () => { db.close(); resolve(item); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}
export async function updateMedia(item: StoredMedia): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readwrite').objectStore(STORE).put(item);
    req.onsuccess = () => { db.close(); resolve(); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}
export async function removeMedia(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id);
    req.onsuccess = () => { db.close(); resolve(); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}
