import Link from 'next/link'
import { ArrowRight, IdentificationCard, ShieldCheck, BookOpenText, Coins, Receipt, Star } from '@phosphor-icons/react/dist/ssr'
import { guideHref } from '@/lib/guide/fiches'
import { Card } from './ui'

// Bloc « À savoir » de l'onglet Fiscalité (30/11/2026, Jason : « mets déjà des
// informations intéressantes du Guide LCD qui donnent envie d'ouvrir ; attention,
// je suis au Portugal »). Le Guide LCD est écrit pour la France : un logement au
// Portugal reçoit ses propres règles, avec leurs sources.

type Item = { Icon: typeof Coins; big: string; bigSub: string; title: string; text: React.ReactNode; source?: { label: string; href: string }; link?: { label: string; href: string } }

const PT: Item[] = [
  {
    Icon: IdentificationCard,
    big: '3 jours', bigSub: 'ouvrés',
    title: 'Déclarer chaque voyageur étranger',
    text: <>Sur SIBA, après son arrivée. Un oubli peut coûter de 100 € à 1 500 € d&apos;amende par voyageur.</>,
    source: { label: 'SIBA', href: 'https://siba.ssi.gov.pt' },
    link: { label: 'Mes déclarations', href: '/dashboard/voyageurs/declarations' },
  },
  {
    Icon: ShieldCheck,
    big: 'RC', bigSub: 'obligatoire',
    title: 'Assurance responsabilité civile',
    text: <>Justificatif à déposer en ligne auprès de Turismo de Portugal, une fois ton numéro d&apos;AL obtenu.</>,
    source: { label: 'gov.pt', href: 'https://www.gov.pt/servicos/enviar-comprovativo-de-seguro-do-alojamento-local' },
  },
  {
    Icon: BookOpenText,
    big: '1', bigSub: 'par logement',
    title: 'Livro de reclamações',
    text: <>Obligatoire, en version papier et électronique, rattaché au numéro d&apos;enregistrement.</>,
    source: { label: 'Câmara de Lagos', href: 'https://cm-lagos.pt/areas-de-atuacao/espaco-da-empresa/o-espaco-da-empresa-informa/documentos/download/30290/15913/104' },
  },
  {
    Icon: Coins,
    big: '4 €', bigSub: 'par nuit à Lisbonne',
    title: 'Taxe touristique de ta commune',
    text: <>Chaque câmara fixe la sienne. À Lisbonne : par personne dès 13 ans, 7 nuits au plus par séjour.</>,
    source: { label: 'Lisboa.pt', href: 'https://informacoeseservicos.lisboa.pt/servicos/detalhe/taxa-municipal-turistica' },
  },
]

const FR: Item[] = [
  {
    Icon: Receipt,
    big: '0', bigSub: 'démarche sur Airbnb et Booking',
    title: 'Taxe de séjour',
    text: <>Airbnb, Booking ou Abritel la collectent et la reversent. En direct, c&apos;est à toi de la reverser à ta commune.</>,
    link: { label: 'Lire la fiche', href: guideHref('commun-taxe-sejour') },
  },
  {
    Icon: Star,
    big: '50 %', bigSub: "d'abattement si classé",
    title: 'Le classement change ton impôt',
    text: <>Classé 1 à 5 étoiles : 50 %, plafond 83 600 €. Non classé : 30 %, plafond 15 000 €.</>,
    link: { label: 'Lire la fiche', href: guideHref('gites-fiscalite') },
  },
]

export default function GuideTeaser({ country }: { country: 'PT' | 'FR' }) {
  const items = country === 'PT' ? PT : FR
  return (
    <Card>
      <div style={s.head}>
        <h2 style={s.title}>{country === 'PT' ? 'À savoir au Portugal' : 'À savoir, tiré du Guide LCD'}</h2>
        {country === 'FR' && <Link href="/dashboard/apprendre/guide" style={s.all}>Tout le Guide LCD <ArrowRight size={13} weight="bold" /></Link>}
      </div>
      <div className={`gt-grid${items.length === 2 ? ' two' : ''}`}>
        {items.map(it => (
          <div key={it.title} className="gt-tile">
            <span className="gt-ico"><it.Icon size={20} weight="duotone" /></span>
            <div className="gt-big">{it.big}<small>{it.bigSub}</small></div>
            <strong className="gt-title">{it.title}</strong>
            <p className="gt-text">{it.text}</p>
            <div className="gt-foot">
              {it.link && <Link href={it.link.href} className="gt-link">{it.link.label} <ArrowRight size={12} weight="bold" /></Link>}
              {it.source && <a href={it.source.href} target="_blank" rel="noopener noreferrer" className="gt-src">Source : {it.source.label}</a>}
            </div>
          </div>
        ))}
      </div>
      {country === 'PT' && <p style={s.note}>Repères généraux : vérifie auprès de ta câmara municipal ou d&apos;un contabilista certificado pour ton cas.</p>}
    </Card>
  )
}

const s: Record<string, React.CSSProperties> = {
  head: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 14 },
  title: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 20, color: 'var(--text)' },
  all: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  note: { margin: '14px 0 0', fontSize: 12, color: 'var(--text-3)' },
}
