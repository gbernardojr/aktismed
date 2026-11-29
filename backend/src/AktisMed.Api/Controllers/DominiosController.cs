using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/dominios")]
[Authorize]
public sealed class DominiosController(DominioService servico) : ControllerBase
{
    [HttpGet("modalidades")]
    public async Task<IActionResult> Modalidades() => Ok(await servico.ListarModalidadesAsync());

    [HttpGet("funcoes")]
    public async Task<IActionResult> Funcoes() => Ok(await servico.ListarFuncoesAsync());

    [HttpGet("conselhos")]
    public async Task<IActionResult> Conselhos() => Ok(await servico.ListarConselhosAsync());

    [HttpGet("sexos")]
    public async Task<IActionResult> Sexos() => Ok(await servico.ListarSexosAsync());

    [HttpGet("cbos")]
    public async Task<IActionResult> Cbos([FromQuery] string? busca)
        => Ok(await servico.ListarCbosAsync(busca));

    [HttpGet("tuss")]
    public async Task<IActionResult> Tuss([FromQuery] string? busca)
        => Ok(await servico.ListarTussAsync(busca));
}
