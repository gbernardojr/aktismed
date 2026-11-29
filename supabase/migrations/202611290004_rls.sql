begin;

alter table public.tiss_conselhos enable row level security;
alter table public.tiss_sexos enable row level security;
alter table public.dominio_funcoes enable row level security;
alter table public.dominio_modalidades enable row level security;
alter table public.clinicas enable row level security;
alter table public.tiss_cbos enable row level security;
alter table public.tiss_procedimentos enable row level security;
alter table public.usuarios enable row level security;
alter table public.medicos enable row level security;
alter table public.medicos_solicitantes enable row level security;
alter table public.colaboradores enable row level security;
alter table public.equipamentos enable row level security;
alter table public.exames enable row level security;
alter table public.templates_laudos enable row level security;
alter table public.agendas enable row level security;
alter table public.agendas_horarios enable row level security;
alter table public.pacientes enable row level security;
alter table public.pacientes_convenios enable row level security;
alter table public.agendamentos enable row level security;
alter table public.guias_tiss enable row level security;
alter table public.laudos enable row level security;
alter table public.laudo_assinaturas enable row level security;
alter table public.configuracoes_saas enable row level security;
alter table public.faturas_saas enable row level security;
alter table public.faturas_saas_itens enable row level security;
alter table public.auditoria enable row level security;

create policy tiss_conselhos_select on public.tiss_conselhos
  for select to authenticated using (true);
create policy tiss_conselhos_write on public.tiss_conselhos
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());

create policy tiss_sexos_select on public.tiss_sexos
  for select to authenticated using (true);
create policy tiss_sexos_write on public.tiss_sexos
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());

create policy dominio_funcoes_select on public.dominio_funcoes
  for select to authenticated using (true);
create policy dominio_funcoes_write on public.dominio_funcoes
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());

create policy dominio_modalidades_select on public.dominio_modalidades
  for select to authenticated using (true);
create policy dominio_modalidades_write on public.dominio_modalidades
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());

create policy clinicas_select on public.clinicas
  for select to authenticated
  using (app.is_super_admin() or (id = app.current_clinica_id() and app.tem_permissao('clinica.ler')));
create policy clinicas_update on public.clinicas
  for update to authenticated
  using (app.is_super_admin() or (id = app.current_clinica_id() and app.tem_permissao('clinica.escrever')))
  with check (app.is_super_admin() or (id = app.current_clinica_id() and app.tem_permissao('clinica.escrever')));

create policy tiss_cbos_select on public.tiss_cbos
  for select to authenticated
  using (app.is_super_admin() or clinica_id is null or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.ler')));
create policy tiss_cbos_insert on public.tiss_cbos
  for insert to authenticated
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.escrever')));
create policy tiss_cbos_update on public.tiss_cbos
  for update to authenticated
  using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.escrever')))
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.escrever')));

create policy tiss_procedimentos_select on public.tiss_procedimentos
  for select to authenticated
  using (app.is_super_admin() or clinica_id is null or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.ler')));
create policy tiss_procedimentos_insert on public.tiss_procedimentos
  for insert to authenticated
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.escrever')));
create policy tiss_procedimentos_update on public.tiss_procedimentos
  for update to authenticated
  using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.escrever')))
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('cadastros.escrever')));

create policy usuarios_select on public.usuarios
  for select to authenticated
  using (
    app.is_super_admin()
    or auth_user_id = app.current_usuario_id()
    or (clinica_id = app.current_clinica_id() and app.tem_permissao('usuarios.ler'))
  );
create policy usuarios_insert on public.usuarios
  for insert to authenticated
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('usuarios.escrever')));
create policy usuarios_update on public.usuarios
  for update to authenticated
  using (
    app.is_super_admin()
    or (clinica_id = app.current_clinica_id() and app.tem_permissao('usuarios.escrever'))
  )
  with check (
    app.is_super_admin()
    or (clinica_id = app.current_clinica_id() and app.tem_permissao('usuarios.escrever'))
  );

do $$
declare
  item record;
  tabela text;
  permissao text;
begin
  for item in
    select * from (values
      ('medicos', 'cadastros'),
      ('medicos_solicitantes', 'cadastros'),
      ('colaboradores', 'usuarios'),
      ('equipamentos', 'cadastros'),
      ('exames', 'cadastros'),
      ('templates_laudos', 'cadastros'),
      ('agendas', 'agendas'),
      ('agendas_horarios', 'agendas'),
      ('pacientes', 'pacientes'),
      ('pacientes_convenios', 'pacientes'),
      ('agendamentos', 'agendamentos'),
      ('guias_tiss', 'guias')
    ) as config(tabela, permissao)
  loop
    tabela := item.tabela;
    permissao := item.permissao;
    execute format(
      'create policy pol_%1$s_select on public.%1$s for select to authenticated using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao(%2$L)))',
      tabela, permissao || '.ler'
    );
    execute format(
      'create policy pol_%1$s_insert on public.%1$s for insert to authenticated with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao(%2$L)))',
      tabela, permissao || '.escrever'
    );
    execute format(
      'create policy pol_%1$s_update on public.%1$s for update to authenticated using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao(%2$L))) with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao(%2$L)))',
      tabela, permissao || '.escrever'
    );
    execute format(
      'create policy pol_%1$s_delete on public.%1$s for delete to authenticated using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao(%2$L)))',
      tabela, permissao || '.escrever'
    );
  end loop;
end;
$$;

create policy laudos_select on public.laudos
  for select to authenticated
  using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.ler')));
create policy laudos_insert on public.laudos
  for insert to authenticated
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.escrever')));
create policy laudos_update_conteudo on public.laudos
  for update to authenticated
  using (
    app.is_super_admin()
    or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.escrever') and status <> 'assinado')
  )
  with check (
    app.is_super_admin()
    or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.escrever') and status <> 'assinado')
  );
create policy laudos_assinar on public.laudos
  for update to authenticated
  using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.assinar')))
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.assinar')));

create policy laudo_assinaturas_select on public.laudo_assinaturas
  for select to authenticated
  using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.ler')));
create policy laudo_assinaturas_insert on public.laudo_assinaturas
  for insert to authenticated
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('laudos.assinar')));

create policy configuracoes_saas_all on public.configuracoes_saas
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());
create policy faturas_saas_all on public.faturas_saas
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());
create policy faturas_saas_itens_all on public.faturas_saas_itens
  for all to authenticated using (app.is_super_admin()) with check (app.is_super_admin());

create policy auditoria_select on public.auditoria
  for select to authenticated
  using (app.is_super_admin() or (clinica_id = app.current_clinica_id() and app.tem_permissao('relatorios.ler')));
create policy auditoria_insert on public.auditoria
  for insert to authenticated
  with check (app.is_super_admin() or (clinica_id = app.current_clinica_id() and auth_user_id = app.current_usuario_id()));

grant usage on schema public to authenticated, service_role;
grant usage on schema app to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

commit;
