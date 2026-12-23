'use client'

// « À envoyer » (24/12/2026, maquette validée par Jason) : à gauche les
// voyageurs à qui écrire aujourd'hui, à droite un seul message, déjà rempli.
// Ce qui manque se tape dans le message et se garde dans la fiche du logement.
import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUUpLeft, CaretRight, Check, PencilSimple, Plus, Translate } from '@phosphor-icons/react/dist/ssr'
import Envoyer from '@/components/messages/Envoyer'
import BulleRemplir, { completer } from '@/components/messages/BulleRemplir'
import EditeurMessage from '@/components/messages/EditeurMessage'
import { composer, coteDe, remplir, textesDe, valeurs, type MessageSources } from '@/lib/messages/compose'
import { champDe, lireHeure } from '@/lib/messages/champs'
import type { MessagesData, MessagesLogement } from '@/lib/messages/load'
import { MOMENT_BY_KEY, enabledMoments, messagesToSend, stayStatus, type MessageItem, type MomentKey, type MomentPerso, type Platform } from '@/lib/messages/sequence'
import { LANGUES, estPerso, nomInfo, type Langue, type TexteHote } from '@/lib/messages/textes'
import { garderInfoLogement, markMessageSent } from './messages-actions'
import Situations, { type Modele } from './Situations'

