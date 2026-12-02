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
