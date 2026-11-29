using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class AgendaService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql,
    IRepositorioCrud repositorio) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    private static readonly TabelaCrud Agendas = new(
        "public.agendas", "a.nome",
        new Dictionary<string, string>
        {
            ["Nome"] = "nome", ["MedicoId"] = "medico_id", ["EquipamentoId"] = "equipamento_id",
            ["Modalidade"] = "modalidade", ["DuracaoMinutos"] = "duracao_minutos",
            ["IntervaloMinutos"] = "intervalo_minutos", ["TempoEncaixeMinutos"] = "tempo_encaixe_minutos",
            ["Ativa"] = "ativa"
        },
        Selecao: "a.*, m.nome_completo as medico_nome, e.nome as equipamento_nome",
        ColunasBusca: ["a.nome", "a.modalidade"],
        Alias: "a",
        Juncao: "left join public.medicos m on m.id = a.medico_id and m.clinica_id = a.clinica_id left join public.equipamentos e on e.id = a.equipamento_id and e.clinica_id = a.clinica_id");

    public async Task<IReadOnlyList<AgendaDto>> ListarAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.AgendasLer);
        return await Banco.ExecutarAsync(async () =>
        {
            var agendas = (await repositorio.ListarAsync<AgendaDto>(Agendas, Usuario, busca)).ToList();
            if (agendas.Count == 0)
                return (IReadOnlyList<AgendaDto>)agendas;

            var clinicaId = Usuario.SuperAdmin ? Usuario.ClinicaSelecionadaId : Usuario.ClinicaId;
            var horarios = await Sql.QueryAsync<AgendaHorarioDto>(
                """
                select * from public.agendas_horarios
                where clinica_id = @clinicaId
                order by dia_semana, hora_inicio
                """,
                new { clinicaId });
            var porAgenda = horarios.GroupBy(horario => horario.AgendaId)
                .ToDictionary(grupo => grupo.Key, grupo => grupo.ToList());
            foreach (var agenda in agendas)
                agenda.Horarios = porAgenda.GetValueOrDefault(agenda.Id, []);

            return (IReadOnlyList<AgendaDto>)agendas;
        });
    }

    public async Task<AgendaDto?> ObterAsync(Guid id)
    {
        ExigirPermissao(Permissoes.AgendasLer);
        return await Banco.ExecutarAsync(async () =>
        {
            var agenda = await repositorio.ObterAsync<AgendaDto>(Agendas, id, Usuario);
            if (agenda is null)
                return null;

            agenda.Horarios = (await Sql.QueryAsync<AgendaHorarioDto>(
                "select * from public.agendas_horarios where agenda_id = @id order by dia_semana, hora_inicio",
                new { id })).ToList();
            return agenda;
        });
    }

    public async Task<AgendaDto> SalvarAsync(AgendaDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.AgendasEscrever);
        if (dto.MedicoId is null && dto.EquipamentoId is null && string.IsNullOrWhiteSpace(dto.Modalidade))
            throw new ValidacaoException("Vincule um médico, equipamento ou modalidade à agenda.");
        if (dto.Horarios.Count == 0)
            throw new ValidacaoException("Configure ao menos um horário de atendimento.");
        if (dto.Horarios.Any(horario => horario.HoraFim <= horario.HoraInicio))
            throw new ValidacaoException("O horário final deve ser maior que o horário inicial.");

        return await Banco.ExecutarAsync(async () =>
        {
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Agendas, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Agendas, dto, Usuario);
            }

            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            await Sql.ExecuteAsync(
                "delete from public.agendas_horarios where clinica_id = @clinicaId and agenda_id = @agendaId",
                new { clinicaId, agendaId = dto.Id });

            foreach (var horario in dto.Horarios)
            {
                await Sql.ExecuteAsync(
                    """
                    insert into public.agendas_horarios
                      (clinica_id, agenda_id, dia_semana, hora_inicio, hora_fim)
                    values (@clinicaId, @agendaId, @diaSemana, @horaInicio, @horaFim)
                    """,
                    new
                    {
                        clinicaId, agendaId = dto.Id, horario.DiaSemana,
                        horario.HoraInicio, horario.HoraFim
                    });
            }

            return await repositorio.ObterAsync<AgendaDto>(Agendas, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }
}
