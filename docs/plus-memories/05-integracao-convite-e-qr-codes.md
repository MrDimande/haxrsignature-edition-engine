# Fase 4 — Integração no Convite & QR Codes Oficiais

**Data:** 2 de Dezembro de 2026  
**Branch:** `feat/plus-memories-core-neidy-jose`  

---

## 1. Integração Discreta em `/neidyejosewedding`

- Criada a secção [NeidyJoseMemoriesSection.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/true-theme/profiles/neidy-jose-o-vinculo-perfeito/NeidyJoseMemoriesSection.tsx) em harmonia com a estética *O Vínculo da Perfeição* (`#0A211A`, `#CBB994`, `#FCFDFC`, `#F7F3EB`).
- Ligada em [NeidyJoseExperience.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/true-theme/profiles/neidy-jose-o-vinculo-perfeito/NeidyJoseExperience.tsx) entre o mural de bênçãos (`#blessings`) e o encerramento (`#assinatura`), e ancorada no menu de navegação [NeidyJoseFloatingNav.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/true-theme/profiles/neidy-jose-o-vinculo-perfeito/NeidyJoseFloatingNav.tsx) (`#memorias`).
- Controlo condicional estrito: a secção e o atalho só renderizam quando `INVITATIONS.neidyejosewedding.features.memories.enabled` estiver activo.
- RSVP, Mural de Bênçãos, Passe Digital, áudio ambiente e cerimónia permanecem intocados.

---

## 2. Geração e Verificação de QR Codes

- **Motor de Geração e Auditoria de Pixels:** [qr.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/qr.ts) e script reprodutível [generate-neidy-jose-qr.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/scripts/generate-neidy-jose-qr.ts).
- **Destino Canónico Codificado:** `https://edition.haxrsignature.com/neidyejosewedding/memorias`
- **Artefactos Produzidos:**
  - Vectorial SVG (`2490` bytes): [neidyejosewedding-memorias-geral.svg](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/docs/plus-memories/qr/neidyejosewedding-memorias-geral.svg)
  - Raster PNG Alta Resolução (`1024×1024`, `8446` bytes): [neidyejosewedding-memorias-geral.png](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/docs/plus-memories/qr/neidyejosewedding-memorias-geral.png)
  - Cartão Imprimível A6 Alta-Costura: [cartao-mesa-neidy-jose.html](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/docs/plus-memories/qr/cartao-mesa-neidy-jose.html)
- **Verificação Independente (PNG scanlines descompactadas + SVG):**
  - Nível ECC: `Q` (25% correcção de erros) · Matriz `37×37` módulos
  - Quiet Zone verificada: `4` módulos em todas as margens
  - Finder patterns `7×7`: válidos (`true`)
  - Paridade bit-a-bit da matriz renderizada contra URL alvo: `moduleMatchRatio = 1.0` (100%)

---

## 3. Política de Mesas (Dependência Pendente)

- Não existe listagem oficial validada de nomes/números de mesa no convite nem no Core para Neidy & José.
- Por regra arquitectural estrita anti-fabricação, **não foram gerados QR Codes individuais por mesa**; apenas o QR Code Geral está emitido. `tablePolicy: "none"` bloqueia qualquer tentativa de injectar `?mesa=` inválido no servidor.
