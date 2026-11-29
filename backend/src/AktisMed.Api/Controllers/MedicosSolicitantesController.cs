using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/medicos-solicitantes")]
[Authorize]
public sealed class MedicosSolicitantesController(CadastrosService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarSolicitantesAsync(busca));

    [HttpPost]
    public async Task<IActionResult> Criar(MedicoSolicitanteDto dto)
        => Ok(await servico.SalvarSolicitanteAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, MedicoSolicitanteDto dto)
        => Ok(await servico.SalvarSolicitanteAsync(dto, id));
}
