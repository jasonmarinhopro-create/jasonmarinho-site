'use client'

// Page « Trouver des clients » des pros (07/11/2026, refaite le 23/12/2026) :
// le message prêt à publier d'un côté, les groupes de l'autre. La liste est
// prévue pour 50 groupes et plus (Jason) : onglets, recherche, filtres, et elle
// défile dans sa carte, toujours à la hauteur du message.
// Groupes choisis dans l'admin Communauté (colonne audiences), « Rejoindre »
// suivi (/api/groupes/ouvrir), « J'y suis » partagé avec les hôtes.
import { useMemo, useState, useTransition } from 'react'
import { FacebookLogo, ArrowUpRight, Check, X, MagnifyingGlass, Lightbulb } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { setGroupMembership } from '@/app/dashboard/communaute/actions'
import { clientSearches, groupOpenUrl, proPostTemplates, type ProMetierSlug } from '@/lib/pros/groupes-clients'
import { chercherGroupes, filtresDe, tagsDe, trierGroupes } from '@/lib/pros/groupes-liste'
import { ClientComposer } from './accueil/ProAccueilClient'
import { PP_CSS } from './pages-css'

export interface ProGroup {
  id: string
  name: string
  description: string
  members_count: number
  tag: string | null
}

const nb = (n: number) => n.toLocaleString('fr-FR')
const pl = (n: number) => (n > 1 ? 's' : '')
const CHERCHE: Record<ProMetierSlug, string> = { photographe: 'un photographe', menage: 'une équipe de ménage', depannage: 'un artisan' }
type Onglet = 'mes' | 'rejoindre' | 'masques'

