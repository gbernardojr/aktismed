using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/colaboradores")]
[Authorize]
public sealed class ColaboradoresController(CadastrosService servico) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? busca)
        => Ok(await servico.ListarColaboradoresAsync(busca));

    [HttpPost]
    public async Task<IActionResult> Criar(ColaboradorDto dto)
        => Ok(await servico.SalvarColaboradorAsync(dto, null));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, ColaboradorDto dto)
        => Ok(await servico.SalvarColaboradorAsync(dto, id));
}
