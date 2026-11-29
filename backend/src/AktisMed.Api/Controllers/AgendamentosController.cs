using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/agendamentos")]
[Authorize]
public sealed class AgendamentosController(AgendamentoService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarAsync(busca));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obter(Guid id)
    {
        var agendamento = await servico.ObterAsync(id);
        return agendamento is null ? NotFound() : Ok(agendamento);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(CriarAgendamentoDto dto)
        => Ok(await servico.CriarAsync(dto));

    [HttpPost("{id:guid}/cancelar")]
    public async Task<IActionResult> Cancelar(Guid id)
    {
        await servico.CancelarAsync(id);
        return NoContent();
    }
}
