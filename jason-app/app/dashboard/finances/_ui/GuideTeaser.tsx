import Link from 'next/link'
import { ArrowRight, IdentificationCard, ShieldCheck, BookOpenText, Coins, Receipt, Star } from '@phosphor-icons/react/dist/ssr'
import { guideHref } from '@/lib/guide/fiches'
import { Card } from './ui'

// Bloc « À savoir » de l'onglet Fiscalité (30/11/2026, Jason : « mets déjà des
// informations intéressantes du Guide LCD qui donnent envie d'ouvrir ; attention,
// je suis au Portugal »). Le Guide LCD est écrit pour la France : un logement au
// Portugal reçoit ses propres règles, avec leurs sources.

type Item = { Icon: typeof Coins; title: string; text: React.ReactNode; source?: { label: string; href: string }; link?: { label: string; href: string } }

const PT: Item[] = [
  {
    Icon: IdentificationCard,
    title: 'Déclarer chaque voyageur étranger',
    text: <>Sur <strong>SIBA</strong>, dans les <strong>3 jours ouvrés</strong> après son arrivée. Un oubli peut coûter de 100 € à 1 500 € d&apos;amende par voyageur.</>,
    source: { label: 'SIBA', href: 'https://siba.ssi.gov.pt' },
    link: { label: 'Mes déclarations', href: '/dashboard/voyageurs/declarations' },
  },
  {
    Icon: ShieldCheck,
    title: 'Assurance responsabilité civile obligatoire',
    text: <>Le justificatif se dépose en ligne auprès de Turismo de Portugal, une fois le numéro d&apos;enregistrement de l&apos;AL obtenu.</>,
    source: { label: 'gov.pt', href: 'https://www.gov.pt/servicos/enviar-comprovativo-de-seguro-do-alojamento-local' },
  },
  {
    Icon: BookOpenText,
    title: 'Livro de reclamações',
    text: <>Obligatoire pour chaque logement, en version papier et électronique, rattaché à son numéro d&apos;enregistrement.</>,
    source: { label: 'Câmara de Lagos', href: 'https://cm-lagos.pt/areas-de-atuacao/espaco-da-empresa/o-espaco-da-empresa-informa/documentos/download/30290/15913/104' },
  },
  {
    Icon: Coins,
    title: 'Taxe touristique de ta commune',
    text: <>Chaque câmara municipal fixe la sienne. À Lisbonne : <strong>4 € par nuit</strong> et par personne dès 13 ans, <strong>7 nuits au plus</strong> par séjour.</>,
    source: { label: 'Lisboa.pt', href: 'https://informacoeseservicos.lisboa.pt/servicos/detalhe/taxa-municipal-turistica' },
  },
]

const FR: Item[] = [
  {
    Icon: Receipt,
    title: 'Taxe de séjour',
    text: <>Sur Airbnb, Booking ou Abritel, <strong>la plateforme la collecte et la reverse</strong>. En réservation directe, c&apos;est à toi de la collecter et de la reverser à ta commune.</>,
    link: { label: 'Lire la fiche', href: guideHref('commun-taxe-sejour') },
  },
  {
    Icon: Star,
    title: 'Le classement change ton impôt',
    text: <>Classé 1 à 5 étoiles : abattement micro-BIC de <strong>50 %</strong>, plafond 83 600 €. Non classé : <strong>30 %</strong>, plafond 15 000 €.</>,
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
      <div style={s.grid}>
        {items.map(it => (
          <div key={it.title} style={s.item}>
            <span style={s.ico}><it.Icon size={18} weight="duotone" /></span>
            <div style={{ minWidth: 0 }}>
              <strong style={s.itTitle}>{it.title}</strong>
              <p style={s.text}>{it.text}</p>
              <div style={s.foot}>
                {it.link && <Link href={it.link.href} style={s.link}>{it.link.label} <ArrowRight size={12} weight="bold" /></Link>}
                {it.source && <a href={it.source.href} target="_blank" rel="noopener noreferrer" style={s.src}>Source : {it.source.label}</a>}
              </div>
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
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '18px 28px' },
  item: { display: 'flex', gap: 12, alignItems: 'flex-start' },
  ico: { width: 36, height: 36, borderRadius: 10, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  itTitle: { display: 'block', fontSize: 14.5, color: 'var(--text)', marginBottom: 3 },
  text: { margin: 0, fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.55 },
  foot: { display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 },
  link: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  src: { fontSize: 12, color: 'var(--text-3)', textDecoration: 'underline', textUnderlineOffset: 2 },
  note: { margin: '14px 0 0', fontSize: 12, color: 'var(--text-3)' },
}
