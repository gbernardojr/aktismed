using System.Data.Common;
using AktisMed.Application.Abstractions;
using Dapper;
using Npgsql;

namespace AktisMed.Infrastructure.Persistencia;

public sealed class UnitOfWork(
    ConexaoFactory conexaoFactory,
    IUsuarioContexto usuarioContexto) : IUnitOfWork, IDisposable
{
    private readonly SemaphoreSlim _semaforo = new(1, 1);
    private NpgsqlConnection? _connection;
    private NpgsqlTransaction? _transaction;

    public DbConnection Connection => _connection
        ?? throw new InvalidOperationException("Uma transação deve ser iniciada antes do acesso ao banco.");

    public DbTransaction? Transaction => _transaction;

    public async Task ExecutarAsync(Func<Task> operacao)
    {
        await ExecutarAsync(async () =>
        {
            await operacao();
            return true;
        });
    }

    public async Task<T> ExecutarAsync<T>(Func<Task<T>> operacao)
    {
        await _semaforo.WaitAsync();
        try
        {
            if (_connection is not null)
                return await operacao();

            _connection = await conexaoFactory.DataSource.OpenConnectionAsync();
            _transaction = await _connection.BeginTransactionAsync();
            await _connection.ExecuteAsync(
                "select set_config('request.jwt.claims', @claims, true)",
                new { claims = usuarioContexto.ClaimsJson });

            try
            {
                var resultado = await operacao();
                await _transaction.CommitAsync();
                return resultado;
            }
            catch
            {
                await _transaction.RollbackAsync();
                throw;
            }
        }
        finally
        {
            if (_transaction is not null)
                await _transaction.DisposeAsync();
            if (_connection is not null)
                await _connection.DisposeAsync();

            _transaction = null;
            _connection = null;
            _semaforo.Release();
        }
    }

    public void Dispose() => _semaforo.Dispose();
}
