# Gate 7 — Private Edition e incidente HAXR-SEC-2026-001

3 de Dezembro de 2026

## Decisão

**NO-GO para publicação.** Opção C recomendada — adiar a activação e preparar a Cápsula do Tempo pós-casamento. A modalidade exclusivamente fotográfica continua sujeita aos mesmos requisitos de segurança e privacidade.

## Preflight de produção

- Neon: HAXR-Business-Suite, projecto `little-band-06036174`, branch `production` (`br-wandering-bonus-ay2ex5lx`), base `neondb`, compute `ep-lingering-base-ay6jd085`. O metadado do compute indica pooler desactivado. A topologia das aplicações continua por confirmar.
- `neondb_owner` conserva privilégios elevados, incluindo BYPASSRLS, CREATEDB e CREATEROLE. Existem os papéis de execução `edition_runtime`, `haxr_edition_runtime` e `haxrweb_runtime` sem esses privilégios. A amostra em leitura observou uma sessão inactiva de `edition_runtime` e zero sessões de `neondb_owner`. Isso apenas descreve o momento da amostra.
- Vercel Edition (`prj_gR5eLFnRUjEm2IPPMqgOpR9PrqHw`): metadados devolvidos incluem `DATABASE_URL_UNPOOLED` em Production e `DATABASE_URL` em Preview.
- Vercel Core (`prj_0IDkBPavK5WZVQtbh3CKyAekQG8u`): metadados devolvidos em Production incluem `HAXR_AYLLA_GIFT_DATABASE_URL`, `HAXR_AYLLA_GIFT_ISSUER_DATABASE_URL` e `HAXR_AYLLA_GIFT_ADMIN_DATABASE_URL`. Os metadados de Preview incluem estas chaves e `DATABASE_URL`/`DATABASE_URL_UNPOOLED`. Nenhum valor foi desencriptado pela consulta. Estes são candidatos a dependência.
- Registo proposto: Alberto Luanica Dimande, proprietário executivo e operador Neon/Vercel, com Antigravity na execução técnica. Janela proposta para 3 de Dezembro, 21h00–23h30 em Africa/Maputo. A resposta condiciona a confirmação à autoridade efectiva do operador e à disponibilidade na janela.
- Para autorizar a mudança, falta confirmar, por serviço e ambiente, o papel efectivo, endpoint directo ou pooled e branches consumidoras, incluindo tarefas e integrações externas. Falta comprovar uma recuperação com credencial independente. O registo pode usar referências de cofre e metadados sanitizados, sem transportar valores de credenciais.
- Rotação, revogação e testes pós-rotação pendentes. Produção foi consultada em leitura. O procedimento deve verificar a nova ligação, avaliar sessões anteriores e validar os serviços afectados usando o código já em produção. Os pontos de verificação incluem Core, Edition, autenticação administrativa, RSVP, bênçãos, Gift Registry e convites activos.
- Limite incremental USD 0. A API de billing devolveu HTTP 403. Verificação manual da factura pendente com o administrador.

## Private Edition

A Edition local recusa emitir sessões de convidado para o evento Neidy & José, incluindo a variante de URL que resolve para o slug canónico. Recusa também cookies legados nas rotas protegidas de galeria, criação de intent, conclusão e progresso. A página apresenta o estado de acesso privado sem mostrar captura ou galeria pública. O passe digital existente pode ser emitido após um RSVP declarado, pelo que a identidade individual ainda precisa de verificação.

O fluxo a aprovar combina uma lista de convidados validada pelos anfitriões, entrega individual por canal verificado, credencial aleatória de uso único com validade e consumo transaccional e sessão revogável no servidor. A autorização é vinculada ao evento, com funções distintas para convidados, anfitriões e operadores. O álbum exige autorização própria. A política comunicada prevê submissões durante 14 dias após abertura, retenção por 90 dias após fecho e consentimento comercial separado. O calendário anteriormente configurado permanece no código interno. A janela de submissão e a retenção automática ainda carecem de implementação e validação antes da activação.

## Evidência e pendências

- Edition local: 451/451 testes, incluindo dois novos testes de regressão. Verificação TypeScript, ESLint nos ficheiros alterados, scanner de segredos e build com 69/69 páginas estáticas concluídos.
- Chromium em loopback no build: página privada em mobile, sem formulário de submissão, sessão e galeria com HTTP 403, seis páginas de regressão acessíveis e rota demo com HTTP 404. Captura em `tmp/gate7-screenshots/acesso-privado-mobile.png`.
- O laboratório e a evidência real do Gate 6 permanecem disponíveis. Após implementar a nova identidade, faltam os testes de convidado autorizado, expiração, revogação, reutilização, isolamento cruzado no novo fluxo, álbum privado de anfitriões e operadores, submissão, moderação, integridade e exportação. RSVP e bênçãos têm cobertura local e precisam de confirmação funcional na aceitação hospedada.
- Preview hospedado pendente de autorização de ambiente e validação de custo. A aceitação exige dados sintéticos, credenciais de laboratório, HTTPS, CORS, sessões, autenticação real e comunicação Core–Edition isoladas de produção. iPhone/Safari, Android/Chrome e QR impresso continuam pendentes.
- Baselines Gate 6: Edition `d770fbab28b54dad02eaadf30d1d156104dd656e`, Core `34f33d3317edaae187140c00dc5c1cb79cf6f936`. Core sem alterações no Gate 7.
