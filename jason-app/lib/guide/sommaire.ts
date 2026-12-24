// Sommaire du Guide (24/12/2026, maquette validée par Jason) : titres simples,
// rangés par activité, dans l'ordre qui remplit les colonnes sur ordinateur. Le contenu des fiches reste dans
// app/dashboard/guide/GuideCards.tsx ; sommaire.test.ts vérifie que tout y est.
export const SOMMAIRE: { titre: string; fiches: [id: string, titre: string][] }[] = [
  { titre: "Pour tous les hôtes", fiches: [
    ["commun-taxe-sejour", "Taxe de séjour : qui, combien, comment"],
    ["commun-fiche-police", "Fiche de police et registre"],
    ["commun-rgpd", "Les données de tes voyageurs"],
    ["commun-pricing", "Fixer tes prix selon la saison"],
    ["commun-channel-managers", "Relier plusieurs calendriers"],
    ["commun-avis", "Avis et réputation"],
    ["commun-litiges", "Dégâts, litiges et caution"],
  ] },
  { titre: "Chambres d'hôtes", fiches: [
    ["chambres-regles", "Les règles à connaître"],
    ["chambres-fiscalite", "Impôts des chambres d'hôtes"],
    ["chambres-plateformes", "Où te faire réserver"],
    ["chambres-haccp", "Hygiène du petit-déjeuner"],
    ["chambres-erp-pmr", "Accueil du public et accessibilité"],
  ] },
  { titre: "Gîtes et meublés", fiches: [
    ["gites-statut", "EI ou SASU ?"],
    ["gites-fiscalite", "Classement et impôts"],
    ["gites-obligations", "Ce que la loi impose"],
    ["gites-dpe", "DPE des meublés de tourisme"],
    ["gites-permis", "Permis de louer et changement d'usage"],
    ["gites-copropriete", "Copropriété et voisinage"],
    ["gites-rentabilite", "Calculer la rentabilité"],
  ] },
  { titre: "Conciergeries", fiches: [
    ["conciergerie-hoguet", "Loi Hoguet : es-tu concerné ?"],
    ["conciergerie-statut", "Statuts et TVA"],
    ["conciergerie-contrats", "Contrats et tarifs"],
    ["conciergerie-equipe", "Équipe ménage et Urssaf"],
    ["conciergerie-prospection", "Trouver ton premier mandat"],
    ["conciergerie-scaler", "Passer de 5 à 30 mandats"],
  ] },
  { titre: "Réservation directe", fiches: [
    ["direct-contrat", "Le contrat sans plateforme"],
    ["direct-assurance", "Ton assurance hors Airbnb"],
    ["direct-visibilite", "Te rendre visible sans Airbnb"],
    ["direct-seo-local", "Ta fiche Google"],
    ["direct-site-propre", "Ta page de réservation"],
    ["direct-paiement", "Encaisser sans risque"],
    ["direct-conversion", "Faire revenir en direct"],
    ["direct-fidelisation", "Fidéliser tes voyageurs"],
  ] },
]

export const QUESTIONS: [question: string, fiche: string][] = [
  ['Qui collecte la taxe de séjour ?', 'commun-taxe-sejour'],
  ['Ai-je le droit de louer ?', 'gites-permis'],
  ['Faut-il un contrat ?', 'direct-contrat'],
]
