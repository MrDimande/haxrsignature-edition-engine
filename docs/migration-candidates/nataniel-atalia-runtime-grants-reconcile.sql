-- =============================================================================
-- HAXR SIGNATURE — RECONCILIAÇÃO DE PRIVILÉGIO MÍNIMO RUNTIME (CANDIDATO P2.2)
-- ESTADO: NÃO EXECUTADO EM PRODUÇÃO (apenas candidato documentado)
-- =============================================================================
--
-- Diferenças observadas entre Neon Preview (ep-super-fire-ayj2jnyh) e Produção (ep-lingering-base-ay6jd085):
-- 1. Preview possui apenas o papel `haxr_edition_runtime` (canlogin=true, rolsuper=false, rolbypassrls=false).
--    Produção possui `edition_runtime` (login) membro de `haxr_edition_runtime`.
-- 2. Produção não possui ainda o índice único `events_edition_registry_key_nonempty_uidx`
--    presente em Preview.
-- 3. Produção mantém políticas legadas `edition_runtime_gifts_insert` e `edition_runtime_gifts_update`
--    em `public.edition_gift_reservations`, embora o runtime já não tenha INSERT/UPDATE na tabela
--    (as gravações passam pela função SECURITY DEFINER `public.reserve_edition_gift`).
-- 4. Em PostgreSQL 18 Preview, `neondb_owner` tinha `admin_option=true` mas `set_option=false`
--    sobre `haxr_edition_runtime`.
--
-- Princípio de menor privilégio (PoLP):
-- - ZERO privilégios administrativos, SUPERUSER, BYPASSRLS ou escrita directa em tabelas para runtime.
-- - Apenas SELECT necessário para idempotência/leitura e EXECUTE nas funções SECURITY DEFINER.

BEGIN;

-- A) Paridade de papel dedicado em ambientes Neon não-produtivos onde `edition_runtime` falte
DO $$
BEGIN
  IF to_regrole('haxr_edition_runtime') IS NOT NULL AND to_regrole('edition_runtime') IS NULL THEN
    CREATE ROLE edition_runtime NOLOGIN NOINHERIT;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO haxr_edition_runtime;
GRANT SELECT ON TABLE public.edition_gift_reservations TO haxr_edition_runtime;
GRANT SELECT ON TABLE public.guests TO haxr_edition_runtime;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.edition_gift_reservations FROM haxr_edition_runtime;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.guests FROM haxr_edition_runtime;
REVOKE ALL ON TABLE public.events FROM haxr_edition_runtime;

REVOKE ALL ON FUNCTION public.reserve_edition_gift(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_edition_gift(text, text, text, text) TO haxr_edition_runtime;

REVOKE ALL ON FUNCTION public.submit_edition_rsvp(
  uuid, text, text, boolean, integer, text, text, text, text, text, boolean
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_edition_rsvp(
  uuid, text, text, boolean, integer, text, text, text, text, text, boolean
) TO haxr_edition_runtime;

DO $$
BEGIN
  IF to_regrole('edition_runtime') IS NOT NULL THEN
    GRANT USAGE ON SCHEMA public TO edition_runtime;
    GRANT haxr_edition_runtime TO edition_runtime;
    GRANT SELECT ON TABLE public.edition_gift_reservations TO edition_runtime;
    GRANT SELECT ON TABLE public.guests TO edition_runtime;
    GRANT EXECUTE ON FUNCTION public.reserve_edition_gift(text, text, text, text) TO edition_runtime;
    GRANT EXECUTE ON FUNCTION public.submit_edition_rsvp(
      uuid, text, text, boolean, integer, text, text, text, text, text, boolean
    ) TO edition_runtime;
  END IF;
END $$;

-- B) Garantir unicidade de registry_key não-vazia em public.events (evitar colisões entre convites)
CREATE UNIQUE INDEX IF NOT EXISTS events_edition_registry_key_nonempty_uidx
  ON public.events (edition_registry_key)
  WHERE (edition_registry_key <> ''::text);

-- C) Remover eventuais políticas residuais de escrita directa do runtime em edition_gift_reservations
DROP POLICY IF EXISTS edition_runtime_gifts_insert ON public.edition_gift_reservations;
DROP POLICY IF EXISTS edition_runtime_gifts_update ON public.edition_gift_reservations;

COMMIT;
