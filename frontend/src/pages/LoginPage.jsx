import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, ArrowRight, Check, Eye, EyeOff, LockKeyhole, ShieldCheck, Stethoscope } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button, Field, Input } from '../components/ui'

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email.trim(), password)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border-[70px] border-white/5" />
        <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-700"><Activity size={25} /></div>
          <span className="text-xl font-bold tracking-tight">AktisMed</span>
        </div>
        <div className="relative max-w-lg">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-brand-50"><ShieldCheck size={14} /> Plataforma multi-clínica</span>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight">A gestão da sua clínica, conectada de ponta a ponta.</h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-brand-100/80">Da recepção ao laudo assinado, organize agendas, pacientes e equipes em um só lugar.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {['Agenda e check-in integrados', 'Laudos com aprovação médica', 'Isolamento por clínica', 'Faturamento SaaS automatizado'].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-brand-50"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10"><Check size={12} /></span>{item}</div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-brand-100/60">Tecnologia para cuidar de quem cuida.</p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><Activity size={22} /></div>
            <span className="text-xl font-bold tracking-tight text-ink">AktisMed</span>
          </div>
          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><LockKeyhole size={22} /></div>
            <h2 className="text-3xl font-semibold tracking-tight text-ink">Bem-vindo de volta</h2>
            <p className="mt-2 text-sm text-slate-500">Acesse sua conta para continuar.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
            <Field label="E-mail" required>
              <Input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@clinica.com.br" required />
            </Field>
            <Field label="Senha" required>
              <div className="relative">
                <Input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Sua senha" required className="pr-11" />
                <button type="button" className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </Field>
            <Button type="submit" size="lg" loading={loading} className="w-full">Entrar <ArrowRight size={17} /></Button>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">Ainda não tem uma clínica cadastrada? <Link to="/cadastrar-clinica" className="font-semibold text-brand-600 hover:text-brand-700">Criar conta</Link></p>
          <div className="mt-10 flex items-center justify-center gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400"><Stethoscope size={14} /> Ambiente seguro para dados de saúde</div>
        </div>
      </section>
    </main>
  )
}
