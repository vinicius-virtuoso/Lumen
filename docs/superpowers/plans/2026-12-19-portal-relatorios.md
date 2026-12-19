# Portal de relatórios embarcados (Lumen) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir um portal de relatórios embarcados seguro, com três papéis, grupos mais permissão individual, atualizações agendadas e provedor de relatórios plugável, com demo público gratuito.

**Architecture:** Monorepo com front Next.js (único cliente da API, guarda os cookies, como no Stackmap) e API NestJS sobre PostgreSQL/Drizzle. A API expõe um `ReportProvider` com duas implementações (demo ativa, Power BI desligada). Toda autorização é decidida no servidor por um único `PermissionsService`.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Liquid Glass UI (shadcn CLI), NestJS, PostgreSQL, Drizzle, zod, Argon2, pnpm + Turborepo, Jest (API), Vitest (web), GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-19-portal-relatorios-design.md`

## Global Constraints

- Três papéis: Administrador, Gestor, Usuário. Só o Administrador gerencia usuários e configurações de segurança; o Gestor gerencia relatórios, grupos e permissões.
- Permissão efetiva = união de grupos + individual. Não existe "negar". Administrador e Gestor veem todos os relatórios; o Usuário só o liberado.
- Argon2 nas senhas; cookies httpOnly; refresh token rotativo com limpeza dos vencidos; rate limit global e mais baixo nas rotas de autenticação; validação de toda entrada com zod (schemas compartilhados); cabeçalhos de segurança; segredos só por variável de ambiente.
- Autorização sempre no servidor. Auditoria de concessão e remoção de permissões.
- Atualizações no demo são simuladas e rotuladas como simuladas. O conector Power BI não pode ser descrito como funcionando antes de teste contra conta real.
- Visual escuro com âmbar; Liquid Glass só em controles (botões, abas, campos, seletores, interruptores, diálogos, avisos). Cards e tabelas em superfícies sólidas.
- Sem multi-tenancy, sem construtor de relatórios, sem login Microsoft, sem Redis/BullMQ na primeira versão. Demo com 3 ou 4 relatórios de exemplo, dados sintéticos e genéricos.
- Tudo que roda público cabe em planos gratuitos, sem cartão (Vercel, Render, Neon).
- Reconstrução independente: nenhum código, tela, nome, dado ou texto da empresa. Não adicionar nada derivado do projeto original.

## Review Focus

- Usuário com acesso por dois grupos e por permissão individual perde o acesso só quando a **última** origem é removida.
- Acessar `/reports/:id` sem permissão devolve a mesma resposta de um relatório inexistente (não vaza a existência).
- Relatório desativado some para o Usuário mesmo com permissão; continua visível para Administrador e Gestor.
- Gestor não consegue criar, promover ou remover usuários, nem alterar o próprio papel.
- Reapresentar um refresh token já rotado derruba a sessão; tokens vencidos são apagados.

---

## File Structure

```
lumen/
  package.json, pnpm-workspace.yaml, turbo.json, docker-compose.yml, .env.example
  .github/workflows/ci.yml
  packages/shared/src/{roles.ts, schemas.ts, index.ts}
  apps/api/src/
    main.ts, app.module.ts
    db/{schema.ts, client.ts, seed.ts}, drizzle/ (migrations)
    auth/{password.ts, auth.service.ts, auth.controller.ts, jwt-auth.guard.ts, roles.guard.ts}
    users/{users.service.ts, users.controller.ts}
    groups/{groups.service.ts, groups.controller.ts}
    reports/{reports.service.ts, permissions.service.ts, reports.controller.ts}
    providers/{report-provider.ts, demo.provider.ts, powerbi.provider.ts, samples.ts}
    refresh/{refresh.service.ts, scheduler.service.ts, refresh.controller.ts}
    audit/{audit.service.ts, audit.controller.ts}
    demo/demo-reset.service.ts
    test/{helpers.ts, *.int-spec.ts}
  apps/web/src/
    app/(auth)/login/page.tsx
    app/(app)/{reports/page.tsx, reports/[id]/page.tsx}
    app/(app)/admin/{reports,groups,users,refresh,audit}/page.tsx
    lib/{api.ts, session.ts}, middleware.ts
    components/{glass/ (Liquid Glass), charts/, layout/}
```

---

### Task 1: Monorepo, shared package e CI

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.env.example`, `.github/workflows/ci.yml`, `packages/shared/src/{roles.ts,schemas.ts,index.ts}`, `packages/shared/package.json`
- Test: `packages/shared/src/schemas.test.ts`

