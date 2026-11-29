using AktisMed.Application.Excecoes;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace AktisMed.Api.Middleware;

public sealed class TratamentoExcecoesMiddleware(
    RequestDelegate next,
    ILogger<TratamentoExcecoesMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception excecao)
        {
            var (status, titulo, detalhe) = excecao switch
            {
                ValidacaoException validacao => (400, "Dados inválidos", validacao.Message),
                AcessoNegadoException acesso => (403, "Acesso negado", acesso.Message),
                NaoEncontradoException naoEncontrado => (404, "Não encontrado", naoEncontrado.Message),
                ConflitoException conflito => (409, "Conflito de negócio", conflito.Message),
                PostgresException postgres when postgres.SqlState == "23P01" =>
                    (409, "Horário indisponível", "Já existe um agendamento para este horário."),
                PostgresException postgres when postgres.SqlState == "23505" =>
                    (409, "Registro duplicado", "Já existe um registro com os dados informados."),
                PostgresException postgres when postgres.SqlState == "23503" =>
                    (400, "Vínculo inválido", "Um dos registros vinculados não existe ou pertence a outra clínica."),
                PostgresException postgres when postgres.SqlState == "P0002" =>
                    (404, "Não encontrado", "Registro não encontrado."),
                _ => (500, "Erro interno", "Ocorreu um erro inesperado. Tente novamente.")
            };

            if (status == 500)
                logger.LogError(excecao, "Erro não tratrado na requisição {Caminho}", context.Request.Path);

            context.Response.StatusCode = status;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new ProblemDetails
            {
                Status = status,
                Title = titulo,
                Detail = detalhe,
                Instance = context.Request.Path,
                Extensions = { ["traceId"] = context.TraceIdentifier }
            });
        }
    }
}
