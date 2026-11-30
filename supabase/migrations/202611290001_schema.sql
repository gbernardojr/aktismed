begin;

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type public.tipo_usuario as enum (
  'super_admin',
  'admin_clinica',
  'medico',
  'digitador',
  'colaborador'
);

create type public.status_agendamento as enum (
  'pre_agendado',
  'confirmado',
  'check_in',
  'atendido',
  'cancelado'
);

create type public.status_laudo as enum (
  'rascunho',
  'pendente_aprovacao',
  'assinado',
  'cancelado'
);

create type public.status_guia as enum (
  'emitida',
  'assinada_paciente',
  'cancelada'
);

create type public.status_fatura as enum (
  'aberta',
  'paga',
  'vencida',
  'cancelada'
);

create table public.tiss_conselhos (
  id bigint generated always as identity primary key,
  codigo varchar(2) not null unique check (codigo ~ '^[0-9]{2}$'),
  descricao text not null,
  ativo boolean not null default true
);

create table public.tiss_sexos (
  id bigint generated always as identity primary key,
  codigo varchar(1) not null unique check (codigo ~ '^[0-9]$'),
  descricao text not null,
  ativo boolean not null default true
);

create table public.dominio_funcoes (
  codigo text primary key,
  descricao text not null,
  ativo boolean not null default true
);

create table public.dominio_modalidades (
  codigo text primary key check (codigo = upper(codigo) and length(codigo) <= 16),
  descricao text not null,
  ativo boolean not null default true
);

create table public.clinicas (
  id uuid primary key default gen_random_uuid(),
  razao_social text not null check (length(btrim(razao_social)) >= 3),
  nome_fantasia text not null check (length(btrim(nome_fantasia)) >= 2),
  cnpj varchar(14) not null unique check (cnpj ~ '^[0-9]{14}$'),
  inscricao_estadual text,
  inscricao_municipal text,
  cnes varchar(7) check (cnes ~ '^[0-9]{7}$' or cnes is null),
  registro_ans varchar(20),
  cep varchar(8) check (cep ~ '^[0-9]{8}$' or cep is null),
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  municipio text,
  uf char(2) check (uf ~ '^[A-Z]{2}$' or uf is null),
  codigo_ibge_municipio varchar(7) check (codigo_ibge_municipio ~ '^[0-9]{7}$' or codigo_ibge_municipio is null),
  telefone varchar(20),
  email text,
  site text,
  responsavel_legal_nome text,
  responsavel_legal_cpf varchar(11) check (responsavel_legal_cpf ~ '^[0-9]{11}$' or responsavel_legal_cpf is null),
  responsavel_legal_email text,
  responsavel_legal_telefone varchar(20),
  responsavel_tecnico_nome text,
  responsavel_tecnico_cpf varchar(11) check (responsavel_tecnico_cpf ~ '^[0-9]{11}$' or responsavel_tecnico_cpf is null),
  responsavel_tecnico_conselho_id bigint references public.tiss_conselhos(id),
  responsavel_tecnico_conselho_numero varchar(20),
  responsavel_tecnico_uf char(2) check (responsavel_tecnico_uf ~ '^[A-Z]{2}$' or responsavel_tecnico_uf is null),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.tiss_cbos (
  id bigint generated always as identity primary key,
  clinica_id uuid references public.clinicas(id) on delete cascade,
  codigo varchar(6) not null check (codigo ~ '^[0-9]{6}$'),
  descricao text not null,
  ativo boolean not null default true,
  unique (clinica_id, id),
  check (clinica_id is not null or ativo)
);

create unique index tiss_cbos_global_codigo_uq
  on public.tiss_cbos (codigo) where clinica_id is null;
create unique index tiss_cbos_clinica_codigo_uq
  on public.tiss_cbos (clinica_id, codigo) where clinica_id is not null;

create table public.tiss_procedimentos (
  id bigint generated always as identity primary key,
  clinica_id uuid references public.clinicas(id) on delete cascade,
  tabela varchar(3) not null default '22' check (tabela ~ '^[0-9]{2}$'),
  codigo varchar(10) not null check (codigo ~ '^[0-9A-Za-z]+$'),
  descricao text not null,
  versao text not null default '2026',
  ativo boolean not null default true,
  unique (clinica_id, id),
  check (clinica_id is not null or ativo)
);

create unique index tiss_procedimentos_global_chave_uq
  on public.tiss_procedimentos (tabela, codigo, versao) where clinica_id is null;
create unique index tiss_procedimentos_clinica_chave_uq
  on public.tiss_procedimentos (clinica_id, tabela, codigo, versao) where clinica_id is not null;

create table public.usuarios (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  clinica_id uuid references public.clinicas(id) on delete cascade,
  nome text not null,
  email text not null,
  tipo public.tipo_usuario not null,
  ativo boolean not null default true,
  ultimo_acesso timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((tipo = 'super_admin' and clinica_id is null) or (tipo <> 'super_admin' and clinica_id is not null)),
  unique (clinica_id, id)
);

create table public.medicos (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  usuario_id uuid references auth.users(id) on delete set null,
  nome_completo text not null,
  cpf varchar(11) check (cpf ~ '^[0-9]{11}$' or cpf is null),
  email text,
  telefone varchar(20),
  crm varchar(20) not null,
  uf_conselho char(2) not null check (uf_conselho ~ '^[A-Z]{2}$'),
  conselho_id bigint not null references public.tiss_conselhos(id),
  cbo_id bigint references public.tiss_cbos(id),
  especialidade text,
  certificado_icp_brasil_serial varchar(100),
  certificado_icp_brasil_validade date,
  assinatura_digital_configurada boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, cbo_id) references public.tiss_cbos(clinica_id, id)
);

