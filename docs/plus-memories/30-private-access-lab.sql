-- Apply only to the authorised isolated lab after confirming its identity.
CREATE TABLE public.memories_private_access (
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
  ON public.memories_private_access (event_slug, participant_id)
  WHERE revoked_at IS NULL;

ALTER TABLE public.memories_private_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories_private_access FORCE ROW LEVEL SECURITY;

CREATE POLICY private_access_lab_runtime ON public.memories_private_access
  TO haxr_memories_lab_runtime
  USING (event_slug = 'neidyejosewedding')
  WITH CHECK (event_slug = 'neidyejosewedding');

REVOKE ALL ON public.memories_private_access FROM PUBLIC;
GRANT SELECT ON public.memories_private_access TO haxr_memories_lab_runtime;
GRANT INSERT (event_slug, participant_id, role, invitation_digest, invitation_expires_at)
  ON public.memories_private_access TO haxr_memories_lab_runtime;
GRANT UPDATE (consumed_at, session_digest, session_expires_at, revoked_at)
  ON public.memories_private_access TO haxr_memories_lab_runtime;
