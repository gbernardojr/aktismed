using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/saas")]
[Authorize]
public sealed class SaaSController(FaturamentoService servico) : ControllerBase
{
    [HttpGet("configuracao")]
    public async Task<IActionResult> Configuracao() => Ok(await servico.ObterConfiguracaoAsync());

    [HttpPut("configuracao")]
    public async Task<IActionResult> AtualizarConfiguracao(AtualizarConfiguracaoSaaSDto dto)
    {
        await servico.AtualizarConfiguracaoAsync(dto);
        return Ok(await servico.ObterConfiguracaoAsync());
    }

    [HttpGet("faturas")]
    public async Task<IActionResult> Faturas() => Ok(await servico.ListarFaturasAsync());

    [HttpPost("faturas/gerar")]
    public async Task<IActionResult> GerarFaturas(GerarFaturasDto dto)
    {
        var quantidade = await servico.GerarFaturasAsync(dto);
        return Ok(new { geradas = quantidade });
    }

    [HttpPost("faturas/{id:guid}/pagar")]
    public async Task<IActionResult> MarcarPaga(Guid id)
    {
        await servico.MarcarPagaAsync(id);
        return NoContent();
    }
}
