# Gate 5A — Matriz de configuração

Auditoria de 3 de Dezembro de 2026. O domínio do Edition foi confirmado por consulta de metadados à Vercel. Local refere-se ao ambiente isolado do Gate 5A. O inventário final foi feito com Vercel CLI em leitura por ambiente. Foram enumeradas 50 entradas Production e 92 Preview. O filtro da branch Renaissance não devolveu nenhuma das chaves inspeccionadas. A coluna Preview combina as entradas gerais que se aplicam à RC com a ausência de entradas próprias. Credenciais e valores foram omitidos.

| Variável | Local | Preview da RC | Production | Contrato |
|---|---|---|---|---|
| `DATABASE_PROVIDER` | MISSING | PRESENT (Preview geral) | PRESENT | Usar Neon no ambiente integrado. |
| `DATABASE_URL` | MISSING | PRESENT (Preview geral) | PRESENT | Ligação com menor privilégio, apenas ao ambiente autorizado. Destino das entradas por verificar. A presença em Preview não autoriza escritas. |
| `STORAGE_PROVIDER` | MISSING | MISSING | PRESENT | Usar `r2-s3` na integração isolada. |
| `CLOUDFLARE_R2_ENDPOINT` | MISSING | MISSING | PRESENT | Endpoint canónico R2, validado no provider. |
| `CLOUDFLARE_R2_BUCKET_NAME` | MISSING | MISSING | PRESENT | Bucket privado com prefixo exclusivo de teste. |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` | MISSING | MISSING | PRESENT | Chave restrita ao bucket de laboratório. |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | MISSING | PRESENT (Preview geral) | PRESENT | Correspondente à credencial R2 autorizada. |
| `ADMIN_MODERATION_SECRET` | PRESENT (sintética, execução Playwright) | MISSING | PRESENT | Único contrato de admin identificado no Edition. |
| `HAXR_MEMORIES_ADMIN_TOKEN` | NOT REQUIRED | NOT REQUIRED | NOT REQUIRED | O código da RC não lê esta variável. A compatibilidade com consumidores externos carece de confirmação. |
| `MEMORIES_GUEST_SESSION_SECRET` | PRESENT (sintética, execução Playwright) | MISSING | MISSING | Segredo HMAC distinto do admin. Código aceita 16 caracteres ou mais. Usar 32 bytes aleatórios no ambiente isolado. |
| `MEMORIES_GUEST_SESSION_VERSION` | PRESENT (execução Playwright) | MISSING | MISSING | Opcional com valor predefinido `1`. Versões diferentes invalidam cookies no runtime que recebeu a alteração. |
| `MEMORIES_GUEST_SESSION_REVOKED_BEFORE` | NOT REQUIRED | MISSING | MISSING | Limiar temporal opcional para revogação em massa. |
| `HAXR_STORAGE_WRITE_FREEZE` | PRESENT (execução Playwright) | MISSING | PRESENT | A string exacta `true` impede novas intenções nos pipelines que chamam o guard. A confirmação permite drenar intenções ainda válidas. A entrada está presente em Production. O valor efectivo no deployment actual permanece NOT VERIFIED. |
| `MEMORIES_UPLOADS_DISABLED_NEIDYEJOSEWEDDING` | NOT REQUIRED | MISSING | MISSING | Fecha uploads de um evento. |
| `MEMORIES_GALLERY_DISABLED_NEIDYEJOSEWEDDING` | NOT REQUIRED | MISSING | MISSING | Fecha a galeria de convidados de um evento. |
| `MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT` e `MEMORIES_NEIDYEJOSEWEDDING_CLOSES_AT` | NOT REQUIRED | MISSING | MISSING | ISO 8601 com fuso. O override é útil para um laboratório isolado. |

PRESENT indica existência da entrada ou injecção sintética, sem validação do valor. MISSING indica ausência no inventário de configuração do projecto para o alvo em causa. O estado do deployment já em execução e a disponibilidade real dos serviços requerem confirmação própria. O inventário Local não encontrou um ficheiro de ambiente efectivo, apenas `.env.example`.

O congelamento global tem precedência. As flags por slug actuam apenas sobre o slug normalizado. Em Vercel, a alteração de configuração aplica-se a um novo deployment. Validar a operação em Preview antes de considerar as flags uma resposta imediata a incidentes. URLs assinados que já tenham sido emitidos mantêm a sua própria validade. [Gestão de variáveis Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables)

## Integração isolada

**BLOCKED.** O inventário Neon das duas organizações acessíveis ao conector não identificou um projecto Edition de laboratório. A Vercel indica que há configurações de Preview de outras branches, mas estas não demonstram destino ou autorização para a RC. Requer-se identificação inequívoca de uma branch/database Neon isolada, role de teste compatível com o schema, bucket privado R2 e prefixo reservado, política CORS para a origem autorizada, e injecção segura das credenciais no runtime escolhido. Confirmar por metadados o destino antes de qualquer escrita. A autorização de laboratório deve abranger fotografia e vídeo sintéticos e moderação; a limpeza destrutiva exige uma autorização específica posterior.

## Revalidação Gate 5C — 3 de Dezembro de 2026

A listagem Vercel CLI voltou a devolver 50 entradas Production e 92 Preview. As chaves verificadas mantiveram as classificações da matriz, contando unicamente entradas aplicáveis à branch. O cenário continua com `MEMORIES_GUEST_SESSION_SECRET` ausente nos dois alvos, `ADMIN_MODERATION_SECRET` presente em Production e ausente no Preview aplicável, e R2 geral de Preview incompleto. `MEMORIES_GUEST_SESSION_VERSION` permanece opcional, com predefinição `1`. `ADMIN_MODERATION_SECRET` é a credencial de serviço canónica do Edition. O Core deve manter a sua sessão de operador e enviar o serviço autenticado apenas do lado servidor. `HAXR_MEMORIES_ADMIN_TOKEN` continua fora do contrato runtime Edition.

Gerar por ambiente 32 bytes aleatórios com o gerador aprovado do cofre corporativo e guardar em espaços separados, com acesso mínimo. Para o laboratório Windows, o procedimento injecta no processo um segredo efémero através de Node crypto, sem o imprimir na consola. A configuração de Preview ou Production exige autorização e inserção directa como variável sensível através do gestor autorizado. Definir versão de sessão por ambiente. Confirmar pelo inventário de nomes, por sessão com flags correctas e pelo erro fail-closed em configuração incompleta. [Procedimento do laboratório](19-real-integration-acceptance.md)

O teste `gate5c-event-controls.test.ts` confirma que os interruptores de uploads e galeria de Neidy & José são independentes e preservam as configurações de Jessica & Samuel. Congelamento global presente na configuração Production. O valor efectivo e o deployment activo permanecem NOT VERIFIED. Alterar a configuração de ambiente requer novo deployment. O laboratório deve usar bucket próprio, papel de execução próprio e CORS aprovado para o PUT defensivo. [Vercel Environment Variables](https://vercel.com/docs/environment-variables/managing-environment-variables)

## Preparação Gate 5D — configuração por autorizar

- **Core:** activar o mecanismo canónico de sessões administrativas individuais e revogáveis, testar expiração e suspensão e registar os IDs permitidos em `MEMORIES_STUDIO_OPERATOR_IDS`. Definir as origens HTTPS exactas em `MEMORIES_STUDIO_CORE_ORIGIN` e `MEMORIES_STUDIO_EDITION_ORIGIN`.
- **Ligação Core → Edition:** injectar a credencial `ADMIN_MODERATION_SECRET` correspondente só nos dois runtimes do mesmo ambiente. Manter os valores de laboratório, Preview e Production distintos. Gate de operação inclui confirmação de streaming, auditoria e escopo de evento.
- **Convidados:** definir `MEMORIES_GUEST_SESSION_SECRET` e, opcionalmente, `MEMORIES_GUEST_SESSION_VERSION` por ambiente. Confirmar a janela comercial de 05/12 às 10h00 a 12/12 às 23h59m59s Africa/Maputo separadamente da leitura e retenção.
- **Dados e armazenamento:** validar origem e escopo das credenciais Neon/R2, grants e CORS do bucket exacto. Usar perfil de leitura exclusivo para exportação integral. Manter o modo de demonstração desligado nos runtimes hospedados.
- **Contenção:** os interruptores de evento podem suspender novas intenções ou galeria na configuração seguinte. O freeze global conserva precedência. Controlo de emergência imediato e a validade dos links já emitidos requerem procedimento separado. [Gestão de variáveis](https://vercel.com/docs/environment-variables/managing-environment-variables)

As alterações em Production acima constituem preparação para aprovação consolidada. Nenhuma configuração foi aplicada.
