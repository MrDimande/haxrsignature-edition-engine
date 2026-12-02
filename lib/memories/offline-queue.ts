/**
 * Plus Memories — Fila de Upload Offline Isolada por Evento (IndexedDB)
 *
 * Garante persistência segura offline sem contaminação cruzada entre eventos,
 * sem falsas confirmações de progresso e com exclusão mútua por slug contra
 * envios duplicados em rajadas de reconexão.
 */

export interface QueuedMemoryItem {
  id: string;
  slug: string;
  blob: Blob;
  fileName: string;
  contentType: string;
  guestName?: string;
  caption?: string;
  challengeId?: string;
  tableId?: string;
  participantId?: string;
  timestamp: number;
  attempts?: number;
  lastAttemptAt?: number;
}

export type OfflineUploadAttemptResult =
  | { status: "confirmed" }
  | { status: "queued-offline" }
  | { status: "error"; retryable?: boolean };

export interface OfflineSyncResult {
  uploadedCount: number;
  uploadedChallengeIds: string[];
  remainingCount: number;
  droppedCount: number;
}

export interface OfflineQueueStorageBackend {
  add(item: QueuedMemoryItem): Promise<void>;
  put(item: QueuedMemoryItem): Promise<void>;
  getAll(): Promise<QueuedMemoryItem[]>;
  remove(id: string): Promise<void>;
}

const DB_NAME = "haxr_plus_memories_offline_db";
const STORE_NAME = "offline_uploads";
const DB_VERSION = 1;
const MAX_RETRY_ATTEMPTS = 15;

let storageBackendOverride: OfflineQueueStorageBackend | null = null;
const activeSyncBySlug = new Map<string, Promise<OfflineSyncResult>>();

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return reject(new Error("IndexedDB not supported"));
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const browserIndexedDbBackend: OfflineQueueStorageBackend = {
  async add(item) {
    const db = await openIndexedDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const req = tx.objectStore(STORE_NAME).add(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },
  async put(item) {
    const db = await openIndexedDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const req = tx.objectStore(STORE_NAME).put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },
  async getAll() {
    try {
      const db = await openIndexedDB();
      return await new Promise<QueuedMemoryItem[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve((req.result as QueuedMemoryItem[]) || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  },
  async remove(id) {
    try {
      const db = await openIndexedDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const req = tx.objectStore(STORE_NAME).delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error("Failed to remove queued memory:", err);
    }
  },
};

function getBackend(): OfflineQueueStorageBackend {
  return storageBackendOverride ?? browserIndexedDbBackend;
}

export async function queueOfflineMemory(
  item: Omit<QueuedMemoryItem, "id" | "timestamp" | "attempts" | "lastAttemptAt">
): Promise<string> {
  const id = `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const queued: QueuedMemoryItem = {
    ...item,
    slug: item.slug.trim().toLowerCase(),
    id,
    timestamp: Date.now(),
    attempts: 0,
  };

  await getBackend().add(queued);
  return id;
}

export async function getQueuedMemories(slug?: string): Promise<QueuedMemoryItem[]> {
  try {
    const all = await getBackend().getAll();
    const sorted = [...all].sort((a, b) => a.timestamp - b.timestamp);
    if (!slug) return sorted;
    const target = slug.trim().toLowerCase();
    return sorted.filter((item) => item.slug.trim().toLowerCase() === target);
  } catch {
    return [];
  }
}

export async function removeQueuedMemory(id: string): Promise<void> {
  await getBackend().remove(id);
}

/**
 * Processa a fila offline exclusiva do `slug`, prevenindo execuções simultâneas duplicadas.
 */
export async function processOfflineQueue(
  slug: string,
  uploadFn: (item: QueuedMemoryItem) => Promise<OfflineUploadAttemptResult>,
  options?: { isOnline?: () => boolean }
): Promise<OfflineSyncResult> {
  const targetSlug = slug.trim().toLowerCase();
  if (!targetSlug) {
    return { uploadedCount: 0, uploadedChallengeIds: [], remainingCount: 0, droppedCount: 0 };
  }

  const onlineCheck =
    options?.isOnline ??
    (() => typeof window !== "undefined" && typeof navigator !== "undefined" && navigator.onLine);

  if (!onlineCheck()) {
    const queued = await getQueuedMemories(targetSlug);
    return {
      uploadedCount: 0,
      uploadedChallengeIds: [],
      remainingCount: queued.length,
      droppedCount: 0,
    };
  }

  const existingSync = activeSyncBySlug.get(targetSlug);
  if (existingSync) {
    const settled = await existingSync;
    return {
      uploadedCount: 0,
      uploadedChallengeIds: [],
      remainingCount: settled.remainingCount,
      droppedCount: 0,
    };
  }

  const syncPromise = (async (): Promise<OfflineSyncResult> => {
    const items = await getQueuedMemories(targetSlug);
    if (!items.length) {
      return { uploadedCount: 0, uploadedChallengeIds: [], remainingCount: 0, droppedCount: 0 };
    }

    const backend = getBackend();
    let uploadedCount = 0;
    let droppedCount = 0;
    let remainingCount = 0;
    const uploadedChallengeIds: string[] = [];

    for (const item of items) {
      let attemptResult: OfflineUploadAttemptResult;
      try {
        attemptResult = await uploadFn(item);
      } catch {
        attemptResult = { status: "error", retryable: true };
      }

      if (attemptResult.status === "confirmed") {
        await backend.remove(item.id);
        uploadedCount += 1;
        if (item.challengeId && !uploadedChallengeIds.includes(item.challengeId)) {
          uploadedChallengeIds.push(item.challengeId);
        }
        continue;
      }

      const nextAttempts = (item.attempts ?? 0) + 1;
      const isPermanentFailure =
        attemptResult.status === "error" && attemptResult.retryable === false;

      if (isPermanentFailure || nextAttempts >= MAX_RETRY_ATTEMPTS) {
        await backend.remove(item.id);
        droppedCount += 1;
        continue;
      }

      await backend.put({
        ...item,
        attempts: nextAttempts,
        lastAttemptAt: Date.now(),
      });
      remainingCount += 1;
    }

    return {
      uploadedCount,
      uploadedChallengeIds,
      remainingCount,
      droppedCount,
    };
  })();

  activeSyncBySlug.set(targetSlug, syncPromise);
  try {
    return await syncPromise;
  } finally {
    activeSyncBySlug.delete(targetSlug);
  }
}

export function __setOfflineQueueStorageForTests(
  backend: OfflineQueueStorageBackend | null
): void {
  storageBackendOverride = backend;
}
