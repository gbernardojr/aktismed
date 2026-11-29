using AktisMed.Application.Abstractions;
using Dapper;

namespace AktisMed.Infrastructure.Persistencia;

public sealed class SqlExecutor(IUnitOfWork unitOfWork) : ISqlExecutor
{
    public async Task<IReadOnlyList<T>> QueryAsync<T>(string sql, object? parametros = null)
        => (await unitOfWork.Connection.QueryAsync<T>(sql, parametros, unitOfWork.Transaction)).ToList();

    public Task<T?> QuerySingleOrDefaultAsync<T>(string sql, object? parametros = null)
        => unitOfWork.Connection.QuerySingleOrDefaultAsync<T>(sql, parametros, unitOfWork.Transaction);

    public Task<T> QuerySingleAsync<T>(string sql, object? parametros = null)
        => unitOfWork.Connection.QuerySingleAsync<T>(sql, parametros, unitOfWork.Transaction);

    public Task<int> ExecuteAsync(string sql, object? parametros = null)
        => unitOfWork.Connection.ExecuteAsync(sql, parametros, unitOfWork.Transaction);

    public Task<T?> ExecuteScalarAsync<T>(string sql, object? parametros = null)
        => unitOfWork.Connection.ExecuteScalarAsync<T>(sql, parametros, unitOfWork.Transaction);
}
