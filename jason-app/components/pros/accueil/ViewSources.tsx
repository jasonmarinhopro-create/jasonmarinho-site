// « D'où ils viennent » sur l'Accueil pro (22/12/2026) : mêmes chiffres que la
// page Mes statistiques (30 jours). Chargé à part pour ne pas retarder la page.
import type { SupabaseClient } from '@supabase/supabase-js'
import { parisToday } from '@/lib/stripe/deposit-window'
import { loadProStats, type ProFicheRow } from '@/lib/visibility/pro-load'
import type { ProMetier } from '@/lib/visibility/pro-stats'

const LABEL: Record<string, string> = {
  interne: 'Annuaire Guidhôte', direct: 'Lien direct', google: 'Google', facebook: 'Facebook', instagram: 'Instagram',
  whatsapp: 'WhatsApp', qr: 'QR code', 'autre-reseau': 'Autres réseaux', 'e-mail': 'E-mail', ia: 'Assistants IA', 'autre-moteur': 'Autres moteurs', 'autre-site': 'Autres sites',
}

export function SourceBars({ sources }: { sources: Array<{ key: string; count: number }> }) {
  const top = [...sources].filter(x => x.count > 0).sort((a, b) => b.count - a.count).slice(0, 4)
  // Facebook toujours affiché, pour que le pro voie que ses publications comptent
  if (!top.some(x => x.key === 'facebook')) top.push({ key: 'facebook', count: 0 })
  const max = Math.max(1, ...top.map(x => x.count))
  return (
    <ul className="pa-src">
      {top.map(x => (
        <li key={x.key}>
          <span>{LABEL[x.key] ?? x.key}</span><b>{x.count}</b>
          <i><u style={{ width: `${(x.count / max) * 100}%` }} /></i>
        </li>
      ))}
    </ul>
  )
}

export default async function ViewSources({ metier, fiche, db }: { metier: ProMetier; fiche: ProFicheRow; db: SupabaseClient }) {
  let sources: Array<{ key: string; count: number }> | null = null
  try {
    sources = (await loadProStats({ metier, fiche, db, periodKey: '28j', today: parisToday(), isAdminPreview: false, isAdmin: false, googleTimeoutMs: 3_000, skipReport: true })).visits.sources
  } catch { sources = null }
  return sources ? <SourceBars sources={sources} /> : <p className="hh-note">Le détail est dans Mes statistiques.</p>
}
