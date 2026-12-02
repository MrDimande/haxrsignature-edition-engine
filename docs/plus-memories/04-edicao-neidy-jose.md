# Fase 3 — Edição Exclusiva Neidy Marino e José Mateus

**Data:** 2 de Dezembro de 2026  
**Slug canónico:** `neidyejosewedding`  
**Rota:** `https://edition.haxrsignature.com/neidyejosewedding/memorias`  
**Identidade:** *O Vínculo da Perfeição* · Colossenses 3:14  

---

## 1. Parametrização Oficial Confirmada

| Parâmetro | Valor Configurado | Ficheiro |
|---|---|---|
| Noivos | Neidy Marino e José Mateus | [neidy-jose.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/neidy-jose.ts) |
| Monograma | `/images/neidy-jose/monogram-nj-transparent.png` | [neidy-jose.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/neidy-jose.ts) |
| Data & Hora | 5 de Dezembro de 2026 · Acolhimento 12h00 · Civil 13h30 | [invitations.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/data/invitations.ts) |
| Local | Espaço Águia, Marracuene (`Africa/Maputo`) | [invitations.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/data/invitations.ts) |
| Janela Temporal Oficial | `2026-12-05T10:00:00+02:00` até `2026-12-12T23:59:59+02:00` (7 dias pós-casamento, configurável por env `MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT` / `_CLOSES_AT`) | [invitations.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/data/invitations.ts), [config.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/config.ts) |
| Moderação Pública | `approved-only` (pré-moderação obrigatória; pendentes ocultos ao público) | [invitations.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/data/invitations.ts) |
| Política de Mesas | `tablePolicy: "none"` (sem selecção de mesas nem QR de mesa até listagem validada) | [config.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/config.ts) |
| Explorador da Noite | `competition.enabled: false` (desactivado até aprovação expressa da HAXR) | [invitations.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/data/invitations.ts) |
| Limites de Ficheiro | Fotos até **15 MB** · Vídeos até **60 MB** | [invitations.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/data/invitations.ts) |
| Desafios | 12 desafios cerimoniais em Português de Moçambique + Momento Livre | [neidy-jose.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/neidy-jose.ts) |
| Tipografia | `Cormorant Garamond` (`--font-display`), `Great Vibes` (`--font-script`), `Inter` (`--font-inter`) via `next/font/google` | [memorias/layout.tsx](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/app/[slug]/memorias/layout.tsx) |
| Paleta Editorial | `#0A211A` (Esmeralda), `#2D5A4C` (Esmeralda Médio), `#CBB994` / `#9E8960` (Dourado Escovado), `#FCFDFC` (Marfim Pérola), `#F7F3EB` (Seda Quente) | [neidy-jose.ts](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/lib/memories/events/neidy-jose.ts), [plus-memories.css](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/engines/plus-memories/plus-memories.css) |

---

## 2. Isolamento & Preservação de Experiência

- Todo o prefixo R2 e filtragem Neon DB de Neidy & José está estritamente isolado em `neidyejosewedding/`.
- Jessica & Samuel (`jessicasamuelwedding`, `jessicaesamueltraditionalwedding`) e demais convites activos permanecem inalterados.
- Consentimento explícito obrigatório no modal (`consentRequired: true`) alinhado com `docs/legal/plus-memories-ugc-terms.md`.
