import { describe, expect, it } from 'vitest'
import { formatCompetencia, formatCurrency, formatDate, statusLabels, statusTone } from './format'

describe('formatadores', () => {
  it('formata DateOnly sem deslocamento de fuso', () => {
    expect(formatDate('2026-11-29')).toBe('29/11/2026')
  })

  it('retorna traço para datas ausentes ou inválidas', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate('data inválida')).toBe('—')
  })

  it('formata valores monetários em reais', () => {
    expect(formatCurrency(1234.5)).toContain('R$')
    expect(formatCurrency(1234.5)).toContain('1.234,50')
  })

  it('formata a competência mensal', () => {
    expect(formatCompetencia('2026-11-01')).toContain('novembro')
    expect(formatCompetencia('2026-11-01')).toContain('2026')
  })

  it('usa os status reais da API', () => {
    expect(statusLabels.atendido).toBe('Atendido')
    expect(statusLabels.aberta).toBe('Em aberto')
    expect(statusTone('pendente_aprovacao')).toBe('amber')
    expect(statusTone('check_in')).toBe('blue')
    expect(statusTone('assinado')).toBe('green')
  })
})