create unique index medicos_clinica_crm_uq
  on public.medicos (clinica_id, crm, uf_conselho) where ativo;
create unique index medicos_clinica_cpf_uq
  on public.medicos (clinica_id, cpf) where cpf is not null;

create table public.medicos_solicitantes (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  nome_completo text not null,
  crm varchar(20) not null,
  uf_conselho char(2) not null check (uf_conselho ~ '^[A-Z]{2}$'),
  conselho_id bigint not null references public.tiss_conselhos(id),
  cbo_id bigint references public.tiss_cbos(id),
  email text,
  telefone varchar(20),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, cbo_id) references public.tiss_cbos(clinica_id, id)
);

create unique index medicos_solicitantes_clinica_crm_uq
  on public.medicos_solicitantes (clinica_id, crm, uf_conselho) where ativo;

create table public.colaboradores (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  usuario_id uuid references auth.users(id) on delete set null,
  nome_completo text not null,
  cpf varchar(11) not null check (cpf ~ '^[0-9]{11}$'),
  email text not null,
  telefone varchar(20),
  funcao text not null references public.dominio_funcoes(codigo),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  unique (clinica_id, cpf)
);

create unique index colaboradores_clinica_usuario_uq
  on public.colaboradores (clinica_id, usuario_id) where usuario_id is not null;

create table public.equipamentos (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  nome text not null,
  ae_title varchar(16) not null check (ae_title ~ '^[A-Za-z0-9 _-]+$'),
  modalidade text not null references public.dominio_modalidades(codigo),
  endereco_ip text not null,
  porta_dicom integer not null default 104 check (porta_dicom between 1 and 65535),
  station_name varchar(16),
  fabricante text,
  modelo text,
  localizacao text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  unique (clinica_id, ae_title)
);

create table public.exames (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  tiss_procedimento_id bigint not null,
  descricao text not null,
  modalidade text not null references public.dominio_modalidades(codigo),
  instrucoes_preparo text,
  tempo_estimado_minutos integer not null default 30 check (tempo_estimado_minutos between 1 and 1440),
  valor_base numeric(12, 2) not null default 0 check (valor_base >= 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, tiss_procedimento_id) references public.tiss_procedimentos(clinica_id, id)
);

create unique index exames_clinica_procedimento_uq
  on public.exames (clinica_id, tiss_procedimento_id) where ativo;

create table public.templates_laudos (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  titulo text not null,
  modalidade text references public.dominio_modalidades(codigo),
  medico_id uuid,
  corpo_html text not null,
  variaveis jsonb not null default '[]'::jsonb check (jsonb_typeof(variaveis) = 'array'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, medico_id) references public.medicos(clinica_id, id)
);

