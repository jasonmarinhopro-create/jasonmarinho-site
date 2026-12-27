// Petits outils partagés de la page Ventes
export const euro = (n: number, dec = 2) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/\u202f/g, '\u00a0')
export const pl = (n: number, un: string, des = `${un}s`) => `${n} ${n > 1 ? des : un}`
export const champ: React.CSSProperties = { width: '100%', border: 0, borderRadius: 14, background: 'var(--tile-bg)', color: 'var(--text)', font: 'inherit', fontSize: 16, padding: '12px 14px', minHeight: 48 }
export const lab: React.CSSProperties = { display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-2)' }
