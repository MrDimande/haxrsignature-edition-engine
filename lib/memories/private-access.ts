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

export function createPrivateEditionAccess(db: Database) {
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

    async redeem(event: string, token: string) {
      if (!tokenPattern.test(token)) return null;
      const session = randomBytes(32).toString("base64url");
      const result = await db.query<{ session_expires_at: Date }>(
        `UPDATE memories_private_access
         SET consumed_at = statement_timestamp(),
             session_digest = $3,
             session_expires_at = statement_timestamp() + $4 * interval '1 hour'
         WHERE event_slug = $1 AND invitation_digest = $2 AND consumed_at IS NULL
           AND revoked_at IS NULL AND invitation_expires_at > statement_timestamp()
         RETURNING session_expires_at`,
        [event, digest("invitation", token), digest("session", session), sessionHours],
      );
      const row = result.rows[0];
      return row ? { session, expiresAt: row.session_expires_at } : null;
    },

    async authorize(event: string, session: string, action: Action, opensAt: Date | null) {
      if (!tokenPattern.test(session)) return null;
      const schedule = opensAt ? privateEditionSchedule(opensAt) : null;
      const result = await db.query<{ participant_id: string; role: Role }>(
        `SELECT participant_id, role FROM memories_private_access
         WHERE event_slug = $1 AND session_digest = $2
           AND revoked_at IS NULL AND session_expires_at > statement_timestamp()
           AND ($3 <> 'submit' OR (statement_timestamp() >= $4 AND statement_timestamp() < $5))`,
        [event, digest("session", session), action, schedule?.opensAt ?? null, schedule?.closesAt ?? null],
      );
      const row = result.rows[0];
      return row && permissions[row.role]?.includes(action) ? { participantId: row.participant_id } : null;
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
