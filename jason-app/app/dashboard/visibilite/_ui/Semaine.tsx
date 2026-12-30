'use client'

// « Cette semaine » : des nuits à remplir, puis les groupes Facebook où publier.
// Écrire à un ancien voyageur passe après (Jason, 30/12/2026).
import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChatCircle, Check, FacebookLogo, GlobeSimple, LinkSimple, MegaphoneSimple, PaperPlaneTilt, User, UsersThree } from '@phosphor-icons/react/dist/ssr'
import { duAuCourt, ilYA, lundiDe, nuitsTexte, propositionDuMoment, toucher, type Nuits } from '@/lib/voyageurs-direct/nuits'
import { morceaux, venuEn } from '@/lib/voyageurs-direct/message'
import { enRegion, membres, peutPublier } from '@/lib/voyageurs-direct/groupes'
import { dernieres, planSemaine, TROUVE, type Trouve } from '@/lib/voyageurs-direct/plan'
import { direTrouve, garderLien, reserverParMessage } from '../actions'
import { Pli, Rang, Titre } from './bouts'
import Calendrier, { Dates } from './Calendrier'
import FenetreMessage, { DRIING } from './FenetreMessage'
import FenetreGroupe from './FenetreGroupe'
import type { DonneesTv, LogementTv } from './donnees'
import { useVoyageurs } from './useVoyageurs'

