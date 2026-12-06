// Lien de parrainage d'un pro payant (06/12/2026) : le filleul choisit son
// métier et s'inscrit avec le code. Mêmes règles que toute inscription
// (SIRET et téléphone uniques, fiche complète). Récompense au paiement seulement.
import type { Metadata } from 'next'
import { Camera, Sparkle, Wrench } from '@phosphor-icons/react/dist/ssr'
import { parrainDuCode } from '@/lib/parrainage/serveur'
import { KINDS, METIERS } from '@/lib/pros/metiers'
import { s } from '@/components/suivi/styles'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Rejoindre l’annuaire · Jason Marinho', robots: { index: false, follow: false } }

const ICONES = { photographer: Camera, cleaner: Sparkle, depannage: Wrench } as const

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params
  const code = decodeURIComponent(raw).toLowerCase()
  const parrain = await parrainDuCode(code)
  return (
    <main style={s.page}>
      <div style={s.card}>
        <div style={s.brand}>Jason <em style={{ color: 'var(--accent-text)' }}>Marinho</em></div>
        {!parrain ? (
          <>
            <h1 style={s.title}>Ce lien de parrainage n’est plus valable</h1>
            <p style={s.text}>Tu peux quand même rejoindre l’annuaire : les hôtes de ta ville t’envoient leurs demandes, sans commission.</p>
            <a href="https://jasonmarinho.com/tarifs" style={s.btn}>Voir les formules</a>
          </>
        ) : (
          <>
            <h1 style={s.title}>{parrain.nom} t’invite dans l’annuaire des pros de la location courte durée</h1>
            <p style={s.text}>Les hôtes de ta ville décrivent leur besoin, et leurs demandes arrivent chez les pros les plus proches. Sans commission.</p>
            <p style={s.text}><strong>Ton cadeau :</strong> 20 % de réduction sur ta première année Standard (63,98 € au lieu de 79,98 €). Tu peux aussi commencer gratuitement : ta première demande est offerte.</p>
            <p style={{ ...s.small, fontWeight: 600 }}>Ton métier :</p>
            <div style={{ display: 'grid', gap: 10 }}>
              {KINDS.filter(k => METIERS[k].ouvert).map(k => {
                const Icon = ICONES[k]
                return (
                  <a key={k} href={`/parrainage/${code}/go?m=${METIERS[k].slug}`} style={{ ...s.btnOutline, display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'flex-start' }}>
                    <Icon size={20} weight="duotone" />{METIERS[k].nom}
                  </a>
                )
              })}
            </div>
            <p style={s.small}>Les règles de l’inscription restent les mêmes : un SIRET et un téléphone par compte, une fiche complète pour être visible.</p>
          </>
        )}
      </div>
    </main>
  )
}
