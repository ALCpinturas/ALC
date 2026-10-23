import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EstadoVazio } from '@/components/ui/Estados'
import { corDaSerie, COR_EIXO, COR_GRELHA, ESTILO_TOOLTIP, TAMANHO_EIXO } from '@/lib/chart-theme'
import type { EstatisticasVisitas } from '@/types/database'

const EIXO = { fontSize: TAMANHO_EIXO, fill: COR_EIXO }
const ROTULO_DISPOSITIVO: Record<string, string> = {
  telemovel: 'Telemóvel',
  tablet: 'Tablet',
  computador: 'Computador',
}

function Lista({ itens }: { itens: { rotulo: string; total: number }[] }) {
  if (itens.length === 0) return <EstadoVazio titulo="Sem dados neste período." />
  const maximo = Math.max(...itens.map((i) => i.total))
  return (
    <ul className="space-y-2">
      {itens.map((item) => (
        <li key={item.rotulo} className="text-sm">
          <div className="flex justify-between gap-3">
            <span className="truncate text-alc-black">{item.rotulo}</span>
            <span className="shrink-0 text-alc-ink">{item.total}</span>
          </div>
          <div className="mt-1 h-1.5 bg-alc-grey">
            <div className="h-full" style={{ width: `${(item.total / maximo) * 100}%`, background: corDaSerie(3) }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function GraficosVisitas({ dados }: { dados: EstatisticasVisitas }) {
  const porDia = dados.por_dia.map((d) => ({ ...d, rotulo: d.dia.slice(8) + '/' + d.dia.slice(5, 7) }))
  const dispositivos = dados.dispositivos.map((d) => ({
    ...d,
    rotulo: ROTULO_DISPOSITIVO[d.dispositivo] ?? d.dispositivo,
  }))

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="border border-alc-line bg-white p-4 lg:col-span-2">
        <h2 className="mb-4 font-display text-lg text-alc-black">Visualizações por dia</h2>
        {porDia.length === 0 ? (
          <EstadoVazio titulo="Ainda não há visitas registadas." />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={porDia}>
              <CartesianGrid stroke={COR_GRELHA} vertical={false} />
              <XAxis dataKey="rotulo" tick={EIXO} axisLine={{ stroke: COR_GRELHA }} tickLine={false} minTickGap={16} />
              <YAxis tick={EIXO} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={ESTILO_TOOLTIP} cursor={{ fill: COR_GRELHA }} />
              <Bar dataKey="total" name="Visualizações" fill={corDaSerie(3)} />
              <Bar dataKey="sessoes" name="Visitas" fill={corDaSerie(1)} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </section>

      <section className="border border-alc-line bg-white p-4">
        <h2 className="mb-4 font-display text-lg text-alc-black">Dispositivo</h2>
        {dispositivos.length === 0 ? (
          <EstadoVazio titulo="Sem dados neste período." />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={dispositivos} dataKey="total" nameKey="rotulo" innerRadius={45} outerRadius={80}>
                {dispositivos.map((item, i) => (
                  <Cell key={item.dispositivo} fill={corDaSerie(i + 1)} />
                ))}
              </Pie>
              <Tooltip contentStyle={ESTILO_TOOLTIP} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </section>

      <section className="border border-alc-line bg-white p-4 lg:col-span-2">
        <h2 className="mb-4 font-display text-lg text-alc-black">Páginas mais vistas</h2>
        <Lista itens={dados.paginas.map((p) => ({ rotulo: p.caminho, total: p.total }))} />
      </section>

      <section className="border border-alc-line bg-white p-4">
        <h2 className="mb-4 font-display text-lg text-alc-black">Origem do tráfego</h2>
        <Lista itens={dados.origens.map((o) => ({ rotulo: o.origem, total: o.total }))} />
      </section>
    </div>
  )
}
