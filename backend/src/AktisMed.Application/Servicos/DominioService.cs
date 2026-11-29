using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class DominioService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    public Task<IReadOnlyList<DominioItemDto>> ListarModalidadesAsync()
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(async () =>
            (IReadOnlyList<DominioItemDto>)(await Sql.QueryAsync<DominioItemDto>(
                "select codigo as valor, descricao from public.dominio_modalidades where ativo order by descricao")).ToList());
    }

    public Task<IReadOnlyList<DominioItemDto>> ListarFuncoesAsync()
    {
        ExigirPermissao(Permissoes.UsuariosLer);
        return Banco.ExecutarAsync(async () =>
            (IReadOnlyList<DominioItemDto>)(await Sql.QueryAsync<DominioItemDto>(
                "select codigo as valor, descricao from public.dominio_funcoes where ativo order by descricao")).ToList());
    }

    public Task<IReadOnlyList<OpcaoIdDto>> ListarConselhosAsync()
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(async () =>
            (IReadOnlyList<OpcaoIdDto>)(await Sql.QueryAsync<OpcaoIdDto>(
                "select id, codigo, descricao from public.tiss_conselhos where ativo order by descricao")).ToList());
    }

    public Task<IReadOnlyList<OpcaoIdDto>> ListarSexosAsync()
    {
        ExigirPermissao(Permissoes.PacientesLer);
        return Banco.ExecutarAsync(async () =>
            (IReadOnlyList<OpcaoIdDto>)(await Sql.QueryAsync<OpcaoIdDto>(
                "select id, codigo, descricao from public.tiss_sexos where ativo order by id")).ToList());
    }

    public Task<IReadOnlyList<OpcaoIdDto>> ListarCbosAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.SuperAdmin ? Usuario.ClinicaSelecionadaId : Usuario.ClinicaId;
            var resultado = await Sql.QueryAsync<OpcaoIdDto>(
                """
                select id, codigo, descricao
                from public.tiss_cbos
                where ativo and (clinica_id is null or clinica_id = @clinicaId)
                  and (@busca is null or lower(descricao) like @busca or codigo like @busca)
                order by descricao
                limit 500
                """,
                new { clinicaId, busca = string.IsNullOrWhiteSpace(busca) ? null : $"%{busca}%" });
            return (IReadOnlyList<OpcaoIdDto>)resultado.ToList();
        });
    }

    public Task<IReadOnlyList<OpcaoIdDto>> ListarTussAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.SuperAdmin ? Usuario.ClinicaSelecionadaId : Usuario.ClinicaId;
            var resultado = await Sql.QueryAsync<OpcaoIdDto>(
                """
                select id, codigo, descricao
                from public.tiss_procedimentos
                where ativo and (clinica_id is null or clinica_id = @clinicaId)
                  and (@busca is null or lower(descricao) like @busca or codigo like @busca)
                order by descricao
                limit 500
                """,
                new { clinicaId, busca = string.IsNullOrWhiteSpace(busca) ? null : $"%{busca}%" });
            return (IReadOnlyList<OpcaoIdDto>)resultado.ToList();
        });
    }
}
