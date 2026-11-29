using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/laudos")]
[Authorize]
public sealed class LaudosController(LaudoService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarAsync(busca));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obter(Guid id)
    {
        var laudo = await servico.ObterAsync(id);
        return laudo is null ? NotFound() : Ok(laudo);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(CriarLaudoDto dto)
        => Ok(await servico.CriarAsync(dto));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, AtualizarLaudoDto dto)
        => Ok(await servico.AtualizarAsync(id, dto));

    [HttpPost("{id:guid}/assinar")]
    public async Task<IActionResult> Assinar(Guid id)
        => Ok(await servico.AprovarEAssinarAsync(id));
}
