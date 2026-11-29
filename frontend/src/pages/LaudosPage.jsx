import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DOMPurify from 'dompurify'
import { CheckCircle2, Eye, FilePenLine, Plus, Save, ShieldCheck } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { formatDateTime, statusLabels, statusTone } from '../lib/format'
import { Badge, Button, Card, EmptyState, ErrorMessage, Field, Modal, PageHeader, SearchInput, Select, TextArea } from '../components/ui'

const statusLaudo = ['rascunho', 'pendente_aprovacao', 'assinado', 'cancelado']

export default function LaudosPage() {
  const { profile, selectedClinicId, hasPermission } = useAuth()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('')
  const [formOpen, setFormOpen] = useState(() => searchParams.get('novo') === '1')
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [actionError, setActionError] = useState('')
  const superAdmin = profile?.tipo === 'super_admin'
  const canWrite = hasPermission('laudos.escrever')
  const canSign = hasPermission('laudos.assinar')

  const list = useQuery({ queryKey: ['laudos', selectedClinicId], queryFn: () => api.get('/laudos') })
  const pacientes = useQuery({ queryKey: ['pacientes', selectedClinicId], queryFn: () => api.get('/pacientes'), enabled: formOpen })
  const exames = useQuery({ queryKey: ['cadastros', 'exames', selectedClinicId], queryFn: () => api.get('/exames'), enabled: formOpen })
  const medicos = useQuery({ queryKey: ['cadastros', 'medicos', selectedClinicId], queryFn: () => api.get('/medicos'), enabled: formOpen })
  const templates = useQuery({ queryKey: ['cadastros', 'templates', selectedClinicId], queryFn: () => api.get('/templates-laudos'), enabled: formOpen && !editing })
  const guias = useQuery({ queryKey: ['guias', selectedClinicId], queryFn: () => api.get('/guias'), enabled: formOpen && !editing })

  const filtered = useMemo(() => (list.data || []).filter((item) => {
    const matchBusca = !busca.trim() || [item.pacienteNome, item.exameDescricao, item.medicoResponsavelNome, item.accessionNumber]
      .some((value) => value?.toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR')))
    return matchBusca && (!status || item.status === status)
  }), [list.data, busca, status])

  const assinar = useMutation({
    mutationFn: (id) => api.post(`/laudos/${id}/assinar`),
    onSuccess: (laudo) => {
      setViewing((current) => current?.id === laudo.id ? laudo : current)
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['laudos'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => setActionError(error.message),
  })

  function podeAssinar(item) {
    return canSign && ['rascunho', 'pendente_aprovacao'].includes(item.status)
      && (superAdmin || (profile?.medicoId && profile.medicoId === item.medicoResponsavelId))
  }

  function openCreate(pacienteId = '') {
    setEditing(null)
    setActionError('')
    setSearchParams(pacienteId ? { novo: '1', paciente: pacienteId } : { novo: '1' })
    setFormOpen(true)
  }

  function openEdit(item) {
    setEditing(item)
    setActionError('')
    setSearchParams({}, { replace: true })
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
    setSearchParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Laudos"
        description="Elabore, revise e assine os laudos mantendo a trilha de aprovação."
        actions={canWrite && <Button onClick={() => openCreate()} disabled={superAdmin && !selectedClinicId}><Plus size={17} /> Novo laudo</Button>}
      />
      {superAdmin && !selectedClinicId && <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">Selecione uma clínica para visualizar ou elaborar laudos.</div>}
      {actionError && <ErrorMessage error={{ message: actionError }} />}
      <ErrorMessage error={list.error} onRetry={list.refetch} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MiniMetric label="Rascunhos" value={(list.data || []).filter((item) => item.status === 'rascunho').length} tone="slate" />
        <MiniMetric label="Aguardando aprovação" value={(list.data || []).filter((item) => item.status === 'pendente_aprovacao').length} tone="amber" />
        <MiniMetric label="Assinados" value={(list.data || []).filter((item) => item.status === 'assinado').length} tone="green" />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar paciente, exame, médico ou accession..." />
          <Select value={status} onChange={(event) => setStatus(event.target.value)} className="md:w-56" aria-label="Filtrar status">
            <option value="">Todos os status</option>
            {statusLaudo.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
          </Select>
        </div>
        {list.isLoading ? <div className="p-10 text-center text-sm text-slate-500">Carregando laudos...</div> : filtered.length === 0 ? (
          <EmptyState title="Nenhum laudo encontrado" description={busca || status ? 'Tente ajustar os filtros.' : 'Os laudos elaborados aparecerão aqui.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Paciente / exame</th><th>Médico responsável</th><th>Criado em</th><th>Status</th><th className="text-right">Ações</th></tr></thead>
              <tbody>{filtered.map((item) => (
                <tr key={item.id}>
                  <td><span className="font-medium text-slate-800">{item.pacienteNome}</span><p className="mt-1 text-xs text-slate-500">{item.exameDescricao}</p>{item.accessionNumber && <p className="mt-1 font-mono text-[11px] text-slate-400">{item.accessionNumber}</p>}</td>
                  <td>{item.medicoResponsavelNome}{item.digitadorNome && <p className="mt-1 text-xs text-slate-400">Digitado por {item.digitadorNome}</p>}</td>
                  <td className="whitespace-nowrap">{formatDateTime(item.criadoEm)}</td>
                  <td><Badge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</Badge></td>
                  <td><div className="flex justify-end gap-1">
                    <Button size="sm" variant="secondary" onClick={() => setViewing(item)}><Eye size={14} /> Abrir</Button>
                    {canWrite && ['rascunho', 'pendente_aprovacao'].includes(item.status) && <button className="icon-button" onClick={() => openEdit(item)} aria-label="Editar laudo"><FilePenLine size={17} /></button>}
                    {podeAssinar(item) && <button className="icon-button text-emerald-600" onClick={() => {
                      if (window.confirm(`Assinar o laudo de ${item.pacienteNome}? Esta ação não poderá ser desfeita.`)) assinar.mutate(item.id)
                    }} aria-label="Assinar laudo"><ShieldCheck size={17} /></button>}
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>

      {formOpen && <LaudoForm
        item={editing}
        initialPacienteId={searchParams.get('paciente') || ''}
        medicoAtualId={profile?.medicoId || ''}
        pacientes={pacientes.data || []}
        exames={exames.data || []}
        medicos={medicos.data || []}
        templates={templates.data || []}
        guias={guias.data || []}
        loading={pacientes.isLoading || exames.isLoading || medicos.isLoading}
        onClose={closeForm}
        onSaved={() => {
          closeForm()
          queryClient.invalidateQueries({ queryKey: ['laudos'] })
          queryClient.invalidateQueries({ queryKey: ['dashboard'] })
        }}
      />}
      {viewing && <LaudoView item={viewing} canEdit={canWrite && ['rascunho', 'pendente_aprovacao'].includes(viewing.status)} canSign={podeAssinar(viewing)} signing={assinar.isPending} onEdit={() => { setViewing(null); openEdit(viewing) }} onSign={() => assinar.mutate(viewing.id)} onClose={() => setViewing(null)} />}
    </>
  )
}

function MiniMetric({ label, value, tone }) {
  const colors = { slate: 'bg-slate-100 text-slate-700', amber: 'bg-amber-50 text-amber-700', green: 'bg-emerald-50 text-emerald-700' }
  return <Card className="flex items-center justify-between p-4"><span className="text-sm text-slate-500">{label}</span><span className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-lg font-semibold ${colors[tone]}`}>{value}</span></Card>
}

function LaudoForm({ item, initialPacienteId, medicoAtualId, pacientes, exames, medicos, templates, guias, loading, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    pacienteId: item?.pacienteId || initialPacienteId,
    exameId: item?.exameId || '',
    medicoResponsavelId: item?.medicoResponsavelId || medicoAtualId,
    guiaId: item?.guiaId || '',
    templateId: item?.templateId || '',
    conteudoHtml: item?.conteudoHtml || '',
    observacoes: item?.observacoes || '',
    enviarParaAprovacao: item ? item.status === 'pendente_aprovacao' : true,
  }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  function selectTemplate(templateId) {
    const template = templates.find((option) => option.id === templateId)
    if (template && form.conteudoHtml && !window.confirm('Substituir o conteúdo atual pelo modelo selecionado?')) {
      set('templateId', form.templateId)
      return
    }
    setForm((current) => ({
      ...current,
      templateId,
      conteudoHtml: template?.corpoHtml || current.conteudoHtml,
      medicoResponsavelId: template?.medicoId || current.medicoResponsavelId,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!form.conteudoHtml.trim()) {
      setError('Informe o conteúdo do laudo.')
      return
    }
    setSaving(true)
    try {
      const body = { conteudoHtml: form.conteudoHtml, observacoes: form.observacoes || null, enviarParaAprovacao: form.enviarParaAprovacao }
      if (item) await api.put(`/laudos/${item.id}`, body)
      else await api.post('/laudos', {
        ...body,
        guiaId: form.guiaId || null,
        pacienteId: form.pacienteId,
        exameId: form.exameId,
        medicoResponsavelId: form.medicoResponsavelId,
        templateId: form.templateId || null,
      })
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={`${item ? 'Editar' : 'Novo'} laudo`} description={item ? `${item.pacienteNome} · ${item.exameDescricao}` : 'Selecione os dados assistenciais e elabore o conteúdo.'} wide>
      <form onSubmit={submit} className="space-y-5">
        {error && <ErrorMessage error={{ message: error }} />}
        {item ? (
          <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div><span className="block text-xs text-slate-500">Paciente</span><span className="font-medium text-slate-800">{item.pacienteNome}</span></div>
            <div><span className="block text-xs text-slate-500">Exame</span><span className="font-medium text-slate-800">{item.exameDescricao}</span></div>
            <div><span className="block text-xs text-slate-500">Médico responsável</span><span className="font-medium text-slate-800">{item.medicoResponsavelNome}</span></div>
            <div><span className="block text-xs text-slate-500">Accession</span><span className="font-mono text-xs text-slate-700">{item.accessionNumber || 'Não vinculado'}</span></div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Paciente" required><Select required value={form.pacienteId} onChange={(event) => set('pacienteId', event.target.value)}><option value="">{loading ? 'Carregando...' : 'Selecione'}</option>{pacientes.map((option) => <option key={option.id} value={option.id}>{option.nomeCompleto}</option>)}</Select></Field>
            <Field label="Exame" required><Select required value={form.exameId} onChange={(event) => set('exameId', event.target.value)}><option value="">{loading ? 'Carregando...' : 'Selecione'}</option>{exames.filter((option) => option.ativo).map((option) => <option key={option.id} value={option.id}>{option.descricao}</option>)}</Select></Field>
            <Field label="Médico responsável" required><Select required value={form.medicoResponsavelId} onChange={(event) => set('medicoResponsavelId', event.target.value)}><option value="">Selecione</option>{medicos.filter((option) => option.ativo).map((option) => <option key={option.id} value={option.id}>{option.nomeCompleto} — CRM {option.crm}</option>)}</Select></Field>
            <Field label="Guia TISS"><Select value={form.guiaId} onChange={(event) => {
              const guia = guias.find((option) => option.id === event.target.value)
              setForm((current) => ({ ...current, guiaId: event.target.value, pacienteId: guia?.pacienteId || current.pacienteId }))
            }}><option value="">Sem guia vinculada</option>{guias.map((option) => <option key={option.id} value={option.id}>{option.numeroGuia} — {option.pacienteNome}</option>)}</Select></Field>
            <Field label="Template de laudo" className="sm:col-span-2"><Select value={form.templateId} onChange={(event) => selectTemplate(event.target.value)}><option value="">Começar do zero</option>{templates.filter((option) => option.ativo).map((option) => <option key={option.id} value={option.id}>{option.titulo}{option.modalidade ? ` — ${option.modalidade}` : ''}</option>)}</Select></Field>
          </div>
        )}
        <Field label="Conteúdo HTML" required hint="A prévia é sanitizada no navegador e o servidor aplica uma segunda sanitização ao salvar.">
          <TextArea required value={form.conteudoHtml} onChange={(event) => set('conteudoHtml', event.target.value)} className="min-h-64 font-mono text-xs" placeholder="<h1>Laudo</h1>&#10;<p>Descrição do resultado...</p>" />
        </Field>
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Observações"><TextArea value={form.observacoes} onChange={(event) => set('observacoes', event.target.value)} /></Field>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Prévia do conteúdo</p>
            <ReportHtml html={form.conteudoHtml} />
          </div>
        </div>
        <label className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <input type="checkbox" checked={form.enviarParaAprovacao} onChange={(event) => set('enviarParaAprovacao', event.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-600" />
          <span><strong>Enviar para aprovação médica.</strong> Laudos de digitadores permanecem pendentes até a assinatura do responsável, mesmo sem esta opção.</span>
        </label>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={saving}><Save size={16} /> Salvar laudo</Button></div>
      </form>
    </Modal>
  )
}

function LaudoView({ item, canEdit, canSign, signing, onEdit, onSign, onClose }) {
  return (
    <Modal open onClose={onClose} title={`Laudo — ${item.pacienteNome}`} description={`${item.exameDescricao} · ${item.accessionNumber || 'Sem accession'}`} wide>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
          <div className="flex flex-wrap gap-4 text-sm"><div><span className="block text-xs text-slate-500">Médico responsável</span>{item.medicoResponsavelNome}</div><div><span className="block text-xs text-slate-500">Criado em</span>{formatDateTime(item.criadoEm)}</div></div>
          <Badge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</Badge>
        </div>
        {item.status === 'assinado' && <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={19} className="mt-0.5 shrink-0" /><div><strong>Assinado em {formatDateTime(item.assinadoEm)}</strong>{item.certificadoSerial && <p className="mt-1 font-mono text-xs">Certificado: {item.certificadoSerial}</p>}</div></div>}
        <ReportHtml html={item.conteudoHtml} />
        {item.observacoes && <div><h3 className="mb-2 text-sm font-semibold text-ink">Observações</h3><p className="whitespace-pre-wrap text-sm text-slate-600">{item.observacoes}</p></div>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
          <Button variant="secondary" onClick={onClose}>Fechar</Button>
          {canEdit && <Button variant="secondary" onClick={onEdit}><FilePenLine size={16} /> Editar</Button>}
          {canSign && <Button onClick={onSign} loading={signing}><ShieldCheck size={16} /> Aprovar e assinar</Button>}
        </div>
      </div>
    </Modal>
  )
}

function ReportHtml({ html }) {
  if (!html?.trim()) return <p className="text-sm italic text-slate-400">O conteúdo do laudo aparecerá aqui.</p>
  return <div className="report-content" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
}
