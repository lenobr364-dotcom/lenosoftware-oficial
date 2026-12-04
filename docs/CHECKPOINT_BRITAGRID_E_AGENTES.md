# Checkpoint BritaGrid

Data: 4 de dezembro de 2026 (horário de Brasília).

Repositório: `lenobr364-dotcom/lenosoftware-oficial`. Integração local na `main` dos PRs [#4](https://github.com/lenobr364-dotcom/lenosoftware-oficial/pull/4) (`a4c8d36`) e [#5](https://github.com/lenobr364-dotcom/lenosoftware-oficial/pull/5) (`7d3a95a`, `dede0ca`), nesta ordem. Sem merge forçado.

## Concluído e validado no código

Validação: `npm run build` (prebuild = `eslint` + `i18n:check`, depois `next build`) e `npx tsx scripts/comercial-anti-disintermediation.test.ts`.

- Lint que derrubava o build: os 15 erros `react-hooks/set-state-in-effect` foram corrigidos no código. A regra continua ligada. Os 21 avisos `no-unused-vars` anteriores permanecem e não derrubam o build.
- Rotas com o prefixo de locale já existente: `/{locale}/frota` e `/{locale}/britagrid` (URLs públicas `/frota` e `/britagrid`). Também `/{locale}/britagrid/custos` e `/{locale}/britagrid/assinatura`. Navegação entre elas, a partir da home e do dashboard.
- Catálogo de oito conjuntos móveis de britagem e peneiramento (não seed vazio): MJ-250, MC-180, MI-160, PS-320, SC-150, CF-140, MJ-90, PH-220.
- Visual escuro, detalhes em ouro e esmeralda, glassmorphism, marca Leno.Software. Sem imagens stock. Sem nome de município no texto novo dessas telas.
- Antibypass na biblioteca e na UI: máscara de telefone, WhatsApp, e-mail, @usuário e links; CNPJ 36.962.878/0001-55; planos Operador/Locador R$ 497/mês e Frota Enterprise R$ 1.490/mês; comissões 2,5% (assinantes) e 4,0% (avulsas). A ficha pública não mostra contato direto.
- Persistência que sobrevive a restart do processo: `data/comercial-state.json` (arquivo local, fora do git) para propostas, mensagens, aceites, assinaturas e densidades. O catálogo de conjuntos continua no código.
- Gate de contato fechado: `formalize: true` e o Pix simulado não marcam pagamento nem revelam contato. Não há provedor real ligado.
- Assinatura e cancelamento self-service desses dois planos em reais: UI, `POST /api/comercial/subscriptions` e `POST /api/comercial/subscriptions/[id]/cancel`. O registro cancela a recorrência local. `paymentConfirmed` permanece falso. Os planos ChemVault em USD não foram alterados.
- Calculadora na tela de custos: R$/h e R$/t pelas funções que já existiam; R$/m³ = R$/t × densidade aparente (t/m³). Minérios cadastrados: Hematita, Fosfato, Manganês, Terras raras e Ouro. A densidade do cadastro pode ser ajustada e salva. Ouro está cadastrado como minério alimentado (densidade aparente), não como metal nativo.

## O que falta para publicar

- Registro do domínio `britagrid.com.br`.
- Deploy de produção.

Este checkpoint não aponta domínio e não dispara deploy.
