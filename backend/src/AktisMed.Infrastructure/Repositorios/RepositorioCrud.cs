using System.Reflection;
using System.Text.Json;
using AktisMed.Application.Abstractions;
using AktisMed.Application.Contexto;
using AktisMed.Application.Excecoes;
using Dapper;

namespace AktisMed.Infrastructure.Repositorios;

public sealed class RepositorioCrud(IUnitOfWork unitOfWork) : IRepositorioCrud
{
    static RepositorioCrud()
    {
        DefaultTypeMap.MatchNamesWithUnderscores = true;
    }

    public async Task<IReadOnlyList<T>> ListarAsync<T>(
        TabelaCrud tabela,
        UsuarioContexto usuario,
        string? busca = null,
        int limite = 200)
    {
        var origem = string.IsNullOrWhiteSpace(tabela.Alias) ? tabela.Nome : $"{tabela.Nome} {tabela.Alias}";
        var qualificador = string.IsNullOrWhiteSpace(tabela.Alias) ? tabela.Nome : tabela.Alias;
        var sql = $"select {tabela.Selecao ?? "*"} from {origem} {tabela.Juncao}";
        var parametros = new DynamicParameters();
        var filtros = new List<string>();

        if (tabela.PossuiClinicaId && !usuario.SuperAdmin)
        {
            if (!usuario.ClinicaId.HasValue)
                throw new AcessoNegadoException("Usuário sem clínica vinculada.");

            filtros.Add($"{qualificador}.clinica_id = @clinicaId");
            parametros.Add("clinicaId", usuario.ClinicaId.Value);
        }
        else if (tabela.PossuiClinicaId && usuario.ClinicaSelecionadaId.HasValue)
        {
            filtros.Add($"{qualificador}.clinica_id = @clinicaId");
            parametros.Add("clinicaId", usuario.ClinicaSelecionadaId.Value);
        }

        if (!string.IsNullOrWhiteSpace(busca) && tabela.ColunasBusca?.Count > 0)
        {
            var colunas = tabela.ColunasBusca
                .Select(coluna => $"lower(cast({coluna} as text)) like @busca")
                .ToArray();
            filtros.Add($"({string.Join(" or ", colunas)})");
            parametros.Add("busca", $"%{busca.Trim().ToLowerInvariant()}%");
        }

        if (filtros.Count > 0)
            sql += " where " + string.Join(" and ", filtros);

        sql += $" order by {tabela.Ordem} limit @limite";
        parametros.Add("limite", Math.Clamp(limite, 1, 500));

        var resultado = await unitOfWork.Connection.QueryAsync<T>(sql, parametros, unitOfWork.Transaction);
        return resultado.ToList();
    }

    public async Task<T?> ObterAsync<T>(TabelaCrud tabela, Guid id, UsuarioContexto usuario)
    {
        var origem = string.IsNullOrWhiteSpace(tabela.Alias) ? tabela.Nome : $"{tabela.Nome} {tabela.Alias}";
        var qualificador = string.IsNullOrWhiteSpace(tabela.Alias) ? tabela.Nome : tabela.Alias;
        var sql = $"select {tabela.Selecao ?? "*"} from {origem} {tabela.Juncao} where {qualificador}.id = @id";
        var parametros = new DynamicParameters();
        parametros.Add("id", id);

        if (tabela.PossuiClinicaId && !usuario.SuperAdmin)
        {
            if (!usuario.ClinicaId.HasValue)
                throw new AcessoNegadoException("Usuário sem clínica vinculada.");

            sql += $" and {qualificador}.clinica_id = @clinicaId";
            parametros.Add("clinicaId", usuario.ClinicaId.Value);
        }
        else if (tabela.PossuiClinicaId && usuario.ClinicaSelecionadaId.HasValue)
        {
            sql += $" and {qualificador}.clinica_id = @clinicaId";
            parametros.Add("clinicaId", usuario.ClinicaSelecionadaId.Value);
        }

        return await unitOfWork.Connection.QuerySingleOrDefaultAsync<T>(
            sql, parametros, unitOfWork.Transaction);
    }

    public async Task<Guid> CriarAsync<T>(TabelaCrud tabela, T dto, UsuarioContexto usuario)
    {
        var (colunas, parametros) = MontarParametros(tabela, dto);
        if (tabela.PossuiClinicaId)
        {
            colunas.Insert(0, "clinica_id");
            parametros.Add("clinica_id", usuario.ObterClinicaIdParaEscrita());
        }

        var sql = $"insert into {tabela.Nome} ({string.Join(", ", colunas)}) " +
                  $"values ({string.Join(", ", colunas.Select(coluna => "@" + coluna))}) returning id";

        return await unitOfWork.Connection.ExecuteScalarAsync<Guid>(
            sql, parametros, unitOfWork.Transaction);
    }

    public async Task AtualizarAsync<T>(TabelaCrud tabela, Guid id, T dto, UsuarioContexto usuario)
    {
        var qualificador = string.IsNullOrWhiteSpace(tabela.Alias) ? tabela.Nome : tabela.Alias;
        var (colunas, parametros) = MontarParametros(tabela, dto);
        if (colunas.Count == 0)
            throw new ValidacaoException("Nenhum campo editável foi informado.");

        var sql = $"update {tabela.Nome} set " +
                  string.Join(", ", colunas.Select(coluna => $"{coluna} = @{coluna}")) +
                  " where id = @id";
        parametros.Add("id", id);

        if (tabela.PossuiClinicaId && !usuario.SuperAdmin)
        {
            if (!usuario.ClinicaId.HasValue)
                throw new AcessoNegadoException("Usuário sem clínica vinculada.");

            sql += $" and {qualificador}.clinica_id = @clinicaId";
            parametros.Add("clinicaId", usuario.ClinicaId.Value);
        }
        else if (tabela.PossuiClinicaId && usuario.ClinicaSelecionadaId.HasValue)
        {
            sql += $" and {qualificador}.clinica_id = @clinicaId";
            parametros.Add("clinicaId", usuario.ClinicaSelecionadaId.Value);
        }

        var linhas = await unitOfWork.Connection.ExecuteAsync(sql, parametros, unitOfWork.Transaction);
        if (linhas == 0)
            throw new NaoEncontradoException();
    }

    private static (List<string>, DynamicParameters) MontarParametros<T>(TabelaCrud tabela, T dto)
    {
        var colunas = new List<string>();
        var parametros = new DynamicParameters();
        var tipo = typeof(T);

        foreach (var (propriedade, coluna) in tabela.Colunas)
        {
            var info = tipo.GetProperty(propriedade, BindingFlags.Public | BindingFlags.Instance)
                ?? throw new InvalidOperationException($"Propriedade {propriedade} não encontrada em {tipo.Name}.");
            colunas.Add(coluna);
            var valor = info.GetValue(dto);
            if (coluna == "variaveis" && valor is string json)
                valor = JsonDocument.Parse(json);
            parametros.Add(coluna, valor);
        }

        return (colunas, parametros);
    }
}
