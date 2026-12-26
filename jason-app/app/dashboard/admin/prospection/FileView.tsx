'use client'

// « Une personne à la fois » (26/12/2026, Jason : « tu peux coder tes idées »,
// « que ça me facilite la lecture ») : les pros à qui il doit un mot, l'un après
// l'autre. L'ordre et les textes viennent de lib/outreach/file.ts. Rien ne part
// sans son clic ; un envoi raté garde la personne et le texte à l'écran.

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CaretDown, PaperPlaneTilt, Phone } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import { METIER_LABEL, type Metier } from '@/lib/outreach/overview'
import { fileDuJour, type ElementFile } from '@/lib/outreach/file'
import type { Stage } from '@/lib/outreach/engine'
import { changeStage, contactHistory, envoyerReponse, marquerRepondu, reporterPro, sentEmailPreview } from './actions'
import { displayName, type ContactRow } from './shared'

const cle = (id: string) => `pf-brouillon-${id}`
/** Brouillon gardé sur l'appareil, valable tant que le pro n'a pas réécrit */
function lireBrouillon(e: ElementFile): string | null {
  try { const b = JSON.parse(localStorage.getItem(cle(e.id)) ?? 'null'); return b && b.depuis === e.depuis && typeof b.texte === 'string' ? b.texte : null } catch { return null }
}
function garderBrouillon(e: ElementFile, texte: string | null) {
  try { if (texte === null) localStorage.removeItem(cle(e.id)); else localStorage.setItem(cle(e.id), JSON.stringify({ depuis: e.depuis, texte })) } catch { /* sans stockage : rien */ }
}

type Bilan = { envoyes: number; reportes: number; classes: number }

export default function FileView({ contacts, metier, today, suiviActif, onFin }: {
  contacts: ContactRow[]; metier: Metier | 'tous'; today: string
  /** Métiers dont la séquence « de l'intérêt à la fiche » est active */
  suiviActif: Metier[]; onFin: () => void
}) {
  // Liste figée à l'ouverture : la page se recharge après chaque envoi, l'ordre ne bouge pas
  const [{ file, parId }] = useState(() => {
    const l = contacts.filter(c => metier === 'tous' ? c.audience in METIER_LABEL : c.audience === metier)
    return { file: fileDuJour(l, today), parId: new Map(l.map(c => [c.id, c])) }
  })
  const [i, setI] = useState(0)
  const [bilan, setBilan] = useState<Bilan>({ envoyes: 0, reportes: 0, classes: 0 })
  const suite = (k?: keyof Bilan) => { if (k) setBilan(b => ({ ...b, [k]: b[k] + 1 })); setI(n => n + 1) }
  const e = file[i], c = e && parId.get(e.id)

  if (!e || !c) {
    const mots = [
      bilan.envoyes ? `${bilan.envoyes} message${bilan.envoyes > 1 ? 's' : ''} envoyé${bilan.envoyes > 1 ? 's' : ''}` : '',
      bilan.reportes ? `${bilan.reportes} remis à plus tard` : '',
      bilan.classes ? `${bilan.classes} classé${bilan.classes > 1 ? 's' : ''}` : '',
    ].filter(Boolean)
    return (
      <section className="hh-c hh-hero" style={{ minHeight: 260 }}>
        <div className="hh-hero-top"><h1 className="hh-h1">C&apos;est fait, <em>pour aujourd&apos;hui</em></h1>{mots.length > 0 && <p className="hh-lead">{mots.join(', ')}.</p>}</div>
        <div className="hh-hero-bottom"><button type="button" className="hh-cta y" onClick={onFin}>Retour à la prospection</button></div>
      </section>
    )
  }
  return (
    <>
      <div className="hh-c pf-top" style={{ display: 'flex' }}>
        <button type="button" className="pf-l" onClick={onFin}><ArrowLeft size={15} weight="bold" /> Retour</button>
        <span className="pf-bar" aria-hidden="true"><i style={{ width: `${((i + 1) / file.length) * 100}%` }} /></span>
        <span aria-live="polite">{i + 1} sur {file.length}</span>
      </div>
      <Personne key={e.id} e={e} c={c} suiviPossible={c.stage === 'a_repondu' && suiviActif.includes(c.audience as Metier)} onSuite={suite} />
    </>
  )
}

