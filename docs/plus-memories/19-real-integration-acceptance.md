# Gate 5C.1 e 5C.5 — Laboratório e aceitação real

**BLOCKED.** A consulta de inventário usou apenas APIs de metadados. Os destinos abaixo são candidatos identificados, sujeitos a autorização explícita e comprovação de isolamento. Não foi testada nenhuma credencial nem consultado conteúdo de eventos.

| Recurso | Candidato ou condição |
|---|---|
| Neon | HAXR-Business-Suite, `little-band-06036174`. Branch `preview/plus-memories-2-album-e2e-20260928`, `br-damp-bird-ay95daux`, criada com dados do ambiente de origem. A presença da branch não comprova ausência de dados reais. |
| Compute e base | Read-write `ep-holy-art-aytlwegh`, host `ep-holy-art-aytlwegh.c-5.us-east-2.aws.neon.tech`, `neondb`. Compute observado idle, sem pooler. Preferir branch existente schema-only e dedicada caso a candidata não possa ser aprovada como exclusivamente sintética. |
| Papel runtime | Papel não proprietário e sem BYPASSRLS, nome proposto `edition_memories_lab_runtime`. Validar existência e grants antes de injecção. Usar TLS verify-full. Papel local de exportação separado, SELECT limitado e sem UPDATE/DELETE/DDL. |
| R2 | `haxr-memories-preview`, bucket ID `2e3a0420d4aa4b7fa5b49cf5ae5379a5`. Domínio gerido desactivado, sem domínios personalizados ou regras de lock. Lifecycle observado apenas para aborto de multipart abandonado. |
| Namespace | Reservar `neidyejosewedding/immutable/` e UUIDs novos do ensaio. Cada fixture é registada com UUID, chave, digest e referência do ensaio. Reservar fixtures cruzadas apenas no mesmo laboratório isolado. |
| Permissões R2 | Escrita do runtime limitada ao bucket exclusivamente de teste. Confirmar GetObject, HeadObject e PutObject condicionado. Exportador com credencial apenas de leitura. CORS limita origens de browser, sem substituir controlo de acesso ao bucket. Se o bucket não puder ser dedicado, exigir separação equivalente aprovada. |
| CORS | O bucket candidato aceita PUT com `Content-Type` em três Previews anteriores. A origem de laboratório autorizada deve poder enviar `Content-Type` e `If-None-Match` e testar GET/HEAD quando usados directamente pelo browser. Sem wildcard de origem. Preparar mudanças separadamente para aprovação. |
| Custos | Medir cu-horas e armazenamento Neon, PUT/repetições Classe A e HEAD/GET Classe B no R2. Uma foto de 15 MiB e um vídeo de 60 MiB totalizam até 75 MiB, antes de repetições, fixtures e retenção. Validar orçamento e consumo da conta. [Neon](https://neon.com/pricing) · [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) |
| Limpeza | Gerar inventário de UUIDs, chaves e digests da sessão de ensaio. Um operador verifica o destino e autoriza, separadamente, operações exactas sobre as fixtures. Preservar o manifesto e o estado anterior. Evitar limpeza por wildcard ou por prefixo partilhado. |

O papel do runtime necessita USAGE no schema, SELECT/INSERT/UPDATE em `wedding_photos` e `photo_upload_intents`, e EXECUTE nas funções de rate limit. Para aceitar RSVP e bênçãos no mesmo laboratório, usar apenas as permissões previstas pelas migrations aplicáveis, incluindo EXECUTE nas funções de submissão/listagem de bênçãos, RSVP, e acesso mínimo às identidades de teste. As políticas RLS devem cobrir SELECT, INSERT com WITH CHECK e UPDATE com USING/WITH CHECK no slug canónico. Confirmar as políticas efectivas e ausência de grants mais permissivos, em particular políticas permissivas somadas com OR. A exportação tem escopo de evento fixado pela role/RLS e pelo processo local.

## Decisão executiva e resultado da auditoria em leitura

A direcção manteve **BLOCKED — ISOLATION VERIFICATION REQUIRED**. Autorizou nesta fase apenas a auditoria em leitura do par exacto. Foi verificado `transaction_read_only=on` em `neondb` no compute indicado. A consulta devolveu apenas metadados e booleanos de existência.

- **Neon — inapto no estado actual.** Há linhas em `guests`, `wedding_photos` e `photo_upload_intents`, incluindo metadados associados a slugs de eventos históricos. Não foram encontradas linhas de Neidy & José. A ausência de dados reais não pode ser certificada. Nenhum registo individual foi inspeccionado.
- **Papel.** Existem `edition_runtime` e `haxr_edition_runtime`, ambos com login e sem BYPASSRLS. Ambos têm SELECT, INSERT, UPDATE e **DELETE** efectivos nas duas tabelas de memórias. Ambas têm RLS ligada, mas políticas permissivas incluem `USING (true)` e `WITH CHECK (true)`. O papel `neondb_owner` tem BYPASSRLS e CREATEROLE. Os papéis propostos `edition_memories_lab_runtime` e `edition_memories_lab_export` não foram identificados. Não reutilizar os papéis existentes para este ensaio.
- **Schema.** O RPC de rate limiting existe. Os RPCs de listagem/submissão de bênçãos esperados pelo Edition estão ausentes na branch candidata. O mural não pode ser aceite nessa base tal como está.
- **R2 — prefixo livre, exclusividade não demonstrada.** O bucket contém pelo menos um objecto. O inventário não encontrou objectos em `neidyejosewedding/` ou `neidyejosewedding/immutable/`. O resultado não prova exclusividade futura ou escopo IAM por prefixo. A ligação candidata não deve receber escritas.
- **Alternativa exigida.** Indicar, para aprovação, uma base existente schema-only ou comprovadamente sintética, com papel dedicado e RLS de evento, mais um bucket existente exclusivamente reservado ao ensaio ou isolamento equivalente demonstrável. As branches de outros produtos não foram seleccionadas.

### Proposta mínima CORS

Para revisão no browser em loopback, reservar a origem exacta `http://127.0.0.1:3205` do laboratório. Acrescentar uma regra com PUT e cabeçalhos `Content-Type`, `If-None-Match`. Incluir GET/HEAD e `Range` apenas se o cliente consumir as URLs de leitura directamente nessa origem. Usar uma regra separada para um Preview autorizado, com a sua origem exacta. Preservar as regras dos Previews anteriores. Antes da mudança, confirmar o destino exclusivo e recolher aprovação expressa para execução por administrador Cloudflare. A inspeção não alterou CORS.

## Pedido consolidado à direcção

Indicar um par alternativo existente, comprovadamente dedicado a fixtures. A branch candidata está inapta no estado observado. Qualquer proposta futura de reaproveitamento exige nova avaliação de isolamento e autorização separada. Identificar projecto, branch, compute/host, base, papel efectivo, bucket, prefixos e origem CORS. Autorizar independentemente qualquer ajuste de CORS ou grants. Identificar os operadores de moderação e a forma de lhes entregar acesso ao painel canónico. Entregar credenciais pelos mecanismos de gestão de segredos da HAXR, com validade e escopo de teste. Nenhum segredo é necessário na resposta do chat.

## Arranque local seguro em Windows

Verificar a aprovação e o destino antes de ligar serviços. Num PowerShell 7 dedicado, confirmar que só existe `.env.example` na worktree e que não há configuração externa herdada. O exemplo mantém os valores apenas no processo local e valida o host, a base e o papel aprovados antes de iniciar. Ele é um procedimento pós-autorização. O modo exportação usa outro processo e credenciais exclusivamente de leitura, como descrito no [runbook](20-secure-export-runbook.md).

```powershell
Set-Location 'C:/project-x/edition-plus-memories-neidy-jose-wt'
if (Get-ChildItem -File -Force -Filter '.env*' | Where-Object Name -ne '.env.example') {
    throw 'Use uma worktree sem ficheiros de configuração efectivos.'
}
if (Get-ChildItem Env: | Where-Object Name -Match '^(DATABASE_|CLOUDFLARE_R2_|RESEND_|SUPABASE_|NEXT_PUBLIC_SUPABASE_|VERCEL|HAXR_(API_BACKEND|CORE_|STORAGE_WRITE_FREEZE)|ADMIN_MODERATION_SECRET|MEMORIES_)') {
    throw 'Use uma consola sem configuração herdada dos serviços.'
}
$approvedHost = Read-Host 'Host Neon autorizado'
$approvedDatabase = Read-Host 'Base sintética autorizada'
$approvedRole = Read-Host 'Papel de runtime autorizado'
$approvedBucket = Read-Host 'Bucket privado autorizado'
$approvedR2Endpoint = [uri](Read-Host 'Endpoint HTTPS do bucket de laboratório')
if ($approvedHost -notmatch '\.neon\.tech$' -or
    $approvedHost -match '^ep-lingering-base-ay6jd085(?:-pooler)?\.' -or
    $approvedBucket -in @('wedding-photos','haxr-wedding-photos') -or
    $approvedRole -match 'owner|admin' -or
    $approvedR2Endpoint.Scheme -ne 'https' -or
    $approvedR2Endpoint.Host -notmatch '\.r2\.cloudflarestorage\.com$' -or
    $approvedR2Endpoint.UserInfo -or $approvedR2Endpoint.Query -or
    $approvedR2Endpoint.AbsolutePath -ne '/') {
    throw 'Metadados incompatíveis com o laboratório.'
}
$keys = @('DATABASE_URL','CLOUDFLARE_R2_ACCESS_KEY_ID','CLOUDFLARE_R2_SECRET_ACCESS_KEY','ADMIN_MODERATION_SECRET')
$settings = @{
    DATABASE_PROVIDER = 'neon'
    STORAGE_PROVIDER = 'r2-s3'
    CLOUDFLARE_R2_ENDPOINT = $approvedR2Endpoint.AbsoluteUri
    CLOUDFLARE_R2_BUCKET_NAME = $approvedBucket
    MEMORIES_GUEST_SESSION_VERSION = '1'
    HAXR_API_BACKEND = 'local'
    HAXR_ALLOW_LOCAL_RSVP = 'true'
    HAXR_LOCAL_RSVP_ALLOWED_SLUGS = 'neidyejosewedding'
    HAXR_RSVP_NOTIFICATION_MODE = 'disabled'
    MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT = [DateTimeOffset]::UtcNow.AddMinutes(-2).ToString('o')
    MEMORIES_NEIDYEJOSEWEDDING_CLOSES_AT = [DateTimeOffset]::UtcNow.AddHours(2).ToString('o')
}
try {
    foreach ($key in $keys) {
        $secret = Read-Host $key -AsSecureString
        try { [Environment]::SetEnvironmentVariable($key, [Net.NetworkCredential]::new('', $secret).Password, 'Process') }
        finally { $secret.Dispose() }
    }
    $db = $null
    if (![uri]::TryCreate($env:DATABASE_URL, [UriKind]::Absolute, [ref]$db) -or
        $db.Scheme -notin @('postgresql','postgres') -or $db.Host -ne $approvedHost -or
        [uri]::UnescapeDataString($db.AbsolutePath.TrimStart('/')) -cne $approvedDatabase -or
        [uri]::UnescapeDataString(($db.UserInfo -split ':',2)[0]) -cne $approvedRole) {
        throw 'O destino da ligação não coincide com a autorização.'
    }
    $settings.MEMORIES_GUEST_SESSION_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
    if ($LASTEXITCODE -or $settings.MEMORIES_GUEST_SESSION_SECRET.Length -ne 64) { throw 'Falha ao gerar segredo de sessão.' }
    foreach ($key in $settings.Keys) { [Environment]::SetEnvironmentVariable($key, $settings[$key], 'Process') }
    node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3205
} finally {
    foreach ($key in ($keys + @($settings.Keys))) { [Environment]::SetEnvironmentVariable($key, $null, 'Process') }
    $settings.Clear()
    $db = $null
}
```

Construir previamente em sessão limpa com `npm run build`. Quando a organização exigir reutilização temporária de credenciais, usar o cofre corporativo. Em Windows, o operador pode usar DPAPI através de `Export-Clixml` sobre SecureString ou PSCredential, fora da worktree, com ACL exclusiva e a mesma conta e máquina na importação. Não guardar texto simples, argumentos de comando, capturas com URLs assinados, ou resposta de sessão. [Microsoft Export-Clixml](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/export-clixml)

## Matriz de aceitação

Todos os passos permanecem **BLOCKED** até autorização efectiva do ambiente. Guardar apenas IDs sintéticos, códigos HTTP, estados e digests.

| # | Passo | Evidência esperada |
|---|---|---|
| 1 | Sessão | Cookie configurado e scope correcto, sem guardar o valor. |
| 2 | Intenção | ID e slug corretos. |
| 3 | Assinatura | URL temporário com a condição defensiva e headers do contrato, sem guardar o URL. |
| 4 | PUT foto | Ficheiro sintético superior a 4 MB, dentro do limite. |
| 5 | Confirmação | Código e ID aceites, SHA-256 do corpo confirmado. |
| 6 | Persistência Neon | Consultar somente ID, slug, estado e identidade de objecto. |
| 7 | Pending | Estado inicial pending. |
| 8 | Galeria | Ausência do ID pendente. |
| 9 | Revisão | Operador e reprodução autorizados, preview inacessível a convidado. |
| 10 | Aprovação | Auditoria, ID, transição e identidade revistos. |
| 11 | Apresentação | Galeria autorizada inclui o ID aprovado. |
| 12 | Leitura real | GET e digest do objecto iguais ao conteúdo aprovado. |
| 13 | Exportação | Ficheiros íntegros, manifesto, estado completo. |
| 14 | Idempotência | Repetição conserva um registo e um objecto. |
| 15 | Isolamento | Evento incorrecto não consegue obter nem alterar a memória. |
| 16 | Vídeo | Upload e reprodução de ficheiro sintético representativo de 60 MiB. |
| 17 | Recuperação | Falha transitória no laboratório, reenvio normal e confirmação consistente. |

Aceitar adicionalmente as invariantes de escrita única e a revisão/ocultação administrativa, bem como RSVP e mural de bênçãos com fixtures sintéticas. Não incluir credenciais, dados pessoais ou links assinados nas evidências.