**Interfaces:**
- Produces: `ROLES: readonly ['ADMIN','MANAGER','USER']`, `type Role`; zod schemas `loginSchema`, `createUserSchema`, `createGroupSchema`, `createReportSchema`, `permissionTargetSchema`, `scheduleSchema` (todos exportados de `@lumen/shared`).

- [ ] **Step 1: Write failing tests** em `schemas.test.ts`: `loginSchema rejects invalid email`, `createUserSchema rejects password shorter than 12 chars`, `createUserSchema rejects role outside ROLES`, `scheduleSchema accepts frequency 'daily'|'weekly' and rejects 'hourly'`.
- [ ] **Step 2:** Run `pnpm --filter @lumen/shared test` → FAIL (módulos inexistentes).
- [ ] **Step 3:** Criar o monorepo (pnpm + Turborepo, Node 24+, scripts `typecheck`, `lint`, `test`, `build`) e implementar os schemas acima em `schemas.ts`.
- [ ] **Step 4:** Run `pnpm --filter @lumen/shared test` → PASS.
- [ ] **Step 5:** CI em `ci.yml`: typecheck, lint, testes unitários, testes de integração com serviço PostgreSQL e build, a cada pull request. Commit `chore: monorepo, shared schemas and CI`.

### Task 2: Schema do banco e harness de testes de integração

**Files:**
- Create: `apps/api/src/db/{schema.ts,client.ts}`, `apps/api/drizzle/`, `docker-compose.yml` (serviços `db` e `db-test`), `apps/api/src/test/helpers.ts`
- Test: `apps/api/src/test/schema.int-spec.ts`

**Interfaces:**
- Produces: tabelas Drizzle `users`, `groups`, `groupMembers`, `reports`, `reportGroupPermissions`, `reportUserPermissions`, `refreshSchedules`, `refreshRuns`, `auditLog`, `refreshTokens`; `createTestApp(): Promise<{ app: INestApplication; db: Db; reset(): Promise<void> }>` e `loginAs(app, role: Role): Promise<{ cookie: string; userId: string }>` em `helpers.ts`.

- [ ] **Step 1: Write failing tests:** `users.email is unique (case-insensitive)`, `deleting a group cascades groupMembers and reportGroupPermissions`, `deleting a report cascades permissions, schedules and runs`.
- [ ] **Step 2:** Run `pnpm --filter @lumen/api test:int -- schema` → FAIL.
- [ ] **Step 3:** Definir `schema.ts` (chaves uuid, `role` como enum, `isActive` em `reports`) e a primeira migração; `reset()` trunca todas as tabelas.
- [ ] **Step 4:** Run (com `docker compose up -d db-test`) → PASS.
- [ ] **Step 5:** Commit `feat(api): database schema and integration test harness`.

### Task 3: Autenticação (senha, sessão, refresh rotativo)

**Files:**
- Create: `apps/api/src/auth/{password.ts,auth.service.ts,auth.controller.ts,jwt-auth.guard.ts}`, `apps/api/src/main.ts` (helmet, rate limit, validação zod)
- Test: `apps/api/src/auth/password.spec.ts`, `apps/api/src/test/auth.int-spec.ts`

**Interfaces:**
- Consumes: tabelas de `users` e `refreshTokens` (Task 2); `loginSchema` (Task 1).
- Produces: `hashPassword(plain: string): Promise<string>`; `verifyPassword(hash: string, plain: string): Promise<boolean>`; `AuthService.login(email: string, password: string): Promise<TokenPair>`; `AuthService.refresh(refreshToken: string): Promise<TokenPair>`; `AuthService.logout(refreshToken: string): Promise<void>`; `type TokenPair = { accessToken: string; refreshToken: string }`; `type AuthUser = { id: string; role: Role }`; `JwtAuthGuard`.

