using System.Text.Json;
using Microsoft.AspNetCore.Http;
using AktisMed.Application.Contexto;
using AktisMed.Infrastructure.Persistencia;
using Dapper;

namespace AktisMed.Infrastructure.Seguranca;

public sealed class RequestContextMiddleware(
    RequestDelegate next,
    ConexaoFactory conexaoFactory)
{
    public async Task InvokeAsync(
        HttpContext context,
        Application.Abstractions.IUsuarioContexto usuarioContexto)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var sub = context.User.FindFirst("sub")?.Value;
            if (Guid.TryParse(sub, out var authUserId))
            {
                var email = context.User.FindFirst("email")?.Value ?? string.Empty;
                var role = context.User.FindFirst("role")?.Value ?? "authenticated";
                var claims = JsonSerializer.Serialize(new Dictionary<string, string>
                {
                    ["sub"] = authUserId.ToString(),
                    ["role"] = role,
                    ["email"] = email
                });

                await using var connection = await conexaoFactory.DataSource.OpenConnectionAsync();
                await using var transaction = await connection.BeginTransactionAsync();
                await connection.ExecuteAsync(
                    "select set_config('request.jwt.claims', @claims, true)",
                    new { claims }, transaction);

                var usuario = await connection.QuerySingleOrDefaultAsync<UsuarioBanco>(
                    """
                    select u.auth_user_id as AuthUserId,
                           u.nome as Nome,
                           u.email as Email,
                           u.tipo::text as Tipo,
                           u.clinica_id as ClinicaId,
                           c.nome_fantasia as NomeClinica,
                           col.funcao as Funcao,
                           m.id as MedicoId
                    from public.usuarios u
                    left join public.clinicas c on c.id = u.clinica_id
                    left join public.colaboradores col
                      on col.usuario_id = u.auth_user_id
                     and col.clinica_id = u.clinica_id
                     and col.ativo
                    left join public.medicos m
                      on m.usuario_id = u.auth_user_id
                     and m.clinica_id = u.clinica_id
                     and m.ativo
                    where u.auth_user_id = @authUserId and u.ativo
                    """,
                    new { authUserId }, transaction);

                Guid? clinicaSelecionada = null;
                if (usuario?.Tipo == "super_admin"
                    && Guid.TryParse(context.Request.Headers["X-Clinica-Id"], out var selecionada))
                    clinicaSelecionada = selecionada;

                usuarioContexto.Definir(
                    usuario is null
                        ? UsuarioContexto.Criar(
                            authUserId, email.Split('@')[0], email, string.Empty,
                            null, null, null, null, null, true)
                        : UsuarioContexto.Criar(
                            usuario.AuthUserId, usuario.Nome, usuario.Email, usuario.Tipo,
                            usuario.ClinicaId, clinicaSelecionada, usuario.Funcao,
                            usuario.MedicoId, usuario.NomeClinica),
                    claims);

                await transaction.CommitAsync();
            }
        }

        await next(context);
    }

    private sealed class UsuarioBanco
    {
        public Guid AuthUserId { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Tipo { get; set; } = string.Empty;
        public Guid? ClinicaId { get; set; }
        public string? NomeClinica { get; set; }
        public string? Funcao { get; set; }
        public Guid? MedicoId { get; set; }
    }
}
