using AktisMed.Application.Abstractions;
using AktisMed.Application.Contexto;

namespace AktisMed.Infrastructure.Seguranca;

public sealed class UsuarioContextoService : IUsuarioContexto
{
    public UsuarioContexto? Atual { get; private set; }
    public string ClaimsJson { get; private set; } = "{}";

    public void Definir(UsuarioContexto? usuario, string claimsJson)
    {
        Atual = usuario;
        ClaimsJson = claimsJson;
    }
}
