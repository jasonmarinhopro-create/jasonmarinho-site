// Encarts de partenaires au bout d'une formation (25/12/2026) : un seul, et
// seulement quand la formation mène vraiment à ce choix.
import type { EncartProps } from '@/components/partenaires/Encart'
import { CONSEILS } from './besoins'

export interface EncartFin { titre: string; intro: string; source: { nom: string; href: string }; encart: EncartProps }

export const ENCARTS_FIN: Record<string, EncartFin> = {
  'fiscalite-statut-conciergerie-tourisme': {
    titre: 'Ton statut est choisi, et maintenant ?',
    intro: "En micro-entreprise, l'inscription est gratuite sur le",
    source: { nom: 'site officiel', href: 'https://formalites.entreprises.gouv.fr' },
    encart: {
      id: 'legalplace-statut', nom: CONSEILS.legalplace.nom, couleur: CONSEILS.legalplace.couleur, href: CONSEILS.legalplace.href,
      titre: 'En société : crée-la en ligne', texte: 'Statuts, annonce légale et dépôt du dossier. Réduction avec le code JASON15.', bouton: 'Commencer',
    },
  },
}
