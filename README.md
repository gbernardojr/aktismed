# AktisMed

SaaS web multi-tenant para clínicas, consultórios e RIS, com agendamentos, check-in, guias TISS, laudos, cadastros e faturamento por médicos ativos.

## Stack

- Backend: .NET 9, C#, arquitetura limpa, Dapper/Npgsql e JWT do Supabase Auth.
- Frontend: React 19, Vite, React Router, TanStack Query e Tailwind CSS.
- Banco: PostgreSQL no Supabase, com RLS e isolamento por `clinica_id`.
- Repositório: `https://github.com/gbernardojr/aktismed.git`

## Estrutura

- `backend/src/AktisMed.Domain`: regras de negócio e permissões.
- `backend/src/AktisMed.Application`: contratos, DTOs e serviços.
- `backend/src/AktisMed.Infrastructure`: PostgreSQL, transações, RLS e repositórios.
- `backend/src/AktisMed.Api`: controllers REST, JWT, CORS e middleware.
- `backend/tests/AktisMed.UnitTests`: testes de domínio, permissões e sanitização.
- `frontend/src`: interface protegida por permissão e clínica selecionada.
- `supabase/migrations`: schema, funções, seeds e políticas RLS.

## Configuração do Supabase

1. Crie o projeto Supabase e use a URL `https://ywcaqtnsacrpwnuyewcn.supabase.co`.
2. Aplique as migrações nesta ordem, como administrador do banco:
   1. `supabase/migrations/202611290001_schema.sql`
   2. `supabase/migrations/202611290002_seed.sql`
   3. `supabase/migrations/202611290003_functions.sql`
   4. `supabase/migrations/202611290004_rls.sql`
3. Crie um usuário PostgreSQL de acesso da API, sem `BYPASSRLS`, e associe-o ao papel `authenticated` para herdar os privilégios das políticas:

```sql
create role aktismed_api login password 'TROQUE_POR_UMA_SENHA_FORTE';
grant authenticated to aktismed_api;
```

4. Guarde a senha do banco apenas no cofre de segredos do ambiente. Nunca a coloque no frontend, no repositório ou em arquivo versionado.

A publishable key do Supabase é pública e pode ser usada no frontend. A service role não deve ser exposta no navegador.

## Bootstrap do Super Admin

1. Crie o usuário `gbernardoti@gmail.com` no Supabase Auth e defina a senha fora do repositório.
2. Copie o UUID desse usuário em `auth.users`.
3. No SQL Editor, execute o bloco abaixo substituindo `<AUTH_USER_UUID>` pelo UUID real. O bloco deve ser executado somente por um administrador:

```sql
do $$
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  perform app.promover_super_admin('<AUTH_USER_UUID>');
end;
$$;
```

A senha inicial informada para o bootstrap não deve ser gravada em `.env`, README, scripts ou commits.

## Execução local

### Backend

Pré-requisito: SDK .NET 9.

```bash
cd backend/src/AktisMed.Api
dotnet user-secrets set "ConnectionStrings:Supabase" "Host=db.ywcaqtnsacrpwnuyewcn.supabase.co;Port=5432;Database=postgres;Username=aktismed_api;Password=SUA_SENHA;SSL Mode=Require;Trust Server Certificate=true"
dotnet run
```

A API usa `http://localhost:5080`. O endpoint anônimo `GET /health` deve retornar `{"status":"healthy"}`. A documentação Swagger fica disponível em `/swagger` no ambiente Development.

### Frontend

Pré-requisito: Node.js 24.

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

O frontend usa `http://localhost:5173` e o proxy de `/api` aponta para `http://localhost:5080`.

## Testes e build

```bash
cd backend
dotnet restore AktisMed.sln
dotnet build AktisMed.sln
dotnet test AktisMed.sln
```

```bash
cd frontend
npm run lint
npm test
npm run build
```

## Variáveis exatas de deploy

### Backend

| Campo | Valor |
| --- | --- |
| `ConnectionStrings__Supabase` | `Host=db.ywcaqtnsacrpwnuyewcn.supabase.co;Port=5432;Database=postgres;Username=aktismed_api;Password=<SEGREDO>;SSL Mode=Require;Trust Server Certificate=true` |
| `Supabase__Url` | `https://ywcaqtnsacrpwnuyewcn.supabase.co` |
| `Supabase__JwtAudience` | `authenticated` |
| `Supabase__CorsOrigins__0` | Origem HTTPS real do frontend; em desenvolvimento, `http://localhost:5173` |
| `ASPNETCORE_URLS` | `http://0.0.0.0:5080` em container; `http://localhost:5080` em processo local |

### Frontend

| Campo | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://ywcaqtnsacrpwnuyewcn.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_PDToZ3787NJWWWXScJP9DQ_W6s1SgK8` |
| `VITE_API_URL` | `/api` quando frontend e API usam o mesmo domínio com proxy/reverse proxy; em desenvolvimento, `http://localhost:5080/api` |

## Limitações atuais

- A lista completa oficial TUSS ainda não foi importada.
- A assinatura registra hash, data e serial do certificado; a integração criptográfica completa ICP-Brasil ainda não foi implementada.
- DICOM/PACS ainda não foi implementado; os equipamentos e modalidades já têm estrutura de cadastro.
- As migrações precisam ser aplicadas no Supabase antes do primeiro acesso autenticado.
