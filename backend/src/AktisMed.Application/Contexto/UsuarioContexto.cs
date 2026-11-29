using AktisMed.Domain;

namespace AktisMed.Application.Contexto;

public sealed class UsuarioContexto
{
    public required Guid AuthUserId { get; init; }
    public required string Nome { get; init; }
    public required string Email { get; init; }
    public required string Tipo { get; init; }
    public Guid? ClinicaId { get; init; }
    public Guid? ClinicaSelecionadaId { get; init; }
    public string? Funcao { get; init; }
    public Guid? MedicoId { get; init; }
    public string? NomeClinica { get; init; }
    public bool CadastroPendente { get; init; }

    public bool SuperAdmin => Tipo == "super_admin";
    public IReadOnlyList<string> Permissoes { get; init; } = [];

    public bool TemPermissao(string permissao)
        => Permissoes.Contains(permissao, StringComparer.Ordinal);

    public Guid ObterClinicaIdParaEscrita()
    {
        if (SuperAdmin && ClinicaSelecionadaId.HasValue)
            return ClinicaSelecionadaId.Value;

        if (!SuperAdmin && ClinicaId.HasValue)
            return ClinicaId.Value;

        throw new Excecoes.ValidacaoException(
            "Selecione uma clínica antes de executar esta operação.");
    }

    public static UsuarioContexto Criar(
        Guid authUserId,
        string nome,
        string email,
        string tipo,
        Guid? clinicaId,
        Guid? clinicaSelecionadaId,
        string? funcao,
        Guid? medicoId,
        string? nomeClinica,
        bool cadastroPendente = false)
    {
        var contexto = new UsuarioContexto
        {
            AuthUserId = authUserId,
            Nome = nome,
            Email = email,
            Tipo = tipo,
            ClinicaId = clinicaId,
            ClinicaSelecionadaId = clinicaSelecionadaId,
            Funcao = funcao,
            MedicoId = medicoId,
            NomeClinica = nomeClinica,
            CadastroPendente = cadastroPendente,
            Permissoes = PoliticaAcesso.ObterPermissoes(tipo, funcao)
        };

        return contexto;
    }
}
