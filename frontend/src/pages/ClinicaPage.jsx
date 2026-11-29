import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Save } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { Button, Card, ErrorMessage, Field, Input, PageHeader, Select } from '../components/ui'

const initial = {
  razaoSocial: '', nomeFantasia: '', cnpj: '', inscricaoEstadual: '', inscricaoMunicipal: '',
  cnes: '', registroAns: '', cep: '', logradouro: '', numero: '', complemento: '', bairro: '',
  municipio: '', uf: '', codigoIbgeMunicipio: '', telefone: '', email: '', site: '',
  responsavelLegalNome: '', responsavelLegalCpf: '', responsavelLegalEmail: '', responsavelLegalTelefone: '',
  responsavelTecnicoNome: '', responsavelTecnicoCpf: '', responsavelTecnicoConselhoId: '',
  responsavelTecnicoConselhoNumero: '', responsavelTecnicoUf: '', ativa: true,
}

export default function ClinicaPage() {
  const { profile, selectedClinicId } = useAuth()
  const superAdmin = profile?.tipo === 'super_admin'
  const enabled = !superAdmin || Boolean(selectedClinicId)
  const clinica = useQuery({ queryKey: ['clinica', selectedClinicId], queryFn: () => api.get('/clinicas/atual'), enabled })
  const conselhos = useQuery({ queryKey: ['dominios', 'conselhos'], queryFn: () => api.get('/dominios/conselhos'), enabled })

  if (!enabled) return <SelectionRequired />

  return (
    <>
      <PageHeader title="Minha clínica" description="Dados cadastrais, regulatórios e responsáveis técnicos." />
      <ErrorMessage error={clinica.error} onRetry={clinica.refetch} />
      {clinica.isLoading ? <Card className="p-8 text-sm text-slate-500">Carregando dados da clínica...</Card> : clinica.data && (
        <ClinicForm key={`${clinica.data.id}-${clinica.data.atualizadoEm || ''}`} initialData={clinica.data} conselhos={conselhos.data || []} />
      )}
    </>
  )
}

