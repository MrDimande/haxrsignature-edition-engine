# QA — Matriz de Testes e Controlo de Regressões (Plus Memories · Renaissance)

**Data:** 2 de Dezembro de 2026  
**Branch:** `feat/plus-memories-core-neidy-jose`  
**Worktree Isolado:** `C:\project-x\edition-plus-memories-neidy-jose-wt`

---

## 1. Resumo de Execução Pós-Última Edição de Código

| Verificação | Comando Exacto | Resultado | Detalhe Observado |
|---|---|---|---|
| **TypeScript** | `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit `0`) | `0` erros de tipos em todo o projecto. |
| **Suite Unitária & Segurança** | `npm test` | **PASS** (exit `0`) | **420/420** testes aprovados em **84** suites (`0` falhados, `0` saltados, `27.1s`). Inclui `security-hardening.test.ts`, `guest-session.test.ts`, `multi-event-core.test.ts`, `neidy-jose-edition.test.ts`, `qr.test.ts`, `concurrency-and-regression.test.ts`, `isolation.test.ts`, `blessings.test.ts`, `rsvp`, `gifts` e `control-plane`. |
| **ESLint (Core & Edição Neidy & José)** | `npx eslint engines/plus-memories lib/memories lib/db app/api/memories app/[slug]/memorias data/invitations.ts ...NeidyJose* scripts/generate-neidy-jose-qr.ts` | **PASS** (exit `0`) | `0` erros (`3` avisos esperados `@next/next/no-img-element` para pré-visualização blob local e signed URLs dinâmicas). |
| **ESLint Global do Repositório** | `npm run lint` | **FAIL (pré-existente fora de âmbito)** | Exit `1`: `16` erros `react/no-unescaped-entities` pré-existentes (`BabyAyllaLocation.tsx` e `engines/true-theme/profiles/primavera-lobolo/memories/*`). Nos 2 ficheiros legados de `primavera-lobolo` onde se adicionou sessão/same-origin, foram introduzidos **0** erros novos. |
| **Scan de Segredos** | `npm run secret-scan` | **PASS** (exit `0`) | `secret-scan ok` — zero segredos ou chaves privadas expostas. |
| **Build de Produção** | `npm run build` (`Next.js 15.5.19`) | **PASS** (exit `0`) | Compilação concluída e `69/69` páginas estáticas geradas (`/[slug]/memorias` First Load JS `181 kB`). |
| **E2E & Visual QA (Playwright)** | `node verify-memories-preview.mjs` contra `next start` | **PASS** (exit `0`) | **11/11** verificações aprovadas, `0` page errors, `0` overflows horizontais, `0` console errors em `/neidyejosewedding/memorias`. |

---

## 2. Cobertura Funcional e de Segurança Verificada

| Categoria | Cenários Validados | Evidência |
|---|---|---|
| **Autenticação Admin (`requireMemoriesAdmin`)** | Rejeição Bearer inválida/ausente (`401`), fail-closed (`503`) quando `ADMIN_MODERATION_SECRET` ausente, comparação `timingSafeEqual`, header `Cache-Control: no-store`. | `lib/memories/security-hardening.test.ts`, `lib/memories/admin-auth.ts` |
| **Sessão de Convidado & Origem** | Cookie HMAC-SHA256 `HttpOnly; SameSite=Lax` isolado por slug (`haxr_memories_guest_<slug>`), validação de expiração/versão (`MEMORIES_GUEST_SESSION_VERSION` / `REVOKED_BEFORE`), bloqueio `Sec-Fetch-Site: cross-site` e mismatches de `Origin`/`Referer`, falha `503` em Produção sem segredo. | `lib/memories/guest-session.test.ts`, Playwright (`POST /api/memories/session` `200`) |
| **Integridade de Upload & Concorrência** | Validação antes de consumir `intent`, persistência DB antes do consumo, rejeição de dupla submissão simultânea (`ON CONFLICT DO NOTHING` / `checkPhotoExists`), `EVENT_WINDOW_CLOSED`, kill switches (`UPLOADS_DISABLED`, `HAXR_STORAGE_WRITE_FREEZE=true`), `resolvedContentType` para telemóveis sem MIME e magic bytes binários via `Range: bytes=0-511`. | `lib/memories/security-hardening.test.ts`, `lib/memories/concurrency-and-regression.test.ts` |
| **Exportação ZIP & Anti-Path Traversal** | Limite `2500` itens / `500 MB`, erro `MemoriesExportError` (`EXPORT_LIMIT_EXCEEDED` `413`, `EXPORT_DOWNLOAD_FAILED` / `EXPORT_TRUNCATED_DOWNLOAD` `502`), sanitização de caminhos contra `../` e bytes nulos, geração de `MANIFEST.json` com hash SHA-256. | `lib/memories/security-hardening.test.ts`, `lib/memories/export.ts` |
| **Isolamento Multi-Evento (`ONE CORE`)** | Galeria pública `approved-only` para Neidy & José vs preservação `legacy-exclude-rejected` em Jessica & Samuel, chaves `localStorage`/`IndexedDB` prefixadas por slug, `tablePolicy: "none"` bloqueando `?mesa=` injectado em Neidy & José, fila offline honesta (`GUARDADO NO TELEMÓVEL` sem falso progresso `0 de 12`). | `lib/memories/multi-event-core.test.ts`, `lib/memories/neidy-jose-edition.test.ts`, `lib/memories/concurrency-and-regression.test.ts` |
| **QR Codes Oficiais** | Verificação pixel-a-pixel SVG (`2490` bytes) e PNG (`1024×1024`, `8446` bytes) da URL `https://edition.haxrsignature.com/neidyejosewedding/memorias` (`37×37` módulos, ECC `Q`, quiet zone `4`, `moduleMatchRatio = 1.0`). | `lib/memories/qr.test.ts` |

---

## 3. Registo Honesto de Exclusões e Bloqueios Controlados

- **Live Neon / R2 Tests (`live-neon.test.ts`):** Mantidos fora de execução directa neste ambiente isolado sem credenciais de produção (em estrita observância da regra de não usar credenciais de produção nem executar escritas em DB/R2 de produção). Todos os novos métodos de `NeonDatabaseProvider` foram validados via `queryFn` injectável em suite automatizada.
- **Erros de Consola em `/neidyejosewedding` Preview Local:** Observados `2` erros HTTP `500` na consola do browser exclusivamente em `/neidyejosewedding` causados por `/api/blessings` quando `DATABASE_URL` está intencionalmente ausente no worktree local; em `/neidyejosewedding/memorias` registaram-se **0 erros** de consola e **0** `pageerror`.
