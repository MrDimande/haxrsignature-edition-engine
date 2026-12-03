# Gate 5C — Resolução de bloqueadores

Data da missão 3 de Dezembro de 2026. HEAD inicial `e3c79cef07cf700c939bbfa9f6b0207741891efa`, `origin/main` integrado `6d501c0883e0d3a4c4965a5389398b5290c51b54`, ponto de recuperação `codex/gate-5a-pre-integration`. A worktree inicial estava limpa. Ver [evidência anterior](13-independent-release-audit.md), [configuração](14-production-configuration-matrix.md) e [checklist visual](15-gate-5b-acceptance-checklist.md).

## Incidente histórico PR #42

**Exposição confirmada, revogação UNVERIFIED.** A inspecção sanitizada do ficheiro `lib/db/live-neon.test.ts` encontrou uma URI Neon com palavra-passe não-placeholder no HEAD do PR `45e803ebcecd54b5aa046e7e5c98e4b1c2efc13e` e no merge `f7768a07cadf82ac8d13c0eaff1c2f383ccd2914`, de 5 de Setembro. A nomenclatura do papel indica proprietário ou administração. Essa inferência não comprova os grants históricos. O identificador do endpoint coincide com o que a documentação do Gate 5 anterior associa ao cutover de produção. O scan do checkout actual e a remoção da credencial na versão revista não resolvem a exposição no histórico. [PR #42](https://github.com/MrDimande/haxrsignature-edition-engine/pull/42) · [Alerta de revisão](https://github.com/MrDimande/haxrsignature-edition-engine/pull/42#discussion_r3941706912)

Estado operacional da credencial e utilização no runtime actual por determinar pelo proprietário. Solicitar registo sanitizado de revogação ou rotação, verificação de sessões/auditoria no período aplicável, revisão de grants e comprovação de que o runtime actual utiliza credencial distinta e com menor privilégio. Não testar a palavra-passe histórica. Este ponto mantém **NO-GO** até evidência verificável. A investigação não alterou credenciais ou produção.

## Privacidade e política do evento

A proposta continua com 12 desafios, Momento Livre, QR geral, `tablePolicy: "none"`, galeria approved-only e competição desactivada. Janela de upload de 05/12/2026 às 10h00 a 12/12/2026 às 23h59m59s, Africa/Maputo. Fotografias até 15 MiB e vídeos até 60 MiB, condicionados à aceitação real. As decisões abaixo requerem validação humana.

| Decisão | Proposta e evidência a aprovar | Estado |
|---|---|---|
| Acesso por QR partilhável | Quem tem o endereço pode obter sessão do evento. Aprovar texto entregue com o QR. | PENDING |
| RSVP | Sessão de memórias não comprova RSVP. Aprovar esta regra e o texto apresentado aos convidados. | PENDING |
| Consentimento | A caixa é obrigatória na interface. Definir texto, versão, fundamento, registo e tratamento do pedido de remoção. O Gate 5A não estabeleceu prova persistida de consentimento. | PENDING |
| Visibilidade | Apenas memórias aprovadas. Precisar público autorizado e responsável pela moderação. | PENDING |
| Período de uploads | Aprovar a janela em Africa/Maputo e a disponibilidade de vídeo conforme a prova real. | PENDING |
| Período de leitura | Definir início e fim independentemente da janela de recolha. | PENDING |
| Retenção | A interface propõe seis meses. Aprovar datas, responsável, tratamento de backups e remoção. A regra de retenção operacional não foi confirmada. | PENDING |
| Entrega | Definir destinatários, autorização de download e transferência protegida com manifesto. | PENDING |
| Remoção | Confirmar responsável e prazo, verificar identidade sem recolher dados excessivos e identificar o objecto exacto. | PENDING |
| Utilização não comercial | Aprovar uso para o álbum e entrega privada. Marketing exige autorização separada. | PENDING |

## Configuração e contingência

As flags por slug de uploads e galeria foram verificadas num teste sintético de isolamento. O freeze global é um travão de novas intenções. Intenções válidas emitidas previamente podem ser confirmadas. O valor efectivo do deployment Production permanece por verificar. Ajustes Vercel de ambiente requerem novo deployment que está fora deste gate. [Matriz de configuração](14-production-configuration-matrix.md)

| Opção | Condições |
|---|---|
| A — completa | Moderação, integração real, integridade, privacidade, operação e exportação aceites. |
| B — só fotografias | Aceitação real da recolha e restantes controlos. Requer configuração explícita de formatos e aprovação do âmbito. |
| C — recolha privada | Galeria partilhada desactivada. Exige aprovação do âmbito, consentimento, integridade, persistência, exportação e entrega privada verificadas. |
| D — adiamento | Única opção recomendada enquanto exposição histórica, autorização de laboratório e aceitação permanecem em aberto. |
