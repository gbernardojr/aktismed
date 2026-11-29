using System.ComponentModel.DataAnnotations;

namespace AktisMed.Application.DTOs;

public class ClinicaDto
{
    public Guid Id { get; set; }
    public string RazaoSocial { get; set; } = string.Empty;
    public string NomeFantasia { get; set; } = string.Empty;
    public string Cnpj { get; set; } = string.Empty;
    public string? InscricaoEstadual { get; set; }
    public string? InscricaoMunicipal { get; set; }
    public string? Cnes { get; set; }
    public string? RegistroAns { get; set; }
    public string? Cep { get; set; }
    public string? Logradouro { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public string? Municipio { get; set; }
    public string? Uf { get; set; }
    public string? CodigoIbgeMunicipio { get; set; }
    public string? Telefone { get; set; }
    public string? Email { get; set; }
    public string? Site { get; set; }
    public string? ResponsavelLegalNome { get; set; }
    public string? ResponsavelLegalCpf { get; set; }
    public string? ResponsavelLegalEmail { get; set; }
    public string? ResponsavelLegalTelefone { get; set; }
    public string? ResponsavelTecnicoNome { get; set; }
    public string? ResponsavelTecnicoCpf { get; set; }
    public long? ResponsavelTecnicoConselhoId { get; set; }
    public string? ResponsavelTecnicoConselhoNumero { get; set; }
    public string? ResponsavelTecnicoUf { get; set; }
    public bool Ativa { get; set; } = true;
}

public class RegistrarClinicaDto
{
    [Required(ErrorMessage = "Razão social é obrigatória.")]
    [MinLength(3)]
    public string RazaoSocial { get; set; } = string.Empty;

    [Required(ErrorMessage = "Nome fantasia é obrigatório.")]
    [MinLength(2)]
    public string NomeFantasia { get; set; } = string.Empty;

    [Required(ErrorMessage = "CNPJ é obrigatório.")]
    public string Cnpj { get; set; } = string.Empty;

    [Required(ErrorMessage = "Nome do administrador é obrigatório.")]
    public string AdminNome { get; set; } = string.Empty;

    [Required(ErrorMessage = "CPF do administrador é obrigatório.")]
    public string AdminCpf { get; set; } = string.Empty;

    public string? AdminTelefone { get; set; }
    public string? InscricaoEstadual { get; set; }
    public string? InscricaoMunicipal { get; set; }
    public string? Cnes { get; set; }
    public string? RegistroAns { get; set; }
    public string? Cep { get; set; }
    public string? Logradouro { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public string? Municipio { get; set; }
    public string? Uf { get; set; }
    public string? CodigoIbgeMunicipio { get; set; }
    public string? Telefone { get; set; }
    public string? Email { get; set; }
    public string? Site { get; set; }
    public string? ResponsavelLegalNome { get; set; }
    public string? ResponsavelLegalCpf { get; set; }
    public string? ResponsavelLegalEmail { get; set; }
    public string? ResponsavelLegalTelefone { get; set; }
    public string? ResponsavelTecnicoNome { get; set; }
    public string? ResponsavelTecnicoCpf { get; set; }
    public long? ResponsavelTecnicoConselhoId { get; set; }
    public string? ResponsavelTecnicoConselhoNumero { get; set; }
    public string? ResponsavelTecnicoUf { get; set; }
}
