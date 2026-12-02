# Fase 5 — Projecção de Custos e Capacidade (Plus Memories · Neidy & José)

**Escopo:** Estimativa fundamentada para infra-estrutura existente (**Cloudflare R2 + Neon PostgreSQL + Vercel Serverless**) sem introdução de novos serviços pagos.

---

## 1. Premissas Técnicas do Motor

- **Compressão no Cliente (`plus-memorias-enhance.ts`):** Fotos re-codificadas até `3840px` (~1.5 a 2.2 MB média; assumido **1.8 MB/foto**). Limite servidor: **15 MB**.
- **Vídeos Curtos:** Limite servidor reduzido para **60 MB**; assumida média prática **18 MB/vídeo** (88% fotografias / 12% vídeos -> **~3.75 MB médios por envio**).
- **Paginação & Lazy Loading:** `GET /api/memories?limit=24` e `<video preload="metadata">` na grelha evitam descargas automáticas massivas de vídeos pelos telemóveis convidados.
- **Retenção Privada:** 6 meses (`docs/legal/plus-memories-ugc-terms.md`).

---

## 2. Tabela de Projecção por Dimensão do Evento

*(Premissa média de utilização intensa: 4 envios/participante ao longo dos 7 dias; leitura de galeria escalonada por dimensão)*

| Participantes | Envios Totais | Armazenamento R2 | Ops Classe A (PUT/HEAD) | Leituras & Ops Classe B | Tráfego Saída R2 (Egress) | Custo Adicional Estimado R2 | Chamadas Vercel (JSON APIs) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| **50** | ~200 | ~0.75 GB | ~650 | ~5.000 GETs | ~19 GB | **\$0,00/mês** | ~2.500 reqs leves |
| **150** | ~600 | ~2.25 GB | ~1.900 | ~21.000 GETs | ~79 GB | **\$0,00/mês** | ~7.500 reqs leves |
| **250** | ~1.000 | ~3.75 GB | ~3.100 | ~45.000 GETs | ~169 GB | **\$0,00/mês** | ~13.000 reqs leves |
| **400** | ~1.600 | ~6.00 GB | ~5.000 | ~96.000 GETs | ~360 GB | **\$0,00/mês** | ~22.000 reqs leves |

### Justificação da Projecção Financeira

1. **Cloudflare R2:** O tráfego de saída (*egress*) no R2 é gratuito (`\$0,00/GB`). A quota gratuita mensal inclui **10 GB de armazenamento**, **1 milhão de operações Classe A** e **10 milhões de operações Classe B**. Mesmo no cenário máximo de **400 participantes** (~6 GB armazenados + ~96 mil leituras + ~5 mil escritas), todos os indicadores permanecem integralmente dentro da camada gratuita do R2 (`\$0,00/mês`).
2. **Neon PostgreSQL:** 1.600 registos em `wedding_photos` + 1.600 linhas em `photo_upload_intents` representam menos de **3 MB** em disco (incluindo índices). As consultas são indexadas por `invitation_slug` e limitadas a 24 linhas por página, não exigindo upgrade de plano.
3. **Vercel Functions:** Como os binários fluem directamente entre o telemóvel do convidado e o bucket R2 via URL pré-assinado, a função Vercel apenas executa payloads JSON pequenos e pedidos `HEAD`/`Range: bytes=0-511`.
4. **Controlo Anti-Abuso Activo:** `RATE_LIMITS` (10 intents/15 min/dispositivo), pré-moderação `approved-only`, congelamento instantâneo (`HAXR_STORAGE_WRITE_FREEZE=true`) e limites estritos `15 MB / 60 MB`.
