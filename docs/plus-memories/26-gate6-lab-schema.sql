-- Gate 6 dedicated lab only. Apply only to the approved project and branch.
-- Roles start without passwords. Use the protected runtime handoff outside Git.
BEGIN;

DO $$ BEGIN IF current_database() <> 'plus_memories_lab' OR current_user <> 'haxr_memories_lab_admin' THEN RAISE EXCEPTION 'Gate 6 target mismatch'; END IF; END $$;

CREATE ROLE haxr_memories_lab_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

CREATE ROLE haxr_memories_lab_export LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

GRANT haxr_memories_lab_runtime, haxr_memories_lab_export TO haxr_memories_lab_admin;

REVOKE ALL ON DATABASE plus_memories_lab FROM PUBLIC;

GRANT CONNECT ON DATABASE plus_memories_lab TO haxr_memories_lab_runtime, haxr_memories_lab_export;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO haxr_memories_lab_runtime, haxr_memories_lab_export;

CREATE TABLE public.wedding_photos (id uuid PRIMARY KEY, invitation_slug text NOT NULL, storage_path text NOT NULL UNIQUE, original_filename text NOT NULL, content_type text NOT NULL, file_size_bytes integer NOT NULL CHECK (file_size_bytes BETWEEN 1 AND 62914560), guest_name text, caption text, challenge_id text, table_id text, participant_id text, moderation_status text NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending','approved','rejected')), created_at timestamptz NOT NULL DEFAULT now(), CHECK (storage_path LIKE invitation_slug || '/%'));

CREATE TABLE public.photo_upload_intents (id uuid PRIMARY KEY, invitation_slug text NOT NULL, bucket_name text NOT NULL, storage_path text NOT NULL UNIQUE, content_type text NOT NULL, declared_file_size_bytes integer NOT NULL CHECK (declared_file_size_bytes BETWEEN 1 AND 62914560), status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','consumed','expired')), created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, consumed_at timestamptz, CHECK (storage_path LIKE invitation_slug || '/%'), CHECK ((status='consumed') = (consumed_at IS NOT NULL)));

CREATE INDEX gate6_photos_listing ON public.wedding_photos(invitation_slug, moderation_status, created_at DESC, id DESC);

CREATE INDEX gate6_intents_pending ON public.photo_upload_intents(invitation_slug, bucket_name, expires_at) WHERE status='pending';

ALTER TABLE public.wedding_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY gate6_runtime_event ON public.wedding_photos TO haxr_memories_lab_runtime USING (invitation_slug='neidyejosewedding') WITH CHECK (invitation_slug='neidyejosewedding');

GRANT SELECT,INSERT,UPDATE ON public.wedding_photos TO haxr_memories_lab_runtime;

ALTER TABLE public.photo_upload_intents ENABLE ROW LEVEL SECURITY;

CREATE POLICY gate6_runtime_event ON public.photo_upload_intents TO haxr_memories_lab_runtime USING (invitation_slug='neidyejosewedding') WITH CHECK (invitation_slug='neidyejosewedding');

GRANT SELECT,INSERT,UPDATE ON public.photo_upload_intents TO haxr_memories_lab_runtime;

CREATE POLICY gate6_export_event ON public.wedding_photos FOR SELECT TO haxr_memories_lab_export USING (invitation_slug='neidyejosewedding' AND moderation_status='approved');

GRANT SELECT (id,invitation_slug,moderation_status,challenge_id,table_id,storage_path,content_type) ON public.wedding_photos TO haxr_memories_lab_export;

CREATE TABLE IF NOT EXISTS api_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION check_api_rate_limit(
  p_bucket_key TEXT,
  p_max_requests INTEGER,
  p_window_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_row api_rate_limits%ROWTYPE;
  v_window_interval INTERVAL := make_interval(secs => p_window_seconds);
  v_elapsed INTERVAL;
  v_retry INTEGER;
BEGIN
  IF p_max_requests < 1 OR p_window_seconds < 1 THEN
    RETURN jsonb_build_object('allowed', true, 'remaining', p_max_requests, 'retry_after_seconds', 0);
  END IF;

  INSERT INTO api_rate_limits AS limits (bucket_key, request_count, window_start)
  VALUES (p_bucket_key, 1, v_now)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    request_count = CASE
      WHEN limits.window_start + v_window_interval <= v_now THEN 1
      ELSE limits.request_count + 1
    END,
    window_start = CASE
      WHEN limits.window_start + v_window_interval <= v_now THEN v_now
      ELSE limits.window_start
    END
  RETURNING * INTO v_row;

  v_elapsed := v_now - v_row.window_start;

  IF v_elapsed > v_window_interval THEN
    UPDATE api_rate_limits
    SET request_count = 1, window_start = v_now
    WHERE bucket_key = p_bucket_key
    RETURNING * INTO v_row;
    v_elapsed := interval '0';
  END IF;

  IF v_row.request_count > p_max_requests THEN
    v_retry := GREATEST(
      1,
      ceil(extract(epoch FROM (v_window_interval - v_elapsed)))::INTEGER
    );
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', v_retry
    );
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', GREATEST(0, p_max_requests - v_row.request_count),
    'retry_after_seconds', 0
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_api_rate_limit(text,integer,integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.check_api_rate_limit(text,integer,integer) TO haxr_memories_lab_runtime;

CREATE TABLE IF NOT EXISTS public.edition_blessings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_slug text NOT NULL,
  client_id text NOT NULL,
  author text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'visible',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT edition_blessings_slug_client_id_key UNIQUE (edition_slug, client_id),
  CONSTRAINT edition_blessings_status_check CHECK (status IN ('visible', 'hidden'))
);

ALTER TABLE public.edition_blessings ADD CHECK (edition_slug='neidyejosewedding');

ALTER TABLE public.edition_blessings ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_edition_blessings_slug_created
  ON public.edition_blessings (edition_slug, created_at DESC)
  WHERE (status = 'visible');

CREATE OR REPLACE FUNCTION public.submit_edition_blessing(
  p_edition_slug text,
  p_client_id text,
  p_author text,
  p_message text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_slug text := trim(coalesce(p_edition_slug, ''));
  v_client_id text := trim(coalesce(p_client_id, ''));
  v_author text := trim(coalesce(p_author, ''));
  v_message text := trim(coalesce(p_message, ''));
  v_row record;
BEGIN
  -- Validações defensivas básicas no banco
  IF length(v_slug) = 0 OR length(v_slug) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_slug');
  END IF;

  IF length(v_client_id) = 0 OR length(v_client_id) > 128 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_client_id');
  END IF;

  IF length(v_author) = 0 OR length(v_author) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_author');
  END IF;

  IF length(v_message) = 0 OR length(v_message) > 1000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_message');
  END IF;

  -- Tentativa de inserção com tratamento de idempotência
  INSERT INTO public.edition_blessings (
    edition_slug,
    client_id,
    author,
    message,
    status,
    created_at
  )
  VALUES (
    v_slug,
    v_client_id,
    v_author,
    v_message,
    'visible',
    now()
  )
  ON CONFLICT (edition_slug, client_id) DO NOTHING
  RETURNING id, client_id, author, message, created_at
  INTO v_row;

  IF v_row.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'persisted', true,
      'duplicate', false,
      'clientId', v_row.client_id,
      'author', v_row.author,
      'message', v_row.message,
      'createdAt', v_row.created_at
    );
  END IF;

  -- Se houve conflito de idempotência, recupera a mensagem existente
  SELECT id, client_id, author, message, created_at
  INTO v_row
  FROM public.edition_blessings
  WHERE edition_slug = v_slug AND client_id = v_client_id
  LIMIT 1;

  IF v_row.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'persisted', true,
      'duplicate', true,
      'clientId', v_row.client_id,
      'author', v_row.author,
      'message', v_row.message,
      'createdAt', v_row.created_at
    );
  END IF;

  RETURN jsonb_build_object('ok', false, 'error', 'insert_failed');
END;
$$;

CREATE OR REPLACE FUNCTION public.list_edition_blessings(
  p_edition_slug text,
  p_limit integer DEFAULT 60
) RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'clientId', client_id,
      'author', author,
      'message', message,
      'createdAt', created_at
    ) ORDER BY created_at DESC
  ), '[]'::jsonb)
  FROM (
    SELECT client_id, author, message, created_at
    FROM public.edition_blessings
    WHERE edition_slug = trim(p_edition_slug) AND status = 'visible'
    ORDER BY created_at DESC
    LIMIT least(greatest(coalesce(p_limit, 50), 1), 100)
  ) q;
