import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { formatCurrency } from '../lib/format'
import { Badge, Button, Card, EmptyState, ErrorMessage, Field, Input, Modal, PageHeader, SearchInput, Select, TextArea } from '../components/ui'

const resources = {
  medicos: {
    title: 'Médicos', singular: 'médico', endpoint: '/medicos', writePermission: 'cadastros.escrever',
    defaults: { nomeCompleto: '', cpf: '', email: '', telefone: '', crm: '', ufConselho: '', conselhoId: '', cboId: null, cboCodigo: '', cboDescricao: '', especialidade: '', certificadoIcpBrasilSerial: '', certificadoIcpBrasilValidade: '', assinaturaDigitalConfigurada: false, ativo: true },
    columns: [
      { label: 'Nome', render: (item) => <span className="font-medium text-slate-800">{item.nomeCompleto}</span> },
      { label: 'CRM', render: (item) => `${item.crm || '—'} / ${item.ufConselho || '—'}` },
      { label: 'Especialidade', render: (item) => item.especialidade || item.cboDescricao || '—' },
      { label: 'Contato', render: (item) => item.email || item.telefone || '—' },
      { label: 'Status', render: (item) => <Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge> },
    ],
    fields: [
      { name: 'nomeCompleto', label: 'Nome completo', required: true, span: 2 },
      { name: 'cpf', label: 'CPF' }, { name: 'email', label: 'E-mail', type: 'email' }, { name: 'telefone', label: 'Telefone' },
      { name: 'crm', label: 'CRM', required: true }, { name: 'ufConselho', label: 'UF do conselho', required: true, maxLength: 2 },
      { name: 'conselhoId', label: 'Conselho', type: 'select', options: 'conselhos', required: true },
      { name: 'especialidade', label: 'Especialidade', span: 2 },
      { name: 'cboId', label: 'CBO cadastrado', type: 'cbo' },
      { name: 'certificadoIcpBrasilSerial', label: 'Serial do certificado ICP-Brasil', span: 2 },
      { name: 'certificadoIcpBrasilValidade', label: 'Validade do certificado', type: 'date' },
      { name: 'assinaturaDigitalConfigurada', label: 'Assinatura digital configurada', type: 'checkbox' },
      { name: 'ativo', label: 'Médico ativo', type: 'checkbox' },
    ],
  },
  solicitantes: {
    title: 'Médicos solicitantes', singular: 'solicitante', endpoint: '/medicos-solicitantes', writePermission: 'cadastros.escrever',
    defaults: { nomeCompleto: '', crm: '', ufConselho: '', conselhoId: '', cboId: null, cboCodigo: '', cboDescricao: '', email: '', telefone: '', ativo: true },
    columns: [
      { label: 'Nome', render: (item) => <span className="font-medium text-slate-800">{item.nomeCompleto}</span> },
      { label: 'CRM', render: (item) => `${item.crm || '—'} / ${item.ufConselho || '—'}` },
      { label: 'CBO', render: (item) => item.cboDescricao || '—' },
      { label: 'Contato', render: (item) => item.email || item.telefone || '—' },
      { label: 'Status', render: (item) => <Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge> },
    ],
    fields: [
      { name: 'nomeCompleto', label: 'Nome completo', required: true, span: 2 },
      { name: 'crm', label: 'CRM', required: true }, { name: 'ufConselho', label: 'UF do conselho', required: true, maxLength: 2 },
      { name: 'conselhoId', label: 'Conselho', type: 'select', options: 'conselhos', required: true },
      { name: 'cboId', label: 'CBO', type: 'cbo', span: 2 },
      { name: 'email', label: 'E-mail', type: 'email' }, { name: 'telefone', label: 'Telefone' },
      { name: 'ativo', label: 'Solicitante ativo', type: 'checkbox' },
    ],
  },
  colaboradores: {
    title: 'Colaboradores', singular: 'colaborador', endpoint: '/colaboradores', writePermission: 'usuarios.escrever',
    defaults: { usuarioId: null, nomeCompleto: '', cpf: '', email: '', telefone: '', funcao: '', ativo: true },
    columns: [
      { label: 'Nome', render: (item) => <span className="font-medium text-slate-800">{item.nomeCompleto}</span> },
      { label: 'CPF', render: (item) => item.cpf || '—' },
      { label: 'Função', render: (item) => <Badge>{item.funcaoDescricao || item.funcao?.replaceAll('_', ' ')}</Badge> },
      { label: 'Contato', render: (item) => item.email || item.telefone || '—' },
      { label: 'Status', render: (item) => <Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge> },
    ],
    fields: [
      { name: 'nomeCompleto', label: 'Nome completo', required: true, span: 2 },
      { name: 'cpf', label: 'CPF', required: true }, { name: 'funcao', label: 'Função', type: 'select', options: 'funcoes', required: true },
      { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'telefone', label: 'Telefone' },
      { name: 'usuarioId', label: 'ID do usuário Supabase', hint: 'Opcional. Vincule após criar o acesso do colaborador.' },
      { name: 'ativo', label: 'Colaborador ativo', type: 'checkbox' },
    ],
  },
  equipamentos: {
    title: 'Equipamentos DICOM', singular: 'equipamento', endpoint: '/equipamentos', writePermission: 'cadastros.escrever',
    defaults: { nome: '', aeTitle: '', modalidade: '', enderecoIp: '', portaDicom: 104, stationName: '', fabricante: '', modelo: '', localizacao: '', ativo: true },
    columns: [
      { label: 'Equipamento', render: (item) => <span className="font-medium text-slate-800">{item.nome}</span> },
      { label: 'AE Title', render: (item) => <span className="font-mono text-xs">{item.aeTitle}</span> },
      { label: 'Modalidade', render: (item) => item.modalidade },
      { label: 'Endereço', render: (item) => `${item.enderecoIp}:${item.portaDicom}` },
      { label: 'Status', render: (item) => <Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge> },
    ],
    fields: [
      { name: 'nome', label: 'Nome', required: true, span: 2 }, { name: 'aeTitle', label: 'AE Title', required: true },
      { name: 'modalidade', label: 'Modalidade', type: 'select', options: 'modalidades', required: true },
      { name: 'enderecoIp', label: 'Endereço IP', required: true }, { name: 'portaDicom', label: 'Porta DICOM', type: 'number', required: true },
      { name: 'stationName', label: 'Station Name' }, { name: 'fabricante', label: 'Fabricante' }, { name: 'modelo', label: 'Modelo' },
      { name: 'localizacao', label: 'Localização', span: 2 }, { name: 'ativo', label: 'Equipamento ativo', type: 'checkbox' },
    ],
  },
  exames: {
    title: 'Exames e procedimentos', singular: 'exame', endpoint: '/exames', writePermission: 'cadastros.escrever',
    defaults: { descricao: '', modalidade: '', instrucoesPreparo: '', tempoEstimadoMinutos: 30, valorBase: 0, ativo: true, tissProcedimentoId: 0, tussTabela: '22', tussCodigo: '', tussVersao: '2026', tussDescricao: '' },
    columns: [
      { label: 'Exame', render: (item) => <span className="font-medium text-slate-800">{item.descricao}</span> },
      { label: 'TUSS', render: (item) => item.tussCodigo || '—' },
      { label: 'Modalidade', render: (item) => item.modalidade },
      { label: 'Duração', render: (item) => `${item.tempoEstimadoMinutos} min` },
      { label: 'Valor base', render: (item) => formatCurrency(item.valorBase) },
      { label: 'Status', render: (item) => <Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge> },
    ],
    fields: [
      { name: 'descricao', label: 'Descrição do exame', required: true, span: 2 },
      { name: 'modalidade', label: 'Modalidade', type: 'select', options: 'modalidades', required: true },
      { name: 'tissProcedimentoId', label: 'Procedimento TUSS cadastrado', type: 'tuss', span: 2 },
      { name: 'tussTabela', label: 'Tabela TUSS' }, { name: 'tussCodigo', label: 'Código TUSS', required: true }, { name: 'tussVersao', label: 'Versão TUSS' },
      { name: 'tussDescricao', label: 'Descrição TUSS', span: 3 },
      { name: 'tempoEstimadoMinutos', label: 'Duração estimada (min)', type: 'number', required: true }, { name: 'valorBase', label: 'Valor base (R$)', type: 'number', step: '0.01' },
      { name: 'instrucoesPreparo', label: 'Instruções de preparo', type: 'textarea', span: 3 },
      { name: 'ativo', label: 'Exame ativo', type: 'checkbox' },
    ],
  },
  templates: {
    title: 'Templates de laudo', singular: 'template', endpoint: '/templates-laudos', writePermission: 'cadastros.escrever',
    defaults: { titulo: '', modalidade: '', medicoId: null, corpoHtml: '', variaveisJson: '[]', ativo: true },
    columns: [
      { label: 'Título', render: (item) => <span className="font-medium text-slate-800">{item.titulo}</span> },
      { label: 'Modalidade', render: (item) => item.modalidade },
      { label: 'Médico padrão', render: (item) => item.medicoNome || '—' },
      { label: 'Status', render: (item) => <Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge> },
    ],
    fields: [
      { name: 'titulo', label: 'Título', required: true, span: 2 },
      { name: 'modalidade', label: 'Modalidade', type: 'select', options: 'modalidades' },
      { name: 'medicoId', label: 'Médico padrão', type: 'select', options: 'medicos' },
      { name: 'corpoHtml', label: 'Conteúdo HTML', type: 'textarea', required: true, span: 3, hint: 'O servidor remove scripts e conteúdo potencialmente inseguro.' },
      { name: 'variaveisJson', label: 'Variáveis (JSON)', type: 'textarea', required: true, span: 3, hint: 'Use uma lista JSON, por exemplo: ["paciente", "exame"].' },
      { name: 'ativo', label: 'Template ativo', type: 'checkbox' },
    ],
  },
  agendas: {
    title: 'Agendas', singular: 'agenda', endpoint: '/agendas', writePermission: 'agendas.escrever',
    defaults: { nome: '', medicoId: null, equipamentoId: null, modalidade: '', duracaoMinutos: 30, intervaloMinutos: 0, tempoEncaixeMinutos: 15, ativa: true, horarios: [{ diaSemana: 1, horaInicio: '08:00', horaFim: '18:00' }] },
    columns: [
      { label: 'Agenda', render: (item) => <span className="font-medium text-slate-800">{item.nome}</span> },
      { label: 'Recurso', render: (item) => item.medicoNome || item.equipamentoNome || item.modalidade || '—' },
      { label: 'Modalidade', render: (item) => item.modalidade || '—' },
      { label: 'Duração', render: (item) => `${item.duracaoMinutos} min` },
      { label: 'Status', render: (item) => <Badge tone={item.ativa ? 'green' : 'slate'}>{item.ativa ? 'Ativa' : 'Inativa'}</Badge> },
    ],
    fields: [
      { name: 'nome', label: 'Nome da agenda', required: true, span: 2 },
      { name: 'medicoId', label: 'Médico', type: 'select', options: 'medicos' }, { name: 'equipamentoId', label: 'Equipamento', type: 'select', options: 'equipamentos' },
      { name: 'modalidade', label: 'Modalidade', type: 'select', options: 'modalidades' },
      { name: 'duracaoMinutos', label: 'Duração padrão (min)', type: 'number', required: true },
      { name: 'intervaloMinutos', label: 'Intervalo (min)', type: 'number' }, { name: 'tempoEncaixeMinutos', label: 'Tempo de encaixe (min)', type: 'number' },
      { name: 'horarios', label: 'Horários de atendimento', type: 'horarios', required: true, span: 3 },
      { name: 'ativa', label: 'Agenda ativa', type: 'checkbox' },
    ],
  },
}

