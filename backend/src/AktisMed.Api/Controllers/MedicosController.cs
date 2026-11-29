using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/medicos")]
[Authorize]
public sealed class MedicosController(CadastrosService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarMedicosAsync(busca));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Obter(Guid id)
    {
        var medico = await servico.ObterMedicoAsync(id);
        return medico is null ? NotFound() : Ok(medico);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(MedicoDto dto)
        => Ok(await servico.SalvarMedicoAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, MedicoDto dto)
        => Ok(await servico.SalvarMedicoAsync(dto, id));
}
