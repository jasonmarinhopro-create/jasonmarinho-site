// Taux de change officiels de la Banque centrale européenne, pour les factures
// en dollars ou en livres. SERVER ONLY. Gratuit, sans clé.
import 'server-only'
import { enEuros, lireTaux } from './compta'

async function lire(url: string): Promise<string | null> {
  for (let essai = 0; essai < 2; essai++) {
    try {
      const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
      if (r.ok) return await r.text()
      if (r.status < 500) return null
    } catch { /* nouvel essai */ }
  }
  return null
}

/** Null si le taux n'est pas lisible : la facture reste « à compléter » et sera retentée */
export async function convertir(montant: number, devise: string, jour: string): Promise<number | null> {
  if (devise === 'EUR') return montant
  if (!/^[A-Z]{3}$/.test(devise) || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return null
  const debut = new Date(Date.parse(jour) - 9 * 86_400_000).toISOString().slice(0, 10)
  const sources = [
    `https://data-api.ecb.europa.eu/service/data/EXR/D.${devise}.EUR.SP00.A?startPeriod=${debut}&endPeriod=${jour}&format=csvdata`,
    'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml',
  ]
  for (const u of sources) {
    const t = await lire(u)
    const e = t ? enEuros(montant, lireTaux(t, devise), jour) : null
    if (e !== null) return e
  }
  console.warn('[ventes] taux de change illisible', devise)
  return null
}
