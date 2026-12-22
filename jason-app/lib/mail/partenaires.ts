// Partenaires reconnus à leur nom de domaine, pour « Sites partenaires » de
// l'onglet Mails (22/12/2026). Pur, testé : partenaires.test.ts.
export const PARTENAIRES: Record<string, string> = {
  'indy.fr': 'Indy', 'affilae.com': 'Affilae', 'partnerstack.com': 'PartnerStack', 'qonto.com': 'Qonto', 'shine.fr': 'Shine',
  'lodgify.com': 'Lodgify', 'hospitable.com': 'Hospitable', 'legalplace.fr': 'LegalPlace', 'tiime.fr': 'Tiime',
  'jedeclaremonmeuble.com': 'JD2M', 'airdna.co': 'AirDNA', 'brevo.com': 'Brevo', 'driing.co': 'Driing',
}

const nettoie = (d: string) => d.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')

export function partenaireDe(email: string, cibles: Array<{ nom: string; domaine: string }> = []): string | null {
  const dom = email.toLowerCase().split('@')[1]
  if (!dom) return null
  const est = (d: string) => !!d && (dom === d || dom.endsWith(`.${d}`))
  const fixe = Object.keys(PARTENAIRES).find(est)
  if (fixe) return PARTENAIRES[fixe]
  return cibles.find(c => est(nettoie(c.domaine ?? '')))?.nom ?? null
}
