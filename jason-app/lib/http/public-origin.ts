// Adresse publique de l'app pour construire une redirection dans une route.
// Sur le serveur OVH (Next « standalone » derrière Caddy), req.url et
// req.nextUrl.origin valent http://0.0.0.0:3000 : la connexion Google
// renvoyait vers cette adresse (13/12/2026). On lit donc l'en-tête Host, que
// Caddy et Vercel transmettent tel quel, limité aux domaines connus.
const HOTES = /^(app\.guidhote\.fr|app\.jasonmarinho\.com|[a-z0-9-]+\.vercel\.app|localhost(:\d+)?)$/i

export function publicOrigin(req: Request): string {
  const h = req.headers
  for (const host of [h.get('host'), h.get('x-forwarded-host')]) {
    const v = (host || '').split(',')[0].trim()
    if (v && HOTES.test(v)) {
      const proto = /^localhost/i.test(v) ? 'http' : 'https'
      return `${proto}://${v}`
    }
  }
  return (process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin).replace(/\/$/, '')
}
