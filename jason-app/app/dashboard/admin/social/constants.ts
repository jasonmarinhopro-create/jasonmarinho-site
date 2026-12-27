import {
  FacebookLogo, InstagramLogo, PinterestLogo, LinkedinLogo, XLogo, ThreadsLogo, YoutubeLogo,
} from '@phosphor-icons/react/dist/ssr'

// Couleurs de la marque, pas celles des plateformes (pas de bleu Facebook ni
// LinkedIn : demande de Jason, sept. 2026). Facebook en vert, Instagram en rose.
export const PLATFORM_META: Record<string, { label: string; Icon: React.ElementType; color: string }> = {
  facebook:  { label: 'Facebook',  Icon: FacebookLogo,  color: 'var(--accent-text)' },
  instagram: { label: 'Instagram', Icon: InstagramLogo, color: '#B83A7C' },
  pinterest: { label: 'Pinterest', Icon: PinterestLogo, color: '#C2344A' },
  x:         { label: 'X',         Icon: XLogo,         color: 'var(--text)' },
  linkedin:  { label: 'LinkedIn',  Icon: LinkedinLogo,  color: '#6E5446' },
  threads:   { label: 'Threads',   Icon: ThreadsLogo,   color: '#0E1A14' },
  youtube:   { label: 'YouTube',   Icon: YoutubeLogo,   color: '#B3261E' },
}

// Pages publiques de Jason (27/12/2026, « je peux cliquer pour voir la page ») :
// raccourcis en haut de l'accueil et nom du compte dans chaque espace.
export const PAGES: Record<string, string> = {
  facebook: 'https://www.facebook.com/jasonmarinholcd',
  instagram: 'https://www.instagram.com/guidhote/',
  threads: 'https://www.threads.com/@guidhote',
  linkedin: 'https://www.linkedin.com/company/86240472',
  youtube: 'https://www.youtube.com/@guidhote',
  pinterest: 'https://www.pinterest.fr/guidhote/',
}

// Statuts d'une cible, en clair
export const TARGET_STATUS_LABEL: Record<string, string> = {
  pending: 'En attente', publishing: 'En cours', published: 'Publié', failed: 'Échec',
}
export const IMPLEMENTED_PLATFORMS = ['facebook', 'instagram', 'linkedin', 'threads']
export const ALL_PLATFORMS = ['instagram', 'facebook', 'threads', 'pinterest', 'x', 'linkedin']

// Réseaux affichés (21/12/2026, refonte avec LinkedIn) : rythme de publication
// tenu par le community manager (data/social/CONSIGNES.md) et réseau « racine »
// des stories (facebook_story → facebook).
export type Network = 'facebook' | 'instagram' | 'threads' | 'linkedin' | 'youtube'
export const NETWORKS: Network[] = ['facebook', 'instagram', 'threads', 'linkedin', 'youtube']
export const NETWORK_RHYTHM: Record<Network, string> = {
  facebook: '4 posts par semaine à 18 h, stories le mardi et le jeudi',
  instagram: '4 posts par semaine à 18 h, stories le mardi et le jeudi',
  threads: 'Un post écrit pour Threads chaque jour de semaine à 8 h 30, pour lancer la conversation',
  linkedin: '3 posts sourcés par semaine (mardi, mercredi, jeudi) à 9 h',
  youtube: '1 guide et 2 Shorts par semaine',
}
export const networkOf = (platform: string): Network | null =>
  platform === 'facebook_story' ? 'facebook' : platform === 'instagram_story' ? 'instagram'
    : (NETWORKS as string[]).includes(platform) ? platform as Network : null
/** Un post concerne-t-il ces réseaux (post ou stories) ? */
export const postOnNetwork = (platforms: string[], net: Network | Network[] | 'tous') =>
  net === 'tous' || platforms.some(p => { const n = networkOf(p); return !!n && (Array.isArray(net) ? net.includes(n) : n === net) })

