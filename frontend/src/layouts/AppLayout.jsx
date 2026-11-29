import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity, Building2, CalendarDays, ChevronDown, ClipboardList,
  FileCheck2, FileText, LayoutDashboard, LogOut, Menu, Microscope,
  Settings2, ShieldCheck, Stethoscope, Users, Wrench, X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { Badge, Button } from '../components/ui'

const navigation = [
  { label: 'Visão geral', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, permission: null },
  ] },
  { label: 'Operação', items: [
    { to: '/agendamentos', label: 'Agendamentos', icon: CalendarDays, permission: 'agendamentos.ler' },
    { to: '/pacientes', label: 'Pacientes', icon: Users, permission: 'pacientes.ler' },
    { to: '/laudos', label: 'Laudos', icon: FileCheck2, permission: 'laudos.ler' },
  ] },
  { label: 'Cadastros', items: [
    { to: '/cadastros/medicos', label: 'Médicos', icon: Stethoscope, permission: 'cadastros.ler' },
    { to: '/cadastros/solicitantes', label: 'Solicitantes', icon: ClipboardList, permission: 'cadastros.ler' },
    { to: '/cadastros/colaboradores', label: 'Colaboradores', icon: Users, permission: 'usuarios.ler' },
    { to: '/cadastros/equipamentos', label: 'Equipamentos', icon: Wrench, permission: 'cadastros.ler' },
    { to: '/cadastros/exames', label: 'Exames e TUSS', icon: Microscope, permission: 'cadastros.ler' },
    { to: '/cadastros/templates', label: 'Templates de laudo', icon: FileText, permission: 'cadastros.ler' },
    { to: '/cadastros/agendas', label: 'Agendas', icon: CalendarDays, permission: 'agendas.ler' },
  ] },
  { label: 'Administração', items: [
    { to: '/clinica', label: 'Minha clínica', icon: Building2, permission: 'clinica.ler' },
    { to: '/saas', label: 'Faturamento SaaS', icon: Settings2, permission: 'saas.gerenciar', superAdmin: true },
  ] },
]

export default function AppLayout() {
  const { profile, signOut, selectedClinicId, selectClinic } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [clinicas, setClinicas] = useState([])
  const superAdmin = profile?.tipo === 'super_admin'

  useEffect(() => {
    if (!superAdmin) return
    api.get('/clinicas').then(setClinicas).catch(() => setClinicas([]))
  }, [superAdmin])

  const allowedNavigation = navigation.map((group) => ({
    ...group,
    items: group.items.filter((item) => (!item.permission || profile?.permissoes?.includes(item.permission))
      && (!item.superAdmin || superAdmin)),
  })).filter((group) => group.items.length)

  return (
    <div className="min-h-screen bg-[#f5f7f6]">
      {mobileOpen && <button className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" aria-label="Fechar menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><Activity size={23} /></div>
          <div>
            <div className="text-lg font-bold tracking-tight text-ink">AktisMed</div>
            <div className="text-[11px] font-medium uppercase tracking-[.18em] text-brand-600">Gestão em saúde</div>
          </div>
          <button className="icon-button ml-auto lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Fechar menu"><X size={20} /></button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {allowedNavigation.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">{group.label}</p>
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
                    <Icon size={18} className={({ isActive }) => isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'} />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {profile?.nome?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{profile?.nome}</p>
              <p className="truncate text-xs text-slate-500">{profile?.email}</p>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start" onClick={signOut}><LogOut size={17} /> Sair</Button>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-20 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button className="icon-button lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Abrir menu"><Menu size={21} /></button>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Ambiente</p>
            <p className="truncate text-sm font-semibold text-slate-700">{profile?.clinicaNome || (superAdmin ? 'Painel Super Admin' : 'AktisMed')}</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {superAdmin && (
              <div className="relative">
                <select
                  className="h-10 max-w-[220px] appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-600 outline-none focus:border-brand-500"
                  value={selectedClinicId || ''}
                  onChange={(event) => selectClinic(event.target.value || null)}
                  aria-label="Selecionar clínica"
                >
                  <option value="">Todas as clínicas</option>
                  {clinicas.map((clinica) => <option key={clinica.id} value={clinica.id}>{clinica.nomeFantasia}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-3 text-slate-400" />
              </div>
            )}
            {superAdmin && <Badge tone="green"><ShieldCheck size={12} className="mr-1" /> Super Admin</Badge>}
            {!superAdmin && profile?.funcao && <Badge>{profile.funcao.replaceAll('_', ' ')}</Badge>}
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
