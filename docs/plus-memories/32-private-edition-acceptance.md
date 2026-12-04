# Plus Memories Private Edition — Final Acceptance

**NO-GO.** Opção C para planeamento. A abertura da Cápsula do Tempo pós-casamento depende de aprovação futura.

## Alterações

- Camada PostgreSQL candidata para emitir e trocar credenciais individuais aleatórias de uso único. O consumo e a criação da sessão acontecem na mesma operação SQL. Os valores guardados são digests separados por tipo. As sessões têm expiração e revogação por participante e evento.
- Matriz candidata: convidado submete, anfitrião consulta o álbum e operador consulta e modera. A entrada individual e as rotas de álbum ainda requerem integração HTTP, limitação de tentativas, entrega verificada e ligação à ponte Core.
- Calendário candidato: envio durante 14 dias desde a abertura e referência de retenção 90 dias após o fecho. O cálculo mantém retenção separada do controlo de submissões. A visualização, entrega integral, remoção verificada e eventual eliminação exigem configuração e aprovação próprias. Uso comercial exige consentimento separado.
- A contenção e o convite público permanecem como no Gate 7. Narrativa candidata para a página privada: “O dia passou. O amor permanece. E as memórias continuam a escrever a nossa história.” A adaptação dos 12 desafios e do Momento Livre e a submissão de ficheiros pela identidade nova permanecem pendentes.

## Evidência e bloqueadores

- Regressão Edition 451/451 sem testes live, TypeScript PASS, lint dirigido PASS, secret scan PASS e build 69/69.

- PostgreSQL real em loopback, com dados sintéticos e tabela temporária: passou emissão, recusa de visitante, reutilização, isolamento entre eventos, matriz de papéis, expiração, revogação, janela de envio e cálculo de retenção. A transacção foi revertida e o servidor descartável foi parado.

- Neon confirmou o projecto de laboratório `red-bird-02997914`, branch independente `br-shiny-moon-be4evbzn`. A ligação de laboratório autenticou o papel esperado e identificou a base correcta. O teste parou com SQLSTATE 42501 ao criar uma tabela temporária como papel de execução.
- A revisão automática recusou criar a tabela persistente e conceder permissões no laboratório sem confirmação específica. Não foi aplicada a migração. Para a validação hospedada, o administrador do laboratório deve confirmar expressamente a aplicação de `30-private-access-lab.sql` ao destino indicado e o grant limitado à tabela para o papel de execução.
- Core–Edition, HTTPS, cookies, CORS, nova identidade hospedada, upload real, moderação, integridade, exportação e álbum privado continuam por validar com o novo fluxo. Os 17 passos históricos são evidência do Gate 6. A nova aceitação exige verificar novamente o isolamento e o carácter sintético dos dados antes de ensaiar o fluxo completo.
- Revisão visual, políticas de acesso, consentimento, retenção, remoção, iPhone/Safari, Android/Chrome e QR impresso aguardam aceitação humana.
- Baseline Edition `7ee053e22a4a7fe1b1e81522753e1abde243571e`. HEAD Core `34f33d3317edaae187140c00dc5c1cb79cf6f936`. Alterações locais na worktree Edition.

## Actualização — esquema e rotas em laboratório

A migration 30 foi aplicada em transacção por `haxr_memories_lab_admin`, no projecto `red-bird-02997914`, branch `br-shiny-moon-be4evbzn`, compute `ep-cool-butterfly-bel7hcb8`, base `plus_memories_lab`. O preflight encontrou branch raiz, nenhum foreign server e nenhuma extensão de ligação remota. Os registos de convidados e operadores usam domínios sintéticos e as fotografias têm marcadores de fixture. O bucket lógico legado `wedding-photos` é um discriminador das intenções. As operações R2 do ensaio foram fixadas ao bucket físico isolado.

A consulta efectiva confirmou RLS activa e forçada, ownership administrativo, SELECT, INSERT em colunas de emissão e UPDATE nas colunas de consumo, sessão e revogação. O runtime não tem CREATE no schema, DELETE, TRUNCATE ou UPDATE na coluna de papel. A matriz de acesso passou também em Neon real com fixtures revertidas. Uma inserção noutro evento foi recusada pela RLS com SQLSTATE 42501.

