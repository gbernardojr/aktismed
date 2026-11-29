using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class PacienteService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql,
    IRepositorioCrud repositorio) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    private static readonly TabelaCrud Pacientes = new(
        "public.pacientes", "p.nome_completo",
        new Dictionary<string, string>(),
        Selecao: "p.*, s.descricao as sexo_descricao",
        ColunasBusca: ["p.nome_completo", "p.cpf", "p.cns", "p.telefone"],
        Alias: "p",
        Juncao: "join public.tiss_sexos s on s.id = p.sexo_id");

    public Task<IReadOnlyList<PacienteDto>> ListarAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.PacientesLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<PacienteDto>(Pacientes, Usuario, busca));
    }

    public Task<PacienteDto?> ObterAsync(Guid id)
    {
        ExigirPermissao(Permissoes.PacientesLer);
        return Banco.ExecutarAsync(() => repositorio.ObterAsync<PacienteDto>(Pacientes, id, Usuario));
    }
}
