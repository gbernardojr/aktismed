using AktisMed.Domain;

namespace AktisMed.UnitTests;

public sealed class DocumentoNacionalTests
{
    [Theory]
    [InlineData("529.982.247-25")]
    [InlineData("52998224725")]
    public void AceitaCpfValido(string cpf)
        => Assert.True(DocumentoNacional.CpfValido(cpf));

    [Theory]
    [InlineData(null)]
    [InlineData("111.111.111-11")]
    [InlineData("529.982.247-26")]
    public void RejeitaCpfInvalido(string? cpf)
        => Assert.False(DocumentoNacional.CpfValido(cpf));

    [Theory]
    [InlineData("04.252.011/0001-10")]
    [InlineData("04252011000110")]
    public void AceitaCnpjValido(string cnpj)
        => Assert.True(DocumentoNacional.CnpjValido(cnpj));

    [Theory]
    [InlineData(null)]
    [InlineData("11.111.111/1111-11")]
    [InlineData("04.252.011/0001-11")]
    public void RejeitaCnpjInvalido(string? cnpj)
        => Assert.False(DocumentoNacional.CnpjValido(cnpj));

    [Fact]
    public void NormalizacaoRemoveCaracteresNaoNumericos()
        => Assert.Equal("52998224725", DocumentoNacional.Normalizar("CPF: 529.982.247-25"));
}
