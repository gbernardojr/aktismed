import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { supabase } from './supabase'

vi.mock('./supabase', () => ({
  supabase: { auth: { getSession: vi.fn() } },
}))

describe('cliente HTTP', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    supabase.auth.getSession.mockResolvedValue({ data: { session: { access_token: 'token-teste' } } })
  })

  it('envia autenticação, clínica e parâmetros de busca', async () => {
    localStorage.setItem('aktismed.clinicaId', 'clinica-teste')
    fetch.mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }))

    await api.get('/laudos', { busca: 'Maria' })

    const [url, options] = fetch.mock.calls[0]
    expect(url).toContain('/laudos?busca=Maria')
    expect(options.headers.get('Authorization')).toBe('Bearer token-teste')
    expect(options.headers.get('X-Clinica-Id')).toBe('clinica-teste')
  })

  it('combina mensagens de validação do ProblemDetails', async () => {
    fetch.mockResolvedValue(new Response(JSON.stringify({ errors: { Nome: ['Nome inválido.'] } }), { status: 400 }))

    await expect(api.post('/laudos', {})).rejects.toMatchObject({ message: 'Nome inválido.', status: 400 })
  })

  it('trata respostas HTML de indisponibilidade sem lançar SyntaxError', async () => {
    fetch.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }))

    await expect(api.get('/laudos')).rejects.toMatchObject({
      message: 'O serviço está temporariamente indisponível. Tente novamente.',
      status: 502,
    })
  })

  it('informa falha de conexão com a API', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(api.get('/laudos')).rejects.toMatchObject({ status: 0 })
  })

  it('aceita respostas sem conteúdo', async () => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(api.post('/saas/faturas/id/pagar')).resolves.toBeNull()
  })
})
