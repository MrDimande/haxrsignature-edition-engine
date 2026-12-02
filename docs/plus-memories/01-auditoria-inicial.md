# Relatório de Auditoria Inicial — HAXR Plus Memories · Renaissance (Gate 0)

**Data:** 02 de Dezembro de 2026  
**Repositório Principal:** `https://github.com/MrDimande/haxrsignature-edition-engine.git`  
**Repositório Complementar (consulta):** `https://github.com/MrDimande/haxrsignatureweb.git`  
**SHA do Baseline (`origin/main`):** `9034f6f6d549b2c903862eb44875606ddc1df599`  
**Branch da Missão:** `feat/plus-memories-core-neidy-jose`  
**Worktree Isolada:** `C:\project-x\edition-plus-memories-neidy-jose-wt`

---

## 1. Estado do Git, Branches e Estratégia de Isolamento

- O checkout principal (`C:\project-x\projecto_haxrsignature`) encontra-se na branch `feature/reconstrucao-convite-vania-fabiao` (`a5bae365ea232b5836887dc1c4a5f566ce834642`) com alterações locais não commitadas e ficheiros novos de outra frente de trabalho. **Nenhuma alteração local existente foi tocada, eliminada ou incorporada.**
- O `main` local no checkout principal aponta para `070aa3852b6729830b553ec7a53752726d151e31` (ancestral de `origin/main` após `git fetch origin`).
- O `origin/main` canónico encontra-se em `9034f6f6d549b2c903862eb44875606ddc1df599` (`feat(alexandrina-kenneth): replace wedding soundtrack with Ben Fuller - If I Got Jesus (#55)`).
- Foi criada uma worktree isolada em `C:\project-x\edition-plus-memories-neidy-jose-wt` na nova branch `feat/plus-memories-core-neidy-jose` a partir de `origin/main`, com junction de `node_modules` e sem ficheiros `.env*` de produção.
- A branch histórica do PR #39 (`origin/codex/plus-memories-product-engine`, `b2ffe46`) foi inspeccionada apenas como referência de engenharia (contém `lib/memories/admin-auth.ts`, geração de QR e conceitos de fases/standalone acoplados a Supabase), não sendo alvo de merge.

---

## 2. Mapa da Arquitectura Actual do Plus Memories

### 2.1 Camada de Dados, Storage e Configuração (Edition Engine)
- **Catálogo de eventos:** `data/invitations.ts` (define `INVITATIONS`, `MemoriesVariant` = `"traditional-memories" | "plus-memories"`, e entrada `neidyejosewedding` com `status: "active"`, `theme: "neidy-jose-vinculo"`, `EDITION_EVENT_NEIDY_JOSE_ID`).
- **Configuração de memórias:** `lib/memories/config.ts` (`resolveMemoriesConfig`, `PLUS_MEMORIES_CHALLENGE_WHITELIST` fixo de `"01"` a `"12"`, defaults hardcoded).
- **Pipeline de Upload & Galeria & Exportação & Competição:**
  - `lib/memories/upload.ts` (`createMemoryUploadIntent`, `completeMemoryUpload`)
  - `lib/memories/gallery.ts` (`listMemories`)
  - `lib/memories/export.ts` (`generateMemoriesZip`)
  - `lib/memories/leaderboard.ts` (`calculateLeaderboardFromPhotos`, `getMemoriesLeaderboard`, `getParticipantProgress`)
  - `lib/jessica-samuel-wedding/photo-wall/validation.ts` (magic bytes, MIME, limites, paths)
  - `lib/jessica-samuel-wedding/photo-wall/upload-intent-store.ts` (`EditionPhotoUploadIntentRepository` -> `getEditionDatabaseProvider()`)
- **Base de Dados Canónica (Neon PostgreSQL):**
  - `lib/db/config.ts`, `lib/db/neon-client.ts`, `lib/db/neon-provider.ts`, `lib/db/index.ts`, `lib/db/types.ts`
  - Tabelas em produção (`supabase/migrations/*`): `wedding_photos`, `photo_upload_intents`, `api_rate_limits` (via `check_api_rate_limit`). Role runtime: `edition_runtime` (DML sem DDL, sem `DELETE` em `photo_upload_intents`).
