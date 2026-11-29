using AktisMed.Application.Abstractions;
using AktisMed.Application.Servicos;
using AktisMed.Infrastructure.Persistencia;
using AktisMed.Infrastructure.Repositorios;
using AktisMed.Infrastructure.Seguranca;

namespace AktisMed.Api.Configuracao;

public static class InjecaoDependencias
{
    public static IServiceCollection AdicionarAktisMed(this IServiceCollection services)
    {
        services.AddSingleton<ConexaoFactory>();
        services.AddScoped<IUsuarioContexto, UsuarioContextoService>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<ISqlExecutor, SqlExecutor>();
        services.AddScoped<IRepositorioCrud, RepositorioCrud>();
        services.AddScoped<ClinicaService>();
        services.AddScoped<CadastrosService>();
        services.AddScoped<DominioService>();
        services.AddScoped<AgendaService>();
        services.AddScoped<AgendamentoService>();
        services.AddScoped<AtendimentoService>();
        services.AddScoped<PacienteService>();
        services.AddScoped<LaudoService>();
        services.AddScoped<FaturamentoService>();
        return services;
    }
}
