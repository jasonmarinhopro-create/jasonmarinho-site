// Réponse de l'hôte à la relance de 48 h (06/12/2026) : « Oui, avec… »,
// « Pas encore », « Je n'en ai plus besoin ». Lien signé, sans connexion.
// Le lien ouvre cette page, qui envoie la réponse d'elle-même dans le
// navigateur (un clic pour l'hôte) ; un antivirus qui ouvre les liens des
// e-mails sans exécuter la page ne répond jamais à sa place. Sans JavaScript,
// un bouton de confirmation.
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { etatReponse, appliquerReponse, fixerDateMission, type EtatReponse } from '@/lib/demandes/relance-serveur'
import { s } from '@/components/suivi/styles'
import DateMission from './DateMission'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ta demande · Jason Marinho', robots: { index: false, follow: false } }

const QUI: Record<string, string> = { photographe: 'photographes', menage: 'équipes de ménage', depannage: 'pros du dépannage' }
const LIBELLE: Record<string, string> = { trouve: 'tu as trouvé ton pro', pas_encore: 'tu n’as pas encore trouvé', plus_besoin: 'tu n’en as plus besoin' }

async function repondre(formData: FormData) {
  'use server'
  const token = String(formData.get('token') ?? '')
  const r = await appliquerReponse(token)
  redirect(`/demande/reponse/${encodeURIComponent(token)}?ok=1${typeof r.nouveaux === 'number' ? `&n=${r.nouveaux}` : ''}`)
}

function Fait({ e, token, nouveaux }: { e: EtatReponse; token: string; nouveaux: number | null }) {
  async function enregistrer(date: string) {
    'use server'
    return fixerDateMission(token, date)
  }
  if (e.reponse === 'trouve') return (
    <>
      <h1 style={s.title}>Merci{e.prenom ? ` ${e.prenom}` : ''}, c’est noté</h1>
      <p style={s.text}>Ta mise en relation avec <strong>{e.pro?.nom}</strong> est enregistrée et ta demande est fermée : elle ne part plus à d’autres pros.</p>
      <p style={s.small}>Après la mission, je t’enverrai un petit e-mail pour ton avis. Il aidera les autres hôtes à choisir.</p>
      <DateMission initiale={e.dateMission ?? null} enregistrer={enregistrer} />
    </>
  )
  if (e.reponse === 'plus_besoin') return (
    <>
      <h1 style={s.title}>C’est noté</h1>
      <p style={s.text}>Ta demande est fermée : plus aucun pro ne la recevra. Si ton besoin revient, une nouvelle demande prend une minute.</p>
      <a href="https://jasonmarinho.com/trouver-un-pro" style={s.link}>Faire une nouvelle demande</a>
    </>
  )
  return (
    <>
      <h1 style={s.title}>Ta demande repart</h1>
      <p style={s.text}>{nouveaux && nouveaux > 0
        ? <>Elle vient de partir chez {nouveaux} autre{nouveaux > 1 ? 's' : ''} {QUI[e.metier ?? ''] ?? 'pros'} {e.ville ? `près de ${e.ville}` : 'proches'}. Tu reçois leurs noms par e-mail, et ils te répondent directement.</>
        : <>Il n’y a pas d’autre pro inscrit tout près pour le moment : je m’en occupe moi-même et je reviens vers toi.</>}</p>
    </>
  )
}

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string; n?: string }> }) {
  const { token: raw } = await params
  const sp = await searchParams
  const token = decodeURIComponent(raw)
  const e = await etatReponse(token)
  const nouveaux = sp.n != null && /^\d+$/.test(sp.n) ? Number(sp.n) : null

  return (
    <main style={s.page}>
      <div style={s.card}>
        <div style={s.brand}>Jason <em style={{ color: 'var(--accent-text)' }}>Marinho</em></div>
        {e.etat === 'invalide' || e.etat === 'introuvable' ? (
          <>
            <h1 style={s.title}>Lien introuvable</h1>
            <p style={s.text}>Ce lien ne correspond à aucune demande. Réponds simplement à l’e-mail reçu : je m’en occupe.</p>
          </>
        ) : e.etat === 'expire' ? (
          <>
            <h1 style={s.title}>Ce lien a expiré</h1>
            <p style={s.text}>Les liens de l’e-mail restent valables 30 jours. Réponds simplement à l’e-mail reçu, ou fais une nouvelle demande.</p>
            <a href="https://jasonmarinho.com/trouver-un-pro" style={s.link}>Faire une nouvelle demande</a>
          </>
        ) : e.etat === 'deja' ? (
          <>
            <h1 style={s.title}>Tu m’as déjà répondu</h1>
            <p style={s.text}>Ta réponse précédente : {LIBELLE[e.precedente ?? ''] ?? 'enregistrée'}. Une seule réponse compte par demande ; pour la changer, réponds simplement à l’e-mail reçu.</p>
          </>
        ) : e.etat === 'fait' ? (
          <Fait e={e} token={token} nouveaux={nouveaux} />
        ) : (
          <>
            <h1 style={s.title}>{e.reponse === 'trouve' ? `Tu as trouvé avec ${e.pro?.nom ?? 'ce pro'} ?` : e.reponse === 'plus_besoin' ? 'Tu n’en as plus besoin ?' : 'Tu n’as pas encore trouvé ?'}</h1>
            <p style={s.text}>Enregistrement de ta réponse…</p>
            <form id="reponse" action={repondre}>
              <input type="hidden" name="token" value={token} />
              <noscript><button type="submit" style={s.btn}>Confirmer</button></noscript>
            </form>
            <script dangerouslySetInnerHTML={{ __html: 'document.getElementById("reponse").requestSubmit()' }} />
          </>
        )}
      </div>
    </main>
  )
}
