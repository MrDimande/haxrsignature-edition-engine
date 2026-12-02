# Runbook Operacional e Rollback — Plus Memories (HAXR Signature Edition)

**Data:** 2 de Dezembro de 2026  
**Escopo:** Operação segura do motor Plus Memories (`neidyejosewedding` e experiências activas) em Produção / Preview.  
**Princípio:** Fail-closed por defeito · Zero eliminação de dados em R2/Neon durante incidentes.

---

## 1. Matriz de Variáveis de Controlo (Vercel Environment)

| Variável | Obrigatória (Prod) | Comportamento / Uso |
|---|---|---|
| `ADMIN_MODERATION_SECRET` | Sim | Segredo Bearer exclusivo para `admin/photos`, `moderate` e `export-zip`. Ausente → HTTP `503`. |
| `MEMORIES_GUEST_SESSION_SECRET` | Sim (`>= 16` chars, recomendado `>= 32`) | Chave HMAC-SHA256 para cookies `HttpOnly; SameSite=Lax` (`haxr_memories_guest_<slug>`). Ausente em Prod → HTTP `503`. |
| `MEMORIES_GUEST_SESSION_VERSION` | Recomendada (`"1"`) | Incrementar (`"2"`, `"3"`, ...) invalida instantaneamente todas as sessões de convidado emitidas. |
| `MEMORIES_GUEST_SESSION_REVOKED_BEFORE` | Opcional | ISO-8601 ou timestamp epoch (ms/s): rejeita sessões emitidas antes do instante definido (`revoked`). |
| `HAXR_STORAGE_WRITE_FREEZE` | `"true"` durante freeze / `"false"` activo | Apenas a string exacta `"true"` bloqueia envios com `STORAGE_WRITE_FROZEN` (`lib/memories/storage/freeze.ts`). |
| `MEMORIES_UPLOADS_DISABLED` / `MEMORIES_UPLOADS_DISABLED_NEIDYEJOSEWEDDING` | Opcional (`"false"`) | Desactiva imediatamente novos envios globalmente ou apenas para Neidy & José. |
| `MEMORIES_GALLERY_DISABLED` / `MEMORIES_GALLERY_DISABLED_NEIDYEJOSEWEDDING` | Opcional (`"false"`) | Oculta imediatamente a galeria pública globalmente ou apenas para Neidy & José. |
| `MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT` / `_CLOSES_AT` | Opcional (ISO-8601) | Sobrepõe sem novo deploy a janela oficial (`2026-12-05T10:00:00+02:00` → `2026-12-12T23:59:59+02:00`). |
| `STORAGE_PROVIDER` / `DATABASE_PROVIDER` | `"r2-s3"` / `"neon"` | Providers canónicos configurados para R2 + Neon (`edition_runtime`). |

> **Nota sobre credenciais:** Nunca expor valores com `NEXT_PUBLIC_*`, nunca gravar segredos no repositório e utilizar exclusivamente valores gerados com CSPRNG distinto para cada ambiente.

---

## 2. Rotina de Moderação Administrativa

O evento `neidyejosewedding` opera com política **`approved-only`**: todas as memórias entram em `pending` e **só aparecem ao público após aprovação**.

### 2.1. Listar memórias pendentes e contagens por estado

```bash
curl -sS "https://edition.haxrsignature.com/api/memories/admin/photos?slug=neidyejosewedding&status=pending&limit=100&offset=0" \
  -H "Authorization: Bearer $ADMIN_MODERATION_SECRET"
```

Estados válidos para `status`: `pending`, `approved`, `rejected`, `all`. A resposta devolve `counts` e `items` com `Cache-Control: no-store`.

### 2.2. Aprovar ou rejeitar (ocultar) uma memória

```bash
curl -sS -X POST "https://edition.haxrsignature.com/api/memories/moderate" \
  -H "Authorization: Bearer $ADMIN_MODERATION_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"slug":"neidyejosewedding","photoId":"<UUID>","action":"approve"}'
```

- `action`: exclusivamente `"approve"` ou `"reject"`.
- O servidor valida `photoId` como UUID, verifica correspondência estrita com `slug` e rejeita pedidos sem Bearer válido (`401`) ou sem segredo configurado (`503`).