export default function TrouverClients({ metier, groups, initialMemberships, prenom, ville, ficheUrl, nom, titre, photo }: {
  metier: ProMetierSlug
  groups: ProGroup[]
  initialMemberships: Record<string, 'joined' | 'dismissed'>
  prenom: string | null
  ville: string | null
  ficheUrl: string | null
  nom: string
  titre: string
  photo: string | null
}) {
  const [memberships, setMemberships] = useState(initialMemberships)
  const [, startTransition] = useTransition()
  const templates = useMemo(() => proPostTemplates(metier, { prenom, ville, lien: ficheUrl }), [metier, prenom, ville, ficheUrl])
  const searches = clientSearches(metier, ville)
  const tries = useMemo(() => trierGroupes(groups, ville), [groups, ville])

  const listes: Record<Onglet, ProGroup[]> = {
    mes: tries.filter(g => memberships[g.id] === 'joined'),
    rejoindre: tries.filter(g => !memberships[g.id]),
    masques: tries.filter(g => memberships[g.id] === 'dismissed'),
  }
  // Ordre des deux cartes figé à l'ouverture : elles ne s'échangent pas sous le doigt
  const [neuf] = useState(listes.mes.length === 0 && groups.length > 0)
  const [onglet, setOnglet] = useState<Onglet>(neuf ? 'rejoindre' : 'mes')
  const [q, setQ] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [tout, setTout] = useState(false)
  const [ouverts, setOuverts] = useState<Record<string, true>>({})

  const base = listes[onglet]
  const filtres = base.length > 8 ? filtresDe(base) : []
  const tagActif = tag && filtres.some(f => f.tag === tag) ? tag : null
  const vus = chercherGroupes(base, q, tagActif)
  // Peu de groupes rejoints : la suite de la carte propose les prochains
  const idees = onglet === 'mes' && base.length < 5 ? listes.rejoindre.slice(0, 6 - base.length) : []
  const lignes = [...vus.map(g => ({ g, joint: onglet === 'mes' })), ...idees.map(g => ({ g, joint: false }))]
  const total = listes.mes.length + listes.rejoindre.length
  const portee = listes.mes.reduce((n, g) => n + (g.members_count || 0), 0)

  const changer = (o: Onglet) => { setOnglet(o); setTag(null); setTout(false) }

  function setStatus(id: string, status: 'joined' | 'dismissed' | null) {
    const avant = memberships[id]
    const poser = (s: 'joined' | 'dismissed' | null | undefined) => setMemberships(prev => {
      const next = { ...prev }
      if (s) next[id] = s; else delete next[id]
      return next
    })
    poser(status)
    startTransition(async () => {
      const r = await setGroupMembership(id, status)
      if (r && 'error' in r && r.error) poser(avant)
    })
  }

  const onglets: Array<[Onglet, string]> = [['mes', 'Mes groupes'], ['rejoindre', 'À rejoindre'], ['masques', 'Masqués']]

  return (
    <div className="pp">
      <InlineStyle css={HH_CSS} />
      <InlineStyle css={PP_CSS} />

      <section className={`hh-c hh-hero pp-hero${total ? '' : ' seul'}`}>
        <div>
          <h1 className="hh-h1">Trouver des <em>clients</em></h1>
          <p>{!total ? 'Des hôtes et des conciergeries se retrouvent dans des groupes Facebook. Ton message est prêt.'
            : listes.mes.length ? 'Choisis un de tes groupes et publie ton message.'
            : 'Rejoins un groupe d’hôtes ou de conciergeries. Ton message est déjà prêt.'}</p>
        </div>
        {total > 0 && (
          <div className="pp-gl">
            {listes.mes.length ? (
              <>
                <div className="pp-n">{listes.mes.length}<span>groupe{pl(listes.mes.length)} rejoint{pl(listes.mes.length)} sur {total}</span></div>
                <div className="pp-split" aria-hidden>
                  <i style={{ flex: listes.mes.length, background: '#FFD56B' }} />
                  {listes.rejoindre.length > 0 && <i style={{ flex: listes.rejoindre.length, background: 'rgba(255,255,255,.18)' }} />}
                </div>
                <div className="pp-leg">
                  {portee > 0 && <span>{nb(portee)} membres dans tes groupes</span>}
                  {listes.rejoindre.length > 0 && <span>{listes.rejoindre.length} à découvrir</span>}
                </div>
              </>
            ) : (
              <><div className="pp-n">{total}<span>groupe{pl(total)}</span></div><small>choisi{pl(total)} pour ton métier</small></>
            )}
          </div>
        )}
      </section>

      <div className={`pp-cl${neuf ? ' neuf' : ''}`}>
        <section className="hh-c pp-msg">
          <div className="hh-lab">Ton message</div>
          <ClientComposer templates={templates} author={nom} ficheUrl={ficheUrl} ficheTitle={titre} photo={photo} groups={[]} startEmpty={false} />
          {!ficheUrl && <p className="hh-small">Mets ta fiche en ligne pour ajouter son lien au message.</p>}
        </section>

        <section className="hh-c pp-gc">
          <div className="hh-lab">Où le publier</div>
          {groups.length === 0 ? (
            <div className="pp-vide">Je prépare une sélection de groupes. En attendant, cherche ceux de ta ville juste en dessous.</div>
          ) : (
            <>
              <div className="hh-tabs" role="group" aria-label="Quels groupes afficher">
                {onglets.filter(([o]) => o !== 'masques' || listes.masques.length > 0).map(([o, l]) => (
                  <button key={o} type="button" data-apercu-ok aria-pressed={o === onglet} className={o === onglet ? 'on' : undefined} onClick={() => changer(o)}>{l}{listes[o].length > 0 && <span> {listes[o].length}</span>}</button>
                ))}
              </div>
              {base.length > 8 && (
                <label className="pp-find">
                  <MagnifyingGlass size={15} weight="bold" />
                  <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Nom, ville, région" aria-label="Chercher un groupe" />
                </label>
              )}
              {filtres.length > 1 && (
                <div className="pp-tags">
                  {filtres.map(f => <button key={f.tag} type="button" data-apercu-ok aria-pressed={f.tag === tagActif} className={f.tag === tagActif ? 'on' : undefined} onClick={() => setTag(f.tag === tagActif ? null : f.tag)}>{f.tag}</button>)}
                </div>
              )}
              {lignes.length === 0 ? (
                <div className="pp-vide">{base.length ? 'Aucun groupe ne correspond.' : 'Tu as fait le tour de la liste.'}</div>
              ) : (
                <ul className={`pp-gs${tout ? '' : ' court'}`} tabIndex={0} aria-label="Groupes Facebook">
                  {lignes.map(({ g, joint }, i) => {
                    const infos = [g.members_count > 0 ? `${nb(g.members_count)} membres` : null, ...tagsDe(g).slice(0, 2)].filter(Boolean).join(' · ')
                    return (
                      <li key={g.id} className={`pp-g${idees.length > 0 && i === vus.length ? ' suite' : ''}`}>
                        <span className={`pp-fb${joint ? ' ok' : ''}`}><FacebookLogo size={19} weight="fill" /></span>
                        <div title={g.description || undefined}><b>{g.name}</b>{infos && <small>{infos}</small>}</div>
                        <span className="pp-ga">
                          {onglet === 'masques' ? (
                            <button type="button" className="hh-btn" onClick={() => setStatus(g.id, null)}>Remettre</button>
                          ) : (
                            <>
                              {!joint && ouverts[g.id]
                                ? <button type="button" className="hh-btn oui" onClick={() => setStatus(g.id, 'joined')}><Check size={12} weight="bold" /> J’y suis</button>
                                : <a className="hh-btn" href={groupOpenUrl(g.id, metier)} target="_blank" rel="noopener noreferrer" onClick={() => setOuverts(o => ({ ...o, [g.id]: true }))}>{joint ? 'Ouvrir' : 'Rejoindre'} <ArrowUpRight size={12} weight="bold" /></a>}
                              {!joint && !ouverts[g.id] && <button type="button" className="pp-x" onClick={() => setStatus(g.id, 'joined')} aria-label={`Je suis déjà dans ${g.name}`} title="J’y suis déjà"><Check size={14} weight="bold" /></button>}
                              <button type="button" className="pp-x" onClick={() => setStatus(g.id, joint ? null : 'dismissed')} aria-label={joint ? `Je ne suis plus dans ${g.name}` : `Masquer ${g.name}`} title={joint ? 'Je n’y suis plus' : 'Masquer'}><X size={13} weight="bold" /></button>
                            </>
                          )}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
              {idees.length > 0 && listes.rejoindre.length > idees.length && <button type="button" data-apercu-ok className="pp-more" onClick={() => changer('rejoindre')}>Voir les {listes.rejoindre.length} groupes à rejoindre</button>}
              {!tout && vus.length > 6 && <button type="button" data-apercu-ok className="pp-more pp-tel" onClick={() => setTout(true)}>Voir les {vus.length - 6} autres groupes</button>}
            </>
          )}
        </section>
      </div>

      <section className="hh-c">
        <div className="hh-ct" style={{ margin: 0 }}>{searches.length ? `D’autres groupes autour de ${ville}` : 'Les groupes de ta ville'}</div>
        {searches.length ? (
          <div className="pp-sr">{searches.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}<ArrowUpRight size={15} weight="bold" /></a>)}</div>
        ) : <p className="hh-note">Indique ta ville sur ta fiche pour voir les recherches près de chez toi.</p>}
      </section>

      <div className="pp-tip">
        <Lightbulb size={22} weight="fill" />
        <div><b>Réponds aussi aux hôtes qui cherchent {CHERCHE[metier]}.</b> Ça marche souvent mieux qu’une annonce répétée. Lis d’abord le règlement du groupe.</div>
      </div>
    </div>
  )
}
