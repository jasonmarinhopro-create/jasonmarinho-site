'use client'
// « Mes avis » des pros (refait le 25/12/2026, maquette validée par Jason). La
// note en grand, une carte par avis avec un début de réponse déjà écrit, et les
// avis en route. Le pro répond une fois, publiquement, ou signale un avis ; il
// ne peut ni le modifier ni le supprimer. Sans avis : comment le premier arrive.
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowUpRight, CalendarCheck, ChatText, Clock, EnvelopeSimple, SealCheck, ShareNetwork, Star } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { brouillonReponse, MENTION_AVIS, noteFr, resumeAvis, textePartage, titreAvis, type AvisEnRoute } from '@/lib/avis/affichage'
import { repondreAvisAction, signalerAvisAction } from '@/lib/avis/actions'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { PROS_CSS } from '../stats/stats-css'
import { AX_CSS } from './ax-css'

export interface AvisVu { id: string; note: number; commentaire: string | null; auteur: string; ville: string | null; created_at: string; reponse: string | null; signale: boolean }

const jour = (iso: string, annee = false) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(annee ? { year: 'numeric' as const } : {}), timeZone: 'Europe/Paris' }).replace(' ', '\u00a0')
const sigle = (nom: string) => nom === 'Un hôte' ? 'H' : nom.split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase()

export function Etoiles({ note, taille = 17 }: { note: number; taille?: number }) {
  return <span className="ax-et" role="img" aria-label={`${noteFr(note)} sur 5`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={taille} weight="fill" className={n > Math.round(note) ? 'v' : undefined} />)}</span>
}

export default function AvisVue({ avis: recus, enRoute, kind, url, ficheHref, lectureSeule }: { avis: AvisVu[]; enRoute: AvisEnRoute[]; kind: ProKind; url: string | null; ficheHref: string; lectureSeule: boolean }) {
  const [avis, setAvis] = useState(recus)
  const [ouvert, setOuvert] = useState<string | null>(null)
  const change = (id: string, c: Partial<AvisVu>) => setAvis(l => l.map(a => a.id === id ? { ...a, ...c } : a))
  const r = resumeAvis(avis.map(a => a.note))
  const attente = avis.filter(a => !a.reponse && !a.signale).length
  return (
    <div className="jr jc-vars sx ax">
      <InlineStyle css={CANAL_CSS + RESA_CSS + PROS_CSS + AX_CSS} />
      {!r ? <Vide kind={kind} enRoute={enRoute} /> : (
        <>
          <section className="jr-c jr-hero">
            <div className="ax-up">
              <div>
                <h1>{titreAvis(r.moyenne)}</h1>
                <p>{attente ? `${attente === 1 ? 'Un avis attend' : `${attente} avis attendent`} ta réponse. Les hôtes la lisent avant de t'écrire.` : 'Tu as répondu à tout le monde, bravo.'}</p>
                <div className="ax-li">
                  {url ? <a className="jc-cta gl" href={`${url}#avis`} target="_blank" rel="noopener noreferrer">Voir ma fiche<ArrowUpRight size={15} weight="bold" /></a> : <span style={{ color: 'rgba(255,255,255,.8)' }}>Ta fiche n&apos;est pas en ligne pour le moment.</span>}
                  <Link className="sx-l" href={ficheHref} prefetch={false}>Modifier ma fiche</Link>
                </div>
              </div>
              <div className="ax-no">
                <div><b>{noteFr(r.moyenne)}</b><Etoiles note={r.moyenne} /><small>{r.nombre} avis vérifié{r.nombre > 1 ? 's' : ''}</small></div>
                <ul className="ax-rn" aria-label="Répartition des notes">
                  {[5, 4, 3, 2, 1].map(n => { const c = avis.filter(a => a.note === n).length; return <li key={n}><b>{n}</b><u><i style={{ width: `${(c / r.nombre) * 100}%` }} /></u><span>{c}</span></li> })}
                </ul>
              </div>
            </div>
          </section>
          <div className={`ax-g${ouvert ? ' o' : ''}`} id="avis">
            {avis.map(a => <UnAvis key={a.id} a={a} url={url} lectureSeule={lectureSeule} ouvert={ouvert === a.id} ouvrir={o => setOuvert(o ? a.id : null)} change={c => change(a.id, c)} />)}
            {enRoute.length > 0 ? <EnRoute l={enRoute} /> : avis.length % 2 === 1 && <PlusVite titre="Pour avoir le prochain plus vite" />}
          </div>
        </>
      )}
    </div>
  )
}

