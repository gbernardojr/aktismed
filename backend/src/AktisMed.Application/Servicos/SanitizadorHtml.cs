using Ganss.Xss;

namespace AktisMed.Application.Servicos;

public static class SanitizadorHtml
{
    private static readonly HtmlSanitizer Sanitizador = new();

    public static string Limpar(string html)
        => Sanitizador.Sanitize(html ?? string.Empty);
}
