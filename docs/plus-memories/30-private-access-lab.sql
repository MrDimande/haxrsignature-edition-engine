-- Apply only to the authorised isolated lab after confirming its identity.
CREATE TABLE memories_private_access (
  event_slug text NOT NULL,
  participant_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('guest', 'host', 'operator')),
  invitation_digest text PRIMARY KEY CHECK (length(invitation_digest) = 64),
  invitation_expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  session_digest text UNIQUE CHECK (length(session_digest) = 64),
  session_expires_at timestamptz,
  revoked_at timestamptz,
  CHECK (
    (consumed_at IS NULL AND session_digest IS NULL AND session_expires_at IS NULL)
    OR (consumed_at IS NOT NULL AND session_digest IS NOT NULL AND session_expires_at > consumed_at)
  )
);

CREATE INDEX memories_private_access_participant_idx
  ON memories_private_access (event_slug, participant_id)
  WHERE revoked_at IS NULL;
