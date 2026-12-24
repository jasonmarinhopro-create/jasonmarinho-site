// Server component, pas d'interactivité, importe les icônes via /dist/ssr
// pour éviter de polluer le bundle client.

import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr'

interface Resource {
  label: string
  desc: string
  href: string
}

const OFFICIAL: Resource[] = [
  {
    label: 'Cerfa 14004*04, déclaration en mairie',
    desc: 'Formulaire obligatoire avant la 1ère location d\'un meublé de tourisme',
    href: 'https://www.service-public.fr/particuliers/vosdroits/R14321',
  },
  {
    label: 'Numéro d\'enregistrement (téléservice)',
    desc: 'Obligatoire dans les communes > 200 000 hab. et zones touristiques',
    href: 'https://www.service-public.fr/particuliers/vosdroits/F2018',
  },
  {
    label: 'Classement Atout France',
    desc: 'Procédure officielle pour faire classer son meublé 1–5★',
    href: 'https://www.classement.atout-france.fr/',
  },
  {
    label: 'Cerfa 13984, Déclaration DDPP',
    desc: 'Hygiène alimentaire pour les chambres d\'hôtes servant un petit-déj',
    href: 'https://www.formulaires.service-public.fr/gf/cerfa_13984.do',
  },
  {
    label: 'Régime fiscal du meublé de tourisme',
    desc: 'Page de référence sur impots.gouv.fr',
    href: 'https://www.impots.gouv.fr/particulier/location-meublee',
  },
  {
    label: 'Réglementation chambres d\'hôtes',
    desc: 'Service Public, règles spécifiques',
    href: 'https://www.service-public.fr/particuliers/vosdroits/F31376',
  },
]

/** Documents et sites officiels (« À garder sous la main ») */
export default function Resources() {
  return (
    <div style={{ marginTop: 8 }}>
      {OFFICIAL.map(r => (
        <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className="jo-fe"><span>{r.label}<small>{r.desc}</small></span><ArrowUpRight size={14} weight="bold" /></a>
      ))}
    </div>
  )
}