As novas rotas de laboratório tratam emissão administrativa, revogação, troca e álbum de anfitrião. Os endpoints existentes de upload exigem a sessão privada e uma prova de associação entre a intenção e o participante na conclusão. O guard restringe o novo fluxo ao alvo de laboratório e ao loopback. A UI pública continua a apresentar a contenção. A bridge Core existente permanece disponível para moderação. Os três testes de regressão da bridge Core passaram. A ligação da emissão ao Core e a nova aceitação real de operadores pela bridge permanecem pendentes.

TypeScript, lint dirigido, scanner de segredos e regressão local 451/451 passaram. O build gerou 72/72 páginas estáticas. Preview hospedado, aceitação humana, entrega verificada de credenciais, UI de submissão privada, política de consentimento e ensaios físicos permanecem pendentes. Não houve publicação.

### Ensaios reais desta execução

- No Neon/R2 reais com Edition em loopback, uma única das duas trocas concorrentes consumiu a credencial. A reutilização, a sessão revogada, a sessão genérica, a leitura de álbum por convidado e o acesso cruzado foram recusados. A sessão do anfitrião consultou o álbum privado.
- A fotografia sintética de 5 MiB foi submetida, confirmada de forma idempotente, excluída antes da aprovação e moderada via Studio da Edition. O conteúdo em revisão e após leitura de anfitrião coincidiu em SHA-256. O PUT condicional repetido recebeu HTTP 412. A conclusão sem prova foi recusada.
- O ensaio de vídeo de 60 MiB excedeu o tempo limite no PUT. O ensaio foi retomado com uma fixture de 1 MiB, reutilizando a fotografia já aprovada.
- O vídeo de 1 MiB passou no PUT real, confirmação idempotente, revisão, aprovação e leitura privada com SHA-256 coincidente. O PUT repetido devolveu HTTP 412.
- O primeiro comando de exportação usou um directório dentro da worktree e foi recusado pelo controlo de destino. A repetição com directório privado fora do Git verificou 3/4 objectos, incluindo os dois novos ficheiros. O manifesto marcou um objecto histórico como unavailable. Exportação integral pendente.
- A primeira tentativa de regressão das bênçãos devolveu HTTP 500. A repetição passou bênçãos (persistência e consulta) e RSVP (payload inválido recusado, resposta válida persistida). A causa do primeiro 500 não ficou demonstrada.

## Actualização — handover Codex → Antigravity (4 de Dezembro de 2026)

### Continuidade e baselines recuperados

- **Edition Engine:** worktree `C:\project-x\edition-plus-memories-neidy-jose-wt`, branch `feat/plus-memories-core-neidy-jose`, HEAD `0f4c433962959adbb34dd47444a3af1b367e19e2`, com todas as alterações recuperadas do Codex preservadas e concluídas sem resets.
- **Core:** worktree `C:\project-x\core-gate5d-memories-wt`, branch `codex/gate-5d-memories-studio`, HEAD `34f33d3317edaae187140c00dc5c1cb79cf6f936`, com o proxy/rota administrativa preservados e actualizados.
- Nenhuma alteração foi enviada para `main`, nem foram executados merge, push, deploy ou alteração de variáveis/escritas em produção.

### Diagnóstico do vídeo histórico de 60 MiB e exportação integral (Prioridade A)

- **Objecto auditado:** `1f009091-23de-4d2a-9933-903e35b56ede` (`haxr-plus-memories-lab/neidyejosewedding/immutable/1f009091-23de-4d2a-9933-903e35b56ede/69de0f70dbe2aafaa18627d1fc2eb3a853ec2031cd98329302556f996948b1b4/original.mp4`).
- **Instrumentação realizada:** consulta DB `2360 ms`, `HEAD 200` em `895 ms` (`ContentLength: 62914560`, `ETag: "f011728dbd42beb17e7da81bf265f560"`), leitura streaming `GET` em `15193 ms` (`connectHeadersMs: 569`, `firstByteMs: 571`, `chunks: 3910`, `pausesOver5s: 0`, `maxGapMs: 225`) e SHA-256 `69de0f70dbe2aafaa18627d1fc2eb3a853ec2031cd98329302556f996948b1b4` coincidente (`match: true`), confirmando integridade no R2.
- **Causa da falha anterior (`3/4`):** interrupção transitória do transporte R2 na leitura anterior combinada com tentativa única (`maxAttempts: 1`) e ausência de retry controlado para erros de transporte.
- **Endurecimento aplicado:** `maxAttempts: 3` em `lib/memories/local-export-cli.ts`, `downloadWithTransientRetry` em `lib/memories/local-export.ts` (reintento limitado apenas a erros transitórios de transporte, preservando falha explícita em `LocalExportObjectError`) e cobertura em `lib/memories/local-export.test.ts`.
- **Resultado verificado:** exportação histórica `4/4 COMPLETE` e exportação integral pós-E2E **`6/6 COMPLETE`** fora do Git (`MANIFEST.json` em `C:\Users\Aldim\AppData\Local\Temp\haxr-sprint-export-ba256d22-0dd6-4a42-8d0d-0d6be319573f\neidyejosewedding-dcdd6dbd850b20db73013864ff0eefd58c80ac536867996643f94460b11abfab\MANIFEST.json`).

