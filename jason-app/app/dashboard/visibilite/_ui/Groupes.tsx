'use client'

// « Groupes » : un groupe à la fois, puis les laisser respirer.
import { useState } from 'react'
import { HourglassMedium, IdentificationCard, ListChecks, MegaphoneSimple, Repeat, UsersThree } from '@phosphor-icons/react/dist/ssr'
import { ilYA, propositionDuMoment } from '@/lib/voyageurs-direct/nuits'
import { enRegion, membres, peutPublier } from '@/lib/voyageurs-direct/groupes'
import { dernieres } from '@/lib/voyageurs-direct/plan'
import { Pli, Rang, Titre } from './bouts'
import FenetreGroupe from './FenetreGroupe'
import FenetreMessage from './FenetreMessage'
import type { DonneesTv } from './donnees'
import { useVoyageurs } from './useVoyageurs'

export default function Groupes({ d }: { d: DonneesTv }) {
  const v = useVoyageurs(d)
  const [plus, setPlus] = useState(false)
  const [voir, setVoir] = useState<string | null>(null)
  const libre = (id: string | null) => d.logements.find(l => l.id === id)
  const l = libre(v.reprise?.logementId ?? null) ?? libre(d.choisi) ?? d.logements.find(x => propositionDuMoment(x.prises, d.today)) ?? d.logements[0]
  const derniere = v.actions.find(a => a.du && a.au && a.du > d.today && (a.logementId ?? '') === l.id)
  const sel = v.reprise ? v.reprise.sel : l.connu ? propositionDuMoment(l.prises, d.today) : derniere ? { du: derniere.du!, au: derniere.au! } : null

  const der = dernieres(v.actions)
  const pret = (id: string) => peutPublier(der[id], d.today)
  const mes = v.rejoints.filter(id => d.groupes[id]).sort((a, b) => Number(pret(b)) - Number(pret(a)) || (der[a] ?? '').localeCompare(der[b] ?? ''))
  const autres = [...new Set(d.logements.flatMap(x => x.proposes))].filter(id => !mes.includes(id))
  const ordre = [...l.proposes.filter(id => autres.includes(id)), ...autres.filter(id => !l.proposes.includes(id))]
  const suite = mes.find(pret)
  const nom = (id: string) => d.groupes[id].nom
  const region = enRegion(l.lieux)
  const ecrire = (id: string) => v.ouvrir({ type: 'groupe', id })

  return (
    <div className="mf-g2 tv-g">
      <section className="mf-c mf-hero tv-hero">
        {!mes.length ? (
          <><div><p className="tv-lab">Groupes Facebook{region && ` ${region}`}</p><Titre>Commence par *un seul groupe*.</Titre>
            <p>{ordre[0] ? `« ${nom(ordre[0])} » ${l.proposes[0] === ordre[0] && region ? 'est près de ton logement' : 'accueille des annonces de vacances'}. Demande à le rejoindre : ton message sera prêt pendant que tu attends la réponse.` : 'Aucun groupe à te proposer pour l’instant.'}</p></div>
            {ordre[0] && <div className="tv-act"><button type="button" className="mf-cta y" onClick={() => setVoir(ordre[0])}>Voir ce groupe</button></div>}</>
        ) : suite ? (
          <><div><p className="tv-lab">Groupes Facebook{region && ` ${region}`}</p><Titre>Un groupe *à la fois*.</Titre><p>Le prochain : « {nom(suite)} ». Change de texte à chaque groupe, pour ne pas ressembler à une publicité répétée.</p></div>
            <div className="tv-act"><button type="button" className="mf-cta y" onClick={() => ecrire(suite)}>Préparer mon message</button></div></>
        ) : (
          <div><p className="tv-lab">Groupes Facebook{region && ` ${region}`}</p><Titre>Laisse *respirer* tes groupes.</Titre><p>Tu as publié partout récemment. Le même message trop souvent peut faire limiter ton compte.</p></div>
        )}
        {v.erreur && <p className="mf-err" role="alert">{v.erreur}</p>}
      </section>
      {mes.length > 0 && (
        <section className="mf-c"><p className="tv-lab">Mes groupes</p><h2>Tu fais partie de {mes.length} groupe{mes.length > 1 ? 's' : ''}</h2>
          <div className="tv-l">{mes.map(id => pret(id)
            ? <Rang key={id} Icon={MegaphoneSimple} etat={id === suite ? 'now' : ''} t={nom(id)} s={der[id] ? `Publié ${ilYA(der[id], d.today)}, tu peux recommencer` : 'Tu peux y publier'} onClick={() => ecrire(id)} />
            : <Rang key={id} Icon={HourglassMedium} t={nom(id)} s={`Publié ${ilYA(der[id], d.today)}, laisse passer quelques jours`} />)}</div></section>
      )}
      {ordre.length > 0 && (
        <section className="mf-c"><p className="tv-lab">À rejoindre</p><h2>Là où des voyageurs cherchent</h2>
          <div className="tv-l">{ordre.slice(0, plus ? undefined : 3).map(id => <Rang key={id} Icon={UsersThree} t={nom(id)} s={membres(d.groupes[id].membres) || 'Groupe Facebook'} onClick={() => setVoir(id)} />)}</div>
          {!plus && ordre.length > 3 && <button type="button" className="tv-t" onClick={() => setPlus(true)}>Voir les autres</button>}</section>
      )}
      <Pli lab="Avant de publier" t="Trois choses à savoir" large={!mes.length || !ordre.length}>
        <div className="tv-l">
          <Rang long Icon={ListChecks} t="Lis la règle du groupe" s="Certains refusent les annonces ou les limitent à un jour précis." />
          <Rang long Icon={Repeat} t="Ne colle pas le même texte partout" s="Facebook peut limiter un compte qui publie beaucoup ou se répète." />
          <Rang long Icon={IdentificationCard} t="Garde ton numéro d’enregistrement" s="Si ton logement en a un, il est obligatoire dans chaque annonce. Je l’ajoute s’il est sur sa fiche." />
        </div>
        <small className="tv-src">Sources : <a href="https://transparency.meta.com/policies/community-standards/spam/" target="_blank" rel="noopener noreferrer">règles de Meta sur le spam</a>, <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2043" target="_blank" rel="noopener noreferrer">service-public.gouv.fr</a></small>
      </Pli>
      {voir && <FenetreGroupe g={d.groupes[voir]} onClose={() => setVoir(null)} rejoindre={v.rejoindre} onErreur={v.setErreur} />}
      {v.cible && <FenetreMessage key={v.cible.id} d={d} l={l} sel={sel} cible={v.cible} reprise={v.reprise} rejoint={v.rejoints.includes(v.cible.id)} onClose={v.fermer} onAttente={v.attendre} onFait={s => v.fait(v.cible!, l.id, s)} />}
    </div>
  )
}
