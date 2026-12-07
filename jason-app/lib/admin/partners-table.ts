// Tableau « Tes partenaires » de l'admin (07/12/2026, Jason : « moins
// d'information mais plus qualitative »). Croise les clics comptés sur le
// site (30 jours, table affiliate_clicks) et les ventes remontées par les
// réseaux (Affilae, PartnerStack, depuis le début) : une ligne par
// partenaire, un statut et une phrase de lecture. Pur et testé.

export type PartnerStatus = 'rapporte' | 'surveiller' | 'inactif' | 'non_suivi'

export interface PartnerRow {
  key: string
  name: string
  network: 'Affilae' | 'PartnerStack' | null
  clicks: number
  sales: number | null
  cents: number | null
  status: PartnerStatus
  verdict: string
}

/** Clé commune : « Shine Facture - Offre » et « shine-facture » donnent « shinefacture » */
export function partnerKey(name: string): string {
  return name.split(' - ')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

const pl = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`

function niceName(key: string): string {
  return key.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

export function buildPartnerRows(input: {
  clicks: Array<{ partner: string; count: number }>
  affilae: Array<{ name: string; status: string; conversions: number; commissionCents: number }> | null
  partnerstack: Array<{ name: string; rewards: number; commissionCents: number }> | null
}): PartnerRow[] {
  const clicks = new Map<string, { label: string; count: number }>()
  for (const c of input.clicks) {
    const k = partnerKey(c.partner)
    if (!k) continue
    const cur = clicks.get(k)
    if (cur) cur.count += c.count; else clicks.set(k, { label: c.partner, count: c.count })
  }
  const rows: PartnerRow[] = []
  const take = (k: string) => { const c = clicks.get(k); clicks.delete(k); return c?.count ?? 0 }

  for (const p of input.affilae ?? []) {
    if (p.status !== 'actif') continue
    const key = partnerKey(p.name)
    rows.push({ key: `af-${key}`, name: p.name.split(' - ')[0], network: 'Affilae', clicks: take(key), sales: p.conversions, cents: p.commissionCents, status: 'inactif', verdict: '' })
  }
  const ps = input.partnerstack ?? null
  if (ps) {
    const list = ps.length ? ps : [{ name: 'Brevo', rewards: 0, commissionCents: 0 }]
    for (const p of list) {
      const key = partnerKey(p.name)
      rows.push({ key: `ps-${key}`, name: p.name.split(' - ')[0], network: 'PartnerStack', clicks: take(key), sales: p.rewards, cents: p.commissionCents, status: 'inactif', verdict: '' })
    }
  }
  for (const [key, c] of clicks) {
    if (key === 'affilae') continue
    rows.push({ key: `site-${key}`, name: niceName(c.label), network: null, clicks: c.count, sales: null, cents: null, status: 'non_suivi', verdict: '' })
  }

  for (const r of rows) {
    if (r.network === null) {
      r.status = 'non_suivi'
      r.verdict = 'Clics comptés, ventes suivies ailleurs'
    } else if ((r.cents ?? 0) > 0 || (r.sales ?? 0) > 0) {
      r.status = 'rapporte'
      r.verdict = `${pl(r.sales ?? 0, 'vente')} : à garder en avant`
    } else if (r.clicks > 0) {
      r.status = 'surveiller'
      r.verdict = `${pl(r.clicks, 'clic')}, aucune vente encore`
    } else {
      r.status = 'inactif'
      r.verdict = 'Aucun clic en 30 jours : à mettre en avant ou à retirer'
    }
  }
  const order: Record<PartnerStatus, number> = { rapporte: 0, surveiller: 1, non_suivi: 2, inactif: 3 }
  return rows.sort((a, b) => order[a.status] - order[b.status] || (b.cents ?? 0) - (a.cents ?? 0) || b.clicks - a.clicks || a.name.localeCompare(b.name))
}
