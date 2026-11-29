using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/exames")]
[Authorize]
public sealed class ExamesController(CadastrosService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarExamesAsync(busca));

    [HttpPost]
    public async Task<IActionResult> Criar(ExameDto dto)
        => Ok(await servico.SalvarExameAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, ExameDto dto)
        => Ok(await servico.SalvarExameAsync(dto, id));
}
