'use client'

// « Mes ménages » d'une équipe (refait le 23/12/2026, maquettes validées par
// Jason) : le prochain ménage en grand, les deux semaines jour par jour, le
// détail du jour, les plannings des hôtes. Deux sources : les liens partagés
// par les hôtes et les ménages notés à la main (lib/menage/manuels.ts).
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowCounterClockwise, Broom, Camera, CaretRight, Check, CheckCircle, Lightning, LinkSimple, NavigationArrow, Plus, Storefront, Trash, Warning, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { PP_CSS } from '@/components/pros/pages-css'
import { heureFr } from '@/lib/pros/accueil'
import { addDaysIso } from '@/lib/stripe/deposit-window'
import { addPlanningLink, annulerMenageTermine, marquerManuel, removePlanningLink, retirerManuel } from './actions'
import { EnvoyerMessage, FaitFeuille, LienForm, MSG_EXPIRE, MSG_LIEN, NoterForm } from './MenagesFenetres'
import { Feuille } from '@/components/pros/Feuille'
import { FEUILLE_CSS } from '@/components/pros/feuille-css'
import { MN_CSS } from './menages-css'

export interface PlanningClient { linkId: string; hostId: string; label: string; expired: boolean }
export interface PlanningSlot {
  id: string; hostId: string; clientLabel: string
  date: string; startTime: string; endTime: string
  logementName: string; adresse: string | null; notes: string | null
  sameDay: boolean; prochainCheckIn: string | null; fraisMenage: number | null
  done: { byMe: boolean; note: string | null; photoUrls: string[] } | null
  /** Noté à la main par l'équipe */
  manuel?: { id: string; hebdo: boolean }
}

type Fenetre = { k: 'fait'; slot: PlanningSlot } | { k: 'retirer'; slot: PlanningSlot } | { k: 'lien' } | { k: 'noter' } | { k: 'demander' } | { k: 'expire'; nom: string }

