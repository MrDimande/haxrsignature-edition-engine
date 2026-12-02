import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildMemoriesCanonicalUrl,
  renderMemoriesQrSvg,
  renderMemoriesQrPng,
  verifyQrPngAndSvgIntegrity,
} from "./qr";

describe("Phase 4 — Official QR Code Generation & Pixel/Matrix Verification", () => {
  it("Builds exact canonical URL for neidyejosewedding and rejects invalid slugs or tableId when tablePolicy is none", () => {
    const url = buildMemoriesCanonicalUrl("neidyejosewedding");
    assert.equal(url, "https://edition.haxrsignature.com/neidyejosewedding/memorias");

    assert.throws(() => buildMemoriesCanonicalUrl("stanturns5"));
    assert.throws(() => buildMemoriesCanonicalUrl("neidyejosewedding", "07"));
  });

  it("Generates SVG + high-res PNG and verifies 100% finder pattern, quiet zone >= 4 modules, and bit-for-bit matrix parity", async () => {
    const targetUrl = buildMemoriesCanonicalUrl("neidyejosewedding");
    const svg = await renderMemoriesQrSvg("neidyejosewedding");
    const png = await renderMemoriesQrPng("neidyejosewedding");

    assert.ok(svg.includes("<svg"));
    assert.ok(png.byteLength > 2000);

    const verification = verifyQrPngAndSvgIntegrity(svg, png, targetUrl);
    assert.equal(verification.ok, true);
    assert.equal(verification.width, 1024);
    assert.equal(verification.height, 1024);
    assert.ok(verification.quietZoneModules >= 4, "Quiet zone must be >= 4 modules");
    assert.equal(verification.finderPatternsValid, true);
    assert.equal(verification.moduleMatchRatio, 1);
  });

  it("Verifies NeidyJoseExperience mounts NeidyJoseMemoriesSection without altering RSVP or Blessings", () => {
    const expSource = fs.readFileSync(
      path.join(
        process.cwd(),
        "engines",
        "true-theme",
        "profiles",
        "neidy-jose-o-vinculo-perfeito",
        "NeidyJoseExperience.tsx"
      ),
      "utf8"
    );
    assert.match(expSource, /NeidyJoseMemoriesSection/);
    assert.match(expSource, /NeidyJoseRsvp/);
    assert.match(expSource, /NeidyJoseBlessings/);
  });
});