### Investigação de upload 60 MiB vs limite operacional validado de 20 MiB (Prioridade D)

- **Causa raiz do falhanço de envio de 60 MiB (`503 SERVICE_UNAVAILABLE` em `/api/memories/complete` após `115172 ms` de `PUT`):** `R2MemoriesStorageProvider.verifyObject()` em `lib/memories/storage/r2-provider.ts` impõe `VERIFICATION_TIMEOUT_MS = 45_000` enquanto volta a ler o ficheiro integral do R2 para validar o SHA-256 no endpoint `/complete`. Em ligações móveis ou funções serverless, 60 MiB excede de forma estrutural esse orçamento sem risco de timeouts elevados ou alteração indevida de CORS no bucket R2 (`Content-Type, If-None-Match, Range`).
- **Cliente de upload (`lib/memories/client-upload.ts`):** instrumentado com progresso XHR real (`onProgress`: `"hashing" | "uploading" | "verifying"` e fallback `fetch` em ambiente Node/testes), sem inflacionar timeouts.
- **Limite validado empiricamente em laboratório:** **fotografia até 15 MB e vídeo curto até 20 MiB** (vídeo sintético de `20.971.520` bytes concluído ponta-a-ponta via Chromium + R2 PUT + `verifyObject` + aprovação no Core + leitura no álbum privado + exportação `6/6` em `53.441 ms`, SHA-256 `e5f261efc8beed36ce59a3866f14b1537a4a3cb5ba0675ab4537831104928552`).

### Interface privada completa, ponte Core e ensaios E2E/regressão (Prioridades B, C, E e F)

- **Experiência privada (`engines/plus-memories/PrivateGuestExperience.tsx`, `app/[slug]/memorias/page.tsx`):** preservado o monograma oficial NJ HD, identidade *O Vínculo da Perfeição* (Colossenses 3:14), os 12 desafios fotográficos e o *Momento Livre* sincronizados com `<select>` de 13 opções, zero galeria pública/colectiva e contenção estrita quando `!lab`.
- **Estados e cópia honesta (`lib/memories/private-access.ts`, `lib/memories/private-lab.ts`, `app/api/memories/private/session/route.ts`, `app/api/memories/upload-intent/route.ts`, `app/api/memories/complete/route.ts`, `lib/memories/private-edition-states.test.ts`):** cobertura explícita para `INVALID_CREDENTIAL`, `CREDENTIAL_CONSUMED`, `CREDENTIAL_EXPIRED`, `CREDENTIAL_REVOKED`, `SESSION_REVOKED`, `PRIVATE_SESSION_EXPIRED`, `ACCESS_DENIED` e `EVENT_WINDOW_CLOSED`, barra de progresso faseada, confirmação para álbum privado e reenvio seguro após perda de rede (`"Tentar reenviar com segurança"`).
- **Ponte administrativa Core (`src/lib/admin/memories-studio-proxy.ts`, `lib/memories/moderation-studio.ts`, `lib/memories/studio-view.ts`):** formulário `#credentials-form` integrado no Studio Core para emissão, reemissão e revogação via sessão canónica sem exposição de credenciais ou tokens em HTML/logs, com sanitização de `X-Haxr-Credential-Recipients` em `GET` não-preview e CSP `connect-src 'self'`.
- **Causa do HTTP 500 frio em Bênçãos/RSVP (Prioridade F):** `connectionTimeoutMillis: 5000` em `lib/db/neon-client.ts` era inferior ao tempo de activação a frio do compute Neon; ajustado para `12000` ms com gestor de erro no pool, tendo passado na primeira tentativa a frio (`blessingsStatus: 200`, `rsvpStatus: 200` com `persisted=true`, e payload inválido rejeitado com `400`).
- **E2E real em laboratório e contenção:** suíte real E2E passou (`ALL_REAL_LAB_E2E_PASS`), screenshots mobile/desktop inspeccionados e contenção Gate 7 validada (`GATE7=0` em `tmp/gate7-preview.mjs`).

