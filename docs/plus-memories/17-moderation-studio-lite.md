# Gate 5C.2 • Moderação de memórias

## Estado

A Edition disponibiliza localmente a fila de Neidy & José em `/api/memories/admin/studio`. Esta interface requer o Bearer canónico `ADMIN_MODERATION_SECRET` em cada pedido de servidor, incluindo HTML, média e decisões. `HAXR_MEMORIES_ADMIN_TOKEN` não participa no contrato. A página administra apenas `neidyejosewedding`, com consulta e mutação por evento e ID. Um convite diferente recebe 404 mesmo com autenticação de serviço válida.

**BLOCKED para utilização por operadores.** O Core autentica o operador com a sessão canónica `haxr_admin_session`, validada server-side por `enforceAdminAuth` e `isValidSession`. O cookie actual pertence ao host do Core. A Edition dispõe de autenticação de serviço e não tem um verificador de sessão individual do Core. O painel protegido da Edition é uma fronteira de serviço. A autenticação canónica do operador precisa de uma ponte no Core antes de se disponibilizar o painel a pessoas. A rota histórica `/api/memories/moderate` recusa decisões de Neidy & José e mantém o contrato dos outros eventos.

## Integração mínima proposta

1. Montar a ponte sob `/admin` do Core e validar a sessão canónica na rota de cada pedido. A ponte verifica sessão em GET da página, GET de média com ou sem `Range` e POST. O layout administrativo por si só não protege uma rota HTTP directa.
2. Por agora, autorizar apenas a equipa administrativa central para este casamento. A ponte só chama o endpoint fixo da Edition com um destino HTTPS explicitamente configurado. Cada pedido encaminha o Bearer da Edition injectado no runtime do Core. Manter o segredo e o cookie do Core dentro dos respectivos servidores. Encaminhar o pedido sem cookies para a Edition, com parâmetros permitidos, incluindo um único intervalo de bytes para vídeo.
3. Em POST, validar a origem exacta do Core, limitar o corpo a 4 KiB e preservar redireccionamentos relativos, com seguimento automático desactivado. Preservar os cabeçalhos de segurança e `private, no-store` nas respostas. Aplicar as mesmas regras de cache às falhas de autenticação. Expor a operação apenas depois de confirmar estes controlos.
4. No POST, registar no Core `decisionId` recebido em `X-HAXR-Moderation-Decision-Id`, slug fixo, ID de conta canónico disponível na sessão, hora UTC e estado HTTP retornado. Consumir o cabeçalho no Core sem o encaminhar ao browser. Se a conta administrativa for partilhada, o registo identifica a conta partilhada. Não registar o cookie, o Bearer, URLs assinados ou o corpo do formulário.
5. Validar reprodução de vídeo e imagens de 15 MB e 60 MB no ambiente isolado e nos browsers de operação. A média é servida em stream, sem materialização do ficheiro no servidor e sem devolver URLs assinados. A capacidade efectiva de streaming e Range precisa de verificação no alojamento dos dois saltos. [Vercel Functions](https://vercel.com/docs/functions/limitations)

## Operação e integridade

- A fila exibe contagens por estado, oito itens por página e ligação individual de revisão. O formulário de aprovação exige confirmação explícita. A revisão carrega uma fotografia ou vídeo do endpoint administrativo, que só assina a leitura da chave imutável localizada por evento, ID e SHA-256. Respostas da média omitem a URL R2 e têm MIME permitido e `nosniff`. Formatos que o browser não decodifica mostram erro de pré-visualização e impedem a aprovação pela interface.
- Aprovar muda `pending` para `approved`. Rejeitar muda `pending` para `rejected`. Ocultar muda `approved` para `rejected`. O Neon condiciona a escrita ao estado anterior e à chave exacta, num único `UPDATE`. Uma alteração concorrente pede nova revisão. Memórias anteriores sem identidade imutável podem ser rejeitadas ou ocultadas, e ficam indisponíveis para nova aprovação e para pré-visualização nesta interface.
- A galeria de Neidy & José consulta apenas `approved`. A ocultação afecta novos pedidos. URLs de leitura da galeria emitidos antes da ocultação mantêm a validade residual até cinco minutos, conforme a configuração actual.
- O serviço regista tentativa e resultado em JSON estruturado com ID de decisão, ID da memória, evento, operação, estado e hora UTC. O actor identifica a credencial de serviço. O Core deverá conservar o seu acesso autenticado de acordo com a política HAXR para atribuição individual. Confirmar retenção e acesso aos registos no ambiente autorizado. Estes registos são operacionais e não integram uma transacção de auditoria na base de dados.

## Revisão local sintética

Iniciar o processo de desenvolvimento na interface `127.0.0.1` com `MEMORIES_STUDIO_LOCAL_DEMO=1`. Abrir [fila sintética em loopback](http://127.0.0.1:3205/api/memories/admin/studio-demo). O demonstrador está restrito a runtime de desenvolvimento, usa a mesma vista, serve somente dados de demonstração e não tem handlers POST, acesso à base de dados ou média real. Testar fila inicial, paginação, filtro, item, estado vazio e grelha mobile. A demonstração não é evidência de um painel autenticado integrado no Core.

## Evidência local

- Testes sintéticos dos handlers e do adaptador Neon com `queryFn` injectada. Cobrem autenticação obrigatória, evento fixo, HTML escapado, paginação, decisões condicionais, ausência do Bearer e da URL de origem no HTML, no-store e Range. A reprodução e mutação em Neon/R2 reais permanecem bloqueadas.
- Chromium local, demonstração na porta 3206. Fila com oito itens, segunda página com dois, filtro de aprovadas, estado vazio, revisão de vídeo em 390 px sem overflow e botões sintéticos desactivados. POST à rota sintética retornou 405 e pedido de média sintética retornou 404. A rota protegida respondeu 503/no-store sem o segredo canónico. As duas capturas são artefactos locais na pasta temporária `haxr-gate-5c-studio`. O processo de revisão na porta 3206 foi encerrado.
