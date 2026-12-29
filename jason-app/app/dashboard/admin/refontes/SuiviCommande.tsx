'use client'
// Une commande ouverte : la seule chose à faire en grand, le chemin parcouru, le client,
// ses gestes sur Airbnb, ses demandes et le pense-bête de Jason.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Clock, EnvelopeSimple, House, Link as Lien, PaperPlaneTilt, Phone, Plus } from '@phosphor-icons/react/dist/ssr'
import Chemin from '@/app/refonte/Chemin'
import Dessin from '@/app/refonte/Dessins'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { euros, jourDuPoint, jourLong, limiteLivraison } from '@/lib/refonte/regles'
import { DEMANDE_MAX, etapesClient, type Changement, type Cle, type EtapeClient } from '@/lib/refonte/suivi'
import { parisToday } from '@/lib/stripe/deposit-window'
import { relancer, remarquer, rembourser, repondre, suivre } from './actions'
import Lettre from './Lettre'
import type { Detail, Faire } from './types'

const jour = (iso: string) => jourLong(parisToday(new Date(iso)))
const court = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
const GESTES: Record<EtapeClient, string> = { compte: 'Son compte', annonce: 'Son annonce provisoire', cohote: 'Ton invitation' }

/** Titre de la carte verte : début, puis fin en jaune */
function titre(c: Cle, p: string): [string, string] {
  return ({
    demande: ['Réponds', `à ${p}`], message: [`Envoie à ${p}`, 'le guide et ton invitation'], photos: [`${p} prépare`, 'ses photos'], preparer: ['À toi :', 'prépare son annonce'],
    relire: ['Relis,', 'puis ajoute ton mot'], valider: [`${p} découvre`, 'son annonce'], compte: [`${p} crée`, 'son compte Airbnb'], annonce: [`${p} crée`, 'son annonce provisoire'],
    cohote: [`${p} doit`, 't’inviter'], ligne: ['Mets son annonce', 'en ligne'], point: ['Un mois après,', 'écris-lui'], finie: ['Beau travail,', 'c’est terminé'], rembourser: [`${p} a changé d’avis,`, 'rembourse'], remboursee: ['Commande', 'remboursée'],
  } satisfies Record<Cle, [string, string]>)[c]
}
function phrase(d: Detail): string {
  switch (d.action.cle) {
    case 'message': return 'La lettre est prête, avec le guide en images. Relis-la et envoie.'
    case 'photos': return 'Tu attends ses réponses et ses photos.'
    case 'preparer': case 'relire': return `Promis au plus tard le ${jourLong(limiteLivraison(d.recu_at!))}.`
    case 'valider': return 'Ton travail est envoyé. Tu attends son accord pour le mettre en ligne.'
    case 'compte': case 'annonce': case 'cohote': return 'Le guide en images explique tout. Un coup de fil aide parfois plus vite.'
    case 'ligne': return 'Son accord et son invitation sont là. Accepte sur Airbnb, puis colle les textes.'
    case 'point': return 'Relis l’annonce en ligne et dis ce que tu ajusterais.'
    case 'finie': return d.point_at || !d.livre_at ? 'Il ne reste rien à faire.' : `Un point à écrire le ${jourLong(jourDuPoint(d.livre_at))}, et c’est tout.`
    case 'rembourser': return 'La loi te donne 14 jours après sa demande. L’argent part de Stripe.'
    default: return ''
  }
}

