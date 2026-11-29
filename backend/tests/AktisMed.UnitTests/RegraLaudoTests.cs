using AktisMed.Domain;

namespace AktisMed.UnitTests;

public sealed class RegraLaudoTests
{
    [Theory]
    [InlineData("rascunho", true)]
    [InlineData("pendente_aprovacao", true)]
    [InlineData("assinado", false)]
    [InlineData("cancelado", false)]
    public void PodeEditarSomenteLaudosNaoFinalizados(string status, bool esperado)
        => Assert.Equal(esperado, RegraLaudo.PodeEditar(status));

    [Theory]
    [InlineData("rascunho", "<p>Resultado</p>", true)]
    [InlineData("pendente_aprovacao", "<p>Resultado</p>", true)]
    [InlineData("rascunho", "   ", false)]
    [InlineData("assinado", "<p>Resultado</p>", false)]
    [InlineData("cancelado", "<p>Resultado</p>", false)]
    public void PodeAssinarLaudoComConteudoEStatusValido(string status, string conteudo, bool esperado)
        => Assert.Equal(esperado, RegraLaudo.PodeAssinar(status, conteudo));
}
