import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CaretLeft, Check } from '@phosphor-icons/react/dist/ssr'
import { getProfile } from '@/lib/queries/profile'
import { STRIPE_PLANS } from '@/lib/constants/stripe-plans'
import { getFounderRemaining } from '@/lib/stripe/founder-seats'
import SubscribeButton from '@/app/dashboard/abonnement/SubscribeButton'
import VeilleTabBar from '@/components/actualites/VeilleTabBar'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { JOURNAL_CSS } from '../journal-css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Lire tout le journal, Guidhôte' }

/** « Lire tout le journal » (24/12/2026, maquette validée par Jason) */
export default async function JournalAbonnementPage() {
  const profile = await getProfile()
  if ((profile?.plan ?? 'decouverte') !== 'decouverte') redirect('/dashboard/actualites')
  return <JournalAbonnement fondateur={(await getFounderRemaining()) > 0} />
}

function JournalAbonnement({ fondateur }: { fondateur: boolean }) {
  const prix = fondateur ? '19,98 €' : '38,98 €'
  return (
    <>
      <VeilleTabBar />
      <InlineStyle css={CANAL_CSS + RESA_CSS + JOURNAL_CSS} />
      <div className="jr jo jc-vars">
        <Link href="/dashboard/actualites" className="jo-l" style={{ alignSelf: 'flex-start', color: 'var(--accent-text)' }}><CaretLeft size={14} weight="bold" />Le journal</Link>
        <div className="jo-pay">
          <section className="jr-hero">
            <h1>Tout ce qui change pour ta location, <em>expliqué simplement</em></h1>
            <Liste points={['Toutes les nouvelles, une quinzaine par mois en ce moment', 'Ce que tu dois faire, quand il y a quelque chose à faire', 'Les règles de ta ville en premier', 'Les dates à ne pas rater', 'Tous les mois d’avant, avec la recherche']} />
          </section>
          <section className="jr-c jo-y">
            <div>
              <b style={{ fontWeight: 600 }}>Formule Standard</b>
              <div className="pr">{prix} <small>par an</small></div>
              <p style={{ marginTop: 12 }}>{fondateur ? 'Ce prix ne bouge pas tant que tu restes abonné. Il est réservé aux 50 premiers membres, ensuite c’est 38,98 €.' : 'Un seul paiement pour toute l’année.'}</p>
            </div>
            <SubscribeButton
              priceId={fondateur ? STRIPE_PLANS.STANDARD_FOUNDING_YEARLY : STRIPE_PLANS.STANDARD_PUBLIC_YEARLY}
              label={`Payer ${prix} pour un an`}
              style={{ width: '100%', minHeight: 54, borderRadius: 999, fontSize: 16.5, background: 'var(--jo-btn, #004C3F)', border: 'none', color: '#fff' }}
            />
            <span className="jc-lab" style={{ textAlign: 'center', fontSize: 13.5 }}>Tu arrêtes quand tu veux. TVA non applicable.</span>
            <hr />
            <b style={{ fontWeight: 600 }}>Et dans la même formule</b>
            <Liste points={['Contrats signés et paiement en ligne', 'Caution et état des lieux', 'Toutes les formations', 'Questions illimitées']} />
            <Link href="/dashboard/abonnement" className="jo-l" style={{ alignSelf: 'flex-start', color: 'var(--accent-text)' }}>Tu es chez Driing ? C&apos;est déjà inclus</Link>
          </section>
        </div>
      </div>
    </>
  )
}

function Liste({ points }: { points: string[] }) {
  return <ul className="jo-ck">{points.map(p => <li key={p}><Check size={17} weight="bold" /><span>{p}</span></li>)}</ul>
}
