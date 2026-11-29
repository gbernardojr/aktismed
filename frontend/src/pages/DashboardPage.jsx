import { useQuery } from '@tanstack/react-query'
import { Activity, ArrowUpRight, CalendarDays, FileCheck2, Stethoscope, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { formatDateTime, statusLabels, statusTone } from '../lib/format'
import { Badge, Card, ErrorMessage, PageHeader } from '../components/ui'

const cards = [
  { key: 'agendamentos', label: 'Agendamentos', icon: CalendarDays, to: '/agendamentos', tone: 'bg-blue-50 text-blue-600' },
  { key: 'pacientes', label: 'Pacientes', icon: Users, to: '/pacientes', tone: 'bg-violet-50 text-violet-600' },
  { key: 'laudos', label: 'Laudos', icon: FileCheck2, to: '/laudos', tone: 'bg-amber-50 text-amber-600' },
  { key: 'medicos', label: 'Médicos ativos', icon: Stethoscope, to: '/cadastros/medicos', tone: 'bg-brand-50 text-brand-600' },
]

export default function DashboardPage() {
  const { profile, selectedClinicId } = useAuth()
  const superAdmin = profile?.tipo === 'super_admin'

  const agendamentos = useQuery({ queryKey: ['dashboard', 'agendamentos', selectedClinicId], queryFn: () => api.get('/agendamentos'), enabled: !superAdmin || Boolean(selectedClinicId) })
  const laudos = useQuery({ queryKey: ['dashboard', 'laudos', selectedClinicId], queryFn: () => api.get('/laudos'), enabled: !superAdmin || Boolean(selectedClinicId) })
  const medicos = useQuery({ queryKey: ['dashboard', 'medicos', selectedClinicId], queryFn: () => api.get('/medicos'), enabled: !superAdmin || Boolean(selectedClinicId) })
  const pacientes = useQuery({ queryKey: ['dashboard', 'pacientes', selectedClinicId], queryFn: () => api.get('/pacientes'), enabled: !superAdmin || Boolean(selectedClinicId) })
  const clinicas = useQuery({ queryKey: ['dashboard', 'clinicas'], queryFn: () => api.get('/clinicas'), enabled: superAdmin })
  const faturas = useQuery({ queryKey: ['dashboard', 'faturas'], queryFn: () => api.get('/saas/faturas'), enabled: superAdmin })

  const queries = { agendamentos, laudos, medicos, pacientes }
  const loading = Object.values(queries).some((query) => query.isLoading)
  const error = Object.values(queries).find((query) => query.error)?.error
  const recentes = agendamentos.data?.slice(0, 6) || []
  const pendentes = laudos.data?.filter((laudo) => laudo.status === 'pendente_aprovacao').length || 0

  return (
    <>
      <PageHeader
        title={superAdmin ? 'Visão geral da plataforma' : `Olá, ${profile?.nome?.split(' ')[0] || 'equipe'}`}
        description={superAdmin ? 'Acompanhe clínicas e a operação do SaaS.' : 'Este é o resumo da sua clínica hoje.'}
        actions={<Link className="btn btn-primary btn-md" to="/agendamentos"><CalendarDays size={17} /> Novo agendamento</Link>}
      />

      {superAdmin && !selectedClinicId && (
        <div className="mb-6 rounded-2xl border border-brand-100 bg-brand-50 px-5 py-4 text-sm text-brand-800">
          Selecione uma clínica no topo da página para visualizar os indicadores operacionais.
        </div>
      )}

      {error && <ErrorMessage error={error} />}

      {superAdmin ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Clínicas cadastradas" value={clinicas.data?.length ?? '—'} icon={Activity} loading={clinicas.isLoading} />
          <Metric label="Clínicas ativas" value={clinicas.data?.filter((clinica) => clinica.ativa).length ?? '—'} icon={Stethoscope} loading={clinicas.isLoading} />
          <Metric label="Faturas emitidas" value={faturas.data?.length ?? '—'} icon={FileCheck2} loading={faturas.isLoading} />
          <Metric label="Faturas pagas" value={faturas.data?.filter((fatura) => fatura.status === 'paga').length ?? '—'} icon={Activity} loading={faturas.isLoading} />
        </div>
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ key, label, icon: Icon, to, tone }) => (
            <Metric key={key} label={label} value={loading ? '—' : queries[key].data?.length ?? 0} icon={Icon} loading={loading} to={to} tone={tone} />
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div><h2 className="font-semibold text-ink">Agendamentos recentes</h2><p className="mt-0.5 text-xs text-slate-500">Últimos registros da agenda</p></div>
            <Link to="/agendamentos" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Ver todos</Link>
          </div>
          {recentes.length ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Paciente</th><th>Exame</th><th>Horário</th><th>Status</th></tr></thead>
                <tbody>{recentes.map((item) => (
                  <tr key={item.id}>
                    <td className="font-medium text-slate-800">{item.pacienteNome}</td>
                    <td>{item.exameDescricao}</td>
                    <td className="whitespace-nowrap">{formatDateTime(item.dataHoraInicio)}</td>
                    <td><Badge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</Badge></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <div className="px-5 py-12 text-center text-sm text-slate-500">{loading ? 'Carregando agenda...' : 'Nenhum agendamento encontrado.'}</div>}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-ink">Fluxo de laudos</h2>
            <Link to="/laudos" className="icon-button" aria-label="Abrir laudos"><ArrowUpRight size={18} /></Link>
          </div>
          <div className="mt-6 rounded-2xl bg-amber-50 p-5">
            <p className="text-sm font-medium text-amber-800">Aguardando aprovação médica</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-amber-900">{loading ? '—' : pendentes}</p>
            <p className="mt-2 text-xs leading-relaxed text-amber-700">Laudos digitados ficam pendentes até a assinatura do médico responsável.</p>
          </div>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center gap-3 text-slate-600"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold">1</span> Digitação e revisão do conteúdo</div>
            <div className="flex items-center gap-3 text-slate-600"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold">2</span> Aprovação do médico responsável</div>
            <div className="flex items-center gap-3 text-slate-600"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">3</span> Assinatura e liberação</div>
          </div>
        </Card>
      </div>
    </>
  )
}

function Metric({ label, value, icon: Icon, loading, to, tone = 'bg-slate-100 text-slate-600' }) {
  const content = (
    <>
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={19} /></div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-ink">{loading ? '...' : value}</p>
    </>
  )
  return to ? <Link to={to}><Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-lg">{content}</Card></Link> : <Card className="h-full p-5">{content}</Card>
}
