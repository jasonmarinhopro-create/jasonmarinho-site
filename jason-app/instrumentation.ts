// Démarrage du serveur Next (une fois). Sur le serveur OVH seulement :
// connexions gardées ouvertes (lib/http/keep-alive.ts).
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (process.env.VERCEL === '1') return
    try {
      const { installKeepAlive } = await import('./lib/http/keep-alive')
      installKeepAlive()
    } catch (e) {
      console.error('[instrumentation] connexions gardées ouvertes : non installées', e)
    }
  }
}