- **Storage Canónico (Cloudflare R2):**
  - `lib/memories/storage/r2-provider.ts`, `factory.ts`, `freeze.ts`, `path-security.ts`
  - Bucket privado `wedding-photos` (ou `CLOUDFLARE_R2_BUCKET_NAME`), acesso via S3 Presigned PUT/GET URLs, kill switch global de escrita `HAXR_STORAGE_WRITE_FREEZE=true`.

### 2.2 Rotas API e Páginas
- `app/[slug]/memorias/page.tsx` + `layout.tsx`
- `app/api/memories/route.ts` (GET galeria)
- `app/api/memories/upload-intent/route.ts` (POST intent)
- `app/api/memories/complete/route.ts` (POST conclusão)
- `app/api/memories/moderate/route.ts` (POST moderação)
- `app/api/memories/export-zip/route.ts` (GET exportação ZIP)
- `app/api/memories/leaderboard/route.ts` (GET classificação)
- `app/api/memories/progress/route.ts` (GET progresso individual)
- Legado paralelo em uso apenas por regressão/Photo Wall: `app/api/wedding-photos/*` e `lib/jessica-samuel-traditional/memories/*`.

### 2.3 Interface (UI)
- `engines/true-theme/profiles/jessica-samuel-wedding/memories/*` (`PlusMemoriasExperience`, `PlusMemoriasIntro`, `PlusMemoriasChallengeGrid`, `PlusMemoriasCaptureModal`, `PlusMemoriasLiveGallery`, `PlusMemoriasProgress`, `PlusMemoriasCompetitionOptIn`, `PlusMemoriasCompletionModal`, `PlusMemoriasToast`, `PlusMemoriasFooter`, `plus-memorias-*.ts`)
- `engines/true-theme/profiles/primavera-lobolo/memories/*` (`MemoriasExperience`, etc.)
- `engines/true-theme/profiles/neidy-jose-o-vinculo-perfeito/*` (convite actual de Neidy & José: `NeidyJoseExperience.tsx`, `NeidyJoseHero.tsx`, `NeidyJoseOurThread.tsx`, `NeidyJoseParents.tsx`, `NeidyJoseScripture.tsx`, `NeidyJoseTheWeddingDay.tsx`, `NeidyJoseCelebration.tsx`, `NeidyJoseRsvp.tsx`, `NeidyJoseBlessings.tsx`, `NeidyJoseClosing.tsx`, `NeidyJoseFloatingNav.tsx`).

---

## 3. Inventário de Riscos Classificados (Validados no HEAD `9034f6f`)

