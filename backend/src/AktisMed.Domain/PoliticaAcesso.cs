namespace AktisMed.Domain;

public static class Permissoes
{
    public const string ClinicaLer = "clinica.ler";
    public const string ClinicaEscrever = "clinica.escrever";
    public const string CadastrosLer = "cadastros.ler";
    public const string CadastrosEscrever = "cadastros.escrever";
    public const string UsuariosLer = "usuarios.ler";
    public const string UsuariosEscrever = "usuarios.escrever";
    public const string AgendasLer = "agendas.ler";
    public const string AgendasEscrever = "agendas.escrever";
    public const string AgendamentosLer = "agendamentos.ler";
    public const string AgendamentosEscrever = "agendamentos.escrever";
    public const string PacientesLer = "pacientes.ler";
    public const string PacientesEscrever = "pacientes.escrever";
    public const string GuiasLer = "guias.ler";
    public const string GuiasEscrever = "guias.escrever";
    public const string LaudosLer = "laudos.ler";
    public const string LaudosEscrever = "laudos.escrever";
    public const string LaudosAssinar = "laudos.assinar";
    public const string ProntuariosLer = "prontuarios.ler";
    public const string ProntuariosEscrever = "prontuarios.escrever";
    public const string RelatoriosLer = "relatorios.ler";
    public const string SaaSConfigurar = "saas.configurar";
    public const string SaaSGerenciar = "saas.gerenciar";
}

public static class PoliticaAcesso
{
    private static readonly string[] PermissoesMedico =
    [
        Permissoes.ClinicaLer, Permissoes.CadastrosLer, Permissoes.AgendasLer,
        Permissoes.AgendamentosLer, Permissoes.PacientesLer, Permissoes.GuiasLer,
        Permissoes.LaudosLer, Permissoes.LaudosEscrever, Permissoes.LaudosAssinar,
        Permissoes.ProntuariosLer, Permissoes.ProntuariosEscrever, Permissoes.RelatoriosLer
    ];

    private static readonly string[] PermissoesDigitador =
    [
        Permissoes.ClinicaLer, Permissoes.CadastrosLer, Permissoes.AgendasLer,
        Permissoes.AgendamentosLer, Permissoes.PacientesLer, Permissoes.GuiasLer,
        Permissoes.LaudosLer, Permissoes.LaudosEscrever
    ];

    private static readonly string[] PermissoesRecepcao =
    [
        Permissoes.ClinicaLer, Permissoes.CadastrosLer, Permissoes.AgendasLer,
        Permissoes.AgendasEscrever, Permissoes.AgendamentosLer, Permissoes.AgendamentosEscrever,
        Permissoes.PacientesLer, Permissoes.PacientesEscrever, Permissoes.GuiasLer,
        Permissoes.GuiasEscrever, Permissoes.RelatoriosLer
    ];

    private static readonly string[] PermissoesFaturamento =
    [
        Permissoes.ClinicaLer, Permissoes.CadastrosLer, Permissoes.PacientesLer,
        Permissoes.GuiasLer, Permissoes.GuiasEscrever, Permissoes.RelatoriosLer
    ];

    private static readonly string[] PermissoesEnfermagem =
    [
        Permissoes.ClinicaLer, Permissoes.CadastrosLer, Permissoes.AgendasLer,
        Permissoes.AgendamentosLer, Permissoes.PacientesLer, Permissoes.ProntuariosLer
    ];

    private static readonly string[] PermissoesClinica =
    [
        Permissoes.ClinicaLer, Permissoes.ClinicaEscrever, Permissoes.CadastrosLer,
        Permissoes.CadastrosEscrever, Permissoes.UsuariosLer, Permissoes.UsuariosEscrever,
        Permissoes.AgendasLer, Permissoes.AgendasEscrever, Permissoes.AgendamentosLer,
        Permissoes.AgendamentosEscrever, Permissoes.PacientesLer, Permissoes.PacientesEscrever,
        Permissoes.GuiasLer, Permissoes.GuiasEscrever, Permissoes.LaudosLer,
        Permissoes.LaudosEscrever, Permissoes.LaudosAssinar, Permissoes.ProntuariosLer,
        Permissoes.ProntuariosEscrever, Permissoes.RelatoriosLer
    ];

    public static IReadOnlyList<string> ObterPermissoes(string tipo, string? funcao)
    {
        if (tipo == "super_admin")
            return [.. PermissoesClinica, Permissoes.SaaSConfigurar, Permissoes.SaaSGerenciar];

        if (tipo == "admin_clinica" || funcao is "ADMINISTRACAO" or "GESTAO")
            return PermissoesClinica;

        return tipo switch
        {
            "medico" => PermissoesMedico,
            "digitador" => PermissoesDigitador,
            "colaborador" => funcao switch
            {
                "DIGITACAO" => PermissoesDigitador,
                "SECRETARIA" or "RECEPCAO" or "ATENDENTE" => PermissoesRecepcao,
                "FATURAMENTO" => PermissoesFaturamento,
                "ENFERMAGEM" => PermissoesEnfermagem,
                _ => []
            },
            _ => []
        };
    }
}
