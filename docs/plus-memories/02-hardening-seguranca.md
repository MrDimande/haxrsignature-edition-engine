# Fase 1 — Relatório de Hardening de Segurança (Plus Memories)

**Data:** 2 de Dezembro de 2026  
**Branch:** `feat/plus-memories-core-neidy-jose`  
**Escopo:** Correcção integral das vulnerabilidades críticas no núcleo do Plus Memories com verificação por TDD (RED -> GREEN).

---

## 1. Vulnerabilidades Corrigidas & Evidências

| # | Fragilidade Original | Estado após Hardening | Ficheiros |
|---|---|---|---|
| **1.1** | `POST /api/memories/moderate` permitia pedidos sem credencial e tinha fallback hardcoded (`"haxr-secret-2026"`) | Autenticação obrigatória via `requireMemoriesAdmin(request)` (`Authorization: Bearer <ADMIN_MODERATION_SECRET>` com `timingSafeEqual`), `503` fail-closed se variável ausente, `401` em falta/erro, validação estrita de UUID v4 e acção `approve`/`reject`, `404` quando inexistente ou cross-slug, `Cache-Control: no-store`. | [admin-auth.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/admin-auth.ts), [moderate/route.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/app/api/memories/moderate/route.ts) |
| **1.2** | `GET /api/memories/export-zip` estava totalmente público, expunha ficheiros pendentes, aceitava `table_id` bruto (`Por_Mesa/Mesa_${table_id}`) e descartava silenciosamente falhas de download (`continue`) | Protegido por `requireMemoriesAdmin`, paginação completa até `2500` itens / `500 MB`, política `approved-only` respeitada por omissão, sanitização + bloqueio de *path traversal* (`..`, `/`, `\`), falha ruidosa (`MemoriesExportError` -> `413`/`502`), verificação de `Content-Length`, `MANIFEST.json` com SHA-256 por ficheiro, `Cache-Control: private, no-store`. | [export-zip/route.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/app/api/memories/export-zip/route.ts), [export.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/export.ts) |
| **1.3** | `GET /api/memories/leaderboard` aceitava `?secretKey=` em URL e `x-admin-secret` por comparação simples (`!==`) | Migrado para `requireMemoriesAdmin` (Bearer + comparação em tempo constante + `no-store`). | [leaderboard/route.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/app/api/memories/leaderboard/route.ts) |
| **1.4** | `listMemoriesPhotos` em `NeonDatabaseProvider` e `SupabaseDatabaseProvider` devolvia `moderation_status != 'rejected'` (expondo pendentes) | Provider passa a exigir `moderation_status = ANY($3::text[])` com default `['approved']` (**fail-closed**). Política explícita `galleryModerationPolicy` distingue eventos novos (`approved-only`) do legado histórico de Jessica & Samuel (`legacy-exclude-rejected`). Adicionado endpoint administrativo autenticado `GET /api/memories/admin/photos`. | [neon-provider.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/db/neon-provider.ts), [supabase-provider.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/db/supabase-provider.ts), [gallery.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/gallery.ts), [admin/photos/route.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/app/api/memories/admin/photos/route.ts) |
| **1.5** | Ausência de sessão por evento e protecção Same-Origin/CSRF nas rotas de convidados | Cookies HttpOnly `SameSite=Lax` assinados via HMAC-SHA256 e vinculados ao slug canónico (`haxr_memories_guest_<slug>`), com `role: "guest"`, TTL de 24h, revogação global via `MEMORIES_GUEST_SESSION_VERSION` / `MEMORIES_GUEST_SESSION_REVOKED_BEFORE` e `DELETE /api/memories/session`. Fail-closed (`503`) em produção se `MEMORIES_GUEST_SESSION_SECRET` estiver em falta. Guardião Same-Origin (`Origin`, `Referer`, `Sec-Fetch-Site`). | [guest-session.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/guest-session.ts), [request-security.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/request-security.ts), [session/route.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/app/api/memories/session/route.ts), [client-session.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/client-session.ts) |
| **1.6** | `completeMemoryUpload` consumia o intent antes de verificar R2 ou gravar na DB; `upload.ts` ignorava `opensAt`/`closesAt`, limites do evento e enviava `file.type` vazio no `PUT` | Ordem segura: `getById` (peek) -> validar existência/tamanho/magic bytes em R2 -> persistir na DB (`ON CONFLICT (id) DO NOTHING`) -> só depois consumir atómicamente o intent. Janela temporal (`EVENT_WINDOW_CLOSED`), switches (`UPLOADS_DISABLED`), limites/whitelists por evento e retorno de `resolvedContentType` para o `PUT`. | [upload.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/upload.ts), [upload-intent-store.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/jessica-samuel-wedding/photo-wall/upload-intent-store.ts) |

---

## 2. Verificação PR #42 — Exposição Histórica de Credenciais

Validado no histórico Git da worktree:
- Commit histórico `45e803ebcecd54b5aa046e7e5c98e4b1c2efc13e` introduziu URL literal de `neondb_owner` em `lib/db/live-neon.test.ts` (removida no HEAD actual).
- Evidência complementar no repositório irmão `haxrsignatureweb` (`gate-3h-final-security-containment-report.md`): credencial `neondb_owner` rodada (`28P01` confirmada no segredo antigo) e runtime isolado no role restrito `edition_runtime`.
- Nota: reescrita destrutiva do histórico Git não executada neste ramo sem autorização expressa.

---

## 3. Evidência de Execução de Testes (Pós-Alteração)

- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 erros).
- `npm test`: **PASS** (374/374 testes em 74 suítes).
- Suítes de segurança e núcleo Plus Memories (`security-hardening.test.ts`, `guest-session.test.ts`, `competition.test.ts`, `isolation.test.ts`, `local-progress.test.ts`): **PASS** (32/32 testes; 36/36 somando `upload-integration.test.ts`).
- `npx eslint` nos ficheiros modificados/criados na Fase 1: **PASS** (0 erros, 0 avisos).
- `npm run secret-scan`: **PASS**.
