# HAXR-SEC-2026-001 — Incident Remediation & Closure

**Aberto.** Preflight em leitura. A rotação, a revogação e a validação pós-rotação aguardam aprovação do preflight e confirmação executiva expressa.

## Âmbito e matriz

A exposição histórica foi registada no PR #42 e no merge correspondente. O alvo é `neondb_owner`, projecto Neon `little-band-06036174`, branch production `br-wandering-bonus-ay2ex5lx`, compute `ep-lingering-base-ay6jd085`, base `neondb`. A consulta actual de permissões da conta conectada devolveu ADMIN no projecto. O preflight Gate 7 observou uma sessão inactiva de `edition_runtime`. A observação é pontual. A investigação disponível não demonstrou utilização indevida. A utilização histórica permanece indeterminada.

| Consumidor candidato | Ambiente e evidência | Estado |
| --- | --- | --- |
| Edition Vercel `prj_gR5eLFnRUjEm2IPPMqgOpR9PrqHw` | Production: metadado `DATABASE_URL_UNPOOLED`. Preview: `DATABASE_URL`. O pool em `lib/db/neon-client.ts` lê `DATABASE_URL`. RSVP e bênçãos também têm caminhos de consumo no código. Binding efectivo, papel e branch pendentes. | UNKNOWN |
| Core Vercel `prj_0IDkBPavK5WZVQtbh3CKyAekQG8u` | Production: chaves `HAXR_AYLLA_GIFT_DATABASE_URL`, `HAXR_AYLLA_GIFT_ISSUER_DATABASE_URL`, `HAXR_AYLLA_GIFT_ADMIN_DATABASE_URL`. Preview também tem `DATABASE_URL` e `DATABASE_URL_UNPOOLED`. Configuração Neon principal, Gift Registry e autenticação administrativa são caminhos candidatos. Binding efectivo pendente. | UNKNOWN |
| Scripts e integrações | Inclui exportação local da Edition, migrações e reconciliação Core, jobs ocasionais e integrações externas. Inventário operacional e referências de cofre pendentes. | UNKNOWN |
| Private Edition laboratório | Ligação autenticada com `haxr_memories_lab_runtime` à base `plus_memories_lab` no compute `ep-cool-butterfly-bel7hcb8` do projecto `red-bird-02997914`. Classificação limitada a essa ligação. | CONFIRMED UNAFFECTED |

O metadado directo do compute de produção indica pooler desactivado. A configuração efectiva de ligações directas, pooled e de branches por consumidor continua por confirmar. O nome de uma variável identifica um candidato e não revela o seu destino. Nenhuma credencial foi incluída neste registo.

## Registo operacional proposto

- Proprietário executivo e operadores Neon/Vercel propostos: Alberto Luanica Dimande. Execução técnica proposta: Antigravity. Nomear responsáveis de serviço para Core, Edition, RSVP, bênçãos, Gift Registry e integrações. Janela a confirmar expressamente pelo proprietário.
- Recuperação: a permissão ADMIN no plano de controlo foi observada. Ainda é necessário demonstrar autenticação administrativa independente, acesso de actualização aos projectos Vercel afectados e disponibilidade das respectivas referências de cofre. Validar o canal de recuperação antes de tocar na credencial comprometida.
- Depois da aprovação, preparar credenciais por função com privilégios mínimos, migrar serviços confirmados em sequência controlada, rodar a palavra-passe do papel comprometido, avaliar e encerrar sessões relevantes mediante autorização e registar evidência da revogação pelo plano de controlo. A recuperação deve usar uma credencial independente e os artefactos de implantação já aprovados.
- Validar ligação e privilégios, depois os serviços afectados. Incluir Core, Edition, autenticação administrativa, RSVP, bênçãos, Gift Registry, convites activos e verificações autorizadas de leitura e escrita. Sem evidência pós-rotação, manter o incidente aberto.

Baseline Edition `7ee053e22a4a7fe1b1e81522753e1abde243571e`. HEAD Core `34f33d3317edaae187140c00dc5c1cb79cf6f936`. O diff da missão B está na worktree Edition. Não houve intervenção de escrita em produção.

## Actualização — autorização executiva subsequente

O proprietário executivo e os operadores Neon/Vercel ficaram confirmados como Alberto Luanica Dimande (Alberto Dimande no registo de operador). Janela confirmada para 3 de Dezembro de 2026, 21h00–23h30, Africa/Maputo. A autorização mantém o preflight como condição de execução.

A nova sessão SQL de leitura usou `neondb_owner`. Isso confirma acesso SQL sob o papel afectado. A demonstração de recuperação por uma identidade administrativa independente continua pendente. A nova amostra voltou a observar uma sessão `edition_runtime`. A classificação UNKNOWN dos bindings de produção mantém-se. Rotação, revogação e intervenções de produção pendentes.

## Actualização — handover Codex → Antigravity (4 de Dezembro de 2026)

Verificação não destrutiva de continuidade executada em 4 de Dezembro de 2026 (após as 00h UTC / 02h+ Africa/Maputo), sem qualquer escrita, rotação, alteração de ambiente ou deploy em produção:

- **Preflight Neon e Vercel (só leitura):**
  - Identidade Vercel activa confirmada por `vercel whoami`: `aludimande-7792`.
  - Projecto Neon `HAXR-Business-Suite` (`little-band-06036174`, `free_v3`), branch `production` (`br-wandering-bonus-ay2ex5lx`), papel `neondb_owner` ainda activo (`updated_at: 2026-10-01T15:29:58Z`).
  - O registo recente de operações (`list_operations`) apresenta apenas ciclos normais de activação e suspensão de compute (`2026-12-03T23:09:01Z`), sem rotação ou intervenção administrativa executada.
- **Expiração da janela de intervenção:** A janela anteriormente aprovada (3 de Dezembro de 2026, 21h00–23h30, Africa/Maputo) encontra-se expirada. Qualquer rotação, alteração de papel ou correcção de bindings exige **nova aprovação de janela executiva**.
- **Pendências bloqueantes para encerrar `HAXR-SEC-2026-001`:**
  1. Demonstração prévia de recuperação administrativa no Neon por identidade independente (sem utilizar `neondb_owner`).
  2. Inventário e desambiguação completa dos bindings de produção na Vercel (a classificação `UNKNOWN` relativa a runtime vs papel privilegiado `neondb_owner` mantém-se).
  3. Execução controlada da rotação de credenciais, validação de isolamento de privilégios para `edition_runtime` e verificação pós-rotação dentro de janela aprovada.
- **Estado do incidente:** `HAXR-SEC-2026-001` permanece **ABERTO**. Estado de publicação da experiência: **NO-GO**.
