using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public sealed class AtendimentoController(AtendimentoService servico) : ControllerBase
{
    [HttpPost("check-in/{agendamentoId:guid}")]
    public async Task<IActionResult> CheckIn(Guid agendamentoId, CheckInDto dto)
        => Ok(await servico.RealizarCheckInAsync(agendamentoId, dto));

    [HttpGet("guias")]
    public async Task<IActionResult> ListarGuias([FromQuery] string? busca)
        => Ok(await servico.ListarGuiasAsync(busca));

    [HttpGet("guias/{id:guid}")]
    public async Task<IActionResult> ObterGuia(Guid id)
    {
        var guia = await servico.ObterGuiaAsync(id);
        return guia is null ? NotFound() : Ok(guia);
    }

    [HttpPost("guias/{id:guid}/assinatura")]
    public async Task<IActionResult> AssinarGuia(Guid id)
    {
        await servico.AssinarGuiaAsync(id);
        return NoContent();
    }
}