function ClinicForm({ initialData, conselhos }) {
  const [form, setForm] = useState({ ...initial, ...initialData })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const queryClient = useQueryClient()

  const set = (name, value) => { setForm((current) => ({ ...current, [name]: value })); setSaved(false) }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.put('/clinicas/atual', { ...form, responsavelTecnicoConselhoId: form.responsavelTecnicoConselhoId || null })
      setSaved(true)
      queryClient.invalidateQueries({ queryKey: ['clinica'] })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {error && <ErrorMessage error={{ message: error }} />}
      {saved && <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Dados da clínica atualizados com sucesso.</div>}
      <FormSection icon={Building2} title="Identificação" description="Razão social e registros TISS/regulatórios.">
        <Field label="Razão social" required><Input required value={form.razaoSocial} onChange={(e) => set('razaoSocial', e.target.value)} /></Field>
        <Field label="Nome fantasia" required><Input required value={form.nomeFantasia} onChange={(e) => set('nomeFantasia', e.target.value)} /></Field>
        <Field label="CNPJ" required><Input required value={form.cnpj} onChange={(e) => set('cnpj', e.target.value)} placeholder="00.000.000/0000-00" /></Field>
        <Field label="Inscrição estadual"><Input value={form.inscricaoEstadual || ''} onChange={(e) => set('inscricaoEstadual', e.target.value)} /></Field>
        <Field label="Inscrição municipal"><Input value={form.inscricaoMunicipal || ''} onChange={(e) => set('inscricaoMunicipal', e.target.value)} /></Field>
        <Field label="CNES"><Input value={form.cnes || ''} onChange={(e) => set('cnes', e.target.value)} /></Field>
        <Field label="Registro ANS"><Input value={form.registroAns || ''} onChange={(e) => set('registroAns', e.target.value)} /></Field>
        <Field label="Clínica ativa"><label className="flex min-h-11 items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.ativa} onChange={(e) => set('ativa', e.target.checked)} className="h-4 w-4 rounded accent-brand-600" /> Ativa</label></Field>
      </FormSection>

      <FormSection title="Endereço e contato">
        <Field label="CEP"><Input value={form.cep || ''} onChange={(e) => set('cep', e.target.value)} /></Field>
        <Field label="Logradouro" className="sm:col-span-2"><Input value={form.logradouro || ''} onChange={(e) => set('logradouro', e.target.value)} /></Field>
        <Field label="Número"><Input value={form.numero || ''} onChange={(e) => set('numero', e.target.value)} /></Field>
        <Field label="Complemento"><Input value={form.complemento || ''} onChange={(e) => set('complemento', e.target.value)} /></Field>
        <Field label="Bairro"><Input value={form.bairro || ''} onChange={(e) => set('bairro', e.target.value)} /></Field>
        <Field label="Município"><Input value={form.municipio || ''} onChange={(e) => set('municipio', e.target.value)} /></Field>
        <Field label="UF"><Input maxLength={2} value={form.uf || ''} onChange={(e) => set('uf', e.target.value.toUpperCase())} /></Field>
        <Field label="Código IBGE"><Input value={form.codigoIbgeMunicipio || ''} onChange={(e) => set('codigoIbgeMunicipio', e.target.value)} /></Field>
        <Field label="Telefone"><Input value={form.telefone || ''} onChange={(e) => set('telefone', e.target.value)} /></Field>
        <Field label="E-mail"><Input type="email" value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Site"><Input value={form.site || ''} onChange={(e) => set('site', e.target.value)} /></Field>
      </FormSection>

      <FormSection title="Responsável legal">
        <Field label="Nome"><Input value={form.responsavelLegalNome || ''} onChange={(e) => set('responsavelLegalNome', e.target.value)} /></Field>
        <Field label="CPF"><Input value={form.responsavelLegalCpf || ''} onChange={(e) => set('responsavelLegalCpf', e.target.value)} /></Field>
        <Field label="E-mail"><Input type="email" value={form.responsavelLegalEmail || ''} onChange={(e) => set('responsavelLegalEmail', e.target.value)} /></Field>
        <Field label="Telefone"><Input value={form.responsavelLegalTelefone || ''} onChange={(e) => set('responsavelLegalTelefone', e.target.value)} /></Field>
      </FormSection>

      <FormSection title="Responsável técnico">
        <Field label="Nome"><Input value={form.responsavelTecnicoNome || ''} onChange={(e) => set('responsavelTecnicoNome', e.target.value)} /></Field>
        <Field label="CPF"><Input value={form.responsavelTecnicoCpf || ''} onChange={(e) => set('responsavelTecnicoCpf', e.target.value)} /></Field>
        <Field label="Conselho"><Select value={form.responsavelTecnicoConselhoId || ''} onChange={(e) => set('responsavelTecnicoConselhoId', e.target.value)}><option value="">Selecione</option>{conselhos.map((item) => <option key={item.id} value={item.id}>{item.descricao}</option>)}</Select></Field>
        <Field label="Número no conselho"><Input value={form.responsavelTecnicoConselhoNumero || ''} onChange={(e) => set('responsavelTecnicoConselhoNumero', e.target.value)} /></Field>
        <Field label="UF do conselho"><Input maxLength={2} value={form.responsavelTecnicoUf || ''} onChange={(e) => set('responsavelTecnicoUf', e.target.value.toUpperCase())} /></Field>
      </FormSection>

      <div className="flex justify-end"><Button type="submit" loading={saving}><Save size={17} /> Salvar alterações</Button></div>
    </form>
  )
}

function FormSection({ title, description, icon: Icon, children }) {
  return <Card className="p-5 sm:p-6"><div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">{Icon && <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={18} /></span>}<div><h2 className="font-semibold text-ink">{title}</h2>{description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}</div></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div></Card>
}

function SelectionRequired() {
  return <Card className="p-10 text-center"><Building2 className="mx-auto text-brand-500" size={30} /><h2 className="mt-4 font-semibold text-ink">Selecione uma clínica</h2><p className="mt-2 text-sm text-slate-500">Use o seletor no topo da página para editar os dados de uma clínica.</p></Card>
}
