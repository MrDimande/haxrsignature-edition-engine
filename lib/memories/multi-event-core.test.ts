import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { calculateLeaderboardFromPhotos, getParticipantProgressFromPhotos, type RawMemoryPhotoRow } from "./leaderboard";
import { resolveMemoriesConfig } from "./config";
import {
  queueOfflineMemory,
  getQueuedMemories,
  processOfflineQueue,
  __setOfflineQueueStorageForTests,
  type QueuedMemoryItem,
} from "./offline-queue";
import { getMemoriesEventProfile } from "./events/registry";
import { getMemoriesConsentNotice } from "./ugc-notice";

class InMemoryOfflineStore {
  private readonly items = new Map<string, QueuedMemoryItem>();

  async add(item: QueuedMemoryItem): Promise<void> {
    this.items.set(item.id, item);
  }

  async put(item: QueuedMemoryItem): Promise<void> {
    this.items.set(item.id, item);
  }

  async getAll(): Promise<QueuedMemoryItem[]> {
    return Array.from(this.items.values());
  }

  async remove(id: string): Promise<void> {
    this.items.delete(id);
  }
}

afterEach(() => {
  __setOfflineQueueStorageForTests(null);
});

describe("Phase 2 — Multi-Event Generalization Core", () => {
  it("Offline queue strictly isolates items by slug and deduplicates concurrent sync calls", async () => {
    const store = new InMemoryOfflineStore();
    __setOfflineQueueStorageForTests(store);

    const blob = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

    await queueOfflineMemory({
      slug: "jessicasamuelwedding",
      blob,
      fileName: "jessica.jpg",
      contentType: "image/jpeg",
      challengeId: "01",
    });

    await queueOfflineMemory({
      slug: "neidyejosewedding",
      blob,
      fileName: "neidy-ok.jpg",
      contentType: "image/jpeg",
      challengeId: "02",
    });

    await queueOfflineMemory({
      slug: "neidyejosewedding",
      blob,
      fileName: "neidy-retry.jpg",
      contentType: "image/jpeg",
      challengeId: "03",
    });

    await queueOfflineMemory({
      slug: "neidyejosewedding",
      blob,
      fileName: "neidy-fatal.jpg",
      contentType: "image/jpeg",
      challengeId: "04",
    });

    assert.equal((await getQueuedMemories("jessicasamuelwedding")).length, 1);
    assert.equal((await getQueuedMemories("neidyejosewedding")).length, 3);

    const uploadedFileNames: string[] = [];
    const runSync = () =>
      processOfflineQueue(
        "neidyejosewedding",
        async (item) => {
          uploadedFileNames.push(item.fileName);
          await new Promise((r) => setTimeout(r, 15));
          if (item.fileName === "neidy-ok.jpg") return { status: "confirmed" };
          if (item.fileName === "neidy-retry.jpg") return { status: "error", retryable: true };
          return { status: "error", retryable: false };
        },
        { isOnline: () => true }
      );

    // Concurrently trigger sync twice for same slug
    const [resA, resB] = await Promise.all([runSync(), runSync()]);

    // No duplicate uploads during concurrent run
    assert.deepEqual(uploadedFileNames, ["neidy-ok.jpg", "neidy-retry.jpg", "neidy-fatal.jpg"]);
    assert.equal(resA.uploadedCount + resB.uploadedCount, 1);
    assert.deepEqual(resA.uploadedChallengeIds.length ? resA.uploadedChallengeIds : resB.uploadedChallengeIds, ["02"]);
    assert.equal(resA.droppedCount + resB.droppedCount, 1);

    // Retryable item remains queued; fatal & confirmed removed; jessicasamuelwedding untouched!
    const remainingNeidy = await getQueuedMemories("neidyejosewedding");
    assert.equal(remainingNeidy.length, 1);
    assert.equal(remainingNeidy[0].fileName, "neidy-retry.jpg");
    assert.equal(remainingNeidy[0].attempts, 1);
    assert.equal((await getQueuedMemories("jessicasamuelwedding")).length, 1);
  });

  it("Leaderboard & progress calculation parameterize challengeWhitelist cleanly", () => {
    const p1 = "11111111-1111-4111-8111-111111111111";
    const rows: RawMemoryPhotoRow[] = [
      { id: "1", invitation_slug: "custom", participant_id: p1, guest_name: "Ana", challenge_id: "01", created_at: "2026-12-05T15:00:00Z", moderation_status: "approved" },
      { id: "2", invitation_slug: "custom", participant_id: p1, guest_name: "Ana", challenge_id: "04", created_at: "2026-12-05T15:05:00Z", moderation_status: "approved" },
    ];

    const customList = ["01", "02", "03"] as const;
    const board = calculateLeaderboardFromPhotos(rows, "provisional", customList);
    assert.equal(board[0].completed, 1);
    assert.deepEqual(getParticipantProgressFromPhotos(rows, p1, customList), ["01"]);
  });

  it("resolveMemoriesConfig attaches event challengeLabels and tableLabels without hardcoded export coupling", () => {
    const config = resolveMemoriesConfig("jessicasamuelwedding");
    assert.ok(config);
    assert.equal(config.challengeLabels["01"]?.title, "Uma fotografia de grupo da sua mesa");
    assert.equal(config.tableLabels["07"], "Table 07 · Sept");

    const exportSource = fs.readFileSync(path.join(process.cwd(), "lib", "memories", "export.ts"), "utf8");
    assert.equal(exportSource.includes("jessica-samuel-wedding"), false);
    assert.equal(exportSource.includes("primavera-lobolo"), false);
  });

  it("Event profile registry resolves Jessica & Samuel cleanly and provides UGC privacy notice", () => {
    const profile = getMemoriesEventProfile("jessicasamuelwedding");
    assert.ok(profile);
    assert.equal(profile.slug, "jessicasamuelwedding");
    assert.equal(profile.copy.monogramSrc, "/images/jessica-samuel-wedding/monogram.png");
    assert.equal(profile.challenges.length, 12);
    assert.equal(profile.tables.length, 21);

    const notice = getMemoriesConsentNotice({ moderationRequired: true, retentionMonths: 6 });
    assert.match(notice.consentLabel, /autoria|captado/i);
    assert.match(notice.moderationNote, /revisão/i);
    assert.match(notice.privacyNote, /6 meses/i);
  });
});
