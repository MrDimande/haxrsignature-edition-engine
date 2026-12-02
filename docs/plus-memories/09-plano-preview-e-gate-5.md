# Plano de Validação em Preview & Critérios do Gate 5

**Data:** 2 de Dezembro de 2026  
**Estado:** Aguardando aprovação humana no **GATE 5** antes de qualquer merge para `main` ou deployment em produção.  
**Branch:** `feat/plus-memories-core-neidy-jose`

---

## 1. Ambiente de Preview Executado Localmente

O build completo (`npm run build`) foi servido localmente com `next start` em ambiente isolado (sem acesso à base de dados ou bucket de produção) e auditado via Chromium/Playwright em 5 resoluções (`1440×900`, `1280×900`, `768×1024`, `390×844`, `320×568`).

### Evidências Visuais Capturadas (`14` artefactos)

| # | Captura / Cenário | Caminho Local | Resultado Visual |
|---|---|---|---|
| 01 | Secção `#memorias` integrada no convite `/neidyejosewedding` | [01-convite-neidy-jose-secao-eu-espio.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/01-convite-neidy-jose-secao-eu-espio.png) | Silk `#F7F3EB`, moldura `#CBB994`, botão `#0A211A`, RSVP e Bênçãos intactos. |
| 02 | Hero & introdução desktop (`1440×900`) em `/neidyejosewedding/memorias` | [02-memorias-neidy-jose-hero-intro-desktop.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/02-memorias-neidy-jose-hero-intro-desktop.png) | Monograma transparente, *O Vínculo da Perfeição*, Colossenses 3:14, aviso pré-abertura (`5 de Dezembro de 2026`). |
| 03 | Mobile padrão (`390×844`) — Hero & barra de progresso | [03-memorias-neidy-jose-hero-mobile-390.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/03-memorias-neidy-jose-hero-mobile-390.png) | Sem cortes tipográficos, `0px` de overflow horizontal. |
| 04 | Mobile compacto (`320×568`) — Grelha dos 12 desafios | [04-memorias-neidy-jose-desafios-mobile-320.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/04-memorias-neidy-jose-desafios-mobile-320.png) | Cartões legíveis em 1 coluna, `0px` de overflow horizontal. |
| 05 | Grelha de 12 desafios + Momento Livre desktop | [05-memorias-neidy-jose-desafios-grelha-desktop.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/05-memorias-neidy-jose-desafios-grelha-desktop.png) | Zero vestígios de Jessica & Samuel ou Explorador da Noite. |
| 06 | Modal de captura — Estado inicial de selecção | [06-memorias-neidy-jose-modal-selecao.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/06-memorias-neidy-jose-modal-selecao.png) | Apresenta limites `15 MB` (foto) / `60 MB` (vídeo) e caixa de privacidade de 6 meses. |
| 07 | Modal com pré-visualização, EXIF toggle & consentimento | [07-memorias-neidy-jose-modal-preview-consentimento.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/07-memorias-neidy-jose-modal-preview-consentimento.png) | Botão de envio bloqueado até aceitação expressa do consentimento (`consentRequired`). |
| 08 | Fila offline honesta sem rede | [08-memorias-neidy-jose-offline-honesto.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/08-memorias-neidy-jose-offline-honesto.png) | Etiqueta `GUARDADO NO TELEMÓVEL` + progresso mantido honestamente em `0 de 12`. |
| 09 | Galeria pública no estado vazio | [09-memorias-neidy-jose-galeria-vazia.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/09-memorias-neidy-jose-galeria-vazia.png) | Estado editorial vazio claro antes da primeira aprovação. |
| 10 | Galeria preenchida + filtros por desafio + botão carregar mais | [10-memorias-neidy-jose-galeria-preenchida.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/10-memorias-neidy-jose-galeria-preenchida.png) | Legibilidade reforçada sobre imagens claras e escuras (`#F2E5C6` + scrim escuro). |
| 11 | Lightbox editorial com legenda, autor, Guardar e Partilhar | [11-memorias-neidy-jose-lightbox.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/11-memorias-neidy-jose-lightbox.png) | Apresentação de alto contraste e controlo de descarga/partilha operacionais. |
| 12 | Tablet (`768×1024`) & Rodapé institucional | [12-memorias-neidy-jose-rodape-e-tablet-768.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/12-memorias-neidy-jose-rodape-e-tablet-768.png) | Layout equilibrado sem clipping nem scroll lateral. |
| 13 | Regressão `/jessicasamuelwedding/memorias?mesa=07` | [13-regressao-jessica-samuel-memorias.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/13-regressao-jessica-samuel-memorias.png) | Paleta burgundy/champagne, mesa `Table 07 · Sept` e Explorador da Noite 100% preservados. |
| 14 | Cartão A6 com QR Code Oficial Geral | [14-cartao-qr-neidy-jose-a6.png](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/14-cartao-qr-neidy-jose-a6.png) | Monograma, Colossenses 3:14, destino exacto `neidyejosewedding/memorias` e QR esmeralda verificado. |

---

## 2. Checklist de Validação Pós-Deployment em Vercel Preview (Quando Autorizado)

1. Confirmar em Vercel Preview env vars equivalentes não-destrutivas: `ADMIN_MODERATION_SECRET`, `MEMORIES_GUEST_SESSION_SECRET`, `DATABASE_URL` (branch Preview Neon), `STORAGE_PROVIDER=r2-s3` (bucket staging) e `HAXR_STORAGE_WRITE_FREEZE=false`.
2. Validar `GET /api/memories/session?slug=neidyejosewedding` → `POST /api/memories/session` emitindo cookie `HttpOnly`.
3. Simular 1 upload real de foto + 1 vídeo em Preview com `MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT` ajustado para o momento do teste.
4. Confirmar que o registo entra em estado `pending` e **não** aparece na galeria pública (`/neidyejosewedding/memorias`).
5. Aprovar via `POST /api/memories/moderate` (`Bearer`) → confirmar aparição na galeria → testar `GET /api/memories/export-zip`.

---

## 3. Critérios Objectivos para Aprovação do GATE 5

- [x] Código de segurança, multi-evento, edição Neidy & José, convite e QR completo na branch `feat/plus-memories-core-neidy-jose`.
- [x] Todos os testes unitários (`420/420`), `typecheck`, `secret-scan`, ESLint do core (`0` erros), `build` (`69/69`) e Playwright E2E (`11/11`) aprovados.
- [ ] Revisão e assinatura humana dos 14 screenshots visuais e cartão QR A6.
- [ ] Decisão humana de activar ou ajustar janelas/mesas em Produção e autorizar PR/merge para `main`.
