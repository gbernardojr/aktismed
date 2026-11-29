namespace AktisMed.Domain;

public static class DocumentoNacional
{
    public static string Normalizar(string? valor)
        => new string((valor ?? string.Empty).Where(char.IsAsciiDigit).ToArray());

    public static bool CpfValido(string? valor)
    {
        var cpf = Normalizar(valor);
        if (cpf.Length != 11 || cpf.Distinct().Count() == 1)
            return false;

        var soma = 0;
        for (var i = 0; i < 9; i++)
            soma += (cpf[i] - '0') * (10 - i);

        var digito = CalcularDigito(soma);
        if (digito != cpf[9] - '0')
            return false;

        soma = 0;
        for (var i = 0; i < 10; i++)
            soma += (cpf[i] - '0') * (11 - i);

        return CalcularDigito(soma) == cpf[10] - '0';
    }

    public static bool CnpjValido(string? valor)
    {
        var cnpj = Normalizar(valor);
        if (cnpj.Length != 14 || cnpj.Distinct().Count() == 1)
            return false;

        var soma = 0;
        var pesos = new[] { 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 };
        for (var i = 0; i < 12; i++)
            soma += (cnpj[i] - '0') * pesos[i];

        var digito = CalcularDigito(soma);
        if (digito != cnpj[12] - '0')
            return false;

        pesos = new[] { 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 };
        soma = 0;
        for (var i = 0; i < 13; i++)
            soma += (cnpj[i] - '0') * pesos[i];

        return CalcularDigito(soma) == cnpj[13] - '0';
    }

    private static int CalcularDigito(int soma)
    {
        var resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
