import Link from 'next/link'
import {
  ArrowRight, Buildings, CaretRight, ChartBar, ChatCircleText, MapPin, Percent, QrCode, Scales, TrendUp,
} from '@phosphor-icons/react/dist/ssr'
import GuideLinks from '@/components/guide/GuideLinks'
import { Echelle, MfPage, Tete } from '@/components/mf/mf'
import type { CategorieTaxe } from '@/lib/lcd/taxe-sejour'
import { MontantImpot, TaxeRapide } from './petits'

export interface OutilsData {
  /** null : pas encore de revenus notés cette année */
  impot: { base: number; ps: number; annee: number } | null
  prix: { toi: number; ville: number; nomVille: string } | null
  taxe: { categorie: CategorieTaxe; plafond: number | null; prixNuit: number; prixConnu: boolean; ileDeFrance: boolean }
  /** Tous les logements au Portugal : la taxe de séjour française ne s'applique pas */
  portugal: boolean
}

const AUTRES: Array<[React.ElementType, string, string, string]> = [
  [Scales, 'Micro ou réel', 'Le régime le moins cher pour toi', '/dashboard/simulateurs#fiscal'],
  [Buildings, 'Entreprise individuelle ou société', 'Si tu en fais ton métier', '/dashboard/simulateurs#statut'],
  [TrendUp, 'Rentabilité d’un achat', 'Crédit, charges, ce qu’il reste', '/dashboard/simulateurs#rentabilite'],
  [Percent, 'TVA', 'Quand tu dois la facturer', '/dashboard/simulateurs#tva'],
  [ChartBar, 'Prix du marché', 'Le prix d’une nuit, ville par ville', '/dashboard/calculateurs#prix'],
  [MapPin, 'Comparer mes villes', 'Prix, remplissage, saison', '/dashboard/calculateurs#mesvilles'],
]

export default function OutilsView({ d }: { d: OutilsData }) {
  const lk = (t: string, href: string) => <Link href={href} prefetch={false} className="mf-lk">{t}<ArrowRight size={15} /></Link>
  return (
    <MfPage>
      <div style={{ padding: '10px 6px 6px' }}>
        <h1>Quelle question tu te poses ?</h1>
        <small style={{ display: 'block', marginTop: 8, fontSize: 16 }}>{d.impot || d.prix ? 'Les réponses sont calculées avec tes logements.' : 'Réponds en deux ou trois touches.'}</small>
      </div>

      <div className="mf-q">
        <Link href={d.impot ? '/dashboard/finances/fiscalite' : '/dashboard/simulateurs#fiscal'} prefetch={false} className="mf-hero mf-c">
          <div className="mf-lab">Combien d’impôts sur mes locations ?</div>
          {d.impot ? <MontantImpot base={d.impot.base} ps={d.impot.ps} /> : <h2 style={{ fontSize: 28 }}>Trois questions, et tu sais</h2>}
          <small style={{ fontSize: 14.5 }}>{d.impot ? `environ, pour tes revenus ${d.impot.annee}.` : 'Tes revenus, ton classement, ta tranche.'}</small>
          <span className="mf-lk">{d.impot ? 'Voir le calcul' : 'Commencer'}<ArrowRight size={15} /></span>
        </Link>
        <section className="mf-c">
          <div className="mf-lab">Combien de taxe de séjour demander ?</div>
          {d.portugal
            ? <><h2>Au Portugal, chaque commune fixe la sienne</h2><small>Demande le tarif à ta câmara municipal. Le calcul ci-dessous suit les règles françaises.</small></>
            : <TaxeRapide {...d.taxe} />}
          {lk('Mettre le tarif de ma commune', '/dashboard/simulateurs#taxe')}
        </section>
        <section className="mf-c t">
          <div className="mf-lab">Mes prix sont-ils bons ?</div>
          {d.prix ? <Echelle toi={`${d.prix.toi} €`} ville={`${d.prix.ville} €`} nomVille={d.prix.nomVille} /> : <><h2>Compare ta nuit au prix de ta ville</h2><small>Plus de 80 villes, avec leurs sources.</small></>}
          {lk(d.prix ? 'Régler mes prix' : 'Comparer', '/dashboard/calculateurs#mes-prix')}
        </section>
        <section className="mf-c t">
          <div className="mf-lab">Combien peut rapporter un logement ?</div>
          <h2>Pour un achat, ou pour choisir entre deux villes</h2>
          <small>Tu donnes la ville et le type de logement, tu vois les revenus mois par mois.</small>
          {lk('Estimer', '/dashboard/calculateurs#revenus')}
        </section>
        <section className="mf-c t">
          <div className="mf-lab">Que mettre au mur ?</div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', margin: 'auto 0', padding: '8px 0 8px 6px' }}>
            <div className="mf-af" aria-hidden="true"><b>Bienvenue</b><QrCode size={44} />Le Wi-Fi ici</div>
            <h2 style={{ fontSize: 19 }}>Une affiche prête à imprimer</h2>
          </div>
          <span className="mf-wr" style={{ gap: 18, marginTop: 'auto' }}>{lk('Affiche A4', '/dashboard/outils-impression#affiche')}{lk('QR code', '/dashboard/outils-impression#qr')}</span>
        </section>
      </div>

      <section className="mf-c">
        <Tete t="Les autres calculs" />
        <div className="mf-g2 mf-2l" style={{ gap: '0 40px' }}>
          {AUTRES.map(([Icon, t, s, href]) => (
            <Link key={t} href={href} prefetch={false} className="mf-li">
              <span className="mf-ic"><Icon size={19} /></span><span className="mf-x">{t}<small>{s}</small></span><CaretRight size={15} />
            </Link>
          ))}
        </div>
      </section>

      <Link href="/dashboard/entre-hotes/forum?ask=1&cat=reglementation" prefetch={false} className="mf-c" style={{ flexDirection: 'row', alignItems: 'center' }}>
        <span className="mf-ic" style={{ width: 44, height: 44 }}><ChatCircleText size={21} /></span>
        <span className="mf-x"><h2 style={{ fontSize: 19 }}>Ton calcul n’est pas là ?</h2><small>Pose ta question, je te réponds sous 48 h par e-mail.</small></span>
        <CaretRight size={16} />
      </Link>
      <GuideLinks page="outils" flow />
    </MfPage>
  )
}