### Verificações técnicas Core vs Edition e restrições pendentes

- **Core (`codex/gate-5d-memories-studio`):**
  - Testes unitários/contrato com `--test-concurrency=4`: `1156` passados, `0` falhas, `4` ignorados por ausência de BD Preview / `TEST_ISOLATED_DATABASE_URL` no ambiente local.
  - `npx eslint src/app/admin/memories/route.ts src/lib/admin/memories-studio-proxy.ts src/lib/admin/memories-studio-proxy.test.ts`: `0`.
  - `npx tsc --noEmit`: `0`.
  - **`npm run build` no Core não concluiu neste anfitrião Windows** por exaustão de memória virtual/commit e limite de espaço na unidade `C:` (`Zone Allocation failed` código `134` / `ERR_MEMORY_ALLOCATION_FAILED` código `1`); exige execução limpa em build remoto Vercel Preview/CI.
- **Edition (`feat/plus-memories-core-neidy-jose`):**
  - `npm run build` passou (`72/72` páginas estáticas) após todas as alterações de código `.ts`/`.tsx`.
- **Bloqueadores para saída de NO-GO e roteiro de Hosted Preview / QA físico:**
  1. `HAXR-SEC-2026-001` permanece **ABERTO** (janela de 3 Dez 21h00–23h30 expirada; exige nova janela e preflight completo com prova de recuperação independente e auditoria de bindings Vercel).
  2. Executar build completo do Core e validar a ponte Core + Edition em **Hosted Preview isolado** com laboratório/preview dedicados (nunca produção).
  3. Confirmar decisão executiva sobre o tecto operacional de vídeo curto (≤ 20 MiB vs modo só fotografia ≤ 15 MB para resiliência máxima no local do evento).
  4. Completar QA físico obrigatório antes de qualquer promoção: iPhone/Safari real, Android/Chrome real e leitura real de cartão QR impresso.
- **Decisão actual:** **NO-GO para produção** (cápsula pós-casamento / laboratório contido mantidos).

## Actualização — Consolidação Final e Aceitação em Hosted Preview (4 de Dezembro de 2026)

### Consolidação Git, workflows e estado dos Draft PRs

- **Edition Engine (`feat/plus-memories-core-neidy-jose`):** consolidação de código em `0b20841c8efbf71a7bf40b4563c6ae679610f7b5` (após `6c6580eb3856b1755a2c83f46533bd8402711944`), publicada no remoto sem alterações a `main` (`6d501c0883e0d3a4c4965a5389398b5290c51b54`). O único workflow GitHub presente (`.github/workflows/supabase-preview-migrations.yml`) usa exclusivamente `workflow_dispatch`, sem execuções automáticas em push/PR.
- **Core (`codex/gate-5d-memories-studio`):** commit consolidado `cb381e5eea85987cba14250fea26096e3a9cdb3` em `34f33d3317edaae187140c00dc5c1cb79cf6f936`, publicado no remoto sem alterações a `main` (`3c16f189c38c2e5bf1e9fc931bc4444e2e7cd2cc`); não existe directório `.github/` no Core.
- **Draft PRs bloqueados no CLI:** `gh pr create --draft` falhou em ambos os repositórios devido a falha de verificação TLS na sandbox (`x509: certificate signed by unknown authority` para `api.github.com`) e token inválido na keyring para `MrDimande`. Links directos para abertura manual:
  - Edition: `https://github.com/MrDimande/haxrsignature-edition-engine/pull/new/feat/plus-memories-core-neidy-jose`
  - Core: `https://github.com/MrDimande/haxrsignatureweb/pull/new/codex/gate-5d-memories-studio`

### Aplicação executiva dos limites de media (15 MB / 20 MiB) e preservação histórica (60 MiB)

