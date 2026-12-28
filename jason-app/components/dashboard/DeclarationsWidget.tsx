'use client'

// Widget « Déclarations voyageurs à faire » (dashboard home).
// Liste les déclarations réglementaires (SIBA PT, fiche police FR, SES ES…)
// créées automatiquement à la signature des contrats, avec compte à rebours,
// lien vers le portail officiel, récap copiable et bouton « Fait ».

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { Warning, ArrowSquareOut, Check, Copy, X, PaperPlaneTilt, FilePdf, LinkSimple, ShareFat } from '@phosphor-icons/react/dist/ssr'
import { getCountry } from '@/lib/countries'
import { nationaliteName, nationaliteFlag } from '@/lib/nationalites'
import { markDeclarationDone, ignoreDeclaration } from '@/lib/declarations/actions'
import { downloadPoliceFichePdf } from '@/lib/declarations/police-fiche-download'
import { generateCheckinLink } from '@/app/dashboard/voyageurs/actions'
import SibaSendModal from './SibaSendModal'

export interface PendingDeclaration {
  id: string
  voyageur_id: string | null
  voyageur_nom: string
  voyageur_nationalite: string | null
  logement_nom: string | null
  logement_pays: string
  date_arrivee: string
  deadline_at: string
  /** Lien d'arrivée du voyageur (null : pas encore créé) */
  lien?: string | null
  /** Date à laquelle le voyageur l'a rempli */
  lien_rempli?: string | null
}

function deadlineInfo(deadlineAt: string): { label: string; color: string } {
  const ms = new Date(deadlineAt).getTime() - Date.now()
  const hours = Math.floor(ms / 3_600_000)
  if (ms <= 0) return { label: 'Délai dépassé : déclare sans attendre', color: 'var(--danger)' }
  if (hours < 24) return { label: `Il reste moins de ${hours + 1}h`, color: 'var(--accent-text)' }
  const days = Math.floor(hours / 24)
  return { label: `Il reste ${days} jour${days > 1 ? 's' : ''}`, color: 'var(--accent-text)' }
}

