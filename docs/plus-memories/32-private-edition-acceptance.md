# Plus Memories Private Edition — Final Acceptance

**NO-GO.** Opção C para planeamento. A abertura da Cápsula do Tempo pós-casamento depende de aprovação futura.

## Alterações

- Camada PostgreSQL candidata para emitir e trocar credenciais individuais aleatórias de uso único. O consumo e a criação da sessão acontecem na mesma operação SQL. Os valores guardados são digests separados por tipo. As sessões têm expiração e revogação por participante e evento.
- Matriz candidata: convidado submete, anfitrião consulta o álbum e operador consulta e modera. A entrada individual e as rotas de álbum ainda requerem integração HTTP, limitação de tentativas, entrega verificada e ligação à ponte Core.
- Calendário candidato: envio durante 14 dias desde a abertura e referência de retenção 90 dias após o fecho. O cálculo mantém retenção separada do controlo de submissões. A visualização, entrega integral, remoção verificada e eventual eliminação exigem configuração e aprovação próprias. Uso comercial exige consentimento separado.
- A contenção e o convite público permanecem como no Gate 7. Narrativa candidata para a página privada: “O dia passou. O amor permanece. E as memórias continuam a escrever a nossa história.” A adaptação dos 12 desafios e do Momento Livre e a submissão de ficheiros pela identidade nova permanecem pendentes.

## Evidência e bloqueadores

- Regressão Edition 451/451 sem testes live, TypeScript PASS, lint dirigido PASS, secret scan PASS e build 69/69.

- PostgreSQL real em loopback, com dados sintéticos e tabela temporária: passou emissão, recusa de visitante, reutilização, isolamento entre eventos, matriz de papéis, expiração, revogação, janela de envio e cálculo de retenção. A transacção foi revertida e o servidor descartável foi parado.

- Neon confirmou o projecto de laboratório `red-bird-02997914`, branch independente `br-shiny-moon-be4evbzn`. A ligação de laboratório autenticou o papel esperado e identificou a base correcta. O teste parou com SQLSTATE 42501 ao criar uma tabela temporária como papel de execução.
- A revisão automática recusou criar a tabela persistente e conceder permissões no laboratório sem confirmação específica. Não foi aplicada a migração. Para a validação hospedada, o administrador do laboratório deve confirmar expressamente a aplicação de `30-private-access-lab.sql` ao destino indicado e o grant limitado à tabela para o papel de execução.
- Core–Edition, HTTPS, cookies, CORS, nova identidade hospedada, upload real, moderação, integridade, exportação e álbum privado continuam por validar com o novo fluxo. Os 17 passos históricos são evidência do Gate 6. A nova aceitação exige verificar novamente o isolamento e o carácter sintético dos dados antes de ensaiar o fluxo completo.
- Revisão visual, políticas de acesso, consentimento, retenção, remoção, iPhone/Safari, Android/Chrome e QR impresso aguardam aceitação humana.
- Baseline Edition `7ee053e22a4a7fe1b1e81522753e1abde243571e`. HEAD Core `34f33d3317edaae187140c00dc5c1cb79cf6f936`. Alterações locais na worktree Edition.
