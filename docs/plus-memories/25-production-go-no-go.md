# Gate 5D — Decisão de publicação

**NO-GO. Recomenda-se C — adiamento da activação.** Decisão executiva até 4 de Dezembro de 2026. O desenvolvimento e a revisão do Gate 5B ficam disponíveis. Uma abertura pós-evento exige validação e aprovação próprias.

| Bloqueador | Estado | Evidência | Responsável e autorização | Risco residual |
|---|---|---|---|---|
| Laboratório e integração | BLOCKED | Par anterior excluído. [Proposta](22-clean-laboratory-proposal.md) | Direcção HAXR, Neon e Cloudflare, autorização consolidada | Upload, persistência, R2, exportação e recuperação reais por demonstrar. |
| Incidente | BLOCKED | Exposição confirmada, revogação NOT VERIFIED. [Incidente](23-haxr-sec-2026-001.md) | Proprietário Neon e Segurança, remediação de produção autorizada à parte | Validade, escopo histórico e dependentes. |
| Studio operacional | BLOCKED | Ponte local implementada sobre a sessão Core individual revogável. Integração real e auditoria ponta a ponta pendentes. | Equipa Core e direcção aprovam âmbito administrativo central e plano de revogação | Atribuição do operador e correlação de auditoria por aceitar no laboratório. |
| RSVP e bênçãos | BLOCKED | [Matriz](24-real-integration-final-acceptance.md) | Responsáveis Edition/Core, laboratório autorizado | Persistência e leitura ainda por comprovar. |
| Configuração Production | BLOCKED | [Matriz](14-production-configuration-matrix.md) | Direcção e operações Vercel/Cloudflare | Segredo de sessão, CORS e estado efectivo do freeze pendentes. |
| Aprovação humana e física | NOT VERIFIED | [Checklist](15-gate-5b-acceptance-checklist.md) | Direcção e anfitriões | Aprovação de identidade, texto, desafios, Momento Livre, QR, ligação partilhável, RSVP, consentimento, visibilidade, janela, acesso dos anfitriões, retenção e remoção. |

- **A — Full Experience:** só após evidência aplicável completa de foto, vídeo, moderador, galeria e exportação.
- **B — Photo Experience:** exige aprovação específica da redução e os mesmos controlos, incluindo integração e recuperação.
- **C — Deferred Activation:** opção recomendada enquanto subsistirem os bloqueadores críticos.

## Verificação local

Edition inicial `53ccda376e15096cdf8b7115ccb8f09ccf8d6d16`. `git ls-remote origin refs/heads/main` confirmou `6d501c0883e0d3a4c4965a5389398b5290c51b54`, que já está integrado. Regressão Edition: TypeScript, ESLint dirigido, Secret Scan, 449/449 testes seguros em 86 suites, build 69/69 e Playwright 16/16. O primeiro processo Playwright terminou com falha nativa sem log. A repetição isolada em outra porta com GPU desactivada produziu 16 capturas em `tmp/gate5d-screenshots`. Persistiram os HTTP 500 em bênçãos e 400 no progresso legado no ambiente deliberadamente sem DB.

Core oficial `3c16f189c38c2e5bf1e9fc931bc4444e2e7cd2cc`. A ponte foi desenvolvida separadamente em `codex/gate-5d-memories-studio`. A rota Core `/admin/memories` valida a sessão individual revogável em cada pedido e falha fechada para sessões legadas. Exige ADMIN ou OWNER activo e identidade expressamente permitida para o evento fixo. O Bearer só vai para a origem Edition configurada, com redirect manual. POST exige Origin canónico e corpo limitado, e associa ao operador o ID de decisão da Edition sem o devolver ao browser. TypeScript Core e três testes sintéticos da fronteira HTTP passaram. Sessões, conteúdo e auditoria ponta a ponta requerem validação real isolada.

Convite e Memórias em 3205 e demo em 3207 responderam 200. A demo em build production local na porta 3205 respondeu 404. A direcção e anfitriões devem aprovar os elementos da checklist, incluindo o modelo explícito de acesso por ligação partilhável sem verificação RSVP individual. Teste físico continua pendente.
Commit local Core: 34f33d3317edaae187140c00dc5c1cb79cf6f936.
