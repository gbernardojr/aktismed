using System.Security.Cryptography;
using System.Text;
using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class LaudoService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql,
    IRepositorioCrud repositorio) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    private static readonly TabelaCrud Laudos = new(
        "public.laudos", "l.criado_em desc",
        new Dictionary<string, string>(),
        Selecao: """
            l.*, p.nome_completo as paciente_nome, e.descricao as exame_descricao,
            m.nome_completo as medico_responsavel_nome, c.nome_completo as digitador_nome,
            g.accession_number, ass.certificado_serial
            """,
        ColunasBusca: ["p.nome_completo", "e.descricao", "m.nome_completo"],
        Alias: "l",
        Juncao: """
            join public.pacientes p on p.id = l.paciente_id and p.clinica_id = l.clinica_id
            join public.exames e on e.id = l.exame_id and e.clinica_id = l.clinica_id
            join public.medicos m on m.id = l.medico_responsavel_id and m.clinica_id = l.clinica_id
            left join public.colaboradores c on c.id = l.digitador_colaborador_id and c.clinica_id = l.clinica_id
            left join public.guias_tiss g on g.id = l.guia_id and g.clinica_id = l.clinica_id
            left join public.laudo_assinaturas ass on ass.laudo_id = l.id and ass.clinica_id = l.clinica_id
            """);

    public Task<IReadOnlyList<LaudoDto>> ListarAsync(string? busca = null)
    {
        ExigirPermissao(Permissoes.LaudosLer);
        return Banco.ExecutarAsync(() => repositorio.ListarAsync<LaudoDto>(Laudos, Usuario, busca));
    }

    public Task<LaudoDto?> ObterAsync(Guid id)
    {
        ExigirPermissao(Permissoes.LaudosLer);
        return Banco.ExecutarAsync(() => repositorio.ObterAsync<LaudoDto>(Laudos, id, Usuario));
    }

    public async Task<LaudoDto> CriarAsync(CriarLaudoDto dto)
    {
        ExigirPermissao(Permissoes.LaudosEscrever);
        dto.ConteudoHtml = SanitizadorHtml.Limpar(dto.ConteudoHtml);
        if (string.IsNullOrWhiteSpace(dto.ConteudoHtml))
            throw new ValidacaoException("O conteúdo do laudo é obrigatório.");

        return await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var medicoExiste = await Sql.ExecuteScalarAsync<bool>(
                "select exists(select 1 from public.medicos where id = @id and clinica_id = @clinicaId and ativo)",
                new { id = dto.MedicoResponsavelId, clinicaId });
            if (!medicoExiste)
                throw new ValidacaoException("Médico responsável não encontrado ou inativo.");

            var pacienteExiste = await Sql.ExecuteScalarAsync<bool>(
                "select exists(select 1 from public.pacientes where id = @id and clinica_id = @clinicaId)",
                new { id = dto.PacienteId, clinicaId });
            if (!pacienteExiste)
                throw new ValidacaoException("Paciente não encontrado.");

            var ehDigitador = Usuario.Tipo == "digitador" || Usuario.Funcao == "DIGITACAO";
            Guid? digitadorId = null;
            if (ehDigitador)
            {
                digitadorId = await Sql.ExecuteScalarAsync<Guid?>(
                    """
                    select id from public.colaboradores
                    where clinica_id = @clinicaId and usuario_id = @authUserId and ativo
                    """, new { clinicaId, authUserId = Usuario.AuthUserId })
                    ?? throw new AcessoNegadoException("Colaborador digitador não vinculado ao usuário.");
            }

            var status = ehDigitador || dto.EnviarParaAprovacao ? "pendente_aprovacao" : "rascunho";
            var id = await Sql.ExecuteScalarAsync<Guid>(
                """
                insert into public.laudos
                  (clinica_id, guia_id, paciente_id, exame_id, medico_responsavel_id,
                   digitador_colaborador_id, template_id, conteudo_html, observacoes, status, criado_por)
                values
                  (@clinicaId, @guiaId, @pacienteId, @exameId, @medicoResponsavelId,
                   @digitadorId, @templateId, @conteudoHtml, @observacoes, @status::status_laudo, @criadoPor)
                returning id
                """,
                new
                {
                    clinicaId, dto.GuiaId, dto.PacienteId, dto.ExameId, dto.MedicoResponsavelId,
                    digitadorId, dto.TemplateId, dto.ConteudoHtml, dto.Observacoes, status,
                    criadoPor = Usuario.AuthUserId
                });

            return await repositorio.ObterAsync<LaudoDto>(Laudos, id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public async Task<LaudoDto> AtualizarAsync(Guid id, AtualizarLaudoDto dto)
    {
        ExigirPermissao(Permissoes.LaudosEscrever);
        dto.ConteudoHtml = SanitizadorHtml.Limpar(dto.ConteudoHtml);
        if (string.IsNullOrWhiteSpace(dto.ConteudoHtml))
            throw new ValidacaoException("O conteúdo do laudo é obrigatório.");

        return await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var atual = await Sql.QuerySingleOrDefaultAsync<LaudoBanco>(
                "select status::text as status from public.laudos where id = @id and clinica_id = @clinicaId",
                new { id, clinicaId })
                ?? throw new NaoEncontradoException();
            if (!RegraLaudo.PodeEditar(atual.Status))
                throw new ConflitoException("Um laudo assinado ou cancelado não pode ser editado.");

            var status = dto.EnviarParaAprovacao ? "pendente_aprovacao" : "rascunho";
            await Sql.ExecuteAsync(
                """
                update public.laudos set conteudo_html = @conteudo, observacoes = @observacoes,
                  status = @status::status_laudo
                where id = @id and clinica_id = @clinicaId
                """,
                new { conteudo = dto.ConteudoHtml, dto.Observacoes, status, id, clinicaId });

            return await repositorio.ObterAsync<LaudoDto>(Laudos, id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    public async Task<LaudoDto> AprovarEAssinarAsync(Guid id)
    {
        ExigirPermissao(Permissoes.LaudosAssinar);
        return await Banco.ExecutarAsync(async () =>
        {
            var clinicaId = Usuario.ObterClinicaIdParaEscrita();
            var laudo = await Sql.QuerySingleOrDefaultAsync<LaudoBanco>(
                """
                select l.status::text as status, l.conteudo_html, l.medico_responsavel_id,
                       m.certificado_icp_brasil_serial
                from public.laudos l
                join public.medicos m on m.id = l.medico_responsavel_id and m.clinica_id = l.clinica_id
                where l.id = @id and l.clinica_id = @clinicaId
                for update of l
                """, new { id, clinicaId })
                ?? throw new NaoEncontradoException();

            if (!Usuario.SuperAdmin && Usuario.MedicoId != laudo.MedicoResponsavelId)
                throw new AcessoNegadoException("Somente o médico responsável pode aprovar e assinar este laudo.");
            if (!RegraLaudo.PodeAssinar(laudo.Status, laudo.ConteudoHtml))
                throw new ConflitoException("O laudo precisa de conteúdo e ainda não pode estar assinado ou cancelado.");

            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(laudo.ConteudoHtml))).ToLowerInvariant();
            await Sql.ExecuteAsync(
                """
                update public.laudos set status = 'assinado', aprovado_por = @authUserId,
                  assinado_em = now()
                where id = @id and clinica_id = @clinicaId
                """, new { id, clinicaId, authUserId = Usuario.AuthUserId });

            await Sql.ExecuteAsync(
                """
                insert into public.laudo_assinaturas
                  (clinica_id, laudo_id, medico_id, auth_user_id, hash_conteudo, certificado_serial)
                values
                  (@clinicaId, @id, @medicoId, @authUserId, @hash, @certificadoSerial)
                """,
                new
                {
                    clinicaId, id, medicoId = laudo.MedicoResponsavelId,
                    authUserId = Usuario.AuthUserId, hash,
                    certificadoSerial = laudo.CertificadoSerial
                });

            return await repositorio.ObterAsync<LaudoDto>(Laudos, id, Usuario)
                ?? throw new NaoEncontradoException();
        });
    }

    private sealed class LaudoBanco
    {
        public string Status { get; set; } = string.Empty;
        public string ConteudoHtml { get; set; } = string.Empty;
        public Guid MedicoResponsavelId { get; set; }
        public string? CertificadoSerial { get; set; }
    }
}
