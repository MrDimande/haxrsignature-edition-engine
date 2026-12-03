# HAXR-SEC-2026-001 — Pedido de autorização para remediação de produção

**URGENTE · decisão separada da release · ainda por autorizar.** Não existe prova de revogação. Projecto HAXR-Business-Suite `little-band-06036174`, branch `br-wandering-bonus-ay2ex5lx`, compute `ep-lingering-base-ay6jd085`, base `neondb`, papel `neondb_owner`. A exposição no PR #42 e merge foi confirmada no Gate 5D.

A consulta Gate 6 em transacção só de leitura confirmou `LOGIN`, `CREATEDB`, `CREATEROLE`, `BYPASSRLS`, pertença efectiva a `neon_superuser` e acesso efectivo SELECT/INSERT/UPDATE/DELETE em oito tabelas críticas de convidados, eventos, memórias, bênçãos e autenticação administrativa. Permissões históricas permanecem NOT VERIFIED. O papel continua habilitado, o que não estabelece validade da palavra-passe histórica. Nenhuma autenticação usou esse valor.

Entre as 1.000 operações mais recentes devolvidas, até 10 de Novembro, não apareceu operação identificável de role/password/credential. A consulta de logs limitou-se a duas janelas de sete dias em Setembro e Dezembro, com zero resultados para o filtro de papel. A consulta recente sem filtro de papel também não devolveu registos. Retenção, cobertura e completude não foram comprovadas. O resultado não demonstra ausência de abuso nem invalidação.

## Âmbito e responsáveis a aprovar

Direcção técnica HAXR designa nominalmente o operador Neon, o responsável por evidências e os responsáveis Edition/Core. A identificação nominal não foi fornecida. O inventário deve começar pelos projectos Vercel canónicos Edition `prj_gR5eLFnRUjEm2IPPMqgOpR9PrqHw` e Core `prj_0IDkBPavK5WZVQtbh3CKyAekQG8u`, jobs, previews antigos e acessos técnicos. O uso histórico da ligação no repositório Edition é confirmado. O uso actual do papel por qualquer destes runtimes permanece NOT VERIFIED e deve ser apurado por referência de cofre, grants esperados e metadados de processo, sem partilha de valores.

1. Preservar metadados, logs retidos e lista de dependências antes da mudança. Classificar serviços críticos, janela, contactos e critério de abortar.
2. Autorizar criação ou emissão de credenciais novas de menor privilégio para dependentes que ainda usem o papel afectado. Provar a ligação pelo papel esperado e confirmar privilégios mínimos. Manter identidade administrativa break-glass no cofre.
3. Autorizar configuração e rollout faseados apenas nos dependentes afectados. Verificar RSVP, bênçãos, autenticação Core e outros fluxos activos de cada runtime. Vigiar erros, filas, sessões e ligações.
4. Autorizar revogação/rotação do acesso antigo no papel indicado e tratamento de sessões persistentes pelo operador Neon. Registar operação, data, operador e resultado sanitizado. Provar invalidação por metadados do provedor e uso de nova credencial, sem tentar o valor histórico.
5. Rever sinais de abuso e grants, tempos de retenção e consumidores esquecidos. Se houver interrupção, conter tráfego e recuperar com credencial nova/controlada e versão estável do serviço. A credencial exposta fica fora do rollback.

**Decisão pedida** é autorização específica de produção, com janela, responsáveis nomeados, dependentes confirmados e sequência acima. Sem essa decisão, a execução restringe-se à investigação e preparação. O incidente mantém NO-GO com ou sem aceitação do laboratório.
