// Marque-pages de la page d'une formation (« Ce que tu sauras faire »,
// maquettes validées par Jason le 23/12/2026 : « là, on est vraiment dans le
// livre avec des marque-pages »). Six par formation : la leçon où il mène, un
// titre très court, une phrase tirée du « En bref » de cette leçon et une scène.
// Règles (vérifiées par le test à côté) : titre de 17 caractères au plus (il
// s'écrit dans la hauteur sur téléphone), jamais deux fois la même scène dans
// une formation, la leçon existe. Le titre et la durée affichés viennent de la
// leçon elle-même. Scènes : SVG constants écrits à la main, viewBox 100 × 172,
// dessin entre 40 et 140, jamais de donnée d'utilisateur.

export interface MarquePage { lecon: number; titre: string; phrase: string; scene: SceneKey }

/** Une couleur de papier par position : ciel, collines, sol, encre du titre. */
interface Papier { ciel: string; loin: string; pres: string; sol: string; encre: string; fonce: string; moyen: string; clair: string; or: string }
export const PAPIERS: Papier[] = [
  { ciel: '#F3EBD8', loin: '#CFE0D4', pres: '#2E7A66', sol: '#0A5A4A', encre: '#FFFFFF', fonce: '#0A5A4A', moyen: '#2E7A66', clair: '#FFFDF6', or: '#FFD56B' },
  { ciel: '#CFE0D4', loin: '#9CC3AE', pres: '#5E9C87', sol: '#2E7A66', encre: '#FFFFFF', fonce: '#0A5A4A', moyen: '#2E7A66', clair: '#F3EBD8', or: '#FFD56B' },
  { ciel: '#FFD56B', loin: '#EDBE55', pres: '#2E7A66', sol: '#0A3B32', encre: '#FFFFFF', fonce: '#0A5A4A', moyen: '#2E7A66', clair: '#F3EBD8', or: '#CFE0D4' },
  { ciel: '#0A3B32', loin: '#0A5A4A', pres: '#2E7A66', sol: '#9CC3AE', encre: '#0B2A22', fonce: '#2E7A66', moyen: '#9CC3AE', clair: '#F3EBD8', or: '#F6DFA0' },
  { ciel: '#F6DFA0', loin: '#9CC3AE', pres: '#2E7A66', sol: '#00261F', encre: '#FFFFFF', fonce: '#0A5A4A', moyen: '#2E7A66', clair: '#FFFDF6', or: '#D9A63A' },
  { ciel: '#2E7A66', loin: '#1F6654', pres: '#0A5A4A', sol: '#F3EBD8', encre: '#0B2A22', fonce: '#00261F', moyen: '#9CC3AE', clair: '#F3EBD8', or: '#FFD56B' },
]

