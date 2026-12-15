/**
 * Mantém só a versão mais recente de cada orçamento (o mesmo número).
 * As versões anteriores são histórico: o que o cliente recebeu antes de ser alterado.
 * Preserva a ordem da lista original.
 */
export function ultimasVersoes<T extends { numero: string; versao: number }>(lista: readonly T[]): T[] {
  const maior = new Map<string, number>()
  for (const item of lista) {
    maior.set(item.numero, Math.max(maior.get(item.numero) ?? 0, item.versao))
  }
  return lista.filter((item) => item.versao === maior.get(item.numero))
}
