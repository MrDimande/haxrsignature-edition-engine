import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveMemoriesConfig } from "./config";

const event = "neidyejosewedding";
const legacyEvents = ["jessicasamuelwedding", "jessicaesamueltraditionalwedding"];
const uploadFlag = "MEMORIES_UPLOADS_DISABLED_NEIDYEJOSEWEDDING";
const galleryFlag = "MEMORIES_GALLERY_DISABLED_NEIDYEJOSEWEDDING";

test("Neidy & José upload and gallery stops are independent and preserve legacy event settings", (t) => {
  const keys = [uploadFlag, galleryFlag, "MEMORIES_UPLOADS_DISABLED", "MEMORIES_GALLERY_DISABLED"];
  const original = new Map(keys.map((key) => [key, process.env[key]]));
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  for (const key of keys) delete process.env[key];

  const baseline = resolveMemoriesConfig(event);
  assert.ok(baseline?.uploadsEnabled && baseline.publicGalleryEnabled);
  const legacySettings = legacyEvents.map(resolveMemoriesConfig);
  assert.ok(legacySettings.every(Boolean));

  process.env[uploadFlag] = "true";
  assert.equal(resolveMemoriesConfig(event)?.uploadsEnabled, false);
  assert.equal(resolveMemoriesConfig(event)?.publicGalleryEnabled, true);

  delete process.env[uploadFlag];
  process.env[galleryFlag] = "true";
  assert.equal(resolveMemoriesConfig(event)?.uploadsEnabled, true);
  assert.equal(resolveMemoriesConfig(event)?.publicGalleryEnabled, false);
  assert.deepEqual(legacyEvents.map(resolveMemoriesConfig), legacySettings);
});