const diasSemana = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

export default function CadastrosPage() {
  const { tipo } = useParams()
  const recursoValido = Boolean(resources[tipo])
  const resource = resources[tipo] || resources.medicos
  const { profile, selectedClinicId, hasPermission } = useAuth()
  const [busca, setBusca] = useState('')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const queryClient = useQueryClient()
  const superAdmin = profile?.tipo === 'super_admin'
  const canWrite = hasPermission(resource.writePermission)

  const list = useQuery({ queryKey: ['cadastros', tipo, selectedClinicId], queryFn: () => api.get(resource.endpoint) })
  const modalidades = useQuery({ queryKey: ['dominios', 'modalidades'], queryFn: () => api.get('/dominios/modalidades'), enabled: formOpen })
  const conselhos = useQuery({ queryKey: ['dominios', 'conselhos'], queryFn: () => api.get('/dominios/conselhos'), enabled: formOpen })
  const funcoes = useQuery({ queryKey: ['dominios', 'funcoes'], queryFn: () => api.get('/dominios/funcoes'), enabled: formOpen })
  const medicos = useQuery({ queryKey: ['cadastros', 'medicos', selectedClinicId], queryFn: () => api.get('/medicos'), enabled: formOpen })
  const equipamentos = useQuery({ queryKey: ['cadastros', 'equipamentos', selectedClinicId], enabled: formOpen, queryFn: () => api.get('/equipamentos') })
  const cbos = useQuery({ queryKey: ['dominios', 'cbos'], queryFn: () => api.get('/dominios/cbos'), enabled: formOpen })
  const tuss = useQuery({ queryKey: ['dominios', 'tuss'], queryFn: () => api.get('/dominios/tuss'), enabled: formOpen })

  const options = { modalidades: modalidades.data || [], conselhos: conselhos.data || [], funcoes: funcoes.data || [], medicos: medicos.data || [], equipamentos: equipamentos.data || [], cbos: cbos.data || [], tuss: tuss.data || [] }
  const filtered = useMemo(() => {
    const term = busca.trim().toLocaleLowerCase('pt-BR')
    if (!term) return list.data || []
    return (list.data || []).filter((item) => JSON.stringify(item).toLocaleLowerCase('pt-BR').includes(term))
  }, [list.data, busca])

  if (!recursoValido) return <EmptyState title="Cadastro não encontrado" description="Selecione um módulo no menu de cadastros." />

  function openCreate() { setEditing(null); setFormOpen(true) }
  function openEdit(item) { setEditing(item); setFormOpen(true) }

  return (
    <>
      <PageHeader title={resource.title} description="Cadastros compartilhados e isolados pela clínica selecionada." actions={canWrite && <Button onClick={openCreate} disabled={superAdmin && !selectedClinicId}><Plus size={17} /> Novo {resource.singular}</Button>} />
      {superAdmin && !selectedClinicId && <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">Selecione uma clínica para visualizar ou alterar seus cadastros.</div>}
      <ErrorMessage error={list.error} onRetry={list.refetch} />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput value={busca} onChange={setBusca} placeholder={`Buscar em ${resource.title.toLowerCase()}...`} />
          <span className="text-xs text-slate-500">{filtered.length} registro(s)</span>
        </div>
        {list.isLoading ? <div className="p-10 text-center text-sm text-slate-500">Carregando cadastros...</div> : filtered.length === 0 ? (
          <EmptyState title="Nenhum registro encontrado" description={busca ? 'Tente outro termo de busca.' : `Cadastre o primeiro ${resource.singular}.`} action={canWrite && !busca && <Button onClick={openCreate}><Plus size={16} /> Cadastrar</Button>} />
        ) : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr>{resource.columns.map((column) => <th key={column.label}>{column.label}</th>)}{canWrite && <th className="text-right">Ações</th>}</tr></thead><tbody>{filtered.map((item) => <tr key={item.id}>{resource.columns.map((column) => <td key={column.label}>{column.render(item)}</td>)}{canWrite && <td className="text-right"><button className="icon-button ml-auto" onClick={() => openEdit(item)} aria-label={`Editar ${resource.singular}`}><Pencil size={16} /></button></td>}</tr>)}</tbody></table></div>
        )}
      </Card>

      {formOpen && <ResourceForm resource={resource} item={editing} options={options} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); queryClient.invalidateQueries({ queryKey: ['cadastros', tipo] }); queryClient.invalidateQueries({ queryKey: ['dashboard'] }) }} />}
    </>
  )
}

