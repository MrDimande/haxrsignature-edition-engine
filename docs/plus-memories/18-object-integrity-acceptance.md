# Gate 5C.3 — Integridade dos objectos e vinculação da aprovação

**Estado** — Controlo implementado localmente. Aceitação real **BLOCKED** até autorização do laboratório e confirmação da respectiva configuração R2.

## Percurso da memória

1. O browser de Neidy & José calcula o SHA-256 do ficheiro final após eventual optimização. O pedido de intenção declara esse digest, o MIME e o tamanho. O servidor gera o UUID e atribui a chave `neidyejosewedding/immutable/<uuid>/<sha256>/original.<ext>`. O novo namespace separa estas chaves de autorizações emitidas pela versão anterior.
2. O R2 assina a chave exacta, o MIME e a condição `If-None-Match: *`. O browser apresenta ambos os cabeçalhos. O URL dura 15 minutos e pode ser apresentado novamente, mas só a primeira criação pode ser confirmada pelo R2 enquanto o objecto existir. A condição é avaliada atomicamente no commit.
3. Na confirmação, o servidor lê o objecto completo através de um único GET limitado pelo tamanho declarado e pelo máximo do evento. Calcula o SHA-256 sobre os bytes recebidos e verifica, na mesma leitura, tamanho, tipo, assinatura do formato e ausência de codificação de transporte do objecto. O digest declarado funciona como compromisso de conteúdo. Um ficheiro ausente, incompleto, incoerente ou com digest diferente fica fora da tabela de memórias. Uma falha transitória conserva a intenção para nova confirmação durante o TTL.
4. A persistência guarda a própria chave verificada e cria o estado pendente. A aprovação no Studio vincula o evento, o identificador e a chave exacta revista. A galeria aprovada assina a leitura para essa mesma chave. O manifesto da exportação local compara o SHA-256 obtido na descarga com o digest incorporado na chave.
5. O pipeline normal recusa remover objectos nesta área, inclusive quando uma confirmação falha. Os ficheiros inválidos ou abandonados ficam sujeitos à janela de retenção autorizada. A rota antiga de moderação rejeita alterações de Neidy & José e encaminha a operação para o Studio. Intenções antigas de Neidy & José exigem um novo envio. Os objectos e registos históricos são preservados. A galeria de convidados de Neidy & José só emite URLs e inclui nas contagens caminhos vinculados ao digest e ao identificador da memória.

Este desenho usa a criação condicional directamente na chave que entra no álbum. Evita uma área de recepção separada, cópias entre objectos e uma migração PostgreSQL. A identidade está no campo `storage_path` existente. O ETag não participa na comparação criptográfica. A nova verificação tem custo de um GET integral e de cálculo de SHA-256 por confirmação de Neidy & José. O browser usa Web Crypto em origem segura e carrega um ficheiro de cada vez para calcular o digest. A latência e o consumo de memória em dispositivos físicos com vídeos de 60 MB permanecem por medir. [Operações condicionais do R2](https://developers.cloudflare.com/r2/api/s3/conditional-operations/) · [Consistência do R2](https://developers.cloudflare.com/r2/reference/consistency/)

Em caso de resposta de rede interrompida com a ligação ainda disponível, o cliente repete uma vez o mesmo PUT ou a mesma confirmação. Respostas R2 412 e 409 passam à confirmação, que valida os bytes antes de declarar sucesso. A fila offline existente inicia uma nova intenção ao retomar o ficheiro mais tarde. Se a última resposta de confirmação se perder e a ligação só regressar numa nova tentativa da fila, pode resultar um registo adicional para o mesmo ficheiro. A idempotência mantém o âmbito do mesmo identificador de intenção.

## Laboratório e operação

- Usar um bucket privado, credencial confinada ao bucket de laboratório e uma origem de teste autorizada. O CORS deve permitir `PUT` com `Content-Type` e `If-None-Match` dessa origem. Confirmar que o browser conserva o cabeçalho durante o preflight e que o endpoint utilizado é o S3 API do R2. [CORS do R2](https://developers.cloudflare.com/r2/buckets/cors/) · [URLs assinados](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
- Confirmar as políticas de acesso, lifecycle e exclusão aplicadas ao prefixo de teste. A criação condicional protege a chave enquanto o objecto existir. Uma remoção privilegiada pode tornar a chave novamente disponível antes de expirar o URL. Restringir credenciais e excluir do fluxo normal operações de escrita privilegiadas ou exclusões nesse prefixo. Quando a decisão humana de retenção e remoção o permitir, aplicar uma regra R2 Bucket Lock limitada ao prefixo protegido e com prazo definido. Confirmar o prazo antes de qualquer alteração, pois este controlo também bloqueia pedidos de remoção legítimos durante a sua vigência. [R2 Bucket Locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/)
- A existência de registos históricos aprovados de Neidy & José no destino é uma verificação pendente. O operador deve inventariá-los em leitura, identificar eventuais chaves legadas e apresentar o resultado antes da activação. O SHA-256 no caminho comprova apenas registos do novo fluxo. Registos legados de outros convites conservam o seu comportamento.
- A limpeza de dados de laboratório ou a satisfação de um pedido de remoção requer a autorização operacional aplicável. Objectos do novo prefixo ficam fora de rotinas legadas de remoção.
- Não foram aplicadas alterações a CORS, lifecycle, Bucket Locks, base de dados ou objectos cloud.

## Evidência

| Verificação | Estado |
| --- | --- |
| Contrato da assinatura e mesma chave exacta no GET, usando SDK local e credencial sintética | Teste unitário offline |
| SHA-256, validação de metadados, corpo incompleto e excesso de bytes | Teste com stream sintético |
| Confirmação idempotente concorrente, recusa de digest divergente, intenção antiga e evento diferente | Integração simulada |
| Leitura de chaves históricas e contrato de upload legado | Regressão offline |
| Avaliação atómica de criação, CORS real, revisão com alteração concorrente, publicação e leitura real dos mesmos bytes | BLOCKED sem laboratório autorizado |
| Retenção, remoção privilegiada, compatibilidade dos dispositivos e tempo de confirmar vídeo | PENDING |

Para aceitação, recolher apenas estado HTTP sem URLs assinados, tamanhos, identificadores sintéticos e SHA-256. Comparar o digest do ficheiro de teste com o conteúdo obtido na confirmação, revisão autorizada, leitura autorizada e exportação. Confirmar no R2 a garantia atómica durante o período de retenção. Registar separadamente persistência e visibilidade de estados no Neon. A evidência offline confirma as decisões da aplicação e a composição da assinatura. O comportamento real de Cloudflare R2 e o isolamento no Neon continuam dependentes do laboratório.
