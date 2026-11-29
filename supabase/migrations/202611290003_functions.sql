begin;

create schema if not exists app;

create or replace function app.current_usuario_id()
returns uuid
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;

create or replace function app.current_clinica_id()
returns uuid
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select u.clinica_id
  from public.usuarios u
  where u.auth_user_id = app.current_usuario_id()
    and u.ativo
$$;

create or replace function app.current_tipo_usuario()
returns text
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select u.tipo::text
  from public.usuarios u
  where u.auth_user_id = app.current_usuario_id()
    and u.ativo
$$;

create or replace function app.current_funcao()
returns text
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select c.funcao
  from public.colaboradores c
  where c.usuario_id = app.current_usuario_id()
    and c.clinica_id = app.current_clinica_id()
    and c.ativo
$$;

create or replace function app.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select coalesce(app.current_tipo_usuario() = 'super_admin', false)
$$;

create or replace function app.is_admin_clinica()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select coalesce(app.current_tipo_usuario() = 'admin_clinica', false)
$$;

create or replace function app.is_service_role()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, app
as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' = 'service_role', false)
$$;

create or replace function app.tem_permissao(p_permissao text)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, public, app
as $$
declare
  v_tipo text := app.current_tipo_usuario();
  v_funcao text := app.current_funcao();
begin
  if app.current_usuario_id() is null then
    return false;
  end if;

  if v_tipo = 'super_admin' then
    return true;
  end if;

  if p_permissao like 'saas.%' then
    return false;
  end if;

  if v_tipo = 'admin_clinica' or v_funcao = 'ADMINISTRACAO' or v_funcao = 'GESTAO' then
    return true;
  end if;

  if v_tipo = 'medico' then
    return p_permissao = any (array[
      'clinica.ler', 'cadastros.ler', 'agendas.ler', 'agendamentos.ler',
      'pacientes.ler', 'guias.ler', 'laudos.ler', 'laudos.escrever',
      'laudos.assinar', 'prontuarios.ler', 'prontuarios.escrever', 'relatorios.ler'
    ]);
  end if;

  if v_tipo = 'digitador' or v_funcao = 'DIGITACAO' then
    return p_permissao = any (array[
      'clinica.ler', 'cadastros.ler', 'agendas.ler', 'agendamentos.ler',
      'pacientes.ler', 'guias.ler', 'laudos.ler', 'laudos.escrever'
    ]);
  end if;

  if v_funcao in ('SECRETARIA', 'RECEPCAO', 'ATENDENTE') then
    return p_permissao = any (array[
      'clinica.ler', 'cadastros.ler', 'agendas.ler', 'agendas.escrever',
      'agendamentos.ler', 'agendamentos.escrever', 'pacientes.ler',
      'pacientes.escrever', 'guias.ler', 'guias.escrever', 'relatorios.ler'
    ]);
  end if;

  if v_funcao = 'FATURAMENTO' then
    return p_permissao = any (array[
      'clinica.ler', 'cadastros.ler', 'pacientes.ler', 'guias.ler',
      'guias.escrever', 'relatorios.ler'
    ]);
  end if;

  if v_funcao = 'ENFERMAGEM' then
    return p_permissao = any (array[
      'clinica.ler', 'cadastros.ler', 'agendas.ler', 'agendamentos.ler',
      'pacientes.ler', 'prontuarios.ler'
    ]);
  end if;

  return false;
end;
$$;

create or replace function app.registrar_clinica(p_dados jsonb)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, app
as $$
declare
  v_usuario_id uuid := app.current_usuario_id();
  v_email text;
  v_cnpj text := regexp_replace(coalesce(p_dados ->> 'cnpj', ''), '\D', '', 'g');
  v_cpf text := regexp_replace(coalesce(p_dados ->> 'adminCpf', ''), '\D', '', 'g');
  v_clinica_id uuid;
