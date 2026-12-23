export type PendingUploadItem = {
  id: string;
  eventId: string;
  fileName: string;
  fileType: string;
  mediaType: "image" | "video";
  blob: Blob;
  createdAt: number;
};

const DB_NAME = "role-offline-db";
const DB_VERSION = 1;
const STORE_NAME = "pending_uploads";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponível neste navegador."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("by_event", "eventId", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Erro ao abrir IndexedDB."));
  });
}

export async function enqueueUpload(
  item: Omit<PendingUploadItem, "id" | "createdAt">
): Promise<PendingUploadItem> {
  const db = await openDb();
  const record: PendingUploadItem = {
    ...item,
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Erro ao salvar na fila offline."));
    };
  });
}

export async function getPendingUploads(
  eventId?: string
): Promise<PendingUploadItem[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);

    const request = eventId
      ? store.index("by_event").getAll(eventId)
      : store.getAll();

    request.onsuccess = () => {
      const items = (request.result as PendingUploadItem[]) ?? [];
      items.sort((a, b) => a.createdAt - b.createdAt);
      db.close();
      resolve(items);
    };
    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error("Erro ao ler fila offline."));
    };
  });
}

export async function removePendingUpload(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Erro ao remover da fila offline."));
    };
  });
}

export async function countPendingUploads(eventId?: string): Promise<number> {
  const items = await getPendingUploads(eventId);
  return items.length;
}
