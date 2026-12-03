# Gate 5C.4 · Exportação local segura do álbum

O ZIP HTTP continua reservado a exportações pequenas. A rota administrativa `/api/memories/export-zip` devolve HTTP 413 quando o volume excede o limite directo de 4 MB. O CLI local descarrega os ficheiros originais directamente do R2 para disco, um de cada vez. Pode processar fotografias acima de 4 MB e vídeos até ao limite configurado para o evento. Conserva o formato, o desafio ou Momento Livre e, quando aplicável, a mesa em subpasta.

## Autorizações e configuração

Executar na worktree da Release Candidate com as dependências do lockfile. Usar uma sessão dedicada de PowerShell e um directório de saída existente, local, privado, com espaço para o álbum e fora das worktrees Git e de pastas sincronizadas. Conservar o destino num volume cifrado, com acesso restrito ao operador. Os ficheiros e o manifesto estão sujeitos à mesma política de retenção que o álbum.

- Confirmar que a autorização cobre o evento, o endpoint e a base Neon, o papel, a conta e o bucket R2 e a transferência dos objectos. Uma autorização de inventário ou contagem não autoriza o CLI.
- `DATABASE_PROVIDER=neon`. Injectar `DATABASE_URL` de um papel dedicado, sem escrita nem `BYPASSRLS`, com `CONNECT`, `USAGE` do schema e `SELECT` apenas sobre as colunas `id`, `invitation_slug`, `moderation_status`, `challenge_id`, `table_id`, `storage_path` e `content_type` de `public.wedding_photos`. A política RLS deve limitar o papel ao evento autorizado. Confirmar os grants, a política e a contagem esperada por via autorizada antes do primeiro uso.
- `STORAGE_PROVIDER=r2-s3`. Configurar `CLOUDFLARE_R2_ENDPOINT`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_ACCESS_KEY_ID` e `CLOUDFLARE_R2_SECRET_ACCESS_KEY` da credencial Object Read dedicada ao bucket autorizado. A chave R2 tem âmbito de bucket. No CLI, as chaves de objecto têm de corresponder ao evento e ao ID do registo. A ferramenta não lista chaves, altera metadados nem escreve na origem. [Permissões de tokens R2](https://developers.cloudflare.com/r2/api/tokens/)
- Definir `MEMORIES_EXPORT_EVENT` com o slug canónico autorizado. O argumento `--event` tem de coincidir. As credenciais de moderação HTTP e de upload não são usadas pelo CLI.
- Usar o procedimento de injecção de credenciais do [laboratório de integração](19-real-integration-acceptance.md) ou a sessão dedicada abaixo. Os três valores protegidos são pedidos sem eco e removidos do ambiente do processo quando o CLI termina. Não executar sob transcrição de consola nem guardar estes valores em `.env`.

```powershell
$env:DATABASE_PROVIDER = 'neon'
$env:STORAGE_PROVIDER = 'r2-s3'
$env:MEMORIES_EXPORT_EVENT = 'neidyejosewedding'
$env:CLOUDFLARE_R2_ENDPOINT = Read-Host 'Endpoint R2 autorizado'
$env:CLOUDFLARE_R2_BUCKET_NAME = Read-Host 'Bucket R2 autorizado'
$exportDestination = Read-Host 'Directório privado absoluto com espaço disponível'
$exportCredentialNames = @('DATABASE_URL', 'CLOUDFLARE_R2_ACCESS_KEY_ID', 'CLOUDFLARE_R2_SECRET_ACCESS_KEY')

try {
    foreach ($exportName in $exportCredentialNames) {
        $exportSecret = Read-Host $exportName -AsSecureString
        $exportPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($exportSecret)
        try {
            Set-Item -LiteralPath "Env:$exportName" -Value ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($exportPointer))
        } finally {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($exportPointer)
            $exportSecret.Dispose()
        }
    }

    node --import tsx scripts/export-memories-local.ts --event $env:MEMORIES_EXPORT_EVENT --output $exportDestination
    $exportExitCode = $LASTEXITCODE
} finally {
    foreach ($exportName in $exportCredentialNames) {
        Remove-Item -LiteralPath "Env:$exportName" -ErrorAction SilentlyContinue
    }
}
"Resultado do CLI: $exportExitCode"
```

## Recuperação e entrega

O CLI gera uma pasta `<evento>-<sha256-do-inventário>` e escreve `MANIFEST.json` nessa pasta. O manifesto contém passagem, contagens, caminhos relativos, tipos, tamanhos, SHA-256 e proveniência. A consulta filtra por evento e estado `approved`. O CLI volta a consultar o conjunto aprovado antes de terminar. Qualquer divergência ou falha nessa segunda consulta torna a exportação incompleta.

| Código | Resultado |
| --- | --- |
| 0 | Todas as entradas aprovadas do inventário foram verificadas. Confirmar `status: "complete"` e `verified = expected` antes da entrega. |
| 1 | Configuração, inventário inicial ou escrita indisponível. Tratar a execução como falhada mesmo que exista um manifesto de outra execução. |
| 2 | Exportação incompleta ou ausência de registos aprovados. Consultar `status` e `entries` no manifesto. |

Cada descarga valida o tamanho e o tipo reportados pelo R2. Os ficheiros vinculados são comparados com o SHA-256 da identidade aprovada e só são publicados localmente depois dessa comparação. Para Neidy & José, um registo histórico sem essa identidade é marcado `unbound` e o conjunto fica incompleto. Nos restantes eventos, a ferramenta pode descarregar objectos históricos aprovados. Usa uma leitura condicional sobre o ETag observado para detectar alterações entre a consulta e a descarga. O manifesto distingue essa proveniência como `legacy-unbound`: o SHA-256 certifica os bytes recebidos, sem demonstrar a correspondência com os bytes vistos na moderação histórica. [Operações compatíveis com S3 no R2](https://developers.cloudflare.com/r2/api/s3/api/)

Reexecutar o mesmo comando após resolver a falha. Com o mesmo inventário, os ficheiros vinculados são reutilizados apenas depois de o CLI recalcular o hash local e o confrontar com a identidade aprovada. Esta reutilização valida a cópia local; não representa um novo teste de disponibilidade do objecto remoto. Os históricos são lidos novamente. Alterações nos registos aprovados geram um novo directório e os ficheiros previamente exportados permanecem privados. Se o processo terminar abruptamente, podem permanecer ficheiros locais `.part` após a última tentativa.

Entregar apenas os caminhos do manifesto da execução bem-sucedida, após aprovação da política de entrega. É possível verificar cada ficheiro com `Get-FileHash -Algorithm SHA256` e comparar com `sha256`. Um ficheiro ausente, truncado, acima do tamanho anunciado, diferente do hash aprovado ou uma falha de acesso produz entrada de omissão e impede o sucesso integral.

## Evidência

```powershell
node --import tsx --test lib/memories/local-export.test.ts
```

Testes sintéticos locais cobrem ficheiros de 5 MiB e 60 MiB, organização por desafio e mesa, repetição, reparação de cópia corrompida, objecto ausente, corpo truncado e sobredimensionado, isolamento, recuperação, destino redireccionado, exportação histórica e uma alteração de aprovações em curso. A evidência mede os tamanhos e verifica SHA-256 com streams sintéticos. A aceitação da leitura Neon/R2, incluindo a condição do ETag no R2, permanece **BLOCKED** até haver autorização para o laboratório isolado.