- [ ] **Step 1: Write failing tests:** `hashPassword produces an argon2id hash that verifyPassword accepts`; `login with wrong password returns 401 and does not reveal whether the email exists`; `refresh returns a new pair and invalidates the old refresh token`; `replaying a rotated refresh token returns 401 and revokes the whole session` (Review Focus); `expired refresh tokens are deleted by the cleanup routine`; `6th failed login within the window returns 429`.
- [ ] **Step 2:** Run `pnpm --filter @lumen/api test:int -- auth` → FAIL.
- [ ] **Step 3:** Implementar com Argon2; tokens de acesso JWT de vida curta, refresh opaco guardado com hash; cookies httpOnly/secure/sameSite; rate limit mais baixo em `/auth/*`; rotina que apaga tokens vencidos.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): authentication with rotating refresh tokens and rate limit`.

### Task 4: Papéis, contas do demo e login de demonstração

**Files:**
- Create: `apps/api/src/auth/roles.guard.ts`, `apps/api/src/db/seed.ts`
- Modify: `apps/api/src/auth/auth.controller.ts`, `apps/api/src/auth/auth.service.ts`
- Test: `apps/api/src/test/roles.int-spec.ts`

**Interfaces:**
- Consumes: `AuthService`, `AuthUser` (Task 3).
- Produces: decorator `@Roles(...roles: Role[])` + `RolesGuard`; `seedDemoData(db: Db): Promise<void>` (3 contas, 3 grupos, 4 relatórios, permissões iniciais); `AuthService.demoLogin(role: Role): Promise<TokenPair>` exposto em `POST /auth/demo`, ativo só quando `DEMO_MODE=true`.

- [ ] **Step 1: Write failing tests:** `endpoint decorated @Roles('ADMIN') returns 403 for MANAGER and USER`; `POST /auth/demo returns 404 when DEMO_MODE is false`; `POST /auth/demo with role 'ADMIN' returns a session whose user has role ADMIN`; `seedDemoData is idempotent`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar guard e seed; os dados do seed são sintéticos e genéricos (Comercial, Financeiro, Operações).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): roles guard, demo accounts and demo login`.

### Task 5: Usuários, grupos e auditoria

**Files:**
- Create: `apps/api/src/users/*`, `apps/api/src/groups/*`, `apps/api/src/audit/{audit.service.ts,audit.controller.ts}`
- Test: `apps/api/src/test/users-groups.int-spec.ts`

**Interfaces:**
- Consumes: `@Roles`, `AuthUser` (Tasks 3 e 4).
- Produces: `AuditService.record(entry: { actorId: string; action: string; targetType: string; targetId: string; metadata?: Record<string, unknown> }): Promise<void>`; `GET /audit` (ADMIN e MANAGER); `UsersService.create/update/remove` (somente ADMIN); `GroupsService.create/rename/remove/addMember(groupId: string, userId: string)/removeMember(...)` (ADMIN e MANAGER).

- [ ] **Step 1: Write failing tests:** `MANAGER cannot create, promote or delete users (403)` e `MANAGER cannot change own role` (Review Focus); `ADMIN cannot delete or demote the last remaining ADMIN`; `MANAGER can create a group and add a member`; `adding and removing a member writes audit entries with actor and target`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar serviços e controllers; toda mutação de membros chama `AuditService.record`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): users, groups and audit log`.

### Task 6: Relatórios e permissões (o núcleo de segurança)

**Files:**
- Create: `apps/api/src/reports/{reports.service.ts,permissions.service.ts,reports.controller.ts}`
- Test: `apps/api/src/test/permissions.int-spec.ts`

**Interfaces:**
- Consumes: `AuditService.record` (Task 5), `AuthUser`.
- Produces: `PermissionsService.canView(user: AuthUser, reportId: string): Promise<boolean>`; `listVisibleReports(user: AuthUser): Promise<ReportSummary[]>`; `grantToGroup(actor: AuthUser, reportId: string, groupId: string): Promise<void>`; `revokeFromGroup(...)`; `grantToUser(actor, reportId, userId)`; `revokeFromUser(...)`; `type ReportSummary = { id: string; name: string; description: string | null; isActive: boolean }`; rotas `GET /reports`, `GET /reports/:id`, `POST/PATCH /reports` (ADMIN e MANAGER), `PUT/DELETE /reports/:id/permissions/groups/:groupId` e `.../users/:userId`.

- [ ] **Step 1: Write failing tests:** `USER sees only reports granted by group or individually`; `access via two groups plus individual survives removing one source and ends only when the last is removed` (Review Focus); `GET /reports/:id without permission returns the same 404 body as a nonexistent id` (Review Focus); `deactivated report is hidden from USER with permission and visible to ADMIN and MANAGER` (Review Focus); `ADMIN and MANAGER see every report`; `grant and revoke write audit entries`; `USER cannot grant (403)`.
- [ ] **Step 2:** Run `pnpm --filter @lumen/api test:int -- permissions` → FAIL.
- [ ] **Step 3:** Implementar `canView` e `listVisibleReports` com uma única consulta de união (grupos + individual) e o filtro de `isActive`; nenhuma outra camada decide acesso.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): reports and union-based permissions`.

