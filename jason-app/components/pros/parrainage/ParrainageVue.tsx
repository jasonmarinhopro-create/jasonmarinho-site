'use client'
// « Parrainage » des pros (refait le 25/12/2026, maquette validée par Jason).
// En haut, le prix de la prochaine année selon le nombre de filleuls ; dessous,
// l'invitation prête à envoyer et les filleuls. Règles et prix : lib/parrainage.
import { useEffect, useState, useTransition } from 'react'
import { ArrowUpRight, Broom, Camera, CaretDown, CaretUp, Check, Copy, Question, ShareNetwork, Wrench } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useToast } from '@/components/ui/Toast'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import type { EtatParrainage, FilleulVue } from '@/lib/parrainage/serveur'
import { ETAPES, FILLEULS_MAX, PCT_PAR_FILLEUL, PRIX_STANDARD, messageInvitation, messageRappel, prixAvecFilleuls, prixCourt, titreParrainage } from '@/lib/parrainage/affichage'
import { debloquerDemandes } from '@/lib/pros/debloquer-action'
import type { ProKind } from '@/lib/pros/metiers'
import { PROS_CSS } from '../stats/stats-css'
import { AX_CSS } from '../avis/ax-css'

const CONDITIONS = 'https://guidhote.fr/cgvu#parrainage'
const jour = (iso: string, annee = true) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(annee ? { year: 'numeric' as const } : {}), timeZone: 'Europe/Paris' }).replace(' ', '\u00a0')
const nb = (n: number) => n ? `${n} filleul${n > 1 ? 's' : ''}` : 'Aucun'

