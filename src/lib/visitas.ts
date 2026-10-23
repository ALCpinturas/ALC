import { supabase } from '@/lib/supabase'

const CHAVE_SESSAO = 'alc-sessao'
const ROBOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i

export type Dispositivo = 'telemovel' | 'tablet' | 'computador'

export function tipoDeDispositivo(largura: number): Dispositivo {
  if (largura < 768) return 'telemovel'
  if (largura < 1024) return 'tablet'
  return 'computador'
}

/** Só o domínio de origem, e só se vier de fora do site. */
export function origemDoReferrer(referrer: string, anfitriao: string): string | null {
  if (!referrer) return null
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '')
    return host === anfitriao.replace(/^www\./, '') ? null : host
  } catch {
    return null
  }
}

/** Identificador aleatório que vive no separador (sessionStorage): sem cookie, não persiste. */
function idDeSessao(): string {
  try {
    const guardado = sessionStorage.getItem(CHAVE_SESSAO)
    if (guardado) return guardado
    const novo = crypto.randomUUID()
    sessionStorage.setItem(CHAVE_SESSAO, novo)
    return novo
  } catch {
    return crypto.randomUUID()
  }
}

/**
 * Regista uma visualização anónima. Nunca bloqueia nem falha visivelmente: as estatísticas
 * não podem estragar o site. Ignora robôs, o backoffice e utilizadores com sessão iniciada.
 */
export async function registarVisualizacao(caminho: string): Promise<void> {
  try {
    if (caminho.startsWith('/admin')) return
    if (navigator.webdriver || ROBOT.test(navigator.userAgent)) return
    const { data } = await supabase.auth.getSession()
    if (data.session) return

    await supabase.rpc('registar_visualizacao', {
      p_caminho: caminho,
      p_origem: origemDoReferrer(document.referrer, location.hostname),
      p_dispositivo: tipoDeDispositivo(window.innerWidth),
      p_sessao: idDeSessao(),
    })
  } catch {
    // Silencioso de propósito.
  }
}