### Task 7: Provedor de relatórios (demo)

**Files:**
- Create: `apps/api/src/providers/{report-provider.ts,demo.provider.ts,samples.ts}`
- Modify: `apps/api/src/reports/reports.controller.ts`
- Test: `apps/api/src/providers/demo.provider.spec.ts`

**Interfaces:**
- Consumes: `PermissionsService.canView` (Task 6).
- Produces: `type ReportRecord = typeof reports.$inferSelect` (tabela da Task 2); `type Widget = { kind: 'kpi' | 'line' | 'bar'; title: string; data: Array<{ label: string; value: number }> }`; `interface ReportProvider { readonly id: 'demo' | 'powerbi'; getViewModel(report: ReportRecord): Promise<ReportViewModel>; refresh(report: ReportRecord): Promise<RefreshResult> }`; `type RefreshResult = { status: 'succeeded' | 'failed'; simulated: boolean; message?: string; finishedAt: Date }`; `type ReportViewModel = { title: string; widgets: Widget[]; lastRefreshedAt: Date | null; simulated: boolean }`; `GET /reports/:id/view`; token DI `REPORT_PROVIDER` selecionado por `REPORT_PROVIDER=demo|powerbi`.

- [ ] **Step 1: Write failing tests:** `demo provider returns a view model with simulated: true for each of the 4 sample reports`; `demo refresh returns { status: 'succeeded', simulated: true }`; `GET /reports/:id/view returns 404 without permission`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar o provedor demo com dados sintéticos e determinísticos em `samples.ts` (4 relatórios genéricos) e o roteamento por variável de ambiente.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): report provider interface and demo provider`.

### Task 8: Atualizações agendadas

**Files:**
- Create: `apps/api/src/refresh/{refresh.service.ts,scheduler.service.ts,refresh.controller.ts}`
- Test: `apps/api/src/test/refresh.int-spec.ts`

**Interfaces:**
- Consumes: `ReportProvider.refresh` (Task 7), `AuditService`.
- Produces: `type RefreshRunRecord = typeof refreshRuns.$inferSelect` (tabela da Task 2); `RefreshService.setSchedule(actor: AuthUser, reportId: string, input: { frequency: 'daily' | 'weekly'; hour: number }): Promise<void>`; `runNow(actor: AuthUser, reportId: string): Promise<RefreshRunRecord>`; `listRuns(reportId: string): Promise<RefreshRunRecord[]>`; `SchedulerService.tick(now: Date): Promise<number>` (retorna quantas execuções iniciou); rotas sob `/reports/:id/refresh` (ADMIN e MANAGER).

- [ ] **Step 1: Write failing tests:** `tick starts only schedules that are due and returns the count`; `a schedule runs at most once per due window (two ticks, one run)`; `runNow stores a run with simulated: true when provider is demo`; `failed provider result is stored with status 'failed' and the message`; `USER gets 403 on schedule and runNow`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** `tick` recebe o relógio por parâmetro (testável); o `SchedulerService` chama `tick(new Date())` a cada minuto.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): refresh schedules, runs and scheduler`.

### Task 9: Reset do demo

**Files:**
- Create: `apps/api/src/demo/demo-reset.service.ts`
- Test: `apps/api/src/test/demo-reset.int-spec.ts`

**Interfaces:**
- Consumes: `seedDemoData` (Task 4).
- Produces: `DemoResetService.reset(): Promise<void>` (agendado por `DEMO_RESET_INTERVAL_HOURS`, só quando `DEMO_MODE=true`).