function ResourceForm({ resource, item, options, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({ ...resource.defaults, ...(item || {}) }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (form.variaveisJson) {
      try {
        if (!Array.isArray(JSON.parse(form.variaveisJson))) throw new Error()
      } catch {
        setError('As variáveis do template devem ser uma lista JSON válida.')
        return
      }
    }
    setSaving(true)
    try {
      const body = { ...form }
      for (const field of resource.fields) {
        if (field.type === 'number') body[field.name] = body[field.name] === '' || body[field.name] == null ? null : Number(body[field.name])
        if (field.type === 'select' || field.type === 'cbo' || field.type === 'tuss') body[field.name] = body[field.name] === '' || body[field.name] == null ? null : body[field.name]
        if (['conselhoId', 'medicoId', 'equipamentoId', 'cboId', 'tissProcedimentoId'].includes(field.name) && body[field.name] != null) body[field.name] = Number(body[field.name])
      }
      if (item) await api.put(`${resource.endpoint}/${item.id}`, body)
      else await api.post(resource.endpoint, body)
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={`${item ? 'Editar' : 'Novo'} ${resource.singular}`} description="Preencha os dados abaixo para salvar." wide={resource.fields.length > 10}>
      <form onSubmit={submit} className="space-y-5">
        {error && <ErrorMessage error={{ message: error }} />}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resource.fields.map((field) => (
            <Field key={field.name} label={field.label} required={field.required} hint={field.hint} className={field.span === 3 ? 'sm:col-span-2 lg:col-span-3' : field.span === 2 ? 'sm:col-span-2' : ''}>
              <FormControl field={field} value={form[field.name]} options={options} onChange={(value) => set(field.name, value)} form={form} setForm={setForm} />
            </Field>
          ))}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" loading={saving}><Save size={16} /> Salvar</Button></div>
      </form>
    </Modal>
  )
}

function FormControl({ field, value, options, onChange, form, setForm }) {
  if (field.type === 'checkbox') return <label className="flex min-h-11 items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded accent-brand-600" /> Sim</label>
  if (field.type === 'textarea') return <TextArea required={field.required} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
  if (field.type === 'select') return <Select required={field.required} value={value ?? ''} onChange={(e) => onChange(e.target.value)}><option value="">Selecione</option>{options[field.options]?.map((option) => <option key={option.id ?? option.valor} value={option.id ?? option.valor}>{option.descricao || option.nomeCompleto || option.nome}</option>)}</Select>
  if (field.type === 'cbo') return <CboControl value={value} options={options.cbos} form={form} setForm={setForm} />
  if (field.type === 'tuss') return <TussControl value={value} options={options.tuss} form={form} setForm={setForm} />
  if (field.type === 'horarios') return <Horarios value={value || []} onChange={onChange} />
  return <Input required={field.required} type={field.type || 'text'} value={value ?? ''} maxLength={field.maxLength} step={field.step} min={field.min} onChange={(e) => onChange(e.target.value)} />
}

function CboControl({ value, options, form, setForm }) {
  return <div className="space-y-2"><Select value={value || ''} onChange={(e) => { const selected = options.find((option) => String(option.id) === e.target.value); setForm((current) => ({ ...current, cboId: selected?.id || null, cboCodigo: selected?.codigo || '', cboDescricao: selected?.descricao || '' })) }}><option value="">Selecionar CBO existente</option>{options.map((option) => <option key={option.id} value={option.id}>{option.codigo} — {option.descricao}</option>)}</Select><div className="grid grid-cols-[110px_1fr] gap-2"><Input value={form.cboCodigo || ''} onChange={(e) => setForm((current) => ({ ...current, cboId: null, cboCodigo: e.target.value }))} placeholder="Código" maxLength={7} /><Input value={form.cboDescricao || ''} onChange={(e) => setForm((current) => ({ ...current, cboDescricao: e.target.value }))} placeholder="Descrição do CBO" /></div></div>
}

function TussControl({ value, options, setForm }) {
  return <div className="space-y-2"><Select value={value || ''} onChange={(e) => { const selected = options.find((option) => String(option.id) === e.target.value); setForm((current) => ({ ...current, tissProcedimentoId: selected?.id || 0, tussCodigo: selected?.codigo || current.tussCodigo, tussDescricao: selected?.descricao || current.tussDescricao })) }}><option value="">Selecionar procedimento existente</option>{options.map((option) => <option key={option.id} value={option.id}>{option.codigo} — {option.descricao}</option>)}</Select><p className="text-xs text-slate-500">Se o código não existir na clínica, a referência TUSS será criada ao salvar.</p></div>
}

function Horarios({ value, onChange }) {
  const update = (index, name, next) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, [name]: next } : item))
  return <div className="space-y-2 sm:col-span-2 lg:col-span-3">{value.map((horario, index) => <div key={index} className="grid grid-cols-[1fr_120px_120px_auto] items-end gap-2 rounded-xl bg-slate-50 p-3"><Select value={horario.diaSemana} onChange={(e) => update(index, 'diaSemana', Number(e.target.value))} aria-label="Dia da semana">{diasSemana.map((dia, diaIndex) => <option key={dia} value={diaIndex}>{dia}</option>)}</Select><Input type="time" value={String(horario.horaInicio).slice(0, 5)} onChange={(e) => update(index, 'horaInicio', e.target.value)} aria-label="Hora inicial" /><Input type="time" value={String(horario.horaFim).slice(0, 5)} onChange={(e) => update(index, 'horaFim', e.target.value)} aria-label="Hora final" /><button type="button" className="icon-button text-red-500" onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remover horário"><Trash2 size={16} /></button></div>)}<Button type="button" variant="secondary" size="sm" onClick={() => onChange([...value, { diaSemana: 1, horaInicio: '08:00', horaFim: '18:00' }])}><Plus size={14} /> Adicionar horário</Button></div>
}