// Espaces de la page (22/12/2026, refonte demandée par Jason : une carte par
// réseau sur l'accueil, le détail au clic). Facebook et Instagram ensemble :
// mêmes posts, même compte Meta.
export type Space = 'meta' | 'threads' | 'linkedin' | 'youtube' | 'pinterest'
export const SPACE_ORDER: Space[] = ['meta', 'threads', 'linkedin', 'youtube', 'pinterest']
export const SPACES: Record<Space, {
  label: string
  icons: string[]
  networks: Network[]
  utm: string[]
  connect: string | null
  perWeek: number
  unit: string
  short: string
  rhythm: string
  objective: string
  audience: string
  measure: string
  consignes: string[]
}> = {
  meta: {
    label: 'Facebook + Instagram', icons: ['facebook', 'instagram'], networks: ['facebook', 'instagram'], utm: ['facebook', 'instagram'],
    connect: '/api/social/connect/meta', perWeek: 4, unit: 'posts', short: '4 posts par semaine et des stories',
    rhythm: '4 posts par semaine à 18 h (dont 2 Reels) avec leurs stories, et des stories le mardi et le jeudi à midi',
    objective: 'Apprendre en images : carrousels, Reels et stories pour la communauté des hôtes.',
    audience: 'Les hôtes qui débutent ou se perfectionnent, et les pros (ménage, photo, dépannage) qu’ils cherchent.',
    measure: 'Les partages et les enregistrements, les commentaires, puis les visites du site venues d’Instagram et de Facebook.',
    consignes: [
      'Posts le lundi, le mercredi, le vendredi et le dimanche à 18 h, avec leurs stories.',
      'Stories aussi le mardi et le jeudi à midi ; plus de stories le samedi (vues surtout par les abonnés).',
      'Sur Facebook, le lien part en premier commentaire, pas dans la légende (les posts avec lien sont moins montrés).',
      '2 Reels sur les 4 posts de la semaine ; des carrousels faits pour être envoyés à un co-hôte.',
      'Trois styles visuels : Éditorial par défaut, Carte ou Magazine environ un post sur quatre.',
      'Chaque visuel est refusé si un texte est peu lisible sur son fond.',
      'Réponse à chaque commentaire qui appelle une réponse, au passage de 11 h 37.',
    ],
  },
  threads: {
    label: 'Threads', icons: ['threads'], networks: ['threads'], utm: ['threads'],
    connect: '/api/social/connect/threads', perWeek: 5, unit: 'posts', short: '1 post chaque jour de semaine',
    rhythm: '1 post écrit pour Threads chaque jour de semaine à 8 h 30',
    objective: 'La conversation : questions aux hôtes, avis tranchés, coulisses de Guidhôte.',
    audience: 'Les hôtes qui aiment échanger entre pairs, et ceux qui découvrent la location courte durée.',
    measure: 'Les réponses à chaque post (le vrai signal sur Threads), les j’aime, puis les visites du site.',
    consignes: [
      'Lundi : une question ouverte aux hôtes. Mardi : une coulisse de Guidhôte.',
      'Mercredi : un avis tranché, sourcé s’il cite un chiffre. Jeudi : une astuce en trois lignes. Vendredi : un sondage A ou B.',
      'Texte court, 500 caractères au plus, une question à la fin le plus souvent ; une image environ un post sur deux (les posts avec image font plus réagir que le texte seul).',
      'Un lien vers guidhote.fr un post sur trois au plus ; un sujet par post (Airbnb, Location courte durée, Hôtes Airbnb) ; un vrai sondage le vendredi.',
      'Réponse aux réponses, en relançant la conversation.',
    ],
  },
  linkedin: {
    label: 'LinkedIn', icons: ['linkedin'], networks: ['linkedin'], utm: ['linkedin'],
    connect: '/api/social/connect/linkedin', perWeek: 3, unit: 'posts', short: '3 posts sourcés par semaine',
    rhythm: '3 posts sourcés par semaine, mardi, mercredi et jeudi à 9 h',
    objective: 'La crédibilité : des posts sourcés pour les pros, les conciergeries et les investisseurs.',
    audience: 'Les conciergeries, les investisseurs, les pros de l’immobilier et les hôtes qui gèrent plusieurs logements.',
    measure: 'Les réactions et commentaires de pros, les partages, puis les visites et inscriptions venues de LinkedIn.',
    consignes: [
      'Publication sur la page Guidhôte seulement, jamais sur une autre page.',
      'Chaque post cite de 1 à 6 sources, officielles de préférence, sinon il est refusé.',
      'Carrousel ou photo, sources nommées dans le texte ; le lien du site et ceux des sources en premier commentaire.',
      'Accès à renouveler tous les 2 mois : un bouton Reconnecter apparaît avant l’échéance.',
    ],
  },
  youtube: {
    label: 'YouTube', icons: ['youtube'], networks: ['youtube'], utm: ['youtube'],
    connect: null, perWeek: 3, unit: 'vidéos', short: '1 guide et 2 Shorts par semaine',
    rhythm: 'Un guide par semaine le jeudi à 18 h, et 2 Shorts tirés des Reels',
    objective: 'Répondre en vidéo à la question qu’un hôte tape dans YouTube ou Google.',
    audience: 'Celui qui se lance ou débute, seul devant une question précise : combien il me reste, comment je déclare, qu’est-ce que j’ai le droit de faire.',
    measure: 'Sur les vidéos longues : la durée regardée, puis les clics vers le site (seul endroit où le lien se clique). Sur les Shorts : les vues.',
    consignes: [
      'Une vidéo répond à une seule question. La réponse arrive dans les 10 premières secondes, le détail ensuite.',
      'Chaque chiffre vient d’une source, affichée à l’écran. Un exemple inventé est annoncé comme un exemple.',
      'La voix donne le rythme : chaque élément apparaît quand il est prononcé, rien ne défile pour décorer.',
      'Miniature : trois éléments au plus, lisible sur un téléphone, et la même promesse que la vidéo.',
      'Description avec les chapitres, les sources et le lien suivi vers le simulateur ou l’article.',
      'Les Reels de la semaine partent aussi en Shorts, à la même heure, par Make.',
      'Une règle qui change (téléservice, plafonds) : la vidéo attend, ou elle est refaite.',
    ],
  },
  pinterest: {
    label: 'Pinterest', icons: ['pinterest'], networks: [], utm: ['pinterest'],
    connect: null, perWeek: 5, unit: 'épingles', short: '1 épingle chaque jour de semaine',
    rhythm: '1 épingle par jour de semaine, publiée par le flux RSS',
    objective: 'Des visites durables vers le blog, par la recherche.',
    audience: 'Les personnes qui préparent un projet de location ou d’aménagement et cherchent des guides (en France, surtout des femmes).',
    measure: 'Les visites du site par épingle d’abord, puis les enregistrements et les vues.',
    consignes: [
      'Une épingle par jour ouvré : la photo de l’article et une accroche courte, texte foncé sur fond clair.',
      'Quatre tableaux thématiques, un flux chacun : calendrier, accueil voyageurs, réglementation et fiscalité, gestion et ménage.',
      'Le flux rss-pinterest.xml ne contient que les épingles dont la date est arrivée.',
      'Chaque nouvel article du blog passe en tête de la file.',
      'Les visites venues de Pinterest sont comptées sur le site ; les vues, enregistrements et clics sont relevés par l’API deux fois par jour.',
    ],
  },
}