function PenseBete({ d }: { d: Detail }) {
  const [t, setT] = useState(d.suivi.notes), [etat, setEtat] = useState<'' | '…' | 'ok' | 'non'>(''), garde = useRef(d.suivi.notes)
  // Enregistré tout seul, une seconde après la dernière lettre
  useEffect(() => {
    if (t.trim() === garde.current.trim()) return
    setEtat('…')
    const m = setTimeout(async () => { const r = await suivre(d.id, { type: 'notes', notes: t }).catch(() => ({ error: '' })); if ('ok' in r) { garde.current = t; setEtat('ok') } else setEtat('non') }, 1000)
    return () => clearTimeout(m)
  }, [t, d.id])
  return <label className="rk-po rk-w1"><b>Pense-bête</b><textarea maxLength={5000} value={t} onChange={e => setT(e.target.value)} placeholder="Préfère le téléphone, chien accepté, jardin à mettre en avant…" /><small role="status">{etat === '…' ? 'J’enregistre…' : etat === 'ok' ? 'Enregistré' : etat === 'non' ? 'Pas enregistré. Vérifie ta connexion.' : 'Toi seul le lis'}</small></label>
}

export default function SuiviCommande({ d, parrainage, faire, occupe }: { d: Detail; parrainage: string | null; occupe: boolean; faire: Faire }) {
  const toast = useToast(), { confirm, dialog } = useConfirm(), [lettre, setLettre] = useState(false), [neuve, setNeuve] = useState(''), [ailleurs, setAilleurs] = useState(false), [tout, setTout] = useState(false), [rep, setRep] = useState<{ id: string; t: string } | null>(null)
  const { cle } = d.action, [avant, accent] = titre(cle, d.prenom), ferme = d.statut === 'remboursee' || !!d.retractation_at
  const changer = (c: Changement, bien: string) => faire(() => suivre(d.id, c), bien)
  const attente = d.suivi.demandes.filter(x => !x.fait_at), reglees = d.suivi.demandes.filter(x => x.fait_at && x.de !== 'remarque').reverse(), miennes = d.suivi.demandes.filter(x => x.de === 'remarque')
  const gestes = etapesClient(d.creation), peutInviter = (d.creation || d.statut === 'livree') && !d.en_ligne_at && !ferme
  const remb = async () => { if (await confirm({ title: 'Rembourser', message: `${euros(d.prix)} repartent sur la carte de ${d.prenom}. Un e-mail part aussi. On ne peut pas revenir en arrière.`, confirmLabel: `Rembourser ${euros(d.prix)}`, danger: true })) await faire(() => rembourser(d.id), 'Remboursement parti') }
  const mailto = `mailto:${d.email}?subject=${encodeURIComponent(`Ta commande n° ${d.numero}`)}`
  const relance = async () => { if (await confirm({ title: `Relancer ${d.prenom}`, message: `${cle === 'photos' ? 'Un e-mail rappelle que j’attends ses réponses et ses photos.' : cle === 'valider' ? 'Un e-mail rappelle que son annonce est prête à regarder.' : 'Un e-mail renvoie le guide en images et ton numéro.'}`.replace('j’attends', 'tu attends'), confirmLabel: 'Envoyer la relance' })) await faire(() => relancer(d.id), 'Relance envoyée') }
  const bouton = cle === 'message' ? <button className="hh-cta y" onClick={() => setLettre(true)}>Voir la lettre<ArrowRight size={16} weight="bold" /></button>
    : cle === 'demande' ? <a className="hh-cta y" href="#demandes" onClick={() => attente[0].de === 'client' && setRep({ id: attente[0].id, t: '' })}>{attente[0].de === 'client' ? 'Répondre' : 'La régler'}<ArrowRight size={16} weight="bold" /></a>
      : cle === 'rembourser' ? <button className="hh-cta y" disabled={occupe} onClick={remb}>Rembourser {euros(d.prix)}</button>
        : d.action.qui === 'client' ? (d.relancable ? <button className="hh-cta y" disabled={occupe} onClick={relance}><PaperPlaneTilt size={17} weight="bold" />Relancer {d.prenom}</button> : null)
          : d.action.qui === 'toi' ? <a className="hh-cta y" href="#travail">{cle === 'relire' ? 'Relire' : cle === 'preparer' ? 'Commencer' : 'J’y vais'}<ArrowRight size={16} weight="bold" /></a> : null
  return <>
    {dialog}{lettre && <Lettre d={d} parrainage={parrainage} faire={faire} occupe={occupe} fermer={() => setLettre(false)} />}
    <section className="hh-c hh-hero rk-h w3">
      <div className="hh-hero-top">
        <div className="rk-hd"><span>Commande n° {d.numero}, annonce à {d.creation ? 'créer' : 'refaire'}</span>{d.retard && <span className="rk-late"><Clock size={14} weight="bold" />{d.retard.qui === 'toi' ? `En retard de ${d.retard.jours} jour${d.retard.jours > 1 ? 's' : ''}` : `Sans nouvelles depuis ${d.retard.jours} jours`}</span>}</div>
        <h1>{avant} <em>{accent}</em></h1>
        {cle === 'demande' ? <p className="rk-q">{attente[0].texte.length > 180 ? `${attente[0].texte.slice(0, 180)}…` : attente[0].texte}</p> : <p className="rk-p">{phrase(d)}</p>}
        <div className="rk-ba">{bouton}{d.suivi.relance_at && d.action.qui === 'client' && <span>Dernière relance le {jour(d.suivi.relance_at)}</span>}</div>
      </div>
      {!ferme && <Chemin d={d} />}
    </section>
    <section className="hh-c rk-cl w1">
      <span className="rk-av">{d.prenom.slice(0, 1).toUpperCase()}</span><h2>{d.prenom}</h2><span className="m" title={d.email}>{d.email}</span>{d.telephone && <span className="m">{d.telephone}</span>}
      <div className="rk-ro">
        {d.telephone && <a href={`tel:${d.telephone.replace(/[^\d+]/g, '')}`}><i><Phone size={21} /></i>Appeler</a>}
        <a href={mailto}><i><EnvelopeSimple size={21} /></i>Écrire</a>
        {d.annonce && <a href={d.annonce} target="_blank" rel="noopener noreferrer"><i><House size={21} /></i>Annonce</a>}
        <button onClick={async () => { try { await navigator.clipboard.writeText(d.page); toast.success('Lien de sa page copié') } catch { toast.error('La copie n’a pas marché. Réessaie.') } }}><i><Lien size={21} /></i>Sa page</button>
      </div>
      <p className="rk-pi">{euros(d.prix)} payés le {jour(d.paye_at)}{!ferme && <><br /><button className="rk-lk" disabled={occupe} onClick={remb}>Rembourser</button></>}</p>
    </section>
    {!ferme && <>
      <section className="hh-c w2"><h2>Sur son Airbnb</h2>
        <div className={`rk-g${gestes.length > 1 ? ' k' : ''}`}>{gestes.map(k => { const le = d.suivi.etapes[k]; return <button key={k} className="rk-t" role="switch" aria-checked={!!le} disabled={occupe} onClick={() => changer({ type: 'etape', cle: k, fait: !le }, le ? 'Remis à faire' : 'C’est noté')}><Dessin quoi={k} /><span>{GESTES[k]}</span><small>{le ? `Fait le ${court(le)}` : 'Pas encore'}</small></button> })}</div>
        {peutInviter && <button className="rk-pl" onClick={() => setLettre(true)}><PaperPlaneTilt size={22} /><span>{d.invitation_at ? `Ta lettre est partie le ${jour(d.invitation_at)}` : 'Ta lettre est prête'}<small>{d.creation ? 'Son compte, le guide en images et ton invitation' : 'Le guide en images et ton invitation'}</small></span><ArrowRight size={18} /></button>}
        <p className="rk-vi">{d.prenom} peut aussi le dire depuis sa page, et tu reçois un e-mail.</p>
      </section>
      <section className="hh-c rk-w1" id="demandes"><h2>Vos échanges</h2>
        <div className="rk-dm">
          {!d.suivi.demandes.length && <p className="rk-vi" style={{ marginTop: 0 }}>Rien pour l’instant. Ce que {d.prenom} t’écrit depuis sa page arrive ici.</p>}
          {miennes.slice(tout ? 0 : -2).map(x => <div className="rk-bu me" key={x.id}><p>{x.texte}</p><small>Envoyée le {court(x.at)}</small></div>)}
          {[...attente, ...(tout ? reglees : [])].map(x => <div className={`rk-bu${x.de === 'jason' ? ' n' : ''}${x.fait_at ? ' ok' : ''}`} key={x.id}><p>{x.texte}</p>{x.reponse && <p className="r">{x.reponse}</p>}{rep?.id === x.id ? <form className="rk-rp" onSubmit={async e => { e.preventDefault(); if (await faire(() => repondre(d.id, x.id, rep.t), `Réponse envoyée à ${d.prenom}`)) setRep(null) }}><textarea autoFocus aria-label={`Ta réponse à ${d.prenom}`} placeholder={`Ta réponse à ${d.prenom}`} maxLength={DEMANDE_MAX} value={rep.t} onChange={e => setRep({ id: x.id, t: e.target.value })} /><div><button className="rk-ok" disabled={occupe || rep.t.trim().length < 3}><PaperPlaneTilt size={14} weight="bold" />Envoyer</button><button type="button" className="rk-lk" onClick={() => setRep(null)}>Annuler</button></div></form> : <small>{x.fait_at ? <>{x.reponse ? 'Répondue' : 'Réglée'} le {court(x.fait_at)}<button className="rk-lk" disabled={occupe} onClick={() => changer({ type: 'traiter', id: x.id, fait: false }, 'Demande rouverte')}>Rouvrir</button></> : <>{x.de === 'client' && <button className="rk-ok" disabled={occupe} onClick={() => setRep({ id: x.id, t: '' })}>Répondre</button>}<button className={x.de === 'client' ? 'rk-lk' : 'rk-ok'} disabled={occupe} onClick={() => changer({ type: 'traiter', id: x.id, fait: true }, 'Demande réglée')}>{x.de === 'client' ? 'Régler sans répondre' : <><Check size={14} weight="bold" />C’est réglé</>}</button>{x.de === 'jason' ? 'Notée par toi' : 'Reçue'} le {court(x.at)}</>}</small>}</div>)}
          {!!reglees.length && <button className="rk-lk" style={{ justifySelf: 'start' }} onClick={() => setTout(!tout)}>{tout ? 'Masquer les réglées' : `Voir ${reglees.length > 1 ? `les ${reglees.length} réglées` : 'la demande réglée'}`}</button>}
        </div>
        <form className="rk-ec" onSubmit={async e => { e.preventDefault(); if (await (ailleurs ? changer({ type: 'demande', texte: neuve }, 'Demande notée') : faire(() => remarquer(d.id, neuve), `Remarque envoyée à ${d.prenom}`))) setNeuve('') }}><textarea rows={1} aria-label={ailleurs ? 'Noter une demande reçue ailleurs' : `Ta remarque à ${d.prenom}`} placeholder={ailleurs ? `Ce que ${d.prenom} t’a demandé` : `Une remarque à ${d.prenom}`} maxLength={DEMANDE_MAX} value={neuve} onChange={e => setNeuve(e.target.value)} /><button aria-label={ailleurs ? 'Noter' : 'Envoyer'} disabled={occupe || neuve.trim().length < 3}>{ailleurs ? <Plus size={18} weight="bold" /> : <PaperPlaneTilt size={17} weight="bold" />}</button></form>
        <p className="rk-vi">{ailleurs ? 'Toi seul la vois.' : 'Elle part par e-mail et s’affiche sur sa page.'} <button className="rk-lk" onClick={() => setAilleurs(!ailleurs)}>{ailleurs ? 'Lui écrire' : 'Noter une demande reçue ailleurs'}</button></p>
      </section>
      <PenseBete d={d} />
    </>}
  </>
}
