using AktisMed.Application.DTOs;
using AktisMed.Application.Servicos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AktisMed.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Authorize]
public sealed class AuthController(ClinicaService servico) : ControllerBase
{
    [HttpGet("eu")]
    public ActionResult<UsuarioEuDto> Eu() => Ok(servico.ObterEu());

    [HttpPost("registrar-clinica")]
    public async Task<IActionResult> RegistrarClinica(RegistrarClinicaDto dto)
    {
        var id = await servico.RegistrarAsync(dto);
        return Ok(new { id });
    }
}
