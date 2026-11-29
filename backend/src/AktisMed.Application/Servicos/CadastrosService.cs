using System.Net;
using System.Text.Json;
using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class CadastrosService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql,
    IRepositorioCrud repositorio) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    private static readonly TabelaCrud Medicos = new(
        "public.medicos", "m.nome_completo",
        new Dictionary<string, string>
        {
            ["UsuarioId"] = "usuario_id", ["NomeCompleto"] = "nome_completo", ["Cpf"] = "cpf",
            ["Email"] = "email", ["Telefone"] = "telefone", ["Crm"] = "crm",
            ["UfConselho"] = "uf_conselho", ["ConselhoId"] = "conselho_id", ["CboId"] = "cbo_id",
            ["Especialidade"] = "especialidade",
            ["CertificadoIcpBrasilSerial"] = "certificado_icp_brasil_serial",
            ["CertificadoIcpBrasilValidade"] = "certificado_icp_brasil_validade",
            ["AssinaturaDigitalConfigurada"] = "assinatura_digital_configurada", ["Ativo"] = "ativo"
        },
        Selecao: "m.*, con.codigo as conselho_codigo, con.descricao as conselho_descricao, cb.codigo as cbo_codigo, cb.descricao as cbo_descricao",
        ColunasBusca: ["m.nome_completo", "m.crm", "m.cpf", "m.especialidade"],
        Alias: "m",
        Juncao: "join public.tiss_conselhos con on con.id = m.conselho_id left join public.tiss_cbos cb on cb.id = m.cbo_id and cb.clinica_id = m.clinica_id");

    private static readonly TabelaCrud Solicitantes = new(
        "public.medicos_solicitantes", "s.nome_completo",
        new Dictionary<string, string>
        {
            ["NomeCompleto"] = "nome_completo", ["Crm"] = "crm", ["UfConselho"] = "uf_conselho",
            ["ConselhoId"] = "conselho_id", ["CboId"] = "cbo_id", ["Email"] = "email",
            ["Telefone"] = "telefone", ["Ativo"] = "ativo"
        },
        Selecao: "s.*, con.codigo as conselho_codigo, con.descricao as conselho_descricao, cb.codigo as cbo_codigo, cb.descricao as cbo_descricao",
        ColunasBusca: ["s.nome_completo", "s.crm", "s.email"],
        Alias: "s",
        Juncao: "join public.tiss_conselhos con on con.id = s.conselho_id left join public.tiss_cbos cb on cb.id = s.cbo_id and cb.clinica_id = s.clinica_id");

    private static readonly TabelaCrud Colaboradores = new(
        "public.colaboradores", "c.nome_completo",
        new Dictionary<string, string>
        {
            ["UsuarioId"] = "usuario_id", ["NomeCompleto"] = "nome_completo", ["Cpf"] = "cpf",
            ["Email"] = "email", ["Telefone"] = "telefone", ["Funcao"] = "funcao", ["Ativo"] = "ativo"
        },
        Selecao: "c.*, f.descricao as funcao_descricao",
        ColunasBusca: ["c.nome_completo", "c.cpf", "c.email"],
        Alias: "c",
        Juncao: "join public.dominio_funcoes f on f.codigo = c.funcao");

    private static readonly TabelaCrud Equipamentos = new(
        "public.equipamentos", "e.nome",
        new Dictionary<string, string>
        {
            ["Nome"] = "nome", ["AeTitle"] = "ae_title", ["Modalidade"] = "modalidade",
            ["EnderecoIp"] = "endereco_ip", ["PortaDicom"] = "porta_dicom", ["StationName"] = "station_name",
            ["Fabricante"] = "fabricante", ["Modelo"] = "modelo", ["Localizacao"] = "localizacao",
            ["Ativo"] = "ativo"
        },
        Selecao: "e.*, m.descricao as modalidade_descricao",
        ColunasBusca: ["e.nome", "e.ae_title", "e.endereco_ip"],
        Alias: "e",
        Juncao: "join public.dominio_modalidades m on m.codigo = e.modalidade");

    private static readonly TabelaCrud Exames = new(
        "public.exames", "e.descricao",
        new Dictionary<string, string>
        {
            ["TissProcedimentoId"] = "tiss_procedimento_id", ["Descricao"] = "descricao",
            ["Modalidade"] = "modalidade", ["InstrucoesPreparo"] = "instrucoes_preparo",
            ["TempoEstimadoMinutos"] = "tempo_estimado_minutos", ["ValorBase"] = "valor_base",
            ["Ativo"] = "ativo"
        },
        Selecao: "e.*, p.tabela as tuss_tabela, p.codigo as tuss_codigo, p.descricao as tuss_descricao, p.versao as tuss_versao, m.descricao as modalidade_descricao",
        ColunasBusca: ["e.descricao", "p.codigo"],
        Alias: "e",
        Juncao: "join public.tiss_procedimentos p on p.id = e.tiss_procedimento_id and p.clinica_id = e.clinica_id join public.dominio_modalidades m on m.codigo = e.modalidade");

    private static readonly TabelaCrud Templates = new(
        "public.templates_laudos", "t.titulo",
        new Dictionary<string, string>
        {
            ["Titulo"] = "titulo", ["Modalidade"] = "modalidade", ["MedicoId"] = "medico_id",
            ["CorpoHtml"] = "corpo_html", ["VariaveisJson"] = "variaveis", ["Ativo"] = "ativo"
        },
        Selecao: "t.*, m.nome_completo as medico_nome",
        ColunasBusca: ["t.titulo", "t.modalidade"],
        Alias: "t",
        Juncao: "left join public.medicos m on m.id = t.medico_id and m.clinica_id = t.clinica_id");

    public Task<IReadOnlyList<MedicoDto>> ListarMedicosAsync(string? busca)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<MedicoDto>(Medicos, Usuario, busca));
    }

    public Task<MedicoDto?> ObterMedicoAsync(Guid id)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(() => repositorio.ObterAsync<MedicoDto>(Medicos, id, Usuario));
    }

    public async Task<MedicoDto> SalvarMedicoAsync(MedicoDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.CadastrosEscrever);
        ValidarMedico(dto);
        return await Banco.ExecutarAsync(async () =>
        {
            await ResolverCboAsync(dto);
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Medicos, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Medicos, dto, Usuario);
            }

            return await repositorio.ObterAsync<MedicoDto>(Medicos, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public Task<IReadOnlyList<MedicoSolicitanteDto>> ListarSolicitantesAsync(string? busca)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<MedicoSolicitanteDto>(Solicitantes, Usuario, busca));
    }

    public async Task<MedicoSolicitanteDto> SalvarSolicitanteAsync(MedicoSolicitanteDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.CadastrosEscrever);
        dto.UfConselho = dto.UfConselho.Trim().ToUpperInvariant();

        return await Banco.ExecutarAsync(async () =>
        {
            await ResolverCboAsync(dto);
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Solicitantes, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Solicitantes, dto, Usuario);
            }

            return await repositorio.ObterAsync<MedicoSolicitanteDto>(Solicitantes, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public Task<IReadOnlyList<ColaboradorDto>> ListarColaboradoresAsync(string? busca)
    {
        ExigirPermissao(Permissoes.UsuariosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<ColaboradorDto>(Colaboradores, Usuario, busca));
    }

    public async Task<ColaboradorDto> SalvarColaboradorAsync(ColaboradorDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.UsuariosEscrever);
        dto.Cpf = DocumentoNacional.Normalizar(dto.Cpf);
        if (!DocumentoNacional.CpfValido(dto.Cpf))
            throw new ValidacaoException("CPF inválido.");

        return await Banco.ExecutarAsync(async () =>
        {
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Colaboradores, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Colaboradores, dto, Usuario);
            }

            return await repositorio.ObterAsync<ColaboradorDto>(Colaboradores, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public Task<IReadOnlyList<EquipamentoDto>> ListarEquipamentosAsync(string? busca)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<EquipamentoDto>(Equipamentos, Usuario, busca));
    }

    public async Task<EquipamentoDto> SalvarEquipamentoAsync(EquipamentoDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.CadastrosEscrever);
        if (!IPAddress.TryParse(dto.EnderecoIp, out _))
            throw new ValidacaoException("Endereço IP inválido.");
        dto.AeTitle = dto.AeTitle.Trim().ToUpperInvariant();

        return await Banco.ExecutarAsync(async () =>
        {
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Equipamentos, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Equipamentos, dto, Usuario);
            }

            return await repositorio.ObterAsync<EquipamentoDto>(Equipamentos, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public Task<IReadOnlyList<ExameDto>> ListarExamesAsync(string? busca)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<ExameDto>(Exames, Usuario, busca));
    }

    public async Task<ExameDto> SalvarExameAsync(ExameDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.CadastrosEscrever);
        return await Banco.ExecutarAsync(async () =>
        {
            dto.TissProcedimentoId = await ResolverProcedimentoAsync(dto);
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Exames, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Exames, dto, Usuario);
            }

            return await repositorio.ObterAsync<ExameDto>(Exames, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public Task<IReadOnlyList<TemplateLaudoDto>> ListarTemplatesAsync(string? busca)
    {
        ExigirPermissao(Permissoes.CadastrosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<TemplateLaudoDto>(Templates, Usuario, busca));
    }

    public async Task<TemplateLaudoDto> SalvarTemplateAsync(TemplateLaudoDto dto, Guid? id)
    {
        ExigirPermissao(Permissoes.CadastrosEscrever);
        dto.CorpoHtml = SanitizadorHtml.Limpar(dto.CorpoHtml);
        using var json = JsonDocument.Parse(dto.VariaveisJson);
        if (json.RootElement.ValueKind != JsonValueKind.Array)
            throw new ValidacaoException("As variáveis do template devem ser uma lista JSON.");

        return await Banco.ExecutarAsync(async () =>
        {
            if (id.HasValue)
            {
                dto.Id = id.Value;
                await repositorio.AtualizarAsync(Templates, id.Value, dto, Usuario);
            }
            else
            {
                dto.Id = await repositorio.CriarAsync(Templates, dto, Usuario);
            }

            return await repositorio.ObterAsync<TemplateLaudoDto>(Templates, dto.Id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    private static void ValidarMedico(MedicoDto dto)
    {
        dto.UfConselho = dto.UfConselho.Trim().ToUpperInvariant();
        if (!string.IsNullOrWhiteSpace(dto.Cpf))
        {
            dto.Cpf = DocumentoNacional.Normalizar(dto.Cpf);
            if (!DocumentoNacional.CpfValido(dto.Cpf))
                throw new ValidacaoException("CPF inválido.");
        }
    }

    private async Task ResolverCboAsync<T>(T dto) where T : class
    {
        var tipo = typeof(T);
        var cboId = tipo.GetProperty("CboId")!;
        var cboCodigo = tipo.GetProperty("CboCodigo")!;
        var cboDescricao = tipo.GetProperty("CboDescricao");
        var clinicaId = Usuario.ObterClinicaIdParaEscrita();
        if (cboId.GetValue(dto) is long id and > 0)
        {
            var referencia = await Sql.QuerySingleOrDefaultAsync<CboReferenciaBanco>(
                """
                select codigo as Codigo, descricao as Descricao
                from public.tiss_cbos
                where id = @id and (clinica_id is null or clinica_id = @clinicaId)
                """, new { id, clinicaId })
                ?? throw new ValidacaoException("CBO não encontrado.");
            cboCodigo.SetValue(dto, referencia.Codigo);
            cboDescricao?.SetValue(dto, referencia.Descricao);
            cboId.SetValue(dto, null);
        }

        var codigo = DocumentoNacional.Normalizar(cboCodigo.GetValue(dto)?.ToString());
        if (codigo.Length != 7)
            throw new ValidacaoException("Informe um código CBO válido com 7 dígitos.");

        var existente = await Sql.QuerySingleOrDefaultAsync<long>(
            "select id from public.tiss_cbos where clinica_id = @clinicaId and codigo = @codigo",
            new { clinicaId, codigo });

        if (existente > 0)
        {
            cboId.SetValue(dto, existente);
            return;
        }

        var descricao = cboDescricao?.GetValue(dto)?.ToString();
        if (string.IsNullOrWhiteSpace(descricao))
            descricao = tipo.GetProperty("Especialidade")?.GetValue(dto)?.ToString();
        if (string.IsNullOrWhiteSpace(descricao))
            descricao = "CBO informado no cadastro";

        var novoId = await Sql.ExecuteScalarAsync<long>(
            """
            insert into public.tiss_cbos (clinica_id, codigo, descricao)
            values (@clinicaId, @codigo, @descricao)
            returning id
            """,
            new { clinicaId, codigo, descricao });
        cboId.SetValue(dto, novoId);
    }

    private async Task<long> ResolverProcedimentoAsync(ExameDto dto)
    {
        var clinicaId = Usuario.ObterClinicaIdParaEscrita();
        var codigo = dto.TussCodigo.Trim().ToUpperInvariant();
        var existente = await Sql.QuerySingleOrDefaultAsync<long>(
            """
            select id from public.tiss_procedimentos
            where clinica_id = @clinicaId and tabela = @tabela and codigo = @codigo and versao = @versao
            """,
            new { clinicaId, tabela = dto.TussTabela, codigo, versao = dto.TussVersao });

        if (existente > 0)
            return existente;

        return await Sql.ExecuteScalarAsync<long>(
            """
            insert into public.tiss_procedimentos (clinica_id, tabela, codigo, descricao, versao)
            values (@clinicaId, @tabela, @codigo, @descricao, @versao)
            returning id
            """,
            new
            {
                clinicaId, tabela = dto.TussTabela, codigo,
                descricao = string.IsNullOrWhiteSpace(dto.TussDescricao) ? dto.Descricao : dto.TussDescricao,
                versao = dto.TussVersao
            });
    }

    private sealed class CboReferenciaBanco
    {
        public string Codigo { get; set; } = string.Empty;
        public string Descricao { get; set; } = string.Empty;
    }
}
