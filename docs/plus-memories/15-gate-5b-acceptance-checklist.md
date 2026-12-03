# Gate 5B — Aceitação visual e funcional

**PENDING** para aprovação humana e dispositivos físicos. O endereço local de revisão é [http://127.0.0.1:3205/neidyejosewedding/memorias](http://127.0.0.1:3205/neidyejosewedding/memorias) e o [convite original](http://127.0.0.1:3205/neidyejosewedding). Requer Node.js e dependências do lockfile, com as variáveis externas de DB, R2, RSVP e email ausentes. Executar na worktree Renaissance. Usar uma sessão PowerShell dedicada. O servidor dura enquanto o comando estiver em execução e arranca com bloqueio de novas intenções de upload.

```powershell
Set-Location 'C:/project-x/edition-plus-memories-neidy-jose-wt'
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build falhou' }
$env:MEMORIES_GUEST_SESSION_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$env:HAXR_STORAGE_WRITE_FREEZE = "true"
try {
    node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3205
} finally {
    Remove-Item Env:MEMORIES_GUEST_SESSION_SECRET,Env:HAXR_STORAGE_WRITE_FREEZE -ErrorAction SilentlyContinue
}
```

Para inspecção visual no smartphone, usar uma rede privada com ambos os dispositivos e trocar `127.0.0.1` pelo IPv4 privado da máquina no argumento `-H` do servidor e no URL aberto pelo telefone. Restringir temporariamente a porta 3205 aos dispositivos autorizados pela firewall e fechar o processo no fim. HTTP de LAN serve para revisão visual. Usar HTTPS com certificado confiável pelos dispositivos, ou um Preview protegido e autorizado, para confirmar câmara, partilha nativa e cookies Secure. O QR oficial resolve para o domínio público. Conferir o destino na pré-visualização da câmara e usar o endereço isolado para o ensaio do fluxo.

## Inventário visual

As 14 capturas originais foram localizadas na pasta referida no [plano do Gate 5](09-plano-preview-e-gate-5.md#evidências-visuais-capturadas-14-artefactos). O guião abaixo cobre também o convite completo e distingue os estados que exigem aceitação funcional.

| Evidência | Revisão humana |
|---|---|
| 01 — convite e secção Eu Espio | Preservar hierarquia do convite, CTA, RSVP e bênçãos. |
| 02 e 03 — introdução, cápsula e progresso | Verificar identidade, monograma, janela e leitura em ecrã pequeno. |
| 04 e 05 — 12 desafios e Momento Livre | Rever sequência, legibilidade, ausência de mesas e Explorador da Noite. |
| 06 e 07 — captura, limites e consentimento | Escolher foto/vídeo, verificar pré-visualização, controlo EXIF e bloqueio até consentimento. |
| 08 — fila offline | Desligar a rede, guardar localmente e observar a contagem intacta. Restaurar a rede e confirmar reconciliação. |
| 09 e 10 — galeria vazia e preenchida | Confirmar ordenação, filtro, paginação e aprovação prévia no ambiente real isolado. |
| 11 — lightbox | Testar abrir, fechar, teclado, gesto, Guardar e Partilhar quando suportado. |
| 12 — tablet e rodapé | Rever quebra de linhas, overflow e termos. |
| 13 — Jessica & Samuel | Rever mesa 07, Explorador da Noite e experiência tradicional. |
| 14 — A6 | Imprimir a 100%, verificar margens e descodificar nos dois telefones. |
| Estado de envio | A captura 16 mostra o reenvio com PUT simulado. Para aceitar o envio real, confirmar progresso online com ficheiro sintético em ligação limitada. Confirmar sucesso pendente após confirmação do servidor. |

## Ensaio físico

- iPhone/Safari e Android/Chrome. Anotar modelo, versão de OS/browser, ligação, hora e ID sintético.
- Abrir o cartão A6 impresso em boa luz e luz reduzida. Confirmar na câmara o URL exacto, sem submeter pelo domínio público.
- No ambiente HTTPS isolado, testar permissionamento da câmara, biblioteca, HEIC quando suportado, MP4 ou MOV, rotação, toque, foco e retorno à página.
- Repetir antes, durante e depois da janela de upload. Durante a janela, testar progressão, recarga, perda transitória de rede, reenvio e ausência de duplicados.
- Com um operador, confirmar conteúdo pendente invisível, aprovação, visualização assinada, rejeição e comportamento de uma ligação previamente emitida.
- Confirmar RSVP e bênçãos via serviços sintéticos autorizados. Validar ainda Jessica & Samuel principal/tradicional, Alexandrina & Kenneth, Atália & Nataniel e Baby Aylla.
- Registar a decisão do Gate 5B e anexar as evidências. A aprovação visual é independente da aceitação operacional e de uma futura autorização de publicação.

## Ficheiros de evidência local

| Captura | Gate 5 original | Gate 5A |
|---|---|---|
| 01-convite-neidy-jose-secao-eu-espio.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/01-convite-neidy-jose-secao-eu-espio.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/01-convite-neidy-jose-secao-eu-espio.png) |
| 02-memorias-neidy-jose-hero-intro-desktop.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/02-memorias-neidy-jose-hero-intro-desktop.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/02-memorias-neidy-jose-hero-intro-desktop.png) |
| 03-memorias-neidy-jose-hero-mobile-390.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/03-memorias-neidy-jose-hero-mobile-390.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/03-memorias-neidy-jose-hero-mobile-390.png) |
| 04-memorias-neidy-jose-desafios-mobile-320.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/04-memorias-neidy-jose-desafios-mobile-320.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/04-memorias-neidy-jose-desafios-mobile-320.png) |
| 05-memorias-neidy-jose-desafios-grelha-desktop.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/05-memorias-neidy-jose-desafios-grelha-desktop.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/05-memorias-neidy-jose-desafios-grelha-desktop.png) |
| 06-memorias-neidy-jose-modal-selecao.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/06-memorias-neidy-jose-modal-selecao.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/06-memorias-neidy-jose-modal-selecao.png) |
| 07-memorias-neidy-jose-modal-preview-consentimento.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/07-memorias-neidy-jose-modal-preview-consentimento.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/07-memorias-neidy-jose-modal-preview-consentimento.png) |
| 08-memorias-neidy-jose-offline-honesto.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/08-memorias-neidy-jose-offline-honesto.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/08-memorias-neidy-jose-offline-honesto.png) |
| 09-memorias-neidy-jose-galeria-vazia.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/09-memorias-neidy-jose-galeria-vazia.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/09-memorias-neidy-jose-galeria-vazia.png) |
| 10-memorias-neidy-jose-galeria-preenchida.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/10-memorias-neidy-jose-galeria-preenchida.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/10-memorias-neidy-jose-galeria-preenchida.png) |
| 11-memorias-neidy-jose-lightbox.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/11-memorias-neidy-jose-lightbox.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/11-memorias-neidy-jose-lightbox.png) |
| 12-memorias-neidy-jose-rodape-e-tablet-768.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/12-memorias-neidy-jose-rodape-e-tablet-768.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/12-memorias-neidy-jose-rodape-e-tablet-768.png) |
| 13-regressao-jessica-samuel-memorias.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/13-regressao-jessica-samuel-memorias.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/13-regressao-jessica-samuel-memorias.png) |
| 14-cartao-qr-neidy-jose-a6.png | [Original](file:///C:/Users/Aldim/.gemini/antigravity/brain/d9cee597-ee2b-48c1-a9cd-694f3034557c/screenshots/14-cartao-qr-neidy-jose-a6.png) | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/14-cartao-qr-neidy-jose-a6.png) |
| 15-convite-neidy-jose-completo.png | — | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/15-convite-neidy-jose-completo.png) |
| 16-envio-da-fila-simulado.png | — | [Gate 5A](file:///C:/project-x/edition-plus-memories-neidy-jose-wt/tmp/gate5a-screenshots/16-envio-da-fila-simulado.png) |

## Gate 5C — revisão paralela

[Studio sintético em loopback](http://127.0.0.1:3207/api/memories/admin/studio-demo). A revisão desktop e mobile usa dados de demonstração e o mesmo renderizador do Studio protegido. Os PNG estão em `tmp/gate5c-studio-screenshots`. As capturas de regressão dos convites são guardadas separadamente em `tmp/gate5c-screenshots`. A rota de operação do Studio requer ligação autenticada do Core. O ensaio físico continua PENDING em iPhone/Safari e Android/Chrome. Repetir a sequência acima para câmara, foto, vídeo, transição offline, recuperação, e QR A6.