const pl = (n: number) => (n > 1 ? 's' : '')
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
const maj = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
const carte = (adresse: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`

/** Dernier mot en jaune, comme les autres titres */
function Nom({ children }: { children: string }) {
  const mots = children.trim().split(/\s+/)
  const fin = mots.pop()
  return <>{mots.join(' ')}{mots.length ? ' ' : ''}<em>{fin}</em></>
}

// Les actions revalident cette page : leur réponse contient déjà le planning à
// jour, pas de router.refresh().
export default function PlanningMenage({ clients, slots, today, unavailable = false, annuaire = null, manuelsOk = true }: {
  clients: PlanningClient[]; slots: PlanningSlot[]; today: string; unavailable?: boolean
  /** Équipe pas encore dans l'annuaire : proposer la fiche (null si déjà publiée) */
  annuaire?: { hasFiche: boolean; founderLeft: number } | null
  /** Faux tant que la table des ménages notés à la main n'existe pas */
  manuelsOk?: boolean
}) {
  const [pending, startTransition] = useTransition()
  // Rien aujourd'hui : on ouvre directement sur le prochain jour travaillé
  const [jour, setJour] = useState(() => (slots.some(s => s.date === today) ? today : slots.find(s => s.date > today && !s.done)?.date ?? today))
  const [semaine, setSemaine] = useState(() => (jour > addDaysIso(today, 6) ? 1 : 0))
  const [fen, setFen] = useState<Fenetre | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const { confirm, dialog } = useConfirm()
  const fermer = () => setFen(null)

  const agir = (f: () => Promise<{ ok: true } | { error: string }>) => {
    setErr(null)
    startTransition(async () => {
      const res = await f().catch(() => ({ error: 'Pas de connexion. Réessaie dans un instant.' }))
      if ('error' in res) setErr(res.error)
    })
  }

  async function annuler(s: PlanningSlot) {
    if (s.manuel) return agir(() => marquerManuel(s.manuel!.id, s.date, false))
    if (!(await confirm({ message: 'Annuler « fait » pour ce ménage ? Les photos envoyées seront supprimées.', confirmLabel: 'Annuler « fait »', cancelLabel: 'Garder', danger: true }))) return
    agir(() => annulerMenageTermine({ hostId: s.hostId, date: s.date, logementName: s.logementName }))
  }

  async function retirerLien(c: PlanningClient) {
    if (!(await confirm({ message: `Retirer le planning de ${c.label} ? Tu pourras le rajouter avec son lien.`, confirmLabel: 'Retirer', danger: true }))) return
    agir(() => removePlanningLink(c.linkId))
  }

  const css = <><InlineStyle css={HH_CSS} /><InlineStyle css={PP_CSS} /><InlineStyle css={FEUILLE_CSS} /><InlineStyle css={MN_CSS} /></>
  if (unavailable) {
    return <div className="mn">{css}<div className="hh-c"><div className="mn-rien"><Broom size={30} weight="duotone" /> Ton planning ne répond pas pour l’instant. Recharge la page dans quelques minutes.</div></div></div>
  }

  const fenetres = (
    <>
      {dialog}
      {fen?.k === 'fait' && <FaitFeuille slot={fen.slot} onClose={fermer} />}
      {fen?.k === 'noter' && <Feuille titre="Noter un ménage" onClose={fermer}><NoterForm today={today} jour={jour} onDone={fermer} /></Feuille>}
      {fen?.k === 'lien' && (
        <Feuille titre="Ajouter un planning" onClose={fermer}>
          <p>Une seule fois par client : ses départs deviennent tes ménages, à jour après chaque réservation.</p>
          <LienForm onDone={fermer} />
          <button type="button" className="mn-lien" onClick={() => setFen({ k: 'demander' })}>Tu n’as pas encore le lien ? Demande-le</button>
        </Feuille>
      )}
      {(fen?.k === 'demander' || fen?.k === 'expire') && (
        <Feuille titre={fen.k === 'expire' ? `Demander le nouveau lien à ${fen.nom}` : 'Demander le lien à ton client'} onClose={fermer}>
          <div className="mn-bulle" style={{ margin: 0 }}>{fen.k === 'expire' ? MSG_EXPIRE : MSG_LIEN}</div>
          <EnvoyerMessage texte={fen.k === 'expire' ? MSG_EXPIRE : MSG_LIEN} />
        </Feuille>
      )}
      {fen?.k === 'retirer' && (
        <Feuille titre={`Retirer ${fen.slot.logementName} ?`} onClose={fermer}>
          {fen.slot.manuel?.hebdo && <p>Ce ménage revient chaque semaine.</p>}
          <div className="mn-acts">
            <button type="button" className="mn-b g" onClick={() => { const s = fen.slot; fermer(); agir(() => retirerManuel(s.manuel!.id, s.date, false)) }}>
              {fen.slot.manuel?.hebdo ? `Seulement le ${fmt(fen.slot.date, { day: 'numeric', month: 'long' })}` : 'Retirer ce ménage'}
            </button>
            {fen.slot.manuel?.hebdo && <button type="button" className="mn-b l" onClick={() => { const s = fen.slot; fermer(); agir(() => retirerManuel(s.manuel!.id, s.date, true)) }}>Ce jour et tous les suivants</button>}
          </div>
        </Feuille>
      )}
    </>
  )

  if (clients.length === 0 && slots.length === 0) {
    return (
      <div className="pp mn mn-neuf">
        {css}{fenetres}
        <Neuf today={today} manuelsOk={manuelsOk} />
        {annuaire && <Annuaire {...annuaire} />}
      </div>
    )
  }

  const aVenir = slots.filter(s => s.date >= today)
  const prochain = aVenir.find(s => !s.done) ?? null
  // À droite : la journée du prochain ménage, puis les suivants (3 lignes)
  const fil = prochain ? (() => {
    const debut = aVenir.findIndex(s => s.date === prochain.date)
    const i = aVenir.indexOf(prochain)
    return aVenir.slice(Math.max(debut, Math.min(i - 1, aVenir.length - 3)), Math.max(debut, Math.min(i - 1, aVenir.length - 3)) + 3)
  })() : []
  const quand = (d: string) => (d === today ? 'aujourd’hui' : d === addDaysIso(today, 1) ? 'demain' : fmt(d, { weekday: 'long', day: 'numeric' }))
  const jours = Array.from({ length: 7 }, (_, k) => addDaysIso(today, semaine * 7 + k))
  const duJour = slots.filter(s => s.date === jour)
  const oublies = slots.filter(s => s.date < today && !s.done).length
  const titreJour = maj(fmt(jour, { weekday: 'long', day: 'numeric', month: 'long' }))

  return (
    <div className="pp mn" aria-busy={pending}>
      {css}{fenetres}
      <section className={`hh-c hh-hero pp-hero mn-hero plein${fil.length > 1 ? '' : ' seul'}`}>
        {prochain ? (
          <div>
            <small>Ton prochain ménage, {prochain.date === today ? '' : `${quand(prochain.date)} `}à {heureFr(prochain.startTime)}</small>
            <h1 className="hh-h1"><Nom>{prochain.logementName}</Nom></h1>
            {(prochain.clientLabel || prochain.adresse) && <p>{[prochain.clientLabel, prochain.adresse].filter(Boolean).join(' · ')}</p>}
            {prochain.sameDay && <span className="mn-rush"><Lightning size={17} weight="fill" /> Un voyageur arrive le jour même</span>}
            {prochain.notes && <span className="mn-mot">{prochain.notes}</span>}
            <div className="mn-acts">
              {prochain.date === today && <button type="button" className="mn-b y" onClick={() => setFen({ k: 'fait', slot: prochain })}>{prochain.manuel ? <Check size={18} weight="bold" /> : <Camera size={18} weight="bold" />} C’est fait</button>}
              {prochain.adresse && <a className="mn-r v" href={carte(prochain.adresse)} target="_blank" rel="noopener noreferrer" aria-label="Itinéraire" title="Itinéraire"><NavigationArrow size={21} weight="bold" /></a>}
              {prochain.date !== today && manuelsOk && <button type="button" className="mn-b y" onClick={() => setFen({ k: 'noter' })}><Plus size={17} weight="bold" /> Noter un ménage</button>}
            </div>
          </div>
        ) : (
          <div>
            <h1 className="hh-h1">Rien de prévu, <em>profites-en</em></h1>
            <p>{clients.some(c => !c.expired) ? 'Dès qu’un client reçoit une réservation, le ménage du départ s’affiche ici.' : 'Ajoute le planning d’un client, ou note tes ménages toi-même.'}</p>
            <div className="mn-acts">
              <button type="button" className="mn-b y" onClick={() => setFen({ k: manuelsOk ? 'noter' : 'lien' })}><Plus size={17} weight="bold" /> {manuelsOk ? 'Noter un ménage' : 'Ajouter un planning'}</button>
            </div>
          </div>
        )}
        {fil.length > 1 && <Fil lignes={fil.map(s => ({ id: s.id, jour: s.date === prochain?.date && s.date === today ? '' : maj(fmt(s.date, { weekday: 'short', day: 'numeric' }).replace('.', '')), heure: heureFr(s.startTime), nom: s.logementName, sous: s.done ? 'Fait' : s.sameDay ? 'Arrivée le jour même' : s.adresse ?? s.clientLabel, on: s === prochain, ok: !!s.done, r: s.sameDay }))} />}
      </section>

      {err && <p className="mn-err" role="alert">{err}</p>}
      {oublies > 0 && jour >= today && (
        <button type="button" data-apercu-ok className="pp-tip mn-tip" onClick={() => setJour(addDaysIso(today, -1))}><Warning size={22} weight="duotone" /><span>{oublies === 1 ? 'Un ménage d’hier n’est pas marqué comme fait.' : `${oublies} ménages d’hier ne sont pas marqués comme faits.`}</span><CaretRight size={18} weight="bold" /></button>
      )}

      <section className="hh-c">
        <div className="pp-bar mn-bar">
          <div className="hh-ct">Tes deux semaines</div>
          <div className="hh-tabs">
            {['Cette semaine', 'La suivante'].map((x, i) => (
              <button key={x} type="button" data-apercu-ok aria-pressed={semaine === i} className={semaine === i ? 'on' : undefined} onClick={() => {
                setSemaine(i)
                const debut = addDaysIso(today, i * 7), fin = addDaysIso(debut, 6)
                setJour(i === 0 ? today : slots.find(s => s.date >= debut && s.date <= fin)?.date ?? debut)
              }}>{x}</button>
            ))}
          </div>
        </div>
        <div className="mn-days">
          {jours.map(d => {
            const l = slots.filter(s => s.date === d)
            const montre = l.length > 3 ? l.slice(0, 2) : l
            return (
              <button key={d} type="button" data-apercu-ok aria-pressed={d === jour} className={`mn-day${d === jour ? ' on' : ''}${d === today ? ' auj' : ''}`} onClick={() => setJour(d)}
                aria-label={`${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${l.length ? `${l.length} ménage${pl(l.length)}` : 'libre'}`}>
                <span className="j"><b style={{ fontWeight: 'inherit' }}>{maj(fmt(d, { weekday: 'long' }))}</b><i>{maj(fmt(d, { weekday: 'short' }).replace('.', ''))}</i></span>
                <span className="n">{Number(d.slice(8))}</span>
                <span className="m">
                  {montre.map(s => <span key={s.id} className={s.done ? 'ok' : s.sameDay ? 'r' : undefined}>{heureFr(s.startTime)} {s.logementName}</span>)}
                  {l.length > montre.length && <em>et {l.length - montre.length} autres</em>}
                  {l.length === 0 && <em>Libre</em>}
                </span>
                <span className="p" aria-hidden="true">{l.slice(0, 4).map(s => <i key={s.id} className={!s.done && s.sameDay ? 'r' : undefined} />)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="mn-two">
        <section className="hh-c" aria-live="polite">
          <div className="hh-ct" style={{ marginTop: 0 }}>{titreJour}</div>
          {duJour.length === 0 ? (
            <div className="mn-rien"><Broom size={34} weight="duotone" color="var(--accent-text)" /><span>Aucun ménage ce jour-là.</span>
              {manuelsOk && jour >= today && <button type="button" className="mn-b l" onClick={() => setFen({ k: 'noter' })}><Plus size={16} weight="bold" /> En noter un</button>}</div>
          ) : (
            <>
              <ul className="mn-li">
                {duJour.map(s => (
                  <li key={s.id} className={s === prochain && !s.manuel ? 'haut' : undefined}>
                    <div className="h">{heureFr(s.startTime)}{s.endTime && <small>à {heureFr(s.endTime)}</small>}</div>
                    <div style={{ minWidth: 0 }}>
                      <b>{s.logementName}</b>
                      {(s.clientLabel || s.fraisMenage) && <span className="a">{[s.clientLabel, s.fraisMenage ? `${s.fraisMenage} €` : ''].filter(Boolean).join(' · ')}</span>}
                      {s.adresse && <a className="a" href={carte(s.adresse)} target="_blank" rel="noopener noreferrer">{s.adresse}</a>}
                      {s.sameDay && !s.done && <span className="rj"><Lightning size={14} weight="fill" /> Arrivée le jour même</span>}
                      {s.notes && <span className="no">{s.notes}</span>}
                      {s.done?.note && <span className="a">« {s.done.note} »</span>}
                      {!!s.done?.photoUrls.length && (
                        <div className="mn-ph">{s.done.photoUrls.map((u, i) => (
                          <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={u} alt={`Photo ${i + 1} du ménage`} />
                          </a>
                        ))}</div>
                      )}
                    </div>
                    <div className="fin">
                      {s.done ? <>
                        <span className="mn-ok"><CheckCircle size={19} weight="fill" /> {s.done.byMe ? 'Fait' : 'Coché par ton client'}</span>
                        {s.done.byMe && <button type="button" className="mn-r p" disabled={pending} onClick={() => annuler(s)} aria-label="Annuler « fait »" title="Annuler « fait »"><ArrowCounterClockwise size={18} weight="bold" /></button>}
                      </> : <>
                        {s.date <= today && <button type="button" className="mn-coche" onClick={() => setFen({ k: 'fait', slot: s })} aria-label={`${s.logementName}, c’est fait`}><i><Check size={20} weight="bold" /></i>Fait ?</button>}
                        {s.manuel && <button type="button" className="mn-r p" disabled={pending} onClick={() => setFen({ k: 'retirer', slot: s })} aria-label={`Retirer ${s.logementName}`} title="Retirer"><Trash size={18} weight="bold" /></button>}
                      </>}
                    </div>
                  </li>
                ))}
              </ul>
              {duJour.length === 1 && duJour[0] === prochain && !prochain.manuel && <p className="hh-note mn-seul">C’est ton seul ménage ce jour-là, tu l’as en haut.</p>}
              {manuelsOk && jour >= today && <button type="button" className="mn-plus" onClick={() => setFen({ k: 'noter' })}><Plus size={22} weight="bold" /><b>Noter un ménage ce jour-là</b><small>Pour un client sans Guidhôte</small></button>}
            </>
          )}
        </section>

        <section className="hh-c mn-pl">
          <div className="hh-ct" style={{ marginTop: 0 }}>Plannings de tes clients</div>
          {clients.length === 0
            ? <p className="hh-note">Un client utilise Guidhôte ? Avec son lien, ses départs s’ajoutent ici tout seuls.</p>
            : (
              <ul className="mn-cl">
                {clients.map(c => {
                  const n = aVenir.filter(s => !s.manuel && s.hostId === c.hostId).length
                  return (
                    <li key={c.linkId}>
                      <span className={`r${c.expired ? ' x' : ''}`} aria-hidden="true">{c.expired ? <LinkSimple size={18} weight="bold" /> : c.label.charAt(0).toUpperCase()}</span>
                      <div><b>{c.label}</b><small>{c.expired ? 'Lien expiré, demande-lui le nouveau' : n ? `${n} ménage${pl(n)} sur deux semaines` : 'Aucun ménage d’ici deux semaines'}</small></div>
                      {c.expired
                        ? <button type="button" className="mn-b l" onClick={() => setFen({ k: 'expire', nom: c.label })}>Écrire</button>
                        : <button type="button" className="mn-r p" disabled={pending} onClick={() => retirerLien(c)} aria-label={`Retirer le planning de ${c.label}`} title="Retirer"><Trash size={18} weight="bold" /></button>}
                    </li>
                  )
                })}
              </ul>
            )}
          <div className="mn-pied">
            <button type="button" onClick={() => setFen({ k: 'lien' })}><LinkSimple size={24} weight="duotone" /><b>Ajouter un planning</b><small>Le message pour demander le lien est prêt</small></button>
          </div>
        </section>
      </div>
      {annuaire && <Annuaire {...annuaire} />}
    </div>
  )
}

function Fil({ lignes }: { lignes: Array<{ id: string; jour: string; heure: string; nom: string; sous: string; on: boolean; ok: boolean; r: boolean }> }) {
  return (
    <ul className="mn-fil">
      {lignes.map((l, i) => (
        <li key={l.id} className={l.on ? 'on' : l.ok ? 'ok' : undefined} style={{ ['--n' as string]: i }}>
          <span className="h">{l.jour && <i>{l.jour}</i>}{l.heure}</span>
          <div style={{ minWidth: 0 }}><b>{l.nom}</b>{l.sous && <span className="s">{l.sous}</span>}</div>
          {l.ok ? <CheckCircle size={20} weight="fill" /> : l.r ? <Lightning size={19} weight="fill" /> : null}
        </li>
      ))}
    </ul>
  )
}

/** Compte tout neuf : coller un lien, le demander, ou noter soi-même */
function Neuf({ today, manuelsOk }: { today: string; manuelsOk: boolean }) {
  const [lien, setLien] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <>
      <section className="hh-c hh-hero pp-hero mn-hero">
        <div>
          <h1 className="hh-h1">Tes ménages, <em>tout seuls</em></h1>
          <p>Colle le lien d’un client : ses départs deviennent tes ménages, à jour après chaque réservation.</p>
          <form className="mn-colle" onSubmit={async e => {
            e.preventDefault()
            setBusy(true); setError(null)
            const res = await addPlanningLink(lien, '').catch(() => ({ error: 'Pas de connexion. Réessaie dans un instant.' }))
            setBusy(false)
            if ('error' in res) setError(res.error)
          }}>
            <LinkSimple size={19} />
            <input value={lien} onChange={e => setLien(e.target.value)} placeholder="Colle le lien ici" aria-label="Lien du planning de ton client" autoCapitalize="off" autoCorrect="off" />
            <button type="submit" className="mn-b y" disabled={busy || !lien.trim()}>{busy ? 'Un instant…' : 'Ajouter'}</button>
          </form>
          {error && <p className="mn-err" role="alert">{error}</p>}
        </div>
        <Fil lignes={[
          { id: '1', jour: '', heure: '9 h', nom: 'Les Lilas', sous: 'Exemple, déjà fait', on: false, ok: true, r: false },
          { id: '2', jour: '', heure: '11 h', nom: 'Studio Bellecour', sous: 'Exemple, à faire', on: true, ok: false, r: true },
          { id: '3', jour: '', heure: '15 h', nom: 'La Perle', sous: 'Exemple', on: false, ok: false, r: false },
        ]} />
      </section>
      <div className={manuelsOk ? 'pp-two' : undefined}>
        <section className="hh-c" style={{ display: 'flex', flexDirection: 'column' }}>
          <span className="hh-ic y"><WhatsappLogo size={18} weight="bold" /></span>
          <div className="hh-ct">Demande le lien à ton client</div>
          <div className="mn-bulle">{MSG_LIEN}</div>
          <ol className="mn-etapes">
            {['Ton client copie son lien en un clic.', 'Il te le renvoie par message.', 'Tu le colles en haut de cette page.'].map((x, i) => <li key={x}><i>{i + 1}</i><span style={{ alignSelf: 'center' }}>{x}</span></li>)}
          </ol>
          <EnvoyerMessage texte={MSG_LIEN} />
        </section>
        {manuelsOk && (
          <section className="hh-c">
            <span className="hh-ic"><Broom size={18} weight="bold" /></span>
            <div className="hh-ct">Il n’a pas Guidhôte ?</div>
            <p className="hh-note" style={{ marginBottom: 14 }}>Note ses ménages toi-même. Ils se rangent dans la même semaine que les autres.</p>
            <NoterForm today={today} />
          </section>
        )}
      </div>
    </>
  )
}

/** L'équipe utilise l'app sans être dans l'annuaire : lui proposer sa fiche (05/10/2026) */
function Annuaire({ hasFiche, founderLeft }: { hasFiche: boolean; founderLeft: number }) {
  return (
    <div className="pp-tip mn-tip">
      <Storefront size={24} weight="duotone" />
      <div><b style={{ fontWeight: 600 }}>D’autres hôtes cherchent une équipe près de chez eux.</b> Avec ta fiche dans l’annuaire, ils t’écrivent directement, sans commission.{' '}
        {founderLeft > 0 ? `39,98 € par an, à vie, pour les ${founderLeft} dernière${pl(founderLeft)} place${pl(founderLeft)} Fondateur` : '79,98 € par an'}, TVA non applicable.</div>
      <Link href={hasFiche ? '/dashboard/ma-fiche-menage' : '/dashboard/creer-fiche-menage'} className="mn-b g">{hasFiche ? 'Terminer ma fiche' : 'Créer ma fiche'}</Link>
    </div>
  )
}
