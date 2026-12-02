# Gate 5A — Auditoria independente de release

**Parecer de 3 de Dezembro de 2026 — NO-GO para publicação.** A RC pode ser revista no Gate 5B. A aceitação operacional depende de uma moderação utilizável pela equipa, integração real isolada, validação do tratamento de média após aprovação e confirmação do estado do alerta histórico. A validação física e a aprovação do modelo de acesso pelo QR permanecem pendentes.

## Integração Git

| Referência | SHA |
|---|---|
| Baseline e ancestral comum | `9034f6f6d549b2c903862eb44875606ddc1df599` |
| Renaissance antes da integração | `fb38ac27ae4d3605b4f183cdc581d3e63802716e` |
| Main oficial confirmado por fetch | `6d501c0883e0d3a4c4965a5389398b5290c51b54` |
| Commit de integração local | `7b1f42c13940b4e4ea5718d1d6ba00a3193563b7` |
| HEAD do código verificado | `017994cc5469ba196f7101e9871831dc77ea750b` |

A worktree inicial estava limpa. O branch remoto Renaissance não foi encontrado pelo `ls-remote` exacto. A referência local `codex/gate-5a-pre-integration` preserva o ponto de recuperação. Seis commits Renaissance foram preservados: `9d07b19`, `be8769a`, `dc851e7`, `31dc28f`, `9a805dc` e `fb38ac2`. A integração local com dois pais preservou esses SHAs. `git merge-tree --write-tree` confirmou a ausência de conflitos. A integração trouxe nove commits, com alterações de Baby Aylla, fontes partilhadas e uma junção automática em `.env.example`. A lista inicial era de 83 caminhos no diff Renaissance. O checkout de `main` e o remoto permaneceram fora das operações de escrita.

## Segurança e operação

- **Admin.** As quatro entradas verificadas são `admin/photos`, `moderate`, `export-zip` e `leaderboard`. Usam `ADMIN_MODERATION_SECRET` via Bearer, comparação timing-safe, 503 sem segredo, 401 inválido e respostas no-store. O token concede âmbito administrativo global às memórias dos eventos suportados. Consultas e mutações usam o slug canónico. O Photo Wall legado mantém leitura e upload próprios. O inventário das rotas não revelou um segundo endpoint de moderação. `HAXR_MEMORIES_ADMIN_TOKEN` não é consumido pelo código da RC. Não se identificou cliente administrativo funcional no Edition ou o envio de Bearer em código cliente; consumidores externos permanecem por verificar.
- **Alerta PR #42.** CONFIRMED quanto à existência do alerta histórico. Exposição efectiva da credencial e revogação têm estado UNVERIFIED. A discussão não forneceu comprovação de revogação. O scanner local verifica padrões do checkout actual e tem cobertura limitada. É necessária evidência sanitizada do responsável pelo incidente e dos ambientes afectados. [Revisão do PR #42](https://github.com/MrDimande/haxrsignature-edition-engine/pull/42#discussion_r3941706912)
- **Sessão de convidados.** O servidor assina com HMAC-SHA256 e valida validade, versão e slug. TTL de 24 h, cookie HttpOnly, SameSite=Lax, Secure em HTTPS e scoped a `/api/memories`. Ausência de segredo em runtime hospedado falha fechada. Local dev/test tem segredo efémero. O logout apaga o cookie do dispositivo. Versão e data de corte permitem revogação em massa no runtime actualizado. A emissão agora usa o limitador de mutações já existente com 30 pedidos por 15 minutos por evento e impressão de IP e user agent. O fallback é por instância quando o backend persistente não está disponível. O estado distribuído não foi validado.
- **Modelo de acesso.** Um visitante com acesso ao URL partilhável consegue obter sessão para o evento. O pedido valida origem, slug e limite. A emissão não verifica identidade individual, RSVP ou posse de um QR exclusivo. Galeria, progresso e uploads de Memórias usam sessão por evento. O Photo Wall tem o seu próprio contrato legado. URLs assinados são credenciais temporárias de acesso ao objecto, com validade própria.
- **Consentimento.** O componente de captura exige aceitação na interface e apresenta a conservação privada de seis meses e contacto de privacidade. O contrato de upload inspeccionado não guarda prova de aceitação do lado servidor. A aprovação da política, a data de fecho de leitura e a execução de retenção/remoção carecem de evidência. O fim dos uploads é uma janela independente da leitura do álbum.
- **Moderação.** A API suporta listar por estado, disponibilizar preview assinado e aprovar/rejeitar um ID no evento canónico. A RC não contém um painel para operador. Proposta mínima, sujeita a aprovação de âmbito: interface interna com autenticação existente HAXR, autorização por evento, sessão server-side, fila pending, preview temporário, aprovar/rejeitar, e registo de decisão. Demonstrar com dois operadores e conta de teste no laboratório antes da publicação. A equipa deve designar o responsável e substituto. Manter pré-moderação.
- **Isolamento e integridade.** A galeria de Neidy & José usa approved-only. A assinatura do PUT e a confirmação do upload merecem aceitação real que comprove que o objecto aprovado permanece igual ao examinado. O contrato inspeccionado assina PUT para um caminho canónico e a confirmação consome uma intenção de dados. A API de moderação trabalha sobre metadados. A validade de um PUT já emitido e a imutabilidade do binário aprovado não foram demonstradas no laboratório.
- **Configuração do evento.** 12 desafios, Momento Livre, tabela `none`, approved-only, 15 MB/foto, 60 MB/vídeo, 05/12/2026 às 10h00 a 12/12/2026 às 23h59m59s Africa/Maputo e Explorador da Noite desactivado. Configuração candidata, sujeita a aprovação comercial. O [inventário por ambiente](14-production-configuration-matrix.md) descreve as flags e a precedência do congelamento global.

