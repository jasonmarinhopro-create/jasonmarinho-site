'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { House, CaretRight, CaretUp, Gear, Plus } from '@phosphor-icons/react/dist/ssr'
import LogementPicker from '@/components/logements/LogementPicker'
import { RECHERCHE_DES } from '@/lib/logements/liste'
import LogementSheet from '@/components/logements/LogementSheet'
import InlineStyle from '@/components/ui/InlineStyle'
import { chooseLogement, loadSituations, SCOPE_EVENT, type Situation } from '@/components/logements/scope-client'
import type { PropertyLite } from '@/lib/queries/active-property'

interface Props {
  /** Tous les logements de l'utilisateur (peut être vide). */
  allProperties: PropertyLite[]
  /** UUID du logement courant, ou 'all'. */
  currentId: string
  /** Mode sidebar réduite : n'affiche que l'icône (Étape 3). */
  collapsed?: boolean
  /** Menu ouvert en tiroir (téléphone) : la liste s'ouvre en feuille par le bas */
  drawer?: boolean
  /** Choix fait : le tiroir du téléphone se referme */
  onPicked?: () => void
}

/**
 * Sélecteur de logement en bas du menu. Un clic ouvre un panneau à droite du
 * menu, comme celui du compte (25/12/2026, Jason : la liste s'ouvrait dans la
 * colonne et se retrouvait coupée, menu réduit) : le logement choisi et ses 14
 * prochaines nuits, puis les autres avec leur situation. Sur téléphone, la
 * feuille LogementSheet. Le choix est gardé côté serveur (cookie).
 */
// Menu réduit : même carré que les autres icônes
const RAIL: React.CSSProperties = { width: 44, height: 44, padding: 0, margin: '0 auto', justifyContent: 'center', background: 'transparent', border: 'none', borderRadius: 13 }

