# Gate 6 — Provisionamento e aceitação real

**Aceitação técnica do laboratório demonstrada. Publicação NO-GO.** Evidência em 3 de Dezembro de 2026. O incidente HAXR-SEC-2026-001 continua aberto. As aprovações humanas, configuração e publicação são decisões distintas.

## Recursos executados

| Componente | Identificador e controlo comprovado |
|---|---|
| Neon | `haxr-plus-memories-lab` (`red-bird-02997914`), organização Dimande Digital Free `org-snowy-mode-83676618`. Branch `lab/plus-memories-renaissance` (`br-shiny-moon-be4evbzn`), compute `ep-cool-butterfly-bel7hcb8`, base `plus_memories_lab`. Antes da aplicação havia zero tabelas públicas de aplicação, zero foreign servers e zero extensões dblink, postgres_fdw ou pg_net. |
| Papéis Neon | `haxr_memories_lab_admin` aplica schema. `haxr_memories_lab_runtime` tem SELECT/INSERT/UPDATE limitados a memórias/intents do evento e o mínimo necessário para RPCs. `haxr_memories_lab_export` tem SELECT por coluna e estado aprovado. Nenhum tem DELETE, BYPASSRLS, CREATEROLE ou CREATEDB entre runtime e exportação. `haxr_memories_lab_core` acede apenas às tabelas de autenticação e auditoria Core do laboratório. |
| R2 | `haxr-plus-memories-lab`, bucket ID `cf0e3c7562854946a42dcd583bbc7f1f`, Standard, jurisdição default. r2.dev desactivado, sem domínios personalizados. Política de credencial verificada por API: runtime Item Read/Write e exportação Item Read, ambos restritos ao bucket e com expiração em 05/12/2026 às 18h00 UTC. |
| CORS | Apenas `http://127.0.0.1:3211` para o verificador real, métodos PUT/GET/HEAD, cabeçalhos Content-Type, If-None-Match, Range. Preflight real antes de PUT. A ponte Core usa outro listener local e chamadas do lado servidor. |
| Segredos | Acesso local cifrado em DPAPI e injectado no processo, com credenciais distintas do laboratório. Nenhum segredo neste relatório ou no Git. |
| Custos | Antes da execução, a conta tinha cinco buckets e 574.121.882 bytes de payload Standard, com 97 operações no mês. Dois projectos Neon na organização Free. A ronda foi dimensionada dentro das franquias, sem mudança de plano. Billing Cloudflare devolveu 403, pelo que custo efectivo de factura está NOT VERIFIED. [R2](https://developers.cloudflare.com/r2/pricing/) · [Neon](https://neon.com/pricing) |

O [schema aplicado](26-gate6-lab-schema.sql) usa fixtures e nenhuma cópia de dados reais. Teste sob o papel de runtime confirmou RLS activa nas duas tabelas e rejeição de escrita fora do evento. O limitador real permitiu o primeiro pedido e negou o segundo no mesmo limite. Os recursos excluídos no Gate 5D não foram usados.

## Aceitação real, evidência consolidada de ensaios independentes

| Passo | Estado e evidência |
|---|---|
| 1–3 — sessão, intenção, assinatura | PASS. Cookie HttpOnly e intenção persistida. Cabeçalho If-None-Match presente na assinatura. |
| 4–6 — upload, confirmação, Neon | PASS. PUT 200 para fotografia `963e65a3-23e7-43c9-9288-f54492a21446` (5.242.880 bytes). Confirmação 200 e verificação no Neon pelo ID. |
| 7–8 — pending e galeria | PASS. Persistido pending e ausente da galeria. |
| 9–12 — revisão, aprovação, galeria, leitura | PASS. Preview sem admin 401. Preview autorizado e GET assinado da galeria devolveram o digest do ficheiro inicial depois de aprovação. |
| 13 — exportação | PASS. CLI de leitura exportou integralmente os dois originais para directório fora do Git, manifesto complete 2/2. SHA-256 recalculado dos ficheiros gravados e comparado com o início do fluxo. |
| 14 — idempotência | PASS. Duas confirmações 200 da mesma intenção e uma única linha. |
| 15 — acesso cruzado | PASS. Cookie de Neidy recusado na galeria Jessica e Samuel. Escrita cross-event rejeitada pela RLS. O Core recusou consulta com outro slug. |
| 16 — vídeo | PASS. MP4 sintético `1f009091-23de-4d2a-9933-903e35b56ede` (62.914.560 bytes) com PUT 200, confirmação, moderação, GET assinado e exportação. |
| 17 — recuperação | PASS para indisponibilidade temporária do objecto. Confirmação prematura devolveu 503. A mesma intenção foi confirmada e repetida com sucesso depois do PUT, sem novo registo. Queda real de conectividade do utilizador e fila offline entre intenções continuam por aceitar física e operacionalmente. |

SHA-256 fotografia `0b5e4464c92ae46509277c1ddff304df83ae2b528a69212f2935df08edd0d2a3`.

SHA-256 vídeo `69de0f70dbe2aafaa18627d1fc2eb3a853ec2031cd98329302556f996948b1b4`.

O primeiro destino de exportação estava dentro de uma worktree Git e foi recusado pelo controlo do CLI. A repetição fora do Git passou. Os dois PUT concorrentes do Core devolveram 200 e 412. Uma tentativa de escrever bytes diferentes com o URL anterior, após aprovação, devolveu 412. Os bytes publicados mantiveram o digest da pré-visualização. Não se inferiu protecção contra eliminação privilegiada por administradores de storage.

## Core, RSVP e bênçãos

- **Core PASS em laboratório.** Handler Core executado com NextRequest, sessão individual persistida pelo repositório canónico e upstream Edition por HTTPS em loopback. Operador fora da lista 403, sem sessão 401, evento diferente recusado. Aprovar, ocultar e rejeitar usaram objectos R2 reais e actualizaram a galeria. Após revogação no Neon, a mesma sessão devolveu 401. HTML sem o segredo Edition e resposta no-store. Deploy Core hospedado e login interactivo de operador humano permanecem NOT VERIFIED.
- **Auditoria Core.** O log correlacionou a identidade sintética `00000000-0000-4000-8000-000000000621` com decisões Edition, incluindo `84534bc7-d2a6-49b0-b3ee-feb8a5646f65` (aprovação), `068e100d-eb76-428f-ac55-4c59ceb2ea2c` (ocultação) e `49892933-0304-4799-8b58-694d6b1ae7a3` (rejeição). Teste de transporte sintético anterior permanece evidência separada.
- **RSVP e bênçãos adicionais aos 17 passos.** RSVP rejeitou pedido inválido com 400. Pedido válido devolveu persisted=true e confirmed. A linha foi confirmada no evento de laboratório com identificador sintético único. Bênção devolveu 200, persistiu e foi encontrada no GET do mural. Notificações desligadas.

Logs locais sanitizados: `tmp/gate6-real-run.log`, `tmp/gate6-export-real.log`, `tmp/gate6-forms.log`, `tmp/gate6-core-race.log`. O valor retornado no manifesto e a prova de leitura foram verificados sem guardar URLs assinados. As fixtures deliberadamente criadas permanecem no laboratório. Limpeza requer autorização delimitada.

## Aprovação humana e ordem dos PRs

**PENDING.** A direcção e os anfitriões aprovam em conjunto identidade e copy, 12 desafios, Momento Livre, QR geral, acesso partilhável sem verificação individual de RSVP, consentimento, visibilidade approved-only, acesso dos anfitriões, retenção e remoção. Foto até 15 MB e vídeo até 60 MB continuam proposta. Qualquer abertura pós-evento exige janela revista em Africa/Maputo. Ensaio físico iPhone e Android pendente.

- **Rascunho PR Edition:** `Gate 6 — Plus Memories Renaissance`. Inclui RC Edition e evidência do laboratório, isolamento, escrita condicionada, galeria e exportação. Base oficial `6d501c0883e0d3a4c4965a5389398b5290c51b54`. Gate comercial e incidente pendentes.
- **Rascunho PR Core:** `Gate 6 — ponte administrativa para Neidy & José`. Inclui somente a ponte sobre a sessão individual canónica e os testes focados. Base oficial `3c16f189c38c2e5bf1e9fc931bc4444e2e7cd2cc`, commit local `34f33d3317edaae187140c00dc5c1cb79cf6f936`.
- **Ordem futura, sujeita a autorização:** validar ambos os PRs e manter o evento fechado. Disponibilizar primeiro o serviço Edition protegido, depois a ponte Core com a lista de operadores e confirmação operacional. Só após incidente resolvido, aprovação humana, validação física e nova decisão executiva poderá ser avaliada a activação.

[Autorização específica de remediação de produção](27-gate6-incident-remediation-authorization.md). Gate 6 é aceitação de laboratório e não autoriza merge, push, deployment, activação ou alteração em produção.

## Regressão final e estado Git

Edition de partida `505e4f92384db7f29bf5656f76bceaacfdd080a4`. Core `34f33d3317edaae187140c00dc5c1cb79cf6f936`. As referências oficiais foram verificadas em leitura e correspondem às bases identificadas acima. Este gate acrescenta DDL de laboratório e evidência, sem alterar a lógica das aplicações.

- Edition PASS: 449/449 testes seguros em 86 suites, TypeScript, ESLint dirigido, Secret Scan e build com 69/69 páginas estáticas.
- Edition Playwright local 16/16, 16 capturas em `tmp/gate6-screenshots`, sem page errors. Os HTTP 500/400 no runtime deliberadamente sem DB pertencem ao ensaio visual. RSVP e bênçãos foram aceites à parte no laboratório real.
- Core PASS: 3/3 testes focados da ponte, ESLint dirigido e TypeScript. O build Core passou com 78/78 páginas estáticas e listou /admin/memories como rota dinâmica. O scan de padrões de segredo no diff da ponte passou. O teste real do handler usou a versão Core reportada, sem deploy.
- Loopback: convite e Memórias HTTP 200 em 3205, Studio sintético HTTP 200 em 3207. A mesma demo no build production local em 3205 devolveu 404.
- Após os ensaios, a API Analytics mostrou 131 operações R2 mensais à data da leitura. A métrica de payload ainda reflectia 574.121.882 bytes e pode atrasar-se. A quota de tamanho da branch Neon devolvida foi 1.073.741.824 bytes. O inventário directo do bucket dedicado encontrou seis objectos sintéticos, 68.158.608 bytes, todos no namespace de Neidy e José. Estes indicadores não substituem a factura.
