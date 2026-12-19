# Portal de relatórios embarcados — design (projeto de portfólio)

Nome provisório: **Lumen** (usado só nos mockups; trocar antes de publicar, checando se não colide com outro produto).
Status: aguardando aprovação do Vinicius.

## 1. Intenção e porquê

O Vinicius quer um projeto de portfólio que mostre a recrutadores que ele constrói **um sistema completo, seguro e bonito**. A inspiração é uma plataforma de relatórios Power BI Embedded que ele construiu no trabalho. O projeto novo é uma **reconstrução independente, feita do zero, sem nenhum vínculo com a empresa**.

Sucesso, nas palavras dele: um recrutador abre o link por dois minutos e conclui que ele sabe construir um sistema completo, com segurança, bonito, em que um dono ou gestor controla relatórios, atualizações e permissões de visualização por grupos e por usuários.

## 2. Objetivos

- Portal com **três papéis**: Administrador (dono), Gestor e Usuário.
- **Grupos de usuários** e **permissão individual**, ambos liberando relatórios específicos. Permissão efetiva = união (grupos + individual). Não existe "negar".
- Gestão de relatórios: cadastrar, ativar e desativar, definir quem vê.
- **Atualizações agendadas**: agendar (diário ou semanal), "atualizar agora" e histórico com status. No demo são **simuladas e rotuladas como simuladas**.
- **Provedor de relatórios plugável**: interface única com duas implementações, *demo* (ativa) e *Power BI* (implementada, desligada).
- **Demo público ao vivo, gratuito, sem cartão**, com botões "entrar como administrador, gestor ou usuário".
- Segurança demonstrável (seção 6) e **registro de auditoria** das permissões.
- Visual: **escuro com âmbar** (direção A escolhida). Biblioteca **Liquid Glass UI** (MIT, React 19, Tailwind v4, via CLI do shadcn) **apenas em controles**: botões, abas, campos, seletores, interruptores, diálogos e avisos. Cards e tabelas ficam em superfícies sólidas. O fundo precisa de brilhos em âmbar e vermelho para o efeito aparecer.

## 3. Fora do escopo

- Multi-tenancy ou SaaS (sem financeiro e sem interesse em operar como produto).
- Construtor ou editor de relatórios. O demo traz 3 ou 4 relatórios de exemplo prontos.
- Login pela Microsoft / Entra ID, cobrança, app mobile.
- Redis e BullMQ na primeira versão (candidatos a uma versão futura).
- Perfil de "negar acesso" e categorias de relatórios (podem vir depois).

## 4. Anti-objetivos (seria fracasso mesmo que funcione)

- Qualquer ligação com a empresa: código, telas, nomes, dados, relatórios, URLs, configuração, textos ou nomes de sistemas.
- Afirmar que o conector Power BI funciona antes de ser testado contra uma conta real.
- Demo que quebre porque visitantes alteraram os dados.
- Complexidade que o Vinicius não consiga explicar numa entrevista.

## 5. Restrições

- Sem conta Power BI Embedded, sem tenant Microsoft de embed e **sem cartão de crédito**: tudo que roda público tem que caber em planos gratuitos.
- Regras de reconstrução independente: o Vinicius **não compartilha** o código original e o projeto não o usa de referência. Vale a ideia geral e o conhecimento dele. Antes de publicar, recomendar que ele revise o contrato (propriedade intelectual e confidencialidade) e, havendo dúvida, peça OK por escrito.
- Uso de assistente de IA: nenhum trecho do projeto original é fornecido a ela.

## 6. Segurança

Senhas com Argon2; sessão em cookie httpOnly com refresh token rotativo e limpeza dos vencidos; rate limit global e mais baixo nas rotas de autenticação; validação de toda entrada (zod, schemas compartilhados); cabeçalhos de segurança; **autorização sempre no servidor**: listas filtradas pelas permissões e acesso direto por URL a relatório sem permissão negado; auditoria de concessão e remoção de permissões; segredos só por variável de ambiente.

## 7. Abordagens consideradas

- **A. Provedor plugável (escolhida):** demo ao vivo e gratuito agora, conector real depois. Custo: o demo não mostra Power BI de verdade e o conector precisa ser validado.
- **B. Portal de dashboards próprio, sem Power BI:** ao vivo e original, mas muito mais escopo e perde a conexão com a experiência do Vinicius.
- **C. Só Power BI real, demo em vídeo:** mais fiel, mas bloqueada pela falta de conta e capacidade.

## 8. Decisões já tomadas

- Papéis: Administrador (tudo, inclusive usuários, grupos e configurações de segurança), Gestor (relatórios, grupos e permissões, sem configurações de segurança), Usuário (só vê o liberado).
- Modelo de permissão B: grupos de usuários + permissão individual.
- Visual A com Liquid Glass só em controles.
- Escopo sem multi-tenancy e sem construtor de relatórios.

## 9. Escolhas minhas (a validar)

- **Stack:** Next.js 16, NestJS, PostgreSQL e Drizzle, em monorepo (pnpm + Turborepo) com schemas zod compartilhados; testes de integração com PostgreSQL real; CI no GitHub Actions. Hospedagem como o Stackmap (Vercel, Render, Neon).
- **Agendamento sem Redis:** rotina no backend e tabela de execuções no PostgreSQL.
- **Visualização no demo:** gráficos próprios sobre dados sintéticos, renderizados no app.
- **Administrador e Gestor veem todos os relatórios** (para poder gerenciá-los); o Usuário só vê o liberado.
- **Reset periódico dos dados do demo**, no máximo a cada poucas horas, para repor contas, grupos, relatórios e permissões iniciais. Intervalo exato fica para o planejamento.
- **Modelo de dados (esboço):** usuários, grupos, membros de grupo, relatórios, permissões de grupo, permissões de usuário, agendamentos, execuções de atualização, registro de auditoria, tokens de refresh.

## 10. Para quem for construir

Planejar: estrutura do monorepo, esquema do banco, interface do provedor de relatórios e contratos da API, telas (login, lista de relatórios, visualização, relatórios, grupos, usuários, atualizações, auditoria), fluxo de reset do demo, testes de autorização (o mais importante) e documentação no README com o aviso de que o conector Power BI ainda não foi validado.

## 11. Em aberto

- Nome final do produto.
- Quais 3 ou 4 relatórios de exemplo (temas genéricos, sem relação com a empresa).
- Intervalo do reset do demo.
- Quando e como validar o conector Power BI (depende de o Vinicius obter uma conta).