| ID | Severidade | Ficheiro / Módulo | Vulnerabilidade / Gap Confirmado |
| :--- | :---: | :--- | :--- |
| **SEC-01** | **CRÍTICA** | `app/api/memories/moderate/route.ts` | Bypass total de autenticação quando `secretKey` é omitido (`if (secretKey && ...)`), segredo fallback hardcoded `"haxr-secret-2026"`, comparação não constant-time, aceitação de segredo no body e ausência de validação estrita do campo `action`. |
| **SEC-02** | **CRÍTICA** | `app/api/memories/export-zip/route.ts`, `lib/memories/export.ts` | Endpoint `GET /api/memories/export-zip` totalmente público sem qualquer autenticação. Exportação inclui fotos `pending`, depende de `WEDDING_TABLES`/`PLUS_MEMORY_CHALLENGES` de Jessica & Samuel, permite potencial traversal em `table_id`, limita silenciosamente a 1000 registos e omite erros de download sem manifesto. |
| **SEC-03** | **CRÍTICA** | `lib/db/neon-provider.ts`, `lib/db/supabase-provider.ts`, `lib/memories/gallery.ts` | `listMemoriesPhotos` filtra `moderation_status != 'rejected'`, expondo memórias `pending` na galeria pública mesmo com `moderationRequired: true`. Necessária estratégia explícita de compatibilidade para o corpus histórico de Jessica & Samuel (147 itens). |
| **SEC-04** | **ALTA** | `app/api/memories/leaderboard/route.ts` | Aceita segredo via query string (`?secretKey=`) e `x-admin-secret` com comparação `!==`; deve unificar para Bearer-only + `timingSafeEqual`. |
| **SEC-05** | **ALTA** | `app/api/memories/*`, `lib/memories/*` | Ausência de sessão opaca de convidado com âmbito por evento e verificação Same-Origin/CSRF nas mutações; ausência de canais admin separados para listar pendentes/rejeitados. |
| **SEC-06** | **ALTA** | `lib/memories/upload.ts`, `lib/memories/config.ts`, `plus-memorias-upload.ts` | Janela temporal (`opensAt`/`closesAt`) e kill switches granulares não são aplicados; `tableId` não valida contra mesas do evento; `challengeId` fixo em `"01".."12"`; `consumeUploadIntent` é executado antes da verificação em R2 (risco de perda de intent em falha transitória); `uploadPlusMemory` envia `file.type` potencialmente vazio em PUT assinado. |
| **SEC-07** | **ALTA** | `PlusMemoriasCaptureModal.tsx`, `PlusMemoriasExperience.tsx`, `plus-memorias-offline-queue.ts` | Ausência de consentimento informado pré-upload; falsa mensagem de sucesso (`MOMENTO GUARDADO` + progresso incrementado) quando o item fica apenas na fila offline IndexedDB; fila offline sem lock/filtro estrito por evento em processamento concorrente; `maxLength={240}` na UI vs `200` no servidor; uso de ícones banidos (`Sparkles`, `Trophy`). |
| **SEC-08** | **MÉDIA** | Histórico Git (`45e803e` / PR #42) | Credencial `neondb_owner` esteve hardcoded em `lib/db/live-neon.test.ts` no commit `45e803e`. Já foi removida no HEAD, rotacionada via Neon API e desacoplada para `edition_runtime`, mas o valor histórico permanece nos objectos Git antigos (reescrita não autorizada). |
| **ARCH-01** | **ALTA** | `engines/true-theme/profiles/jessica-samuel-wedding/memories/*` | Acoplamento visual e funcional a Jessica & Samuel (nomes, monograma, data `2026-08-15`, 21 mesas francesas, paleta vinho/champagne, 12 desafios fixos). |
| **DATA-01** | **MÉDIA** | Neidy & José Seating / Mesas | Nenhuma fonte oficial de mesas para `neidyejosewedding` existe nos repositórios `edition-engine` ou `haxrsignatureweb`. QR por mesa fica explicitamente pendente; apenas QR geral será entregue. |

---

## 4. Resultados do Baseline Técnico (`origin/main` @ `9034f6f`)

| Verificação | Comando | Estado | Detalhes Observados |
| :--- | :--- | :---: | :--- |
| **Secret Scan** | `npm run secret-scan` | **PASS** | `secret-scan ok` (exit 0) |
| **TypeScript** | `npm run typecheck` | **PASS** | `tsc --noEmit` (exit 0, 0 erros) |
| **ESLint** | `npm run lint` | **FAIL (Preexistente)** | Exit 1: 16 erros e 17 warnings preexistentes (2 erros em `BabyAyllaLocation.tsx`, 14 erros `react/no-unescaped-entities` em `primavera-lobolo/memories/*`, 4 warnings em `PlusMemoriasCaptureModal.tsx` / `PlusMemoriasLiveGallery.tsx`). |
| **Suite Oficial** | `npm test` | **PASS (com 1 skip interno)** | 374 testes em 74 suites reportados como pass (exit 0). Nota: `lib/db/live-neon.test.ts` executou skip interno por ausência intencional de `DATABASE_URL`/`.env.neon.local` na worktree isolada. |
| **Testes Extra `lib/memories`** | `node --import tsx --test lib/memories/competition.test.ts lib/memories/isolation.test.ts lib/memories/local-progress.test.ts` | **PASS** | 15 testes em 3 suites passaram (não estavam listados em `package.json`). |
| **Suite Live** | `npm run test:blessings-live` | **BLOCKED (Proibido)** | Excluído explicitamente conforme regra de não testar contra produção. |
| **Build Produção** | `npm run build` | **PASS** | `next build` exit 0; 64/64 páginas estáticas geradas. |

*Nota adicional:* `lib/jessica-samuel-wedding/photo-wall/photo-wall.test.ts` não integra o glob de `npm test` e contém asserção histórica incompatível (`enabled === false` vs `enabled: true` no config). Não alterar fora do âmbito.

---

## 5. Plano de Execução e Ficheiros a Intervencionar

1. **Fase 1 (Security Hardening):**
   - Criar `lib/memories/admin-auth.ts` (Bearer-only, `timingSafeEqual`, fail-closed `503`/`401`, `no-store`) e aplicar em `moderate`, `export-zip`, `leaderboard` e novo endpoint de moderação/leitura admin `app/api/memories/admin/photos/route.ts`.
   - Criar `lib/memories/guest-session.ts` + `app/api/memories/session/route.ts` (sessão opaca assinada HMAC por evento + validação Same-Origin nas mutações + rotação/revogação por versão/epoch).
   - Endurecer `lib/db/neon-provider.ts` e `lib/db/supabase-provider.ts` para filtrar `'approved'` por defeito (mantendo política explícita para legado histórico documentado de Jessica & Samuel).
   - Endurecer `lib/memories/export.ts` (moderação respeitada, sanitização estrita de caminhos, limite seguro, manifesto de integridade JSON com falhas explícitas sem omissão silenciosa).
   - Endurecer `lib/memories/upload.ts` (janelas temporais, kill switches granulares por evento, desafios e mesas por evento, peek + idempotência + verificação R2 antes de consumir intent, resolução de Content-Type no PUT).
   - Implementar consentimento informado explícito na UI alinhado com `docs/legal/plus-memories-ugc-terms.md`.
2. **Fase 2 (Multi-Event Core Generalization):**
   - Expandir `lib/memories/config.ts` e `data/invitations.ts` para configuração tipada completa por evento (identidade, paleta/tokens, tipografia, datas/timezone, janela de cápsula do tempo, desafios, mesas, política de galeria, kill switches, competição, limites de ficheiro).
   - Parametrizar os componentes `PlusMemorias*` (mantendo o perfil visual e funcional de Jessica & Samuel intacto).
   - Isolar e corrigir fila offline e progresso local (sem falsos sucessos), adicionar paginação progressiva na galeria (`cursor`/`limit` e `preload="none"` em vídeos).
3. **Fase 3 (Neidy & José Wedding Edition):**
   - Configurar `neidyejosewedding` em `data/invitations.ts` e `lib/memories/events/neidy-jose.ts` (12 desafios oficiais + momento livre, limites conservadores adequados a conectividade móvel, competição desactivada por defeito até aprovação, cápsula do tempo 7 dias pós-casamento, consentimento informado).
   - Criar tema visual de Alta-Costura Digital fiel ao convite original (`#0A211A`, `#2D5A4C`, `#CBB994`, `#FCFDFC`, `#F7F3EB`, `Great Vibes` + `Cormorant Garamond` + `Inter`, monograma oficial `/images/neidy-jose/monogram-nj-transparent.png`, respeitando `prefers-reduced-motion` e ícones nobres).
4. **Fase 4 (Integração no Convite + QR Code):**
   - Integrar secção editorial discreta "EU ESPIO…" em `NeidyJoseExperience.tsx` (e item no `NeidyJoseFloatingNav.tsx` se apropriado), condicionada à activação da feature e janela temporal, preservando intactos RSVP, mural, áudio e programa.
   - Gerar QR geral oficial (`SVG` e `PNG` de alta resolução) para `https://edition.haxrsignature.com/neidyejosewedding/memorias` com validação por descodificador independente. Documentar ausência de lista oficial de mesas.
5. **Fases 5–9 (Infraestrutura/Custos, QA Matriz Completa, Preview/Screenshots Locais, Runbook & Rollback, Documentação & Go/No-Go).**

---

## 6. Decisão do Gate 0

**ESTADO:** PASS (sem bloqueadores críticos para desenvolvimento isolado).  
**PRÓXIMA ACÇÃO:** Prosseguir para a **Fase 1 — Security Hardening** seguindo estritamente TDD (testes de falha primeiro, implementação mínima segura, verificação completa).
