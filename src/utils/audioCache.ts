const DB_NAME = 'speakflow_audio_cache_v1';
const STORE_NAME = 'clips';
const MAX_CACHED_CLIPS = 30;

interface CachedAudioRecord {
  key: string;
  blob: Blob;
  createdAt: number;
}

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

export function buildReadingAudioCacheKey(
  passageId: string,
  accent: string
): string {
  return `reading:${passageId}:${accent}`;
}

export async function getCachedAudioBlob(key: string): Promise<Blob | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openAudioDb();
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as CachedAudioRecord | undefined;
        resolve(record?.blob ?? null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function saveCachedAudioBlob(key: string, blob: Blob): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: CachedAudioRecord = {
        key,
        blob,
        createdAt: Date.now(),
      };
      store.put(record);

      // Trim oldest entries if cache grows beyond MAX_CACHED_CLIPS
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const all = (getAllReq.result as CachedAudioRecord[]) || [];
        if (all.length > MAX_CACHED_CLIPS) {
          all.sort((a, b) => a.createdAt - b.createdAt);
          const toDelete = all.slice(0, all.length - MAX_CACHED_CLIPS);
          for (const item of toDelete) {
            store.delete(item.key);
          }
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore storage quota errors
  }
}

export async function deleteCachedAudioForPassage(passageId: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const prefix = `reading:${passageId}:`;
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const keys = (req.result as string[]) || [];
        for (const k of keys) {
          if (typeof k === 'string' && k.startsWith(prefix)) {
            store.delete(k);
          }
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore
  }
}
