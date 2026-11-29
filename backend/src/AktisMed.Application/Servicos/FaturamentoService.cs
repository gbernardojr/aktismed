using AktisMed.Application.Abstractions;
using AktisMed.Application.DTOs;
using AktisMed.Application.Excecoes;
using AktisMed.Domain;

namespace AktisMed.Application.Servicos;

public sealed class FaturamentoService(
    IUsuarioContexto usuarioContexto,
    IUnitOfWork unitOfWork,
    ISqlExecutor sql) : ServicoBase(usuarioContexto, unitOfWork, sql)
{
    public async Task<ConfiguracaoSaaSDto> ObterConfiguracaoAsync()
    {
        ExigirPermissao(Permissoes.SaaSConfigurar);
        return await Banco.ExecutarAsync(() => Sql.QuerySingleAsync<ConfiguracaoSaaSDto>(
            """
            select valor_mensal_por_medico as ValorMensalPorMedico,
                   atualizado_em as AtualizadoEm
            from public.configuracoes_saas where id = true
            """));
    }

    public async Task AtualizarConfiguracaoAsync(AtualizarConfiguracaoSaaSDto dto)
    {
        ExigirPermissao(Permissoes.SaaSConfigurar);
        await Banco.ExecutarAsync(async () =>
            await Sql.ExecuteAsync(
                """
                update public.configuracoes_saas
                set valor_mensal_por_medico = @valor, atualizado_por = @usuario, atualizado_em = now()
                where id = true
                """,
                new { valor = dto.ValorMensalPorMedico, usuario = Usuario.AuthUserId }));
    }

    public Task<IReadOnlyList<FaturaSaaSDto>> ListarFaturasAsync()
    {
        ExigirPermissao(Permissoes.SaaSGerenciar);
        return Banco.ExecutarAsync(async () =>
        {
            var resultado = await Sql.QueryAsync<FaturaSaaSDto>(
                """
                select f.*, c.nome_fantasia as clinica_nome, c.cnpj
                from public.faturas_saas f
                join public.clinicas c on c.id = f.clinica_id
                order by f.competencia desc, c.nome_fantasia
                limit 500
                """);
            return (IReadOnlyList<FaturaSaaSDto>)resultado.ToList();
        });
    }

    public async Task<int> GerarFaturasAsync(GerarFaturasDto dto)
    {
        ExigirPermissao(Permissoes.SaaSGerenciar);
        var competencia = dto.Competencia;
        if (competencia.Day != 1)
            throw new ValidacaoException("A competência deve ser o primeiro dia do mês.");

        return await Banco.ExecutarAsync(async () =>
        {
            var valor = await Sql.ExecuteScalarAsync<decimal>(
                "select valor_mensal_por_medico from public.configuracoes_saas where id = true");
            if (valor <= 0)
                throw new ValidacaoException("Configure o valor mensal por médico antes de gerar faturas.");

            var sql = """
                select id from public.clinicas where ativa
                """;
            var parametros = new Dictionary<string, object?>();
            if (dto.ClinicaId.HasValue)
            {
                sql += " and id = @clinicaId";
                parametros["clinicaId"] = dto.ClinicaId.Value;
            }
            sql += " order by nome_fantasia";
            var clinicas = (await Sql.QueryAsync<Guid>(sql, parametros)).ToList();
            var geradas = 0;
            var vencimento = dto.Vencimento ?? competencia.AddMonths(1).AddDays(-1);

            foreach (var clinicaId in clinicas)
            {
                var medicos = (await Sql.QueryAsync<MedicoFatura>(
                    """
                    select id, nome_completo as nome from public.medicos
                    where clinica_id = @clinicaId and ativo order by nome_completo
                    """, new { clinicaId })).ToList();
                var total = medicos.Count * valor;
                var faturaId = await Sql.ExecuteScalarAsync<Guid?>(
                    """
                    insert into public.faturas_saas
                      (clinica_id, competencia, numero, quantidade_medicos,
                       valor_mensal_por_medico, total, vencimento)
                    values
                      (@clinicaId, @competencia, app.gerar_numero_fatura(), @quantidade,
                       @valor, @total, @vencimento)
                    on conflict (clinica_id, competencia) do nothing
                    returning id
                    """,
                    new { clinicaId, competencia, quantidade = medicos.Count, valor, total, vencimento });

                if (faturaId is null)
                    continue;

                foreach (var medico in medicos)
                {
                    await Sql.ExecuteAsync(
                        """
                        insert into public.faturas_saas_itens
                          (clinica_id, fatura_id, medico_id, descricao, valor)
                        values (@clinicaId, @faturaId, @medicoId, @descricao, @valor)
                        """,
                        new
                        {
                            clinicaId, faturaId, medicoId = medico.Id,
                            descricao = $"Mensalidade - {medico.Nome}", valor
                        });
                }

                geradas++;
            }

            return geradas;
        });
    }

    public async Task MarcarPagaAsync(Guid id)
    {
        ExigirPermissao(Permissoes.SaaSGerenciar);
        await Banco.ExecutarAsync(async () =>
        {
            var linhas = await Sql.ExecuteAsync(
                """
                update public.faturas_saas set status = 'paga', paga_em = now()
                where id = @id and status <> 'cancelada'
                """, new { id });
            if (linhas == 0)
                throw new NaoEncontradoException();
        });
    }

    private sealed class MedicoFatura
    {
        public Guid Id { get; set; }
        public string Nome { get; set; } = string.Empty;
    }
}
