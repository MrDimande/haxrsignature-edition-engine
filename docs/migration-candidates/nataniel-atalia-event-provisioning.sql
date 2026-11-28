-- =============================================================================
-- HAXR SIGNATURE — ÉDITION · PROVISIONAMENTO DO EVENTO NEON (CANDIDATO P2.2)
-- Casamento: Atália Mabessa & Nataniel Cossa
-- Estado: PREPARADO / NÃO EXECUTAR SEM APROVAÇÃO EXPLÍCITA DE LANÇAMENTO
-- =============================================================================
--
-- Colunas reais verificadas em `public.events` (Produção & Preview):
--   id (uuid PK, default gen_random_uuid())
--   business_id (text NOT NULL -> FK/ref 'haxr-signature')
--   name (text NOT NULL -> 'Edition · Casamento · Atália & Nataniel')
--   type (event_type NOT NULL -> 'wedding')
--   date (date NULL -> '2026-12-05')
--   location (text NOT NULL -> 'Xai-Xai & Bairro do Fomento Sial, Maputo, Moçambique')
--   notes (text NOT NULL -> inclui slug público 'atalianatanielswedding' e 2 momentos)
--   is_active (boolean NOT NULL)
--   edition_registry_key (text NOT NULL -> 'nataniel-atalia-midnight-rose')
--   operational_phase (text NULL -> 'planning')
--
-- Campos de domínio que NÃO são colunas em `public.events` (geridos fora da tabela):
--   - Slug público ('atalianatanielswedding'): data/invitations.ts, Core registry.ts & allowlists
--   - Timezone ('Africa/Maputo'): lib/nataniel-atalia-wedding/event-details.ts & RPC now() AT TIME ZONE 'Africa/Maputo'
--   - Binding env var ('EDITION_EVENT_NATANIEL_ATALIA_ID'): variável Vercel com o UUID gerado abaixo

-- 1) PREFLIGHT READ-ONLY (executar antes para verificar zero conflitos):
-- SELECT id, name, type, date, edition_registry_key, is_active
--   FROM public.events
--  WHERE edition_registry_key = 'nataniel-atalia-midnight-rose'
--     OR name = 'Edition · Casamento · Atália & Nataniel';
--
-- SELECT EXISTS (SELECT 1 FROM public.businesses WHERE id = 'haxr-signature') AS business_ok;

-- 2) OPERAÇÃO IDEMPOTENTE DE PROVISIONAMENTO (executar com owner apenas no lançamento):
-- Gerar um UUID v4 novo e exclusivo antes de correr (NUNCA reutilizar UUID de outro casamento):
--   ex.: \set target_event_id '<NOVO_UUID_V4_GERADO>'
BEGIN;

DO $$
DECLARE
  v_existing_id uuid;
  v_new_id uuid := gen_random_uuid();
BEGIN
  -- Serializar execuções concorrentes mesmo antes da existência do índice único em Produção
  PERFORM pg_advisory_xact_lock(hashtext('provision:nataniel-atalia-midnight-rose'));

  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = 'haxr-signature') THEN
    RAISE EXCEPTION 'Organização haxr-signature inexistente em public.businesses';
  END IF;

  SELECT id
    INTO v_existing_id
    FROM public.events
   WHERE edition_registry_key = 'nataniel-atalia-midnight-rose'
   LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RAISE NOTICE 'Evento já provisionado (idempotente): id=%', v_existing_id;
  ELSE
    INSERT INTO public.events (
      id,
      business_id,
      name,
      type,
      date,
      location,
      notes,
      is_active,
      edition_registry_key,
      operational_phase
    )
    VALUES (
      v_new_id,
      'haxr-signature',
      'Edition · Casamento · Atália & Nataniel',
      'wedding',
      DATE '2026-12-05',
      'Xai-Xai (05/12/2026) & Bairro do Fomento Sial, Maputo (06/12/2026)',
      'slug=atalianatanielswedding; timezone=Africa/Maputo; momentos=Casamento 05/12/2026 + Xiguiane 06/12/2026; colecao=Midnight Blue & Dusty Rose',
      false, -- manter inactivo (fail-closed) até activação explícita pós-binding/deploy
      'nataniel-atalia-midnight-rose',
      'planning'
    );
    RAISE NOTICE 'Evento provisionado com sucesso (inactivo até GO): id=%', v_new_id;
  END IF;
END $$;

COMMIT;

-- 3) VERIFICAÇÃO POSTERIOR (obrigatória antes de bindar EDITION_EVENT_NATANIEL_ATALIA_ID):
-- SELECT id, business_id, name, type, date, is_active, edition_registry_key, operational_phase
--   FROM public.events
--  WHERE edition_registry_key = 'nataniel-atalia-midnight-rose';

-- 4) ACTIVAÇÃO NO MOMENTO DO GO-LIVE:
-- UPDATE public.events
--    SET is_active = true, updated_at = now()
--  WHERE edition_registry_key = 'nataniel-atalia-midnight-rose'
--  RETURNING id, is_active;

-- 5) ROLLBACK SEGURO (desactivar imediatamente sem perder dados recebidos; só fazer DELETE se zero convidados/reservas):
-- UPDATE public.events
--    SET is_active = false, updated_at = now()
--  WHERE edition_registry_key = 'nataniel-atalia-midnight-rose'
--  RETURNING id, is_active;