create table public.agendas (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  nome text not null,
  medico_id uuid,
  equipamento_id uuid,
  modalidade text references public.dominio_modalidades(codigo),
  duracao_minutos integer not null default 30 check (duracao_minutos between 5 and 480),
  intervalo_minutos integer not null default 0 check (intervalo_minutos between 0 and 240),
  tempo_encaixe_minutos integer not null default 15 check (tempo_encaixe_minutos between 0 and 240),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, medico_id) references public.medicos(clinica_id, id),
  foreign key (clinica_id, equipamento_id) references public.equipamentos(clinica_id, id),
  check (medico_id is not null or equipamento_id is not null or modalidade is not null)
);

create table public.agendas_horarios (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  agenda_id uuid not null,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  hora_inicio time not null,
  hora_fim time not null check (hora_fim > hora_inicio),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  unique (clinica_id, agenda_id, dia_semana, hora_inicio, hora_fim),
  foreign key (clinica_id, agenda_id) references public.agendas(clinica_id, id)
);

create table public.pacientes (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  nome_completo text not null,
  data_nascimento date not null,
  cpf varchar(11) check (cpf ~ '^[0-9]{11}$' or cpf is null),
  cns varchar(15) check (cns ~ '^[0-9]{15}$' or cns is null),
  sexo_id bigint not null references public.tiss_sexos(id),
  nome_mae text,
  telefone varchar(20),
  email text,
  cep varchar(8) check (cep ~ '^[0-9]{8}$' or cep is null),
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  municipio text,
  uf char(2) check (uf ~ '^[A-Z]{2}$' or uf is null),
  codigo_ibge_municipio varchar(7) check (codigo_ibge_municipio ~ '^[0-9]{7}$' or codigo_ibge_municipio is null),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id)
);

create unique index pacientes_clinica_cpf_uq
  on public.pacientes (clinica_id, cpf) where cpf is not null;
create unique index pacientes_clinica_cns_uq
  on public.pacientes (clinica_id, cns) where cns is not null;

create table public.pacientes_convenios (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  paciente_id uuid not null,
  convenio_nome text not null,
  carteira_numero varchar(30),
  plano text,
  validade date,
  titular_nome text,
  titular_cpf varchar(11) check (titular_cpf ~ '^[0-9]{11}$' or titular_cpf is null),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, paciente_id) references public.pacientes(clinica_id, id)
);

create table public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  agenda_id uuid not null,
  paciente_id uuid,
  paciente_nome text not null,
  data_nascimento date not null,
  telefone varchar(20),
  convenio text not null,
  exame_id uuid not null,
  medico_solicitante_id uuid,
  data_hora_inicio timestamp not null,
  data_hora_fim timestamp not null check (data_hora_fim > data_hora_inicio),
  observacoes text,
  status public.status_agendamento not null default 'pre_agendado',
  criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  foreign key (clinica_id, agenda_id) references public.agendas(clinica_id, id),
  foreign key (clinica_id, paciente_id) references public.pacientes(clinica_id, id),
  foreign key (clinica_id, exame_id) references public.exames(clinica_id, id),
  foreign key (clinica_id, medico_solicitante_id) references public.medicos_solicitantes(clinica_id, id)
);

create index agendamentos_clinica_data_idx
  on public.agendamentos (clinica_id, data_hora_inicio);
create index agendamentos_paciente_idx
  on public.agendamentos (clinica_id, paciente_id);

alter table public.agendamentos
  add constraint agendamentos_sem_conflito_horario
  exclude using gist (
    agenda_id with =,
    tsrange(data_hora_inicio, data_hora_fim, '[)') with &&
  ) where (status <> 'cancelado');

create table public.guias_tiss (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  agendamento_id uuid not null,
  paciente_id uuid not null,
  tipo_guia text not null check (tipo_guia in ('SPS', 'SPDT', 'CONSULTA')),
  numero_guia varchar(30) not null unique,
  accession_number varchar(16) not null unique,
  status public.status_guia not null default 'emitida',
  conteudo jsonb not null default '{}'::jsonb check (jsonb_typeof(conteudo) = 'object'),
  assinatura_paciente boolean not null default false,
  assinada_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  unique (clinica_id, agendamento_id),
  foreign key (clinica_id, agendamento_id) references public.agendamentos(clinica_id, id),
  foreign key (clinica_id, paciente_id) references public.pacientes(clinica_id, id)
);

