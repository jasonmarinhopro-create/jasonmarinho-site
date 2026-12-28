// Le message qui accompagne le lien d'arrivée (28/12/2026, demande de Jason) :
// la réservation, les jours qui restent, l'obligation du pays, le formulaire.
// Pur, testé dans message-lien.test.ts.

export type LangueLien = 'fr' | 'en' | 'pt' | 'es'
export const LANGUES_LIEN: { key: LangueLien; nom: string }[] = [
  { key: 'fr', nom: 'Français' }, { key: 'en', nom: 'Anglais' }, { key: 'pt', nom: 'Portugais' }, { key: 'es', nom: 'Espagnol' },
]

const PAR_NATIONALITE: Record<Exclude<LangueLien, 'en'>, string[]> = {
  fr: ['FR', 'BE', 'CH', 'LU', 'MC', 'MA', 'TN', 'DZ', 'SN', 'CI', 'CM', 'RE', 'GP', 'MQ', 'GF', 'PF', 'NC', 'YT'],
  pt: ['PT', 'BR', 'AO', 'MZ', 'CV'],
  es: ['ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'UY'],
}
/** Langue proposée au départ : l'hôte peut toujours en changer */
export function langueDe(nationalite: string | null | undefined): LangueLien {
  if (!nationalite) return 'fr'
  const n = nationalite.toUpperCase()
  return (Object.keys(PAR_NATIONALITE) as Exclude<LangueLien, 'en'>[]).find(l => PAR_NATIONALITE[l].includes(n)) ?? 'en'
}

/** Jours entre deux dates AAAA-MM-JJ */
export const joursAvant = (arrivee: string, aujourdhui: string) =>
  Math.round((Date.parse(arrivee + 'T12:00:00Z') - Date.parse(aujourdhui + 'T12:00:00Z')) / 86_400_000)

const LOCALE: Record<LangueLien, string> = { fr: 'fr-FR', en: 'en-GB', pt: 'pt-PT', es: 'es-ES' }
const jour = (iso: string, l: LangueLien) => {
  const t = new Date(iso + 'T12:00:00Z').toLocaleDateString(LOCALE[l], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  return l === 'fr' ? t.replace(/ 1 /, ' 1er ') : t
}

const DANS: Record<LangueLien, (n: number) => string> = {
  fr: n => n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} jours`,
  en: n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`,
  pt: n => n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `daqui a ${n} dias`,
  es: n => n === 0 ? 'hoy' : n === 1 ? 'mañana' : `dentro de ${n} días`,
}

// L'obligation, selon le pays du logement (lib/countries.ts)
const LOI: Record<LangueLien, Record<string, string>> = {
  fr: {
    PT: "La loi portugaise m'oblige à déclarer aux autorités les voyageurs étrangers que j'accueille.",
    FR: "La réglementation française m'oblige à faire remplir une fiche individuelle de police aux voyageurs étrangers.",
    ES: "La loi espagnole m'oblige à déclarer aux autorités les voyageurs que j'accueille.",
    IT: "La loi italienne m'oblige à déclarer aux autorités les voyageurs que j'accueille.",
    autre: "La réglementation locale m'oblige à enregistrer les voyageurs que j'accueille.",
  },
  en: {
    PT: 'Portuguese law requires me to register the foreign guests I host with the authorities.',
    FR: 'French regulations require me to have foreign guests fill in an individual police form.',
    ES: 'Spanish law requires me to register the guests I host with the authorities.',
    IT: 'Italian law requires me to register the guests I host with the authorities.',
    autre: 'Local regulations require me to register the guests I host.',
  },
  pt: {
    PT: 'A lei portuguesa obriga-me a comunicar às autoridades os hóspedes estrangeiros que recebo.',
    FR: 'A regulamentação francesa obriga-me a pedir aos hóspedes estrangeiros que preencham uma ficha individual de polícia.',
    ES: 'A lei espanhola obriga-me a comunicar às autoridades os hóspedes que recebo.',
    IT: 'A lei italiana obriga-me a comunicar às autoridades os hóspedes que recebo.',
    autre: 'A regulamentação local obriga-me a registar os hóspedes que recebo.',
  },
  es: {
    PT: 'La ley portuguesa me obliga a comunicar a las autoridades los huéspedes extranjeros que alojo.',
    FR: 'La normativa francesa me obliga a pedir a los huéspedes extranjeros que rellenen una ficha individual de policía.',
    ES: 'La ley española me obliga a comunicar a las autoridades los huéspedes que alojo.',
    IT: 'La ley italiana me obliga a comunicar a las autoridades los huéspedes que alojo.',
    autre: 'La normativa local me obliga a registrar a los huéspedes que alojo.',
  },
}

export const SUJET_LIEN: Record<LangueLien, string> = {
  fr: 'Votre arrivée : un formulaire à remplir', en: 'Your arrival: a form to fill in',
  pt: 'A sua chegada: um formulário a preencher', es: 'Su llegada: un formulario para rellenar',
}

export interface InfosLien {
  prenom?: string | null; logement?: string | null; pays: string
  arrivee: string; aujourdhui: string; url: string; hote?: string | null
}

export function messageDeclaration(i: InfosLien, l: LangueLien): string {
  const n = joursAvant(i.arrivee, i.aujourdhui), quand = jour(i.arrivee, l)
  const p = i.prenom?.trim() ? ` ${i.prenom.trim()}` : '', lg = i.logement?.trim()
  const loi = LOI[l][i.pays] ?? LOI[l].autre
  const passe = n < 0
  const dans = passe ? '' : `, ${DANS[l](n)}`
  const T: Record<LangueLien, string[]> = {
    fr: [
      `Bonjour${p},`,
      `Merci pour votre réservation${lg ? ` (${lg})` : ''}. ${passe ? `Votre arrivée était prévue le ${quand}.` : `Votre arrivée est prévue le ${quand}${dans}.`}`,
      `${loi} Pouvez-vous remplir ce formulaire, pour vous et pour toutes les personnes qui vous accompagnent ?\n${i.url}`,
      passe ? "Pouvez-vous le faire dès aujourd'hui, avec vos pièces d'identité ? Le délai de déclaration est très court."
        : "Prenez le temps de bien répondre, avec vos pièces d'identité sous la main. J'ai besoin de ces informations avant votre arrivée : sans elles, je ne pourrai pas vous accueillir.",
      'Je reste à votre disposition pour toute question.',
      `À bientôt${i.hote ? `,\n${i.hote}` : ' !'}`,
    ],
    en: [
      `Hello${p},`,
      `Thank you for your booking${lg ? ` (${lg})` : ''}. ${passe ? `Your arrival was planned for ${quand}.` : `Your arrival is planned for ${quand}${dans}.`}`,
      `${loi} Could you please fill in this form, for yourself and for everyone travelling with you?\n${i.url}`,
      passe ? 'Could you do it today, with your identity documents? The deadline for registration is very short.'
        : 'Please take the time to answer carefully, with your identity documents at hand. I need this information before you arrive: without it, I will not be able to welcome you.',
      'I remain available if you have any questions.',
      `See you soon${i.hote ? `,\n${i.hote}` : '!'}`,
    ],
    pt: [
      `Olá${p},`,
      `Obrigado pela sua reserva${lg ? ` (${lg})` : ''}. ${passe ? `A sua chegada estava prevista para ${quand}.` : `A sua chegada está prevista para ${quand}${dans}.`}`,
      `${loi} Pode preencher este formulário, para si e para todas as pessoas que o acompanham?\n${i.url}`,
      passe ? 'Pode fazê-lo ainda hoje, com os documentos de identificação? O prazo de comunicação é muito curto.'
        : 'Responda com calma, com os documentos de identificação à mão. Preciso destas informações antes da sua chegada: sem elas, não poderei recebê-lo.',
      'Fico à sua disposição para qualquer questão.',
      `Até breve${i.hote ? `,\n${i.hote}` : '!'}`,
    ],
    es: [
      `Hola${p}:`,
      `Gracias por su reserva${lg ? ` (${lg})` : ''}. ${passe ? `Su llegada estaba prevista para el ${quand}.` : `Su llegada está prevista para el ${quand}${dans}.`}`,
      `${loi} ¿Puede rellenar este formulario, para usted y para todas las personas que le acompañan?\n${i.url}`,
      passe ? '¿Puede hacerlo hoy mismo, con sus documentos de identidad? El plazo de comunicación es muy corto.'
        : 'Tómese el tiempo de responder bien, con sus documentos de identidad a mano. Necesito esta información antes de su llegada: sin ella, no podré alojarle.',
      'Quedo a su disposición para cualquier pregunta.',
      i.hote ? `Hasta pronto,\n${i.hote}` : '¡Hasta pronto!',
    ],
  }
  return T[l].join('\n\n')
}