begin
  if v_usuario_id is null then
    raise exception 'Usuario autenticado nao encontrado' using errcode = '42501';
  end if;

  if nullif(btrim(coalesce(p_dados ->> 'razaoSocial', '')), '') is null
    or nullif(btrim(coalesce(p_dados ->> 'nomeFantasia', '')), '') is null
    or nullif(btrim(coalesce(p_dados ->> 'adminNome', '')), '') is null then
    raise exception 'Razao social, nome fantasia e nome do administrador sao obrigatorios'
      using errcode = '22023';
  end if;

  if v_cnpj !~ '^[0-9]{14}$' or v_cpf !~ '^[0-9]{11}$' then
    raise exception 'CNPJ ou CPF invalido' using errcode = '22023';
  end if;

  if exists (select 1 from public.usuarios where auth_user_id = v_usuario_id) then
    raise exception 'Este usuario ja possui cadastro no AktisMed' using errcode = '23505';
  end if;

  select email into v_email from auth.users where id = v_usuario_id;

  insert into public.clinicas (
    razao_social, nome_fantasia, cnpj, inscricao_estadual, inscricao_municipal,
    cnes, registro_ans, cep, logradouro, numero, complemento, bairro, municipio,
    uf, codigo_ibge_municipio, telefone, email, site, responsavel_legal_nome,
    responsavel_legal_cpf, responsavel_legal_email, responsavel_legal_telefone,
    responsavel_tecnico_nome, responsavel_tecnico_cpf,
    responsavel_tecnico_conselho_id, responsavel_tecnico_conselho_numero,
    responsavel_tecnico_uf
  ) values (
    btrim(p_dados ->> 'razaoSocial'), btrim(p_dados ->> 'nomeFantasia'), v_cnpj,
    nullif(btrim(p_dados ->> 'inscricaoEstadual'), ''),
    nullif(btrim(p_dados ->> 'inscricaoMunicipal'), ''),
    nullif(p_dados ->> 'cnes', ''), nullif(btrim(p_dados ->> 'registroAns'), ''),
    nullif(p_dados ->> 'cep', ''), nullif(btrim(p_dados ->> 'logradouro'), ''),
    nullif(btrim(p_dados ->> 'numero'), ''), nullif(btrim(p_dados ->> 'complemento'), ''),
    nullif(btrim(p_dados ->> 'bairro'), ''), nullif(btrim(p_dados ->> 'municipio'), ''),
    upper(nullif(p_dados ->> 'uf', '')),
    nullif(p_dados ->> 'codigoIbgeMunicipio', ''),
    nullif(p_dados ->> 'telefone', ''), coalesce(nullif(btrim(p_dados ->> 'email'), ''), v_email),
    nullif(btrim(p_dados ->> 'site'), ''), nullif(btrim(p_dados ->> 'responsavelLegalNome'), ''),
    nullif(regexp_replace(p_dados ->> 'responsavelLegalCpf', '\D', ''), ''),
    nullif(btrim(p_dados ->> 'responsavelLegalEmail'), ''),
    nullif(p_dados ->> 'responsavelLegalTelefone', ''),
    nullif(btrim(p_dados ->> 'responsavelTecnicoNome'), ''),
    nullif(regexp_replace(p_dados ->> 'responsavelTecnicoCpf', '\D', ''), ''),
    (p_dados ->> 'responsavelTecnicoConselhoId')::bigint,
    nullif(btrim(p_dados ->> 'responsavelTecnicoConselhoNumero'), ''),
    upper(nullif(p_dados ->> 'responsavelTecnicoUf', ''))
  ) returning id into v_clinica_id;

  insert into public.tiss_cbos (clinica_id, codigo, descricao)
  select v_clinica_id, codigo, descricao
  from public.tiss_cbos
  where clinica_id is null and ativo
  on conflict do nothing;

  insert into public.colaboradores (
    clinica_id, usuario_id, nome_completo, cpf, email, telefone, funcao
  ) values (
    v_clinica_id, v_usuario_id, btrim(p_dados ->> 'adminNome'), v_cpf,
    v_email, nullif(p_dados ->> 'adminTelefone', ''), 'ADMINISTRACAO'
  );

  insert into public.usuarios (
    auth_user_id, clinica_id, nome, email, tipo
  ) values (
    v_usuario_id, v_clinica_id, btrim(p_dados ->> 'adminNome'), v_email, 'admin_clinica'
  );

  return v_clinica_id;
end;
$$;

create or replace function app.gerar_accession()
returns text
language sql
volatile
security definer
set search_path = pg_catalog, public, app
as $$
  select 'AK' || to_char(current_date, 'YYYYMMDD') || lpad(nextval('public.accession_seq')::text, 5, '0')
$$;

create or replace function app.gerar_numero_fatura()
returns text
language sql
volatile
security definer
set search_path = pg_catalog, public, app
as $$
  select 'FAT-' || to_char(current_date, 'YYYYMM') || '-' || lpad(nextval('public.fatura_saas_numero_seq')::text, 5, '0')
$$;

create or replace function app.promover_super_admin(p_auth_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, app
as $$
declare
  v_email text;
begin
  if not app.is_service_role() then
    raise exception 'Operacao restrita ao service role' using errcode = '42501';
  end if;

  select email into v_email from auth.users where id = p_auth_user_id;
  if v_email is null then
    raise exception 'Usuario Auth nao encontrado' using errcode = 'P0002';
  end if;

  insert into public.usuarios (auth_user_id, clinica_id, nome, email, tipo)
  values (p_auth_user_id, null, coalesce(split_part(v_email, '@', 1), 'Super Admin'), v_email, 'super_admin')
  on conflict (auth_user_id) do update
    set clinica_id = null,
        tipo = 'super_admin',
        ativo = true,
        atualizado_em = now();
end;
$$;

revoke all on function app.current_usuario_id() from public;
revoke all on function app.current_clinica_id() from public;
revoke all on function app.current_tipo_usuario() from public;
revoke all on function app.current_funcao() from public;
revoke all on function app.is_super_admin() from public;
revoke all on function app.is_admin_clinica() from public;
revoke all on function app.is_service_role() from public;
revoke all on function app.tem_permissao(text) from public;
revoke all on function app.registrar_clinica(jsonb) from public;
revoke all on function app.gerar_accession() from public;
revoke all on function app.gerar_numero_fatura() from public;
revoke all on function app.promover_super_admin(uuid) from public;

grant execute on function app.current_usuario_id(), app.current_clinica_id(),
  app.current_tipo_usuario(), app.current_funcao(), app.is_super_admin(),
  app.is_admin_clinica(), app.is_service_role(), app.tem_permissao(text),
  app.registrar_clinica(jsonb), app.gerar_accession(), app.gerar_numero_fatura()
  to authenticated;

grant execute on function app.current_usuario_id(), app.current_clinica_id(),
  app.current_tipo_usuario(), app.current_funcao(), app.is_super_admin(),
  app.is_admin_clinica(), app.is_service_role(), app.tem_permissao(text),
  app.registrar_clinica(jsonb), app.gerar_accession(), app.gerar_numero_fatura()
  to service_role;

grant execute on function app.promover_super_admin(uuid) to service_role;

commit;
