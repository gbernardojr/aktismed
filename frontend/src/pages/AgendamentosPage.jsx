import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, CheckCircle2, ClipboardCheck, XCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { formatDate, formatDateTime, statusLabels, statusTone } from '../lib/format'
import { Badge, Button, Card, EmptyState, ErrorMessage, Field, Input, Modal, PageHeader, SearchInput, Select, TextArea } from '../components/ui'

function localDateTimeValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export default function AgendamentosPage() {
  const { profile, selectedClinicId, hasPermission } = useAuth()
  const queryClient = useQueryClient()
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [checkIn, setCheckIn] = useState(null)
  const [result, setResult] = useState(null)
  const [actionError, setActionError] = useState('')
  const superAdmin = profile?.tipo === 'super_admin'
  const canCreate = hasPermission('agendamentos.escrever')
  const canCheckIn = hasPermission('pacientes.escrever') && hasPermission('guias.escrever')

  const list = useQuery({ queryKey: ['agendamentos', selectedClinicId], queryFn: () => api.get('/agendamentos') })
  const agendas = useQuery({ queryKey: ['cadastros', 'agendas', selectedClinicId], queryFn: () => api.get('/agendas'), enabled: createOpen })
  const exames = useQuery({ queryKey: ['cadastros', 'exames', selectedClinicId], queryFn: () => api.get('/exames'), enabled: createOpen })
  const solicitantes = useQuery({ queryKey: ['cadastros', 'solicitantes', selectedClinicId], queryFn: () => api.get('/medicos-solicitantes'), enabled: createOpen })
  const sexos = useQuery({ queryKey: ['dominios', 'sexos'], queryFn: () => api.get('/dominios/sexos'), enabled: Boolean(checkIn) })

  const filtered = useMemo(() => (list.data || []).filter((item) => {
    const matchBusca = !busca.trim() || JSON.stringify(item).toLowerCase().includes(busca.trim().toLowerCase())
    return matchBusca && (!status || item.status === status)
  }), [list.data, busca, status])

  const cancelar = useMutation({
    mutationFn: (id) => api.post(`/agendamentos/${id}/cancelar`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['agendamentos'] }),
    onError: (error) => setActionError(error.message),
  })

  return (
    <>
      <PageHeader title="Agendamentos" description="Pré-agende, confirme e realize o check-in dos pacientes." actions={canCreate && <Button onClick={() => setCreateOpen(true)} disabled={superAdmin && !selectedClinicId}><CalendarPlus size={17} /> Novo agendamento</Button>} />
      {superAdmin && !selectedClinicId && <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">Selecione uma clínica para gerenciar a agenda.</div>}
      {result && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span className="flex items-center gap-2"><CheckCircle2 size={18} /> Check-in concluído. Guia <strong>{result.numeroGuia}</strong> · Accession <strong>{result.accessionNumber}</strong></span><button className="font-semibold" onClick={() => setResult(null)}>Fechar</button></div>}
      {actionError && <ErrorMessage error={{ message: actionError }} />}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MiniMetric label="Pré-agendados" value={(list.data || []).filter((item) => item.status === 'pre_agendado').length} tone="amber" />
        <MiniMetric label="Check-in realizado" value={(list.data || []).filter((item) => item.status === 'check_in').length} tone="blue" />
        <MiniMetric label="Atendidos" value={(list.data || []).filter((item) => item.status === 'atendido').length} tone="green" />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar paciente, exame ou accession..." />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="md:w-52" aria-label="Filtrar status"><option value="">Todos os status</option>{Object.entries(statusLabels).filter(([key]) => ['pre_agendado', 'confirmado', 'check_in', 'atendido', 'cancelado'].includes(key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select>
        </div>
        {list.isLoading ? <div className="p-10 text-center text-sm text-slate-500">Carregando agenda...</div> : filtered.length === 0 ? <EmptyState title="Nenhum agendamento" description="Cadastre agendas e exames para começar." /> : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Data e horário</th><th>Paciente</th><th>Exame / agenda</th><th>Convênio</th><th>Status</th><th className="text-right">Ações</th></tr></thead><tbody>{filtered.map((item) => {
            const podeCheckIn = canCheckIn && ['pre_agendado', 'confirmado'].includes(item.status)
            const podeCancelar = canCreate && ['pre_agendado', 'confirmado'].includes(item.status)
            return <tr key={item.id}><td className="whitespace-nowrap"><span className="font-medium text-slate-800">{formatDateTime(item.dataHoraInicio)}</span>{item.accessionNumber && <p className="mt-1 font-mono text-[11px] text-slate-400">{item.accessionNumber}</p>}</td><td><span className="font-medium text-slate-800">{item.pacienteNome}</span><p className="mt-1 text-xs text-slate-400">Nasc. {formatDate(item.dataNascimento)}</p></td><td><span>{item.exameDescricao}</span><p className="mt-1 text-xs text-slate-400">{item.agendaNome}</p></td><td>{item.convenio || '—'}</td><td><Badge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</Badge></td><td><div className="flex justify-end gap-1">{podeCheckIn && <Button size="sm" variant="secondary" onClick={() => { setActionError(''); setCheckIn(item) }}><ClipboardCheck size={14} /> Check-in</Button>}{podeCancelar && <button className="icon-button text-red-500" onClick={() => { if (window.confirm(`Cancelar o agendamento de ${item.pacienteNome}?`)) cancelar.mutate(item.id) }} aria-label="Cancelar agendamento"><XCircle size={17} /></button>}</div></td></tr>
          })}</tbody></table></div>
        )}
      </Card>

      {createOpen && <CriarAgendamento agendas={agendas.data || []} exames={exames.data || []} solicitantes={solicitantes.data || []} loading={agendas.isLoading || exames.isLoading || solicitantes.isLoading} onClose={() => setCreateOpen(false)} onSaved={() => { setCreateOpen(false); queryClient.invalidateQueries({ queryKey: ['agendamentos'] }); queryClient.invalidateQueries({ queryKey: ['dashboard'] }) }} />}
      {checkIn && <CheckInForm item={checkIn} sexos={sexos.data || []} onClose={() => setCheckIn(null)} onSaved={(data) => { setCheckIn(null); setResult(data); queryClient.invalidateQueries({ queryKey: ['agendamentos'] }); queryClient.invalidateQueries({ queryKey: ['pacientes'] }); queryClient.invalidateQueries({ queryKey: ['dashboard'] }) }} />}
    </>
  )
}

