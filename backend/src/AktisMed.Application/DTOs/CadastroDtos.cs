using System.ComponentModel.DataAnnotations;

namespace AktisMed.Application.DTOs;

public class MedicoDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public Guid? UsuarioId { get; set; }
    [Required, MinLength(3)] public string NomeCompleto { get; set; } = string.Empty;
    public string? Cpf { get; set; }
    [EmailAddress] public string? Email { get; set; }
    public string? Telefone { get; set; }
    [Required] public string Crm { get; set; } = string.Empty;
    [Required, StringLength(2)] public string UfConselho { get; set; } = string.Empty;
    [Required] public long ConselhoId { get; set; }
    public long? CboId { get; set; }
    public string? CboCodigo { get; set; }
    public string? CboDescricao { get; set; }
    public string? ConselhoCodigo { get; set; }
    public string? ConselhoDescricao { get; set; }
    public string? Especialidade { get; set; }
    public string? CertificadoIcpBrasilSerial { get; set; }
    public DateOnly? CertificadoIcpBrasilValidade { get; set; }
    public bool AssinaturaDigitalConfigurada { get; set; }
    public bool Ativo { get; set; } = true;
}

public class MedicoSolicitanteDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    [Required, MinLength(3)] public string NomeCompleto { get; set; } = string.Empty;
    [Required] public string Crm { get; set; } = string.Empty;
    [Required, StringLength(2)] public string UfConselho { get; set; } = string.Empty;
    [Required] public long ConselhoId { get; set; }
    public long? CboId { get; set; }
    public string? CboCodigo { get; set; }
    public string? CboDescricao { get; set; }
    public string? ConselhoCodigo { get; set; }
    public string? ConselhoDescricao { get; set; }
    [EmailAddress] public string? Email { get; set; }
    public string? Telefone { get; set; }
    public bool Ativo { get; set; } = true;
}

public class ColaboradorDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public Guid? UsuarioId { get; set; }
    [Required, MinLength(3)] public string NomeCompleto { get; set; } = string.Empty;
    [Required] public string Cpf { get; set; } = string.Empty;
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    [Required] public string Funcao { get; set; } = string.Empty;
    public string? FuncaoDescricao { get; set; }
    public bool Ativo { get; set; } = true;
}

public class EquipamentoDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    [Required, MinLength(2)] public string Nome { get; set; } = string.Empty;
    [Required, StringLength(16)] public string AeTitle { get; set; } = string.Empty;
    [Required] public string Modalidade { get; set; } = string.Empty;
    public string? ModalidadeDescricao { get; set; }
    [Required] public string EnderecoIp { get; set; } = string.Empty;
    [Range(1, 65535)] public int PortaDicom { get; set; } = 104;
    [StringLength(16)] public string? StationName { get; set; }
    public string? Fabricante { get; set; }
    public string? Modelo { get; set; }
    public string? Localizacao { get; set; }
    public bool Ativo { get; set; } = true;
}

public class ExameDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    [Required] public long TissProcedimentoId { get; set; }
    public string TussTabela { get; set; } = "22";
    [Required] public string TussCodigo { get; set; } = string.Empty;
    public string TussDescricao { get; set; } = string.Empty;
    public string TussVersao { get; set; } = "2026";
    [Required, MinLength(3)] public string Descricao { get; set; } = string.Empty;
    [Required] public string Modalidade { get; set; } = string.Empty;
    public string? ModalidadeDescricao { get; set; }
    public string? InstrucoesPreparo { get; set; }
    [Range(1, 1440)] public int TempoEstimadoMinutos { get; set; } = 30;
    [Range(0, 9999999999.99)] public decimal ValorBase { get; set; }
    public bool Ativo { get; set; } = true;
}

public class TemplateLaudoDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    [Required, MinLength(3)] public string Titulo { get; set; } = string.Empty;
    public string? Modalidade { get; set; }
    public Guid? MedicoId { get; set; }
    public string? MedicoNome { get; set; }
    [Required] public string CorpoHtml { get; set; } = string.Empty;
    public string VariaveisJson { get; set; } = "[]";
    public bool Ativo { get; set; } = true;
}
