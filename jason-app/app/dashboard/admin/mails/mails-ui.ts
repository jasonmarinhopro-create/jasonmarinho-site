// Styles et petites aides de l'onglet Mails, partagés par la liste et la conversation.
import type { CSSProperties } from 'react'

export const STAGE: Record<string, string> = { a_trouver: 'E-mail à trouver', a_repondu: 'A répondu', interesse: 'Intéressé', contacte: 'Contacté', a_contacter: 'À contacter', inscrit: 'Inscrit', client: 'Client', pas_interesse: 'Pas intéressé', desinscrit: 'Désinscrit', invalide: 'Adresse invalide' }

export function quand(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const tz = { timeZone: 'Europe/Paris' } as const
  const jour = (x: Date) => x.toLocaleDateString('fr-FR', tz)
  const now = new Date()
  if (jour(d) === jour(now)) return d.toLocaleTimeString('fr-FR', { ...tz, hour: '2-digit', minute: '2-digit' })
  if (jour(d) === jour(new Date(now.getTime() - 86400_000))) return 'Hier'
  if (now.getTime() - d.getTime() < 6 * 86400_000) return d.toLocaleDateString('fr-FR', { ...tz, weekday: 'short' })
  return d.toLocaleDateString('fr-FR', { ...tz, day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })
}
export const initiales = (n: string | null, a: string | null) => ((n || a || '?').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('') || '?').toUpperCase()
export const pieceUrl = (acc: string, path: string, uid: number, i: number, voir: boolean) => `/api/admin/mails/piece?acc=${acc}&path=${encodeURIComponent(path)}&uid=${uid}&i=${i}${voir ? '&voir=1' : ''}`


export const CSS = `
/* Trois blocs bien séparés (Jason, 22/12/2026 : « j'arrive pas à voir la différence entre les blocs ») */
.mails-grid{display:grid;grid-template-columns:212px minmax(0,340px) minmax(0,1fr);gap:6px;height:calc(100dvh - 146px);min-height:520px}
.mails-col.jm-block{min-width:0;min-height:0;padding:0;overflow:hidden}
/* Pas de barre de défilement ni de trait vert (Jason, 22/12/2026) : on défile à la molette ou au doigt */
.mails-col,.mails-col *{scrollbar-width:none}
.mails-col::-webkit-scrollbar,.mails-col *::-webkit-scrollbar{display:none}
.mails-top.jm-block{padding:10px 12px 10px 20px}
.mails-menu>button:hover{background:var(--bg)!important}
.mails-col.mails-boxes{padding:10px;display:flex;flex-direction:column;gap:1px;overflow-y:auto}
.mails-col.mails-list{overflow-y:auto}
.mails-read{display:flex;flex-direction:column}
.mails-search{transition:background-color .15s}
.mails-search:focus-within{background:var(--panel-bg,#fff)!important}
.mails-row:hover{background:var(--bg)!important}
.mails-show-m{display:none}
.mails-show-t{display:none!important}
.mails-read textarea,.mails-read textarea:focus,.mails-read .mails-in:focus{outline:none!important;box-shadow:none!important;border-color:transparent!important}
@media (max-width:1180px) and (min-width:769px){
.mails-grid{grid-template-columns:200px minmax(0,1fr)}
.mails-grid[data-reader="1"] .mails-list{display:none}
.mails-grid[data-reader="0"] .mails-read{display:none}
.mails-show-t{display:inline-flex!important}
}
@media (max-width:768px){
.mails-grid{grid-template-columns:minmax(0,1fr);height:auto;min-height:0}
.mails-col.mails-boxes{padding:10px}
.mails-top.jm-block{padding:12px 14px}
.mails-top form{order:3;flex-basis:100%!important;max-width:none!important}
.mails-hide-m{display:none!important}
.mails-show-m{display:flex}
.mails-show-t{display:inline-flex!important}
.mails-grid[data-reader="1"] .mails-boxes,.mails-grid[data-reader="1"] .mails-list{display:none}
.mails-grid[data-reader="0"] .mails-read{display:none}
.mails-grid[data-reader="1"] .mails-read{height:calc(100dvh - 110px);min-height:480px}
.mails-wrap[data-reader="1"] .mails-top,.mails-wrap[data-reader="1"] .mails-bottom{display:none}
}
`

const chipBase: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }
const fBase: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 36, padding: '7px 10px', borderRadius: 10, border: '1px solid transparent', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', width: '100%', minWidth: 0 }
const tagBase: CSSProperties = { display: 'inline-flex', alignItems: 'center', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--line-soft)', whiteSpace: 'nowrap' }
const btnBase: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 15px', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', whiteSpace: 'nowrap' }

