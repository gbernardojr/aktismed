import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, ArrowLeft, ArrowRight, Building2, CheckCircle2, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button, Card, ErrorMessage, Field, Input } from '../components/ui'

const initialClinica = {
  razaoSocial: '', nomeFantasia: '', cnpj: '', adminNome: '', adminCpf: '', adminTelefone: '',
  inscricaoEstadual: '', inscricaoMunicipal: '', cnes: '', registroAns: '', cep: '', logradouro: '',
  numero: '', complemento: '', bairro: '', municipio: '', uf: '', codigoIbgeMunicipio: '',
  telefone: '', email: '', site: '', responsavelLegalNome: '', responsavelLegalCpf: '',
  responsavelLegalEmail: '', responsavelLegalTelefone: '', responsavelTecnicoNome: '',
  responsavelTecnicoCpf: '', responsavelTecnicoConselhoId: null,
  responsavelTecnicoConselhoNumero: '', responsavelTecnicoUf: '',
}

export default function RegistrarClinicaPage() {
  const { session, profile, signUp, registerClinic } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(session ? 1 : 0)
  const [account, setAccount] = useState({ nome: profile?.nome || '', email: profile?.email || session?.user?.email || '', password: '' })
  const [clinica, setClinica] = useState({ ...initialClinica, adminNome: profile?.nome || '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmationSent, setConfirmationSent] = useState(false)

  async function createAccount(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await signUp(account)
      if (!data.session) {
        setConfirmationSent(true)
      } else {
        setClinica((current) => ({ ...current, adminNome: account.nome }))
        setStep(1)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function submitClinic(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await registerClinic({ ...clinica, adminTelefone: clinica.adminTelefone || null })
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (confirmationSent) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <Card className="w-full max-w-lg p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Mail size={26} /></div>
          <h1 className="mt-6 text-2xl font-semibold text-ink">Confirme seu e-mail</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">Enviamos um link de confirmação para <strong>{account.email}</strong>. Após confirmar, entre novamente para concluir o cadastro da clínica.</p>
          <Button className="mt-6 w-full" onClick={() => navigate('/login')}>Ir para o login</Button>
        </Card>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex items-center justify-between">
          <Link to="/login" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><Activity size={22} /></span>
            <span className="text-xl font-bold tracking-tight text-ink">AktisMed</span>
          </Link>
          {session && <Button variant="ghost" size="sm" onClick={() => navigate('/')}><ArrowLeft size={15} /> Voltar</Button>}
        </header>

        <div className="mb-6 flex items-center gap-3">
          {[{ icon: UserRound, label: 'Sua conta' }, { icon: Building2, label: 'Dados da clínica' }].map(({ icon: Icon, label }, index) => (
            <div key={label} className="flex flex-1 items-center gap-3">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${index <= step ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{index < step ? <CheckCircle2 size={17} /> : <Icon size={17} />}</div>
              <span className={`hidden text-sm font-medium sm:block ${index <= step ? 'text-slate-800' : 'text-slate-400'}`}>{label}</span>
              {index === 0 && <div className={`h-px flex-1 ${step >= 1 ? 'bg-brand-500' : 'bg-slate-200'}`} />}
            </div>
          ))}
        </div>

        {step === 0 ? (
          <Card className="mx-auto max-w-xl p-6 sm:p-8">
            <div className="mb-6"><h1 className="text-2xl font-semibold tracking-tight text-ink">Crie sua conta</h1><p className="mt-2 text-sm text-slate-500">Você será o administrador da nova clínica.</p></div>
            <form onSubmit={createAccount} className="space-y-4">
              {error && <ErrorMessage error={{ message: error }} />}
              <Field label="Nome completo" required><Input required minLength={3} value={account.nome} onChange={(e) => setAccount({ ...account, nome: e.target.value })} autoComplete="name" /></Field>
              <Field label="E-mail" required><Input required type="email" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} autoComplete="email" /></Field>
              <Field label="Senha" required hint="Use pelo menos 8 caracteres."><Input required type="password" minLength={8} value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} autoComplete="new-password" /></Field>
              <Button type="submit" size="lg" loading={loading} className="w-full">Continuar <ArrowRight size={17} /></Button>
            </form>
            <p className="mt-5 text-center text-sm text-slate-500">Já tem conta? <Link to="/login" className="font-semibold text-brand-600">Entrar</Link></p>
          </Card>
        ) : (
          <form onSubmit={submitClinic} className="space-y-5">
            {error && <ErrorMessage error={{ message: error }} />}
            <Card className="p-5 sm:p-6">
              <SectionTitle icon={Building2} title="Identificação da clínica" description="Campos obrigatórios para ativar o ambiente." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Razão social" required><Input required minLength={3} value={clinica.razaoSocial} onChange={(e) => setClinica({ ...clinica, razaoSocial: e.target.value })} /></Field>
                <Field label="Nome fantasia" required><Input required minLength={2} value={clinica.nomeFantasia} onChange={(e) => setClinica({ ...clinica, nomeFantasia: e.target.value })} /></Field>
                <Field label="CNPJ" required><Input required value={clinica.cnpj} onChange={(e) => setClinica({ ...clinica, cnpj: e.target.value })} placeholder="00.000.000/0000-00" /></Field>
                <Field label="Telefone"><Input value={clinica.telefone} onChange={(e) => setClinica({ ...clinica, telefone: e.target.value })} /></Field>
                <Field label="E-mail institucional"><Input type="email" value={clinica.email} onChange={(e) => setClinica({ ...clinica, email: e.target.value })} /></Field>
                <Field label="Site"><Input value={clinica.site} onChange={(e) => setClinica({ ...clinica, site: e.target.value })} /></Field>
                <Field label="Inscrição estadual"><Input value={clinica.inscricaoEstadual} onChange={(e) => setClinica({ ...clinica, inscricaoEstadual: e.target.value })} /></Field>
                <Field label="Inscrição municipal"><Input value={clinica.inscricaoMunicipal} onChange={(e) => setClinica({ ...clinica, inscricaoMunicipal: e.target.value })} /></Field>
                <Field label="CNES"><Input value={clinica.cnes} onChange={(e) => setClinica({ ...clinica, cnes: e.target.value })} /></Field>
                <Field label="Registro ANS"><Input value={clinica.registroAns} onChange={(e) => setClinica({ ...clinica, registroAns: e.target.value })} /></Field>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <SectionTitle icon={UserRound} title="Administrador" description="Responsável por gerenciar usuários e permissões." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nome completo" required><Input required value={clinica.adminNome} onChange={(e) => setClinica({ ...clinica, adminNome: e.target.value })} /></Field>
                <Field label="CPF" required><Input required value={clinica.adminCpf} onChange={(e) => setClinica({ ...clinica, adminCpf: e.target.value })} /></Field>
                <Field label="Telefone"><Input value={clinica.adminTelefone} onChange={(e) => setClinica({ ...clinica, adminTelefone: e.target.value })} /></Field>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <SectionTitle title="Endereço" description="Dados usados em guias e documentos TISS." />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="CEP"><Input value={clinica.cep} onChange={(e) => setClinica({ ...clinica, cep: e.target.value })} /></Field>
                <Field label="Logradouro" className="sm:col-span-2"><Input value={clinica.logradouro} onChange={(e) => setClinica({ ...clinica, logradouro: e.target.value })} /></Field>
                <Field label="Número"><Input value={clinica.numero} onChange={(e) => setClinica({ ...clinica, numero: e.target.value })} /></Field>
                <Field label="Complemento"><Input value={clinica.complemento} onChange={(e) => setClinica({ ...clinica, complemento: e.target.value })} /></Field>
                <Field label="Bairro"><Input value={clinica.bairro} onChange={(e) => setClinica({ ...clinica, bairro: e.target.value })} /></Field>
                <Field label="Município"><Input value={clinica.municipio} onChange={(e) => setClinica({ ...clinica, municipio: e.target.value })} /></Field>
                <Field label="UF"><Input maxLength={2} value={clinica.uf} onChange={(e) => setClinica({ ...clinica, uf: e.target.value.toUpperCase() })} /></Field>
                <Field label="Código IBGE"><Input value={clinica.codigoIbgeMunicipio} onChange={(e) => setClinica({ ...clinica, codigoIbgeMunicipio: e.target.value })} /></Field>
              </div>
            </Card>

            <details className="rounded-2xl border border-slate-200 bg-white p-5">
              <summary className="cursor-pointer text-sm font-semibold text-slate-700">Responsáveis legal e técnico (opcional)</summary>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Responsável legal"><Input value={clinica.responsavelLegalNome} onChange={(e) => setClinica({ ...clinica, responsavelLegalNome: e.target.value })} /></Field>
                <Field label="CPF do responsável legal"><Input value={clinica.responsavelLegalCpf} onChange={(e) => setClinica({ ...clinica, responsavelLegalCpf: e.target.value })} /></Field>
                <Field label="E-mail do responsável legal"><Input type="email" value={clinica.responsavelLegalEmail} onChange={(e) => setClinica({ ...clinica, responsavelLegalEmail: e.target.value })} /></Field>
                <Field label="Telefone do responsável legal"><Input value={clinica.responsavelLegalTelefone} onChange={(e) => setClinica({ ...clinica, responsavelLegalTelefone: e.target.value })} /></Field>
                <Field label="Responsável técnico"><Input value={clinica.responsavelTecnicoNome} onChange={(e) => setClinica({ ...clinica, responsavelTecnicoNome: e.target.value })} /></Field>
                <Field label="CPF do responsável técnico"><Input value={clinica.responsavelTecnicoCpf} onChange={(e) => setClinica({ ...clinica, responsavelTecnicoCpf: e.target.value })} /></Field>
                <Field label="Número no conselho"><Input value={clinica.responsavelTecnicoConselhoNumero} onChange={(e) => setClinica({ ...clinica, responsavelTecnicoConselhoNumero: e.target.value })} /></Field>
                <Field label="UF do conselho"><Input maxLength={2} value={clinica.responsavelTecnicoUf} onChange={(e) => setClinica({ ...clinica, responsavelTecnicoUf: e.target.value.toUpperCase() })} /></Field>
              </div>
            </details>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              {!session && <Button type="button" variant="secondary" onClick={() => setStep(0)}><ArrowLeft size={16} /> Voltar</Button>}
              <Button type="submit" size="lg" loading={loading} className="sm:ml-auto"><ShieldCheck size={17} /> Criar clínica e ativar conta</Button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}

function SectionTitle({ icon: Icon, title, description }) {
  return <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">{Icon && <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={18} /></span>}<div><h2 className="font-semibold text-ink">{title}</h2><p className="mt-0.5 text-xs text-slate-500">{description}</p></div></div>
}
