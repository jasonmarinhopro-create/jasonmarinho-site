// Styles partagés de la règle « espacements et surfaces » (29/11/2026,
// variables dans app/globals.css, fin du fichier). Une page refaite les
// utilise tels quels pour que tous les blocs aient les mêmes marges.
import type { CSSProperties } from 'react'

/** Carte : posée sur le fond, bordure douce, jamais dans une autre carte */
export const card: CSSProperties = {
  background: 'var(--surface)', border: '1px solid var(--line-soft)', borderRadius: 'var(--card-radius)',
  padding: 'var(--card-pad)', minWidth: 0,
}
/** Titre de carte + lien à droite */
export const cardHead: CSSProperties = { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 4 }
export const cardTitle: CSSProperties = { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)', lineHeight: 1.3 }
export const cardLink: CSSProperties = { fontSize: 13, fontWeight: 600, color: 'var(--text-3)', textDecoration: 'none', whiteSpace: 'nowrap' }
/** Ligne de liste dans une carte : trait fin au-dessus, sauf la première (rowFirst) */
export const row: CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 12, padding: 'var(--row-pad) 0', borderTop: '1px solid var(--line-soft)',
  minWidth: 0, textDecoration: 'none', color: 'inherit', fontSize: 14,
}
export const rowFirst: CSSProperties = { ...row, borderTop: 'none' }
export const rowMain: CSSProperties = { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }
export const rowLabel: CSSProperties = { fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
export const rowSub: CSSProperties = { fontSize: 12.5, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
/** Mot d'action en couleur au bout d'une ligne (Confirmer, Relancer) */
export const rowAction: CSSProperties = { fontSize: 12.5, fontWeight: 700, color: 'var(--accent-text)', whiteSpace: 'nowrap', flexShrink: 0 }
/** Carte chiffre : un chiffre et quelques mots */
export const kpi: CSSProperties = { ...card, display: 'flex', flexDirection: 'column', gap: 2, textDecoration: 'none', color: 'inherit' }
export const kpiNum: CSSProperties = {
  fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 26, lineHeight: 1.1, color: 'var(--text)',
  fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
}
export const kpiLabel: CSSProperties = { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.35 }
/** Colonne de cartes */
export const stack: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 'var(--gap-block)', minWidth: 0 }
/** Petite barre de progression */
export const bar: CSSProperties = { position: 'relative', height: 5, borderRadius: 3, background: 'var(--bg-2)', overflow: 'hidden', marginTop: 8 }