$$;

REVOKE ALL ON FUNCTION public.submit_edition_blessing(text,text,text,text), public.list_edition_blessings(text,integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_edition_blessing(text,text,text,text), public.list_edition_blessings(text,integer) TO haxr_memories_lab_runtime;

DO $$ BEGIN IF current_database() <> 'plus_memories_lab' OR current_user <> 'haxr_memories_lab_admin' THEN RAISE EXCEPTION 'Gate 6 target mismatch'; END IF; END $$;

CREATE TYPE public.guest_status AS ENUM ('confirmed','declined');

CREATE TABLE public.events (id uuid PRIMARY KEY CHECK (id='00000000-0000-4000-8000-000000000620'), name text NOT NULL, is_active boolean NOT NULL);

CREATE TABLE public.guests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id), name text NOT NULL, name_normalized text NOT NULL, email text, phone text, qr_token text NOT NULL, status public.guest_status NOT NULL, plus_ones integer NOT NULL CHECK (plus_ones BETWEEN 0 AND 9), guest_notes text, guest_source text NOT NULL, archived_at timestamptz, deleted_at timestamptz, is_incorrect boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());

CREATE UNIQUE INDEX gate6_guest_active ON public.guests(event_id,name_normalized) WHERE archived_at IS NULL AND deleted_at IS NULL AND NOT is_incorrect AND guest_source='edition_rsvp';

