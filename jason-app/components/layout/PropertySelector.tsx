'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { House, CaretUp, Check, SquaresFour, Gear, Plus } from '@phosphor-icons/react/dist/ssr'
import LogementPicker from '@/components/logements/LogementPicker'
import { RECHERCHE_DES } from '@/lib/logements/liste'
import { chooseLogement, SCOPE_EVENT } from '@/components/logements/scope-client'
import type { PropertyLite } from '@/lib/queries/active-property'

interface Props {
  /** Tous les logements de l'utilisateur (peut être vide). */
  allProperties: PropertyLite[]
  /** UUID du logement courant, ou 'all'. */
  currentId: string
  /** Mode sidebar réduite : n'affiche que l'icône (Étape 3). */
  collapsed?: boolean
  /** Choix fait : le tiroir du téléphone se referme */
  onPicked?: () => void
}

/**
 * Sélecteur de logement en bas de sidebar (pattern Linear/Vercel).
 * - Si l'utilisateur n'a aucun logement : ne s'affiche pas
 * - Si 1 seul : affiché en lecture seule (pas de dropdown)
 * - Si plusieurs : dropdown ouvert vers le HAUT au clic
 *
 * Le choix est persisté côté serveur via POST /api/me/active-property
 * puis on rafraîchit la page pour que toutes les queries se réappliquent.
 */
// Menu réduit : même carré que les autres icônes
const RAIL: React.CSSProperties = { width: 44, height: 44, padding: 0, margin: '0 auto', justifyContent: 'center', background: 'transparent', border: 'none', borderRadius: 13 }

export default function PropertySelector({ allProperties, currentId, collapsed = false, onPicked }: Props) {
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

  // Fermeture au clic extérieur
  useEffect(() => {
    if (!open) return
    function handler(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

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
      {open && (
        <div style={{ ...styles.dropdown, ...(long ? styles.dropdownLong : null) }} role={long ? 'dialog' : 'menu'} aria-label={long ? 'Choisir un logement' : undefined}>
          {long ? <LogementPicker choices={allProperties} current={isAll ? 'all' : selectedId} onPick={pick} onClose={() => setOpen(false)} /> : <>
          {/* Tous les logements (vue agrégée) — visible uniquement si plusieurs */}
          {hasMultiple && (
            <button
              onClick={() => pick('all')}
              style={{ ...styles.item, ...(isAll ? styles.itemCurrent : {}) }}
              role="menuitem"
              disabled={busy}
            >
              <span style={styles.itemIco}>{isAll ? <Check size={13} weight="bold" /> : <SquaresFour size={13} />}</span>
              <span style={styles.itemLabel}>Tous les logements</span>
            </button>
          )}
          {/* Liste des logements */}
          {allProperties.map(p => {
            const active = p.id === selectedId
            return (
              <button
                key={p.id}
                onClick={() => pick(p.id)}
                style={{ ...styles.item, ...(active ? styles.itemCurrent : {}) }}
                role="menuitem"
                disabled={busy}
              >
                <span style={styles.itemIco}>{active ? <Check size={13} weight="bold" /> : null}</span>
                <span style={styles.itemLabel}>
                  {p.nom}
                  {p.ville && <span style={styles.itemSub}> · {p.ville}</span>}
                </span>
              </button>
            )
          })}
          </>}
          <div style={styles.divider} />
          <Link href="/dashboard/logements" style={styles.item} onClick={() => setOpen(false)}>
            <span style={styles.itemIco}><Gear size={13} /></span>
            <span style={styles.itemLabel}>Gérer mes logements</span>
          </Link>
          <Link prefetch={false} href="/dashboard/logements?new=1" style={{ ...styles.item, color: 'var(--accent-text)' }} onClick={() => setOpen(false)}>
            <span style={{ ...styles.itemIco, color: 'var(--accent-text)' }}><Plus size={13} weight="bold" /></span>
            <span style={styles.itemLabel}>Ajouter un logement</span>
          </Link>
        </div>
      )}
      <button
        type="button"
        onClick={() => interactive && setOpen(v => !v)}
        style={{ ...styles.trigger, cursor: interactive ? 'pointer' : 'default', justifyContent: collapsed ? 'center' : 'flex-start', ...(collapsed ? RAIL : null) }}
        className={collapsed ? 'jm-rail-btn' : undefined}
        aria-label={collapsed ? `Logement : ${label}` : undefined}
        data-tip={collapsed ? `Logement : ${label}` : undefined}
        aria-haspopup={interactive ? 'menu' : undefined}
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
                <CaretUp size={13} weight="bold" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s' }} />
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
  dropdown: {
    position: 'absolute',
    bottom: 'calc(100% + 6px)', left: 0, right: 0,
    background: 'var(--bg-2)',
    border: '1px solid var(--border-2)',
    borderRadius: 'var(--r-md)',
    padding: '4px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.35)',
    zIndex: 50,
    maxHeight: '320px',
    overflowY: 'auto',
  },
  dropdownLong: { right: 'auto', width: 'min(320px, calc(100vw - 32px))', maxHeight: 'min(560px, 75vh)', overflowY: 'visible', padding: '10px' },
  item: {
    display: 'flex', alignItems: 'center', gap: '8px',
    width: '100%', padding: '7px 10px',
    border: 'none', background: 'none',
    borderRadius: '6px',
    fontSize: '12.5px', fontFamily: 'inherit',
    color: 'var(--text-2)',
    cursor: 'pointer',
    textAlign: 'left' as const,
    textDecoration: 'none',
    transition: 'background 0.12s, color 0.12s',
  },
  itemCurrent: { color: 'var(--accent-text)' },
  itemIco: { width: '16px', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  itemLabel: { flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  itemSub: { color: 'var(--text-muted)', fontSize: '11px' },
  divider: { height: '1px', background: 'var(--border)', margin: '4px 6px' },
}
