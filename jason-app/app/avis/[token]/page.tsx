// Avis vérifié (06/12/2026) : lien signé de la mise en relation confirmée par
// l'hôte (relance de 48 h). Sans connexion ; un seul avis par mise en relation.
import type { Metadata } from 'next'
import { etatAvis, deposerAvis } from '@/lib/avis/serveur'
import { MENTION_AVIS } from '@/lib/avis/regles'
import { s } from '@/components/suivi/styles'
import AvisForm from './AvisForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ton avis · Jason Marinho', robots: { index: false, follow: false } }

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ note?: string }> }) {
  const { token: raw } = await params
  const sp = await searchParams
  const token = decodeURIComponent(raw)
  const e = await etatAvis(token)
  const noteInitiale = /^[1-5]$/.test(sp.note ?? '') ? Number(sp.note) : 0

  async function envoyer(note: number, commentaire: string) {
    'use server'
    return deposerAvis(token, note, commentaire)
  }

  return (
    <main style={s.page}>
      <div style={s.card}>
        <div style={s.brand}>Jason <em style={{ color: 'var(--accent-text)' }}>Marinho</em></div>
        {e.etat === 'a_donner' ? (
          <>
            <h1 style={s.title}>Comment s’est passée ta mission avec {e.proNom} ?</h1>
            <p style={{ ...s.small, fontWeight: 600, color: 'var(--accent-text)' }}>{MENTION_AVIS}</p>
            <AvisForm noteInitiale={noteInitiale} proNom={e.proNom ?? 'ce pro'} envoyer={envoyer} />
          </>
        ) : e.etat === 'deja' ? (
          <>
            <h1 style={s.title}>Ton avis est déjà publié</h1>
            <p style={s.text}>Tu as donné {e.avis?.note} sur 5 à {e.proNom}. Merci ! Un avis ne se modifie pas ; pour toute question, réponds simplement à l’e-mail reçu.</p>
          </>
        ) : e.etat === 'expire' ? (
          <>
            <h1 style={s.title}>Ce lien a expiré</h1>
            <p style={s.text}>Le lien de l’avis reste valable 60 jours. Réponds simplement à l’e-mail reçu si tu veux encore donner ton avis.</p>
          </>
        ) : (
          <>
            <h1 style={s.title}>Lien introuvable</h1>
            <p style={s.text}>Ce lien ne correspond à aucune mission. Un avis n’est possible qu’après une mise en relation confirmée.</p>
          </>
        )}
      </div>
    </main>
  )
}
