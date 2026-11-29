import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeDollarSign, CalendarClock, CheckCircle2, ReceiptText, Save, Settings2, WalletCards } from 'lucide-react'
import { api } from '../lib/api'
import { formatCompetencia, formatCurrency, formatDate, formatDateTime, statusLabels, statusTone } from '../lib/format'
import { Badge, Button, Card, EmptyState, ErrorMessage, Field, Input, Modal, PageHeader, SearchInput, Select } from '../components/ui'

function mesAtual() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export default function SaaSPage() {
  const queryClient = useQueryClient()
  const [configOpen, setConfigOpen] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('')
  const [clinica, setClinica] = useState('')
  const [success, setSuccess] = useState('')
  const [actionError, setActionError] = useState('')

  const configuracao = useQuery({ queryKey: ['saas', 'configuracao'], queryFn: () => api.get('/saas/configuracao') })
  const faturas = useQuery({ queryKey: ['saas', 'faturas'], queryFn: () => api.get('/saas/faturas') })
  const clinicas = useQuery({ queryKey: ['clinicas'], queryFn: () => api.get('/clinicas') })

  const filtered = useMemo(() => (faturas.data || []).filter((item) => {
    const term = busca.trim().toLocaleLowerCase('pt-BR')
    const matchBusca = !term || [item.clinicaNome, item.cnpj, item.numero].some((value) => value?.toLocaleLowerCase('pt-BR').includes(term))
    return matchBusca && (!status || item.status === status) && (!clinica || item.clinicaId === clinica)
  }), [faturas.data, busca, status, clinica])

  const pagar = useMutation({
    mutationFn: (id) => api.post(`/saas/faturas/${id}/pagar`),
    onSuccess: () => {
      setSuccess('Pagamento registrado com sucesso.')
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['saas', 'faturas'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => setActionError(error.message),
  })

  const emAberto = (faturas.data || []).filter((item) => ['aberta', 'vencida'].includes(item.status))
  const pagas = (faturas.data || []).filter((item) => item.status === 'paga')

  return (
    <>
      <PageHeader
        title="Faturamento SaaS"
        description="Cobrança mensal calculada exclusivamente pela quantidade de médicos ativos."
        actions={<><Button variant="secondary" onClick={() => setConfigOpen(true)}><Settings2 size={17} /> Configurar valor</Button><Button onClick={() => { setSuccess(''); setGenerateOpen(true) }}><ReceiptText size={17} /> Gerar faturas</Button></>}
      />
      {success && <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span className="flex items-center gap-2"><CheckCircle2 size={18} />{success}</span><button className="font-semibold" onClick={() => setSuccess('')}>Fechar</button></div>}
      {actionError && <ErrorMessage error={{ message: actionError }} />}
      <ErrorMessage error={configuracao.error || faturas.error} onRetry={() => { configuracao.refetch(); faturas.refetch() }} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Valor por médico ativo" value={formatCurrency(configuracao.data?.valorMensalPorMedico)} icon={BadgeDollarSign} hint={configuracao.data ? `Atualizado em ${formatDateTime(configuracao.data.atualizadoEm)}` : 'Carregando configuração...'} />
        <Metric label="Faturas em aberto" value={emAberto.length} icon={CalendarClock} hint="Inclui faturas vencidas" />
        <Metric label="Total em aberto" value={formatCurrency(emAberto.reduce((sum, item) => sum + Number(item.total), 0))} icon={WalletCards} />
        <Metric label="Total recebido" value={formatCurrency(pagas.reduce((sum, item) => sum + Number(item.total), 0))} icon={CheckCircle2} hint={`${pagas.length} fatura(s) paga(s)`} />
      </div>
      <div className="mb-5 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800"><strong>Fórmula da mensalidade:</strong> quantidade de médicos ativos da clínica × valor mensal por médico. Colaboradores não entram no cálculo.</div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar clínica, CNPJ ou número da fatura..." />
          <div className="flex gap-2">
            <Select value={clinica} onChange={(event) => setClinica(event.target.value)} className="lg:w-56" aria-label="Filtrar clínica"><option value="">Todas as clínicas</option>{clinicas.data?.map((item) => <option key={item.id} value={item.id}>{item.nomeFantasia}</option>)}</Select>
            <Select value={status} onChange={(event) => setStatus(event.target.value)} className="lg:w-40" aria-label="Filtrar status"><option value="">Todos os status</option>{['aberta', 'paga', 'vencida', 'cancelada'].map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</Select>
          </div>
        </div>
        {faturas.isLoading ? <div className="p-10 text-center text-sm text-slate-500">Carregando faturas...</div> : filtered.length === 0 ? (
          <EmptyState title="Nenhuma fatura encontrada" description={busca || status || clinica ? 'Tente ajustar os filtros.' : 'Gere as faturas da competência para começar.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Competência</th><th>Clínica</th><th>Médicos</th><th>Valor unitário</th><th>Total</th><th>Vencimento</th><th>Status</th><th className="text-right">Ações</th></tr></thead>
              <tbody>{filtered.map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap"><span className="font-medium capitalize text-slate-800">{formatCompetencia(item.competencia)}</span><p className="mt-1 font-mono text-[11px] text-slate-400">{item.numero}</p></td>
                  <td><span className="font-medium text-slate-800">{item.clinicaNome}</span><p className="mt-1 font-mono text-[11px] text-slate-400">{item.cnpj}</p></td>
                  <td>{item.quantidadeMedicos}</td>
                  <td className="whitespace-nowrap">{formatCurrency(item.valorMensalPorMedico)}</td>
                  <td className="whitespace-nowrap font-semibold text-slate-800">{formatCurrency(item.total)}</td>
                  <td className="whitespace-nowrap">{formatDate(item.vencimento)}{item.pagaEm && <p className="mt-1 text-xs text-emerald-600">Paga em {formatDate(item.pagaEm)}</p>}</td>
                  <td><Badge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</Badge></td>
                  <td className="text-right">{['aberta', 'vencida'].includes(item.status) && <Button size="sm" variant="secondary" loading={pagar.isPending && pagar.variables === item.id} onClick={() => {
                    if (window.confirm(`Confirmar o pagamento da fatura ${item.numero}?`)) pagar.mutate(item.id)
                  }}><CheckCircle2 size={14} /> Marcar paga</Button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      {configOpen && <ConfiguracaoForm config={configuracao.data} onClose={() => setConfigOpen(false)} onSaved={() => { setConfigOpen(false); setSuccess('Valor mensal atualizado.'); queryClient.invalidateQueries({ queryKey: ['saas', 'configuracao'] }) }} />}
      {generateOpen && <GerarFaturasForm clinicas={clinicas.data || []} valor={configuracao.data?.valorMensalPorMedico || 0} onClose={() => setGenerateOpen(false)} onSaved={(resultado) => { setGenerateOpen(false); setSuccess(`${resultado.geradas} fatura(s) gerada(s). Faturas já existentes para a competência foram preservadas.`); queryClient.invalidateQueries({ queryKey: ['saas', 'faturas'] }); queryClient.invalidateQueries({ queryKey: ['dashboard'] }) }} />}
    </>
  )
}

function Metric({ label, value, hint, icon: Icon }) {
  return <Card className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-xl font-semibold tracking-tight text-ink">{value}</p>{hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}</div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={19} /></span></div></Card>
}

function ConfiguracaoForm({ config, onClose, onSaved }) {
  const [valor, setValor] = useState(String(config?.valorMensalPorMedico ?? ''))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.put('/saas/configuracao', { valorMensalPorMedico: Number(valor) })
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal open onClose={onClose} title="Configurar mensalidade" description="O valor será aplicado às próximas faturas geradas."><form onSubmit={submit} className="space-y-5">{error && <ErrorMessage error={{ message: error }} />}<Field label="Valor mensal por médico ativo (R$)" required hint="Use ponto como separador decimal, por exemplo 249.90."><Input required type="number" min="0" max="9999999999.99" step="0.01" value={valor} onChange={(event) => setValor(event.target.value)} /></Field><div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Exemplo: 10 médicos ativos × {formatCurrency(Number(valor || 0))} = <strong>{formatCurrency(10 * Number(valor || 0))}</strong> por mês.</div><div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={saving}><Save size={16} /> Salvar configuração</Button></div></form></Modal>
}

function GerarFaturasForm({ clinicas, valor, onClose, onSaved }) {
  const [form, setForm] = useState({ competencia: mesAtual(), clinicaId: '', vencimento: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const resultado = await api.post('/saas/faturas/gerar', {
        competencia: `${form.competencia}-01`,
        clinicaId: form.clinicaId || null,
        vencimento: form.vencimento || null,
      })
      onSaved(resultado)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal open onClose={onClose} title="Gerar faturas mensais" description="A geração é idempotente por clínica e competência."><form onSubmit={submit} className="space-y-5">{error && <ErrorMessage error={{ message: error }} />}{Number(valor) <= 0 && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Configure um valor mensal maior que zero antes de gerar as faturas.</div>}<Field label="Competência" required><Input required type="month" value={form.competencia} onChange={(event) => set('competencia', event.target.value)} /></Field><Field label="Clínica"><Select value={form.clinicaId} onChange={(event) => set('clinicaId', event.target.value)}><option value="">Todas as clínicas ativas</option>{clinicas.filter((item) => item.ativa).map((item) => <option key={item.id} value={item.id}>{item.nomeFantasia}</option>)}</Select></Field><Field label="Vencimento" hint="Se não informado, será usado o último dia do mês seguinte à competência."><Input type="date" value={form.vencimento} onChange={(event) => set('vencimento', event.target.value)} /></Field><div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Valor atual: <strong>{formatCurrency(valor)}</strong> por médico ativo. A quantidade de médicos é congelada no momento da geração.</div><div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={saving} disabled={Number(valor) <= 0}><ReceiptText size={16} /> Gerar faturas</Button></div></form></Modal>
}