export type Sources = Omit<MessageSources, 'settings' | 'textes'>
export const PLATEFORME: Record<Platform, string | null> = { airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo', direct: null }
export const labelDe = (cle: string, textes: TexteHote[]) => MOMENT_BY_KEY[cle as MomentKey]?.label ?? textes.find(t => t.cle === cle)?.titre ?? 'Message'
export const persosDe = (textes: TexteHote[]): MomentPerso[] => textes.flatMap(t => estPerso(t.cle) && t.actif && t.ancrage && t.decalage !== null ? [{ key: t.cle, from: t.ancrage, offset: t.decalage }] : [])
export const trouver = (logements: MessagesLogement[], nom: string) => logements.find(l => l.nom.trim().toLowerCase() === nom.trim().toLowerCase()) ?? null
/** Le logement avec l'info que l'hôte vient de taper : les messages suivants l'ont déjà */
export function avecInfo(l: MessagesLogement, tag: string, v: string): MessagesLogement {
  const c = champDe(tag)
  if (!c) return l
  if (c === 'acces_instructions' || c === 'parking_info' || c === 'poubelles_localisation') return { ...l, infos_pratiques: { ...(l.infos_pratiques ?? {}), [c]: v } }
  return { ...l, [c]: c.startsWith('heure') ? lireHeure(v) ?? v : v }
}

const jourCourt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
const initiale = (it: MessageItem) => (it.stay.prenom ?? it.stay.logementNom).trim().charAt(0).toUpperCase()

export default function MessagesView(p: MessagesData & {
  sources: Sources; today: string; scopeNom: string | null; scopeChip: React.ReactNode
  modeles: Modele[]; toutVoir: boolean; categorie: string | null
}) {
  const [sent, setSent] = useState(() => new Set(p.sent))
  const [compte, setCompte] = useState(p.sentThisMonth)
  const [logements, setLogements] = useState(p.logements)
  const [choisi, setChoisi] = useState<string | null>(null)
  const [langue, setLangue] = useState<Langue>('fr')
  const [tape, setTape] = useState<Record<string, Record<string, string>>>({})
  const [garder, setGarder] = useState(true)
  const [edite, setEdite] = useState(false)
  const [brouillon, setBrouillon] = useState<Record<string, string>>({})
  const [avis, setAvis] = useState<{ texte: string; item?: MessageItem } | null>(null)
  const [tousJour, setTousJour] = useState(false)
  const conv = useRef<HTMLElement>(null)

  const src: MessageSources = { ...p.sources, settings: p.settings, textes: p.textes }
  const items = useMemo(() => messagesToSend(p.stays, enabledMoments(p.settings), sent, p.today, 7, 2, persosDe(p.textes)), [p.stays, p.settings, p.textes, sent, p.today])
  const jour = items.filter(i => i.date <= p.today), suite = items.filter(i => i.date > p.today)
  const it = items.find(i => i.id === choisi) ?? jour[0] ?? null
  const nomDe = (i: MessageItem) => i.stay.prenom ?? 'Voyageur'

  function ouvrir(id: string) {
    setChoisi(id); setEdite(false); setLangue('fr'); setAvis(null)
    if (window.matchMedia('(max-width: 900px)').matches) requestAnimationFrame(() => conv.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  async function noter(i: MessageItem, on: boolean, texte?: string) {
    const poser = (v: boolean) => { setSent(prev => { const n = new Set(prev); if (v) n.add(i.id); else n.delete(i.id); return n }); setCompte(c => c + (v ? 1 : -1)) }
    poser(on); setEdite(false); setLangue('fr')
    setChoisi(on ? null : i.id)
    setAvis(on ? { texte: texte ?? `Message de ${nomDe(i)} noté comme envoyé.`, item: i } : null)
    const r = await markMessageSent(i.stay.key, i.moment, on).catch(() => ({ error: 'réseau' }))
    if (r.error) { poser(!on); setAvis({ texte: "Ce n'est pas enregistré. Vérifie ta connexion et réessaie." }) }
  }

  const lg = it ? trouver(logements, it.stay.logementNom) : null
  const cote = it ? coteDe(src, it.moment) : 'arrivee'
  const pret = it ? composer(src, it.moment, it.stay, lg, langue) : null
  const l: Langue = pret?.langues.includes(langue) ? langue : 'fr'
  const cleBrouillon = it ? `${it.id}|${l}` : ''
  const brut = it ? brouillon[cleBrouillon] ?? textesDe(src, it.moment, it.stay.platform)?.[l] ?? '' : ''
  const vals = it ? valeurs(it.stay, lg, src.hostFullName, cote, l) : {}
  const morceaux = brouillon[cleBrouillon] !== undefined ? remplir(brut, vals) : pret?.morceaux ?? []
  const mien = it ? tape[it.id] ?? {} : {}
  const vides = [...new Set(morceaux.filter(m => m.t === 'trou' && !mien[m.v]?.trim()).map(m => m.v))]
  const gardables = lg ? morceaux.filter(m => m.t === 'trou' && champDe(m.v) && mien[m.v]?.trim()).map(m => m.v) : []

  function pretAPartir() {
    if (!vides.length) return true
    setAvis({ texte: `Il manque : ${vides.map(nomInfo).join(', ')}. Complète, ou retire la ligne avec « … » puis « Modifier le texte ».` })
    conv.current?.querySelector<HTMLInputElement>('input[data-trou]')?.focus()
    return false
  }
  function envoye(par: string) {
    if (!it) return
    if (lg && garder) for (const k of new Set(gardables)) {
      const v = mien[k].trim()
      setLogements(prev => prev.map(x => x.id === lg.id ? avecInfo(x, k, v) : x))
      void garderInfoLogement(lg.id, champDe(k)!, v)
    }
    void noter(it, true, par === 'copie' ? `Message de ${nomDe(it)} copié et noté comme envoyé.` : undefined)
  }

  const vide = p.stays.length === 0
  const bandeau = avis && (
    <div className="me-ok" role="status">{avis.item && <Check size={17} weight="bold" />}<span>{avis.texte}</span>
      {avis.item && <button type="button" className="jc-lnk" onClick={() => void noter(avis.item!, false)}><ArrowUUpLeft size={15} />Annuler</button>}</div>
  )
  const situations = <Situations modeles={p.modeles} textes={p.textes} stays={p.stays} logements={logements} hote={src.hostFullName} today={p.today} toutVoir={p.toutVoir} categorie={p.categorie} />

  if (vide) return (
    <div className="jc-vars jr jf me">
      <CompteNeuf src={src} logement={p.logements[0] ?? null} hasCalendar={p.hasCalendar} scopeNom={p.scopeNom} chip={p.scopeChip} />
      {situations}
    </div>
  )
  return (
    <div className="jc-vars jr jf me">
      <div className="me-w">
        <div className="me-lf">
          <section className="jr-c jr-hero">
            {p.scopeChip}
            <h1>{jour.length ? <>{jour.length} message{jour.length > 1 ? 's' : ''} <em>à envoyer</em></> : <>Rien à envoyer <em>aujourd&apos;hui</em></>}</h1>
            {jour.length > 0 ? <>
              <div className="me-q">{(tousJour ? jour : jour.slice(0, 6)).map(i => (
                <button type="button" key={i.id} className={it?.id === i.id ? 'on' : ''} aria-pressed={it?.id === i.id} onClick={() => ouvrir(i.id)}>
                  <i>{initiale(i)}</i><span><b>{nomDe(i)}</b><small>{labelDe(i.moment, p.textes)}, {stayStatus(i.stay, p.today)}</small></span><CaretRight size={16} />
                </button>
              ))}</div>
              {!tousJour && jour.length > 6 && <button type="button" className="jc-lnk" onClick={() => setTousJour(true)}>Voir les {jour.length - 6} autres</button>}
            </> : <p>{suite[0] ? `Prochain message ${jourCourt(suite[0].date, { weekday: 'long' })}, pour ${suite[0].stay.prenom ?? `ton voyageur de ${suite[0].stay.logementNom}`}.` : 'Les prochains messages apparaîtront ici le bon jour.'}</p>}
          </section>
          <section className="jr-c dj">
            <div className="me-hh"><h2>Les prochains jours</h2>{compte > 0 && <span className="n">{compte} envoyé{compte > 1 ? 's' : ''} ce mois-ci</span>}</div>
            {suite.slice(0, 6).map(i => (
              <button type="button" className="me-dy" key={i.id} onClick={() => ouvrir(i.id)}>
                <span className="d"><b>{jourCourt(i.date, { weekday: 'short' })}</b>{jourCourt(i.date, { day: 'numeric', month: 'short' })}</span>
                <span><b>{nomDe(i)}</b><small>{labelDe(i.moment, p.textes)}, {i.stay.logementNom}</small></span><CaretRight size={16} />
              </button>
            ))}
            {!suite.length && <p className="me-sub" style={{ marginTop: 10 }}>Rien de prévu dans les 7 jours qui viennent.</p>}
          </section>
        </div>

        <section className="jr-c me-cv" ref={conv}>
          {bandeau}
          {it ? <>
            <div className="hd"><h2>{labelDe(it.moment, p.textes)}{it.stay.prenom ? `, pour ${it.stay.prenom}` : ''}</h2><small>{it.stay.logementNom}, {stayStatus(it.stay, p.today)}{it.date < p.today ? ', en retard' : ''}</small></div>
            {edite ? <>
              <EditeurMessage key={cleBrouillon} brut={brut} valeurs={vals} label="Texte du message" onChange={v => setBrouillon(b => ({ ...b, [cleBrouillon]: v }))} />
              <p className="me-sub">Seulement pour ce voyageur. Pour changer le message de tout le monde : <Link prefetch={false} className="jc-lnk" style={{ display: 'inline', padding: 0 }} href="/dashboard/gabarits?vue=textes">Mes textes</Link>.</p>
              <div className="me-one"><button type="button" className="jc-cta g" onClick={() => setEdite(false)}><Check size={17} />Terminé</button></div>
            </> : <>
              <div className="me-pa">
                <BulleRemplir morceaux={morceaux} tape={mien} onTape={(k, v) => { setAvis(null); setTape(t => ({ ...t, [it.id]: { ...(t[it.id] ?? {}), [k]: v } })) }} />
                {gardables.length > 0 && lg && <label className="me-kp"><input type="checkbox" checked={garder} onChange={e => setGarder(e.target.checked)} />Garder pour {lg.nom}</label>}
              </div>
              <Envoyer key={it.id} prenom={it.stay.prenom} tel={it.stay.tel} email={it.stay.email} plateforme={PLATEFORME[it.stay.platform]} sujet={it.moment === 'avis' ? 'Merci pour votre séjour' : 'Votre séjour'}
                texte={completer(morceaux, mien)} avant={pretAPartir} onSent={envoye}
                plus={[
                  { label: 'Modifier le texte', Icon: PencilSimple, onClick: () => { setAvis(null); setEdite(true) } },
                  ...LANGUES.filter(x => x.key !== l && pret?.langues.includes(x.key)).map(x => ({ label: x.key === 'fr' ? 'Revenir au français' : `Passer en ${x.nom}`, Icon: Translate, onClick: () => setLangue(x.key) })),
                  { label: "Je l'ai déjà envoyé", Icon: Check, onClick: () => void noter(it, true) },
                ]} />
            </>}
          </> : <div className="me-vd"><i><Check size={26} weight="bold" /></i><h2>Tout est à jour</h2><p>Le prochain message apparaîtra ici le bon jour.</p></div>}
        </section>
      </div>
      {situations}
    </div>
  )
}

function CompteNeuf({ src, logement, hasCalendar, scopeNom, chip }: { src: MessageSources; logement: MessagesLogement | null; hasCalendar: boolean; scopeNom: string | null; chip: React.ReactNode }) {
  const demo: MessagesLogement = { id: '', nom: 'Studio du Port', adresse: '12 quai du Port, Sète', heure_arrivee: '16:00', wifi_nom: 'PortWifi', wifi_mdp: 'mariniere34', infos_pratiques: { acces_instructions: 'La clé est chez Mme Petit, au 1er étage.' } }
  const exemple = composer({ ...src, settings: [], customizations: [], textes: [] }, 'veille-arrivee', { prenom: 'Camille', logementNom: demo.nom, dateArrivee: '2027-05-14', dateDepart: '2027-05-17', platform: 'direct' }, demo, 'fr')!
  const manque = logement ? ([[logement.adresse, "l'adresse"], [logement.heure_arrivee, "l'heure d'arrivée"], [logement.wifi_mdp || logement.infos_pratiques?.wifi_password, 'le Wi-Fi'], [logement.infos_pratiques?.acces_instructions || logement.code_acces, 'comment on entre']] as const).filter(([v]) => !v).map(([, n]) => n) : []
  const fait = <span className="jc-lab" style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--accent-text)' }}><Check size={15} weight="bold" />C&apos;est fait</span>
  return <>
    <div className="me-w">
      <div className="me-lf"><section className="jr-c jr-hero sp">
        <div>{chip}<h1>Tes messages <em>sont déjà écrits</em></h1>
          <p style={{ marginTop: 12, fontSize: 15.5 }}>{hasCalendar ? `Aucune réservation dans les jours qui viennent${scopeNom ? ` pour ${scopeNom}` : ''}. ` : ''}Arrivée, départ, remerciement : dès qu&apos;une réservation approche, le bon message t&apos;attend ici le bon jour.</p></div>
        <div className="jf-w"><Link className="jc-cta y" href="/dashboard/reservations"><Plus size={16} />Ajouter une réservation</Link><Link prefetch={false} className="jc-cta gl" href="/dashboard/gabarits?vue=textes">Lire mes messages</Link></div>
      </section></div>
      <section className="jr-c me-cv"><div className="hd"><h2>Exemple : message d&apos;arrivée</h2><small>avec un voyageur inventé</small></div><div className="me-pa"><div className="me-bu">{exemple.morceaux.map((m, i) => m.t === 'text' ? m.v : <b key={i}>{m.v}</b>)}</div></div></section>
    </div>
    <section className="jr-c"><h2>Pour qu&apos;ils se remplissent tout seuls</h2>
      <div className="me-st">
        <div><b>Relie ton calendrier</b><p>Airbnb ou Booking : je connais tes arrivées et tes départs.</p>{hasCalendar ? fait : <Link prefetch={false} className="jc-cta l" href={logement ? `/dashboard/logements/${logement.id}#calendriers` : '/dashboard/logements?new=1'}>Relier</Link>}</div>
        <div><b>{logement ? 'Complète ton logement' : 'Ajoute ton logement'}</b><p>{!logement ? 'Son adresse, son Wi-Fi et comment on y entre.' : manque.length ? `Il manque ${manque.join(', ')}.` : 'Tout ce dont tes messages ont besoin est là.'}</p>{logement && !manque.length ? fait : <Link prefetch={false} className="jc-cta l" href={logement ? `/dashboard/logements/${logement.id}#modifier-accueil` : '/dashboard/logements?new=1'}>{logement ? 'Compléter' : 'Ajouter'}</Link>}</div>
        <div><b>Relis le message d&apos;arrivée</b><p>C&apos;est celui que tes voyageurs attendent le plus.</p><Link prefetch={false} className="jc-cta l" href="/dashboard/gabarits?vue=textes">Relire</Link></div>
      </div>
    </section>
  </>
}
