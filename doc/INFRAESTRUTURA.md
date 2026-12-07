# 🏗️ Documentação de Infraestrutura — CollabTravel

> Documento técnico de referência da arquitetura, hospedagem, banco de dados, variáveis de ambiente, segurança e setup local do projeto **CollabTravel**.
> Todas as informações abaixo refletem exclusivamente o que está configurado e implementado no repositório.

---

## Índice

1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Stack Tecnológica e Dependências](#2-stack-tecnológica-e-dependências)
3. [Hospedagem, Build e Deploy (Vercel + GitHub)](#3-hospedagem-build-e-deploy-vercel--github)
4. [Banco de Dados e Supabase (PostgreSQL)](#4-banco-de-dados-e-supabase-postgresql)
5. [Variáveis de Ambiente](#5-variáveis-de-ambiente)
6. [Segurança e Boas Práticas](#6-segurança-e-boas-práticas)
7. [Guia de Setup Local (Onboarding)](#7-guia-de-setup-local-onboarding)

---

## 1. Visão Geral da Arquitetura

O repositório organiza o sistema **CollabTravel** em uma arquitetura web fullstack com suporte a **dois modos de execução do backend**, compartilhando o mesmo schema relacional PostgreSQL:

1. **Aplicação Fullstack Unificada (`frontend/`) — Modo de Produção (Vercel):**
   - Construída com **React 19 + TanStack Start + TanStack Router + Vite 8**, empacotada pelo servidor **Nitro 3** (`nitro/vite`).
   - O ponto de entrada customizado do servidor (`frontend/src/server.ts`) intercepta todas as requisições para `/health` e `/api/*` através do roteador interno `handleApiRequest` (`frontend/src/server/api.ts`), antes de encaminhar as demais rotas para o renderizador SSR do TanStack Start (`@tanstack/react-start/server-entry`).
   - A API embutida conecta-se diretamente ao banco **PostgreSQL (Supabase)** usando `pg` (`Pool` singleton em `frontend/src/server/db.ts`).
   - O cliente HTTP do frontend (`frontend/src/services/api.js`) opera por padrão em **mesma origem** (`API_BASE_URL = ""`), eliminando a necessidade de um servidor de backend separado em produção e evitando erros de CORS.

2. **Backend Standalone (`index.js` + `src/`) — Modo Desacoplado / Desenvolvimento:**
   - API REST em **Node.js (CommonJS) + Express 5** estruturada em camadas (`routes/` → `controllers/` → `services/` → `repositories/`), com middleware JWT (`src/middlewares/authMiddleware.js`) e pool PostgreSQL (`src/config/db.js`).
   - Pode ser usada localmente (porta padrão `3001`) ou hospedada de forma independente definindo `VITE_API_URL` no frontend e `CORS_ORIGIN` no backend.

3. **Scaffold Legado (`frontend/backend/`):**
   - Diretório contendo um esqueleto inicial (`collab-travel-api`, Express 4) com rotas comentadas e sem conexão ativa com banco de dados. **Não é utilizado** em produção nem no fluxo principal de desenvolvimento.

### Fluxo de Comunicação (Produção — Vercel + Supabase)

```text
┌─────────────────────────┐
│   Navegador (Cliente)   │
│  React 19 + TanStack    │
│  localStorage (JWT)     │
└────────────┬────────────┘
             │ HTTPS (mesma origem)
             │ • Páginas (/*) → SSR / SPA
             │ • API (/api/*, /health) + Bearer JWT
             ▼
┌───────────────────────────────────────────────────┐
│        Vercel (Serverless Function / Nitro)       │
│  frontend/src/server.ts                           │
│   ├── /health e /api/* → frontend/src/server/api.ts│
│   └── demais rotas     → TanStack Start SSR       │
│                         (frontend/src/start.ts)   │
└─────────────────────────┬─────────────────────────┘
                          │ TCP + SSL (pg.Pool, max: 5)
                          ▼
┌───────────────────────────────────────────────────┐
│        Supabase (PostgreSQL Gerenciado)           │
│  Pooler / Conexão Direta via POSTGRES_URL /       │
│  DATABASE_URL (tabelas em migrations/001..009)    │
└───────────────────────────────────────────────────┘
```

### Fluxo de Comunicação Alternativo (Desenvolvimento Desacoplado)

```text
Navegador (:5173) ──[VITE_API_URL=http://localhost:3001]──▶ Express API (:3001, index.js)
                                                                      │
                                                           pg.Pool (max: 10)
                                                                      ▼
                                                       Docker PostgreSQL 16 (:5432)
```

---

## 2. Stack Tecnológica e Dependências

### Visão Comparativa por Módulo

| Camada / Aspecto | Frontend + API Embutida (`frontend/`) | Backend Standalone (Raiz) | Banco Local (`docker-compose.yml`) |
| --- | --- | --- | --- |
| **Runtime** | Node.js 18+ (tipos `@types/node` `^22.16.5`, ESM `"type": "module"`) | Node.js 18+ (CommonJS `"type": "commonjs"`) | Docker (`postgres:16`) |
| **Gerenciador de Pacotes** | `npm` (`frontend/package-lock.json`) | `npm` (`package-lock.json`) | — |
| **Framework Web / SSR** | TanStack Start `^1.170.1`, TanStack Router `^1.171.0`, React `^19.2.0` | Express `^5.2.1` | — |
| **Build / Server Adapter** | Vite `^8.0.16`, Nitro `3.0.260603-beta` | Execução direta (`node index.js` / `nodemon`) | — |
| **Linguagem** | TypeScript `^5.8.3` + JS/JSX (`allowJs: true`) | JavaScript (CommonJS) | SQL (PostgreSQL) |
| **Estilização / UI** | Tailwind CSS `^4.2.1` (`@tailwindcss/vite`), Radix UI, shadcn (`components.json`), Lucide React | — | — |
| **Estado / Dados (Client)** | `@tanstack/react-query` `^5.101.1`, `react-hook-form`, `zod` | — | — |
| **Driver de Banco** | `pg` `^8.23.1` | `pg` `^8.22.0` | PostgreSQL 16 |
| **Autenticação / Hash** | `jsonwebtoken` `^9.0.3`, `bcryptjs` `^3.0.3` | `jsonwebtoken` `^9.0.3`, `bcrypt` `^6.0.0` | — |
| **CORS / Env** | Same-origin (`OPTIONS` → `204`) | `cors` `^2.8.6`, `dotenv` `^17.4.2` | Variáveis no container |
| **Qualidade de Código** | ESLint `^9.32.0`, Prettier `^3.7.3`, `typescript-eslint` `^8.56.1` | `nodemon` `^3.1.14` (dev) | — |

### Serviços Externos Identificados no Código

- **Vercel:** Hospedagem do aplicativo fullstack (`frontend/`) com suporte nativo via plugin `nitro()` no Vite.
- **GitHub:** Controle de versão (`italo-flamia/praticasextensionistas`) e fonte de deploy contínuo para a Vercel.
- **Supabase:** Provedor de banco de dados **PostgreSQL gerenciado** (consumido via connection string SQL pelo driver `pg`).
- **APIs de terceiros:** Não há integrações com APIs externas (pagamentos, e-mail transacional, storage de arquivos, analytics ou OAuth externo) no código atual.

---

## 3. Hospedagem, Build e Deploy (Vercel + GitHub)

### Configuração de Build e Roteamento

- **Arquivo `vercel.json`:** Não existe no repositório. O deploy na Vercel funciona via detecção automática do **Nitro** (`nitro/vite` configurado em `frontend/vite.config.ts`), que gera o output compatível com as Serverless Functions e assets estáticos da Vercel.
- **Root Directory (na Vercel):** Deve apontar para `frontend/`.
- **Entrada do Servidor:** Configurada em `frontend/vite.config.ts` via `tanstackStart({ server: { entry: "server" } })`, apontando para `frontend/src/server.ts`.
- **Regras de Roteamento em Runtime (`frontend/src/server.ts`):**
  - `GET /health` → responde `{ "status": "ok", "mensagem": "Servidor rodando!" }`.
  - `/api/*` → tratado pela API embutida (`frontend/src/server/api.ts`).
  - Demais rotas (`/`, `/auth`, `/viagens`, `/viagens/:id`, `/contato`) → delegadas ao TanStack Start SSR (`@tanstack/react-start/server-entry`), com normalização de erros 500 engolidos pelo `h3` (`normalizeCatastrophicSsrResponse` + `frontend/src/lib/error-capture.ts` + `frontend/src/lib/error-page.ts`) e middleware de erro em `frontend/src/start.ts`.
- **Diretórios de Saída / Build Artifacts:** `.output`, `.vercel`, `.nitro`, `.tanstack`, `dist`, `dist-ssr` (todos ignorados no Git).

### Scripts Reais de Build e Execução

#### Em `frontend/package.json`

| Script | Comando Real | Finalidade |
| --- | --- | --- |
| `npm run dev` | `vite dev` | Servidor de desenvolvimento em `0.0.0.0:5173` (com HMR e API embutida) |
| `npm run build` | `vite build` | Build de produção (bundle cliente + servidor Nitro/Vercel) |
| `npm run build:dev` | `vite build --mode development` | Build usando modo `development` |
| `npm run preview` | `vite preview` | Pré-visualização local do build gerado |
| `npm run lint` | `eslint .` | Verificação estática de TypeScript/React/Prettier |
| `npm run format` | `prettier --write .` | Formatação automática do código |

#### No `package.json` da raiz (Backend Express)

| Script | Comando Real | Finalidade |
| --- | --- | --- |
| `npm start` | `node index.js` | Inicia a API Express em modo produção (porta padrão `3001`) |
| `npm run dev` | `nodemon index.js` | Inicia a API Express com recarregamento automático |

### Fluxo de Ambientes e Integração GitHub ↔ Vercel

- **CI/CD no repositório:** Não existem workflows em `.github/workflows/`. A automação de deploy depende da integração nativa **GitHub → Vercel**.
- **Ambientes:**
  - **Produção:** Branch principal `main` conectada à Vercel (Root Directory `frontend`), utilizando variáveis de ambiente configuradas no painel da Vercel (`POSTGRES_URL` ou `DATABASE_URL` apontando para o Supabase, e `JWT_SECRET`). Sem `VITE_API_URL` definida, o cliente consome `/api/*` na mesma origem.
  - **Preview:** Branches secundárias e Pull Requests geram URLs de preview automaticamente na Vercel, utilizando as variáveis de escopo *Preview*.
  - **Desenvolvimento Local:** Executado via `vite dev` (`:5173`) com banco local em Docker (`postgres:16` na porta `:5432`) ou conectado ao Supabase, opcionalmente com o backend Express (`:3001`) rodando em paralelo.

> **Proteção contra URL local em produção (`frontend/src/services/api.js`):** Mesmo que `VITE_API_URL` seja configurada acidentalmente com `http://localhost:...` ou `http://127.0.0.1:...`, o cliente detecta quando está rodando em um host remoto e ignora o valor, fazendo fallback automático para `""` (mesma origem `/api/*`).

---

## 4. Banco de Dados e Supabase (PostgreSQL)

### Como o Supabase Está Integrado

O projeto utiliza o **Supabase exclusivamente como banco de dados PostgreSQL gerenciado**, acessado diretamente pelo lado do servidor via biblioteca `pg` (`node-postgres`):

- **O que é usado:**
  - Conexão PostgreSQL via **Transaction/Session Pooler** (porta `6543`) ou conexão direta, configurada por URL (`POSTGRES_URL`, `DATABASE_URL`, `POSTGRES_URL_NON_POOLING` ou `POSTGRES_PRISMA_URL`).
  - Conexão TLS/SSL habilitada automaticamente quando uma URL de conexão é informada (`ssl: { rejectUnauthorized: false }`), removendo o parâmetro `sslmode` da query string antes de repassar ao `pg.Pool` (desabilitável apenas se `DB_SSL=false` ou `sslmode=disable`).
  - Fallback opcional para `SUPABASE_JWT_SECRET` em `frontend/src/server/api.ts` caso `JWT_SECRET` não esteja definido.
- **O que NÃO é usado no repositório:**
  - Não utiliza SDKs `@supabase/supabase-js` ou `@supabase/ssr`.
  - Não utiliza **Supabase Auth**, **Supabase Storage**, **Realtime** ou **Supabase Edge Functions**.
  - Não há uso de chaves `anon` (`VITE_SUPABASE_ANON_KEY`) nem `service_role` no código. Toda a comunicação com o banco é feita exclusivamente no servidor (Node.js/Nitro ou Express) por credenciais PostgreSQL.

### Configuração dos Pools de Conexão

| Parâmetro | API Embutida (`frontend/src/server/db.ts`) | Backend Express (`src/config/db.js`) |
| --- | --- | --- |
| **Instância** | Singleton em `globalThis.__collabTravelPool` | Módulo singleton exportado (`module.exports = pool`) |
| **Ordem de prioridade das URLs** | `POSTGRES_URL` → `DATABASE_URL` → `POSTGRES_URL_NON_POOLING` → `POSTGRES_PRISMA_URL` → `DB_HOST..DB_NAME` | `POSTGRES_URL` → `DATABASE_URL` → `POSTGRES_URL_NON_POOLING` → `DB_HOST..DB_NAME` |
| **Máximo de conexões (`max`)** | `Number(DB_POOL_MAX) \|\| 5` (otimizado para Serverless) | `Number(DB_POOL_MAX) \|\| 10` |
| **Idle Timeout** | `20_000 ms` (20s) | `30_000 ms` (30s) |
| **Connection Timeout** | `10_000 ms` (10s) | `10_000 ms` (10s) |

### Estrutura de Migrations e Schema (`migrations/`)

As tabelas são versionadas em **9 arquivos SQL sequenciais** na pasta `migrations/` (executados manualmente via `psql` ou SQL Editor do Supabase; não há runner automatizado configurado):

| Ordem | Arquivo | Objeto / Alteração | Relacionamentos Principais |
| --- | --- | --- | --- |
| 1 | `migrations/001_create_usuarios.sql` | Tabela `usuarios` | PK `id_usuario`, `email_usuario` (`UNIQUE`) |
| 2 | `migrations/002_create_viagens.sql` | Tabela `viagens` | PK `id_viagem`, `status` (`DEFAULT 'Planejamento'`) |
| 3 | `migrations/003_create_participantes.sql` | Tabela `participantes` | FK `id_usuario → usuarios`, FK `id_viagem → viagens` |
| 4 | `migrations/004_create_votacoes.sql` | Tabela `votacoes` | FK `id_viagem → viagens` |
| 5 | `migrations/005_create_opcoes.sql` | Tabela `opcoes` | FK `id_votacao → votacoes` |
| 6 | `migrations/006_create_votos.sql` | Tabela `votos` | FK `id_opcao → opcoes`, FK `id_participante → participantes` |
| 7 | `migrations/007_create_despesas.sql` | Tabela `despesas` | FK `id_viagem → viagens`, FKs `id_registrado_por` e `id_pagador → participantes` |
| 8 | `migrations/008_alter_participantes_cascade.sql` | Altera FK `participantes_id_viagem_fkey` | Adiciona `ON DELETE CASCADE` na exclusão de viagens |
| 9 | `migrations/009_create_contato.sql` | Tabela `contato` | PK `id_contato` (mensagens do formulário de contato) |

---

## 5. Variáveis de Ambiente

> **Nota de segurança:** Os arquivos `.env` não são versionados. Utilize os modelos `.env.example` (raiz e `frontend/.env.example`) apenas como referência de nomes de chaves. Nunca commite segredos reais.

| Variável | Escopo | Onde é Lida | Obrigatória | Finalidade |
| --- | --- | --- | --- | --- |
| `VITE_API_URL` | **Pública (Client)** | `frontend/src/services/api.js` | Não | URL base de uma API externa (ex.: `http://localhost:3001`). Se omitida (ou se apontar para `localhost` em host remoto), o frontend usa a API embutida `/api/*` na mesma origem. |
| `POSTGRES_URL` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Connection string PostgreSQL/Supabase (prioridade 1; padrão injetado pela integração Vercel/Supabase). |
| `DATABASE_URL` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Connection string PostgreSQL/Supabase (prioridade 2). |
| `POSTGRES_URL_NON_POOLING` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Connection string PostgreSQL direta sem pooler (prioridade 3). |
| `POSTGRES_PRISMA_URL` | **Privada (Server)** | `frontend/src/server/db.ts` | Condicional* | Connection string alternativa compatível com integração Vercel/Supabase (prioridade 4, apenas Nitro). |
| `DB_HOST` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Host do PostgreSQL quando nenhuma URL de conexão é fornecida (ex.: `localhost`). |
| `DB_PORT` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Não | Porta do PostgreSQL no modo de credenciais separadas (padrão: `5432`). |
| `DB_USER` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Usuário do PostgreSQL no modo de credenciais separadas. |
| `DB_PASSWORD` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Senha do PostgreSQL no modo de credenciais separadas. |
| `DB_NAME` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Condicional* | Nome do banco PostgreSQL no modo de credenciais separadas. |
| `DB_SSL` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Não | Controla SSL do `pg.Pool`: `false` desabilita SSL em URLs de conexão; `true` habilita SSL no modo `DB_HOST`. |
| `DB_POOL_MAX` | **Privada (Server)** | `frontend/src/server/db.ts`, `src/config/db.js` | Não | Limite máximo de conexões simultâneas no pool (padrão: `5` no Nitro, `10` no Express). |
| `JWT_SECRET` | **Privada (Server)** | `frontend/src/server/api.ts`, `src/middlewares/authMiddleware.js`, `src/services/authService.js` | **Sim** | Segredo utilizado para assinar e validar tokens JWT de autenticação. |
| `SUPABASE_JWT_SECRET` | **Privada (Server)** | `frontend/src/server/api.ts` | Não | Fallback aceito apenas pela API embutida caso `JWT_SECRET` não esteja definida. |
| `CORS_ORIGIN` | **Privada (Server)** | `index.js` | Não | Lista de origens permitidas separadas por vírgula no backend Express (ex.: `https://app.vercel.app`). |
| `PORT` | **Privada (Server)** | `index.js` | Não | Porta HTTP do backend Express standalone (padrão: `3001`). |

*\*Condicional: o servidor exige ao menos uma URL de conexão (`POSTGRES_URL`, `DATABASE_URL`, `POSTGRES_URL_NON_POOLING` ou `POSTGRES_PRISMA_URL`) **ou** o conjunto de variáveis `DB_HOST`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.*

---

## 6. Segurança e Boas Práticas

### Autenticação, Autorização e Sessão

- **Armazenamento de senhas:** Hash unidirecional com `bcrypt` (Express) e `bcryptjs` (Nitro) usando fator de custo `10` (`saltRounds = 10`). O campo `senha_usuario` é removido antes de retornar os dados do usuário no cadastro.
- **Tokens JWT:** Assinados com `JWT_SECRET` (expiração de `1d`, payload `{ id: id_usuario }`) e enviados pelo cliente no cabeçalho `Authorization: Bearer <token>`.
- **Proteção de Rotas na API:**
  - Rotas públicas: `GET /health`, `POST /api/auth/registro`, `POST /api/auth/login` e `POST /api/contato`.
  - Rotas protegidas: `GET /api/teste-auth` e todos os endpoints `/api/viagens*` exigem token JWT válido (`authenticateRequest` em `frontend/src/server/api.ts` e `autenticarToken` em `src/middlewares/authMiddleware.js`).
- **Autorização por Papel (RBAC por Viagem):** As operações sobre viagens, participantes, votações e despesas validam associação na tabela `participantes`. Edição e exclusão de viagem exigem `funcao_participante === "Organizador"`.
- **Proteção de Rotas no Frontend:** A rota raiz `/` redireciona para `/auth` (`frontend/src/routes/index.tsx`). Páginas autenticadas (como `/viagens/`) verificam a sessão armazenada em `localStorage` (`collab_travel_session_v2`) via `getCurrentUser()` no cliente e redirecionam para `/auth` se ausente.
- **Prevenção contra SQL Injection:** Todas as consultas ao PostgreSQL utilizam queries parametrizadas (`$1, $2, ...`) via `pg`.

### Política de CORS

- **API Embutida (Vercel / Nitro):** Opera na mesma origem do frontend (`same-origin`). Requisições `OPTIONS` retornam `204 No Content` sem cabeçalhos permissivos `Access-Control-Allow-Origin: *`.
- **Backend Express (`index.js`):** Quando `CORS_ORIGIN` está definido, restringe o acesso à lista de origens informada. Quando omitido, `cors()` libera qualquer origem (adequado apenas para desenvolvimento local).

### Proteção de Segredos no Git (`.gitignore`)

Tanto o `.gitignore` da raiz quanto `frontend/.gitignore` bloqueiam o versionamento de arquivos sensíveis e artefatos locais:

- `.env`, `.env.*` e `*.local` (mantendo apenas `!.env.example`)
- `.vercel/`, `.output`, `.nitro`, `.tanstack/**`, `.vinxi`, `dist`, `dist-ssr`
- `node_modules/`, `*.log`, `.DS_Store`

### Pontos de Atenção de Infraestrutura

| Severidade | Ponto de Atenção | Contexto no Repositório |
| --- | --- | --- |
| **Alta** | **JWT armazenado em `localStorage`** | `frontend/src/services/api.js` grava o token em `localStorage`, ficando exposto em caso de XSS. Migração futura para cookies `HttpOnly; Secure; SameSite` aumenta a proteção. |
| **Média** | **Ausência de Rate Limiting** | Endpoints públicos (`/api/auth/login`, `/api/auth/registro`, `/api/contato`) não possuem limitação de taxa contra força bruta ou spam. |
| **Média** | **SSL sem validação estrita de CA** | `ssl: { rejectUnauthorized: false }` é usado em `db.ts` e `src/config/db.js`. Em ambientes de maior rigor, recomenda-se fornecer o certificado CA do provedor. |
| **Média** | **Duplicação de regras entre APIs** | A lógica de negócio existe em paralelo em `src/` (Express) e `frontend/src/server/api.ts` (Nitro). Alterações em endpoints exigem atualização em ambos os pontos caso o backend Express continue mantido. |
| **Baixa** | **Migrations manuais e ausência de CI** | Não há runner automático de migrations nem workflows em `.github/workflows/` para validar `npm run lint` e `npm run build` em Pull Requests. |
| **Baixa** | **CORS aberto no Express sem `CORS_ORIGIN`** | Ao publicar o backend Express fora do modo local, é obrigatório configurar `CORS_ORIGIN` explicitamente. |

---

## 7. Guia de Setup Local (Onboarding)

### Pré-requisitos

- **Node.js** `18+` (recomendado `22.x`) e **npm**
- **Docker** (com Docker Compose) **ou** PostgreSQL `16` instalado localmente

Verifique as versões instaladas:

```bash
node -v
npm -v
docker -v
```

### Passo 1 — Clonar o Repositório

```bash
git clone https://github.com/italo-flamia/praticasextensionistas.git
cd praticasextensionistas
```

### Passo 2 — Subir o Banco de Dados PostgreSQL (Docker)

Na raiz do repositório:

```bash
docker compose up -d
```

Isso inicializa o container `viagens_db` (`postgres:16`) na porta `5432` com o banco `collabtravel` e volume persistente `pgdata`.

### Passo 3 — Executar as Migrations SQL (na Ordem)

**Linux / macOS (Bash):**

```bash
for file in migrations/00*.sql; do
  docker exec -i viagens_db psql -U root -d collabtravel < "$file"
done
```

**Windows (PowerShell):**

```powershell
Get-ChildItem .\migrations\*.sql | Sort-Object Name | ForEach-Object {
  Get-Content $_.FullName | docker exec -i viagens_db psql -U root -d collabtravel
}
```

### Passo 4 — Rodar a Aplicação

Escolha **um** dos dois modos suportados pelo repositório:

#### Modo A — Fullstack Unificado (Recomendado / Espelho da Vercel)

Usa o servidor Nitro embutido em `frontend/` servindo tanto a interface React quanto `/api/*`:

```bash
cd frontend
cp .env.example .env
```

Edite `frontend/.env` definindo a conexão local (com `sslmode=disable` para o PostgreSQL Docker local) e um segredo JWT de desenvolvimento:

```env
DATABASE_URL=postgresql://root:root@localhost:5432/collabtravel?sslmode=disable
JWT_SECRET=collabtravel_secret_dev
```

Instale as dependências e inicie o servidor:

```bash
npm install
npm run dev
```

- Aplicação + API disponíveis em: `http://localhost:5173`
- Health check: `http://localhost:5173/health`

#### Modo B — Backend Express + Frontend Separados

1. **Terminal 1 — Backend Express (raiz do repositório):**

```bash
cp .env.example .env
npm install
npm run dev
```

- API disponível em: `http://localhost:3001` (`GET http://localhost:3001/health`)

2. **Terminal 2 — Frontend (`frontend/`):**

```bash
cd frontend
cp .env.example .env
```

Em `frontend/.env`, descomente e aponte para o backend local:

```env
VITE_API_URL=http://localhost:3001
```

Instale as dependências e inicie o frontend:

```bash
npm install
npm run dev
```

- Interface disponível em: `http://localhost:5173`

### Passo 5 — Validação de Build e Lint (Opcional)

Dentro de `frontend/`:

```bash
npm run lint
npm run build
```
