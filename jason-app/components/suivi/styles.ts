// Pages publiques des liens d'e-mail (réponse à la relance, avis, signalement, parrainage) : même carte que /demande/prise
import type React from 'react'
export const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', background: 'var(--bg)', fontFamily: 'var(--font-outfit), sans-serif' },
  card: { width: '100%', maxWidth: '520px', minWidth: 0, background: 'var(--surface)', border: '1px solid var(--accent-border)', borderRadius: '20px', padding: '32px 28px', display: 'flex', flexDirection: 'column', gap: '14px' },
  brand: { fontFamily: 'var(--font-fraunces), serif', fontSize: '18px', color: 'var(--text)' },
  title: { fontFamily: 'var(--font-fraunces), serif', fontSize: '26px', fontWeight: 400, color: 'var(--text)', margin: 0, lineHeight: 1.2, overflowWrap: 'anywhere' },
  text: { fontSize: '15px', color: 'var(--text-2)', lineHeight: 1.6, margin: 0, overflowWrap: 'anywhere' },
  small: { fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 },
  btn: { display: 'inline-block', textAlign: 'center', textDecoration: 'none', padding: '12px 20px', borderRadius: '12px', border: 'none', background: 'var(--accent-text)', color: 'var(--bg)', fontSize: '14px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' },
  btnOutline: { display: 'inline-block', textAlign: 'center', textDecoration: 'none', padding: '11px 18px', borderRadius: '12px', border: '1px solid var(--accent-text)', background: 'transparent', color: 'var(--accent-text)', fontSize: '14px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  link: { fontSize: '14px', fontWeight: 600, color: 'var(--accent-text)' },
  textarea: { width: '100%', minHeight: 110, padding: '12px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 15, fontFamily: 'inherit', lineHeight: 1.55, resize: 'vertical', boxSizing: 'border-box' },
  error: { padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(220,38,38,.3)', background: 'rgba(220,38,38,.06)', color: '#b42318', fontSize: 14, margin: 0 },
}
