namespace AktisMed.Domain;

public static class RegraLaudo
{
    public static bool PodeAssinar(string statusAtual, string conteudo)
        => statusAtual is "rascunho" or "pendente_aprovacao"
            && !string.IsNullOrWhiteSpace(conteudo);

    public static bool PodeEditar(string statusAtual)
        => statusAtual is "rascunho" or "pendente_aprovacao";
}
