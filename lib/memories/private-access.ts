import { createHash, randomBytes } from "node:crypto";
import type { Pool, PoolClient } from "pg";

type Database = Pick<Pool | PoolClient, "query">;
type Role = "guest" | "host" | "operator";
type Action = "submit" | "view-album" | "moderate";

const permissions: Record<Role, readonly Action[]> = {
  guest: ["submit"],
  host: ["view-album"],
  operator: ["view-album", "moderate"],
};

const dayMs = 86_400_000;
const sessionHours = 24;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

function digest(kind: "invitation" | "session", token: string): string {
  return createHash("sha256").update(`memories-private:${kind}:${token}`).digest("hex");
}

export function privateEditionSchedule(opensAt: Date) {
  const opens = opensAt.getTime();
  if (!Number.isFinite(opens)) throw new Error("Invalid Private Edition opening time");
  const closesAt = new Date(opens + 14 * dayMs);
  return { opensAt: new Date(opens), closesAt, retainUntil: new Date(closesAt.getTime() + 90 * dayMs) };
}

export type PrivateRedeemResult =
  | { ok: true; session: string; expiresAt: Date }
  | { ok: false; reason: "invalid" | "consumed" | "expired" | "revoked" };

export type PrivateAuthorizeResult =
  | { ok: true; participantId: string; role: Role; sessionExpiresAt: Date }
  | { ok: false; reason: "missing" | "invalid" | "revoked" | "expired" | "denied" | "window_before" | "window_after" };

export function createPrivateEditionAccess(db: Database) {
  async function redeemDetailed(event: string, token: string): Promise<PrivateRedeemResult> {
    if (!tokenPattern.test(token)) return { ok: false, reason: "invalid" };
    const tokenDigest = digest("invitation", token);
    const session = randomBytes(32).toString("base64url");
    const result = await db.query<{ session_expires_at: Date }>(
      `UPDATE memories_private_access
       SET consumed_at = statement_timestamp(),
           session_digest = $3,
           session_expires_at = statement_timestamp() + $4 * interval '1 hour'
       WHERE event_slug = $1 AND invitation_digest = $2 AND consumed_at IS NULL
         AND revoked_at IS NULL AND invitation_expires_at > statement_timestamp()
       RETURNING session_expires_at`,
      [event, tokenDigest, digest("session", session), sessionHours],
    );
    const row = result.rows[0];
    if (row) return { ok: true, session, expiresAt: row.session_expires_at };

    const check = await db.query<{
      consumed_at: Date | null;
      revoked_at: Date | null;
      is_expired: boolean;
    }>(
      `SELECT consumed_at, revoked_at, (invitation_expires_at <= statement_timestamp()) AS is_expired
       FROM memories_private_access
       WHERE event_slug = $1 AND invitation_digest = $2
       LIMIT 1`,
      [event, tokenDigest],
    );
    const meta = check.rows[0];
    if (!meta) return { ok: false, reason: "invalid" };
    if (meta.revoked_at) return { ok: false, reason: "revoked" };
    if (meta.consumed_at) return { ok: false, reason: "consumed" };
    if (meta.is_expired) return { ok: false, reason: "expired" };
    return { ok: false, reason: "invalid" };
  }

  async function authorizeDetailed(
    event: string,
    session: string,
    action: Action,
    opensAt: Date | null,
  ): Promise<PrivateAuthorizeResult> {
    if (!session) return { ok: false, reason: "missing" };
    if (!tokenPattern.test(session)) return { ok: false, reason: "invalid" };
    const schedule = opensAt ? privateEditionSchedule(opensAt) : null;
    const result = await db.query<{
      participant_id: string;
      role: Role;
      revoked_at: Date | null;
      session_expires_at: Date;
      is_expired: boolean;
      before_window: boolean;
      after_window: boolean;
    }>(
      `SELECT participant_id, role, revoked_at, session_expires_at,
              (session_expires_at <= statement_timestamp()) AS is_expired,
              ($3 = 'submit' AND ($4::timestamptz IS NULL OR statement_timestamp() < $4::timestamptz)) AS before_window,
              ($3 = 'submit' AND ($5::timestamptz IS NULL OR statement_timestamp() >= $5::timestamptz)) AS after_window
       FROM memories_private_access
       WHERE event_slug = $1 AND session_digest = $2
       LIMIT 1`,
      [event, digest("session", session), action, schedule?.opensAt ?? null, schedule?.closesAt ?? null],
    );
    const row = result.rows[0];
    if (!row) return { ok: false, reason: "invalid" };
    if (row.revoked_at) return { ok: false, reason: "revoked" };
    if (row.is_expired) return { ok: false, reason: "expired" };
    if (!permissions[row.role]?.includes(action)) return { ok: false, reason: "denied" };
    if (action === "submit") {
      if (row.after_window) return { ok: false, reason: "window_after" };
      if (row.before_window) return { ok: false, reason: "window_before" };
    }
    return {
      ok: true,
      participantId: row.participant_id,
      role: row.role,
      sessionExpiresAt: row.session_expires_at,
    };
  }

  return {
    // Called by an operator after checking the recipient's identity and delivery channel.
    async issue(event: string, participantId: string, role: Role, expiresAt: Date) {
      const token = randomBytes(32).toString("base64url");
      await db.query(
        `INSERT INTO memories_private_access (event_slug, participant_id, role, invitation_digest, invitation_expires_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [event, participantId, role, digest("invitation", token), expiresAt],
      );
      return token;
    },

    redeemDetailed,

    async redeem(event: string, token: string) {
      const outcome = await redeemDetailed(event, token);
      return outcome.ok ? { session: outcome.session, expiresAt: outcome.expiresAt } : null;
    },

    authorizeDetailed,

    async authorize(event: string, session: string, action: Action, opensAt: Date | null) {
      const outcome = await authorizeDetailed(event, session, action, opensAt);
      return outcome.ok ? { participantId: outcome.participantId } : null;
    },

    async hasActiveCredential(event: string, participantId: string) {
      const result = await db.query(
        `SELECT 1 FROM memories_private_access
         WHERE event_slug = $1 AND participant_id = $2 AND revoked_at IS NULL
           AND CASE WHEN consumed_at IS NULL THEN invitation_expires_at ELSE session_expires_at END
             > statement_timestamp()
         LIMIT 1`,
        [event, participantId],
      );
      return result.rows.length > 0;
    },

    async revoke(event: string, participantId: string) {
      await db.query(
        `UPDATE memories_private_access SET revoked_at = statement_timestamp()
         WHERE event_slug = $1 AND participant_id = $2 AND revoked_at IS NULL`,
        [event, participantId],
      );
    },
  };
}
