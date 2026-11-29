using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/agendas")]
[Authorize]
public sealed class AgendasController(AgendaService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarAsync(busca));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obter(Guid id)
    {
        var agenda = await servico.ObterAsync(id);
        return agenda is null ? NotFound() : Ok(agenda);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(AgendaDto dto)
        => Ok(await servico.SalvarAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, AgendaDto dto)
        => Ok(await servico.SalvarAsync(dto, id));
}