export default function PropertySelector({ allProperties, currentId, collapsed = false, drawer = false, onPicked }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()
  // Choix affiché tout de suite au clic (le layout, qui fournit currentId,
  // n'est pas re-rendu lors d'une navigation : sans ça la coche restait
  // sur l'ancien choix).
  const [picked, setPicked] = useState(currentId)
  useEffect(() => { setPicked(currentId) }, [currentId])
  useEffect(() => {
    const on = (e: Event) => setPicked((e as CustomEvent<string>).detail)
    window.addEventListener(SCOPE_EVENT, on)
    return () => window.removeEventListener(SCOPE_EVENT, on)
  }, [])

  // Situations lues à chaque ouverture, jamais au chargement des pages
  const [sit, setSit] = useState<Map<string, Situation>>(() => new Map())
  const [lu, setLu] = useState(false)
  useEffect(() => {
    if (!open || drawer) return
    let alive = true
    void loadSituations().then(l => { if (!alive) return; setSit(new Map(l.map(x => [x.id, x]))); setLu(true) })
    return () => { alive = false }
  }, [open, drawer])

  // Fermeture au clic extérieur et avec Échap (la feuille gère la sienne)
  useEffect(() => {
    if (!open || drawer) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', key)
    function handler(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => { document.removeEventListener('mousedown', handler); document.removeEventListener('keydown', key) }
  }, [open, drawer])

  // Cas "aucun logement" : au lieu de cacher le composant (l'utilisateur
  // n'a alors AUCUN moyen d'ajouter un logement depuis la sidebar), on
  // affiche un CTA "Ajouter mon 1er logement" qui pointe directement vers
  // /dashboard/logements?new=1. Reste discret et utile.
  if (allProperties.length === 0) {
    return (
      <div style={collapsed ? { ...styles.wrap, margin: '8px 0' } : styles.wrap}>
        <Link prefetch={false} href="/dashboard/logements?new=1" style={{ ...styles.trigger, cursor: 'pointer', textDecoration: 'none', ...(collapsed ? RAIL : null) }} className={collapsed ? 'jm-rail-btn' : undefined} aria-label={collapsed ? 'Ajouter un logement' : undefined} data-tip={collapsed ? 'Ajouter un logement' : undefined} title={collapsed ? undefined : 'Ajouter un logement'}>
          <span style={styles.ico}><House size={15} weight="duotone" /></span>
          {!collapsed && (
            <span style={styles.info}>
              <span style={styles.lbl}>Logement</span>
              <span style={{ ...styles.name, color: 'var(--accent-text)' }}>+ Ajouter mon 1er logement</span>
            </span>
          )}
        </Link>
      </div>
    )
  }

  // Sur la fiche d'un logement, c'est ce logement qui est coché
  const onFiche = pathname?.match(/^\/dashboard\/logements\/([^/?#]+)/)?.[1] ?? null
  const selectedId = onFiche && allProperties.some(p => p.id === onFiche) ? onFiche : picked
  const current = allProperties.find(p => p.id === selectedId) ?? null
  const isAll = selectedId === 'all' || !current
  const label = isAll
    ? (allProperties.length > 1 ? 'Tous les logements' : allProperties[0].nom)
    : current!.nom
  // Toujours interactif : même avec 1 seul logement, l'utilisateur doit
  // pouvoir ouvrir le menu pour accéder à "Ajouter un logement" et
  // "Gérer mes logements". L'option "Tous les logements" n'apparaît que
  // s'il y a plus d'1 logement (rendu conditionnel dans le dropdown).
  const interactive = true
  const hasMultiple = allProperties.length > 1
  /** Trop de noms pour une simple liste : recherche et ordre alphabétique */
  const long = allProperties.length >= RECHERCHE_DES

  /** Celui dont on montre le détail en haut du panneau */
  const shown = hasMultiple ? (isAll ? null : current) : allProperties[0]
  const info = shown ? sit.get(shown.id) : undefined
  const phrases = new Map(Array.from(sit.values()).map(x => [x.id, x.phrase]))

  // Changer de logement laisse sur la page ouverte (23/12/2026, demande de
  // Jason) : elle se recalcule pour ce logement. Seule la fiche d'un logement
  // change d'adresse, puisqu'elle est celle d'un logement précis.
  async function pick(id: string) {
    setOpen(false)
    onPicked?.()
    if (!hasMultiple) { if (!id.startsWith('virtual:')) router.push(`/dashboard/logements/${id}`); return }
    const before = picked
    setPicked(id)
    setBusy(true)
    const ok = await chooseLogement(id)
    setBusy(false)
    if (!ok) { setPicked(before); return }
    if (onFiche) router.push(id === 'all' || id.startsWith('virtual:') ? '/dashboard/logements' : `/dashboard/logements/${id}`)
    // Un lien direct vers un autre logement ne doit pas contredire le choix
    else if (new URLSearchParams(window.location.search).get('logement')) router.replace(pathname ?? '/dashboard', { scroll: false })
    router.refresh()
  }

  return (
    <div ref={wrapRef} style={collapsed ? { ...styles.wrap, margin: '8px 0' } : styles.wrap}>
      {open && drawer && <LogementSheet choices={allProperties} current={isAll ? 'all' : selectedId} onPick={pick} onClose={() => setOpen(false)} />}
      {open && !drawer && (
        <div className="ps" role="dialog" aria-label="Choisir un logement" aria-busy={busy}>
          <InlineStyle css={CSS} />
          {shown && (
            <div className="ps-now">
              <b>{shown.nom}</b>
              {info ? <>
                <p>{info.phrase}</p>
                <div className="ps-n" role="img" aria-label={`Les 14 prochaines nuits : ${info.nuits.filter(n => n.prise).length} louées`}>
                  {info.nuits.map((n, i) => <span key={i} className={n.prise ? 'on' : undefined}><i />{n.jour}</span>)}
                </div>
                <small>{info.resume}</small>
              </> : !lu ? <div className="ps-wait" aria-hidden /> : shown.ville ? <p>{shown.ville}</p> : null}
              {!shown.id.startsWith('virtual:') && <Link prefetch={false} href={`/dashboard/logements/${shown.id}`} onClick={() => setOpen(false)}>Ouvrir sa fiche <CaretRight size={13} weight="bold" /></Link>}
            </div>
          )}
          {/* Le logement choisi est déjà détaillé au-dessus : pas répété dans une liste courte */}
          {hasMultiple && <LogementPicker choices={shown && !long ? allProperties.filter(p => p.id !== shown.id) : allProperties} current={isAll ? 'all' : selectedId} onPick={pick} onClose={() => setOpen(false)} fiche search={long} situations={phrases} />}
          <footer>
            {hasMultiple && <Link href="/dashboard/logements" onClick={() => setOpen(false)}><Gear size={16} /> Gérer</Link>}
            <Link prefetch={false} href="/dashboard/logements?new=1" onClick={() => setOpen(false)}><Plus size={15} weight="bold" /> Ajouter un logement</Link>
          </footer>
        </div>
      )}
      <button
        type="button"
        onClick={() => interactive && setOpen(v => !v)}
        style={{ ...styles.trigger, cursor: interactive ? 'pointer' : 'default', justifyContent: collapsed ? 'center' : 'flex-start', ...(collapsed ? RAIL : null) }}
        className={collapsed ? 'jm-rail-btn' : undefined}
        aria-label={collapsed ? `Logement : ${label}` : undefined}
        data-tip={collapsed && !open ? `Logement : ${label}` : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span style={styles.ico}><House size={15} weight="duotone" /></span>
        {!collapsed && (
          <>
            <span style={styles.info}>
              <span style={styles.lbl}>Logement</span>
              <span style={styles.name}>{label}</span>
            </span>
            {interactive && (
              <span style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(255,255,255,0.06)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-text)', flexShrink: 0 }}>
                <CaretUp size={13} weight="bold" style={{ transform: drawer ? 'none' : open ? 'rotate(-90deg)' : 'rotate(90deg)', transition: 'transform 0.18s' }} />
              </span>
            )}
          </>
        )}
      </button>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrap: {
    position: 'relative',
    marginTop: '12px', marginBottom: '14px',
    // Padding horizontal pour que le bouton ne soit pas collé aux bords
    // de la sidebar (rendait le look "colle" et moche).
    marginLeft: '8px', marginRight: '8px',
  },
  trigger: {
    display: 'flex', alignItems: 'center', gap: '12px',
    width: '100%', padding: '12px 14px',       // Padding généreux → look bouton
    background: 'rgba(255,213,107,0.05)',       // Fond légèrement accent
    border: '1px solid var(--accent-border)',   // Bordure accent = plus cliquable
    borderRadius: 'var(--r-md)',
    color: 'var(--text)',
    fontFamily: 'inherit',
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s, transform 0.15s',
  },
  ico: {
    width: '32px', height: '32px', flexShrink: 0,
    background: 'rgba(255,213,107,0.15)',
    border: '1px solid var(--accent-border)',
    borderRadius: '8px',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    color: 'var(--accent-text)',
  },
  info: { flex: 1, minWidth: 0, textAlign: 'left' as const, overflow: 'hidden' },
  lbl: { display: 'block', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', fontWeight: 700, marginBottom: '2px' },
  name: { display: 'block', fontSize: '13.5px', color: 'var(--text)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
}

const CSS = `
.ps{position:absolute;left:calc(100% + 22px);bottom:0;z-index:50;width:360px;max-height:calc(100svh - 150px);box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:20px;background:var(--floating-surface);border:1px solid var(--floating-border);box-shadow:0 16px 48px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.08);color:var(--text);animation:psIn .18s ease both}
@keyframes psIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}
.ps .lp{flex:0 1 auto}.ps .lp-l{max-height:none;min-height:0}
.ps-now{flex:none;padding:14px 16px;border-radius:16px;background:var(--accent-bg)}
.ps-now b{display:block;font:400 20px/1.25 var(--font-fraunces),serif;overflow-wrap:anywhere}
.ps-now p{margin:4px 0 0;font-size:14px;line-height:1.4;color:var(--text-2)}
.ps-now small{display:block;margin-top:8px;font-size:12.5px;color:var(--text-2)}
.ps-now a{display:inline-flex;align-items:center;gap:5px;margin-top:10px;font-size:13.5px;font-weight:600;color:var(--accent-text);text-decoration:none}
.ps-wait{height:106px}
.ps-n{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:3px;margin-top:12px}
.ps-n span{text-align:center;font-size:11px;color:var(--text-2)}
.ps-n i{display:block;height:20px;margin-bottom:3px;border-radius:5px;background:var(--floating-surface)}
.ps-n .on i{background:var(--accent-text)}
.ps footer{flex:none;display:flex;gap:8px}
.ps footer a{flex:1 1 auto;min-height:42px;display:flex;align-items:center;justify-content:center;gap:7px;padding:0 14px;border-radius:999px;background:var(--accent-bg);color:var(--accent-text);font-size:13.5px;font-weight:600;text-decoration:none;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.ps{animation:none}}
`
