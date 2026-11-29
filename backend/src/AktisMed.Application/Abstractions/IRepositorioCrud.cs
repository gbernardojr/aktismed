using AktisMed.Application.Contexto;

namespace AktisMed.Application.Abstractions;

public sealed record TabelaCrud(
    string Nome,
    string Ordem,
    IReadOnlyDictionary<string, string> Colunas,
    bool PossuiClinicaId = true,
    string? Selecao = null,
    IReadOnlyList<string>? ColunasBusca = null,
    string? Alias = null,
    string? Juncao = null);

public interface IRepositorioCrud
{
    Task<IReadOnlyList<T>> ListarAsync<T>(
        TabelaCrud tabela,
        UsuarioContexto usuario,
        string? busca = null,
        int limite = 200);

    Task<T?> ObterAsync<T>(TabelaCrud tabela, Guid id, UsuarioContexto usuario);

    Task<Guid> CriarAsync<T>(TabelaCrud tabela, T dto, UsuarioContexto usuario);

    Task AtualizarAsync<T>(TabelaCrud tabela, Guid id, T dto, UsuarioContexto usuario);
}
