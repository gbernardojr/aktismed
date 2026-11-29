using System.ComponentModel.DataAnnotations;

namespace AktisMed.Application.DTOs;

public class LaudoDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public Guid? GuiaId { get; set; }
    public string? AccessionNumber { get; set; }
    public Guid PacienteId { get; set; }
    public string PacienteNome { get; set; } = string.Empty;
    public Guid ExameId { get; set; }
    public string ExameDescricao { get; set; } = string.Empty;
    public Guid MedicoResponsavelId { get; set; }
    public string MedicoResponsavelNome { get; set; } = string.Empty;
    public Guid? DigitadorColaboradorId { get; set; }
    public string? DigitadorNome { get; set; }
    public Guid? TemplateId { get; set; }
    public string ConteudoHtml { get; set; } = string.Empty;
    public string? Observacoes { get; set; }
    public string Status { get; set; } = "rascunho";
    public DateTime? AssinadoEm { get; set; }
    public string? CertificadoSerial { get; set; }
    public DateTime CriadoEm { get; set; }
}

public class CriarLaudoDto
{
    public Guid? GuiaId { get; set; }
    [Required] public Guid PacienteId { get; set; }
    [Required] public Guid ExameId { get; set; }
    [Required] public Guid MedicoResponsavelId { get; set; }
    public Guid? TemplateId { get; set; }
    [Required] public string ConteudoHtml { get; set; } = string.Empty;
    public string? Observacoes { get; set; }
    public bool EnviarParaAprovacao { get; set; } = true;
}

public class AtualizarLaudoDto
{
    [Required] public string ConteudoHtml { get; set; } = string.Empty;
    public string? Observacoes { get; set; }
    public bool EnviarParaAprovacao { get; set; }
}

public class ConfiguracaoSaaSDto
{
    public decimal ValorMensalPorMedico { get; set; }
    public DateTime AtualizadoEm { get; set; }
}

public class AtualizarConfiguracaoSaaSDto
{
    [Range(0, 9999999999.99)]
    public decimal ValorMensalPorMedico { get; set; }
}

public class FaturaSaaSDto
{
    public Guid Id { get; set; }
    public Guid ClinicaId { get; set; }
    public string ClinicaNome { get; set; } = string.Empty;
    public string Cnpj { get; set; } = string.Empty;
    public DateOnly Competencia { get; set; }
    public string Numero { get; set; } = string.Empty;
    public int QuantidadeMedicos { get; set; }
    public decimal ValorMensalPorMedico { get; set; }
    public decimal Total { get; set; }
    public string Status { get; set; } = "aberta";
    public DateOnly? Vencimento { get; set; }
    public DateTime? PagaEm { get; set; }
    public string? Observacoes { get; set; }
    public DateTime CriadoEm { get; set; }
}

public class GerarFaturasDto
{
    [Required] public DateOnly Competencia { get; set; }
    public Guid? ClinicaId { get; set; }
    public DateOnly? Vencimento { get; set; }
}

public class UsuarioEuDto
{
    public Guid AuthUserId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Tipo { get; set; } = string.Empty;
    public Guid? ClinicaId { get; set; }
    public string? ClinicaNome { get; set; }
    public string? Funcao { get; set; }
    public Guid? MedicoId { get; set; }
    public bool CadastroPendente { get; set; }
    public IReadOnlyList<string> Permissoes { get; set; } = [];
}
