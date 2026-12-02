# Fase 5 — Verificação de Infra-estrutura Neon, Cloudflare R2 e Vercel

**Data:** 2 de Dezembro de 2026  
**Regra de Segurança:** Verificação documental e de código **exclusivamente em leitura**. ZERO escritas, migrações ou chamadas live contra produção sem autorização expressa.

---

## 1. Cloudflare R2 Storage

Confirmado via `gate-3h-e2-edition-r2-integration-report.md` e código em [lib/memories/storage/](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/storage/r2-provider.ts):
- **Provedor Activo:** `STORAGE_PROVIDER = "r2-s3"` (`CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_ENDPOINT`, credenciais `CLOUDFLARE_R2_ACCESS_KEY_ID` / `CLOUDFLARE_R2_SECRET_ACCESS_KEY`).
- **Contrato Signed PUT Browser ↔ R2:** Assinatura restrita a `ContentType` (`AllowedMethods: PUT`, `AllowedHeaders: Content-Type`). Cliente envia `resolvedContentType` para resolver falha de `File.type === ""` em telemóveis.
- **Inspecção Bounded:** `HeadObject` + `GetObject` com `Range: "bytes=0-511"` valida magic bytes sem carregar vídeos de 60 MB na RAM serverless da Vercel.
- **Isolamento por Prefixo:** `neidyejosewedding/${photoId}/original.${ext}` garantido por `assertCanonicalStoragePath`.
- **Atenção Crítica para Go-Live:** Os relatórios históricos mostram `HAXR_STORAGE_WRITE_FREEZE = true` em Produção. Antes do casamento de 5 de Dezembro, a equipa ops terá de alterar `HAXR_STORAGE_WRITE_FREEZE=false` com autorização expressa.

---

## 2. Neon PostgreSQL (`edition_runtime`)

Confirmado via `gate-3h-e5b-edition-neon-metadata-cutover-report.md` e [20261001120000_edition_runtime_least_privilege.sql](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/supabase/migrations/20261001120000_edition_runtime_least_privilege.sql):
- **Branch Produção:** `ep-lingering-base-ay6jd085` (endpoint pooled `us-east-2`), ligação `sslmode=verify-full` garantida em `lib/db/neon-client.ts`.
- **Role Menor Privilégio (`edition_runtime`):** Possui `SELECT`, `INSERT`, `UPDATE` em `wedding_photos` e `photo_upload_intents` + `EXECUTE` em `check_api_rate_limit`. **Sem** `DELETE` e **sem** DDL.
- **Zero Alterações de Schema Necessárias:** Toda a evolução (listagem administrativa, contagem por estado, peek de intent, filtragem `moderation_status = ANY($3::text[])`) usa exclusivamente tabelas e colunas já existentes em produção.

---

## 3. Variáveis Obrigatórias Antes da Activação em Produção

Para activação segura em Vercel (`Production`):
1. `ADMIN_MODERATION_SECRET` — segredo longo aleatório (obrigatório; rotas admin falham com HTTP `503` se ausente).
2. `MEMORIES_GUEST_SESSION_SECRET` — segredo HMAC-SHA256 distinto do admin (`>= 32` chars; emissão/validação de sessão de convidado falha com HTTP `503` se ausente em Produção).
3. `MEMORIES_GUEST_SESSION_VERSION=1` — rotação imediata de tokens em caso de incidente.
4. `HAXR_STORAGE_WRITE_FREEZE=false` — apenas quando autorizado para abertura de uploads (actualmente `true` em Produção segundo `gate-3h-e5b`).
5. `STORAGE_PROVIDER=r2-s3` e `DATABASE_PROVIDER=neon` — preservados do cutover existente.