function UnAvis({ a, url, lectureSeule, ouvert, ouvrir, change }: { a: AvisVu; url: string | null; lectureSeule: boolean; ouvert: boolean; ouvrir: (o: boolean) => void; change: (c: Partial<AvisVu>) => void }) {
  const [texte, setTexte] = useState(() => brouillonReponse(a.auteur, a.note))
  const [pending, start] = useTransition()
  const { prompt, dialog } = useConfirm()
  const toast = useToast()
  const editer = ouvert && !a.reponse
  const publier = () => start(async () => {
    change({ reponse: texte.trim() }); ouvrir(false)
    const r = await repondreAvisAction(a.id, texte).catch(() => ({ error: 'Ta réponse n\'a pas pu être publiée.' }))
    if ('error' in r) { change({ reponse: null }); ouvrir(true); toast.error(r.error) } else toast.success('Réponse publiée. Elle paraît sur ta fiche dans l\'heure.')
  })
  const signaler = () => start(async () => {
    const motif = await prompt({ title: 'Signaler cet avis', message: 'Explique en quelques mots ce qui pose problème. Je relis l\'avis moi-même.', placeholder: 'Faux avis, propos injurieux…' })
    if (!motif) return
    change({ signale: true })
    const r = await signalerAvisAction(a.id, motif).catch(() => ({ error: 'Le signalement n\'a pas pu être envoyé.' }))
    if ('error' in r) { change({ signale: false }); toast.error(r.error) } else toast.success('Signalement envoyé.')
  })
  const partager = async () => {
    const text = textePartage(a, url!)
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ text }); return } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(text); toast.success('Avis copié avec le lien de ta fiche. Colle-le sur Facebook ou Instagram.') } catch { toast.error('L\'avis n\'a pas pu être copié.') }
  }
  // Un avis mitigé ne se met pas en avant : pas de bouton de partage sous 4
  const partage = !!url && a.note >= 4 && !a.signale
  const actions = !lectureSeule && !editer && (!a.reponse || partage || !a.signale)
  return (
    <section className="jr-c ax-un" aria-label={`Avis de ${a.auteur}`}>
      {dialog}
      <div className="t"><Etoiles note={a.note} />{a.signale ? <span className="ax-tg">Signalé, je le relis</span> : !a.reponse && <span className="ax-tg">À répondre</span>}</div>
      <blockquote className={a.commentaire ? undefined : 'v'}>{a.commentaire ?? 'Une note, sans commentaire.'}</blockquote>
      <div className="ax-qi"><i aria-hidden="true">{sigle(a.auteur)}</i><span><b>{a.auteur}</b><small>{a.ville ? `${a.ville}, le ` : 'Le '}{jour(a.created_at, true)}</small></span></div>
      {a.reponse && <div className="ax-re"><b>Ta réponse</b>{a.reponse}</div>}
      {editer && (
        <div className="ax-ed">
          <label htmlFor={`rep-${a.id}`}>Ta réponse{a.auteur === 'Un hôte' ? '' : ` à ${a.auteur.split(' ')[0]}`}</label>
          <textarea id={`rep-${a.id}`} value={texte} onChange={e => setTexte(e.target.value)} maxLength={1000} autoFocus />
          <p>J&apos;ai écrit un début, change-le comme tu veux. Ta réponse est publique et ne se modifie plus&nbsp;après.</p>
          <div className="ax-ba">
            <button type="button" className="jc-cta g" disabled={pending || texte.trim().length < 2} onClick={publier}>Publier ma réponse</button>
            <button type="button" className="sx-l" onClick={() => ouvrir(false)}>Annuler</button>
          </div>
        </div>
      )}
      {actions && (
        <div className="ax-ba">
          {!a.reponse && <button type="button" className="jc-cta g" onClick={() => ouvrir(true)}><ChatText size={17} />Répondre</button>}
          {partage && <button type="button" className={a.reponse ? 'jc-cta l' : 'sx-l'} onClick={partager}>{a.reponse && <ShareNetwork size={16} />}Partager cet avis</button>}
          {!a.signale && <button type="button" className="sx-l d" disabled={pending} onClick={signaler}>Signaler</button>}
        </div>
      )}
    </section>
  )
}

