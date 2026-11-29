const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function parseDate(value) {
  if (!value) return null
  const dateOnly = typeof value === 'string' ? value.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export const formatDate = (value) => {
  const date = parseDate(value)
  return date ? dateFormatter.format(date) : '—'
}
export const formatDateTime = (value) => {
  const date = parseDate(value)
  return date ? dateTimeFormatter.format(date) : '—'
}
export const formatCurrency = (value) => currencyFormatter.format(Number(value || 0))
export const formatCompetencia = (value) => {
  const date = parseDate(value)
  return date ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date) : '—'
}

export const statusLabels = {
  pre_agendado: 'Pré-agendado',
  confirmado: 'Confirmado',
  check_in: 'Check-in realizado',
  atendido: 'Atendido',
  cancelado: 'Cancelado',
  rascunho: 'Rascunho',
  pendente_aprovacao: 'Pendente de aprovação',
  assinado: 'Assinado',
  emitida: 'Guia emitida',
  assinada_paciente: 'Assinada pelo paciente',
  cancelada: 'Cancelada',
  aberta: 'Em aberto',
  paga: 'Paga',
  vencida: 'Vencida',
}

export const statusTone = (status) => {
  if (['assinado', 'paga', 'atendido', 'assinada_paciente'].includes(status)) return 'green'
  if (['cancelado', 'cancelada', 'vencida'].includes(status)) return 'red'
  if (['pendente_aprovacao', 'pre_agendado'].includes(status)) return 'amber'
  if (['check_in', 'confirmado', 'emitida'].includes(status)) return 'blue'
  return 'slate'
}
