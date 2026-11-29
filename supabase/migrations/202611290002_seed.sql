begin;

insert into public.dominio_modalidades (codigo, descricao) values
  ('US', 'Ultrassonografia'),
  ('CT', 'Tomografia computadorizada'),
  ('MR', 'Ressonância magnética'),
  ('RX', 'Radiografia'),
  ('CR', 'Radiografia computadorizada'),
  ('DX', 'Radiografia digital'),
  ('MG', 'Mamografia'),
  ('NM', 'Medicina nuclear'),
  ('PT', 'PET-CT'),
  ('OT', 'Outra modalidade')
on conflict (codigo) do nothing;

insert into public.dominio_funcoes (codigo, descricao) values
  ('SECRETARIA', 'Secretária'),
  ('RECEPCAO', 'Recepção'),
  ('ATENDENTE', 'Atendente'),
  ('DIGITACAO', 'Digitação'),
  ('FATURAMENTO', 'Faturamento'),
  ('ALMOXARIFADO', 'Almoxarifado'),
  ('ENFERMAGEM', 'Enfermagem'),
  ('GESTAO', 'Gestão'),
  ('ADMINISTRACAO', 'Administração')
on conflict (codigo) do nothing;

insert into public.tiss_conselhos (codigo, descricao) values
  ('01', 'Conselho Regional de Medicina')
on conflict (codigo) do nothing;

insert into public.tiss_sexos (codigo, descricao) values
  ('1', 'Masculino'),
  ('2', 'Feminino'),
  ('3', 'Ignorado')
on conflict (codigo) do nothing;

insert into public.tiss_cbos (codigo, descricao) values
  ('225110', 'Médico clínico'),
  ('225125', 'Médico cirurgião clínico geral'),
  ('225103', 'Médico cardiologista'),
  ('225114', 'Médico dermatologista'),
  ('225131', 'Médico ginecologista e obstetra'),
  ('225148', 'Médico ortopedista e traumatologista'),
  ('225151', 'Médico otorrinolaringologista'),
  ('225163', 'Médico pediatra'),
  ('225170', 'Médico psiquiatra'),
  ('225180', 'Médico radiologista e diagnóstico por imagem')
on conflict do nothing;

insert into public.configuracoes_saas (id, valor_mensal_por_medico)
values (true, 0)
on conflict (id) do nothing;

commit;
