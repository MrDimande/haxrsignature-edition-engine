import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canAccessDraftInvitation,
  getDraftMetadataPolicy,
  signDraftPreviewToken,
} from "./draft-access";

const STRONG_SECRET = "haxr-preview-hmac-signing-secret-minimum-32-chars";

describe("Draft Invitation Preview Access Security Guard", () => {
  it("always permits active invitations regardless of preview environment or token", () => {
    for (const env of [
      { NODE_ENV: "production", VERCEL_ENV: "production" },
      { NODE_ENV: "production", VERCEL_ENV: "preview" },
      { NODE_ENV: "development" },
    ]) {
      const res = canAccessDraftInvitation({
        status: "active",
        slug: "alexandrinaekennethwedding",
        previewToken: undefined,
        env,
      });
      assert.equal(res.allowed, true);
      assert.equal(res.reason, "active_invitation");
    }
  });

  it("permits draft inspection only in unhosted local NODE_ENV=development", () => {
    const devRes = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      env: { NODE_ENV: "development" },
    });
    assert.equal(devRes.allowed, true);
    assert.equal(devRes.reason, "local_development");

    const vercelPreview = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      env: {
        NODE_ENV: "development",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(vercelPreview.allowed, false);

    const vercelFlagOnly = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      env: {
        NODE_ENV: "development",
        VERCEL: "1",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(vercelFlagOnly.allowed, false);
  });

  it("blocks ?preview=1 bypass (missing token) and short/missing secrets in Preview & Production", () => {
    for (const env of [
      {
        NODE_ENV: "production",
        VERCEL_ENV: "production",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
      {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    ]) {
      const res = canAccessDraftInvitation({
        status: "draft",
        slug: "atalianatanielswedding",
        previewToken: undefined,
        env,
      });
      assert.equal(res.allowed, false);
      assert.equal(res.reason, "missing_token");
    }

    const unconfigured = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      previewToken: "atalianatanielswedding.1800003600.abc",
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: "too-short",
      },
    });
    assert.equal(unconfigured.allowed, false);
    assert.equal(unconfigured.reason, "secret_unconfigured");
  });

  it("validates scoped expiring HMAC token and blocks cross-slug replay across drafts", () => {
    const now = 1_800_000_000;
    const token = signDraftPreviewToken({
      slug: "atalianatanielswedding",
      expiresAtUnix: now + 3600,
      secret: STRONG_SECRET,
    });

    const valid = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      previewToken: token,
      nowUnix: now,
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(valid.allowed, true);
    assert.equal(valid.reason, "signed_preview_token");

    const crossSlug = canAccessDraftInvitation({
      status: "draft",
      slug: "lobolo-jessica-samuel",
      previewToken: token,
      nowUnix: now,
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(crossSlug.allowed, false);
    assert.equal(crossSlug.reason, "slug_mismatch");

    const expired = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      previewToken: token,
      nowUnix: now + 7200,
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(expired.allowed, false);
    assert.equal(expired.reason, "expired_token");

    const overMaxTtl = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      previewToken: signDraftPreviewToken({
        slug: "atalianatanielswedding",
        expiresAtUnix: now + 30 * 24 * 60 * 60,
        secret: STRONG_SECRET,
      }),
      nowUnix: now,
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(overMaxTtl.allowed, false);
    assert.equal(overMaxTtl.reason, "expired_token");

    const tampered = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      previewToken: `${token}x`,
      nowUnix: now,
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "production",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(tampered.allowed, false);
    assert.equal(tampered.reason, "invalid_signature");

    const nonNumericExp = canAccessDraftInvitation({
      status: "draft",
      slug: "atalianatanielswedding",
      previewToken: `atalianatanielswedding.${now + 3600}abc.deadbeef`,
      nowUnix: now,
      env: {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        HAXR_DRAFT_PREVIEW_SECRET: STRONG_SECRET,
      },
    });
    assert.equal(nonNumericExp.allowed, false);
    assert.equal(nonNumericExp.reason, "malformed_token");
  });

  it("enforces nocache and no-referrer metadata on non-active drafts without changing active invitations", () => {
    const activePolicy = getDraftMetadataPolicy("active", {
      index: true,
      follow: true,
    });
    assert.deepEqual(activePolicy, {
      robots: { index: true, follow: true },
    });

    const draftPolicy = getDraftMetadataPolicy("draft", {
      index: true,
      follow: true,
    });
    assert.deepEqual(draftPolicy, {
      robots: { index: false, follow: false, nocache: true },
      referrer: "no-referrer",
    });
  });
});