---

## 3. Exportação de Acervo (ZIP + Manifesto SHA-256)

Para entregar o património completo ao casal após o fecho da cápsula (ou gerar arquivo intermédio):

```bash
curl -fL "https://edition.haxrsignature.com/api/memories/export-zip?slug=neidyejosewedding&includePending=false" \
  -H "Authorization: Bearer $ADMIN_MODERATION_SECRET" \
  -o "neidyejosewedding-memories.zip"
```

- **Conteúdo do ZIP:** Ficheiros originais organizados por mesa/categoria sanitizada + `MANIFEST.json` na raiz contendo metadados por ficheiro e hash `sha256`.
- **Integridade Garantida:** `generateMemoriesZip` falha ruidosamente com HTTP `502` (`EXPORT_DOWNLOAD_FAILED` ou `EXPORT_TRUNCATED_DOWNLOAD`) se algum binário falhar descarga ou ficar truncado face ao `Content-Length`.
- **Limites Operacionais (`lib/memories/export.ts`):** Máximo de **2.500** ficheiros (`MAX_MEMORIES_EXPORT_ITEMS`) e **500 MB** agregados (`MAX_MEMORIES_EXPORT_BYTES`); se ultrapassar, devolve HTTP `413` (`EXPORT_LIMIT_EXCEEDED`) — nesse caso exportar por lotes ou directamente do bucket R2 por prefixo `neidyejosewedding/`.

---

## 4. Resposta Rápida a Incidentes (Sem Deploy de Código)

Em caso de abuso, tráfego anómalo ou pedido urgente dos anfitriões, executar na Vercel (Production Env + Redeploy imediato ou Edge Config / Env update):

1. **Parar todas as escritas imediatamente:** definir `HAXR_STORAGE_WRITE_FREEZE=true` (ou `MEMORIES_UPLOADS_DISABLED_NEIDYEJOSEWEDDING=true`).
2. **Ocultar galeria pública mantendo uploads/moderação:** definir `MEMORIES_GALLERY_DISABLED_NEIDYEJOSEWEDDING=true`.
3. **Revogar sessões de convidados em massa:** incrementar `MEMORIES_GUEST_SESSION_VERSION` (ex.: `1` → `2`) ou definir `MEMORIES_GUEST_SESSION_REVOKED_BEFORE` com timestamp actual; impede novas assinaturas/uploads com cookies anteriores.
4. **Encerrar janela temporal antes do previsto:** definir `MEMORIES_NEIDYEJOSEWEDDING_CLOSES_AT` para um timestamp já passado; novas tentativas retornam `EVENT_WINDOW_CLOSED`.

---

## 5. Procedimento de Rollback Seguro

1. **Rollback de Aplicação (Zero Impacto em Dados):**
   - Na Vercel, promover o deployment estável imediatamente anterior (*Instant Rollback*) **ou** reverter o commit/PR da feature branch sem executar scripts destrutivos.
   - As rotas anteriores (`jessicasamuelwedding`, `jessicaesamueltraditionalwedding` e restantes convites) permanecem intactas.
2. **Desactivação Isolada do Novo Evento (Preferencial antes de rollback completo):**
   - Activar `MEMORIES_UPLOADS_DISABLED_NEIDYEJOSEWEDDING=true` e `MEMORIES_GALLERY_DISABLED_NEIDYEJOSEWEDDING=true`, ou alterar `features.memories.enabled` para `false` em `data/invitations.ts`.
   - O convite principal `/neidyejosewedding` continua 100% operacional (RSVP, Bênçãos, Cerimónia, Passe Digital) ocultando apenas o cartão `#memorias`.
3. **Invariante Absoluto de Preservação:**
   - **Nunca** executar `DELETE` / `TRUNCATE` no Neon (`edition_runtime` já impede `DELETE` e DDL na base de dados) nem apagar objectos do bucket R2 durante um rollback. Todos os binários sob `neidyejosewedding/<photoId>/original.*` e registos em `wedding_photos` permanecem preservados para auditoria e exportação.
