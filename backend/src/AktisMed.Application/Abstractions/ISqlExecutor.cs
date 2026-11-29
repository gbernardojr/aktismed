namespace AktisMed.Application.Abstractions;

public interface ISqlExecutor
{
    Task<IReadOnlyList<T>> QueryAsync<T>(string sql, object? parametros = null);
    Task<T?> QuerySingleOrDefaultAsync<T>(string sql, object? parametros = null);
    Task<T> QuerySingleAsync<T>(string sql, object? parametros = null);
    Task<int> ExecuteAsync(string sql, object? parametros = null);
    Task<T?> ExecuteScalarAsync<T>(string sql, object? parametros = null);
}
