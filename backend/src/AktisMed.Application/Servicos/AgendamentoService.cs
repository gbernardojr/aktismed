using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class AgendamentoService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql,
    IRepositorioCrud repositorio) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    private static readonly TabelaCrud Agendamentos = new(
        "public.agendamentos", "a.data_hora_inicio desc",
        new Dictionary<string, string>
        {
            ["AgendaId"] = "agenda_id", ["PacienteId"] = "paciente_id", ["PacienteNome"] = "paciente_nome",
            ["DataNascimento"] = "data_nascimento", ["Telefone"] = "telefone", ["Convenio"] = "convenio",
            ["ExameId"] = "exame_id", ["MedicoSolicitanteId"] = "medico_solicitante_id",
            ["DataHoraInicio"] = "data_hora_inicio", ["DataHoraFim"] = "data_hora_fim",
            ["Observacoes"] = "observacoes", ["Status"] = "status"
        },
        Selecao: """
            a.*, ag.nome as agenda_nome, e.descricao as exame_descricao,
            ms.nome_completo as medico_solicitante_nome, g.accession_number
            """,
        ColunasBusca: ["a.paciente_nome", "a.convenio", "e.descricao"],
        Alias: "a",
        Juncao: """
            join public.agendas ag on ag.id = a.agenda_id and ag.clinica_id = a.clinica_id
            join public.exames e on e.id = a.exame_id and e.clinica_id = a.clinica_id
            left join public.medicos_solicitantes ms on ms.id = a.medico_solicitante_id and ms.clinica_id = a.clinica_id
            left join public.guias_tiss g on g.agendamento_id = a.id and g.clinica_id = a.clinica_id
            """);

    public Task<IReadOnlyList<AgendamentoDto>> ListarAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.AgendamentosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<AgendamentoDto>(Agendamentos, Usuario, busca));
    }

    public Task<AgendamentoDto?> ObterAsync(Guid id)
    {
        ExigirPermissao(Permissoes.AgendamentosLer);
        return Banco.ExecutarAsync(() => repositorio.ObterAsync<AgendamentoDto>(Agendamentos, id, Usuario));
    }

    public async Task<AgendamentoDto> CriarAsync(CriarAgendamentoDto dto)
    {
        ExigirPermissao(Permissoes.AgendamentosEscrever);
        if (dto.DataNascimento > DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ValidacaoException("Data de nascimento inválida.");

        var inicio = DateTime.SpecifyKind(dto.DataHoraInicio, DateTimeKind.Unspecified);
        return await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var agenda = await Sql.QuerySingleOrDefaultAsync<AgendaBanco>(
                "select id, duracao_minutos from public.agendas where id = @id and clinica_id = @clinicaId and ativa",
                new { id = dto.AgendaId, clinicaId })
                ?? throw new ValidacaoException("Agenda não encontrada ou inativa.");

            var exame = await Sql.QuerySingleOrDefaultAsync<ExameBanco>(
                "select tempo_estimado_minutos from public.exames where id = @id and clinica_id = @clinicaId and ativo",
                new { id = dto.ExameId, clinicaId })
                ?? throw new ValidacaoException("Exame não encontrado ou inativo.");

            var duracao = Math.Max(agenda.DuracaoMinutos, exame.TempoEstimadoMinutos);
            var fim = inicio.AddMinutes(duracao);
            var diaSemana = ((int)inicio.DayOfWeek + 6) % 7;
            var dentroDoHorario = await Sql.ExecuteScalarAsync<bool>(
                """
                select exists (
                  select 1 from public.agendas_horarios
                  where clinica_id = @clinicaId and agenda_id = @agendaId
                    and dia_semana = @diaSemana
                    and hora_inicio <= @inicioHora and hora_fim >= @fimHora
                )
                """,
                new
                {
                    clinicaId, agendaId = dto.AgendaId, diaSemana,
                    inicioHora = TimeOnly.FromDateTime(inicio), fimHora = TimeOnly.FromDateTime(fim)
                });

            if (!dentroDoHorario)
                throw new ConflitoException("O horário informado está fora da configuração da agenda.");

            var parametros = new
            {
                clinicaId, dto.AgendaId, dto.PacienteNome, dto.DataNascimento, dto.Telefone,
                dto.Convenio, dto.ExameId, dto.MedicoSolicitanteId, dto.Observacoes,
                DataHoraInicio = inicio, DataHoraFim = fim,
                CriadoPor = Usuario.AuthUserId
            };
            var id = await Sql.ExecuteScalarAsync<Guid>(
                """
                insert into public.agendamentos
                  (clinica_id, agenda_id, paciente_nome, data_nascimento, telefone, convenio,
                   exame_id, medico_solicitante_id, data_hora_inicio, data_hora_fim, observacoes, criado_por)
                values
                  (@clinicaId, @agendaId, @pacienteNome, @dataNascimento, @telefone, @convenio,
                   @exameId, @medicoSolicitanteId, @dataHoraInicio, @dataHoraFim, @observacoes, @criadoPor)
                returning id
                """, parametros);

            return await repositorio.ObterAsync<AgendamentoDto>(Agendamentos, id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public async Task CancelarAsync(Guid id)
    {
        ExigirPermissao(Permissoes.AgendamentosEscrever);
        await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var linhas = await Sql.ExecuteAsync(
                """
                update public.agendamentos set status = 'cancelado'
                where id = @id and clinica_id = @clinicaId and status in ('pre_agendado', 'confirmado')
                """, new { id, clinicaId });
            if (linhas == 0)
                throw new ConflitoException("Somente agendamentos pendentes ou confirmados podem ser cancelados.");
        });
    }

    private sealed class AgendaBanco
    {
        public int DuracaoMinutos { get; set; }
    }

    private sealed class ExameBanco
    {
        public int TempoEstimadoMinutos { get; set; }
    }
}
