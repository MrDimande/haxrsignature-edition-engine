# Gate 5D — Laboratório limpo

**BLOCKED — autorização externa pendente.** O inventário do Gate 5C já excluiu o par antigo. Continua sem alternativa comprovadamente limpa e autorizada. Os identificadores abaixo são nomes propostos. Os IDs de recursos e endpoints são atribuídos após criação autorizada.

| Recurso | Proposta mínima |
|---|---|
| Neon | Projecto dedicado `haxr-plus-memories-lab`, branch `lab/plus-memories-renaissance`, base `plus_memories_lab`. Novo ambiente vazio, sem cópia de dados ou roles históricos. Carregar exclusivamente DDL revisto e fixtures sintéticas. |
| Roles | `haxr_memories_lab_admin` aplica DDL. `haxr_memories_lab_runtime` sem ownership, BYPASSRLS, DELETE ou DDL, com SELECT/INSERT/UPDATE de memórias/intents e EXECUTE mínimo dos RPCs do RSVP, rate limit e bênçãos. Papel de exportação separado, SELECT apenas no evento autorizado. |
| Isolamento | Constraints, índices, RLS com USING e WITH CHECK por evento, sem políticas permissivas herdadas. Verificar grants efectivos, SECURITY DEFINER e search_path. Excluir FDW, dblink, webhooks, extensões ou bindings para outros ambientes. |
| R2 | Bucket privado dedicado `haxr-plus-memories-lab`, sem domínios públicos. Chave de runtime limitada a esse bucket, chave de exportação de leitura, operador de limpeza separado e autorização própria. Reservar prefixo de evento e UUIDs de fixtures no manifesto. |
| CORS | Origem exacta `http://127.0.0.1:3205`, PUT com Content-Type e If-None-Match. GET/HEAD e Range somente se as leituras directas do browser os exigirem. Preview futuro com origem HTTPS exacta em regra própria. Sem alterações nos buckets existentes. |
| Limites | Verificar slots, utilização e saldo Neon/R2 antes de provisionar. Neon Free anuncia 100 CU-h/mês e 1 GB por projecto. R2 Standard inclui 10 GB-mês, 1 M operações A e 10 M B por mês. Uma ronda de 15 MiB + 60 MiB usa até 75 MiB antes de repetição. Consumo da conta por confirmar, sem compromisso de custo zero. [Neon](https://neon.com/pricing) · [R2](https://developers.cloudflare.com/r2/pricing/) |
| Recuperação | Suspender o teste e fechar o runtime local se houver desvio. Inventariar apenas UUIDs, chaves e SHA-256 sintéticos. Não resetar recursos candidatos. Qualquer limpeza exige autorização própria e alvo exacto. |

**Pedido consolidado à direcção HAXR.** Autorizar o projecto/branch/base e papéis indicados, o bucket e a regra CORS de laboratório, com despesa incremental autorizada de USD 0. Designar os administradores Neon e Cloudflare para aplicar o plano e entregar as credenciais por cofre. Após verificação de isolamento, autorizar expressamente os 17 testes e RSVP/bênçãos com dados sintéticos. Se a capacidade gratuita não estiver disponível, interromper e apresentar o custo antes de criar. Provisionamento, alterações em produção, rotação e publicação continuam sujeitos a decisões distintas no mesmo registo executivo.