- **Configuração por evento (`data/invitations.ts`, `lib/memories/config.ts`):** `neidyejosewedding` configurado com `maxImageFileSizeBytes: 15 * 1024 * 1024` (`15 MB`), `maxVideoFileSizeBytes: 20 * 1024 * 1024` (`20 MiB`, `20.971.520` bytes) e `exportMaxVideoFileSizeBytes: 60 * 1024 * 1024`. Os restantes casamentos mantêm os seus limites originais (`25 MiB` / `100 MiB`).
- **Imposição em todas as camadas:**
  - Interface (`engines/plus-memories/PrivateGuestExperience.tsx`, `lib/memories/client-upload.ts`, `app/[slug]/memorias/page.tsx`): validação prévia por `validateClientMediaLimits` em selecção (`onChange`) e envio, impedindo chamadas a `/api/memories/upload-intent` acima dos limites.
  - Servidor (`createMemoryUploadIntent` em `/api/memories/upload-intent` e `completeMemoryUpload` em `/api/memories/complete`): validação rigorosa por evento antes da assinatura R2 e confirmação pelo tamanho efectivo do objecto verificado.
  - Exportação (`lib/memories/local-export.ts`, `lib/memories/local-export.test.ts`, `lib/memories/neidy-jose-edition.test.ts`): usa `exportMaxVideoFileSizeBytes ?? maxVideoFileSizeBytes`, garantindo continuidade de leitura e exportação do vídeo histórico de `60 MiB`.

### Isolamento dos Hosted Previews, build na nuvem do Core e correcção CORS/CSRF

- **Core Cloud Build:** compilado na nuvem Vercel com sucesso (`READY`, `dpl_72nNpBymHoK6TSDq8ED8vpXX5xXv`), alias de branch `https://haxrsignatureweb-git-codex-gat-31d839-alberto-dimandes-projects.vercel.app`, desbloqueando o falhanço local de memória no Windows.
- **Edition Hosted Preview:** `READY` (`dpl_4C6gHqyjGTYWCRwJ3vX2JqrR4DtA`), alias de branch `https://projecto-haxrsignature-edi-git-3a9fc9-alberto-dimandes-projects.vercel.app`.
- **Contenção estrita:**
  - `privateLabAccess` (`lib/memories/private-lab.ts`) devolve sempre `false` em `VERCEL_ENV=production` (confirmado em leitura GET a `https://edition.haxrsignature.com/neidyejosewedding/memorias` com HTTP `404`), e em Preview só activa mediante flags explícitas, host `.vercel.app` autorizado e destino Neon/R2 estritamente fixado a `plus_memories_lab` (`ep-cool-butterfly-bel7hcb8`, roles `haxr_memories_lab_runtime` / `haxr_memories_lab_core`) e R2 `haxr-plus-memories-lab` (CORS restrito a loopback e origem Edition Preview).
  - Proxy Core (`src/lib/admin/memories-studio-proxy.ts`) anexa `x-vercel-protection-bypass` via `HAXR_EDITION_VERCEL_BYPASS_SECRET` exclusivamente em `VERCEL_ENV=preview` para destinos `*.vercel.app`, mantendo a SSO Deployment Protection da Vercel activa em ambos os Previews.
  - **Correcção detectada na E2E em navegador:** alterado `"Referrer-Policy"` de `"no-referrer"` para `"same-origin"` em `lib/memories/studio-view.ts` (com teste em `lib/memories/moderation-studio.test.ts`) para que submissões HTML `<form method="post">` enviem o cabeçalho `Origin` esperado pelo guardião CSRF do Core em vez de `Origin: null` (HTTP `403`).

### Evidências de verificação local e E2E hospedado pós-consolidação

- **Verificações locais de código:**
  - Edition (`0b20841c`): `npm test` `456/456` aprovados (`0` falhas, `0` ignorados), `npx tsc --noEmit` aprovado, ESLint dirigido aprovado, `npm run secret-scan` aprovado.
  - Core (`cb381e5`): suíte `1161` testes (`1157` aprovados, `0` falhas, `4` ignorados por ausência de BD Preview local), `npx tsc --noEmit` aprovado, ESLint dirigido aprovado.
