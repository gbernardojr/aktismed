import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FilePlus2, UserRound, Users } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'
import { Badge, Button, Card, EmptyState, ErrorMessage, Modal, PageHeader, SearchInput } from '../components/ui'

export default function PacientesPage() {
  const { profile, selectedClinicId, hasPermission } = useAuth()
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const [viewing, setViewing] = useState(null)
  const superAdmin = profile?.tipo === 'super_admin'
  const canCreateLaudo = hasPermission('laudos.escrever')

  const list = useQuery({ queryKey: ['pacientes', selectedClinicId], queryFn: () => api.get('/pacientes') })
  const filtered = useMemo(() => {
    const term = busca.trim().toLocaleLowerCase('pt-BR')
    if (!term) return list.data || []
    return (list.data || []).filter((item) => [item.nomeCompleto, item.cpf, item.cns, item.telefone, item.email]
      .some((value) => value?.toLocaleLowerCase('pt-BR').includes(term)))
  }, [list.data, busca])

  function novoLaudo(pacienteId) {
    navigate(`/laudos?novo=1&paciente=${encodeURIComponent(pacienteId)}`)
  }

  return (
    <>
      <PageHeader title="Pacientes" description="Consulte os pacientes cadastrados durante o check-in." />
      {superAdmin && !selectedClinicId && <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">Selecione uma clínica para consultar seus pacientes.</div>}
      <ErrorMessage error={list.error} onRetry={list.refetch} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MiniMetric label="Pacientes cadastrados" value={(list.data || []).length} icon={Users} />
        <MiniMetric label="Cadastros ativos" value={(list.data || []).filter((item) => item.ativo).length} icon={UserRound} />
        <MiniMetric label="Com CPF ou CNS" value={(list.data || []).filter((item) => item.cpf || item.cns).length} icon={FilePlus2} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar por nome, CPF, CNS ou telefone..." />
          <span className="text-xs text-slate-500">{filtered.length} paciente(s)</span>
        </div>
        {list.isLoading ? <div className="p-10 text-center text-sm text-slate-500">Carregando pacientes...</div> : filtered.length === 0 ? (
          <EmptyState title="Nenhum paciente encontrado" description={busca ? 'Tente outro termo de busca.' : 'O cadastro do paciente é concluído no check-in de um agendamento.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Paciente</th><th>Nascimento</th><th>CPF / CNS</th><th>Contato</th><th>Município</th><th>Status</th><th className="text-right">Ações</th></tr></thead>
              <tbody>{filtered.map((item) => (
                <tr key={item.id}>
                  <td><span className="font-medium text-slate-800">{item.nomeCompleto}</span><p className="mt-1 text-xs text-slate-400">{item.sexoDescricao || 'Sexo não informado'}</p></td>
                  <td className="whitespace-nowrap">{formatDate(item.dataNascimento)}</td>
                  <td><span className="font-mono text-xs">{item.cpf || item.cns || '—'}</span>{item.cpf && item.cns && <p className="mt-1 font-mono text-[11px] text-slate-400">{item.cns}</p>}</td>
                  <td><span>{item.telefone || '—'}</span>{item.email && <p className="mt-1 text-xs text-slate-400">{item.email}</p>}</td>
                  <td>{item.municipio ? `${item.municipio}${item.uf ? ` / ${item.uf}` : ''}` : '—'}</td>
                  <td><Badge tone={item.ativo ? 'green' : 'slate'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge></td>
                  <td><div className="flex justify-end gap-1">
                    <Button size="sm" variant="secondary" onClick={() => setViewing(item)}>Detalhes</Button>
                    {canCreateLaudo && <button className="icon-button text-brand-600" onClick={() => novoLaudo(item.id)} aria-label={`Criar laudo para ${item.nomeCompleto}`}><FilePlus2 size={17} /></button>}
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      {viewing && <PacienteDetalhes item={viewing} canCreateLaudo={canCreateLaudo} onNovoLaudo={() => novoLaudo(viewing.id)} onClose={() => setViewing(null)} />}
    </>
  )
}

function MiniMetric({ label, value, icon: Icon }) {
  return <Card className="flex items-center justify-between p-4"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-semibold text-ink">{value}</p></div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={21} /></span></Card>
}

function PacienteDetalhes({ item, canCreateLaudo, onNovoLaudo, onClose }) {
  const dados = [
    ['Nome completo', item.nomeCompleto],
    ['Data de nascimento', formatDate(item.dataNascimento)],
    ['Sexo', item.sexoDescricao || '—'],
    ['CPF', item.cpf || '—'],
    ['CNS', item.cns || '—'],
    ['Telefone', item.telefone || '—'],
    ['E-mail', item.email || '—'],
    ['Município', item.municipio ? `${item.municipio}${item.uf ? ` / ${item.uf}` : ''}` : '—'],
    ['Status', item.ativo ? 'Ativo' : 'Inativo'],
  ]
  return (
    <Modal open onClose={onClose} title="Detalhes do paciente" description="Dados cadastrais isolados pela clínica.">
      <dl className="grid gap-4 sm:grid-cols-2">{dados.map(([label, value]) => <div key={label} className="border-b border-slate-100 pb-3"><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt><dd className="mt-1 break-words text-sm font-medium text-slate-800">{value}</dd></div>)}</dl>
      <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-5"><Button variant="secondary" onClick={onClose}>Fechar</Button>{canCreateLaudo && <Button onClick={onNovoLaudo}><FilePlus2 size={16} /> Criar laudo</Button>}</div>
    </Modal>
  )
}
