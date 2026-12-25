'use client'

// « Cette semaine » : des nuits à remplir, puis une action à la fois.
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChatCircle, Check, GlobeSimple, LinkSimple, MegaphoneSimple, PaperPlaneTilt, User, UsersThree } from '@phosphor-icons/react/dist/ssr'
import { diffDays, shiftDay } from '@/lib/calendar/stays'
import { duAuCourt, ilYA, jourLong, joursAffiches, lundiDe, nbNuits, nuitsTexte, periodesLibres, propositionDuMoment, toucher, type Nuits } from '@/lib/voyageurs-direct/nuits'
import { morceaux, venuEn } from '@/lib/voyageurs-direct/message'
import { enRegion, membres } from '@/lib/voyageurs-direct/groupes'
import { planSemaine, TROUVE, type Trouve } from '@/lib/voyageurs-direct/plan'
import { direTrouve, garderLien, reserverParMessage } from '../actions'
import { Pli, Rang, Titre } from './bouts'
import FenetreMessage, { DRIING } from './FenetreMessage'
import FenetreGroupe from './FenetreGroupe'
import type { DonneesTv, LogementTv } from './donnees'
import { useVoyageurs } from './useVoyageurs'

const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const calendrier = (l: LogementTv) => (l.id ? `/dashboard/logements/${l.id}#calendriers` : '/dashboard/logements?new=1')

function Calendrier({ l, today, sel, arrivee, onJour }: { l: LogementTv; today: string; sel: Nuits | null; arrivee: string | null; onJour: (d: string) => void }) {
  const libres = periodesLibres(l.prises, today)
  return (
    <div className="tv-cal">
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i} aria-hidden>{x}</span>)}
      {joursAffiches(today).map(j => {
        const libre = libres.some(p => p.du <= j && j < p.au)
        const pris = sel ? sel.du <= j && j < sel.au : arrivee === j
        // Le jour du départ se touche même s'il est déjà loué : la nuit d'après ne compte pas
        const depart = !!arrivee && libres.some(p => p.du <= arrivee && arrivee < p.au && p.au === j)
        return <button key={j} type="button" className={pris ? 'sel' : libre ? 'lib' : j <= today ? 'pas' : ''} disabled={!libre && !depart} aria-pressed={pris} aria-label={`${jourLong(j)}${pris ? ', à remplir' : libre ? ', libre' : ''}`} onClick={() => onJour(j)}>{Number(j.slice(8))}</button>
      })}
    </div>
  )
}