O inventário Vercel confirmou eixos críticos de configuração. O segredo obrigatório de sessão não consta de Preview nem de Production. O segredo administrativo consta de Production e falta no Preview aplicável à RC. A configuração R2 geral de Preview está incompleta. Consultar a matriz para os estados por chave e o valor de freeze por verificar.

## Compatibilidade histórica

Jessica & Samuel principal e tradicional conservam `legacy-exclude-rejected` nas configurações de Memórias. O Photo Wall é um pipeline legado, com slug próprio e contratos de isolamento cobertos por testes. As contagens históricas por estado não foram consultadas nesta missão. Para verificar o impacto da política, obter autorização de leitura e usar somente agrupamentos por slug e estado, sem seleccionar imagens, nomes, caminhos ou legendas. Rever separadamente os três conjuntos. Qualquer alteração de política ou estados históricos exige revisão e autorização próprias.

## Exportação e capacidade

Antes da correcção, 2.500 itens eram verificados durante a paginação, mas o limite de 500 MiB era aplicado depois de ler os corpos. O ZIP era acumulado em RAM e devolvido numa resposta com capacidade inferior na Vercel. A correcção mantém 2.500 como limite de itens, verifica o tamanho no storage antes dos GET binários, lê cada corpo com limite e timeout, rejeita tamanhos incoerentes, valida também o tamanho efectivo do ZIP (4.000.000 bytes) e devolve 413 se excedido. A exportação é integral ou falha. A verificação sequencial até 2.500 metadados continua sujeita à duração do runtime e não foi medida com carga real. O manifesto contém caminhos, tamanhos e SHA-256. HEIC, HEIF, MOV, MP4 e WebM têm extensões respectivas. O ID completo no nome e a detecção de duplicados protegem a correspondência entre entradas e manifesto. Exceder o tecto requer exportação assíncrona ou por lotes para storage privado, com autorização por evento e descarga assinada. Um vídeo aceite pode exceder o tecto. Esse fluxo de recuperação operacional está por aprovar e validar. [Limites de Vercel Functions](https://vercel.com/docs/functions/limitations)

Com 400 convidados, quatro envios por pessoa, 88% de 1,8 MB e 12% de 18 MB, a estimativa nominal é 5,99 GB brutos. Com 25% de vídeos mantendo a média por tipo, sobe para 9,36 GB. Se todos os 1.600 envios tivessem o limite de vídeo de 60 MB, seriam 96 GB. A projeção depende de adesão, compressão e retenção, e concorre com os restantes eventos. Em R2 Standard, 10 GB-mês, 1 milhão de operações Classe A e 10 milhões Classe B estão incluídos mensalmente. Contar PUT e reenvios como Classe A. Contar HEAD, Range GET, galeria, previews e exportação como Classe B. Incluir armazenamento pendente e histórico. Neon deve ser dimensionado com compute, índices, ligações e transacções de rate limit. Vercel deve considerar invocações, CPU, memória e duração de exportação. As quotas e o uso efectivo das contas não foram comprovados. O custo total de USD 0,00/mês fica UNVERIFIED. [Preços Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) · [Consumo Vercel](https://vercel.com/docs/functions/usage-and-pricing)

## Evidências e classificação

- **UNIT.** Configuração, normalização, formato QR, HMAC, expiração e regras de evento exercitados localmente.
- **MOCK INTEGRATION.** `concurrency-and-regression.test.ts` injecta DB, repositório de intenções, storage, URLs e limitador. Confirma dois resultados idempotentes, um vencedor no consumo e um registo no conjunto simulado. Os testes admin, galeria, upload e exportação exercitam handlers, provider mockado, `queryFn` injectável ou fetch simulado conforme o cenário. A exportação cobre manifesto, limite antes de GET e corpo acima do tamanho anunciado.
- **REAL INTEGRATION — BLOCKED.** Os 17 passos ficam pendentes, desde sessão e intenção até recuperação após falha transitória. Nenhuma escrita ou leitura de conteúdo real foi necessária. A [matriz](14-production-configuration-matrix.md) descreve o ambiente mínimo para retomar.
- **E2E local com serviços interceptados.** O script histórico encontrado no scratch chama o servidor local para páginas e emissão da sessão. Intercepta galeria, upload-intent, PUT e complete. A aprovação na galeria é fixture; os asserts de progresso offline, estado após reenvio e conteúdo da galeria existem. RSVP e bênçãos eram observados no DOM. O estatuto de sessão era verificado, mas o script original não inspeccionava directamente os atributos do cookie do browser. O código original não estava versionado neste branch e não foram localizadas revisões anteriores para provar as diferenças de sincronização e selectores. O Gate 5A preservou as asserções disponíveis, isolou a rede no browser e acrescentou os smokes pedidos.
- **VISUAL QA.** 14 capturas históricas localizadas. As 16 capturas actualizadas estão indexadas e a revisão humana permanece pendente no [Gate 5B](15-gate-5b-acceptance-checklist.md).
- **PHYSICAL DEVICE QA — PENDING.** Pendente iPhone/Safari, Android/Chrome e cartão impresso.
- **QR.** `jsQR 1.4.0` descodificou separadamente o PNG e o SVG rasterizado. Ambos produziram a URL exacta `https://edition.haxrsignature.com/neidyejosewedding/memorias`, versão 5. O ficheiro de geração e os testes verificam ECC Q, 37 módulos de conteúdo, quiet zone 4 e matriz de 45 módulos. PNG de 1024×1024, esmeralda escuro sobre fundo quase branco. Template de 105×148 mm e QR em zona de 52 mm. Teste de impressão e câmara pendentes.

## CI e baseline

O único workflow versionado em `origin/main` é `supabase-preview-migrations.yml`, sem etapa de lint global. O endpoint de checks obrigatórios retornou 403 ao conector. A consulta autenticada por GitHub CLI devolveu zero regras efectivas para main e 404 Branch not protected no endpoint clássico de checks. O lint global não foi identificado como check de merge obrigatório no estado observado. Os baselines `9034f6f` e `origin/main` foram extraídos em directórios temporários com os mesmos binários ESLint. O lint global retornou 1 nos dois baselines e na RC. A comparação por caminho, regra e mensagem identificou os mesmos 16 erros em cada referência, sem diferenças. Houve três avisos de imagem no lint dirigido. O diff histórico contém espaços finais usados como quebras de linha no Markdown. O diff das correcções Gate 5A passou a verificação de whitespace.

## Regressão após a integração e as correcções

| Verificação | Resultado |
|---|---|
| TypeScript | PASS, exit 0. |
| Suite segura | 424/424 em 85 suites, exit 0. Excluídos os ficheiros live. `live-neon.test.ts` pode executar rate limit persistente e não foi invocado. |
| Testes focados de concorrência e segurança | 13/13, exit 0. |
| ESLint dirigido | PASS, zero erros. Três avisos `@next/next/no-img-element`. |
| ESLint global | FAIL, 16 erros preexistentes nas duas referências de comparação. |
| Secret Scan do checkout | PASS, `secret-scan ok`. |
| Build normal | PASS, 69/69 páginas estáticas e compilação Next.js. |
| Playwright local | 15/15 no ensaio integrado final, zero page errors e zero overflow nos checks executados. 16 PNGs, incluindo o convite completo, a grelha completa e o reenvio simulado. Cookie local HttpOnly, SameSite=Lax e Path confirmado no Chromium. |
| QR descodificado | PASS digital nos dois formatos. Contraste calculado de 16,54:1 para as cores do ficheiro. A6 físico PENDING. |

No primeiro ensaio Playwright houve três GET 500. O ensaio final registou dois GET 500 em `/api/blessings`. O handler de leitura devolve 500 quando o provider de bênçãos lança erro por falta de `DATABASE_URL`. A configuração sem DB foi deliberada e o mesmo comportamento consta de teste unitário. O ensaio final registou também um GET 400 no progresso de Jessica & Samuel. A rota devolve 400 quando o domínio de progresso rejeita o pedido e a base de dados estava deliberadamente indisponível. RSVP e mural foram verificados no DOM. Submissão, persistência, confirmação e funcionamento externo permanecem UNVERIFIED. Dois recursos externos foram bloqueados pela política de rede do browser no convite.

A aprovação de um registo altera o estado relacional. O provider R2 inspeccionado não inclui uma condição de escrita única no PUT. Por isso, a integridade entre o binário revisto e o objecto servido após aprovação fica aberta como bloqueador de segurança. A confirmação aceita drenar intenções previamente emitidas mesmo após congelamento ou fecho. As flags impedem novas intenções de Plus Memories e não equivalem à revogação imediata de URLs emitidos.

### Passos do laboratório por aceitar

Todos BLOCKED até identificação do ambiente e autorização. Registar ID sintético, hora, estado e resultado sanitizado para cada passo.

1. Emissão de sessão.
2. Criação de intenção.
3. Emissão de URL assinado.
4. PUT de fotografia sintética.
5. Confirmação da intenção.
6. Persistência Neon dos metadados.
7. Estado pending.
8. Ausência na galeria de convidados.
9. Aprovação por operador.
10. Presença na galeria autorizada.
11. GET da mídia via URL assinado.
12. Exportação autenticada.
13. Recomputar SHA-256 a partir dos ficheiros extraídos e comparar com o manifesto.
14. Repetição idempotente.
15. Rejeição de acesso cruzado.
16. PUT e confirmação de vídeo sintético.
17. Recuperação após falha transitória.

Os logs sanitizados da execução local estão em `tmp/gate5a-tests-final.log`, `tmp/gate5a-build-final.log`, `tmp/gate5a-lint-final.json` e `tmp/gate5a-playwright-verified.log`. O verificador adaptado está em `tmp/gate5a-verify-memories-preview-final.mjs`. Estes artefactos locais estão fora do histórico Git.

## Texto de Pull Request — rascunho local

**Gate 5A — Plus Memories Renaissance para revisão de release**

Integra o `main` oficial preservando os commits Renaissance, endurece a emissão de sessão e torna explícita a capacidade segura da exportação directa. A edição mantém os 12 desafios, Momento Livre, galeria approved-only e os contratos dos convites existentes. Evidências e procedimentos em `docs/plus-memories/13-*`, `14-*` e `15-*`.

Parecer NO-GO para publicação. Bloqueadores: laboratório autorizado Neon/R2, operação da moderação, integridade após aprovação, política de acesso e retenção, evidência do alerta histórico e revisão Gate 5B. A exportação directa tem tecto de 4 MB. A decisão sobre fluxo para volumes superiores deve preceder o compromisso de exportação integral do álbum. PR redigido localmente para revisão da HAXR.
