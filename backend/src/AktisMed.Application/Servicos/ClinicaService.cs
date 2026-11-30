using System.Text.Json;
using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class ClinicaService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    public UsuarioEuDto ObterEu()
        => new()
        {
            AuthUserId = Usuario.AuthUserId,
            Nome = Usuario.Nome,
            Email = Usuario.Email,
            Tipo = Usuario.Tipo,
            ClinicaId = Usuario.ClinicaId,
            ClinicaNome = Usuario.NomeClinica,
            Funcao = Usuario.Funcao,
            MedicoId = Usuario.MedicoId,
            CadastroPendente = Usuario.CadastroPendente,
            Permissoes = Usuario.Permissoes
        };

    public async Task<IReadOnlyList<ClinicaDto>> ListarAsync(string? busca = null)
    {
        if (!Usuario.SuperAdmin)
            throw new AcessoNegadoException();

        return await Banco.ExecutarAsync(async () =>
        {
            var sql = "select * from public.clinicas";
            var parametros = new Dictionary<string, object?>();
            if (!string.IsNullOrWhiteSpace(busca))
            {
                sql += " where lower(razao_social) like @busca or lower(nome_fantasia) like @busca or cnpj like @busca";
                parametros["busca"] = $"%{busca.Trim()}%";
            }

            sql += " order by nome_fantasia limit 500";
            var resultado = await Sql.QueryAsync<ClinicaDto>(sql, parametros);
            return (IReadOnlyList<ClinicaDto>)resultado.ToList();
        });
    }

    public Task<ClinicaDto?> ObterAtualAsync()
    {
        ExigirPermissao(Permissoes.ClinicaLer);
        return Banco.ExecutarAsync(() => Sql.QuerySingleOrDefaultAsync<ClinicaDto>(
            "select * from public.clinicas where id = @id",
            new { id = Usuario.ObterClinicaIdParaEscrita() }));
    }

    public async Task<ClinicaDto> AtualizarAsync(ClinicaDto dto)
    {
        ExigirPermissao(Permissoes.ClinicaEscrever);
        dto.Cnpj = DocumentoNacional.Normalizar(dto.Cnpj);
        if (!DocumentoNacional.CnpjValido(dto.Cnpj))
            throw new ValidacaoException("CNPJ inválido.");
        dto.Uf = dto.Uf?.Trim().ToUpperInvariant();
        dto.ResponsavelTecnicoUf = dto.ResponsavelTecnicoUf?.Trim().ToUpperInvariant();

        return await Banco.ExecutarAsync(async () =>
        {
            var id = Usuario.ObterClinicaIdParaEscrita();
            dto.Id = id;
            var linhas = await Sql.ExecuteAsync(
                """
                update public.clinicas set
                  razao_social = @RazaoSocial, nome_fantasia = @NomeFantasia, cnpj = @Cnpj,
                  inscricao_estadual = @InscricaoEstadual, inscricao_municipal = @InscricaoMunicipal,
                  cnes = @Cnes, registro_ans = @RegistroAns, cep = @Cep, logradouro = @Logradouro,
                  numero = @Numero, complemento = @Complemento, bairro = @Bairro, municipio = @Municipio,
                  uf = @Uf, codigo_ibge_municipio = @CodigoIbgeMunicipio, telefone = @Telefone,
                  email = @Email, site = @Site, responsavel_legal_nome = @ResponsavelLegalNome,
                  responsavel_legal_cpf = @ResponsavelLegalCpf,
                  responsavel_legal_email = @ResponsavelLegalEmail,
                  responsavel_legal_telefone = @ResponsavelLegalTelefone,
                  responsavel_tecnico_nome = @ResponsavelTecnicoNome,
                  responsavel_tecnico_cpf = @ResponsavelTecnicoCpf,
                  responsavel_tecnico_conselho_id = @ResponsavelTecnicoConselhoId,
                  responsavel_tecnico_conselho_numero = @ResponsavelTecnicoConselhoNumero,
                  responsavel_tecnico_uf = @ResponsavelTecnicoUf, ativa = @Ativa
                where id = @Id
                """, dto);

            if (linhas == 0)
                throw new NaoEncontradoException();

            return await Sql.QuerySingleAsync<ClinicaDto>(
                "select * from public.clinicas where id = @id", new { id });
        });
    }

    public async Task<Guid> RegistrarAsync(RegistrarClinicaDto dto)
    {
        if (!Usuario.CadastroPendente)
            throw new ConflitoException("Este usuário já possui clínica cadastrada.");

        dto.Cnpj = DocumentoNacional.Normalizar(dto.Cnpj);
        dto.AdminCpf = DocumentoNacional.Normalizar(dto.AdminCpf);
        dto.Cep = dto.Cep is null ? null : string.Concat(dto.Cep.Where(c => c is >= '0' and <= '9'));
        if (!DocumentoNacional.CnpjValido(dto.Cnpj))
            throw new ValidacaoException("CNPJ inválido.");
        if (!DocumentoNacional.CpfValido(dto.AdminCpf))
            throw new ValidacaoException("CPF do administrador inválido.");

        var json = JsonSerializer.Serialize(dto, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return await Banco.ExecutarAsync(() => Sql.ExecuteScalarAsync<Guid>(
            "select app.registrar_clinica(@dados::jsonb)", new { dados = json }));
    }
}
