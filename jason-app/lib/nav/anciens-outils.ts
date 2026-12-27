// Anciennes adresses des outils (avant le 26/12/2026) vers les nouvelles. Elles
// restent citées par les formations, le blog, les e-mails et les favoris. Le
// « # » n'arrive jamais au serveur : la redirection se fait dans le navigateur.
const O = '/dashboard/outils'
const VERS: Record<string, Record<string, string>> = {
  simulateurs: { fiscal: `${O}/impots`, statut: `${O}/impots#statut`, tva: `${O}/impots#tva`, taxe: `${O}/taxe-de-sejour`, rentabilite: '/dashboard/investir' },
  calculateurs: { 'mes-prix': `${O}/prix`, revenus: `${O}/ville`, prix: `${O}/ville`, mesvilles: `${O}/ville` },
  'outils-impression': { affiche: `${O}/affiche`, qr: `${O}/affiche#qr` },
}
const DEFAUT: Record<string, string> = { simulateurs: O, calculateurs: `${O}/prix`, 'outils-impression': `${O}/affiche` }

export function nouvelleAdresse(page: string, recherche: string, ancre: string): string {
  const q = new URLSearchParams(recherche), voulu = ancre.replace(/^#/, '') || q.get('tab') || ''
  q.delete('tab')
  const [chemin, a] = (VERS[page]?.[voulu] ?? DEFAUT[page] ?? O).split('#'), reste = q.toString()
  return `${chemin}${reste ? `?${reste}` : ''}${a ? `#${a}` : ''}`
}
