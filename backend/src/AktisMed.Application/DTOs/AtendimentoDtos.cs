using System.ComponentModel.DataAnnotations;

namespace AktisMed.Application.DTOs;

public class AgendamentoDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public Guid AgendaId { get; set; }
    public string AgendaNome { get; set; } = string.Empty;
    public Guid? PacienteId { get; set; }
    public string PacienteNome { get; set; } = string.Empty;
    public DateOnly DataNascimento { get; set; }
    public string? Telefone { get; set; }
    public string Convenio { get; set; } = string.Empty;
    public Guid ExameId { get; set; }
    public string ExameDescricao { get; set; } = string.Empty;
    public Guid? MedicoSolicitanteId { get; set; }
    public string? MedicoSolicitanteNome { get; set; }
    public DateTime DataHoraInicio { get; set; }
    public DateTime DataHoraFim { get; set; }
    public string? Observacoes { get; set; }
    public string Status { get; set; } = "pre_agendado";
    public string? AccessionNumber { get; set; }
}

public class CriarAgendamentoDto
{
    [Required] public Guid AgendaId { get; set; }
    [Required, MinLength(3)] public string PacienteNome { get; set; } = string.Empty;
    [Required] public DateOnly DataNascimento { get; set; }
    public string? Telefone { get; set; }
    [Required] public string Convenio { get; set; } = string.Empty;
    [Required] public Guid ExameId { get; set; }
    public Guid? MedicoSolicitanteId { get; set; }
    [Required] public DateTime DataHoraInicio { get; set; }
    public string? Observacoes { get; set; }
}

public class CheckInDto
{
    [Required, MinLength(3)] public string NomeCompleto { get; set; } = string.Empty;
    [Required] public DateOnly DataNascimento { get; set; }
    public string? Cpf { get; set; }
    public string? Cns { get; set; }
    [Required] public long SexoId { get; set; }
    public string? NomeMae { get; set; }
    [Required] public string Telefone { get; set; } = string.Empty;
    [EmailAddress] public string? Email { get; set; }
    public string? Cep { get; set; }
    public string? Logradouro { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public string? Municipio { get; set; }
    [StringLength(2)] public string? Uf { get; set; }
    public string? CodigoIbgeMunicipio { get; set; }
    [Required] public string ConvenioNome { get; set; } = string.Empty;
    public string? CarteiraNumero { get; set; }
    public string? Plano { get; set; }
    public DateOnly? Validade { get; set; }
    public string? TitularNome { get; set; }
    public string? TitularCpf { get; set; }
    [Required] public string TipoGuia { get; set; } = "SPS";
    public bool AssinaturaPaciente { get; set; }
}

public class CheckInResultadoDto
{
    public Guid PacienteId { get; set; }
    public Guid GuiaId { get; set; }
    public string NumeroGuia { get; set; } = string.Empty;
    public string AccessionNumber { get; set; } = string.Empty;
    public string TipoGuia { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
}

public class PacienteDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public string NomeCompleto { get; set; } = string.Empty;
    public DateOnly DataNascimento { get; set; }
    public string? Cpf { get; set; }
    public string? Cns { get; set; }
    public long SexoId { get; set; }
    public string? SexoDescricao { get; set; }
    public string? Telefone { get; set; }
    public string? Email { get; set; }
    public string? Municipio { get; set; }
    public string? Uf { get; set; }
    public bool Ativo { get; set; } = true;
}

public class GuiaTissDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public Guid AgendamentoId { get; set; }
    public Guid PacienteId { get; set; }
    public string PacienteNome { get; set; } = string.Empty;
    public string ExameDescricao { get; set; } = string.Empty;
    public string TipoGuia { get; set; } = string.Empty;
    public string NumeroGuia { get; set; } = string.Empty;
    public string AccessionNumber { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string ConteudoJson { get; set; } = "{}";
    public bool AssinaturaPaciente { get; set; }
    public DateTime? AssinadaEm { get; set; }
    public DateTime CriadoEm { get; set; }
}
