using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/equipamentos")]
[Authorize]
public sealed class EquipamentosController(CadastrosService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarEquipamentosAsync(busca));

    [HttpPost]
    public async Task<IActionResult> Criar(EquipamentoDto dto)
        => Ok(await servico.SalvarEquipamentoAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, EquipamentoDto dto)
        => Ok(await servico.SalvarEquipamentoAsync(dto, id));
}
