# Backlog Estratégico — Plus Memories 2.0

**Alinhamento Comercial:**
- **PLUS MEMORIES · COLLECTION** (essencial curado para celebrações íntimas)
- **PLUS MEMORIES · COUTURE** (desafios sob medida, curadoria visual e integração com convite)
- **PLUS MEMORIES · SIGNATURE** (arquitectura completa multi-galeria, mesas, moderação avançada e património em alta resolução)

---

## P0 — Pós-Casamento Imediato & Próximos Eventos

| Item | Descrição Técnica | Valor de Produto |
|---|---|---|
| **Cockpit Web de Moderação Multi-Evento** | Interface autenticada sobre `/api/memories/admin/photos`, `/api/memories/moderate` e `/api/memories/export-zip` com pré-visualização rápida, filtros por estado/desafio e aprovação em lote por evento. | Elimina dependência de comandos `curl` pela equipa HAXR durante o evento ao vivo (**COUTURE / SIGNATURE**). |
| **Activação de QR Codes por Mesa Pós-Lista** | Script + `tablePolicy: "whitelist"` alimentado por listagem oficial do casamento (slug/nome de mesa validado), emitindo cartões SVG/PNG/A6 individuais verificados sem fabricar mesas manualmente. | Personalização por mesa pronta em minutos para qualquer evento **COUTURE / SIGNATURE**. |
| **Job de Retenção Privada (6 Meses)** | Tarefa autenticada (`EDITION_CRON_SECRET`) pós-encerramento para gerar arquivo ZIP final auditado com `MANIFEST.json`, notificar entrega aos noivos e só então agendar limpeza pós-6 meses. | Cumprimento contratual com `docs/legal/plus-memories-ugc-terms.md` e controlo perpétuo de custos R2. |

---

## P1 — Escala Editorial & Experiência ao Vivo

| Item | Descrição Técnica | Valor de Produto |
|---|---|---|
| **Posters Leves e Transcodificação Assíncrona de Vídeo** | Gerar thumbnail JPEG no upload/worker fora do runtime síncrono Vercel para cartões de vídeo na grelha e lightbox. | Reduz drástico consumo de dados móveis dos convidados mantendo vídeos originais HD. |
| **Pack de Perfis Comerciais Parametrizados** | Presets prontos no registry (`lib/memories/events/`) por nível comercial (*Collection*, *Couture*, *Signature*) e tipos de evento (Casamento, Lobolo, Aniversário, Gala). | Reduz tempo de onboarding de novo cliente de dias para horas mantendo `ONE CORE · MULTIPLE EXPERIENCES`. |
| **Modo "Explorador da Noite" Configurável** | Evoluir `competition` com opt-in opcional, limites anti-spam, regras de pontuação por desafio/mesa e desactivação segura por defeito. | Diferenciador gamificado opcional apenas para pacotes que o solicitem expressamente. |

---

## P2 — Automação, Observabilidade & Preservação

| Item | Descrição Técnica | Valor de Produto |
|---|---|---|
| **Métricas e Alertas por Evento** | Painel operacional com volume R2 por prefixo (`slug/`), taxa de aprovação, erros `complete` e expiração de intents. | Observabilidade proactiva em fins-de-semana com múltiplos casamentos em paralelo. |
| **Auditoria Automatizada E2E em Staging** | Pipeline CI com Neon Branch efémera + R2 staging bucket validando sessão, upload real, moderação e ZIP antes de cada release. | Garantia contínua zero-regressões sobre o core partilhado. |
