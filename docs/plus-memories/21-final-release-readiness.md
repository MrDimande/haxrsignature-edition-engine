# Gate 5C — Parecer executivo de release

**NO-GO para publicação. Gate 5C permanece aberto.** Decisão de 3 de Dezembro de 2026, Africa/Maputo. A interface local pode ser revista no Gate 5B. Para a data de 5 de Dezembro, a contingência que preserva os controlos críticos é o adiamento da activação.

| Gate | Estado | Evidência e condição pendente |
|---|---|---|
| 5C.1 — laboratório | BLOCKED | O par candidato não está apto. A branch contém linhas associadas a eventos históricos, os papéis existentes têm DELETE e as políticas RLS são permissivas. O bucket tem outros objectos. A direcção autorizou somente a auditoria em leitura do par. [Inventário e pedido](19-real-integration-acceptance.md) |
| 5C.2 — moderação | LOCAL, operação BLOCKED | Studio Edition em âmbito Neidy, lista/contagens, revisão e decisões com estado e identidade esperados na escrita. Integração operacional depende da ponte autenticada do Core e de aceitação. [Studio](17-moderation-studio-lite.md) |
| 5C.3 — integridade | LOCAL, integração BLOCKED | Chave com identidade SHA-256, PUT condicionado e verificação de bytes antes da persistência. O contrato de produção R2, a permanência após aprovação e a operação real requerem evidência. [Integridade](18-object-integrity-acceptance.md) |
| 5C.4 — exportação | PASS sintético, real BLOCKED | CLI local lê aprovados do evento, transfere em streaming e verifica manifesto e originais. Regista omissões e formatos legados sem vinculação histórica. [Runbook de exportação](20-secure-export-runbook.md) |
| 5C.5 — integração real | BLOCKED | Nenhuma das 17 etapas foi executada. Falta autorização de Neon/R2 isolado. [Matriz de aceitação](19-real-integration-acceptance.md) |
| 5C.6 — configuração | INCOMPLETA | Segredo de sessão ausente nos dois alvos. Admin ausente no Preview aplicável e presente em Production. Freeze presente na configuração Production e valor efectivo por verificar. [Matriz](14-production-configuration-matrix.md) |
| 5C.7 — credencial histórica | Exposição CONFIRMED, revogação UNVERIFIED | URI Neon com palavra-passe não-placeholder em commits do PR #42, endpoint compatível com o cutover histórico. Tratamento e prova pelo proprietário em falta. [Incidente](16-critical-blocker-resolution.md#incidente-histórico-pr-42) |
| 5C.8 — privacidade | PENDING | Propostas de QR, consentimento, leitura, retenção, remoção e entrega requerem aprovação. [Matriz de política](16-critical-blocker-resolution.md#privacidade-e-política-do-evento) |
| 5C.9 — regressão | Ver resultados de execução | RSVP e bênçãos requerem serviço funcional isolado. Os resultados do browser são locais. |
| 5B — físico | PENDING | Câmara, foto, vídeo, perda de rede e QR A6 em iPhone e Android. [Checklist visual](15-gate-5b-acceptance-checklist.md) |

## Git e paragem

HEAD inicial `e3c79cef07cf700c939bbfa9f6b0207741891efa`. Base integrada `6d501c0883e0d3a4c4965a5389398b5290c51b54`. Ponto de recuperação `codex/gate-5a-pre-integration`. Preservadas as capturas e relatórios do Gate 5A. A decisão executiva desta fase abrangeu desenvolvimento local e auditoria em leitura do par candidato.

## Decisões requeridas

1. A direcção identifica um par Neon/R2 existente, comprovadamente dedicado a dados sintéticos, com papel, permissões, origem e namespace exactos. Ajuste CORS requer aprovação separada e administrador Cloudflare autorizado.
2. O proprietário do incidente apresenta evidência sanitizada de revogação e analisa o impacto no runtime. Qualquer alteração de credencial tem autorização própria.
3. Responsáveis designados aprovam o procedimento de moderação via Core, as políticas de acesso, consentimento, retenção e a entrega privada.
4. Depois da autorização, executar a aceitação real, a revisão física e um novo parecer. A publicação requer decisão distinta.

As alternativas limitadas a fotografia ou recolha privada exigem os mesmos controlos críticos. A decisão de adiamento protege a integridade do álbum, a privacidade dos convidados e o funcionamento dos restantes convites.

## Alterações e evidências locais

HEAD de código verificado `e6f53dc97e5a1dea6a410b933198edcb45990655`. O commit `68547ad6135564810408ad8a203c07beb524380a` contém o upload de escrita única, o Studio e a exportação local. `e6f53dc` delimita o contrato de tipo usado pelo preview administrativo. A documentação regista a execução e as condições remanescentes.

- **Suite segura:** 449/449 em 86 suites, exit 0. Excluídos ficheiros de integração live. Inclui regressões de convites, isolamento, upload, galeria, moderação, RSVP e bênçãos nos limites dos respectivos tests. Log `tmp/gate5c-tests-final.log`.
- **Testes sintéticos focados:** 7 verificações do Studio. Exportação local com ficheiros sintéticos de 5 MiB e 60 MiB, falhas explícitas e SHA-256. Testes de assinatura, digest e repetição exercitam código local e doubles, sem concluir integração R2.
- **TypeScript e ESLint dirigido:** PASS. O lint global conserva exactamente os 16 erros das referências do Gate 5A, exit 1. Sem alteração a workflows ou regras. Secret Scan PASS.
- **Auditoria em leitura:** metadados Vercel e Cloudflare e consulta Neon só leitura com flags booleanas e políticas. A evidência real comprova o bloqueio do ambiente candidato, sem provar funcionamento do pipeline.
- **Visual Studio:** duas capturas Chromium, desktop e mobile, na pasta `tmp/gate5c-studio-screenshots`. Rota sintética 200 em loopback, sem acesso a credenciais, R2 ou Neon. Testes físicos PENDING.

- **Build:** PASS, Next.js compilou e gerou 69/69 páginas estáticas.
- **Playwright local:** 16/16, 16 capturas dos convites, sem page errors. O ensaio acrescentou verificação do cabeçalho condicional e do SHA-256 para o PUT interceptado. O mural de Neidy & José respondeu HTTP 500 sem DB e o progresso legado de Jessica & Samuel respondeu 400. RSVP e bênçãos permanecem por aceitar funcionalmente. O log local separa estes estados dos checks de interface.
