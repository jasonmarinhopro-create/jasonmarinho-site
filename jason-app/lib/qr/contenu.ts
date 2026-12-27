// Ce que contient un QR code selon ce qu'il doit faire
export type QrType = 'wifi' | 'lien' | 'avis' | 'itineraire' | 'appel' | 'sms' | 'mail'
export interface QrChamps { ssid?: string; mdp?: string; ouvert?: boolean; wep?: boolean; url?: string; tel?: string; texte?: string; mail?: string; adresse?: string }

const proteger = (s: string) => s.replace(/[\\;,":]/g, c => `\\${c}`)
export const lienComplet = (u: string) => { const t = u.trim(); return !t || /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}` }

/** null tant qu'il manque quelque chose */
export function contenuQr(type: QrType, c: QrChamps): string | null {
  const tel = (c.tel ?? '').replace(/[^\d+]/g, '')
  switch (type) {
    case 'wifi': {
      if (!c.ssid?.trim()) return null
      if (c.ouvert) return `WIFI:T:nopass;S:${proteger(c.ssid)};;`
      return c.mdp ? `WIFI:T:${c.wep ? 'WEP' : 'WPA'};S:${proteger(c.ssid)};P:${proteger(c.mdp)};;` : null
    }
    case 'lien': case 'avis': { const u = lienComplet(c.url ?? ''); return /^https?:\/\/[^\s.]+\.[^\s]+/i.test(u) ? u : null }
    case 'itineraire': return c.adresse?.trim() ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.adresse.trim())}` : null
    case 'appel': return tel.length >= 3 ? `tel:${tel}` : null
    case 'sms': return tel.length >= 3 ? `sms:${tel}${c.texte?.trim() ? `?body=${encodeURIComponent(c.texte.trim())}` : ''}` : null
    case 'mail': return /^\S+@\S+\.\S+$/.test(c.mail?.trim() ?? '') ? `mailto:${c.mail!.trim()}` : null
  }
}
