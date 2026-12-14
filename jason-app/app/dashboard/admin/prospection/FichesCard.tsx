// Fiches non revendiquées (14/12/2026) : suivi dans Admin → Prospection.
// Nombres seulement. Import et préparation des e-mails : workflow « Prospection »
// (fiches_essai, fiches_importer, fiches_preparer). Cadre : docs/claude/fiches-non-revendiquees.md.
import type { EtatRevendication } from '@/lib/revendication/service'

const NOMS: Record<string, string> = { revendication_photographe: 'Photographes', revendication_menage: 'Ménage', revendication_depannage: 'Dépannage' }

export default function FichesCard({ etat }: { etat: EtatRevendication }) {
  const envoyes = etat.sequences.reduce((n, s) => n + s.envoyes, 0)
  const total = etat.visibles + etat.revendiquees + etat.retirees
  const taux = (n: number) => (total ? ` (${Math.round((n / total) * 100)} %)` : '')
  const chiffres: Array<[string, string]> = [
    ['Visibles', String(etat.visibles)],
    ['Revendiquées', `${etat.revendiquees}${taux(etat.revendiquees)}`],
    ['Retirées', `${etat.retirees}${taux(etat.retirees)}`],
    ['E-mails envoyés', String(envoyes)],
  ]
  return (
    <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', margin: 0 }}>Fiches à revendiquer</h2>
        <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
          {etat.par_ville.length ? etat.par_ville.map(v => `${v.ville} ${v.visibles}`).join(' · ') : 'Aucune fiche visible pour l’instant'}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))', gap: 10 }}>
        {chiffres.map(([k, v]) => (
          <div key={k} style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg)', minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: 24, color: 'var(--text)', lineHeight: 1.1 }}>{v}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-3)', marginTop: 4 }}>{k}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>
        {etat.sequences.length
          ? etat.sequences.map(s => `${NOMS[s.cle] ?? s.cle} : ${s.active ? 'active' : 'en pause'}, ${s.en_cours} en attente`).join(' · ')
          : 'Séquences de revendication pas encore installées (opération fiches_preparer du workflow Prospection).'}
        {etat.sans_siret > 0 && ` · ${etat.sans_siret} pro${etat.sans_siret > 1 ? 's' : ''} écarté${etat.sans_siret > 1 ? 's' : ''} par les contrôles (SIRET absent, entreprise fermée, diffusion partielle ou autre activité)`}
      </div>
    </section>
  )
}
