import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { registarVisualizacao } from '@/lib/visitas'

/** Sem UI: regista uma visualização por mudança de página do site público. */
export default function RegistarVisita() {
  const { pathname } = useLocation()
  useEffect(() => {
    void registarVisualizacao(pathname)
  }, [pathname])
  return null
}