export default function Semaine({ d }: { d: DonneesTv }) {
  const v = useVoyageurs(d)
  const [logId, setLogId] = useState(() => v.reprise?.logementId ?? d.choisi ?? d.logements.find(l => propositionDuMoment(l.prises, d.today))?.id ?? d.logements[0].id)
  const [liens, setLiens] = useState<Record<string, string>>({})
  const [mps, setMps] = useState<string[]>([])
  const brut = d.logements.find(l => l.id === logId) ?? d.logements[0]
  const l: LogementTv = useMemo(() => ({ ...brut, lien: liens[brut.id] ?? brut.lien, mp: brut.mp || mps.includes(brut.id) }), [brut, liens, mps])

  // Nuits : choisies à la main, sinon la dernière publication encore à venir, sinon la première période libre
  const [mains, setMains] = useState<Record<string, Nuits | null>>({})
  const [arrivee, setArrivee] = useState<string | null>(null)
  const derniere = v.actions.find(a => a.du && a.au && a.du > d.today && (a.logementId ?? '') === l.id)
  const auto = l.connu ? propositionDuMoment(l.prises, d.today) : derniere ? { du: derniere.du!, au: derniere.au! } : null
  const sel = arrivee ? null : l.id in mains ? mains[l.id] : auto
  const jour = (j: string) => { const r = toucher(j, arrivee, l.prises, d.today); setArrivee(r.arrivee); if (r.sel) setMains(m => ({ ...m, [l.id]: r.sel })) }
  const redate = () => { setMains(m => ({ ...m, [l.id]: null })); setArrivee(null) }

  const [saisie, setSaisie] = useState<'' | 'driing' | 'moi'>('')
  const [champ, setChamp] = useState('')
  const [errLien, setErrLien] = useState('')
  const [attend, setAttend] = useState(false)
  const [sansFiche, setSansFiche] = useState(false)
  const [voirGroupe, setVoirGroupe] = useState<string | null>(null)
  const [trouve, setTrouve] = useState<{ id: string; v: Trouve; prenom: string } | null>(null)

  async function lien() {
    if (!champ.trim() || attend) return
    setAttend(true); setErrLien('')
    const r: { error?: string; lien?: string } = await garderLien(l.id, champ).catch(() => ({ error: 'Pas enregistré. Vérifie ta connexion et réessaie.' }))
    setAttend(false)
    if (r.lien) { setLiens(x => ({ ...x, [l.id]: r.lien! })); setSaisie('') } else setErrLien(r.error ?? 'Réessaie.')
  }
  async function parMessage() {
    setMps(m => [...m, l.id])
    const r = await reserverParMessage(l.id).catch(() => ({ error: 'x' }))
    if (r.error) setErrLien('Ton choix n’a pas été gardé pour la prochaine fois.')
  }
  async function dire(id: string, prenom: string, val: Trouve) {
    setTrouve({ id, v: val, prenom }); v.setErreur('')
    const r = await direTrouve(id, val).catch(() => ({ error: 'Pas enregistré. Réessaie.' }))
    if (r.error) { setTrouve(null); v.setErreur(r.error) }
  }

  const lundi = lundiDe(d.today)
  const debutant = !l.connu && v.actions.length === 0
  const plan = planSemaine({ actions: v.actions, anciens: d.anciens, rejoints: v.rejoints.filter(id => d.groupes[id]), proposes: l.proposes, today: d.today, premierPas: !l.connu && v.actions.every(a => a.jour >= lundi) })
  const suite = plan.find(e => !e.fait)
  const reste = plan.filter(e => !e.fait).length
  const region = enRegion(l.lieux)
  const gNom = (id: string) => d.groupes[id]?.nom ?? 'un groupe'
  const prenom = (id: string) => d.anciens.find(a => a.id === id)?.prenom ?? d.prenoms[id] ?? 'un voyageur'
  const venu = (a: DonneesTv['anciens'][number]) => a.sejours > 1 ? `${a.sejours} séjours en direct, le dernier ${venuEn(a.depart, d.today)}` : `Séjour ${venuEn(a.depart, d.today)}, ${nuitsTexte({ du: a.arrivee, au: a.depart })}`

  const choix = d.logements.length > 1 && !d.choisi && (
    <div className="fm-p" role="group" aria-label="Logement">
      {d.logements.length <= 6
        ? d.logements.map(x => <button key={x.id} type="button" className={x.id === l.id ? 'on' : ''} aria-pressed={x.id === l.id} onClick={() => { setLogId(x.id); setArrivee(null); setSaisie('') }}>{x.nom}</button>)
        : <small>Choisis un autre logement dans le menu.</small>}
    </div>
  )
  const erreur = v.erreur && <p className="mf-err" role="alert">{v.erreur}</p>
  const fenetres = (
    <>
      {v.cible && <FenetreMessage key={`${v.cible.id}${l.id}`} d={d} l={v.reprise ? d.logements.find(x => x.id === v.reprise!.logementId) ?? l : l} sel={v.reprise ? v.reprise.sel : sel} cible={v.cible} reprise={v.reprise} rejoint={v.rejoints.includes(v.cible.id)}
        onClose={v.fermer} onAttente={v.attendre} onFait={s => v.fait(v.cible!, v.reprise?.logementId ?? l.id, s)} />}
      {voirGroupe && d.groupes[voirGroupe] && <FenetreGroupe g={d.groupes[voirGroupe]} onClose={() => setVoirGroupe(null)} rejoindre={v.rejoindre} onErreur={v.setErreur} />}
    </>
  )

  // ─── Première fois ───
  if (debutant) {
    const sansLogement = !l.id && !sansFiche
    const premier = l.proposes.find(id => v.rejoints.includes(id)) ?? v.rejoints[0] ?? l.proposes[0]
    let hero
    if (sansLogement) hero = (
      <><div><p className="tv-lab">Pour commencer</p><Titre>Commence par *ton logement*.</Titre><p>Avec sa fiche, ton message s’écrit tout seul et je te montre les groupes de ta région.</p></div>
        <div className="tv-act"><Link href="/dashboard/logements?new=1" prefetch={false} className="mf-cta y">Ajouter mon logement</Link><button type="button" className="tv-t" onClick={() => setSansFiche(true)}>Continuer sans</button></div></>
    )
    else if (!sel) hero = (
      <><div><p className="tv-lab">Étape 1 sur 3</p><Titre>Quelles nuits veux-tu *remplir* ?</Titre><p aria-live="polite">{arrivee ? 'Et maintenant, le jour de départ.' : 'Touche le jour d’arrivée, puis le jour de départ.'}</p></div>
        <Calendrier l={l} today={d.today} sel={sel} arrivee={arrivee} onJour={jour} />
        <Link prefetch={false} href={calendrier(l)} className="tv-t">Ou relier mon calendrier Airbnb ou Booking</Link></>
    )
    else if (!l.lien && !l.mp) hero = (
      <><div><p className="tv-lab">Étape 2 sur 3</p><Titre>Où *réserver* ?</Titre>
        <div className="tv-ch">
          <a href={DRIING} target="_blank" rel="noopener noreferrer" onClick={() => setSaisie('driing')}><GlobeSimple size={22} /><span>Créer ma page sur Driing<small>Réservation en direct, sans commission. Je suis co-fondateur.</small></span></a>
          <button type="button" onClick={() => setSaisie('moi')}><LinkSimple size={22} /><span>J’ai déjà un lien<small>Mon site ou une autre page de réservation</small></span></button>
          <button type="button" onClick={parMessage}><ChatCircle size={22} /><span>Par message privé<small>Pas besoin de lien pour commencer</small></span></button>
        </div>
        {saisie && (
          <form onSubmit={e => { e.preventDefault(); void lien() }}>
            {saisie === 'driing' && <p>Quand ta page est prête, colle son lien ici.</p>}
            <div className="tv-champ"><LinkSimple size={19} /><input className="no-ring" autoFocus={saisie === 'moi'} inputMode="url" value={champ} onChange={e => setChamp(e.target.value)} placeholder="Colle ton lien ici" aria-label="Mon lien de réservation" /></div>
            {errLien && <p className="mf-err" role="alert">{errLien}</p>}
            <button type="submit" className="mf-cta y" style={{ marginTop: 12 }} disabled={attend}>{attend ? 'Un instant…' : 'C’est mon lien'}</button>
          </form>
        )}</div>
        <button type="button" className="tv-t" onClick={redate}>Changer les dates</button></>
    )
    else hero = (
      <><div><p className="tv-lab">Étape 3 sur 3</p><Titre>Ton message est *prêt*.</Titre><p>Il reprend ton logement, tes dates et ta façon de réserver. Il te reste à le coller dans un groupe où des voyageurs cherchent{region ? ` ${region}` : ''}.</p></div>
        <div className="tv-act">{premier && <button type="button" className="mf-cta y" onClick={() => v.ouvrir({ type: 'groupe', id: premier })}>Publier dans un groupe</button>}<button type="button" className="tv-t" onClick={redate}>Changer les dates</button></div></>
    )
    return (
      <div className="mf-g2 tv-g">
        <section className="mf-c mf-hero tv-hero">{choix}{hero}{erreur}</section>
        <section className="mf-c"><p className="tv-lab">Ton message s’écrit tout seul</p>
          <div className="tv-msg">{morceaux(l, sel, 0, d.statut).map((m, i) => (m.cle ? <mark key={i}>{m.t}</mark> : <span key={i}>{m.t}</span>))}</div>
          <small>{l.id ? 'Les infos viennent de la fiche de ton logement.' : 'Avec la fiche de ton logement, il ajoutera la ville, les chambres et le prix.'}</small></section>
        <section className="mf-c"><p className="tv-lab">{region ? `Groupes Facebook ${region}` : 'Groupes Facebook'}</p><h2>Où des voyageurs cherchent</h2>
          <div className="tv-l">{l.proposes.slice(0, 3).map(id => <Rang key={id} Icon={UsersThree} t={gNom(id)} s={membres(d.groupes[id]?.membres ?? 0) || 'Groupe Facebook'} onClick={() => setVoirGroupe(id)} />)}</div></section>
        <section className="mf-c"><p className="tv-lab">Déjà venus chez toi</p><h2>Quelqu’un a déjà séjourné en direct ?</h2>
          {d.anciens.length > 0
            ? <div className="tv-l">{d.anciens.slice(0, 3).map(a => <Rang key={a.id} Icon={User} t={`${a.prenom} ${a.nom}`.trim()} s={venu(a)} onClick={() => v.ouvrir({ type: 'voyageur', id: a.id })} />)}</div>
            : <><p className="mf-p">Ajoute son prénom et son contact. Quand des nuits se libèrent, je te prépare un message à lui envoyer.</p><Link href="/dashboard/voyageurs?new=1" prefetch={false} className="mf-lk">Ajouter un voyageur</Link></>}
        </section>
        {fenetres}
      </div>
    )
  }

  // ─── Chaque semaine ───
  const complet = l.connu && !auto
  const titre = complet ? 'Tout est *réservé*.' : !sel ? 'Quelles nuits veux-tu *remplir* ?' : !suite ? 'C’est fait pour *cette semaine*.' : `Libre *${duAuCourt(sel)}*.`
  const phrase = complet ? 'Tes quatre prochaines semaines sont complètes. Rien à publier pour l’instant.'
    : !sel ? (arrivee ? 'Et maintenant, le jour de départ.' : 'Touche le jour d’arrivée, puis le jour de départ.')
      : !suite ? 'Réponds vite si quelqu’un t’écrit. Lundi, je regarde de nouveau tes nuits libres et je te propose la suite.'
        : suite.type === 'voyageur' ? `Commence par ${prenom(suite.id)}, qui avait réservé en direct.` : `Prochaine étape : un message dans « ${gNom(suite.id)} ».`
  const envoyes = v.actions.slice(0, 3)
  const question = trouve ? null : d.provenance.question
  const barres = trouve && trouve.v !== 'inconnu' && d.provenance.question?.id === trouve.id
    ? (() => { const b = d.provenance.barres.some(x => x.v === trouve.v) ? d.provenance.barres.map(x => (x.v === trouve.v ? { ...x, n: x.n + 1 } : x)) : [...d.provenance.barres, { ...TROUVE.find(t => t.v === trouve.v)!, n: 1 }]; return [...b].sort((a, z) => z.n - a.n) })()
    : d.provenance.barres
  const max = Math.max(1, ...barres.map(b => b.n))
  const marche = barres.length > 0 || question || trouve

  return (
    <div className="mf-g2 tv-g">
      <section className="mf-c mf-hero tv-hero">
        <div>{choix && <div style={{ marginBottom: 18 }}>{choix}</div>}<p className="tv-lab">{[l.nom || 'Ton logement', sel && !complet ? nuitsTexte(sel) : ''].filter(Boolean).join(', ')}</p><Titre>{titre}</Titre><p aria-live="polite">{phrase}</p></div>
        <div><Calendrier l={l} today={d.today} sel={complet ? null : sel} arrivee={arrivee} onJour={jour} />
          {!complet && <small className="tv-leg">En jaune, les nuits à remplir. {l.connu ? 'Touche d’autres nuits claires pour changer.' : ''}{!l.connu && <Link prefetch={false} href={calendrier(l)} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Relie ton calendrier pour voir tes vraies nuits libres</Link>}</small>}</div>
        {erreur}
        {suite && sel && !complet && <div className="tv-act"><button type="button" className="mf-cta y" onClick={() => v.ouvrir(suite)}>{suite.type === 'voyageur' ? `Voir le message pour ${prenom(suite.id)}` : 'Préparer mon message'}</button></div>}
      </section>

      <div className="mf-st">
        {plan.length > 0 && !(complet && !plan.some(e => e.fait)) && (
          <section className="mf-c"><p className="tv-lab">Ta semaine</p>
            <h2>{reste && !complet ? `${plan.some(e => e.fait) ? 'Encore' : 'Seulement'} ${reste} petite${reste > 1 ? 's' : ''} chose${reste > 1 ? 's' : ''}` : 'Tout est fait'}</h2>
            <div className="tv-l">{plan.filter(e => e.fait || !complet).map(e => {
              const t = e.type === 'voyageur' ? `Écrire à ${prenom(e.id)}` : plan.filter(x => x.type === 'groupe').indexOf(e) > 0 ? 'Publier dans un autre groupe' : 'Publier dans un groupe'
              if (e.fait) return <Rang key={e.cle} Icon={Check} etat="ok" t={t} s={e.type === 'groupe' ? gNom(e.id) : 'Fait'} />
              const a = e.type === 'voyageur' ? d.anciens.find(x => x.id === e.id) : null
              return <Rang key={e.cle} Icon={a ? PaperPlaneTilt : MegaphoneSimple} etat={e === suite && sel ? 'now' : ''} t={t} s={a ? venu(a) : gNom(e.id)} onClick={sel ? () => v.ouvrir(e) : undefined} />
            })}</div></section>
        )}
        {envoyes.length > 0 ? (
          <Pli lab="Déjà envoyé" t="Ce que tu as publié"><div className="tv-l">{envoyes.map((a, i) => a.type === 'groupe'
            ? <Rang key={i} Icon={MegaphoneSimple} t={gNom(a.groupId ?? '')} s={maj(ilYA(a.jour, d.today))} />
            : <Rang key={i} Icon={PaperPlaneTilt} t={`Message à ${prenom(a.voyageurId ?? '')}`} s={`${maj(ilYA(a.jour, d.today))}${d.revenus.includes(a.voyageurId ?? '') ? ', a réservé depuis' : ''}`} />)}</div></Pli>
        ) : (
          <section className="mf-c"><p className="tv-lab">Rien ne part d’ici</p><h2>C’est toi qui publies</h2><p className="mf-p">Je prépare le message, tu le colles dans le groupe ou dans ta messagerie. Ensuite, dis-moi que c’est fait et je te propose la suite.</p></section>
        )}
      </div>

      {marche ? (
        <section className={`mf-c${d.anciens.length ? '' : ' tv-large'}`}><p className="tv-lab">Ce qui marche chez toi</p><h2>Comment tes voyageurs en direct t’ont trouvé</h2>
          {barres.map(b => <div className="tv-b" key={b.v}><span>{b.t}</span><u aria-hidden><i style={{ width: `${(b.n / max) * 100}%` }} /></u><b>{b.n}</b></div>)}
          {question && <div className="tv-q"><b style={{ fontWeight: 600 }}>{question.prenom} a réservé en direct. Comment <span style={{ whiteSpace: 'nowrap' }}>t’a-t-il</span> trouvé ?</b>
            <div className="fm-p">{TROUVE.map(t => <button key={t.v} type="button" onClick={() => dire(question.id, question.prenom, t.v)}>{t.t}</button>)}</div></div>}
          {trouve && <p className="mf-p" role="status">Merci, c’est noté pour {trouve.prenom}.</p>}</section>
      ) : (
        <section className={`mf-c${d.anciens.length ? '' : ' tv-large'}`}><p className="tv-lab">Et après ?</p><h2>À ta prochaine réservation en direct, je te demanderai comment le voyageur t’a trouvé.</h2><p className="mf-p">Tu verras ainsi ce qui marche vraiment chez toi.</p></section>
      )}
      {d.anciens.length > 0 && (
        <Pli lab="Ils sont venus en direct" t="Ils pourraient revenir">
          <div className="tv-l">{d.anciens.slice(0, 3).map(a => <Rang key={a.id} Icon={User} t={`${a.prenom} ${a.nom}`.trim()} s={venu(a)} onClick={() => v.ouvrir({ type: 'voyageur', id: a.id })} />)}</div>
          <small>Les voyageurs venus par Airbnb ou Booking ne sont jamais proposés ici.</small>
        </Pli>
      )}
      {fenetres}
    </div>
  )
}
