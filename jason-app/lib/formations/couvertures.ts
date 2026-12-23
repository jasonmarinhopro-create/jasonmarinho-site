// Couvertures « papier découpé » des livres de l'espace Formations (maquettes
// validées par Jason le 22/12/2026 : « j'adore le papier découpé »).
// Une formation = un livre : titre court, ce qu'on sait faire à la fin (tiré de
// ses objectifs), fond, encre du titre et scène dessinée en formes simples
// (viewBox 300 × 400, titre dans le quart haut : garder cette zone calme).
// Nouvelle formation : ajouter une entrée ici (vérifié par le test à côté) ;
// sans entrée, une couverture de secours (collines) s'affiche.
// SVG constants écrits à la main : jamais de donnée d'utilisateur ici.
export interface Couverture { titre: string; resultat: string; fond: string; encre: string; scene: string }

export const COUVERTURES: Record<string, Couverture> = {
  'mettre-le-bon-prix-lcd': {
    titre: "Mettre le bon prix", resultat: "Fixer tes prix de l’année", fond: '#F3EBD8', encre: '#0B2A22',
    scene: `<circle cx="205" cy="205" r="58" fill="#FFD56B"/><path d="M-10 262C60 216 120 216 170 262S260 294.2 320 243.6V410H-10Z" fill="#9CC3AE"/><path d="M-10 300C60 334 120 334 170 300S260 276.2 320 313.6V410H-10Z" fill="#2E7A66"/><path d="M-10 338C60 300 120 300 170 338S260 364.6 320 322.8V410H-10Z" fill="#0A5A4A"/><path d="M-10 372C60 394 120 394 170 372S260 356.6 320 380.8V410H-10Z" fill="#00261F"/>`,
  },
  'fiscalite-reglementation-lcd-france-2026': {
    titre: "Fiscalité et règles", resultat: "Choisir ton régime et déclarer", fond: '#CFE0D4', encre: '#0B2A22',
    scene: `<circle cx="82" cy="226" r="44" fill="#F3EBD8"/><rect x="0" y="330" width="75" height="80" fill="#FFD56B"/><rect x="75" y="285" width="75" height="125" fill="#2E7A66"/><rect x="150" y="235" width="75" height="175" fill="#0A5A4A"/><rect x="225" y="180" width="75" height="230" fill="#00261F"/>`,
  },
  'optimiser-annonce-airbnb': {
    titre: "Optimiser ton annonce", resultat: "Corriger ton annonce Airbnb", fond: '#0A5A4A', encre: '#fff',
    scene: `<rect x="38" y="150" width="224" height="260" fill="#F3EBD8"/><path d="M62 258V200a24 24 0 0 1 48 0V258Z" fill="#0A5A4A"/><path d="M126 258V200a24 24 0 0 1 48 0V258Z" fill="#FFD56B"/><path d="M190 258V200a24 24 0 0 1 48 0V258Z" fill="#0A5A4A"/><path d="M62 412V316a24 24 0 0 1 48 0V412Z" fill="#2E7A66"/><path d="M126 412V316a24 24 0 0 1 48 0V412Z" fill="#00261F"/><path d="M190 412V316a24 24 0 0 1 48 0V412Z" fill="#2E7A66"/>`,
  },
  'gerer-lcd-automatisation': {
    titre: "Automatiser tes messages", resultat: "Faire partir tes messages seuls", fond: '#FFD56B', encre: '#2B2100',
    scene: `<circle cx="150" cy="400" r="226" fill="#00261F"/><circle cx="150" cy="400" r="190" fill="#0A5A4A"/><circle cx="150" cy="400" r="154" fill="#2E7A66"/><circle cx="150" cy="400" r="118" fill="#9CC3AE"/><circle cx="150" cy="400" r="82" fill="#F3EBD8"/><circle cx="150" cy="400" r="46" fill="#FFD56B"/>`,
  },
  'livret-accueil-digital': {
    titre: "Ton livret d’accueil", resultat: "Créer ton livret d’accueil", fond: '#00261F', encre: '#fff',
    scene: `<rect x="0" y="345" width="300" height="65" fill="#0A5A4A"/><path d="M84 346V216a66 66 0 0 1 132 0V346Z" fill="#2E7A66"/><path d="M100 346V218a50 50 0 0 1 100 0V346Z" fill="#FFD56B"/><path d="M100 346H200L262 410H38Z" fill="#F6DFA0"/><path d="M100 346V218a50 50 0 0 1 10 -30L142 214V374Z" fill="#F3EBD8"/>`,
  },
  'photographie-lcd-smartphone': {
    titre: "Tes photos au smartphone", resultat: "Refaire tes photos toi-même", fond: '#E4C98A', encre: '#2B2100',
    scene: `<rect x="0" y="338" width="300" height="72" fill="#0A5A4A"/><g fill="#FBF3DC"><path d="M96 168L168 146V220L96 242Z"/><path d="M178 143L250 121V195L178 217Z"/><path d="M96 252L168 230V304L96 326Z"/><path d="M178 227L250 205V279L178 301Z"/></g><path d="M38 338C38 300 52 296 52 274H78C78 296 92 300 92 338Z" fill="#00261F"/>`,
  },
  'lcd-basse-saison': {
    titre: "Remplir en basse saison", resultat: "Écrire ton plan d’hiver", fond: '#0A3B32', encre: '#fff',
    scene: `<circle cx="222" cy="178" r="30" fill="#F3EBD8"/><path d="M-10 272C60 232 120 232 170 272S260 300 320 256V410H-10Z" fill="#2E7A66"/><path d="M-10 312C60 342 120 342 170 312S260 291 320 324V410H-10Z" fill="#CFE0D4"/><path d="M92 318V276L122 250L152 276V318Z" fill="#00261F"/><rect x="113" y="284" width="18" height="20" fill="#FFD56B"/><path d="M-10 346C60 326 120 326 170 346S260 360 320 338V410H-10Z" fill="#F7F4EA"/>`,
  },
  'ecrire-avis-repondre-voyageurs': {
    titre: "Avis et réponses", resultat: "Répondre à tous tes avis", fond: '#F6DFA0', encre: '#2B2100',
    scene: `<circle cx="150" cy="262" r="96" fill="#0A5A4A"/><rect x="0" y="250" width="300" height="5" fill="#F6DFA0"/><rect x="0" y="276" width="300" height="8" fill="#F6DFA0"/><rect x="0" y="298" width="300" height="11" fill="#F6DFA0"/><rect x="0" y="316" width="300" height="14" fill="#F6DFA0"/><rect x="0" y="330" width="300" height="17" fill="#F6DFA0"/><rect x="0" y="346" width="300" height="64" fill="#00261F"/>`,
  },
  'tarification-dynamique': {
    titre: "Tarification dynamique", resultat: "Régler un outil de prix", fond: '#00261F', encre: '#fff',
    scene: `<rect x="38" y="164" width="50" height="48" rx="8" fill="#0A5A4A" /><rect x="96" y="164" width="50" height="48" rx="8" fill="#2E7A66" /><rect x="154" y="164" width="50" height="48" rx="8" fill="#2E7A66" /><rect x="212" y="164" width="50" height="48" rx="8" fill="#9CC3AE" /><rect x="38" y="220" width="50" height="48" rx="8" fill="#2E7A66" /><rect x="96" y="220" width="50" height="48" rx="8" fill="#0A5A4A" /><rect x="154" y="220" width="50" height="48" rx="8" fill="#9CC3AE" /><rect x="212" y="220" width="50" height="48" rx="8" fill="#FFD56B" /><rect x="38" y="276" width="50" height="48" rx="8" fill="#0A5A4A" /><rect x="96" y="276" width="50" height="48" rx="8" fill="#2E7A66" /><rect x="154" y="276" width="50" height="48" rx="8" fill="#FFD56B" /><rect x="212" y="276" width="50" height="48" rx="8" fill="#FFD56B" /><rect x="38" y="332" width="50" height="48" rx="8" fill="#0A5A4A" /><rect x="96" y="332" width="50" height="48" rx="8" fill="#0A5A4A" /><rect x="154" y="332" width="50" height="48" rx="8" fill="#2E7A66" /><rect x="212" y="332" width="50" height="48" rx="8" fill="#9CC3AE" />`,
  },
  'annonce-directe': {
    titre: "Annonce Directe", resultat: "Recevoir des réservations sans commission", fond: '#CFE0D4', encre: '#0B2A22',
    scene: `<path d="M-10 236C60 206 120 206 170 236S260 257 320 224V410H-10Z" fill="#9CC3AE"/><path d="M-10 276C60 310 120 310 170 276S260 252.2 320 289.6V410H-10Z" fill="#2E7A66"/><path d="M176 262C120 280 236 300 170 326C96 354 40 372 60 410H200C190 380 262 352 238 318C222 294 172 286 190 262Z" fill="#FFD56B"/><path d="M160 262V222L188 196L216 222V262Z" fill="#00261F"/><rect x="180" y="232" width="16" height="30" rx="0" fill="#FFD56B" />`,
  },
  'google-my-business-lcd': {
    titre: "Ta fiche Google", resultat: "Être trouvé sur Google", fond: '#F3EBD8', encre: '#0B2A22',
    scene: `<path d="M0 214L120 170L150 260L0 310Z" fill="#9CC3AE"/><path d="M134 164L300 104V206L164 256Z" fill="#CFE0D4"/><path d="M0 324L154 274L196 410H0Z" fill="#2E7A66"/><path d="M168 270L300 222V410H212Z" fill="#9CC3AE"/><path d="M150 352C150 352 90 282 90 236a60 60 0 0 1 120 0C210 282 150 352 150 352Z" fill="#0A5A4A"/><circle cx="150" cy="236" r="24" fill="#FFD56B"/>`,
  },
  'reseaux-sociaux-lcd': {
    titre: "Réseaux sociaux", resultat: "Savoir quoi publier", fond: '#9CC3AE', encre: '#0B2A22',
    scene: `<path d="M150 352L118 300H182Z" fill="#00261F"/><circle cx="150" cy="226" r="84" fill="#FFD56B"/><path d="M150 142C108 160 108 292 150 310C192 292 192 160 150 142Z" fill="#0A5A4A"/><path d="M150 142C134 160 134 292 150 310C166 292 166 160 150 142Z" fill="#F3EBD8"/><rect x="128" y="334" width="44" height="32" rx="6" fill="#0A5A4A" /><circle cx="38" cy="374" r="54" fill="#F3EBD8"/><circle cx="104" cy="398" r="46" fill="#F3EBD8"/><circle cx="262" cy="384" r="60" fill="#F3EBD8"/>`,
  },
  'maitriser-booking-com-algorithme-genius': {
    titre: "Maîtriser Booking.com", resultat: "Bien régler ta fiche Booking", fond: '#E4C98A', encre: '#2B2100',
    scene: `<path d="M112 200V164a12 12 0 0 1 12 -12H176a12 12 0 0 1 12 12V200" fill="none" stroke="#00261F" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><rect x="52" y="192" width="196" height="170" rx="18" fill="#0A5A4A" /><rect x="84" y="192" width="22" height="170" rx="0" fill="#FFD56B" /><rect x="194" y="192" width="22" height="170" rx="0" fill="#FFD56B" /><rect x="128" y="254" width="44" height="30" rx="6" fill="#F3EBD8" />`,
  },
  'annonce-360': {
    titre: "Annonce 360°", resultat: "Piloter toutes tes annonces ensemble", fond: '#0A3B32', encre: '#fff',
    scene: `<circle cx="150" cy="268" r="118" fill="#0A5A4A"/><circle cx="150" cy="268" r="86" fill="#2E7A66"/><circle cx="150" cy="268" r="54" fill="#9CC3AE"/><circle cx="150" cy="268" r="28" fill="#FFD56B"/><circle cx="58" cy="196" r="15" fill="#F3EBD8"/><circle cx="234" cy="286" r="12" fill="#FFD56B"/><circle cx="118" cy="312" r="9" fill="#00261F"/>`,
  },
  'audit-annonce': {
    titre: "Auditer une annonce", resultat: "Noter une annonce sur 100", fond: '#F6DFA0', encre: '#2B2100',
    scene: `<rect x="-10" y="262" width="140" height="150" rx="0" fill="#9CC3AE" /><rect x="196" y="226" width="120" height="190" rx="0" fill="#2E7A66" /><path d="M196 288L256 348L238 366L178 306Z" fill="#00261F"/><circle cx="146" cy="238" r="78" fill="#00261F"/><circle cx="146" cy="238" r="62" fill="#F3EBD8"/><path d="M112 272V228L146 198L180 228V272Z" fill="#0A5A4A"/><path d="M134 272V248a12 12 0 0 1 24 0V272Z" fill="#FFD56B"/>`,
  },
  'decorer-amenager-logement-lcd': {
    titre: "Décorer et aménager", resultat: "Choisir quoi changer, pièce par pièce", fond: '#0A5A4A', encre: '#fff',
    scene: `<path d="M206 238L252 350H122L168 238Z" fill="#2E7A66"/><rect x="184" y="130" width="5" height="64" rx="0" fill="#F3EBD8" /><path d="M144 238a43 46 0 0 1 86 0Z" fill="#FFD56B"/><rect x="0" y="350" width="300" height="60" fill="#00261F"/><rect x="58" y="262" width="96" height="64" rx="20" fill="#F3EBD8" /><rect x="44" y="294" width="124" height="42" rx="14" fill="#E4C98A" /><rect x="58" y="334" width="8" height="28" rx="0" fill="#F3EBD8" /><rect x="146" y="334" width="8" height="28" rx="0" fill="#F3EBD8" />`,
  },
  'securiser-reservations-eviter-mauvais-voyageurs': {
    titre: "Sécuriser tes réservations", resultat: "Vérifier tes voyageurs", fond: '#CFE0D4', encre: '#0B2A22',
    scene: `<path d="M62 412V230a88 88 0 0 1 176 0V412Z" fill="#2E7A66"/><path d="M80 412V232a70 70 0 0 1 140 0V412Z" fill="#0A5A4A"/><circle cx="150" cy="268" r="30" fill="#FFD56B"/><path d="M138 280H162L174 350H126Z" fill="#FFD56B"/>`,
  },
  'gerer-incidents-litiges-lcd': {
    titre: "Incidents et litiges", resultat: "Savoir quoi faire en cas de dégâts", fond: '#2E7A66', encre: '#fff',
    scene: `<rect x="44" y="150" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 44 150)"/><rect x="96" y="132" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 96 132)"/><rect x="218" y="128" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 218 128)"/><rect x="262" y="160" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 262 160)"/><rect x="30" y="232" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 30 232)"/><rect x="272" y="240" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 272 240)"/><rect x="60" y="330" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 60 330)"/><rect x="240" y="330" width="5" height="28" rx="2.5" fill="#CFE0D4" transform="rotate(14 240 330)"/><path d="M150 250V352a18 18 0 0 0 36 0" fill="none" stroke="#00261F" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M46 268a104 104 0 0 1 208 0C238 250 214 250 202 268C188 250 164 250 150 268C136 250 112 250 98 268C86 250 62 250 46 268Z" fill="#FFD56B"/><path d="M98 268C100 214 126 176 150 164C174 176 200 214 202 268C188 250 164 250 150 268C136 250 112 250 98 268Z" fill="#F3EBD8"/>`,
  },
  'louer-en-direct-securise': {
    titre: "Louer en direct", resultat: "Louer sans plateforme, en sécurité", fond: '#FFD56B', encre: '#2B2100',
    scene: `<circle cx="150" cy="196" r="42" fill="#F3EBD8"/><path d="M-10 270C60 230 120 230 170 270S260 298 320 254V410H-10Z" fill="#9CC3AE"/><path d="M-10 296C60 326 120 326 170 296S260 275 320 308V410H-10Z" fill="#2E7A66"/><path d="M-10 262C70 232 230 232 310 262V410H282V346a54 54 0 0 0 -108 0V410H126V346a54 54 0 0 0 -108 0V410H-10Z" fill="#00261F"/><path d="M-10 388C60 378 120 378 170 388S260 395 320 384V410H-10Z" fill="#CFE0D4"/>`,
  },
  'fiscalite-statut-conciergerie-tourisme': {
    titre: "Statut d’une conciergerie", resultat: "Choisir le statut de ta conciergerie", fond: '#0A3B32', encre: '#fff',
    scene: `<path d="M34 222L150 152L266 222Z" fill="#FFD56B"/><rect x="44" y="222" width="212" height="18" fill="#F3EBD8"/><rect x="60" y="240" width="30" height="108" fill="#CFE0D4"/><rect x="106" y="240" width="30" height="108" fill="#9CC3AE"/><rect x="152" y="240" width="30" height="108" fill="#CFE0D4"/><rect x="198" y="240" width="30" height="108" fill="#9CC3AE"/><rect x="36" y="348" width="228" height="20" fill="#F3EBD8"/><rect x="18" y="368" width="264" height="42" fill="#E4C98A"/>`,
  },
  'declarer-lmnp-seul-decla-fr': {
    titre: "Déclarer ta LMNP", resultat: "Remplir ta déclaration au réel", fond: '#F3EBD8', encre: '#0B2A22',
    scene: `<g transform="rotate(-9 150 280)"><rect x="66" y="170" width="160" height="212" rx="6" fill="#2E7A66" /></g><g transform="rotate(5 150 280)"><rect x="72" y="166" width="160" height="212" rx="6" fill="#9CC3AE" /></g><g><path d="M78 162H198L230 194V376H78Z" fill="#0A5A4A"/><path d="M198 162V194H230Z" fill="#CFE0D4"/><rect x="98" y="216" width="84" height="8" rx="4" fill="#CFE0D4" /><rect x="98" y="238" width="104" height="8" rx="4" fill="#CFE0D4" /><rect x="98" y="260" width="64" height="8" rx="4" fill="#CFE0D4" /></g><circle cx="190" cy="326" r="34" fill="#FFD56B"/><path d="M175 327L186 338L206 316" fill="none" stroke="#0A5A4A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'creer-conciergerie-lcd': {
    titre: "Créer ta conciergerie", resultat: "Trouver tes premiers propriétaires", fond: '#00261F', encre: '#fff',
    scene: `<rect x="0" y="334" width="300" height="76" fill="#0A5A4A"/><rect x="52" y="316" width="196" height="20" rx="10" fill="#F3EBD8" /><path d="M66 316a84 88 0 0 1 168 0Z" fill="#FFD56B"/><path d="M84 316a66 70 0 0 1 50 -66C112 272 106 294 106 316Z" fill="#F6DFA0"/><rect x="143" y="208" width="14" height="22" rx="4" fill="#F3EBD8" /><circle cx="150" cy="204" r="14" fill="#F3EBD8"/>`,
  },
}

const SECOURS: Array<[string, string, string[]]> = [
  ['#CFE0D4', '#0B2A22', ['#9CC3AE', '#4F947E', '#0A5A4A']],
  ['#F6DFA0', '#2B2100', ['#EDBE55', '#2E7A66', '#004C3F']],
  ['#EFE6D2', '#0B2A22', ['#D9C79C', '#7FB09A', '#0A5A4A']],
]

/** Couverture d'une formation, ou des collines si elle n'a pas encore son dessin. */
export function couvertureDe(slug: string, titre = ''): Couverture {
  const c = COUVERTURES[slug]
  if (c) return c
  let h = 0
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) % 9973
  const [fond, encre, [a, b, d]] = SECOURS[h % SECOURS.length]
  const colline = (y: number, k: number, f: string) => `<path d="M-10 ${y}C60 ${y - k} 120 ${y - k} 170 ${y}S260 ${y + k * 0.7} 320 ${y - k * 0.4}V410H-10Z" fill="${f}"/>`
  return {
    titre: titre.length > 42 ? `${titre.slice(0, 40).trimEnd()}…` : titre,
    resultat: '', fond, encre,
    scene: `<circle cx="${90 + (h % 120)}" cy="215" r="34" fill="#FFD56B"/>${colline(270, 34, a)}${colline(310, 26, b)}${colline(350, 18, d)}`,
  }
}
