// Signaler un avis depuis la fiche publique (06/12/2026) : Jason relit et décide (admin, Relances et avis)
import type { Metadata } from 'next'
import { getServiceClient } from '@/lib/supabase/service'
import { signalerAvis } from '@/lib/avis/serveur'
import { s } from '@/components/suivi/styles'
import SignalerForm from './SignalerForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Signaler un avis · Jason Marinho', robots: { index: false, follow: false } }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data } = UUID.test(id) ? await getServiceClient().from('avis_pros').select('id, auteur, note, commentaire').eq('id', id).neq('statut', 'retire').maybeSingle() : { data: null }
  async function envoyer(motif: string) {
    'use server'
    return signalerAvis(id, 'public', motif)
  }
  return (
    <main style={s.page}>
      <div style={s.card}>
        <div style={s.brand}>Jason <em style={{ color: 'var(--accent-text)' }}>Marinho</em></div>
        {!data ? (
          <><h1 style={s.title}>Avis introuvable</h1><p style={s.text}>Cet avis n’existe pas ou a déjà été retiré.</p></>
        ) : (
          <>
            <h1 style={s.title}>Signaler un avis</h1>
            <p style={s.text}>Avis de {data.auteur as string} ({data.note as number}/5){data.commentaire ? <> : « {String(data.commentaire).slice(0, 200)} »</> : null}</p>
            <SignalerForm envoyer={envoyer} />
          </>
        )}
      </div>
    </main>
  )
}
