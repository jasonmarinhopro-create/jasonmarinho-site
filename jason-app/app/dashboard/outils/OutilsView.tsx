import Link from 'next/link'
import { ArrowRight, CaretRight, ChatCircleText, QrCode, TrendUp } from '@phosphor-icons/react/dist/ssr'
import GuideLinks from '@/components/guide/GuideLinks'
import { Echelle } from '@/components/mf/mf'
import { cts } from './_ui/formats'
import { OutilsPage } from './_ui/ui'
import { MontantImpot } from './petits'

export interface OutilsData {
  /** null : pas encore de revenus notés cette année */
  impot: { ca: number; base: number; social: number; annee: number } | null
  prix: { toi: number; ville: number; nomVille: string; booking: number; direct: number } | null
  taxe: { total: number; autres: { n: number; total: number }[]; detail: string; etranger: boolean }
  villes: { nom: string; reste: number; toi: boolean }[]; taille: string
  logement: string | null; plusieurs: boolean
}

export default function OutilsView({ d }: { d: OutilsData }) {
  const suite = (t: string) => <span className="mf-lk">{t}<ArrowRight size={15} /></span>
  const max = Math.max(1, ...d.villes.map(v => v.reste))
  const reste = d.impot && d.impot.ca < 23000 ? 23000 - d.impot.ca : null
  return (
    <OutilsPage retour={false}>
      <div style={{ padding: '10px 6px 6px' }}>
        <h1>Quelle question tu te poses ?</h1>
        <small style={{ display: 'block', marginTop: 8, fontSize: 16 }}>{d.logement ? `Les réponses sont calculées avec ${d.plusieurs ? `tes logements, à commencer par ${d.logement}` : d.logement}.` : 'Réponds en deux ou trois touches. Avec un logement, tout sera déjà rempli.'}</small>
      </div>

      <div className="mf-q">
        <Link href="/dashboard/outils/impots" prefetch={false} className="mf-hero mf-c ot-t">
          <span className="mf-lab">Combien d’impôts, et si je gagnais plus ?</span>
          {d.impot ? <MontantImpot base={d.impot.base} ps={d.impot.social} /> : <h2 style={{ fontSize: 28 }}>Trois questions, et tu sais</h2>}
          <small style={{ fontSize: 14.5 }}>{d.impot ? `environ, pour tes revenus ${d.impot.annee}.${reste ? ` Encore ${reste.toLocaleString('fr-FR')} € avant les cotisations de l’Urssaf.` : ''}` : 'Tes revenus, ton classement, ta tranche.'}</small>
          {suite(d.impot ? 'Essayer un autre montant' : 'Commencer')}
        </Link>
        <Link href="/dashboard/outils/taxe-de-sejour" prefetch={false} className="mf-c ot-t">
          <span className="mf-lab">Combien de taxe de séjour demander ?</span>
          {d.taxe.total > 0 ? <><span className="mf-big">{cts(d.taxe.total)}</span><small>{d.taxe.detail}</small><div className="ot-mi">{d.taxe.autres.map(x => <div key={x.n}>{x.n} nuit{x.n > 1 ? 's' : ''}<b>{cts(x.total)}</b></div>)}</div></> : <><h2>{d.taxe.etranger ? 'Ta commune fixe son tarif' : 'Le montant exact pour un séjour'}</h2><small>{d.taxe.etranger ? 'Écris-le une fois, je fais le calcul à chaque séjour.' : 'Avec le message à envoyer au voyageur.'}</small></>}
          {suite('Calculer pour un séjour')}
        </Link>
        <Link href="/dashboard/outils/prix" prefetch={false} className="mf-c t ot-t">
          <span className="mf-lab">Quel prix afficher ?</span>
          {d.prix ? <><Echelle toi={`${d.prix.toi} €`} ville={`${d.prix.ville} €`} nomVille={d.prix.nomVille} /><div className="ot-mi"><div>Airbnb<b>{d.prix.toi} €</b></div><div>Booking<b>{d.prix.booking} €</b></div><div>En direct<b>{d.prix.direct} €</b></div></div><small>Tu gardes {d.prix.direct} € par nuit partout.</small></> : <><h2>Garde la même somme partout</h2><small>Tu dis ce que tu veux garder, je donne le prix pour Airbnb, Booking et en direct.</small></>}
          {suite('Régler mes prix')}
        </Link>
        <Link href="/dashboard/outils/ville" prefetch={false} className="mf-c t ot-t">
          <span className="mf-lab">Combien rapporte un logement ailleurs ?</span>
          <div className="ot-vi">{d.villes.map(v => <div key={v.nom} className={v.toi ? 'on' : ''}><span>{v.nom}{v.toi && ' (toi)'}</span><i aria-hidden="true"><i style={{ width: `${v.reste / max * 100}%` }} /></i><b>{v.reste.toLocaleString('fr-FR')} €</b></div>)}</div>
          <small>Par an, un {d.taille}, après la plateforme et le ménage. Estimation au prix moyen de chaque ville.</small>
          {suite('Comparer les villes')}
        </Link>
        <Link href="/dashboard/outils/affiche" prefetch={false} className="mf-c t ot-t">
          <span className="mf-lab">Que mettre au mur ?</span>
          <span style={{ display: 'flex', gap: 20, alignItems: 'center', margin: 'auto 0', padding: '8px 0 8px 6px' }}>
            <span className="mf-af" aria-hidden="true" style={{ padding: 0, overflow: 'hidden', background: '#fff', textAlign: 'left' }}>
              <span style={{ display: 'block', margin: 7, padding: '11px 11px 12px', borderRadius: 11, background: '#004C3F', color: '#fff', font: '600 19px/1 var(--font-outfit),sans-serif', letterSpacing: '-.6px' }}>Bienvenue<span style={{ display: 'flex', gap: 7, alignItems: 'center', marginTop: 26, font: '500 10px/1.3 var(--font-outfit),sans-serif', letterSpacing: 0 }}><span style={{ background: '#fff', borderRadius: 6, padding: 3, display: 'flex', color: '#0B1D16' }}><QrCode size={28} color="#0B1D16" /></span>Wi-Fi</span></span>
              <span style={{ display: 'block', padding: '3px 18px 14px' }}>{[70, 46].map(w => <span key={w} style={{ display: 'block', height: 5, borderRadius: 3, background: '#DDE7E3', width: `${w}%`, marginTop: 6 }} />)}</span>
            </span>
            <h2 style={{ fontSize: 19 }}>Une affiche ou un QR code, déjà remplis</h2>
          </span>
          {suite('Préparer')}
        </Link>
      </div>

      <div className="mf-g2">
        {[['/dashboard/investir', TrendUp, 'Tu penses acheter un logement ?', 'Prêt, rentabilité, après impôt : tout est dans Mon achat.'] as const, ['/dashboard/entre-hotes/forum?ask=1&cat=reglementation', ChatCircleText, 'Ta question n’est pas là ?', 'Pose-la, je te réponds sous 48 h par e-mail.'] as const].map(([href, Icon, t, s]) => (
          <Link key={href} href={href} prefetch={false} className="mf-c" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <span className="mf-ic" style={{ width: 44, height: 44 }}><Icon size={21} /></span>
            <span className="mf-x"><h2 style={{ fontSize: 19 }}>{t}</h2><small>{s}</small></span>
            <CaretRight size={16} />
          </Link>
        ))}
      </div>
      <GuideLinks page="outils" flow />
    </OutilsPage>
  )
}