// Semaine type et faits sourcés de chaque espace (onglet Consignes, 22/12/2026,
// Jason : « plus visuel, que je comprenne bien, et apprendre des choses »).
// jour : 1 = lundi … 7 = dimanche
export const SPACE_WEEK: Record<Space, Array<{ days: number[]; hour: string; label: string; strong?: boolean }>> = {
  meta: [
    { days: [1, 3, 5, 7], hour: '18 h', label: 'Post et ses stories', strong: true },
    { days: [2, 4], hour: '12 h', label: 'Stories' },
  ],
  threads: [
    { days: [1], hour: '8 h 30', label: 'Question aux hôtes', strong: true },
    { days: [2], hour: '8 h 30', label: 'Coulisses', strong: true },
    { days: [3], hour: '8 h 30', label: 'Avis tranché', strong: true },
    { days: [4], hour: '8 h 30', label: 'Astuce express', strong: true },
    { days: [5], hour: '8 h 30', label: 'Sondage natif', strong: true },
  ],
  linkedin: [{ days: [2, 3, 4], hour: '9 h', label: 'Post sourcé', strong: true }],
  youtube: [
    { days: [4], hour: '18 h', label: 'Le guide de la semaine', strong: true },
    { days: [1, 3, 5, 7], hour: '18 h', label: 'Short (si le post est un Reel)' },
  ],
  pinterest: [{ days: [1, 2, 3, 4, 5], hour: 'matin', label: 'Épingle', strong: true }],
}