const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const calendrier = (l: LogementTv) => (l.id ? `/dashboard/logements/${l.id}#calendriers` : '/dashboard/logements?new=1')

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
  const trait = useCallback((n: Nuits) => { setArrivee(null); setMains(m => ({ ...m, [l.id]: n })) }, [l.id])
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
      <><div><p className="tv-lab">Étape 1 sur 3</p><Titre>Quelles nuits veux-tu *remplir* ?</Titre><p aria-live="polite">{arrivee ? 'Et maintenant, le jour de départ.' : 'Choisis le jour d’arrivée, puis le jour de départ. Tu peux aussi glisser de l’un à l’autre.'}</p></div>
        <div><Calendrier prises={l.prises} today={d.today} sel={sel} arrivee={arrivee} onJour={jour} onTrait={trait} /><Dates sel={sel} arrivee={arrivee} /></div>
        <Link prefetch={false} href={calendrier(l)} className="tv-t">Ou relier mon calendrier Airbnb ou Booking</Link></>
    )
    else if (!l.lien && !l.mp) hero = (
      <><div><p className="tv-lab">Étape 2 sur 3</p><Titre>Où *réserver* ?</Titre>
        <Dates sel={sel} onChange={redate} />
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
        )}</div></>
    )
    else hero = (
      <><div><p className="tv-lab">Étape 3 sur 3</p><Titre>Ton message est *prêt*.</Titre><p>Il reprend ton logement, tes dates et ta façon de réserver. Il te reste à le coller dans un groupe Facebook où des voyageurs cherchent{region ? ` ${region}` : ''}.</p><Dates sel={sel} onChange={redate} /></div>
        <div className="tv-act">{premier && <button type="button" className="mf-cta y" onClick={() => v.ouvrir({ type: 'groupe', id: premier })}><FacebookLogo size={20} />Publier dans un groupe</button>}</div></>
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
    : !sel ? (arrivee ? 'Et maintenant, le jour de départ.' : 'Choisis le jour d’arrivée, puis le jour de départ. Tu peux aussi glisser de l’un à l’autre.')
      : !suite ? 'Réponds vite si quelqu’un t’écrit. Lundi, je regarde de nouveau tes nuits libres et je te propose la suite.'
        : suite.type === 'voyageur' ? 'Tes groupes Facebook sont faits pour cette semaine. Il te reste un petit mot, si tu veux.' : `Publie ton message dans « ${gNom(suite.id)} » : des voyageurs y cherchent un logement.`
  // Les groupes à l'affiche : le prochain d'abord, puis les siens, puis ceux à rejoindre, enfin ceux qui se reposent
  const der = dernieres(v.actions)
  const pret = (id: string) => peutPublier(der[id], d.today)
  const connus = [...new Set([...(suite?.type === 'groupe' ? [suite.id] : []), ...v.rejoints, ...l.proposes, ...Object.keys(der)])].filter(id => d.groupes[id])
  const affiche = [...connus.filter(pret), ...connus.filter(id => !pret(id))]
  const publies = plan.filter(e => e.type === 'groupe' && e.fait).length
  const aFaire = plan.filter(e => e.type === 'groupe' && !e.fait).length
  // Ceux de cette semaine restent visibles, cochés, sans prendre toute la liste
  const vus = [...affiche.filter(pret).slice(0, 5), ...affiche.filter(id => !pret(id)).slice(0, 2)]
  const mot = plan.find(e => e.type === 'voyageur')
  const envoyes = v.actions.slice(0, 3)
  const question = trouve ? null : d.provenance.question
  const barres = trouve && trouve.v !== 'inconnu' && d.provenance.question?.id === trouve.id
    ? (() => { const b = d.provenance.barres.some(x => x.v === trouve.v) ? d.provenance.barres.map(x => (x.v === trouve.v ? { ...x, n: x.n + 1 } : x)) : [...d.provenance.barres, { ...TROUVE.find(t => t.v === trouve.v)!, n: 1 }]; return [...b].sort((a, z) => z.n - a.n) })()
    : d.provenance.barres
  const max = Math.max(1, ...barres.map(b => b.n))
  const marche = barres.length > 0 || question || trouve

  return (
    <div className="mf-g2 tv-g">
      <section className={`mf-c mf-hero tv-hero${complet && envoyes.length ? ' tv-large' : ''}`}>
        <div>{choix && <div style={{ marginBottom: 18 }}>{choix}</div>}<p className="tv-lab">{[l.nom || 'Ton logement', sel && !complet ? nuitsTexte(sel) : ''].filter(Boolean).join(', ')}</p><Titre>{titre}</Titre><p aria-live="polite">{phrase}</p></div>
        <div><Calendrier prises={l.prises} today={d.today} sel={complet ? null : sel} arrivee={arrivee} onJour={jour} onTrait={trait} />{!complet && <Dates sel={sel} arrivee={arrivee} />}
          {!complet && <small className="tv-leg">Le jour du départ ne compte pas comme une nuit. {l.connu ? 'Pour changer, touche une autre arrivée ou glisse sur les nuits claires. ' : ''}{!l.connu && <Link prefetch={false} href={calendrier(l)} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Relie ton calendrier pour voir tes vraies nuits libres</Link>}</small>}</div>
        {erreur}
        {suite && sel && !complet && <div className="tv-act"><button type="button" className="mf-cta y" onClick={() => v.ouvrir(suite)}>{suite.type === 'voyageur' ? `Écrire à ${prenom(suite.id)}` : <><FacebookLogo size={20} />Publier dans ce groupe</>}</button></div>}
      </section>

      {(complet ? envoyes.length === 0 : affiche.length > 0) && <div className="mf-st">
        {!complet && affiche.length > 0 && (
          <section className="mf-c"><p className="tv-lab">Groupes Facebook{region && ` ${region}`}</p>
            <h2>{aFaire ? (publies ? 'Encore un groupe cette semaine' : 'Où publier cette semaine') : 'C’est publié pour cette semaine'}</h2>
            <div className="tv-l">{vus.map(id => pret(id)
              ? <Rang key={id} Icon={v.rejoints.includes(id) ? MegaphoneSimple : UsersThree} etat={suite?.id === id && sel ? 'now' : ''} t={gNom(id)} s={v.rejoints.includes(id) ? 'Tu en fais partie, tu peux publier' : [membres(d.groupes[id].membres), 'à rejoindre'].filter(Boolean).join(', ')} onClick={() => v.ouvrir({ type: 'groupe', id })} />
              : <Rang key={id} Icon={Check} etat="ok" t={gNom(id)} s={`Publié ${ilYA(der[id], d.today)}, laisse-le respirer`} />)}</div>
            <Link href="/dashboard/visibilite/facebook" prefetch={false} className="mf-lk">Voir tous les groupes</Link></section>
        )}
        {complet && envoyes.length === 0 && <section className="mf-c"><p className="tv-lab">Rien ne part d’ici</p><h2>C’est toi qui publies</h2><p className="mf-p">Dès qu’une nuit se libère, je te prépare le message et je te dis dans quel groupe Facebook le coller.</p></section>}
      </div>}

        {!complet && (
          <section className="mf-c"><p className="tv-lab">Ton message</p><h2>Prêt à coller dans le groupe</h2>
            <div className="tv-msg">{morceaux(l, sel, (v.actions.filter(a => a.type === 'groupe').length % 3) as 0 | 1 | 2, d.statut).map((m, i) => (m.cle ? <mark key={i}>{m.t}</mark> : <span key={i}>{m.t}</span>))}</div>
            <small>Il change à chaque groupe, et tu peux le retoucher avant de le copier. Rien ne part d’ici : c’est toi qui publies.</small></section>
        )}
      <div className={`mf-st${complet ? ' tv-large' : ''}`}>
      {d.anciens.length > 0 && (
        <Pli lab="Et en plus" t={mot && !mot.fait ? `Un petit mot à ${prenom(mot.id)} ?` : 'Ils pourraient revenir'}>
          <div className="tv-l">{d.anciens.slice(0, 3).map(a => <Rang key={a.id} Icon={User} t={`${a.prenom} ${a.nom}`.trim()} s={venu(a)} onClick={() => v.ouvrir({ type: 'voyageur', id: a.id })} />)}</div>
          <small>Ils sont déjà venus en direct. Ceux d’Airbnb ou de Booking ne sont jamais proposés ici.</small>
        </Pli>
      )}
        {envoyes.length > 0 && (
          <Pli lab="Déjà envoyé" t="Ce que tu as publié"><div className="tv-l">{envoyes.map((a, i) => a.type === 'groupe'
            ? <Rang key={i} Icon={MegaphoneSimple} t={gNom(a.groupId ?? '')} s={maj(ilYA(a.jour, d.today))} />
            : <Rang key={i} Icon={PaperPlaneTilt} t={`Message à ${prenom(a.voyageurId ?? '')}`} s={`${maj(ilYA(a.jour, d.today))}${d.revenus.includes(a.voyageurId ?? '') ? ', a réservé depuis' : ''}`} />)}</div></Pli>
        )}
      {marche ? (
        <section className="mf-c"><p className="tv-lab">Ce qui marche chez toi</p><h2>Comment tes voyageurs en direct t’ont trouvé</h2>
          {barres.map(b => <div className="tv-b" key={b.v}><span>{b.t}</span><u aria-hidden><i style={{ width: `${(b.n / max) * 100}%` }} /></u><b>{b.n}</b></div>)}
          {question && <div className="tv-q"><b style={{ fontWeight: 600 }}>{question.prenom} a réservé en direct. Comment <span style={{ whiteSpace: 'nowrap' }}>t’a-t-il</span> trouvé ?</b>
            <div className="fm-p">{TROUVE.map(t => <button key={t.v} type="button" onClick={() => dire(question.id, question.prenom, t.v)}>{t.t}</button>)}</div></div>}
          {trouve && <p className="mf-p" role="status">Merci, c’est noté pour {trouve.prenom}.</p>}</section>
      ) : (
        <section className="mf-c"><p className="tv-lab">Et après ?</p><h2>À ta prochaine réservation en direct, je te demanderai comment le voyageur t’a trouvé.</h2><p className="mf-p">Tu verras ainsi ce qui marche vraiment chez toi.</p></section>
      )}
      </div>
      {fenetres}
    </div>
  )
}
