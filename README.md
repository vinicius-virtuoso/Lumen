<div align="center">

<img src="apps/web/src/app/icon.svg" width="88" height="88" alt="Logo do Lumen: uma lente com um ponto de luz">

# Lumen

**Os relatórios certos para as pessoas certas.**

Portal web em que administradores e gestores cadastram relatórios, decidem quem vê cada um e acompanham as atualizações dos dados. Cada pessoa abre só o que foi liberado para ela.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)

**[Ver a demonstração online](https://lumen.viniciusvirtuoso.com)**

[O que ele faz](#o-que-ele-faz) · [Arquitetura](#arquitetura) · [Segurança](#decisões-de-segurança) · [Rodar](#rodando-na-sua-máquina) · [Publicar](#publicar-gratuito-sem-cartão)

![Página inicial do Lumen](docs/screenshots/landing.jpg)

</div>

> **Projeto de portfólio.** A [demonstração online](https://lumen.viniciusvirtuoso.com) usa **dados sintéticos** e funciona **sem conta no Power BI, sem Microsoft e sem cartão de crédito**. As contas de teste aparecem na tela de entrada. Há um conector para o Power BI, mas ele está **desligado e nunca foi validado** contra um ambiente real (veja [Power BI](#power-bi-implementado-não-validado)).

## Telas

| Entrar | Relatório |
|---|---|
| ![Tela de entrada com as contas de teste](docs/screenshots/login.jpg) | ![Relatório com indicador, gráfico de linha e de barras](docs/screenshots/relatorio.jpg) |
| **Quem vê cada relatório** | **Agendamento e histórico** |
| ![Janela de acesso de um relatório: grupos e usuários liberados](docs/screenshots/permissoes.jpg) | ![Janela de agendamento com repetição, horário e histórico de execuções](docs/screenshots/atualizacoes.jpg) |

## O que ele faz

- **Três papéis**: administrador, gestor e usuário.
- **Permissão por grupo e individual.** Um usuário vê um relatório se ele **ou algum grupo dele** tiver acesso (a soma dos dois). Não existe "negar": só liberar e remover. Dá para liberar pelo relatório ("Gerenciar acesso") ou pelo usuário (gaveta de detalhes).
- **Relatórios**: cadastrar, editar, ativar e desativar. Um relatório desativado some para todos, até para quem tem acesso.
- **Atualizações de dados**: agendamento flexível (a cada X minutos, a cada X horas no minuto escolhido, a cada X dias, diário ou semanal em um dia da semana à escolha; horários em Brasília), "atualizar agora" e histórico de execuções, que é apagado depois de 30 dias (`RUN_RETENTION_DAYS`). Com o provedor de demonstração toda atualização é marcada como **simulado**.
- **Grupos e usuários**: só administradores criam contas, mudam perfis, montam grupos e excluem. Agendar, atualizar e liberar acesso ficam no menu Ações de cada relatório, com seleção em lote. O último administrador não pode ser removido nem rebaixado.
- **Auditoria**: mudanças de permissão, de relatórios, de grupos e de usuários ficam registradas (quem, quando, o quê), com o **nome** do relatório, do grupo e da pessoa gravado no momento do evento: o registro continua legível mesmo depois de o item ser renomeado ou excluído.
- **Página inicial e demonstração pública**: a raiz do site é uma página de apresentação; há um único login (e-mail e senha) e o perfil vem da conta. Três contas de teste são criadas pela semente (administrador, gestor e usuário, senha `lumen-demo`, listadas na tela de login quando `DEMO_MODE=true`), e os dados voltam ao estado inicial de tempos em tempos.

| Papel | Relatórios | Grupos e permissões | Atualizações e auditoria | Usuários |
|---|---|---|---|---|
| Usuário | só os liberados | — | — | — |
| Gestor | todos | libera acesso (não cria nem edita grupos) | gerencia | só lê (para escolher quem liberar) |
| Administrador | todos | gerencia | gerencia | gerencia |

## Arquitetura

```
 navegador ──► Next.js 16 (Vercel) ──► API NestJS 11 (Render) ──► PostgreSQL 16 (Neon)
   cookies          BFF: guarda os tokens            │
   httpOnly         em cookies e chama a API         ▼
                    com Authorization: Bearer   ReportProvider
                                                ├─ demo      (ativo: dados sintéticos)
                                                └─ powerbi   (opcional, desligado)
```

- **Monorepo** pnpm + Turborepo: `apps/api`, `apps/web`, `packages/shared` (esquemas zod e papéis, usados pelos dois lados).
- **Next.js como BFF.** O navegador nunca fala com a API: o servidor do Next guarda os tokens em cookies `httpOnly`, renova o token de acesso em silêncio (`proxy.ts`) e repassa as chamadas. Isso evita CORS e cookies entre domínios.
- **Provedor plugável.** `ReportProvider` esconde de onde vem o conteúdo de um relatório e como ele é atualizado. `REPORT_PROVIDER=demo` (padrão) ou `powerbi`. Um valor desconhecido faz a API falhar na subida.
- **Um único lugar decide o acesso.** `PermissionsService` monta a condição SQL de "quem vê o quê" e a usa na listagem, no detalhe e na visualização.
- **Interface**: fundo neutro, cartões brancos de cantos arredondados, azul-petróleo como cor principal e pastéis suaves (gelo, areia, sálvia, manteiga) para diferenciar relatórios, perfis e grupos; com modo escuro (segue o sistema e tem botão no menu). Os componentes (botões, campos, seletores, tabela, diálogo, avisos, gráficos) vêm do [beUI](https://beui.dev/) (MIT, sobre Tailwind e Motion), copiados para `apps/web/src/components/motion` e `charts`; o que é do projeto (layout, `FormSelect`, textos em português) fica fora dessas pastas.

## Decisões de segurança

- **Senhas** com Argon2id. As três contas de teste têm uma senha **pública** (`lumen-demo`), por isso só existem onde a semente roda: no desenvolvimento local e na demonstração (`DEMO_MODE=true`, que também recria os dados). Em um ambiente real não rode a semente e crie as contas pelo administrador.
- **Sessão**: token de acesso JWT de 15 minutos e token de renovação opaco que **gira a cada uso**. Reusar um token já girado é tratado como roubo e **revoga a sessão inteira** (família). Só o hash SHA-256 do token fica no banco; os vencidos são apagados por uma rotina diária.
- **O usuário é relido do banco em cada requisição**: trocar o perfil ou excluir uma conta vale na hora, não só quando o token vence.
- **Cookies** `httpOnly`, `SameSite=Lax` e `Secure` em produção.
- **Sem pistas para quem tenta adivinhar**: relatório inexistente e relatório sem permissão respondem exatamente o mesmo 404; um id que não é UUID responde 400.
- **Limite de tentativas** por IP: 5 logins e 120 requisições por minuto por padrão (`THROTTLE_AUTH_LIMIT`, `THROTTLE_GLOBAL_LIMIT`), `helmet` nos cabeçalhos. `TRUST_PROXY_HOPS` faz o limite contar o IP que o proxy da frente informa. **Na publicação o limite é mais largo** (60 e 1500, no `render.yaml`): todas as chamadas chegam à API pelos servidores da Vercel, então os visitantes dividem poucos IPs. Repassar o IP do visitante pelo front deixaria o limite burlável por quem chamasse a API direto, e as contas da demonstração têm senha pública de qualquer jeito, então o limite não protege nada ali. Com contas reais, o certo seria limitar por conta e por IP.
- **A API é a autoridade.** O Next só decide para onde mandar a pessoa (redirecionamentos por papel); toda leitura e escrita é autorizada de novo na API. O token só é lido sem checar assinatura no `proxy.ts`, para escolher redirecionamentos; as páginas perguntam à API quem é o usuário. As únicas rotas abertas a quem não entrou são a página inicial (`/`) e o login.
- **Auditoria** de quem mudou o quê e quando; repetir uma ação que não muda nada (liberar quem já tem acesso) não gera registro. Os registros não têm chave estrangeira, então sobrevivem à exclusão do usuário ou do grupo.
- **Segredos só por variável de ambiente**; `.env` está no `.gitignore` e `.env.example` não tem valores reais.
- **Demonstração**: o reset apaga e recria os dados, por isso **recusa rodar** se `DEMO_MODE` não for `true`.

## Power BI: implementado, não validado

`apps/api/src/providers/powerbi.provider.ts` usa a API REST do Power BI (conta de serviço, "app owns data"): lê o relatório, gera o token de incorporação e dispara a atualização do dataset. Os endpoints do Power BI foram conferidos na documentação oficial da Microsoft; o endereço de login do Azure AD segue o fluxo padrão de credenciais de cliente e não foi reconferido.

**Ele nunca foi executado contra um tenant real.** Os testes usam um cliente HTTP simulado, então provam que as chamadas seguem a documentação, não que o serviço aceita. Por isso:

- vem **desligado**; para ligar: `REPORT_PROVIDER=powerbi` mais `POWERBI_TENANT_ID`, `POWERBI_CLIENT_ID`, `POWERBI_CLIENT_SECRET` e `POWERBI_WORKSPACE_ID` (a API não sobe se faltar algum);
- a interface **ainda não desenha** o relatório incorporado (não há a biblioteca `powerbi-client`): com esse provedor a página explica que a visualização não está disponível nesta versão;
- o vínculo de um relatório com um relatório do Power BI (`externalRef`) ainda não é editável pela interface.

Validar o conector é um trabalho à parte, que exige uma conta e uma capacidade do Power BI.

## Rodando na sua máquina

Requisitos: Node 24+, pnpm 10 e Docker.

```bash
docker compose up -d db            # PostgreSQL na porta 5543
cp .env.example .env
pnpm install
pnpm --filter @lumen/shared build
set -a; . ./.env; set +a           # a API lê as variáveis do ambiente
pnpm --filter @lumen/api db:migrate
pnpm --filter @lumen/api db:seed   # três contas de teste (senha lumen-demo) e quatro relatórios de exemplo
pnpm --filter @lumen/api dev       # http://localhost:3001  (em um terminal)
pnpm --filter @lumen/web dev       # http://localhost:3000  (em outro, com as mesmas variáveis)
```

Abra `http://localhost:3000`: a página inicial leva à tela de entrada, que lista as contas de teste.

### Testes

```bash
docker compose up -d db-test       # PostgreSQL de testes na porta 5544 (em memória)
pnpm typecheck && pnpm lint && pnpm test && pnpm test:int && pnpm build
```

- `pnpm test`: unitários da API, do pacote compartilhado e do front.
- `pnpm test:int`: testes de integração da API contra um PostgreSQL de verdade (autenticação, papéis, permissões, atualizações, reset da demonstração).
- O CI (`.github/workflows/ci.yml`) roda tudo isso e ainda **sobe a API compilada** (`dist/`), porque os testes passam pelo ts-jest e a produção roda o resultado do `tsc`.

Os testes da web renderizam os componentes reais do beUI no jsdom (com `ResizeObserver` e `IntersectionObserver` simulados). **Animações e aparência são conferidas a olho no navegador, não por teste.**

## Publicar (gratuito, sem cartão)

1. **Neon**: crie um projeto PostgreSQL e copie a connection string (`...?sslmode=require`).
2. **Render**: *New → Blueprint* apontando para este repositório (usa `render.yaml`), e preencha `DATABASE_URL` com a string do Neon. A API roda as migrações a cada subida. Confira `https://<seu-serviço>.onrender.com/health`.
3. **Vercel**: importe o repositório com *Root Directory* `apps/web` (usa `apps/web/vercel.json`) e defina `API_URL=https://<seu-serviço>.onrender.com` e `DEMO_MODE=true`.

No plano gratuito do Render o serviço dorme quando fica parado: o primeiro acesso demora, e o agendamento e o reset da demonstração só rodam enquanto ele está acordado. Com `DEMO_MODE=true`, a API **cria as contas e os relatórios de demonstração na primeira subida, se o banco estiver vazio** (um banco que já tem usuários nunca é alterado); depois disso, só o reset periódico recria os dados. A demonstração está publicada assim: o banco no Neon, a API no Render (plano gratuito) e o site na Vercel, em [lumen.viniciusvirtuoso.com](https://lumen.viniciusvirtuoso.com). Como a API dorme, o primeiro acesso depois de um tempo parado leva cerca de 1 minuto.

## Independência

Este projeto foi escrito do zero. Ele não usa código, telas, textos, nomes ou dados de nenhum sistema de terceiros; todos os relatórios, números, nomes e e-mails da demonstração são inventados.

## Limites conhecidos

- A renovação silenciosa de sessão evita renovar duas vezes o mesmo token **dentro de uma instância** do servidor. Em várias instâncias, uma renovação duplicada rara poderia deslogar a pessoa.
- Os horários de agendamento são digitados em horário de Brasília (UTC−3 fixo) e guardados em UTC, e o dia da semana acompanha a hora na conversão. "A cada X dias" conta a partir da primeira execução. "A cada X minutos" tem mínimo de 5 e o scheduler confere a cada minuto, então a precisão é de cerca de um minuto.
- A limpeza do histórico de execuções é por idade (30 dias por padrão): não há limite por relatório.
- Os registros de auditoria anteriores à gravação dos nomes mostram o nome **atual** do item, e só um código curto quando ele já foi excluído.
- Sem multi-tenancy, sem construtor de relatórios e sem login Microsoft, de propósito.
