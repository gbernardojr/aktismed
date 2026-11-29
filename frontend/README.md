# AktisMed Frontend

Interface React do AktisMed, com autenticação Supabase, rotas protegidas, RBAC e seleção de clínica para Super Admin.

## Execução

```bash
cp .env.example .env
npm ci
npm run dev
```

Desenvolvimento: `http://localhost:5173`. A API deve estar disponível em `http://localhost:5080`.

## Validação

```bash
npm run lint
npm test
npm run build
```

Consulte o [README principal](../README.md) para migrações, backend, bootstrap do Super Admin e variáveis de deploy.
