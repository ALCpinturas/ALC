import { describe, expect, it } from 'vitest'
import { origemDoReferrer, tipoDeDispositivo } from '@/lib/visitas'

describe('visitas', () => {
  it('classifica o dispositivo pela largura', () => {
    expect(tipoDeDispositivo(390)).toBe('telemovel')
    expect(tipoDeDispositivo(800)).toBe('tablet')
    expect(tipoDeDispositivo(1440)).toBe('computador')
  })

  it('guarda só o domínio e ignora o próprio site', () => {
    expect(origemDoReferrer('https://www.google.com/search?q=alc', 'alc.pt')).toBe('google.com')
    expect(origemDoReferrer('https://alc.pt/outra', 'www.alc.pt')).toBeNull()
    expect(origemDoReferrer('', 'alc.pt')).toBeNull()
    expect(origemDoReferrer('lixo', 'alc.pt')).toBeNull()
  })
})
