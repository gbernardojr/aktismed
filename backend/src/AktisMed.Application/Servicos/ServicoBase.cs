using AktisMed.Application.Abstractions;
using AktisMed.Application.Contexto;
using AktisMed.Application.Excecoes;

namespace AktisMed.Application.Servicos;

public abstract class ServicoBase(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql)
{
    protected UsuarioContexto Usuario => usuarioContexto.Atual
        ?? throw new AcessoNegadoException("Usuário não autenticado.");

    protected IUnitOfWork Banco => unitOfWork;
    protected ISqlExecutor Sql => sql;

    protected void ExigirPermissao(string permissao)
    {
        if (!Usuario.TemPermissao(permissao))
            throw new AcessoNegadoException();
    }
}
