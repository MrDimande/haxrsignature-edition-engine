import {
  getQueuedMemories as getQueuedBySlug,
  processOfflineQueue as processScopedOfflineQueue,
  queueOfflineMemory,
  removeQueuedMemory,
  type QueuedMemoryItem,
} from "@lib/memories/offline-queue";

export type { QueuedMemoryItem };
export { queueOfflineMemory, removeQueuedMemory };

export async function getQueuedMemories(slug?: string): Promise<QueuedMemoryItem[]> {
  return getQueuedBySlug(slug);
}

export async function processOfflineQueue(
  uploadFn: (item: QueuedMemoryItem) => Promise<{ success: boolean }>,
  slug?: string
): Promise<number> {
  if (!slug) {
    const items = await getQueuedBySlug();
    const slugs = Array.from(new Set(items.map((i) => i.slug)));
    let total = 0;
    for (const s of slugs) {
      const res = await processScopedOfflineQueue(s, async (item) => {
        const ok = await uploadFn(item);
        return ok.success ? { status: "confirmed" } : { status: "error", retryable: true };
      });
      total += res.uploadedCount;
    }
    return total;
  }

  const res = await processScopedOfflineQueue(slug, async (item) => {
    const ok = await uploadFn(item);
    return ok.success ? { status: "confirmed" } : { status: "error", retryable: true };
  });
  return res.uploadedCount;
}
