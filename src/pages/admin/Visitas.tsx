import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import Select from '@/components/ui/Select'
import { EstadoErro, Esqueleto } from '@/components/ui/Estados'
import Cabecalho from '@/components/admin/Cabecalho'
import { fimDoDiaLisboa, inicioDoDiaLisboa } from '@/lib/format'
import { mensagemErro, supabase } from '@/lib/supabase'
import { useSeo } from '@/lib/useSeo'
import type { EstatisticasVisitas } from '@/types/database'

// recharts só entra no pacote de quem abre as estatísticas.
const GraficosVisitas = lazy(() => import('@/components/admin/GraficosVisitas'))

const PERIODOS = [
  { valor: '7', rotulo: 'Últimos 7 dias' },
  { valor: '30', rotulo: 'Últimos 30 dias' },
  { valor: '90', rotulo: 'Últimos 90 dias' },
  { valor: '365', rotulo: 'Último ano' },
]

export default function Visitas() {
  useSeo({ titulo: 'Visitas — ALC', descricao: 'Estatísticas do site.', naoIndexar: true })

  const [dias, setDias] = useState('30')
  const [dados, setDados] = useState<EstatisticasVisitas | null>(null)
  const [aCarregar, setACarregar] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const intervalo = useMemo(() => {
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date())
    const fim = fimDoDiaLisboa(hoje)
    const inicio = new Date(inicioDoDiaLisboa(hoje).getTime() - (Number(dias) - 1) * 86_400_000)
    return { inicio, fim }
  }, [dias])

  useEffect(() => {
    let ativo = true
    setACarregar(true)
    void supabase
      .rpc('estatisticas_visitas', {
        p_inicio: intervalo.inicio.toISOString(),
        p_fim: intervalo.fim.toISOString(),
      })
      .then(({ data, error }) => {
        if (!ativo) return
        setErro(error ? mensagemErro(error) : null)
        setDados((data as EstatisticasVisitas | null) ?? null)
        setACarregar(false)
      })
    return () => {
      ativo = false
    }
  }, [intervalo])

  const porSessao =
    dados && dados.sessoes > 0 ? (dados.visualizacoes / dados.sessoes).toFixed(1).replace('.', ',') : '—'

  return (
    <>
      <Cabecalho titulo="Visitas" subtitulo="Visualizações do site público, sem cookies nem dados pessoais" />

      <div className="space-y-6 p-4 md:p-6">
        <div className="max-w-xs">
          <Select valor={dias} aoMudar={setDias} opcoes={PERIODOS} />
        </div>

        {erro ? <EstadoErro mensagem={erro} /> : null}

        {aCarregar ? (
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <Esqueleto key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : null}

        {!aCarregar && dados ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              {[
                { rotulo: 'Visualizações', valor: String(dados.visualizacoes) },
                { rotulo: 'Visitas (sessões)', valor: String(dados.sessoes) },
                { rotulo: 'Páginas por visita', valor: porSessao },
              ].map((i) => (
                <div key={i.rotulo} className="border border-alc-line bg-white p-4">
                  <p className="font-display text-2xl text-alc-black">{i.valor}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-alc-ink">{i.rotulo}</p>
                </div>
              ))}
            </div>

            <Suspense fallback={<Esqueleto className="h-64 w-full" />}>
              <GraficosVisitas dados={dados} />
            </Suspense>

            <p className="text-xs text-alc-ink">
              Não conta robôs nem visitas feitas com sessão iniciada no backoffice. Uma «visita» é
              um separador do browser; fechá-lo e voltar conta como nova visita.
            </p>
          </>
        ) : null}
      </div>
    </>
  )
}