- [ ] **Step 1: Write failing tests:** `reset restores seeded users, groups, reports and permissions after they were modified`; `reset invalidates existing refresh tokens`; `reset never runs when DEMO_MODE is false`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar o reset em uma transação.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): periodic demo data reset`.

### Task 10: Conector Power BI (desligado)

**Files:**
- Create: `apps/api/src/providers/powerbi.provider.ts`
- Test: `apps/api/src/providers/powerbi.provider.spec.ts`

**Interfaces:**
- Consumes: `ReportProvider`, `ReportRecord` (Task 7).
- Produces: `PowerBiProvider implements ReportProvider` com `id: 'powerbi'`; usa as APIs REST do Power BI (embed token e refresh do dataset) com credenciais vindas só de variáveis de ambiente.

- [ ] **Step 1: Write failing tests** (HTTP simulado): `getViewModel requests an embed token and returns simulated: false`; `refresh triggers a dataset refresh and maps 202 to succeeded`; `missing credentials make the provider throw a clear configuration error at startup`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar conforme a documentação oficial do Power BI REST API, verificando endpoints e permissões antes de codar.
- [ ] **Step 4:** Run → PASS. Marcar no README: **implementado, não validado contra um tenant real**.
- [ ] **Step 5:** Commit `feat(api): power bi provider (not validated against a real tenant)`.

### Task 11: Base do front (tema, Liquid Glass, sessão)

**Files:**
- Create: `apps/web/` (Next.js 16), `apps/web/src/lib/{api.ts,session.ts}`, `apps/web/src/middleware.ts`, `apps/web/src/components/glass/`, `apps/web/src/components/layout/`
- Test: `apps/web/src/lib/session.test.ts`

**Interfaces:**
- Consumes: rotas de autenticação da API (Tasks 3 e 4).
- Produces: `getSession(): Promise<{ userId: string; role: Role } | null>`; `apiFetch<T>(path: string, init?: RequestInit): Promise<T>` (servidor, repassa cookies); `middleware` que redireciona não autenticados para `/login`.

- [ ] **Step 1: Write failing tests:** `getSession returns null without cookies`; `middleware redirects unauthenticated requests to /login`; `admin routes redirect USER to /reports`.
- [ ] **Step 2:** Run `pnpm --filter @lumen/web test` → FAIL.
- [ ] **Step 3:** Criar o app, instalar Liquid Glass com `npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json` (React 19, Tailwind v4, alias `@/`); tema escuro com brilhos âmbar e vermelho no fundo; layout com navegação lateral sólida.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(web): app shell, theme, Liquid Glass and session`.

### Task 12: Login, lista e visualização de relatórios

**Files:**
- Create: `apps/web/src/app/(auth)/login/page.tsx`, `apps/web/src/app/(app)/reports/page.tsx`, `apps/web/src/app/(app)/reports/[id]/page.tsx`, `apps/web/src/components/charts/`
- Test: `apps/web/src/app/(app)/reports/reports.test.tsx`

**Interfaces:**
- Consumes: `apiFetch`, `getSession` (Task 11), `GET /reports`, `GET /reports/:id/view`.

- [ ] **Step 1: Write failing tests:** `login page shows three demo buttons (administrador, gestor, usuário) only when demo mode is on`; `reports list renders only items returned by the API`; `report page shows a visible "simulado" badge when simulated is true`; `report page shows a not-found state when the API returns 404`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar as telas; controles com Liquid Glass, cards e gráficos em superfícies sólidas; foco visível e navegação por teclado.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(web): login, report list and viewer`.

### Task 13: Telas administrativas

**Files:**
- Create: `apps/web/src/app/(app)/admin/{reports,groups,users,refresh,audit}/page.tsx` e componentes de formulário
- Test: `apps/web/src/app/(app)/admin/admin.test.tsx`

**Interfaces:**
- Consumes: rotas de Tasks 5, 6 e 8.

- [ ] **Step 1: Write failing tests:** `users page is not reachable by MANAGER`; `report permissions panel lists groups and users with access and calls grant/revoke`; `refresh page shows schedule, run history and a "simulado" label`; `audit page lists entries newest first`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementar as telas com Server Actions; mutações exibem aviso (toast de vidro) e atualizam a lista.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(web): admin screens for reports, groups, users, refresh and audit`.

### Task 14: Deploy, README e verificação final

**Files:**
- Create: `apps/api/Dockerfile`, `render.yaml`, `apps/web/vercel.json`, `README.md`
- Modify: `.env.example`

- [ ] **Step 1:** Rodar `pnpm typecheck && pnpm lint && pnpm test && pnpm --filter @lumen/api test:int && pnpm build` → tudo verde.
- [ ] **Step 2:** Subir API (Render, Docker, migrações a cada subida), banco (Neon) e web (Vercel) com `DEMO_MODE=true`; conferir que o demo reseta e que os três botões de demonstração funcionam.
- [ ] **Step 3:** README: o que é, GIF/prints, decisões de segurança, arquitetura do provedor plugável, aviso de que o conector Power BI não foi validado, declaração de reconstrução independente.
- [ ] **Step 4:** Revisão de independência: buscar no repositório qualquer nome, texto ou dado ligado à empresa; zero ocorrências.
- [ ] **Step 5:** Commit `docs: readme and deployment`.