- **E2E real em Chromium contra Hosted Previews (`HOSTED_E2E_EXIT=0`):**
  - Deployment Protection bloqueia acesso anónimo em ambos os Previews (`302 -> vercel.com/sso-api`).
  - Operador não autorizado (`gate6-b@example.invalid`) autentica no Core e recebe HTTP `403` em `/admin/memories`; operador autorizado (`gate6-a@example.invalid`) recebe cookie `v2` (`HttpOnly`, `Secure`) e acede ao Studio Core; destinatário desconhecido devolve `403`.
  - Emissão, reemissão e revogação via `#credentials-form`; corrida concorrente de consumo único devolve `[200, 403]` com `CREDENTIAL_CONSUMED`; cookie de sessão Edition validado com `HttpOnly; SameSite=Strict; Secure; Path=/api/memories`.
  - Bloqueio de upload por anfitrião (`403 ACCESS_DENIED`); bloqueio de álbum por convidado (`403`); rotas legadas contidas em Preview (`/api/memories/session` `403`, `/api/memories` `403`, `/api/memories/admin/studio-demo` `404`).
  - Rejeição UI acima de `15 MB` (foto) e `20 MiB` (vídeo) com zero chamadas a `/api/memories/upload-intent`; rejeição API `400` acima dos exactos limites.
  - Fluxo offline com erro explícito e retentativa segura em fotografia (`360` bytes, SHA-256 `d3040cca47b3121ca9743aee8aee87a67acde47c6c4ff3f2037a243ee8ebec2b`) e envio completo em navegador do **vídeo exacto de `20 MiB` (`20.971.520` bytes)** via R2 CORS em `34.269 ms` (SHA-256 `f62ce075ed2dfb20b5ee607536a80570a9e8d1d0a7eaeb26db755e00db266067`).
  - Pré-visualização autenticada (`200`/`206`) e aprovação real por `<form method="post">` de ambos os itens no Studio Core (`approvedCount: 2`); revogação de sessão reflectida na UI do convidado (`Sessão privada revogada`); leitura e verificação SHA-256 de ambos no álbum privado do anfitrião (`9` itens aprovados no total).
  - Bênçãos (`GET 200`), RSVP (`400` inválido, `200` com `persisted=true`) e páginas `/neidyejosewedding`, `/jessicasamuelwedding/memorias` e `/jessicaesamueltraditionalwedding/memorias` (`200`) preservadas.
- **Exportação integral pós-E2E hospedado:** executada para directório temporário privado em `D:\` (removido após validação), com **`Exportação complete. Ficheiros verificados 9/9`** (`EXPORT_EXIT=0`), validando integridade SHA-256 de todos os itens aprovados, incluindo o vídeo histórico de `60 MiB` (`1f009091-23de-4d2a-9933-903e35b56ede`), o vídeo de `20 MiB` e a nova fotografia do E2E hospedado.

### Auditoria não destrutiva ao disco `C:` (nenhum ficheiro apagado sem autorização)

- Espaço livre observado em `C:`: `3.392,43 MB` (`288,92 GB` usados) na medição inicial do handover e `4.062,3 MB` após libertação transitória durante os trabalhos (`D:` com `21.700,76 MB` livres). `C:\pagefile.sys` com `9.955 MB` alocados (`4.563 MB` em uso / pico `4.629 MB`).
- Candidatos seguros regeneráveis/temporários identificados para limpeza autorizada pelo utilizador: caches `.next` em ~55 worktrees sob `C:\project-x` (~20 GB recuperáveis), `%LocalAppData%\npm-cache` (`4.210,42 MB`), `%LocalAppData%\ms-playwright` (`841,66 MB`), `%TEMP%\haxr-sprint-export-ba256d22-0dd6-4a42-8d0d-0d6be319573f` (`91 MB`) e `%TEMP%\tsx-Aldim` (`15,03 MB`). **Preservar obrigatoriamente** `tmp/*.dpapi` na worktree Edition.

### Roteiro de Aceitação Humana em Previews Protegidos

1. Autenticar na Vercel SSO com a conta autorizada da equipa HAXR.
2. No Core Preview (`https://haxrsignatureweb-git-codex-gat-31d839-alberto-dimandes-projects.vercel.app/admin?from=%2Fadmin%2Fmemories%3Fslug%3Dneidyejosewedding`), iniciar sessão como operador listado e emitir credencial individual de convidado ou anfitrião via `#credentials-form` (ou usar apenas em dados sintéticos de laboratório).
3. Abrir a experiência privada em `https://projecto-haxrsignature-edi-git-3a9fc9-alberto-dimandes-projects.vercel.app/neidyejosewedding/memorias`, validar entrada por credencial, desafios `1–12 + Momento Livre`, bloqueio de ficheiro `> 15 MB` (foto) / `> 20 MiB` (vídeo), envio, revisão e aprovação no Studio Core, álbum privado do anfitrião e revogação imediata.
4. Executar QA obrigatório em hardware físico real antes de qualquer mudança de estado: **iPhone/Safari real**, **Android/Chrome real** e **leitura real de cartão QR impresso**.

- **Decisão actual:** **NO-GO para produção** e incidente **`HAXR-SEC-2026-001` ABERTO** (promoção para `main`/produção bloqueada até aceitação humana completa, QA físico, abertura/aprovação formal dos PRs e fecho completo do incidente de segurança).
