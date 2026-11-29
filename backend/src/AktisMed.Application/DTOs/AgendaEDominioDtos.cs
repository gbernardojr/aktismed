using System.ComponentModel.DataAnnotations;

namespace AktisMed.Application.DTOs;

public class AgendaDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    [Required, MinLength(2)] public string Nome { get; set; } = string.Empty;
    public Guid? MedicoId { get; set; }
    public string? MedicoNome { get; set; }
    public Guid? EquipamentoId { get; set; }
    public string? EquipamentoNome { get; set; }
    public string? Modalidade { get; set; }
    [Range(5, 480)] public int DuracaoMinutos { get; set; } = 30;
    [Range(0, 240)] public int IntervaloMinutos { get; set; }
    [Range(0, 240)] public int TempoEncaixeMinutos { get; set; } = 15;
    public bool Ativa { get; set; } = true;
    public List<AgendaHorarioDto> Horarios { get; set; } = [];
}

public class AgendaHorarioDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public Guid AgendaId { get; set; }
    [Range(0, 6)] public short DiaSemana { get; set; }
    public TimeOnly HoraInicio { get; set; }
    public TimeOnly HoraFim { get; set; }
}

public class DominioItemDto
{
    public string Valor { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public string? Codigo { get; set; }
}

public class OpcaoIdDto
{
    public long Id { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
}
