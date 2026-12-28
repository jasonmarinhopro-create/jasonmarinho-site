// Boutons « Envoyer », « Relancer », « Libérer » de la cloche, de la page
// Notifications et de l'accueil. Une route (et pas une action serveur) : l'envoi
// doit partir même si la page se ferme pendant les 8 secondes d'annulation
// (fetch keepalive). Session vérifiée, chaque envoi revérifie à qui il appartient.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/security/rate-limit'
import { loadMessagesData } from '@/lib/messages/load'
import { messagesPrets } from '@/lib/messages/prets'
import { parisToday } from '@/lib/stripe/deposit-window'
import { envoyerMessage, noterRelance, relancerSignature, type Resultat } from '@/lib/notifications/envois'
import { heureParis } from '@/lib/notifications/afaire-load'
import type { EnvoiType } from '@/lib/notifications/afaire'
import { markMessageSent } from '@/app/dashboard/gabarits/messages-actions'
import { couperId } from '@/lib/notifications/envois'
import { sendDocument } from '@/lib/pros/billing-actions'
import type { ProKind } from '@/lib/pros/billing'
import { sendDemandeToPro } from '@/app/dashboard/admin/qg/demandes-actions'
import { POST as libererCaution } from '@/app/api/stripe/deposit/release/route'
import { POST as renvoyerPaiement } from '@/app/api/contracts/resend-payment/route'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const TYPES: EnvoiType[] = ['message', 'copie', 'contrat', 'paiement', 'caution', 'devis', 'demande']
const UUID = /^[0-9a-f-]{36}$/i

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Session expirée, reconnecte-toi.' }, { status: 401 })
  const body = await req.json().catch(() => null) as { type?: EnvoiType; ids?: unknown } | null
  const type = body?.type
  const ids = Array.isArray(body?.ids) ? [...new Set(body!.ids.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 400))].slice(0, 30) : []
  if (!type || !TYPES.includes(type) || !ids.length) return NextResponse.json({ error: 'Demande incomplète.' }, { status: 400 })
  const limite = await rateLimit('notif-agir', user.id, 60, 60 * 60_000)
  if (!limite.allowed) return NextResponse.json({ error: 'Beaucoup d’envois en peu de temps. Réessaie dans une heure.' }, { status: 429 })

  // Routes existantes, avec leurs propres vérifications (session, propriétaire, état)
  const relayer = async (h: (r: NextRequest) => Promise<Response>, id: string): Promise<Resultat> => {
    const r = await h(new NextRequest(req.nextUrl, { method: 'POST', body: JSON.stringify({ contract_id: id }) }))
    const j = await r.json().catch(() => ({})) as { error?: string }
    return r.ok ? { ok: true } : { ok: false, error: j.error ?? 'Ce n’est pas passé. Réessaie.' }
  }

  let faire: (id: string) => Promise<Resultat>
  if (type === 'message') {
    const today = parisToday()
    const [data, { data: profil }] = await Promise.all([
      loadMessagesData(supabase, user.id, today),
      supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    ])
    const nom = (profil?.full_name as string | null) ?? null
    const prets = new Map((await messagesPrets(supabase, user.id, data, nom, today, heureParis())).map(m => [m.id, m]))
    const envoyes = new Set(data.sent)
    faire = async id => {
      const m = prets.get(id)
      return m ? envoyerMessage(user.id, m, { nom, email: user.email ?? null }) : envoyes.has(id) ? { ok: true, deja: true } : { ok: false, error: 'Ce message n’est plus à envoyer.' }
    }
  } else if (type === 'copie') {
    faire = async id => { const c = couperId(id); const r = c ? await markMessageSent(c.cle, c.moment, true) : { error: 'Message inconnu.' }; return r.error ? { ok: false, error: r.error } : { ok: true } }
  } else if (type === 'contrat') faire = id => relancerSignature(user.id, id)
  else if (type === 'paiement') faire = async id => { const r = await relayer(renvoyerPaiement, id); if (r.ok) await noterRelance(user.id, `paiement:${id}`); return r }
  else if (type === 'caution') faire = id => relayer(libererCaution, id)
  else if (type === 'devis') faire = async id => { const [kind, doc] = id.split(':'); return UUID.test(doc ?? '') ? sendDocument(kind as ProKind, doc, true) : { ok: false, error: 'Devis inconnu.' } }
  else faire = async id => { const [d, pro] = id.split(':'); if (!UUID.test(d) || !UUID.test(pro ?? '')) return { ok: false, error: 'Demande inconnue.' }; const r = await sendDemandeToPro(d, pro); return 'ok' in r ? { ok: true } : { ok: false, error: r.error ?? 'Envoi impossible.' } }

  if (['contrat', 'paiement', 'caution'].includes(type) && !ids.every(i => UUID.test(i))) return NextResponse.json({ error: 'Contrat inconnu.' }, { status: 400 })
  const echecs: Array<{ id: string; error: string }> = []
  // L'un après l'autre : Resend limite le nombre d'envois par seconde
  for (const id of ids) {
    const r = await faire(id).catch((): Resultat => ({ ok: false, error: 'Ce n’est pas passé. Réessaie.' }))
    if (!r.ok) echecs.push({ id, error: r.error })
  }
  return NextResponse.json({ faits: ids.length - echecs.length, echecs }, { headers: { 'Cache-Control': 'no-store' } })
}
