using AktisMed.Application.Servicos;

namespace AktisMed.UnitTests;

public sealed class SanitizadorHtmlTests
{
    [Fact]
    public void RemoveScriptsETratamentoDeEventos()
    {
        var html = "<p>Resultado</p><script>alert(1)</script><img src=\"x\" onerror=\"alert(1)\">";

        var limpo = SanitizadorHtml.Limpar(html);

        Assert.Contains("<p>Resultado</p>", limpo);
        Assert.DoesNotContain("<script", limpo, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("onerror", limpo, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void RemoveLinksJavaScript()
    {
        var limpo = SanitizadorHtml.Limpar("<a href=\"javascript:alert(1)\">Abrir</a>");

        Assert.DoesNotContain("javascript:", limpo, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void PreservaFormatacaoSegura()
    {
        var limpo = SanitizadorHtml.Limpar("<h2>Laudo</h2><p><strong>Normal</strong></p>");

        Assert.Contains("<h2>Laudo</h2>", limpo);
        Assert.Contains("<strong>Normal</strong>", limpo);
    }
}