export const SPACE_FACTS: Record<Space, Array<{ text: string; source: string; url: string }>> = {
  meta: [
    { text: 'D’après Adam Mosseri, le patron d’Instagram, trois signaux comptent le plus : le temps de visionnage, les j’aime et les partages en message, rapportés au nombre de personnes touchées.', source: 'Social Media Today', url: 'https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/' },
    { text: 'Toujours selon lui, le taux de partage en message est ce qui suit le mieux la portée d’une publication : un post qu’on envoie à un ami va plus loin qu’un post qu’on aime.', source: 'Social Media Today', url: 'https://www.socialmediatoday.com/news/instagram-chief-post-share-rates-key-driver-reach/716540/' },
  ],
  threads: [
    { text: 'Sur Threads, les réponses font près de la moitié des vues : participer aux conversations des autres compte autant que publier.', source: 'Social Media Today, d’après Meta', url: 'https://www.socialmediatoday.com/news/meta-shares-tips-grow-threads-presence/730488/' },
    { text: 'Threads est pensé pour le texte, mais d’après les données de Buffer, les posts avec image y font environ 60 % de réactions de plus que le texte seul.', source: 'Buffer', url: 'https://buffer.com/resources/threads-stats/' },
    { text: 'Meta indique que le contenu pensé pour Threads marche mieux que le contenu repris d’un autre réseau, et que ce qui lance une conversation est le plus recommandé.', source: 'Agorapulse, d’après Meta', url: 'https://www.agorapulse.com/blog/instagram/threads-strategy/' },
  ],
  linkedin: [
    { text: 'LinkedIn conseille aux pages entreprise de publier au moins une fois par jour ouvré. Je démarre à 3 posts par semaine, tous sourcés, pour garder la qualité.', source: 'LinkedIn', url: 'https://business.linkedin.com/marketing-solutions/linkedin-pages/best-practices1' },
  ],
  youtube: [
    { text: 'Les premières secondes décident de tout : plusieurs guides de rétention situent le départ des spectateurs dans les 10 à 15 premières secondes. D’où la réponse donnée d’entrée.', source: 'Descript', url: 'https://www.descript.com/blog/article/audience-retention-on-youtube' },
    { text: 'Sur 10,2 millions de chaînes, celles qui publient 12 fois par mois ou plus voient leurs vues croître de 2,18 % par mois, contre 0,53 % pour celles qui publient moins d’une fois par mois (Shorts et vidéos longues confondus). C’est une corrélation, pas une garantie.', source: 'vidIQ, juillet 2026', url: 'https://vidiq.com/research/youtube-upload-frequency-study/' },
    { text: 'Depuis juillet 2025, YouTube écarte de la monétisation les vidéos produites en série et sans apport. Un script écrit pour les hôtes, des calculs vérifiés et une vraie voix font la différence.', source: 'TechCrunch', url: 'https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows' },
    { text: 'Les liens dans les Shorts ne sont plus cliquables depuis le 31/08/2023 : les visites du site viendront surtout des vidéos longues.', source: 'YouTube', url: 'https://yt.be/help/links' },
  ],
  pinterest: [
    { text: 'Pinterest conseille le format vertical 2:3 (1000 x 1500 pixels) et un texte court, lisible sur téléphone.', source: 'Pinterest Business', url: 'https://business.pinterest.com/creative-best-practices' },
    { text: 'En France, l’audience de Pinterest est à 67 % féminine.', source: 'Pinterest Business', url: 'https://business.pinterest.com/fr/audience/' },
    { text: 'Un flux RSS peut créer jusqu’à 200 épingles par jour, les plus anciennes d’abord : d’où mon flux qui n’en montre qu’une par jour ouvré.', source: 'Aide Pinterest', url: 'https://help.pinterest.com/en-gb/node/1616' },
  ],
}