function MiniMetric({ label, value, tone }) {
  const colors = { amber: 'bg-amber-50 text-amber-700', blue: 'bg-blue-50 text-blue-700', green: 'bg-emerald-50 text-emerald-700' }
  return <Card className="flex items-center justify-between p-4"><span className="text-sm text-slate-500">{label}</span><span className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-lg font-semibold ${colors[tone]}`}>{value}</span></Card>
}

function CriarAgendamento({ agendas, exames, solicitantes, loading, onClose, onSaved }) {
  const [form, setForm] = useState({ agendaId: '', pacienteNome: '', dataNascimento: '', telefone: '', convenio: '', exameId: '', medicoSolicitanteId: '', dataHoraInicio: localDateTimeValue(), observacoes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post('/agendamentos', { ...form, medicoSolicitanteId: form.medicoSolicitanteId || null })
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal open onClose={onClose} title="Novo agendamento" description="O paciente ainda não precisa estar cadastrado." wide><form onSubmit={submit} className="space-y-5">{error && <ErrorMessage error={{ message: error }} />}<div className="grid gap-4 sm:grid-cols-2"><Field label="Agenda" required><Select required value={form.agendaId} onChange={(e) => set('agendaId', e.target.value)}><option value="">{loading ? 'Carregando...' : 'Selecione'}</option>{agendas.filter((item) => item.ativa).map((item) => <option key={item.id} value={item.id}>{item.nome} — {item.medicoNome || item.equipamentoNome || item.modalidade}</option>)}</Select></Field><Field label="Exame" required><Select required value={form.exameId} onChange={(e) => set('exameId', e.target.value)}><option value="">{loading ? 'Carregando...' : 'Selecione'}</option>{exames.filter((item) => item.ativo).map((item) => <option key={item.id} value={item.id}>{item.descricao}</option>)}</Select></Field><Field label="Paciente" required><Input required minLength={3} value={form.pacienteNome} onChange={(e) => set('pacienteNome', e.target.value)} /></Field><Field label="Data de nascimento" required><Input required type="date" value={form.dataNascimento} onChange={(e) => set('dataNascimento', e.target.value)} /></Field><Field label="Telefone"><Input value={form.telefone} onChange={(e) => set('telefone', e.target.value)} /></Field><Field label="Convênio" required><Input required value={form.convenio} onChange={(e) => set('convenio', e.target.value)} placeholder="Particular, Unimed, Bradesco..." /></Field><Field label="Data e hora" required><Input required type="datetime-local" value={form.dataHoraInicio} onChange={(e) => set('dataHoraInicio', e.target.value)} /></Field><Field label="Médico solicitante"><Select value={form.medicoSolicitanteId} onChange={(e) => set('medicoSolicitanteId', e.target.value)}><option value="">Não informado</option>{solicitantes.filter((item) => item.ativo).map((item) => <option key={item.id} value={item.id}>{item.nomeCompleto} — CRM {item.crm}</option>)}</Select></Field><Field label="Observações" className="sm:col-span-2"><TextArea value={form.observacoes} onChange={(e) => set('observacoes', e.target.value)} /></Field></div><div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={saving}>Agendar</Button></div></form></Modal>
}

function CheckInForm({ item, sexos, onClose, onSaved }) {
  const [form, setForm] = useState({ nomeCompleto: item.pacienteNome || '', dataNascimento: item.dataNascimento || '', cpf: '', cns: '', sexoId: '', nomeMae: '', telefone: item.telefone || '', email: '', cep: '', logradouro: '', numero: '', complemento: '', bairro: '', municipio: '', uf: '', codigoIbgeMunicipio: '', convenioNome: item.convenio || '', carteiraNumero: '', plano: '', validade: '', titularNome: '', titularCpf: '', tipoGuia: 'SPS', assinaturaPaciente: false })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  async function submit(event) {
    event.preventDefault()
    if (!form.cpf && !form.cns) { setError('Informe o CPF ou o CNS do paciente.'); return }
    setSaving(true)
    setError('')
    try {
      const resultado = await api.post(`/check-in/${item.id}`, { ...form, sexoId: Number(form.sexoId), carteiraNumero: form.carteiraNumero || null, plano: form.plano || null, validade: form.validade || null })
      onSaved(resultado)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal open onClose={onClose} title={`Check-in — ${item.pacienteNome}`} description={`${item.exameDescricao} · ${formatDateTime(item.dataHoraInicio)}`} wide><form onSubmit={submit} className="space-y-6">{error && <ErrorMessage error={{ message: error }} />}<FormSection title="Identificação do paciente"><Field label="Nome completo" required><Input required minLength={3} value={form.nomeCompleto} onChange={(e) => set('nomeCompleto', e.target.value)} /></Field><Field label="Data de nascimento" required><Input required type="date" value={form.dataNascimento} onChange={(e) => set('dataNascimento', e.target.value)} /></Field><Field label="CPF"><Input value={form.cpf} onChange={(e) => set('cpf', e.target.value)} /></Field><Field label="CNS"><Input maxLength={15} value={form.cns} onChange={(e) => set('cns', e.target.value)} /></Field><Field label="Sexo" required><Select required value={form.sexoId} onChange={(e) => set('sexoId', e.target.value)}><option value="">Selecione</option>{sexos.map((item) => <option key={item.id} value={item.id}>{item.descricao}</option>)}</Select></Field><Field label="Nome da mãe"><Input value={form.nomeMae} onChange={(e) => set('nomeMae', e.target.value)} /></Field><Field label="Telefone" required><Input required value={form.telefone} onChange={(e) => set('telefone', e.target.value)} /></Field><Field label="E-mail"><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field></FormSection><FormSection title="Endereço"><Field label="CEP"><Input value={form.cep} onChange={(e) => set('cep', e.target.value)} /></Field><Field label="Logradouro" className="sm:col-span-2"><Input value={form.logradouro} onChange={(e) => set('logradouro', e.target.value)} /></Field><Field label="Número"><Input value={form.numero} onChange={(e) => set('numero', e.target.value)} /></Field><Field label="Complemento"><Input value={form.complemento} onChange={(e) => set('complemento', e.target.value)} /></Field><Field label="Bairro"><Input value={form.bairro} onChange={(e) => set('bairro', e.target.value)} /></Field><Field label="Município"><Input value={form.municipio} onChange={(e) => set('municipio', e.target.value)} /></Field><Field label="UF"><Input maxLength={2} value={form.uf} onChange={(e) => set('uf', e.target.value.toUpperCase())} /></Field><Field label="Código IBGE"><Input value={form.codigoIbgeMunicipio} onChange={(e) => set('codigoIbgeMunicipio', e.target.value)} /></Field></FormSection><FormSection title="Convênio e guia TISS"><Field label="Convênio" required><Input required value={form.convenioNome} onChange={(e) => set('convenioNome', e.target.value)} /></Field><Field label="Tipo de guia" required><Select value={form.tipoGuia} onChange={(e) => set('tipoGuia', e.target.value)}><option value="SPS">SPS — Serviço</option><option value="SPDT">SPDT</option><option value="CONSULTA">Consulta</option></Select></Field><Field label="Carteira"><Input value={form.carteiraNumero} onChange={(e) => set('carteiraNumero', e.target.value)} /></Field><Field label="Plano"><Input value={form.plano} onChange={(e) => set('plano', e.target.value)} /></Field><Field label="Validade"><Input type="date" value={form.validade} onChange={(e) => set('validade', e.target.value)} /></Field><Field label="Titular"><Input value={form.titularNome} onChange={(e) => set('titularNome', e.target.value)} /></Field><Field label="CPF do titular"><Input value={form.titularCpf} onChange={(e) => set('titularCpf', e.target.value)} /></Field><Field label="Assinatura do paciente"><label className="flex min-h-11 items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.assinaturaPaciente} onChange={(e) => set('assinaturaPaciente', e.target.checked)} className="h-4 w-4 accent-brand-600" /> Assinatura registrada</label></Field></FormSection><div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={saving}><ClipboardCheck size={16} /> Concluir check-in</Button></div></form></Modal>
}

function FormSection({ title, children }) {
  return <section><h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div></section>
}
