namespace AktisMed.Application.Excecoes;

public class ValidacaoException(string mensagem) : Exception(mensagem);

public class AcessoNegadoException(string mensagem = "Você não possui permissão para esta operação.")
    : Exception(mensagem);

public class NaoEncontradoException(string mensagem = "Registro não encontrado.")
    : Exception(mensagem);

public class ConflitoException(string mensagem) : Exception(mensagem);
