using AktisMed.Domain;

namespace AktisMed.UnitTests;

public sealed class PoliticaAcessoTests
{
    [Fact]
    public void MedicoPodeEscreverEAssinarLaudos()
    {
        var permissoes = PoliticaAcesso.ObterPermissoes("medico", null);

        Assert.Contains(Permissoes.LaudosEscrever, permissoes);
        Assert.Contains(Permissoes.LaudosAssinar, permissoes);
    }

    [Fact]
    public void DigitadorNaoPodeAssinarNemGravarProntuario()
    {
        var permissoes = PoliticaAcesso.ObterPermissoes("digitador", null);

        Assert.Contains(Permissoes.LaudosEscrever, permissoes);
        Assert.DoesNotContain(Permissoes.LaudosAssinar, permissoes);
        Assert.DoesNotContain(Permissoes.ProntuariosEscrever, permissoes);
    }

    [Fact]
    public void RecepcaoPodeRealizarCheckInMasNaoEscreverLaudos()
    {
        var permissoes = PoliticaAcesso.ObterPermissoes("colaborador", "RECEPCAO");

        Assert.Contains(Permissoes.PacientesEscrever, permissoes);
        Assert.Contains(Permissoes.GuiasEscrever, permissoes);
        Assert.DoesNotContain(Permissoes.LaudosEscrever, permissoes);
    }

    [Fact]
    public void ColaboradorSemFuncaoNaoRecebePermissoesOperacionais()
        => Assert.Empty(PoliticaAcesso.ObterPermissoes("colaborador", null));

    [Fact]
    public void SuperAdminRecebePermissoesSaaS()
    {
        var permissoes = PoliticaAcesso.ObterPermissoes("super_admin", null);

        Assert.Contains(Permissoes.SaaSConfigurar, permissoes);
        Assert.Contains(Permissoes.SaaSGerenciar, permissoes);
    }
}
