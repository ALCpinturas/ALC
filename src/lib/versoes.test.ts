import { describe, expect, it } from 'vitest'
import { ultimasVersoes } from './versoes'

describe('ultimasVersoes', () => {
  it('fica só com a versão mais recente de cada número, pela ordem original', () => {
    const lista = [
      { id: 'a2', numero: '2026-001', versao: 2 },
      { id: 'b1', numero: '2026-002', versao: 1 },
      { id: 'a1', numero: '2026-001', versao: 1 },
      { id: 'a3', numero: '2026-001', versao: 3 },
    ]
    expect(ultimasVersoes(lista).map((item) => item.id)).toEqual(['b1', 'a3'])
  })

  it('devolve uma lista vazia sem erro', () => {
    expect(ultimasVersoes([])).toEqual([])
  })
})