function Personne({ e, c, suiviPossible, onSuite }: { e: ElementFile; c: ContactRow; suiviPossible: boolean; onSuite: (k?: keyof Bilan) => void }) {
  const [texte, setTexte] = useState(() => lireBrouillon(e) ?? e.texte)
  const [suivi, setSuivi] = useState(e.suivi)
  const [plus, setPlus] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [premier, setPremier] = useState<{ objet: string; texte: string } | null | undefined>(undefined)
  const titre = useRef<HTMLHeadingElement>(null)
  const verrou = useRef(false)
  const vu = useMemo(() => ({ lui: c.last_reply_at ?? c.replied_at, moi: c.my_reply_at ?? null }), [c])

  const contexte = useRef<HTMLDetailsElement>(null)
  // Ouvert d'office sur ordinateur (Jason : « prendre le contexte du premier mail »), au toucher sur téléphone
  useEffect(() => {
    titre.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 })
    if (contexte.current && window.innerWidth > 1000) contexte.current.open = true
  }, [])
  async function lirePremier() {
    if (premier !== undefined) return
    const h = await contactHistory(c.id)
    const sends = h.ok ? (h.data?.sends ?? []).filter(s => s.status === 'envoye') : []
    const s = sends.find(x => !c.replied_at || x.sent_at <= c.replied_at) ?? sends[0]
    if (!s) return setPremier(null)
    const r = await sentEmailPreview(s.id)
    setPremier({ objet: s.subject, texte: r.ok && r.data ? r.data.text : '' })
  }

  async function agir(nom: string, k: keyof Bilan | undefined, fn: () => Promise<{ ok: boolean; error?: string }>) {
    if (verrou.current) return
    verrou.current = true; setBusy(nom); setErr(null)
    let r: { ok: boolean; error?: string }
    try { r = await fn() } catch { r = { ok: false, error: 'Connexion coupée. Regarde le dossier Envoyés dans Mails avant de renvoyer.' } }
    verrou.current = false; setBusy(null)
    if (!r.ok) return setErr(r.error ?? 'Une erreur est survenue.')
    garderBrouillon(e, null)
    onSuite(k)
  }
  const classer = (stage: Stage) => agir(stage, 'classes', () => changeStage([c.id], stage))
  const reponse = e.action === 'repondre', delai = reponse ? 1 : 7
  const nom = displayName(c)
  const metier = c.audience in METIER_LABEL ? METIER_LABEL[c.audience as Metier].court : ''

  return (
    <div className="pf-q">
      <section className="hh-c">
        <h1 className="pf-n" ref={titre} tabIndex={-1}>{nom}</h1>
        <p className="hh-small">{[metier, c.ville].filter(Boolean).join(' · ')} · {e.action === 'rappel' ? 'ta réponse : ' : 'son message : '}<RelativeTime iso={e.depuis} /></p>
        <div className="pf-b"><small>Son message</small>{c.reply_excerpt || 'Texte pas retrouvé dans la boîte. Ouvre Mails pour relire l’échange.'}</div>
        <details ref={contexte} className="pf-e" onToggle={ev => { if (ev.currentTarget.open) void lirePremier() }}>
          <summary>Ton premier e-mail</summary>
          <div>{premier === undefined ? 'Lecture…' : !premier ? 'Aucun e-mail retrouvé.' : `${premier.objet}\n\n${premier.texte}`}</div>
        </details>
        {c.telephone && <div className="pf-a"><a className="pf-l" href={`tel:${c.telephone.replace(/\s+/g, '')}`}><Phone size={15} weight="bold" /> {c.telephone}</a></div>}
      </section>

      <section className="hh-c">
        <h2 className="pf-ct">{e.action === 'classer' ? 'Rien à envoyer' : reponse ? 'Ta réponse' : 'Ton rappel'}</h2>
        {e.conseil && <p className="hh-note" style={{ marginTop: 6 }}>{e.conseil}</p>}
        {e.action === 'classer' ? (
          <div className="pf-a">
            <button type="button" className="pf-l" disabled={!!busy} onClick={() => agir('tard', 'reportes', () => reporterPro(c.id, 7))}>Plus tard</button>
            <button type="button" className="hh-cta y" disabled={!!busy} onClick={() => classer(e.sens === 'stop' ? 'desinscrit' : 'pas_interesse')}>{busy ? 'Un instant…' : e.sens === 'stop' ? 'Ne plus lui écrire' : 'Classer sans répondre'}</button>
          </div>
        ) : (
          <>
            <textarea className="pf-t" value={texte} aria-label={reponse ? 'Ta réponse' : 'Ton rappel'} onChange={ev => { setTexte(ev.target.value); garderBrouillon(e, ev.target.value) }} />
            {reponse && suiviPossible && (
              <button type="button" role="switch" aria-checked={suivi} className="pf-s" onClick={() => setSuivi(v => !v)}>
                <span>Le relancer tout seul<small>Le lien de la fiche dans 2 jours, un mot 6 jours après, puis une dernière série un mois plus tard. Tout s&apos;arrête dès qu&apos;il écrit.</small></span><i />
              </button>
            )}
            <div className="pf-a">
              <button type="button" className="pf-l" disabled={!!busy} onClick={() => agir('tard', 'reportes', () => reporterPro(c.id, delai))}>{reponse ? 'Demain' : 'Dans une semaine'}</button>
              <button type="button" className="pf-l" aria-expanded={plus} onClick={() => setPlus(v => !v)}>Autre chose <CaretDown size={13} weight="bold" /></button>
              {c.email && <button type="button" className="hh-cta y" disabled={!!busy || texte.trim().length < 20} onClick={() => agir('envoi', 'envoyes', () => envoyerReponse(c.id, e.objet, texte, { vu, suivi: reponse && suiviPossible && suivi }))}><PaperPlaneTilt size={15} weight="fill" /> {busy === 'envoi' ? 'Envoi…' : 'Envoyer et suivant'}</button>}
            </div>
            {plus && (
              <div className="pf-a">
                {reponse && <button type="button" className="pf-l" disabled={!!busy} onClick={() => agir('deja', undefined, () => marquerRepondu(c.id))}>J&apos;ai déjà répondu</button>}
                <button type="button" className="pf-l" disabled={!!busy} onClick={() => classer('pas_interesse')}>Pas intéressé</button>
                <button type="button" className="pf-l" disabled={!!busy} onClick={() => classer('inscrit')}>Fiche créée</button>
                <button type="button" className="pf-l" disabled={!!busy} onClick={() => classer('desinscrit')}>Ne plus lui écrire</button>
              </div>
            )}
          </>
        )}
        {err && <p className="pf-err" role="alert">{err}</p>}
      </section>
    </div>
  )
}
