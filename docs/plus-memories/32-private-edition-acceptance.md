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

## Actualização — esquema e rotas em laboratório

A migration 30 foi aplicada em transacção por `haxr_memories_lab_admin`, no projecto `red-bird-02997914`, branch `br-shiny-moon-be4evbzn`, compute `ep-cool-butterfly-bel7hcb8`, base `plus_memories_lab`. O preflight encontrou branch raiz, nenhum foreign server e nenhuma extensão de ligação remota. Os registos de convidados e operadores usam domínios sintéticos e as fotografias têm marcadores de fixture. O bucket lógico legado `wedding-photos` é um discriminador das intenções. As operações R2 do ensaio foram fixadas ao bucket físico isolado.

A consulta efectiva confirmou RLS activa e forçada, ownership administrativo, SELECT, INSERT em colunas de emissão e UPDATE nas colunas de consumo, sessão e revogação. O runtime não tem CREATE no schema, DELETE, TRUNCATE ou UPDATE na coluna de papel. A matriz de acesso passou também em Neon real com fixtures revertidas. Uma inserção noutro evento foi recusada pela RLS com SQLSTATE 42501.

As novas rotas de laboratório tratam emissão administrativa, revogação, troca e álbum de anfitrião. Os endpoints existentes de upload exigem a sessão privada e uma prova de associação entre a intenção e o participante na conclusão. O guard restringe o novo fluxo ao alvo de laboratório e ao loopback. A UI pública continua a apresentar a contenção. A bridge Core existente permanece disponível para moderação. Os três testes de regressão da bridge Core passaram. A ligação da emissão ao Core e a nova aceitação real de operadores pela bridge permanecem pendentes.

TypeScript, lint dirigido, scanner de segredos e regressão local 451/451 passaram. O build gerou 72/72 páginas estáticas. Preview hospedado, aceitação humana, entrega verificada de credenciais, UI de submissão privada, política de consentimento e ensaios físicos permanecem pendentes. Não houve publicação.

### Ensaios reais desta execução

- No Neon/R2 reais com Edition em loopback, uma única das duas trocas concorrentes consumiu a credencial. A reutilização, a sessão revogada, a sessão genérica, a leitura de álbum por convidado e o acesso cruzado foram recusados. A sessão do anfitrião consultou o álbum privado.
- A fotografia sintética de 5 MiB foi submetida, confirmada de forma idempotente, excluída antes da aprovação e moderada via Studio da Edition. O conteúdo em revisão e após leitura de anfitrião coincidiu em SHA-256. O PUT condicional repetido recebeu HTTP 412. A conclusão sem prova foi recusada.
- O ensaio de vídeo de 60 MiB excedeu o tempo limite no PUT. O ensaio foi retomado com uma fixture de 1 MiB, reutilizando a fotografia já aprovada.
- O vídeo de 1 MiB passou no PUT real, confirmação idempotente, revisão, aprovação e leitura privada com SHA-256 coincidente. O PUT repetido devolveu HTTP 412.
- O primeiro comando de exportação usou um directório dentro da worktree e foi recusado pelo controlo de destino. A repetição com directório privado fora do Git verificou 3/4 objectos, incluindo os dois novos ficheiros. O manifesto marcou um objecto histórico como unavailable. Exportação integral pendente.
- A primeira tentativa de regressão das bênçãos devolveu HTTP 500. A repetição passou bênçãos (persistência e consulta) e RSVP (payload inválido recusado, resposta válida persistida). A causa do primeiro 500 não ficou demonstrada.