CREATE TABLE public.guest_audit_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), guest_id uuid NOT NULL REFERENCES public.guests(id), event_id uuid NOT NULL REFERENCES public.events(id), guest_name text NOT NULL, action text NOT NULL, details text NOT NULL);

CREATE FUNCTION public.generate_guest_qr_token() RETURNS text LANGUAGE sql SET search_path=pg_catalog AS $$ SELECT replace(gen_random_uuid()::text,'-','') $$;

ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;

CREATE POLICY gate6_runtime_rsvp ON public.guests FOR SELECT TO haxr_memories_lab_runtime USING (event_id='00000000-0000-4000-8000-000000000620' AND guest_source='edition_rsvp' AND archived_at IS NULL AND deleted_at IS NULL AND NOT is_incorrect);

GRANT SELECT (name_normalized,email,phone,guest_notes,event_id,guest_source,archived_at,deleted_at,is_incorrect) ON public.guests TO haxr_memories_lab_runtime;

INSERT INTO public.events(id,name,is_active) VALUES ('00000000-0000-4000-8000-000000000620','Fixture RSVP Gate 6',true);

CREATE OR REPLACE FUNCTION public.submit_edition_rsvp(
  p_event_id uuid,
  p_name text,
  p_name_normalized text,
  p_attending boolean,
  p_party_size integer DEFAULT 1,
  p_edition_slug text DEFAULT ''::text,
  p_email text DEFAULT ''::text,
  p_phone text DEFAULT ''::text,
  p_message_for_bride text DEFAULT ''::text,
  p_size text DEFAULT ''::text,
  p_dress_code_confirmed boolean DEFAULT NULL::boolean
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp, 'pg_temp'
AS $function$
DECLARE
  v_event public.events%ROWTYPE;
  v_guest public.guests%ROWTYPE;
  v_name text;
  v_normalized text;
  v_status public.guest_status;
  v_plus_ones integer;
  v_notes text;
  v_created boolean := false;
  v_guest_id uuid;
  v_message text;
  v_size text;
BEGIN
  v_name := trim(coalesce(p_name, ''));
  v_normalized := trim(coalesce(p_name_normalized, ''));
  v_message := left(trim(coalesce(p_message_for_bride, '')), 280);
  v_size := left(trim(coalesce(p_size, '')), 12);

  IF length(v_name) < 2 THEN
    RETURN json_build_object('ok', false, 'error', 'invalid_name');
  END IF;

  IF v_normalized = '' THEN
    RETURN json_build_object('ok', false, 'error', 'invalid_name_normalized');
  END IF;

  SELECT *
  INTO v_event
  FROM public.events
  WHERE id = p_event_id
    AND is_active = true;

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'event_not_found');
  END IF;

  IF p_attending THEN
    IF p_party_size IS NULL OR p_party_size < 1 OR p_party_size > 10 THEN
      RETURN json_build_object('ok', false, 'error', 'invalid_party_size');
    END IF;
    v_status := 'confirmed';
    v_plus_ones := greatest(0, p_party_size - 1);
  ELSE
    v_status := 'declined';
    v_plus_ones := 0;
  END IF;

  v_notes := trim(
    coalesce(nullif(p_edition_slug, ''), 'edition')
    || ' · convite digital · '
    || to_char(now() AT TIME ZONE 'Africa/Maputo', 'YYYY-MM-DD HH24:MI')
  );

  IF v_message <> '' THEN
    v_notes := v_notes || E'\nMensagem: ' || v_message;
  END IF;

  IF v_size <> '' THEN
    v_notes := v_notes || E'\nTamanho: ' || v_size;
  END IF;

  IF p_dress_code_confirmed IS NOT NULL THEN
    v_notes := v_notes || E'\nDress code: '
      || CASE
           WHEN p_dress_code_confirmed THEN 'confirmado (uma peça rosa)'
           ELSE 'não confirmado'
         END;
  END IF;

  SELECT *
  INTO v_guest
  FROM public.guests
  WHERE event_id = p_event_id
    AND guest_source = 'edition_rsvp'
    AND name_normalized = v_normalized
    AND archived_at IS NULL
    AND deleted_at IS NULL
    AND is_incorrect = false
  ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id DESC
  LIMIT 1;

  IF FOUND THEN
    UPDATE public.guests
    SET
      name = v_name,
      email = coalesce(nullif(trim(p_email), ''), email),
      phone = coalesce(nullif(trim(p_phone), ''), phone),
      status = v_status,
      plus_ones = v_plus_ones,
      guest_notes = v_notes,
      updated_at = now()
    WHERE id = v_guest.id
    RETURNING id INTO v_guest_id;
  ELSE
    INSERT INTO public.guests (
      event_id,
      name,
      name_normalized,
      email,
      phone,
      qr_token,
      status,
      plus_ones,
      guest_notes,
      guest_source
    ) VALUES (
      p_event_id,
      v_name,
      v_normalized,
      coalesce(trim(p_email), ''),
      coalesce(trim(p_phone), ''),
      public.generate_guest_qr_token(),
      v_status,
      v_plus_ones,
      v_notes,
      'edition_rsvp'
    )
    RETURNING id INTO v_guest_id;

    v_created := true;
  END IF;

  INSERT INTO public.guest_audit_log (
    guest_id,
    event_id,
    guest_name,
    action,
    details
  ) VALUES (
    v_guest_id,
    p_event_id,
    v_name,
    CASE
      WHEN v_created THEN 'RSVP Edition · novo convidado'
      ELSE 'RSVP Edition · actualizado'
    END,
    CASE
      WHEN p_attending THEN
        'Confirmado via edition ('
        || coalesce(nullif(p_edition_slug, ''), 'convite')
        || ') · '
        || p_party_size::text
        || ' pessoa(s)'
        || CASE WHEN v_message <> '' THEN ' · mensagem' ELSE '' END
        || CASE WHEN v_size <> '' THEN ' · tamanho ' || v_size ELSE '' END
      ELSE
        'Declinou via edition ('
        || coalesce(nullif(p_edition_slug, ''), 'convite')
        || ')'
    END
  );

  RETURN json_build_object(
    'ok', true,
    'guestId', v_guest_id,
    'status', v_status,
    'created', v_created,
    'partySize', CASE WHEN p_attending THEN p_party_size ELSE 0 END,
    'plusOnes', v_plus_ones
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_edition_rsvp(uuid,text,text,boolean,integer,text,text,text,text,text,boolean) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_edition_rsvp(uuid,text,text,boolean,integer,text,text,text,text,text,boolean) TO haxr_memories_lab_runtime;

DO $$ BEGIN IF current_database() <> 'plus_memories_lab' OR current_user <> 'haxr_memories_lab_admin' THEN RAISE EXCEPTION 'Gate 6 target mismatch'; END IF; END $$;

CREATE ROLE haxr_memories_lab_core LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

GRANT CONNECT ON DATABASE plus_memories_lab TO haxr_memories_lab_core;

GRANT USAGE ON SCHEMA public TO haxr_memories_lab_core;

CREATE TABLE public.admin_users (id uuid PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL, role text NOT NULL CHECK(role IN ('OWNER','ADMIN')), permissions text[] NOT NULL DEFAULT '{}', status text NOT NULL CHECK(status IN ('active','suspended')), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), last_login_at timestamptz);