create table public.laudos (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  guia_id uuid,
  paciente_id uuid not null,
  exame_id uuid not null,
  medico_responsavel_id uuid not null,
  digitador_colaborador_id uuid,
  template_id uuid,
  conteudo_html text not null default '',
  observacoes text,
  status public.status_laudo not null default 'rascunho',
  criado_por uuid references auth.users(id) on delete set null,
  aprovado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  assinado_em timestamptz,
  unique (clinica_id, id),
  foreign key (clinica_id, guia_id) references public.guias_tiss(clinica_id, id),
  foreign key (clinica_id, paciente_id) references public.pacientes(clinica_id, id),
  foreign key (clinica_id, exame_id) references public.exames(clinica_id, id),
  foreign key (clinica_id, medico_responsavel_id) references public.medicos(clinica_id, id),
  foreign key (clinica_id, digitador_colaborador_id) references public.colaboradores(clinica_id, id),
  foreign key (clinica_id, template_id) references public.templates_laudos(clinica_id, id)
);

create index laudos_clinica_status_idx on public.laudos (clinica_id, status);
create index laudos_medico_status_idx on public.laudos (clinica_id, medico_responsavel_id, status);

create table public.laudo_assinaturas (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  laudo_id uuid not null,
  medico_id uuid not null,
  auth_user_id uuid not null references auth.users(id) on delete restrict,
  hash_conteudo char(64) not null check (hash_conteudo ~ '^[0-9a-f]{64}$'),
  certificado_serial varchar(100),
  assinado_em timestamptz not null default now(),
  unique (clinica_id, id),
  unique (clinica_id, laudo_id),
  foreign key (clinica_id, laudo_id) references public.laudos(clinica_id, id),
  foreign key (clinica_id, medico_id) references public.medicos(clinica_id, id)
);

create table public.configuracoes_saas (
  id boolean primary key default true check (id),
  valor_mensal_por_medico numeric(12, 2) not null default 0 check (valor_mensal_por_medico >= 0),
  atualizado_por uuid references auth.users(id) on delete set null,
  atualizado_em timestamptz not null default now()
);

create table public.faturas_saas (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  competencia date not null check (date_trunc('month', competencia) = competencia),
  numero varchar(30) not null unique,
  quantidade_medicos integer not null check (quantidade_medicos >= 0),
  valor_mensal_por_medico numeric(12, 2) not null check (valor_mensal_por_medico >= 0),
  total numeric(14, 2) not null check (total >= 0),
  status public.status_fatura not null default 'aberta',
  vencimento date,
  paga_em timestamptz,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (clinica_id, id),
  unique (clinica_id, competencia)
);

create table public.faturas_saas_itens (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinicas(id) on delete cascade,
  fatura_id uuid not null,
  medico_id uuid not null,
  descricao text not null,
  valor numeric(12, 2) not null check (valor >= 0),
  unique (clinica_id, id),
  foreign key (clinica_id, fatura_id) references public.faturas_saas(clinica_id, id),
  foreign key (clinica_id, medico_id) references public.medicos(clinica_id, id)
);

create table public.auditoria (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid references public.clinicas(id) on delete set null,
  auth_user_id uuid references auth.users(id) on delete set null,
  acao text not null,
  entidade text not null,
  registro_id text,
  dados jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object'),
  criado_em timestamptz not null default now()
);

create sequence public.accession_seq;
create sequence public.fatura_saas_numero_seq;

create function public.set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

do $$
declare
  tabela text;
begin
  foreach tabela in array array[
    'clinicas', 'usuarios', 'medicos', 'medicos_solicitantes', 'colaboradores',
    'equipamentos', 'exames', 'templates_laudos', 'agendas', 'agendas_horarios',
    'pacientes', 'pacientes_convenios', 'agendamentos', 'guias_tiss', 'laudos',
    'configuracoes_saas', 'faturas_saas'
  ]
  loop
    execute format(
      'create trigger trg_%1$s_atualizado_em before update on public.%1$s for each row execute function public.set_atualizado_em()',
      tabela
    );
  end loop;
end;
$$;

commit;
