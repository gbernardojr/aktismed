using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/clinicas")]
[Authorize]
public sealed class ClinicasController(ClinicaService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarAsync(busca));

    [HttpGet("atual")]
    public async Task<IActionResult> Atual()
    {
        var clinica = await servico.ObterAtualAsync();
        return clinica is null ? NotFound() : Ok(clinica);
    }

    [HttpPut("atual")]
    public async Task<IActionResult> Atualizar(ClinicaDto dto)
        => Ok(await servico.AtualizarAsync(dto));
}
