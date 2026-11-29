using AktisMed.Application.Contexto;

namespace AktisMed.Application.Abstractions;

public interface IUsuarioContexto
{
    UsuarioContexto? Atual { get; }
    string ClaimsJson { get; }
    void Definir(UsuarioContexto? usuario, string claimsJson);
}
