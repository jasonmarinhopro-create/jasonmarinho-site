// Écriture des nombres dans les Outils (fichier à part : lu aussi côté serveur)
export { eur, cent } from '@/lib/investor/formats'
export const cts = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`
export const pc = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}\u00a0%`
/** Montant écrit par l'hôte (espaces et virgule compris) ; 0 si illisible */
export const lire = (v: string) => { const n = Number(v.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0 }
export const ecrire = (n: number) => n ? n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : ''
export const INITIALES = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

