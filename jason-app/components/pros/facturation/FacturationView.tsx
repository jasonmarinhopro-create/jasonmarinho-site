'use client'
// Facturation des pros (25/12/2026) : d'abord les devis acceptés à facturer (un
// seul bouton par devis : copier les lignes, puis « C'est facturé »), ensuite
// une question pour choisir l'outil. Liens affiliés : rel="sponsored noopener"
// et mention visible.
import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Buildings, CaretDown, CaretUp, Check, Copy, FileText, Lightbulb, Plus, Receipt, User } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { estFacture, texteACopier, type DevisAFacturer } from '@/lib/pros/a-facturer'
import { eur, frDate, lineAmount, vatMention } from '@/lib/pros/billing'
import { setFacture, setInvoicingTool } from '@/lib/pros/billing-actions'
import { INDY_URL, TIIME_URL } from '@/lib/pros/invoicing-partners'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { PROS_CSS } from '../stats/stats-css'

type Choix = 'facture' | 'recettes' | 'comptable' | 'mien'
interface Reponse { question: string; nom: string; texte: string; points: string[]; bouton?: string; href?: string; plus?: { texte: string; href: string } }
const OUTILS: Record<Choix, Reponse> = {
  facture: {
    question: 'Faire mes factures, rien de plus', nom: 'Tiime', texte: 'Le plus simple pour démarrer, en micro-entreprise comme en société.',
    points: ['Factures illimitées dans l\'offre gratuite, sans carte bancaire', 'Déjà prêt pour la facture électronique (plateforme agréée)', 'Tu le prends en main facilement'],
    bouton: 'Créer mon compte gratuit', href: TIIME_URL, plus: { texte: 'Comparer les outils', href: 'https://guidhote.fr/comparatif-indy-tiime-henrri' },
  },
  recettes: {
    question: 'Suivre aussi mes recettes, avec un compte pro', nom: 'Indy', texte: 'Tes factures, tes recettes et ton compte pro au même endroit.',
    points: ['Offre gratuite avec factures et suivi des recettes', 'Déjà prêt pour la facture électronique (plateforme agréée)', 'Code PREMIERMOIS : 1er mois offert sur les offres payantes, sans engagement'],
    bouton: 'Essayer Indy', href: INDY_URL, plus: { texte: 'Lire mon avis', href: 'https://guidhote.fr/partenaires/indy' },
  },
  comptable: {
    question: 'Je suis en société, avec un comptable', nom: 'Demande à ton comptable', texte: 'Prends la même plateforme que lui : ta comptabilité suivra toute seule.',
    points: ['Tiime et Indy facturent aussi pour une société, avec la TVA', 'Vérifie seulement que la sienne est agréée par l\'État'],
  },
  mien: {
    question: 'J\'ai déjà mon outil', nom: 'C\'est parfait, garde-le', texte: 'Demande-lui seulement s\'il sera agréé par l\'État avant septembre 2027.',
    points: ['Garde toutes tes factures au même endroit', 'Leurs numéros doivent se suivre, sans trou'],
  },
}

