using Microsoft.Extensions.Configuration;
using Npgsql;

namespace AktisMed.Infrastructure.Persistencia;

public sealed class ConexaoFactory
{
    private readonly NpgsqlDataSource _dataSource;

    public ConexaoFactory(IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Supabase")
            ?? throw new InvalidOperationException("ConnectionStrings:Supabase não configurada.");

        _dataSource = NpgsqlDataSource.Create(connectionString);
    }

    public NpgsqlDataSource DataSource => _dataSource;
}
