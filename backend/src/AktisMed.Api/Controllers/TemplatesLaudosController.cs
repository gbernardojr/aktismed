using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/templates-laudos")]
[Authorize]
public sealed class TemplatesLaudosController(CadastrosService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarTemplatesAsync(busca));

    [HttpPost]
    public async Task<IActionResult> Criar(TemplateLaudoDto dto)
        => Ok(await servico.SalvarTemplateAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, TemplateLaudoDto dto)
        => Ok(await servico.SalvarTemplateAsync(dto, id));
}
