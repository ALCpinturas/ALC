import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ROTULO_ESTADO_ORCAMENTO } from '@/lib/schemas/comum'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import type { OrcamentoRow } from '@/types/database'

type Versao = Pick<OrcamentoRow, 'id' | 'versao' | 'estado'>

interface VersoesOrcamentoProps {
  numero: string
  atualId: string
}

/** As listas mostram só a versão mais recente; daqui chega-se às anteriores. */
export default function VersoesOrcamento({ numero, atualId }: VersoesOrcamentoProps) {
  const [versoes, setVersoes] = useState<Versao[]>([])

  useEffect(() => {
    let ativo = true
    void supabase
      .from('orcamentos')
      .select('id, versao, estado')
      .eq('numero', numero)
      .order('versao', { ascending: true })
      .then(({ data }) => {
        if (ativo) setVersoes(data ?? [])
      })
    return () => {
      ativo = false
    }
  }, [numero, atualId])

  if (versoes.length < 2) return null

  return (
    <nav
      aria-label="Versões deste orçamento"
      className="flex flex-wrap items-center gap-2 border-b border-alc-line px-4 py-2 text-sm md:px-6"
    >
      <span className="text-alc-ink">Versões:</span>
      {versoes.map((versao) =>
        versao.id === atualId ? (
          <span
            key={versao.id}
            aria-current="page"
            className="rounded-[2px] bg-alc-rose-dark px-2 py-1 font-medium text-white"
          >
            v{versao.versao}
          </span>
        ) : (
          <Link
            key={versao.id}
            to={`/admin/orcamentos/${versao.id}`}
            title={ROTULO_ESTADO_ORCAMENTO[versao.estado]}
            className={cn(
              'toque inline-flex items-center rounded-[2px] border border-alc-line px-2 text-alc-ink',
              'hover:border-alc-rose-dark',
            )}
          >
            v{versao.versao} · {ROTULO_ESTADO_ORCAMENTO[versao.estado]}
          </Link>
        ),
      )}
    </nav>
  )
}
