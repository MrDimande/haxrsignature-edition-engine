# Fase 2 — Arquitectura do Core Multi-Evento (`One Core · Multiple Experiences`)

**Data:** 2 de Dezembro de 2026  
**Branch:** `feat/plus-memories-core-neidy-jose`  
**Princípio Arquitectural:** `ONE CORE · MULTIPLE EXPERIENCES · STRICT EVENT ISOLATION`

---

## 1. Desacoplamento Executado

Antes da refatoração, os componentes de UI, o serviço de exportação ZIP (`lib/memories/export.ts`), a fila offline (`plus-memorias-offline-queue.ts`) e a classificação (`lib/memories/leaderboard.ts`) dependiam directamente dos dados de **Jessica & Samuel** (nomes do casal, monograma, 21 mesas francesas, data fixa `2026-08-15T23:59:59`, paleta champagne/vinho e 12 desafios fixos).

Após a Fase 2:
- **Camada de Domínio & Perfis (`lib/memories/events/`):**
  - [types.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/types.ts): contrato tipado para desafios, política de mesas, tokens visuais (`MemoriesThemeTokens`), cápsula do tempo, textos editoriais, consentimento e rodapé.
  - [jessica-samuel.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/jessica-samuel.ts): perfil histórico preservado sem alterar experiência nem contagem pública.
  - [registry.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/registry.ts): resolvedor central por slug canónico.
- **Núcleo Partilhado de Experiência (`engines/plus-memories/`):**
  - [PlusMemoriesExperienceCore.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesExperienceCore.tsx)
  - [PlusMemoriesIntro.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesIntro.tsx)
  - [PlusMemoriesChallengeGrid.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesChallengeGrid.tsx)
  - [PlusMemoriesProgress.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesProgress.tsx)
  - [PlusMemoriesLiveGallery.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesLiveGallery.tsx)
  - [PlusMemoriesCaptureModal.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesCaptureModal.tsx)
  - [PlusMemoriesCompetitionOptIn.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesCompetitionOptIn.tsx)
  - [PlusMemoriesCompletionModal.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesCompletionModal.tsx)
  - [PlusMemoriesToast.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesToast.tsx)
  - [PlusMemoriesFooter.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/PlusMemoriesFooter.tsx)
- **Wrapper Retrocompatível de Jessica & Samuel:**
  - [PlusMemoriasExperience.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/true-theme/profiles/jessica-samuel-wedding/memories/PlusMemoriasExperience.tsx) delega para `PlusMemoriesExperienceCore` mantendo compatibilidade total com `app/[slug]/memorias/page.tsx`.

---

## 2. Correcções Funcionais e UX Críticas no Core

1. **Fila Offline Isolada & Sem Falsas Confirmações (`lib/memories/offline-queue.ts` + `lib/memories/client-upload.ts`):**
   - Itens em `IndexedDB` são filtrados estritamente pelo `slug` do evento.
   - Mutex em memória por slug (`activeSyncBySlug`) impede duplicação durante reconexões rápidas.
   - `uploadMemoryClient` distingue `"confirmed"`, `"queued-offline"` e `"error"`. Quando offline, a interface informa honestamente que o ficheiro ficou guardado localmente a aguardar rede e **não incrementa** desafios concluídos nem mostra sucesso definitivo prematuro.
2. **Paginação Progressiva e Economia de Banda (`PlusMemoriesLiveGallery.tsx`):**
   - Pedidos paginados de 24 itens (`limit=24&offset=...`) com botão *"Carregar mais momentos"*.
   - Miniaturas de vídeo utilizam `preload="metadata"`, evitando download automático de streams pesados em redes móveis; reprodução completa apenas ao abrir o lightbox.
   - Lightbox suporta fecho por tecla `Escape`.
3. **Alinhamento de Limites & Consentimento Explícito (`PlusMemoriesCaptureModal.tsx` + `lib/memories/ugc-notice.ts`):**
   - `maxLength` da legenda alinhado ao contrato do servidor (`200` caracteres, com contador visível) e limite de nome a `80`.
   - Limites de foto/vídeo lidos dinamicamente de `MemoriesEventConfig`.
   - Aviso de privacidade, moderação e custódia de 6 meses alinhado com `docs/legal/plus-memories-ugc-terms.md`.
4. **Conformidade Alta-Costura Digital:**
   - Removidos ícones banidos (`Sparkles` -> `SlidersHorizontal`/`Feather`; `Trophy` -> `Compass`) em todo o núcleo `engines/plus-memories/`.
   - Cápsula do Tempo avaliada apenas pós-hidratação em `useEffect`, eliminando risco de *hydration mismatch* SSR/CSR.
