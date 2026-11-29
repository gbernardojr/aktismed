using System.Text.Json;
using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class AtendimentoService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql,
    IRepositorioCrud repositorio) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    private static readonly TabelaCrud Guias = new(
        "public.guias_tiss", "g.criado_em desc",
        new Dictionary<string, string>(),
        Selecao: "g.*, a.paciente_nome, e.descricao as exame_descricao",
        ColunasBusca: ["g.numero_guia", "g.accession_number", "a.paciente_nome"],
        Alias: "g",
        Juncao: "join public.agendamentos a on a.id = g.agendamento_id and a.clinica_id = g.clinica_id join public.exames e on e.id = a.exame_id and e.clinica_id = a.clinica_id");

    public async Task<CheckInResultadoDto> RealizarCheckInAsync(Guid agendamentoId, CheckInDto dto)
    {
        ExigirPermissao(Permissoes.PacientesEscrever);
        ExigirPermissao(Permissoes.GuiasEscrever);

        dto.Cpf = string.IsNullOrWhiteSpace(dto.Cpf) ? null : DocumentoNacional.Normalizar(dto.Cpf);
        dto.Cns = string.IsNullOrWhiteSpace(dto.Cns) ? null : DocumentoNacional.Normalizar(dto.Cns);
        dto.TitularCpf = string.IsNullOrWhiteSpace(dto.TitularCpf) ? null : DocumentoNacional.Normalizar(dto.TitularCpf);
        if (dto.Cpf is null && dto.Cns is null)
            throw new ValidacaoException("Informe o CPF ou o CNS do paciente.");
        if (dto.Cpf is not null && !DocumentoNacional.CpfValido(dto.Cpf))
            throw new ValidacaoException("CPF inválido.");
        if (dto.Cns is not null && dto.Cns.Length != 15)
            throw new ValidacaoException("CNS deve conter 15 dígitos.");
        if (dto.TitularCpf is not null && !DocumentoNacional.CpfValido(dto.TitularCpf))
            throw new ValidacaoException("CPF do titular inválido.");

        return await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var agendamento = await Sql.QuerySingleOrDefaultAsync<AgendamentoBanco>(
                """
                select a.*, e.descricao as exame_descricao, c.razao_social, c.nome_fantasia, c.cnpj
                from public.agendamentos a
                join public.exames e on e.id = a.exame_id and e.clinica_id = a.clinica_id
                join public.clinicas c on c.id = a.clinica_id
                where a.id = @id and a.clinica_id = @clinicaId
                for update of a
                """, new { id = agendamentoId, clinicaId })
                ?? throw new NaoEncontradoException("Agendamento não encontrado.");

            if (agendamento.Status is not ("pre_agendado" or "confirmado"))
                throw new ConflitoException("Este agendamento já passou pela recepção ou está cancelado.");

            var pacienteId = await Sql.QuerySingleOrDefaultAsync<Guid?>(
                """
                select id from public.pacientes
                where clinica_id = @clinicaId
                  and ((@cpf is not null and cpf = @cpf) or (@cns is not null and cns = @cns))
                order by criado_em
                limit 1
                """, new { clinicaId, dto.Cpf, dto.Cns });

            var pacienteParametros = new
            {
                clinicaId, dto.NomeCompleto, dto.DataNascimento, dto.Cpf, dto.Cns, dto.SexoId,
                dto.NomeMae, dto.Telefone, dto.Email, dto.Cep, dto.Logradouro, dto.Numero,
                dto.Complemento, dto.Bairro, dto.Municipio, dto.Uf, dto.CodigoIbgeMunicipio
            };

            if (pacienteId.HasValue)
            {
                await Sql.ExecuteAsync(
                    """
                    update public.pacientes set
                      nome_completo = @NomeCompleto, data_nascimento = @DataNascimento,
                      cpf = coalesce(@Cpf, cpf), cns = coalesce(@Cns, cns), sexo_id = @SexoId,
                      nome_mae = @NomeMae, telefone = @Telefone, email = @Email, cep = @Cep,
                      logradouro = @Logradouro, numero = @Numero, complemento = @Complemento,
                      bairro = @Bairro, municipio = @Municipio, uf = @Uf,
                      codigo_ibge_municipio = @CodigoIbgeMunicipio
                    where id = @id and clinica_id = @clinicaId
                    """,
                    new
                    {
                        id = pacienteId.Value, clinicaId, dto.NomeCompleto, dto.DataNascimento,
                        dto.Cpf, dto.Cns, dto.SexoId, dto.NomeMae, dto.Telefone, dto.Email,
                        dto.Cep, dto.Logradouro, dto.Numero, dto.Complemento, dto.Bairro,
                        dto.Municipio, dto.Uf, dto.CodigoIbgeMunicipio
                    });
            }
            else
            {
                pacienteId = await Sql.ExecuteScalarAsync<Guid>(
                    """
                    insert into public.pacientes
                      (clinica_id, nome_completo, data_nascimento, cpf, cns, sexo_id, nome_mae,
                       telefone, email, cep, logradouro, numero, complemento, bairro, municipio,
                       uf, codigo_ibge_municipio)
                    values
                      (@clinicaId, @NomeCompleto, @DataNascimento, @Cpf, @Cns, @SexoId, @NomeMae,
                       @Telefone, @Email, @Cep, @Logradouro, @Numero, @Complemento, @Bairro,
                       @Municipio, @Uf, @CodigoIbgeMunicipio)
                    returning id
                    """, pacienteParametros);
            }

            await Sql.ExecuteAsync(
                """
                update public.pacientes_convenios set ativo = false
                where clinica_id = @clinicaId and paciente_id = @pacienteId and ativo
                """, new { clinicaId, pacienteId });

            await Sql.ExecuteAsync(
                """
                insert into public.pacientes_convenios
                  (clinica_id, paciente_id, convenio_nome, carteira_numero, plano, validade,
                   titular_nome, titular_cpf)
                values
                  (@clinicaId, @pacienteId, @ConvenioNome, @CarteiraNumero, @Plano, @Validade,
                   @TitularNome, @TitularCpf)
                """,
                new
                {
                    clinicaId, pacienteId, dto.ConvenioNome, dto.CarteiraNumero, dto.Plano,
                    dto.Validade, dto.TitularNome, dto.TitularCpf
                });

            await Sql.ExecuteAsync(
                """
                update public.agendamentos set
                  paciente_id = @pacienteId, paciente_nome = @nome, data_nascimento = @nascimento,
                  telefone = @telefone, convenio = @convenio, status = 'check_in'
                where id = @id and clinica_id = @clinicaId
                """,
                new
                {
                    pacienteId, nome = dto.NomeCompleto, nascimento = dto.DataNascimento,
                    telefone = dto.Telefone, convenio = dto.ConvenioNome,
                    id = agendamentoId, clinicaId
                });

            var accession = await Sql.ExecuteScalarAsync<string>(
                "select app.gerar_accession()")
                ?? throw new ConflitoException("Não foi possível gerar o accession number.");

            var conteudo = JsonSerializer.Serialize(new
            {
                clinica = new { agendamento.RazaoSocial, agendamento.NomeFantasia, agendamento.Cnpj },
                paciente = new
                {
                    id = pacienteId, dto.NomeCompleto, dto.DataNascimento, dto.Cpf, dto.Cns,
                    dto.Telefone, dto.Email, dto.Cep, dto.Logradouro, dto.Numero,
                    dto.Complemento, dto.Bairro, dto.Municipio, dto.Uf, dto.CodigoIbgeMunicipio
                },
                exame = new { id = agendamento.ExameId, descricao = agendamento.ExameDescricao },
                convenio = new
                {
                    dto.ConvenioNome, dto.CarteiraNumero, dto.Plano, dto.Validade,
                    dto.TitularNome, dto.TitularCpf
                },
                agendamento = new
                {
                    id = agendamentoId, agendamento.DataHoraInicio, agendamento.DataHoraFim,
                    accessionNumber = accession
                }
            }, new JsonSerializerOptions(JsonSerializerDefaults.Web));

            var statusGuia = dto.AssinaturaPaciente ? "assinada_paciente" : "emitida";
            var guiaId = await Sql.ExecuteScalarAsync<Guid>(
                """
                insert into public.guias_tiss
                  (clinica_id, agendamento_id, paciente_id, tipo_guia, numero_guia,
                   accession_number, status, conteudo, assinatura_paciente, assinada_em)
                values
                  (@clinicaId, @agendamentoId, @pacienteId, @tipoGuia, @numeroGuia,
                   @accession, @status, @conteudo::jsonb, @assinatura, @assinadaEm)
                returning id
                """,
                new
                {
                    clinicaId, agendamentoId, pacienteId, dto.TipoGuia,
                    numeroGuia = "GUIA-" + accession, accession, status = statusGuia,
                    conteudo, assinatura = dto.AssinaturaPaciente,
                    assinadaEm = dto.AssinaturaPaciente ? DateTime.UtcNow : (DateTime?)null
                });

            return new CheckInResultadoDto
            {
                PacienteId = pacienteId.Value,
                GuiaId = guiaId,
                NumeroGuia = "GUIA-" + accession,
                AccessionNumber = accession,
                TipoGuia = dto.TipoGuia,
                Status = statusGuia
            };
        });
    }

    public Task<IReadOnlyList<GuiaTissDto>> ListarGuiasAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.GuiasLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<GuiaTissDto>(Guias, Usuario, busca));
    }

    public Task<GuiaTissDto?> ObterGuiaAsync(Guid id)
    {
        ExigirPermissao(Permissoes.GuiasLer);
        return Banco.ExecutarAsync(() => repositorio.ObterAsync<GuiaTissDto>(Guias, id, Usuario));
    }

    public async Task AssinarGuiaAsync(Guid id)
    {
        ExigirPermissao(Permissoes.GuiasEscrever);
        await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var linhas = await Sql.ExecuteAsync(
                """
                update public.guias_tiss
                set assinatura_paciente = true, assinada_em = now(), status = 'assinada_paciente'
                where id = @id and clinica_id = @clinicaId and status <> 'cancelada'
                """, new { id, clinicaId });
            if (linhas == 0)
                throw new NaoEncontradoException();
        });
    }

    private sealed class AgendamentoBanco
    {
        public Guid Id { get; set; }
        public Guid ExameId { get; set; }
        public string ExameDescricao { get; set; } = string.Empty;
        public string RazaoSocial { get; set; } = string.Empty;
        public string NomeFantasia { get; set; } = string.Empty;
        public string Cnpj { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime DataHoraInicio { get; set; }
        public DateTime DataHoraFim { get; set; }
    }
}