CREATE TABLE public.admin_credentials (admin_user_id uuid PRIMARY KEY REFERENCES public.admin_users(id), credential_version integer NOT NULL CHECK(credential_version>0));

CREATE TABLE public.admin_sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), admin_user_id uuid NOT NULL REFERENCES public.admin_users(id), token_hash char(64) UNIQUE NOT NULL, credential_version integer NOT NULL CHECK(credential_version>0), expires_at timestamptz NOT NULL, revoked_at timestamptz, last_seen_at timestamptz, user_agent text, ip_address text, created_at timestamptz NOT NULL DEFAULT now(), CHECK(expires_at>created_at));

CREATE TABLE public.admin_user_audit_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_user_id uuid REFERENCES public.admin_users(id), target_user_id uuid REFERENCES public.admin_users(id), action text NOT NULL, details jsonb, created_at timestamptz NOT NULL DEFAULT now());

INSERT INTO public.admin_users(id,name,email,role,status) VALUES ('00000000-0000-4000-8000-000000000621','Fixture Operator A','gate6-a@example.invalid','ADMIN','active'),('00000000-0000-4000-8000-000000000622','Fixture Operator B','gate6-b@example.invalid','ADMIN','active');

INSERT INTO public.admin_credentials(admin_user_id,credential_version) SELECT id,1 FROM public.admin_users;

GRANT SELECT ON public.admin_users,public.admin_credentials,public.admin_sessions TO haxr_memories_lab_core;

GRANT INSERT,UPDATE (revoked_at,last_seen_at) ON public.admin_sessions TO haxr_memories_lab_core;

GRANT INSERT ON public.admin_user_audit_log TO haxr_memories_lab_core;

COMMIT;