export default function ParrainageVue({ etat, kind, apercu }: { etat: EtatParrainage; kind: ProKind; apercu: boolean }) {
  const [explique, setExplique] = useState(false)
  return (
    <div className="jr jc-vars sx ax">
      <InlineStyle css={CANAL_CSS + RESA_CSS + PROS_CSS + AX_CSS} />
      <Prix etat={etat} />
      <div className="ax-g">
        {etat.payant && etat.lien ? <Invitation lien={etat.lien} /> : <PasserStandard kind={kind} apercu={apercu} payant={etat.payant} />}
        {etat.filleuls.length ? <Filleuls etat={etat} /> : <AQui kind={kind} />}
      </div>
      <section className="jr-c sx-rg">
        <button type="button" aria-expanded={explique} onClick={() => setExplique(!explique)}><Question size={18} /><span className="sx-x">Comment ça marche&nbsp;?</span>{explique ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</button>
        {explique && (
          <div className="sx-ex">
            <p>Ton filleul crée sa fiche avec ton lien et prend son abonnement. Il paie 63,98&nbsp;€ au lieu de 79,98&nbsp;€ sa première année Standard.</p>
            <p>Ton prochain renouvellement baisse tout seul de {PCT_PAR_FILLEUL}&nbsp;% pour chaque filleul qui a payé. À {FILLEULS_MAX} filleuls, ton année est offerte.</p>
            <p>Le compteur repart à zéro après chaque renouvellement.</p>
            <p>S&apos;il s&apos;inscrit plus tard ou sur un autre appareil, il écrit ton code dans sa demande d&apos;inscription.</p>
            <a className="sx-l" href={CONDITIONS} target="_blank" rel="noopener noreferrer">Lire les conditions<ArrowUpRight size={13} weight="bold" /></a>
          </div>
        )}
      </section>
    </div>
  )
}

function Prix({ etat }: { etat: EtatParrainage }) {
  const n0 = Math.min(etat.nPeriode, FILLEULS_MAX)
  const [n, setN] = useState(n0)
  const p = etat.prochain
  const normal = p?.normal || PRIX_STANDARD
  // Le montant réel de Stripe pour la situation du jour, la règle pour les autres
  const prix = (k: number) => k === n0 && p ? p.montant : prixAvecFilleuls(normal, k)
  return (
    <section className="jr-c jr-hero">
      <div className="ax-up">
        <div><h1>{titreParrainage(n0)}</h1><p>Chaque pro qui s&apos;abonne grâce à toi enlève {PCT_PAR_FILLEUL}&nbsp;% à ta prochaine année. Lui aussi gagne {PCT_PAR_FILLEUL}&nbsp;% sur sa première année Standard.</p></div>
        <div className="ax-px" aria-live="polite">
          {prix(n) < normal && <s>{prixCourt(normal)}</s>}<b>{prixCourt(prix(n))}</b>
          <small>{n === n0 && p ? `à payer le ${jour(p.date)}` : n ? `ta prochaine année avec ${nb(n)}` : 'ton année sans filleul'}</small>
        </div>
      </div>
      <div className="ax-pr" role="group" aria-label="Prix selon le nombre de filleuls">
        {Array.from({ length: FILLEULS_MAX + 1 }, (_, k) => <button key={k} type="button" className={k === n ? 'on' : ''} aria-pressed={k === n} onClick={() => setN(k)}>{nb(k)}<b>{prix(k) ? prixCourt(prix(k)) : 'Offert'}</b></button>)}
      </div>
    </section>
  )
}

function useCopie() {
  const toast = useToast()
  return async (texte: string, dit: string) => { try { await navigator.clipboard.writeText(texte); toast.success(dit) } catch { toast.error('La copie n\'a pas marché. Sélectionne le texte à la main.') } }
}

function Invitation({ lien }: { lien: string }) {
  const copier = useCopie()
  const [partage, setPartage] = useState(false)
  useEffect(() => setPartage(typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches), [])
  const msg = messageInvitation(lien)
  const code = lien.split('/').pop() ?? ''
  const envoyer = async () => {
    if (partage) { try { await navigator.share({ text: msg }); return } catch (e) { if ((e as Error)?.name === 'AbortError') return } }
    await copier(msg, 'Invitation copiée. Colle-la dans un message.')
  }
  return (
    <section className="jr-c">
      <h2>Ton invitation est prête</h2><p className="sx-su">Envoie-la à un pro que tu connais</p>
      <div className="ax-bu">{msg.slice(0, -lien.length)}<em>{lien.replace('https://', '').replace(code, '')}<wbr />{code}</em></div>
      <div className="ax-ba w" style={{ padding: 0 }}>
        <button type="button" className="jc-cta g" onClick={envoyer}>{partage ? <ShareNetwork size={17} /> : <Copy size={17} />}{partage ? 'Envoyer l\'invitation' : 'Copier l\'invitation'}</button>
        {!partage && <>
          <a className="sx-l" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className="sx-l" href={`mailto:?subject=${encodeURIComponent('Rejoins l\'annuaire des pros de Guidhôte : -20 % la première année')}&body=${encodeURIComponent(msg)}`}>E-mail</a>
        </>}
        <button type="button" className="sx-l" onClick={() => copier(lien, 'Lien copié.')}>Copier le lien seul</button>
      </div>
      <div className="ax-co">Au téléphone, donne ton code <button type="button" className="c" onClick={() => copier(code, 'Code copié.')} aria-label={`Copier le code ${code}`}>{code}<Copy size={14} /></button></div>
    </section>
  )
}

function PasserStandard({ kind, apercu, payant }: { kind: ProKind; apercu: boolean; payant: boolean }) {
  const [pending, start] = useTransition()
  const toast = useToast()
  if (payant) return <section className="jr-c"><h2>Ton lien arrive</h2><p className="ax-p">Il n&apos;a pas pu être préparé pour le moment. Rouvre cette page dans quelques minutes.</p></section>
  const go = () => start(async () => {
    // Compte admin sur la fiche d'un pro : jamais grisé sans raison (Jason, 25/12/2026), on explique
    if (apercu) { toast.info('Tu regardes la fiche d\'un pro avec ton compte administrateur. Chez lui, ce bouton ouvre la page de paiement.'); return }
    const r = await debloquerDemandes(kind).catch(() => ({ error: 'Le paiement n\'a pas pu s\'ouvrir. Réessaie.' }) as Awaited<ReturnType<typeof debloquerDemandes>>)
    if (r.checkoutUrl) { window.location.href = r.checkoutUrl; return }
    if (r.info) toast.success(r.info); else toast.error(r.error ?? 'Paiement indisponible pour le moment.')
  })
  return (
    <section className="jr-c">
      <h2>Il te faut la formule Standard</h2>
      <p className="ax-p">Le parrainage est réservé aux fiches Standard et Fondateur. En Standard, tu reçois aussi toutes tes demandes en entier, avec les coordonnées des&nbsp;hôtes.</p>
      <p className="ax-p x"><b>{prixCourt(PRIX_STANDARD)}</b> par an</p>
      <button type="button" className="jc-cta g" onClick={go} disabled={pending}>{pending && !apercu ? 'Ouverture du paiement…' : 'Passer en Standard'}</button>
    </section>
  )
}

function AQui({ kind }: { kind: ProKind }) {
  const L: Array<{ k: ProKind; Icon: typeof Camera; t: string; d: string }> = [
    { k: 'photographer', Icon: Camera, t: 'Le photographe d\'un de tes clients', d: 'Il cherche les mêmes hôtes que toi.' },
    { k: 'cleaner', Icon: Broom, t: 'L\'équipe de ménage que tu croises', d: 'Elle connaît beaucoup d\'hôtes près de chez toi.' },
    { k: 'depannage', Icon: Wrench, t: 'Le plombier ou l\'électricien du coin', d: 'Les hôtes ont souvent besoin de lui en urgence.' },
  ]
  const moi = L.find(x => x.k === kind)!
  const confrere = kind === 'photographer' ? 'Un photographe d\'une autre ville' : kind === 'cleaner' ? 'Une équipe d\'une autre ville' : 'Un artisan d\'une autre ville'
  return (
    <section className="jr-c">
      <h2>À qui l&apos;envoyer&nbsp;?</h2><p className="sx-su">Tu connais sûrement un pro qui cherche des clients</p>
      <ul className="ax-li3">
        {L.filter(x => x.k !== kind).map(x => <li key={x.k}><span className="sx-i"><x.Icon size={18} /></span><span><b>{x.t}</b>{x.d}</span></li>)}
        <li><span className="sx-i"><moi.Icon size={18} /></span><span><b>{confrere}</b>Vous ne serez pas en concurrence.</span></li>
      </ul>
    </section>
  )
}

function Filleuls({ etat }: { etat: EtatParrainage }) {
  return (
    <section className="jr-c">
      <h2>Tes filleuls</h2>
      <p className="sx-su">{etat.prochain ? `Le compteur repart à zéro le ${jour(etat.prochain.date)}` : 'Seuls les filleuls qui paient comptent'}</p>
      <ul className="ax-fi">{etat.filleuls.map((f, i) => <Filleul key={i} f={f} />)}</ul>
    </section>
  )
}

function Filleul({ f }: { f: FilleulVue }) {
  const copier = useCopie()
  const k = ETAPES.findIndex(e => e.cle === f.etape)
  const fini = f.etape === 'payant'
  const refus = f.etape === 'refuse' || f.recompense === 'refusee'
  const enCours = !fini && !refus
  return (
    <li>
      <div className="ax-qi">
        <i aria-hidden="true">{f.nom.split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase()}</i>
        <span><b>{f.nom}</b><small>{f.metier && `${f.metier[0].toUpperCase()}${f.metier.slice(1)}, `}{f.metier ? 'depuis' : 'Depuis'} le {jour(f.depuis, false)}</small></span>
        {fini && f.recompense === 'accordee' && <span className="ax-ok">{PCT_PAR_FILLEUL}&nbsp;% gagnés</span>}
        {fini && !f.recompense && <span className="ax-ok"><Check size={15} weight="bold" /> Abonné</span>}
      </div>
      {refus && <small style={{ display: 'block', marginTop: 8, fontSize: 13, color: 'var(--text-3)' }}>{f.etape === 'refuse' ? 'Ne compte pas : même pro que toi.' : 'Ne compte pas pour ta réduction.'}</small>}
      {fini && f.recompense === 'plafond' && <small style={{ display: 'block', marginTop: 8, fontSize: 13, color: 'var(--text-3)' }}>Ton année était déjà offerte.</small>}
      {enCours && <>
        <div className="ax-ep">{['Inscription', 'Fiche complète', 'Abonnement'].map((t, j) => <span key={t} className={j <= k ? 'f' : undefined}><u />{t}</span>)}</div>
        <button type="button" className="sx-l" style={{ minHeight: 44, marginTop: 4 }} onClick={() => copier(messageRappel(f.etape), 'Rappel copié. Colle-le dans un message.')}>Copier un petit rappel</button>
      </>}
    </li>
  )
}