export const s: Record<string, CSSProperties> = {
  count: { fontSize: 11.5, fontWeight: 800, padding: '1px 8px', borderRadius: 999, background: 'var(--bg)', color: 'var(--text-3)', flexShrink: 0 },
  countOn: { fontSize: 11.5, fontWeight: 800, padding: '1px 8px', borderRadius: 999, background: 'var(--accent-text)', color: 'var(--bg)', flexShrink: 0 },
  head: { flexShrink: 0, padding: '14px 20px 12px', borderBottom: '1px solid var(--line-soft)' },
  flow: { position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 16px 16px', background: 'var(--bg)' },
  // Largeur de lecture : les lignes ne s'étirent pas sur un grand écran
  fil: { maxWidth: 940, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 8 },
  reponse: { border: '1.5px solid var(--accent-text)', borderRadius: 16, background: 'var(--panel-bg, #fff)', marginTop: 8, boxShadow: '0 8px 24px rgba(0,0,0,.10)' },
  repTete: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 10px 10px 16px' },
  menu: { position: 'absolute', right: 0, top: 'calc(100% + 4px)', zIndex: 5, minWidth: 220, padding: 6, borderRadius: 14, background: 'var(--floating-surface, var(--panel-bg))', border: '1px solid var(--floating-border, var(--line-soft))', boxShadow: '0 12px 32px rgba(0,0,0,.18)', display: 'flex', flexDirection: 'column', gap: 1 },
  menuItem: { display: 'flex', alignItems: 'center', gap: 9, minHeight: 36, padding: '7px 10px', borderRadius: 10, border: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, color: 'var(--text)', cursor: 'pointer', textAlign: 'left', textDecoration: 'none' },
  bubble: { border: '1px solid var(--line-soft)', borderRadius: 14, background: 'var(--panel-bg, #fff)', minWidth: 0 },
  bubbleMe: { borderLeft: '3px solid var(--accent-text)' },
  bubbleHead: { display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 14px', border: 'none', background: 'transparent', fontFamily: 'inherit', color: 'var(--text)', textAlign: 'left', cursor: 'pointer', minWidth: 0 },
  bubbleBody: { padding: '2px 14px 14px' },
  toast: { position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, margin: 0, maxWidth: 'calc(100vw - 32px)', padding: '12px 18px', background: 'var(--panel-bg, #fff)', border: '1px solid var(--accent-border)', boxShadow: '0 10px 30px rgba(0,0,0,.16)' },
  mini: { ...chipBase, padding: '3px 10px', fontSize: 11.5, gap: 4, background: 'transparent', color: 'var(--text-2)', border: '1px solid var(--line-soft)' },
  older: { alignSelf: 'center', ...chipBase, background: 'var(--panel-bg, #fff)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  foot: { flexShrink: 0, borderTop: '1px solid var(--line-soft)', padding: '12px 16px', background: 'var(--panel-bg, #fff)' },
  fakeInput: { flex: '1 1 150px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px', borderRadius: 999, border: '1px solid var(--accent-border)', background: 'var(--bg)', color: 'var(--text-3)', fontSize: 14, fontFamily: 'inherit', cursor: 'text', textAlign: 'left' },
  text: { whiteSpace: 'pre-wrap', fontSize: 15, lineHeight: 1.65, color: 'var(--text)', overflowWrap: 'anywhere' },
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 24, lineHeight: 1.15, color: 'var(--text)' },
  sub: { margin: 0, fontSize: 13.5, color: 'var(--text-2)' },
  top: { display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'space-between', alignItems: 'flex-start' },
  btn: { ...btnBase, border: '1px solid var(--accent-border)', background: 'var(--surface)', color: 'var(--accent-text)' },
  btnP: { ...btnBase, border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)' },
  sep: { height: 1, background: 'var(--line-soft)', margin: '12px 8px 4px' },
  listHead: { position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 16px', background: 'var(--panel-bg, #fff)', borderBottom: '1px solid var(--line-soft)' },
  emptyBox: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center', margin: 16, padding: '26px 18px', borderRadius: 14, border: '1px dashed var(--line-soft)', background: 'var(--bg)', fontSize: 13, color: 'var(--text-3)', lineHeight: 1.45 },
  skel: { display: 'flex', gap: 12, padding: '16px', boxShadow: 'inset 0 -1px 0 var(--line-soft)' },
  skelDot: { width: 36, height: 36, borderRadius: '50%', background: 'var(--bg)', flexShrink: 0 },
  skelBar: { display: 'block', height: 10, borderRadius: 6, background: 'var(--bg)' },
  search: { flex: '1 1 260px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, border: '1px solid var(--accent-border)', borderRadius: 12, padding: '8px 12px', background: 'var(--bg)' },
  searchIn: { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 14, fontFamily: 'inherit', color: 'var(--text)' },
  chip: { ...chipBase, background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--line-soft)' },
  chipOn: { ...chipBase, background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  chipSel: { ...chipBase, background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--line-soft)', fontSize: 12.5, maxWidth: 200 },
  iconBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', color: 'var(--text-3)', cursor: 'pointer', padding: 4, borderRadius: 8 },
  ttl: { fontSize: 10.5, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', color: 'var(--text-3)', margin: '10px 8px 6px' },
  f: fBase,
  fOn: { ...fBase, background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  fl: { display: 'flex', alignItems: 'center', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  dot: { width: 8, height: 8, borderRadius: '50%', display: 'inline-block', marginRight: 8, flexShrink: 0 },
  select: { padding: '7px 10px', borderRadius: 10, border: '1px solid var(--line-soft)', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, background: 'var(--bg)', color: 'var(--text-2)' },
  row: { display: 'flex', gap: 12, padding: '14px 16px', width: '100%', background: 'transparent', border: 'none', boxShadow: 'inset 0 -1px 0 var(--line-soft)', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--text)' },
  rowOn: { background: 'var(--accent-bg)', boxShadow: 'inset 0 -1px 0 var(--line-soft)' },
  av: { width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 800, fontSize: 13.5 },
  r1: { display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14 },
  r2: { display: 'block', fontSize: 13.5, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  time: { fontSize: 12, color: 'var(--text-3)', flexShrink: 0 },
  tg: tagBase,
  tgG: { ...tagBase, background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  errBox: { margin: 12, padding: '10px 12px', borderRadius: 12, background: 'rgba(179,65,46,.08)', color: '#8E3324', fontSize: 13 },
  okBox: { margin: '0 0 12px', padding: '10px 12px', borderRadius: 12, background: 'var(--accent-bg)', color: 'var(--accent-text)', fontSize: 13, fontWeight: 600 },
  att: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 },
  file: { display: 'flex', gap: 10, alignItems: 'center', border: '1px solid var(--line-soft)', borderRadius: 12, padding: '8px 10px', background: 'var(--panel-bg)', minWidth: 0, maxWidth: '100%' },
  fileIcon: { width: 40, height: 40, borderRadius: 8, background: 'var(--bg)', display: 'grid', placeItems: 'center', flexShrink: 0 },
  link: { border: 'none', background: 'transparent', color: 'var(--accent-text)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, padding: 0, textDecoration: 'none' },
  sel: { padding: '5px 10px', borderRadius: 10, background: 'var(--accent-bg)', color: 'var(--accent-text)', fontWeight: 700, fontSize: 13, border: '1px solid var(--accent-border)', fontFamily: 'inherit', maxWidth: '100%' },
  field: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderBottom: '1px solid var(--line-soft)' },
  fieldL: { fontSize: 13, color: 'var(--text-3)', width: 44, flexShrink: 0 },
  fieldIn: { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 14, fontFamily: 'inherit', color: 'var(--text)' },
  sig: { margin: '0 16px 12px', padding: '0 14px 12px', borderRadius: 12, background: '#fff', border: '1px solid var(--line-soft)' },
  ta: { display: 'block', width: '100%', border: 'none', outline: 'none', resize: 'none', overflow: 'hidden', padding: '14px 16px', fontSize: 15, lineHeight: 1.6, fontFamily: 'inherit', color: 'var(--text)', background: 'transparent', minHeight: 130 },
  cb: { position: 'sticky', bottom: -16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px 10px 16px', borderTop: '1px solid var(--line-soft)', background: 'var(--panel-bg, #fff)', borderRadius: '0 0 15px 15px' },
  cols2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 10 },
  cs: { fontSize: 13, color: 'var(--text-2)', margin: '4px 0 14px', lineHeight: 1.5 },
  small: { fontSize: 13, color: 'var(--text-3)', margin: '6px 0' },
  ql: { display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, marginBottom: 6 },
  bar: { height: 10, borderRadius: 999, background: 'var(--bg)', overflow: 'hidden', border: '1px solid var(--line-soft)' },
  tri: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '12px 0', borderTop: '1px solid var(--line-soft)' },
  keep: { fontSize: 12.5, color: 'var(--text-2)', padding: '10px 12px', borderRadius: 12, background: 'var(--accent-bg)', lineHeight: 1.5 },
}