export default function DeclarationsWidget({ declarations }: { declarations: PendingDeclaration[] }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [sibaModalId, setSibaModalId] = useState<string | null>(null)
  const [ficheLoadingId, setFicheLoadingId] = useState<string | null>(null)
  const [ficheError, setFicheError] = useState('')
  const [, startTransition] = useTransition()

  // France : génère la fiche individuelle de police PDF pré-remplie
  // (+ signature électronique du check-in si le voyageur l'a complété).
  async function downloadPoliceFiche(d: PendingDeclaration) {
    setFicheError('')
    setFicheLoadingId(d.id)
    try {
      const res = await downloadPoliceFichePdf(d.id, d.voyageur_nom)
      if (res.error) setFicheError(res.error)
    } finally {
      setFicheLoadingId(null)
    }
  }

  // Lien d'arrivée à renvoyer au voyageur, sans ouvrir sa fiche (28/12/2026,
  // demande de Jason). Téléphone : le menu de partage ; ordinateur : copié.
  const [partage, setPartage] = useState(false)
  const [liens, setLiens] = useState<Record<string, string>>({})
  const [lienEtat, setLienEtat] = useState<Record<string, 'copie' | 'visible' | 'erreur'>>({})
  useEffect(() => { setPartage(typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) }, [])

  async function envoyerLien(d: PendingDeclaration) {
    const etat = (e: 'copie' | 'visible' | 'erreur') => setLienEtat(p => ({ ...p, [d.id]: e }))
    const obtenir = async (): Promise<string> => {
      const connu = d.lien ?? liens[d.id]
      if (connu) return connu
      const res = await generateCheckinLink(d.voyageur_id!)
      if (!res.url) throw new Error('lien')
      setLiens(p => ({ ...p, [d.id]: res.url! }))
      return res.url
    }
    const demande = obtenir()
    try {
      if (partage) { await navigator.share({ url: await demande }); return }
      // Texte promis : Safari refuse la copie si on attend le serveur avant
      if (!(d.lien ?? liens[d.id]) && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': demande.then(u => new Blob([u], { type: 'text/plain' })) })])
      } else await navigator.clipboard.writeText(await demande)
      etat('copie')
      setTimeout(() => setLienEtat(p => { const n = { ...p }; if (n[d.id] === 'copie') delete n[d.id]; return n }), 2500)
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // partage fermé
      // Copie ou partage refusé : le lien s'affiche, prêt à être sélectionné
      const u = await demande.catch(() => null)
      if (u) setLiens(p => ({ ...p, [d.id]: u }))
      etat(u ? 'visible' : 'erreur')
    }
  }

  const visible = declarations.filter(d => !hidden.has(d.id))
  if (visible.length === 0) return null

  function hide(id: string) {
    setHidden(prev => new Set(prev).add(id))
  }

  function done(id: string) {
    hide(id)
    startTransition(async () => { await markDeclarationDone(id) })
  }

  function ignore(id: string) {
    hide(id)
    startTransition(async () => { await ignoreDeclaration(id) })
  }

  async function copyRecap(d: PendingDeclaration) {
    const arrivee = new Date(d.date_arrivee + 'T12:00:00').toLocaleDateString('fr-FR')
    const lines = [
      `Voyageur : ${d.voyageur_nom}`,
      d.voyageur_nationalite ? `Nationalité : ${nationaliteName(d.voyageur_nationalite)}` : null,
      d.logement_nom ? `Logement : ${d.logement_nom}` : null,
      `Arrivée : ${arrivee}`,
    ].filter(Boolean)
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedId(d.id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch { /* clipboard indisponible : tant pis, best-effort */ }
  }

  return (
    <div style={s.wrap} className="fade-up jm-card">
      <div style={s.head}>
        <Warning size={16} weight="fill" color="var(--accent-text)" />
        <span style={s.headTitle}>
          Déclaration{visible.length > 1 ? 's' : ''} voyageur obligatoire{visible.length > 1 ? 's' : ''}
        </span>
        <span style={s.headBadge}>{visible.length}</span>
      </div>

      <div style={s.list}>
        {visible.map(d => {
          const config = getCountry(d.logement_pays)
          const decl = config.foreignGuestDeclaration
          const dl = deadlineInfo(d.deadline_at)
          const natName = nationaliteName(d.voyageur_nationalite)
          return (
            <div key={d.id} style={s.item}>
              <div style={s.itemMain}>
                <div style={s.itemTitle}>
                  {nationaliteFlag(d.voyageur_nationalite)}{' '}
                  {d.voyageur_id ? (
                    <Link href={`/dashboard/voyageurs/${d.voyageur_id}`} style={s.itemNameLink}>
                      {d.voyageur_nom}
                    </Link>
                  ) : (
                    <strong>{d.voyageur_nom}</strong>
                  )}
                  {natName ? <span style={s.itemNat}> · {natName}</span> : null}
                  {d.logement_nom ? <span style={s.itemNat}> · {d.logement_nom}</span> : null}
                </div>
                <div style={s.itemSub}>
                  {config.flag} {decl.label} · <span style={{ color: dl.color, fontWeight: 600 }}>{dl.label}</span>
                  {d.lien_rempli ? ' · lien rempli par le voyageur' : d.lien ? ' · lien pas encore rempli' : ''}
                </div>
                {lienEtat[d.id] === 'visible' && (
                  <input readOnly value={d.lien ?? liens[d.id] ?? ''} aria-label={`Lien d'arrivée de ${d.voyageur_nom}`} onFocus={e => e.currentTarget.select()} style={s.lien} />
                )}
                {lienEtat[d.id] === 'erreur' && <div style={{ ...s.itemSub, color: 'var(--danger)' }} role="alert">Le lien n&apos;a pas pu être créé. Réessaie.</div>}
              </div>
              <div style={s.itemActions}>
                {/* Portugal : envoi automatisé via le Web Service SIBA.
                    Le lien portail reste dispo en repli (petite icône). */}
                {d.logement_pays === 'PT' && (
                  <button onClick={() => setSibaModalId(d.id)} style={s.sibaBtn} title="Déclarer via le Web Service SIBA">
                    <PaperPlaneTilt size={12} weight="bold" /> Envoyer à SIBA
                  </button>
                )}
                {/* France : fiche individuelle de police PDF pré-remplie
                    (signée électroniquement si check-in en ligne complété).
                    Pas de télé-service national : le PDF conservé 6 mois
                    EST la conformité. */}
                {d.logement_pays === 'FR' && (
                  <button
                    onClick={() => downloadPoliceFiche(d)}
                    disabled={ficheLoadingId === d.id}
                    style={{ ...s.sibaBtn, opacity: ficheLoadingId === d.id ? 0.6 : 1 }}
                    title="Télécharger la fiche individuelle de police pré-remplie"
                  >
                    <FilePdf size={12} weight="bold" />
                    {ficheLoadingId === d.id ? 'Génération…' : 'Fiche de police PDF'}
                  </button>
                )}
                {d.voyageur_id && (
                  <button onClick={() => envoyerLien(d)} style={s.lienBtn} title="Le lien où le voyageur remplit ses informations">
                    {lienEtat[d.id] === 'copie' ? <Check size={12} weight="bold" /> : partage ? <ShareFat size={12} weight="bold" /> : <LinkSimple size={12} weight="bold" />}
                    {lienEtat[d.id] === 'copie' ? 'Lien copié' : partage ? 'Envoyer le lien' : 'Copier le lien'}
                  </button>
                )}
                {decl.portalUrl && (
                  <a href={decl.portalUrl} target="_blank" rel="noopener noreferrer"
                     style={d.logement_pays === 'PT' ? s.portalLinkSmall : s.portalBtn}
                     title="Ouvrir le portail officiel">
                    {d.logement_pays === 'PT' ? <ArrowSquareOut size={13} weight="bold" /> : <>Portail <ArrowSquareOut size={11} weight="bold" /></>}
                  </a>
                )}
                <button onClick={() => copyRecap(d)} style={s.ghostBtn} title="Copier les infos du voyageur">
                  {copiedId === d.id ? <Check size={12} weight="bold" color="var(--ton-vert)" /> : <Copy size={12} weight="bold" />}
                  {copiedId === d.id ? 'Copié' : 'Infos'}
                </button>
                <button onClick={() => done(d.id)} style={s.doneBtn} title="Marquer comme déclarée">
                  <Check size={12} weight="bold" /> Fait
                </button>
                <button onClick={() => ignore(d.id)} style={s.ignoreBtn} aria-label="Ignorer" title="Ignorer (faux positif)">
                  <X size={12} weight="bold" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {ficheError && (
        <p style={{ fontSize: '12px', color: 'var(--danger)', margin: '8px 0 0' }}>{ficheError}</p>
      )}

      {sibaModalId && (
        <SibaSendModal
          declarationId={sibaModalId}
          onClose={() => setSibaModalId(null)}
          onSent={() => { hide(sibaModalId); setSibaModalId(null) }}
        />
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  // Règle « espacements et surfaces » (29/11/2026) : carte simple, lignes
  // séparées par un trait (avant : fond vert et une case par déclaration)
  wrap: {
    background: 'var(--surface)', border: '1px solid var(--line-soft)',
    borderRadius: 'var(--card-radius)', padding: 'var(--card-pad)', minWidth: 0,
  },
  head: {
    display: 'flex', alignItems: 'center', gap: '8px',
    marginBottom: '4px',
  },
  headTitle: { fontSize: '15px', fontWeight: 700, color: 'var(--text)' },
  headBadge: {
    fontSize: '11px', fontWeight: 700,
    minWidth: '20px', height: '20px', borderRadius: '999px',
    background: 'var(--accent-bg-2)', color: 'var(--accent-text)',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    padding: '0 6px',
  },
  list: { display: 'flex', flexDirection: 'column' as const },
  item: {
    display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' as const,
    padding: 'var(--row-pad) 0', borderTop: '1px solid var(--line-soft)',
  },
  itemMain: { flex: 1, minWidth: 'min(200px, 100%)' },
  itemTitle: { fontSize: '13.5px', color: 'var(--text)', lineHeight: 1.4 },
  itemNat: { color: 'var(--text-2)', fontWeight: 400 },
  itemNameLink: { color: 'var(--accent-text)', fontWeight: 700, textDecoration: 'none' },
  itemSub: { fontSize: '12px', color: 'var(--text-2)', marginTop: '3px' },
  // Rétrécissable (20/11/2026) : avec flexShrink 0, la rangée gardait la
  // largeur de tous ses boutons sur une ligne et « Fait » sortait de l'écran
  itemActions: {
    display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, maxWidth: '100%',
    flexWrap: 'wrap' as const,
  },
  portalBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '6px 11px', borderRadius: '8px',
    background: 'var(--accent-text)', color: 'var(--bg)',
    fontSize: '12px', fontWeight: 600, textDecoration: 'none',
  },
  sibaBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    padding: '6px 12px', borderRadius: '8px', border: 'none',
    background: 'var(--accent-text)', color: 'var(--bg)',
    fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  },
  lienBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    padding: '6px 11px', borderRadius: '8px', border: '1px solid var(--accent-border)',
    background: 'var(--accent-bg)', color: 'var(--accent-text)',
    fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  },
  lien: {
    width: '100%', maxWidth: '460px', marginTop: '8px', padding: '8px 10px', borderRadius: '8px',
    border: '1px solid var(--border-2)', background: 'var(--bg)', color: 'var(--text)', fontSize: '12.5px', fontFamily: 'inherit',
  },
  portalLinkSmall: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: '28px', height: '28px', borderRadius: '8px',
    background: 'transparent', border: '1px solid var(--border)',
    color: 'var(--text-2)', textDecoration: 'none',
  },
  ghostBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '6px 10px', borderRadius: '8px',
    background: 'transparent', border: '1px solid var(--border)',
    color: 'var(--text-2)', fontSize: '12px', fontWeight: 500,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  doneBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '6px 10px', borderRadius: '8px',
    background: 'rgba(16,185,129,0.10)', border: '1px solid rgba(16,185,129,0.30)',
    color: 'var(--ton-vert)', fontSize: '12px', fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  ignoreBtn: {
    width: '26px', height: '26px', borderRadius: '8px',
    background: 'transparent', border: '1px solid var(--border)',
    color: 'var(--text-muted)', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  },
}