export default function FacturationView({ autres, kind, devisInitiaux, suivi, jour, outil, tva, societe, seuils }: {
  /** Carte des autres partenaires (AutresBesoins, rendue côté serveur) */
  autres: React.ReactNode
  kind: ProKind; devisInitiaux: DevisAFacturer[]; suivi: boolean; jour: string; outil: { a: boolean; nom: string | null }
  tva: boolean; societe: boolean; seuils: { tva: number; micro: number }
}) {
  const devisHref = `${METIERS[kind].espace}/devis`
  const [devis, setDevis] = useState(devisInitiaux)
  const [copie, setCopie] = useState<string | null>(null)
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [histoire, setHistoire] = useState(false)
  const [aMien, setAMien] = useState(outil.a)
  const [choix, setChoix] = useState<Choix>(outil.a ? 'mien' : 'facture')
  const [avecTva, setAvecTva] = useState(tva)
  const [clientPro, setClientPro] = useState(false)
  const [seuil, setSeuil] = useState(false)
  const [dit, setDit] = useState<{ texte: string; annuler?: () => void } | null>(null)
  const [pending, start] = useTransition()
  const minuterie = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(minuterie.current), [])
  const dire = (texte: string, annuler?: () => void) => { setDit({ texte, annuler }); clearTimeout(minuterie.current); minuterie.current = setTimeout(() => setDit(null), 5000) }

  const aFaire = devis.filter(d => !estFacture(d))
  const faits = devis.filter(estFacture)
  const total = aFaire.reduce((n, d) => n + d.total_ttc, 0)

  const copier = async (d: DevisAFacturer) => {
    try { await navigator.clipboard.writeText(texteACopier(d)); setCopie(d.id); dire('Lignes copiées. Colle-les dans ta facture.') } catch { setOuvert(d.id); dire('La copie n\'a pas marché. Les lignes sont affichées sous le devis.') }
  }
  const ranger = (d: DevisAFacturer, facture: boolean) => {
    const poser = (v: string | null) => setDevis(l => l.map(x => (x.id === d.id ? { ...x, facture_at: v } : x)))
    poser(facture ? new Date().toISOString() : null)
    setCopie(null)
    dire(facture ? 'Rangé dans tes devis facturés' : 'Remis dans les devis à facturer', facture ? () => ranger(d, false) : undefined)
    start(async () => { const r = await setFacture(kind, d.id, facture); if (!r.ok) { poser(d.facture_at); dire(r.error) } })
  }
  const garder = (oui: boolean) => {
    setAMien(oui)
    start(async () => { const r = await setInvoicingTool(kind, oui, oui ? outil.nom : null); if (!r.ok) { setAMien(!oui); dire(r.error) } })
  }

  const o = OUTILS[choix]
  const mentions: Array<[string, string?]> = [
    societe ? ['Le nom, la forme et le capital de ta société', 'Avec son adresse, son SIREN et la ville du RCS.'] : ['Ton nom suivi de « EI », ton adresse et ton SIRET', 'En société : sa forme, son capital, son SIREN et la ville du RCS.'],
    ['Le nom et l\'adresse de ton client'],
    ['Un numéro unique, qui suit celui d\'avant'],
    ['La date, le détail du travail et le prix'],
    avecTva ? ['Ton numéro de TVA, le taux et le montant pour chaque ligne'] : [`La phrase « ${vatMention('franchise', jour)} »`, jour < '2027-01-01' ? `À partir de janvier 2027 : « ${vatMention('franchise', '2027-01-01')} ».` : undefined],
    ...(clientPro ? [['Le délai de paiement, les pénalités de retard et l\'indemnité de 40 €']] as Array<[string]> : []),
  ]
  const euros = (n: number) => `${n.toLocaleString('fr-FR')}\u00a0€`

  return (
    <div className="jr jc-vars sx">
      <InlineStyle css={CANAL_CSS + RESA_CSS + PROS_CSS} />
      <section className="jr-c jr-hero sx-fh">
        <div className="up">
          <div>
            <h1>{aFaire.length ? `${aFaire.length === 1 ? 'Un devis accepté' : `${aFaire.length} devis acceptés`} à\u00a0facturer` : faits.length ? 'Tout est facturé' : 'Rien à facturer pour le\u00a0moment'}</h1>
            <p>{aFaire.length ? <>{eur(total)} en tout. Copie les lignes, colle-les dans ton outil, et c&apos;est fait.</> : <>Quand un client accepte ton devis, il arrive ici avec son montant et ses lignes. Tu n&apos;as plus qu&apos;à les copier dans ta facture.</>}</p>
          </div>
          <Link className={`jc-cta ${aFaire.length ? 'gl' : 'y'}`} href={devisHref}><Plus size={16} weight="bold" />Faire un devis</Link>
        </div>
        {aFaire.length > 0 && (
          <div className="sx-fa">
            {aFaire.map((d, k) => (
              <div className="sx-fd" key={d.id}>
                <div className="l">
                  <button type="button" className="n" aria-expanded={ouvert === d.id} onClick={() => setOuvert(ouvert === d.id ? null : d.id)}>
                    <b><span>{d.client_name || 'Client sans nom'}</span>{ouvert === d.id ? <CaretUp size={13} weight="bold" /> : <CaretDown size={13} weight="bold" />}</b>
                    <small>{d.accepted_at ? `Accepté le ${frDate(d.accepted_at).replace(` ${jour.slice(0, 4)}`, '')}` : 'Accepté'}{d.client_is_pro ? ', client professionnel' : ''}</small>
                  </button>
                  <span className="m">{eur(d.total_ttc)}</span>
                  {suivi && copie === d.id
                    ? <button type="button" className="jc-cta y" disabled={pending} onClick={() => ranger(d, true)}><Check size={16} weight="bold" />C&apos;est facturé</button>
                    : <button type="button" className={`jc-cta ${!copie && k === 0 ? 'y' : 'gl'}`} onClick={() => copier(d)}><Copy size={16} weight="bold" />Copier les lignes</button>}
                </div>
                {ouvert === d.id && (
                  <div className="d">
                    {d.lines.map((l, i) => <div key={i}><span>{l.label}{Number(l.qty) !== 1 ? `, ${Number(l.qty).toLocaleString('fr-FR')} x ${eur(l.unit_price)}` : ''}</span><span>{eur(lineAmount(l))}</span></div>)}
                    {d.vat_mode === 'tva' && <div><span>TVA {d.vat_rate.toLocaleString('fr-FR')}&nbsp;%</span><span>{eur(d.total_tva)}</span></div>}
                    <div className="b">{suivi && copie !== d.id && <button type="button" className="sx-l" disabled={pending} onClick={() => ranger(d, true)}>Je l&apos;ai déjà facturé</button>}<Link className="sx-l" style={{ color: '#FFD56B' }} href={`${devisHref}/${d.id}`}>Voir le devis</Link></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {aMien ? (
        <section className="jr-c sx-lg">
          <span className="sx-i"><Receipt size={18} /></span>
          <span className="sx-x">Tu factures avec {outil.nom || 'ton propre outil'}<small>Demande-lui s&apos;il sera agréé par l&apos;État avant septembre 2027.</small></span>
          <button type="button" className="sx-l" disabled={pending} onClick={() => garder(false)}>Changer</button>
        </section>
      ) : (
        <div className="sx-g2">
          <section className="jr-c">
            <h2>Où faire tes factures&nbsp;?</h2>
            <p className="sx-su">Réponds à une question, je te dis quoi prendre.</p>
            <div className="sx-qs" role="group" aria-label="Ce que tu cherches">
              {(Object.keys(OUTILS) as Choix[]).map(k => <button key={k} type="button" className={k === choix ? 'on' : ''} aria-pressed={k === choix} onClick={() => setChoix(k)}><i />{OUTILS[k].question}</button>)}
            </div>
          </section>
          <section className="jr-c sx-rc" aria-live="polite">
            <span className="jc-lab">{o.href ? 'Mon conseil pour toi' : 'Pour toi'}</span>
            <div className={`nm${o.href ? '' : ' s'}`}>{o.nom}</div>
            <p>{o.texte}</p>
            <ul className="sx-ck">{o.points.map(p => <li key={p}><Check size={16} weight="bold" /><span>{p}</span></li>)}</ul>
            {o.href && <div className="ac"><a className="jc-cta g" href={o.href} target="_blank" rel="sponsored noopener">{o.bouton}<ArrowUpRight size={15} weight="bold" /></a>{o.plus && <a className="sx-l" href={o.plus.href} target="_blank" rel="noopener">{o.plus.texte}</a>}</div>}
            {o.href && <p className="af">Lien affilié : {o.nom} me verse une commission si tu t&apos;inscris, sans surcoût pour toi.</p>}
            {choix === 'mien' && <div className="ac"><button type="button" className="jc-cta g" disabled={pending} onClick={() => garder(true)}><Check size={16} weight="bold" />Garder mon outil</button></div>}
          </section>
        </div>
      )}

      {autres}

      {faits.length > 0 && (
        <section className="jr-c sx-rg">
          <button type="button" aria-expanded={histoire} onClick={() => setHistoire(!histoire)}><Check size={18} weight="bold" /><span className="sx-x">{faits.length === 1 ? '1 devis déjà facturé' : `${faits.length} devis déjà facturés`}</span>{histoire ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</button>
          {histoire && faits.map(d => <div key={d.id}><span className="sx-x">{d.client_name || 'Client sans nom'}, {eur(d.total_ttc)}</span><button type="button" className="sx-l" disabled={pending} onClick={() => ranger(d, false)}>Remettre à facturer</button></div>)}
        </section>
      )}

      <div className="sx-g2">
        <section className="jr-c">
          <h2>Avant d&apos;envoyer ta facture</h2>
          <p className="sx-su">Vérifie que tout y est. Tiime et Indy l&apos;ajoutent pour toi.</p>
          <div className="jc-wrap" style={{ margin: '16px 0 18px' }}>
            <div className="sx-seg" role="group" aria-label="TVA">{[false, true].map(v => <button key={String(v)} type="button" className={v === avecTva ? 'on' : ''} aria-pressed={v === avecTva} onClick={() => setAvecTva(v)}>{v ? 'Avec TVA' : 'Sans TVA'}</button>)}</div>
            <div className="sx-seg" role="group" aria-label="Client">{[false, true].map(v => <button key={String(v)} type="button" className={v === clientPro ? 'on' : ''} aria-pressed={v === clientPro} onClick={() => setClientPro(v)}>{v ? 'Client pro' : 'Client particulier'}</button>)}</div>
          </div>
          <ul className="sx-ck" style={{ marginBottom: 0 }}>{mentions.map(([t, p]) => <li key={t}><Check size={16} weight="bold" /><span>{t}{p && <small>{p}</small>}</span></li>)}</ul>
        </section>
        <section className="jr-c">
          <h2>Ce qui change le 1er&nbsp;septembre&nbsp;2027</h2>
          <p className="sx-su">Toutes les petites entreprises sont concernées. Tu dois déjà pouvoir recevoir les factures électroniques de tes fournisseurs.</p>
          <div style={{ marginTop: 8 }}>
            <Ligne Icon={Buildings} titre="Ton client est un pro">{kind === 'photographer' ? 'Une agence, une conciergerie ou une société' : 'Une conciergerie ou une société'} : ta facture part par ta plateforme, plus par e-mail.</Ligne>
            <Ligne Icon={User} titre="Ton client est un particulier">Tu peux toujours lui envoyer un PDF. Ta plateforme prévient les impôts pour toi.</Ligne>
            <Ligne Icon={Receipt} titre="Tes factures">Elles indiquent aussi le SIREN du client pro et « prestation de services ». Avec TVA, l&apos;option pour la TVA sur les débits si tu l&apos;as choisie.</Ligne>
            <Ligne Icon={FileText} titre="Tes devis">Rien ne change, tu continues de les faire ici.</Ligne>
          </div>
        </section>
      </div>

      <section className="jr-c sx-rg">
        <button type="button" aria-expanded={seuil} onClick={() => setSeuil(!seuil)}><Lightbulb size={18} /><span className="sx-x">Jusqu&apos;où rester sans TVA et en micro-entreprise&nbsp;?</span>{seuil ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</button>
        {seuil && <div className="sx-ex"><p><strong>Sans TVA :</strong> jusqu&apos;à {euros(seuils.tva)} encaissés par an, pour des prestations de services. Au-delà, ou si tu l&apos;as choisi, tu factures la TVA.</p><p><strong>En micro-entreprise :</strong> jusqu&apos;à {euros(seuils.micro)} par an pour les services.</p></div>}
      </section>
      <p className="sx-src">
        Sources : <a href="https://www.impots.gouv.fr/professionnel/je-passe-la-facturation-electronique" target="_blank" rel="noopener noreferrer">impots.gouv.fr</a> (facture électronique),{' '}
        <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F31808" target="_blank" rel="noopener noreferrer">service-public.gouv.fr</a> (mentions obligatoires),{' '}
        <a href="https://www.legifiscal.fr/actualites-fiscales/4436-nouveaux-seuils-micro-entreprises-annee-2026.html" target="_blank" rel="noopener noreferrer">LégiFiscal</a> (seuils 2026).
      </p>
      <div role="status" aria-live="polite" className="sx-dit">{dit && <><span>{dit.texte}</span>{dit.annuler && <button type="button" onClick={dit.annuler}>Annuler</button>}</>}</div>
    </div>
  )
}

function Ligne({ Icon, titre, children }: { Icon: typeof User; titre: string; children: React.ReactNode }) {
  return <div className="sx-ro2"><span className="sx-i"><Icon size={18} /></span><span><b>{titre}</b>{children}</span></div>
}