function EnRoute({ l }: { l: AvisEnRoute[] }) {
  const futur = (iso: string) => new Date(iso).getTime() > Date.now()
  return (
    <section className="jr-c">
      <h2>Avis en route</h2><p className="sx-su">Je m&apos;en occupe, tu n&apos;as rien à faire</p>
      <ul className="ax-li3">{l.map((x, i) => (
        <li key={i}><span className="sx-i">{x.etat === 'demande' ? <EnvelopeSimple size={18} /> : <Clock size={18} />}</span>
          <span suppressHydrationWarning><b>{x.auteur}, {x.ville}</b>{x.etat === 'demande' ? `Avis demandé le ${jour(x.date)}` : futur(x.date) ? `Je lui demande son avis vers le ${jour(x.date)}` : 'Je lui demande son avis très bientôt'}</span></li>
      ))}</ul>
    </section>
  )
}

function PlusVite({ titre }: { titre: string }) {
  return (
    <section className="jr-c">
      <h2>{titre}</h2>
      <ul className="ax-li3">
        <li><span className="sx-i"><ChatText size={18} /></span><span><b>Réponds dans la journée</b>Un hôte écrit souvent à plusieurs pros. Le premier qui répond a l&apos;avantage.</span></li>
        <li><span className="sx-i"><CalendarCheck size={18} /></span><span><b>Préviens ton client</b>Dis-lui en partant qu&apos;il recevra un <span style={{ whiteSpace: 'nowrap' }}>e-mail</span> de Guidhôte, une minute suffit.</span></li>
        <li><span className="sx-i"><SealCheck size={18} /></span><span><b>Rien à demander toi-même</b>Seuls les vrais clients venus par Guidhôte peuvent noter. C&apos;est ce qui rassure.</span></li>
      </ul>
    </section>
  )
}

const TRAVAIL: Record<ProKind, { etape: string; toi: string; exemple: string }> = {
  cleaner: { etape: 'Tu fais le ménage', toi: 'tu fais le ménage', exemple: 'Logement impeccable, linge bien plié. Je recommande cette équipe à tous les hôtes du quartier.' },
  photographer: { etape: 'Tu fais les photos', toi: 'tu fais les photos', exemple: 'De très belles photos, livrées en deux jours. Mon annonce donne enfin envie de réserver.' },
  depannage: { etape: 'Tu fais l\'intervention', toi: 'tu interviens', exemple: 'Fuite réparée le jour même, avant l\'arrivée des voyageurs. Travail propre et prix annoncé.' },
}

function Vide({ kind, enRoute }: { kind: ProKind; enRoute: AvisEnRoute[] }) {
  const t = TRAVAIL[kind]
  const etapes: Array<[string, string]> = [
    ['Un hôte t\'écrit', 'Depuis ta fiche ou par «\u00a0Trouver un pro\u00a0».'],
    ['Il te choisit', 'Deux jours après, je lui demande avec qui il\u00a0travaille.'],
    [t.etape, 'Quelques jours plus tard, je lui demande son\u00a0avis.'],
    ['Son avis paraît', 'Sur ta fiche et sur la page de ta\u00a0ville.'],
  ]
  return (
    <>
      <section className="jr-c jr-hero">
        <div className="ax-up">
          <div><h1>Ton premier avis arrivera tout seul</h1><p>Je le demande à ta place. Toi, tu réponds à l&apos;hôte et {t.toi}.</p></div>
          <Link className="jc-cta y" href={`${METIERS[kind].espace}/demandes`} prefetch={false}>Voir mes demandes</Link>
        </div>
        <ol className="ax-pa">{etapes.map(([a, b], i) => <li key={a}><i aria-hidden="true">{i + 1}</i><b>{a}</b><span>{b}</span></li>)}</ol>
      </section>
      <div className="ax-g">
        {enRoute.length > 0 ? <EnRoute l={enRoute} /> : (
          <section className="jr-c">
            <h2>Ce que verront les hôtes</h2><p className="sx-su">Un avis s&apos;affichera comme ça sur ta fiche</p>
            <div className="ax-ex"><div className="t"><Etoiles note={5} /><span>Exemple</span></div><q>{t.exemple}</q><small>{MENTION_AVIS}</small></div>
          </section>
        )}
        <PlusVite titre="Pour l'avoir plus vite" />
      </div>
    </>
  )
}