const p = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`
const c = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
const r = (x: number, y: number, w: number, h: number, f: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`
const l = (d: string, s: string, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const maison = (x: number, y: number, w: number, h: number, mur: string, toit: string, porte: string) => r(x, y, w, h, mur) + p(`M${x - 3} ${y + 0.5}L${x + w / 2} ${y - w * 0.55}L${x + w + 3} ${y + 0.5}Z`, toit) + p(`M${x + w / 2 - 3.2} ${y + h}v-8a3.2 3.2 0 0 1 6.4 0v8Z`, porte)
const etoiles = (f: string) => [[24, 48], [82, 48], [18, 82], [36, 34], [86, 96], [30, 104]].map(([x, y], i) => c(x, y, i % 2 ? 1.3 : 1.9, f)).join('')

// Chaque scène dessine son objet ; les collines et le sol sont ajoutés autour.
const SCENES = {
  colline: (k: Papier) => c(62, 64, 23, k.or) + maison(20, 105, 15, 16, k.clair, '#00261F', k.or),
  maisons: (k: Papier) => c(24, 50, 10, k.clair) + maison(11, 108, 20, 38, k.clair, k.fonce, k.moyen) + maison(39, 94, 22, 52, k.or, '#00261F', k.fonce) + r(44, 102, 4, 6, k.fonce, 1) + r(52, 102, 4, 6, k.fonce, 1) + maison(69, 105, 20, 41, k.clair, k.fonce, k.moyen),
  arbre: (k: Papier) => p('M47.5 150V96H52.5V150Z', k.sol) + c(50, 78, 31, k.fonce) + c(38, 86, 20, k.moyen) + c(63, 88, 18, '#9CC3AE') + c(54, 64, 15, '#CFE0D4') + [[36, 72], [62, 58], [70, 82], [46, 94], [28, 90], [56, 78]].map(([x, y]) => c(x, y, 2.6, k.clair)).join(''),
  lune: (k: Papier) => p('M58 40A22 22 0 1 0 76 76A18 18 0 1 1 58 40Z', k.clair === '#F3EBD8' && k.or === '#F6DFA0' ? k.or : k.clair) + etoiles(k.clair) + maison(56, 114, 17, 20, k.clair, '#00261F', k.or),
  panneau: (k: Papier) => r(47.8, 40, 4.5, 112, '#00261F', 2) + p('M30 48H70L79 56.5L70 65H30Z', k.fonce) + p('M70 71H32L23 79L32 87H70Z', k.clair) + p('M34 93H68L76 100.5L68 108H34Z', k.or === '#D9A63A' ? k.moyen : k.or),
  plante: (k: Papier) => l('M50 150C48 120 50 90 52 56', k.clair === k.sol ? k.clair : k.fonce, 2.6) + p('M50 132C30 132 20 120 19 108C36 106 48 116 50 132Z', '#9CC3AE') + p('M50 118C52 102 64 94 80 95C80 110 68 119 50 118Z', k.clair) + p('M50 98C34 97 26 87 26 76C40 75 50 84 50 98Z', k.clair) + p('M51 84C54 70 64 64 77 66C76 78 66 86 51 84Z', '#9CC3AE') + c(52, 50, 10.5, k.or) + c(52, 50, 5, k.clair),
  cle: (k: Papier) => `<g transform="rotate(28 50 84)">${r(46, 74, 8, 52, k.or, 3)}${r(54, 106, 13, 6, k.or, 1.5)}${r(54, 117, 10, 6, k.or, 1.5)}<path fill-rule="evenodd" d="M50 36a21 21 0 1 0 .01 0ZM50 48a9 9 0 1 1 -.01 0Z" fill="${k.or}"/></g>`,
  valise: (k: Papier) => l('M38 78V62a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6V78', k.fonce === k.ciel ? k.clair : k.fonce, 5) + r(18, 76, 64, 54, k.clair, 7) + r(30, 76, 7, 54, k.or) + r(63, 76, 7, 54, k.or) + r(44, 97, 12, 8, k.fonce, 2),
  lettre: (k: Papier) => r(17, 66, 66, 48, k.clair, 5) + p('M17 71a5 5 0 0 1 5-5H78a5 5 0 0 1 5 5L50 97Z', k.or) + c(50, 95, 6.5, k.fonce),
  bulles: (k: Papier) => p('M20 50H66a9 9 0 0 1 9 9V77a9 9 0 0 1-9 9H38L26 97V86H20a9 9 0 0 1-9-9V59a9 9 0 0 1 9-9Z', k.clair) + p('M44 92H80a9 9 0 0 1 9 9V115a9 9 0 0 1-9 9H76V134L65 124H44a9 9 0 0 1-9-9V101a9 9 0 0 1 9-9Z', k.or) + c(30, 68, 3, k.fonce) + c(43, 68, 3, k.fonce) + c(56, 68, 3, k.fonce),
  balance: (k: Papier) => r(48, 46, 4, 92, k.fonce, 2) + r(20, 56, 60, 4, k.fonce, 2) + l('M24 58L13 88M24 58L35 88M76 58L65 88M76 58L87 88', k.fonce, 1.6) + p('M10 87H38A14 14 0 0 1 10 87Z', k.or) + p('M62 87H90A14 14 0 0 1 62 87Z', k.clair) + c(50, 46, 6, k.or),
  photo: (k: Papier) => r(35, 60, 30, 14, k.clair, 4) + r(15, 68, 70, 50, k.clair, 7) + r(15, 82, 70, 9, k.moyen) + c(50, 93, 19, k.fonce) + c(50, 93, 12, k.or) + c(50, 93, 5, '#00261F') + c(76, 75.5, 2.8, k.or),
  calendrier: (k: Papier) => r(19, 58, 62, 66, k.clair, 6) + p('M19 74V64a6 6 0 0 1 6-6H75a6 6 0 0 1 6 6V74Z', k.fonce) + r(32, 50, 5, 15, k.or, 2.5) + r(63, 50, 5, 15, k.or, 2.5) + [0, 1, 2].map(i => [0, 1, 2, 3].map(j => r(27 + j * 12.4, 81 + i * 13, 8.6, 8.6, i === 1 && j === 2 ? k.or : '#9CC3AE', 1.8)).join('')).join(''),
  dossier: (k: Papier) => `<g transform="rotate(-7 50 92)">${r(24, 52, 50, 70, k.moyen, 4)}</g>` + p('M27 54H61L75 68V126H27Z', k.clair) + p('M61 54L75 68H61Z', k.or) + r(35, 78, 31, 4, '#9CC3AE', 2) + r(35, 88, 31, 4, '#9CC3AE', 2) + r(35, 98, 21, 4, '#9CC3AE', 2),
  bouclier: (k: Papier) => p('M50 44L80 55V84C80 106 66 120 50 128C34 120 20 106 20 84V55Z', k.clair) + p('M50 52L73 60.5V84C73 102 62 113 50 119.5Z', k.or) + p('M50 52L27 60.5V84C27 102 38 113 50 119.5Z', k.moyen),
  etoile: (k: Papier) => p('M50 42L59.4 66.1L85.2 67.6L65.2 83.9L71.8 109L50 95L28.200 109L34.800 83.900L14.800 67.600L40.600 66.100Z', k.or) + c(22, 48, 3, k.clair) + c(81, 50, 2.2, k.clair) + c(84, 112, 3, k.clair),
  sonnette: (k: Papier) => c(50, 66, 6, k.clair) + p('M20 108A30 34 0 0 1 80 108Z', k.or) + p('M28 108A22 27 0 0 1 45 83C37 90 35 99 35 108Z', k.clair) + r(14, 110, 72, 8, k.clair, 4),
  loupe: (k: Papier) => `<g transform="rotate(-42 50 84)">${r(45, 108, 10, 34, k.or, 5)}</g>` + c(46, 78, 28, k.fonce === k.sol ? k.clair : k.fonce) + c(46, 78, 21, k.clair === k.ciel ? k.or : k.clair) + maison(37, 80, 18, 14, k.moyen, '#00261F', k.or),
  lit: (k: Papier) => r(14, 72, 72, 34, k.fonce, 8) + r(22, 86, 25, 15, k.clair, 5) + r(53, 86, 25, 15, k.clair, 5) + p('M12 104a7 7 0 0 1 7-7H81a7 7 0 0 1 7 7V128H12Z', k.or) + r(12, 113, 76, 5, k.clair) + r(16, 128, 5, 10, k.fonce) + r(79, 128, 5, 10, k.fonce),
  lampe: (k: Papier) => p('M34 48H66L80 86H20Z', k.or) + r(48, 86, 4, 48, k.fonce) + p('M34 140a16 8 0 0 1 32 0Z', k.fonce) + p('M42 48H52L50 86H32Z', k.clair),
  tasse: (k: Papier) => l('M38 66C32 58 44 54 38 45M54 66C48 58 60 54 54 45', k.clair, 3) + l('M70 86h6a9 9 0 0 1 0 19h-6', k.or, 5) + p('M22 76H72V100a18 18 0 0 1-18 18H40a18 18 0 0 1-18-18Z', k.or) + r(16, 122, 62, 6, k.clair, 3),
  porte: (k: Papier) => p('M22 142V78a28 28 0 0 1 56 0V142Z', k.fonce) + p('M29 142V79a21 21 0 0 1 42 0V142Z', k.or) + p('M29 142V79a21 21 0 0 1 9-17L54 74V148Z', k.clair) + c(48.5, 108, 2.2, k.fonce),
  epingle: (k: Papier) => p('M50 128C50 128 23 98 23 72a27 27 0 0 1 54 0C77 98 50 128 50 128Z', k.or) + c(50, 71, 17, k.clair) + maison(43, 71, 14, 12, k.moyen, '#00261F', k.or),
  barres: (k: Papier) => r(17, 112, 15, 40, '#9CC3AE', 2) + r(36, 94, 15, 58, k.clair, 2) + r(55, 76, 15, 76, k.or, 2) + r(74, 56, 15, 96, k.fonce, 2) + c(26, 58, 8, k.clair),
  pieces: (k: Papier) => [0, 1, 2, 3, 4].map(i => r(16, 122 - i * 9, 32, 8, i % 2 ? k.clair : k.or, 4)).join('') + [0, 1, 2].map(i => r(53, 122 - i * 9, 32, 8, i % 2 ? k.or : k.clair, 4)).join('') + c(69, 74, 14, k.or) + c(69, 74, 9, k.clair),
  telephone: (k: Papier) => r(28, 44, 44, 86, k.sol === k.ciel ? k.clair : '#00261F', 8) + r(32, 52, 36, 66, k.clair, 3) + maison(41, 78, 18, 17, k.moyen, k.fonce, k.or) + r(37, 104, 26, 7, k.or, 3.5) + c(50, 124, 2.4, k.clair),
  coeur: (k: Papier) => p('M50 118C22 98 16 84 16 70A17.5 17.5 0 0 1 50 63A17.5 17.5 0 0 1 84 70C84 84 78 98 50 118Z', k.or) + p('M30 60a10 10 0 0 0-7 12C24 78 28 84 33 89C29 78 28 68 30 60Z', k.clair),
  horloge: (k: Papier) => c(50, 82, 35, k.fonce === k.ciel ? k.moyen : k.fonce) + c(50, 82, 28, k.clair) + l('M50 82V63M50 82L63 90', '#00261F', 4) + c(50, 82, 3.6, k.or),
  drapeau: (k: Papier) => r(27, 44, 4.5, 104, k.clair === k.ciel ? k.fonce : k.clair, 2) + p('M31 48C44 41 56 57 78 49V83C56 91 44 75 31 82Z', k.or) + c(29.2, 43, 4, k.or),
  mairie: (k: Papier) => p('M14 74L50 48L86 74Z', k.or) + r(16, 75, 68, 6, k.clair) + [21, 37, 54, 70].map(x => r(x, 82, 9, 40, k.clair)).join('') + r(13, 122, 74, 7, k.or) + r(9, 129, 82, 8, k.clair),
  parapluie: (k: Papier) => l('M50 82V126a8 8 0 0 0 16 0', k.fonce === k.ciel ? k.clair : k.fonce, 4) + p('M14 86A36 36 0 0 1 86 86C80 79 68 79 62 86C58 79 42 79 38 86C32 79 20 79 14 86Z', k.or) + p('M38 86C38 68 43 56 50 50C57 56 62 68 62 86C58 79 42 79 38 86Z', k.clair),
  etiquette: (k: Papier) => `<g transform="rotate(-24 50 86)"><path fill-rule="evenodd" d="M12 64H66L88 86L66 108H12ZM68 81a5 5 0 1 0 .01 0Z" fill="${k.or}"/>${r(22, 76, 28, 5, k.clair, 2.5)}${r(22, 89, 19, 5, k.clair, 2.5)}</g>`,
  livre: (k: Papier) => p('M50 66C40 56 24 56 13 61V116C24 111 40 111 50 121Z', k.clair) + p('M50 66C60 56 76 56 87 61V116C76 111 60 111 50 121Z', k.or) + r(21, 74, 20, 4, '#9CC3AE', 2) + r(21, 84, 20, 4, '#9CC3AE', 2) + r(21, 94, 14, 4, '#9CC3AE', 2),
  cercles: (k: Papier) => c(38, 72, 24, k.clair) + c(62, 72, 24, k.or) + c(50, 95, 24, '#9CC3AE') + c(50, 80, 9, '#00261F'),
  canape: (k: Papier) => c(76, 52, 12, k.or) + r(20, 82, 60, 32, k.moyen === k.ciel ? k.clair : k.moyen, 9) + r(11, 98, 16, 32, k.or, 7) + r(73, 98, 16, 32, k.or, 7) + r(27, 106, 46, 22, k.clair, 4) + r(18, 130, 4, 9, '#00261F') + r(78, 130, 4, 9, '#00261F'),
  signature: (k: Papier) => r(20, 52, 52, 72, k.clair, 4) + r(28, 62, 34, 4, '#9CC3AE', 2) + r(28, 72, 34, 4, '#9CC3AE', 2) + l('M29 104C35 92 39 96 38 104S46 100 50 98', k.fonce === k.clair ? '#00261F' : k.fonce, 2.6) + `<g transform="rotate(38 72 84)">${r(68, 52, 9, 44, k.or, 2)}${p('M68 96H77L72.500 107Z', '#00261F')}</g>`,
} satisfies Record<string, (k: Papier) => string>

export type SceneKey = keyof typeof SCENES
export const SCENE_KEYS = Object.keys(SCENES) as SceneKey[]

/** Dessin complet d'un marque-page : ciel, collines, objet, sol. */
export function sceneSvg(key: SceneKey, position: number): string {
  const k = PAPIERS[position % PAPIERS.length]
  return r(0, 0, 100, 172, k.ciel)
    + p('M-5 112C14 92 34 94 52 106S86 116 105 96V180H-5Z', k.loin)
    + p('M-5 134C24 116 60 122 105 130V180H-5Z', k.pres)
    + SCENES[key](k)
    + p('M-5 150C26 138 66 140 105 150V180H-5Z', k.sol)
}

type Ligne = [number, string, string, SceneKey]
const L = (...a: Ligne[]): MarquePage[] => a.map(([lecon, titre, phrase, scene]) => ({ lecon, titre, phrase, scene }))

export const MARQUE_PAGES: Record<string, MarquePage[]> = {
  'mettre-le-bon-prix-lcd': L(
    [1, 'Ton prix minimum', 'Sous ce prix, chaque nuit louée te coûte de l’argent.', 'colline'],
    [2, 'Ton prix de base', 'Le prix d’une nuit ordinaire, en comparant 5 logements semblables au tien.', 'maisons'],
    [11, 'Ton calendrier', 'Basse saison, week-end, été, événement\u00a0: à chaque période son prix.', 'arbre'],
    [12, 'Tes remises', 'Un séjour de 7 nuits ne te coûte qu’un seul ménage.', 'lune'],
    [21, 'Chaque site', 'Airbnb, Booking et le direct n’ont pas les mêmes frais.', 'panneau'],
    [43, 'Tes revenus', 'Un chiffre à regarder chaque mois\u00a0: ton revenu par nuit disponible.', 'plante'],
  ),
  'google-my-business-lcd': L(
    [1, 'La bonne fiche', 'Une fiche Google est réservée aux activités qui accueillent leurs clients.', 'panneau'],
    [3, 'Créer ta fiche', 'Prépare ton adresse exacte et ton téléphone\u00a0: Google vérifie souvent par vidéo.', 'epingle'],
    [6, 'Ta description', 'Seuls les 250 premiers caractères se voient d’emblée.', 'livre'],
    [7, 'Tes photos', 'Des photos réelles, ajoutées régulièrement\u00a0: logement, extérieur, quartier.', 'photo'],
    [8, 'Tes avis Google', 'Un lien direct suffit, pour les voyageurs venus en direct.', 'etoile'],
    [11, 'En direct', 'Il te faut une page où réserver, puis des endroits qui y mènent.', 'loupe'],
  ),
  'annonce-directe': L(
    [2, 'Ce que tu gagnes', 'En direct, tu ne paies que les frais de paiement, autour de 1,5 % par carte européenne.', 'pieces'],
    [3, 'Ton avantage', 'Une remise de 5 à 10 % suffit souvent à déclencher la décision.', 'etiquette'],
    [6, 'Ta page', 'Le prix et les disponibilités se voient sans faire défiler.', 'telephone'],
    [8, 'Être trouvé', 'Trois types de pages\u00a0: la principale, les quartiers, les saisons.', 'loupe'],
    [11, 'Rassurer', 'Avis, identité claire et règles d’annulation\u00a0: c’est ce qui rassure le plus.', 'bouclier'],
    [13, 'Faire revenir', 'Une liste d’anciens voyageurs vaut plus qu’une grande audience.', 'coeur'],
  ),
  'tarification-dynamique': L(
    [1, 'Un prix qui suit', 'Un prix fixe est trop bas quand la demande est forte, trop haut quand elle est faible.', 'barres'],
    [2, 'Ton plancher', 'Le prix sous lequel tu ne loues jamais.', 'colline'],
    [12, 'Régler ton outil', 'D’abord le prix minimum et le prix de base, puis les saisons.', 'horloge'],
    [21, 'Séjour minimum', 'Il se règle par période, pas une fois pour toute l’année.', 'lune'],
    [22, 'Jours de fête', 'Majore ton prix dès que tu connais la date.', 'drapeau'],
    [31, 'Ton suivi', 'Quinze minutes par mois suffisent.', 'calendrier'],
  ),
  'securiser-reservations-eviter-mauvais-voyageurs': L(
    [1, 'Les signaux', 'Pose toujours la même question\u00a0: le motif du séjour.', 'loupe'],
    [11, 'Vérifier', 'Tu peux voir une pièce d’identité, pas en garder une copie sans nécessité.', 'dossier'],
    [12, 'La caution', 'Présente-la comme une protection normale, pas comme de la méfiance.', 'cle'],
    [21, 'AirCover', 'Sans photos avant et après le séjour, pas d’indemnisation.', 'parapluie'],
    [31, 'Un incident', 'Pour du bruit\u00a0: un message tout de suite, le règlement, puis 30 minutes de délai.', 'bulles'],
    [33, 'Ton système', 'Prévenir, surveiller, réparer\u00a0: la prévention fait le plus gros.', 'bouclier'],
  ),
  'reseaux-sociaux-lcd': L(
    [2, 'Ta page', 'La bio dit qui tu es, où, et comment réserver.', 'telephone'],
    [11, 'Quoi publier', 'Ambiance, quartier, témoignages, coulisses, offres.', 'photo'],
    [12, 'Ton rythme', 'Une publication par semaine pendant un an vaut mieux qu’un sprint.', 'calendrier'],
    [13, 'Être découvert', 'Indique toujours le lieu sur tes publications.', 'epingle'],
    [21, 'Ton lien', 'Le lien de ta bio est le seul lien cliquable permanent.', 'panneau'],
    [31, 'En 30 minutes', 'Création le lundi, échanges le mercredi, stories le vendredi.', 'horloge'],
  ),
  'optimiser-annonce-airbnb': L(
    [1, 'Le tri Airbnb', 'Airbnb cherche l’annonce que ce voyageur a le plus de chances de réserver.', 'loupe'],
    [11, 'Ta couverture', 'Le voyageur décide de cliquer en moins de 2 secondes.', 'photo'],
    [12, 'Tes photos', 'Vise 20 à 30 photos, rangées comme une visite.', 'porte'],
    [21, 'Ton titre', 'Type de logement, atout fort, lieu précis.', 'etiquette'],
    [31, 'Ta description', 'Commence par ce que le voyageur va vivre, pas par la surface.', 'livre'],
    [41, 'Coup de Cœur', 'Propreté et précision de l’annonce sont les notes à soigner d’abord.', 'coeur'],
  ),
  'livret-accueil-digital': L(
    [2, 'Le plan', 'Trois temps qui suivent ton voyageur\u00a0: arrivée, séjour, départ.', 'livre'],
    [12, 'L’essentiel', 'Accès, Wi-Fi, stationnement, chauffage\u00a0: tout ce qu’il cherche en arrivant.', 'cle'],
    [13, 'Tes adresses', 'Une quinzaine d’adresses bien choisies suffit.', 'epingle'],
    [21, 'Le partager', 'La veille, le jour J, dans le logement et avant le départ.', 'telephone'],
    [22, 'Le livre d’or', 'Il capte l’enthousiasme pendant le séjour.', 'coeur'],
    [31, 'Le tenir à jour', 'Chaque question reçue montre ce qui manque au livret.', 'calendrier'],
  ),
  'lcd-basse-saison': L(
    [1, 'Tes mois creux', 'Regarde tes propres chiffres avant de changer quoi que ce soit.', 'barres'],
    [2, 'Qui voyage', 'Le télétravailleur est souvent le plus rentable\u00a0: il reste longtemps.', 'valise'],
    [11, 'Ton prix d’hiver', 'Baisse ton prix, mais jamais sous ton prix minimum.', 'etiquette'],
    [13, 'Au mois', 'Un séjour de 28 nuits remplit un mois avec un seul ménage.', 'lune'],
    [22, 'Tes partenaires', 'Entreprises, cliniques, écoles\u00a0: va chercher les voyageurs où ils sont.', 'mairie'],
    [32, 'Ton plan', 'Huit semaines, de l’analyse aux partenariats.', 'drapeau'],
  ),
  'gerer-lcd-automatisation': L(
    [1, 'Ton temps', 'Dix minutes suffisent pour voir où passent tes heures.', 'horloge'],
    [2, 'Tes outils', 'Choisis selon ton nombre de logements, sans les empiler.', 'telephone'],
    [11, 'Tes messages', 'Sept messages couvrent tout le séjour.', 'lettre'],
    [21, 'L’accès', 'Boîte à clés, serrure à code ou serrure connectée.', 'cle'],
    [22, 'Le ménage', 'Partage ton calendrier pour que l’équipe voie les départs.', 'calendrier'],
    [32, 'Ta semaine', 'Deux à trois heures par semaine suffisent avec un bon système.', 'tasse'],
  ),
  'fiscalite-reglementation-lcd-france-2026': L(
    [1, 'La loi Le Meur', 'Enregistrement, pouvoirs des maires, fiscalité, DPE\u00a0: ses quatre piliers.', 'mairie'],
    [2, 'Ton numéro', '13 caractères, à afficher sur toutes tes annonces.', 'etiquette'],
    [12, 'Le micro-BIC', 'Non classé\u00a0: abattement de 30 %, jusqu’à 15 000 € de recettes.', 'pieces'],
    [13, 'Le réel', 'Avec un crédit ou beaucoup de charges, il est souvent plus avantageux.', 'balance'],
    [21, 'Le DPE', 'Les logements déjà loués ont jusqu’au 1er janvier 2034 pour atteindre la classe D.', 'maisons'],
    [31, 'Taxe de séjour', 'En direct, c’est à toi de la collecter et de la reverser.', 'valise'],
  ),
  'ecrire-avis-repondre-voyageurs': L(
    [2, 'Plus d’avis', 'Le meilleur moment pour demander\u00a0: le lendemain du départ.', 'etoile'],
    [11, 'Un avis utile', 'Contexte, comportement précis, recommandation.', 'livre'],
    [12, 'Un avis négatif', 'Reste factuel, et relis-toi avant de publier.', 'balance'],
    [22, 'Bien répondre', 'Remercier, reconnaître, expliquer, conclure.', 'bulles'],
    [23, 'Contester', 'Un avis ne se retire pas seulement parce qu’il est négatif.', 'bouclier'],
    [31, 'Progresser', 'Tes 20 derniers avis te disent quoi corriger en premier.', 'plante'],
  ),
  'decorer-amenager-logement-lcd': L(
    [11, 'Tes couleurs', 'Une base claire, et la couleur dans les textiles.', 'cercles'],
    [12, 'Tes textiles', 'C’est ce que tes voyageurs touchent en premier.', 'coeur'],
    [21, 'La chambre', 'Lit confortable, obscurité, prises près du lit.', 'lit'],
    [22, 'Le salon', 'Confortable et bien éclairé, avec une cuisine vraiment équipée.', 'canape'],
    [31, 'L’effet waouh', 'Un élément local est ton avantage unique.', 'tasse'],
    [32, 'Ton budget', 'D’abord la literie, la lumière et la cuisine.', 'lampe'],
  ),
  'creer-conciergerie-lcd': L(
    [1, 'Le métier', 'Tu gères le logement d’un propriétaire contre une commission.', 'sonnette'],
    [11, 'Ton statut', 'La micro-entreprise permet de tester avant de voir plus grand.', 'dossier'],
    [12, 'La carte G', 'Obligatoire si tu encaisses les loyers pour le propriétaire.', 'mairie'],
    [22, 'Tes tarifs', 'Commission, forfait mensuel, ou un mélange des deux.', 'pieces'],
    [31, 'Tes 1ers clients', 'Vise les propriétaires qui gèrent seuls des logements bien notés.', 'maisons'],
    [51, 'Tes outils', 'N’achète pas d’outils trop tôt.', 'telephone'],
  ),
  'fiscalite-statut-conciergerie-tourisme': L(
    [1, 'BIC ou BNC', 'Une conciergerie de tourisme relève des BIC.', 'mairie'],
    [2, 'La TVA', 'Sous le seuil de franchise, tu ne factures pas de TVA.', 'dossier'],
    [12, 'Ton statut', 'EI au réel, EURL ou SASU\u00a0: ce que chacun change.', 'panneau'],
    [21, 'Tes cotisations', 'En EI ou en EURL, compte autour de 40 à 45 % de ta rémunération.', 'pieces'],
    [22, 'IS ou IR', 'Le choix dépend de tes autres revenus et de ce que tu laisses dans la société.', 'balance'],
    [31, 'Tes charges', 'Au réel, elles se déduisent\u00a0: garde tous tes justificatifs.', 'valise'],
  ),
  'maitriser-booking-com-algorithme-genius': L(
    [3, 'Ta fiche', 'Ne coche que ce qui est vraiment dans le logement.', 'dossier'],
    [5, 'Genius', 'C’est toi qui paies la remise\u00a0: calcule ce qu’il te reste.', 'etoile'],
    [6, 'Le classement', 'Il change à chaque recherche\u00a0: pas de recette fixe.', 'cercles'],
    [8, 'Annulation', 'Ce qui compte, c’est le temps qu’il te reste pour relouer.', 'horloge'],
    [11, 'Des faits', 'Une distance, une taille, un nombre\u00a0: jamais un adjectif.', 'bulles'],
    [12, 'Tout relier', 'Relie les calendriers dans les deux sens, puis teste.', 'calendrier'],
  ),
  'photographie-lcd-smartphone': L(
    [2, 'La couverture', 'Une seule photo fait le clic.', 'photo'],
    [31, 'Préparer', 'Une trentaine de minutes par pièce change le résultat.', 'canape'],
    [42, 'La lumière', 'Chaque pièce a sa meilleure heure.', 'colline'],
    [44, 'Les angles', 'Prends du recul et garde les verticales droites.', 'porte'],
    [61, 'La retouche', 'Une app gratuite et cinq réglages suffisent.', 'telephone'],
    [62, 'Le bon ordre', 'Les 5 premières photos font l’essentiel.', 'livre'],
  ),
  'gerer-incidents-litiges-lcd': L(
    [1, 'Le contrat', 'Il fixe tes règles et ce que le voyageur reconnaît.', 'signature'],
    [2, 'La caution', 'Une empreinte bancaire bloque le montant sans le prélever.', 'cle'],
    [21, 'Les alertes', 'Réagis tôt, avant que la situation devienne irrécupérable.', 'sonnette'],
    [22, 'Le voisin', 'Remercie-le, puis contacte ton voyageur calmement.', 'maisons'],
    [31, 'Tes preuves', 'Photographie le logement avant chaque arrivée.', 'photo'],
    [52, 'L’avis injuste', 'Attends au moins 24 heures avant de répondre.', 'bulles'],
  ),
  'annonce-360': L(
    [1, 'Tes canaux', 'Un canal principal, et les autres qui complètent.', 'panneau'],
    [4, 'Tester', 'Un changement, deux semaines, un seul chiffre à regarder.', 'barres'],
    [5, 'Convaincre', 'Aide un voyageur qui hésite, sans fausse urgence ni faux avis.', 'coeur'],
    [8, 'Cité par l’IA', 'Réponds à des questions précises avec des faits.', 'bulles'],
    [10, 'Vidéo et 3D', 'Une vidéo de 30 secondes filmée au téléphone peut suffire.', 'telephone'],
    [14, 'Ton rendez-vous', '30 minutes par mois\u00a0: chiffres, tests, avis, actions.', 'calendrier'],
  ),
  'audit-annonce': L(
    [2, 'La note sur 100', 'Huit catégories, pesées selon leur effet sur les réservations.', 'balance'],
    [3, 'Les photos', 'La couverture doit rester lisible en tout petit.', 'photo'],
    [5, 'Le classement', 'Compare le prix à 3 à 5 concurrents directs.', 'barres'],
    [7, 'Le confort', 'Un équipement coché mais absent déçoit le voyageur.', 'lampe'],
    [9, 'Le rapport', 'Il tient sur une page\u00a0: score, points forts, points faibles, actions.', 'dossier'],
    [12, 'Le présenter', 'Commence par les points forts, puis les priorités.', 'bulles'],
  ),
  'declarer-lmnp-seul-decla-fr': L(
    [2, 'Ton régime', 'Celui qui laisse le moins de bénéfice imposable dans ta situation.', 'balance'],
    [3, 'La revente', 'Les amortissements déduits comptent dans la plus-value\u00a0: penses-y avant.', 'maisons'],
    [11, 'Ton SIRET', 'L’immatriculation est gratuite, sur le Guichet unique.', 'etiquette'],
    [12, 'Passer au réel', 'L’option se fait dans les délais, pour l’année visée.', 'panneau'],
    [23, 'Ta liasse', 'Sept étapes guidées, avec tes documents prêts avant.', 'dossier'],
    [31, 'Tes dates', 'Trois échéances à ne pas confondre.', 'calendrier'],
  ),
  'louer-en-direct-securise': L(
    [21, 'À qui tu loues', 'Tu peux demander à voir la pièce d’identité, pas en garder une copie.', 'loupe'],
    [22, 'Les arnaques', 'L’argent n’est reçu que lorsqu’il est sur ton compte.', 'bouclier'],
    [31, 'Ton contrat', 'Un contrat écrit est obligatoire, même pour une nuit.', 'signature'],
    [32, 'Loyer et caution', 'La carte est réellement reçue\u00a0; un virement peut être falsifié.', 'pieces'],
    [41, 'Ton assurance', 'Préviens ton assureur par écrit de la location courte durée.', 'parapluie'],
    [51, 'Taxe de séjour', 'En direct, c’est toi qui l’annonces, la collectes et la reverses.', 'valise'],
  ),
}

/** Marque-pages d'une formation dont la leçon existe encore (le contenu peut changer en base). */
export function marquePagesDe(slug: string, lecons: number[]): MarquePage[] {
  return (MARQUE_PAGES[slug] ?? []).filter(m => lecons.includes(m.lecon))
}
