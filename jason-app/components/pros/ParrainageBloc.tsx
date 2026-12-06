'use client'
// Bloc « Parrainage » de l'espace pro (06/12/2026) : lien à partager, filleuls
// et leur étape, barre de 5 cases, prochain paiement réduit.
import { useState } from 'react'
import { Gift, Copy, Check, LockSimple } from '@phosphor-icons/react/dist/ssr'
import type { EtatParrainage } from '@/lib/parrainage/serveur'
import { FILLEULS_MAX, ETAPES, texteBarre, euros } from '@/lib/parrainage/affichage'

const carte: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, fontFamily: 'var(--font-outfit), sans-serif' }
const titre: React.CSSProperties = { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 20, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }
const texte: React.CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text-2)' }
const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

export default function ParrainageBloc({ etat }: { etat: EtatParrainage }) {
  const [copie, setCopie] = useState(false)
  if (!etat.payant || !etat.lien) return (
    <section id="parrainage" style={carte}>
      <h2 style={titre}><Gift size={22} weight="duotone" color="var(--accent-text)" />Parrainage</h2>
      <p style={texte}><LockSimple size={14} style={{ verticalAlign: '-2px' }} /> Avec un abonnement Standard ou Fondateur, tu reçois un lien personnel : chaque pro qui s’abonne grâce à toi te fait gagner 20 % sur ton prochain renouvellement, jusqu’à une année offerte.</p>
    </section>
  )
  const n = Math.min(etat.nPeriode, FILLEULS_MAX)
  const copier = async () => {
    try { await navigator.clipboard.writeText(etat.lien!); setCopie(true); setTimeout(() => setCopie(false), 2000) } catch { /* presse-papiers refusé : le lien reste sélectionnable */ }
  }
  return (
    <section id="parrainage" style={carte}>
      <h2 style={titre}><Gift size={22} weight="duotone" color="var(--accent-text)" />Parrainage</h2>
      <p style={texte}>Partage ton lien aux pros que tu connais (photographes, équipes de ménage, artisans). Quand l’un d’eux prend un abonnement, ton prochain renouvellement baisse de 20 %. Lui gagne 20 % sur sa première année Standard.</p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', minWidth: 0 }}>
        <input readOnly value={etat.lien} aria-label="Ton lien de parrainage" onFocus={e => e.currentTarget.select()}
          style={{ flex: 1, minWidth: 0, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 13.5, fontFamily: 'inherit' }} />
        <button type="button" onClick={copier} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 14px', borderRadius: 10, border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
          {copie ? <><Check size={16} />Copié</> : <><Copy size={16} />Copier</>}
        </button>
      </div>

      <div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${FILLEULS_MAX}, minmax(0, 1fr))`, gap: 6 }} aria-hidden>
          {Array.from({ length: FILLEULS_MAX }, (_, i) => (
            <span key={i} style={{ height: 12, borderRadius: 6, border: i < n ? '1px solid var(--accent-text)' : '1px solid var(--border)', background: i < n ? 'var(--accent-text)' : 'transparent' }} />
          ))}
        </div>
        <p style={{ ...texte, marginTop: 8, fontWeight: 600, color: 'var(--text)' }}>{texteBarre(n)}</p>
        {etat.prochain && (
          <p style={{ ...texte, marginTop: 4 }}>
            Prochain paiement le {dateFr(etat.prochain.date)} : <strong>{euros(etat.prochain.montant)} €</strong>
            {etat.prochain.montant !== etat.prochain.normal ? <> au lieu de {euros(etat.prochain.normal)} €</> : null}
          </p>
        )}
        <p style={{ ...texte, fontSize: 12.5, marginTop: 4 }}>Le compteur repart à zéro après chaque renouvellement. Seuls les filleuls qui paient comptent.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Tes filleuls ({etat.filleuls.length})</h3>
        {etat.filleuls.length === 0 ? <p style={texte}>Personne pour l’instant. Ton lien est prêt à être partagé.</p> : etat.filleuls.map((f, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 12 }}>
            <span style={{ minWidth: 0, overflowWrap: 'anywhere', fontSize: 14, color: 'var(--text)' }}><strong>{f.nom}</strong> <span style={{ color: 'var(--text-muted)' }}>· {f.metier}</span></span>
            {f.etape === 'refuse' ? <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Ne compte pas</span> : (
              <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {ETAPES.map((e, k) => {
                  const atteinte = ETAPES.findIndex(x => x.cle === f.etape) >= k
                  return <span key={e.cle} style={{ fontSize: 11.5, padding: '3px 8px', borderRadius: 99, border: atteinte ? '1px solid var(--accent-text)' : '1px solid var(--border)', color: atteinte ? 'var(--accent-text)' : 'var(--text-muted)', fontWeight: atteinte ? 600 : 500 }}>{e.label}</span>
                })}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
