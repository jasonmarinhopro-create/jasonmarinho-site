'use client'

// Espace Formations, la bibliothèque (22/12/2026, maquettes validées par
// Jason : « l'idée de la bibliothèque avec les livres, c'est génial »).
// Une formation = un livre en papier découpé. 4 onglets : Aujourd'hui,
// Parcours (revenu le 23/12/2026), Formations, Moi. Pas d'icône décorative ni de petite carte à compteur.
// Changer d'onglet ne recharge pas la page (adresse mise à jour sur place).
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Sun, Path, Books, UserCircle } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'
import InlineStyle from '@/components/ui/InlineStyle'
import BookCover, { BOOK_CSS } from '@/components/formations/BookCover'
import { couvertureDe } from '@/lib/formations/couvertures'
import { PARCOURS, dureeParcours, getParcoursBySlug, parcoursActuel } from '@/lib/formations/parcours'
import { OBJECTIFS } from '@/lib/formations/objectifs'
import { HUB_TABS, tabFrom, type HubData, type HubFormation, type HubTab } from './types'

const TAB_ICONS: Record<HubTab, typeof Sun> = { aujourdhui: Sun, parcours: Path, catalogue: Books, moi: UserCircle }
const hrefOf = (slug: string, id?: number) => `/dashboard/formations/${slug}${id ? `?lecon=${id}` : ''}`
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`
const paris = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...o }).format(new Date(iso))

/** Dernier mot du titre en jaune italique (les deux derniers s'il est court) */
function Titre({ text }: { text: string }) {
  const w = text.split(' ')
  const n = w.length > 2 && w[w.length - 1].length < 5 ? 2 : 1
  if (w.length <= n) return <>{text}</>
  return <>{w.slice(0, -n).join(' ')} <em>{w.slice(-n).join(' ')}</em></>
}

export default function FormationsHub({ data, initialTab, revision, suggest }: {
  data: HubData
  initialTab: HubTab
  revision: React.ReactNode
  suggest: React.ReactNode
}) {
  const [tab, setTab] = useState<HubTab>(initialTab)
  const sp = useSearchParams()

  // L'onglet suit l'adresse (24/11/2026), liens internes et bouton Retour
  useEffect(() => { setTab(tabFrom(sp?.get('onglet'))) }, [sp])
  useEffect(() => {
    const onPop = () => setTab(tabFrom(new URLSearchParams(window.location.search).get('onglet')))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const urlOf = (t: HubTab) => `/dashboard/formations${t === 'aujourdhui' ? '' : `?onglet=${t}`}`
  function go(t: HubTab) {
    setTab(t)
    window.history.pushState({}, '', window.location.pathname + (t === 'aujourdhui' ? '' : `?onglet=${t}`))
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="fh">
      <InlineStyle css={BOOK_CSS + CSS} />
      {/* Onglets dans l'en-tête, comme les autres espaces : 10 px sous lui (23/12/2026) */}
      <HubTabBar
        label="Sections des formations"
        tabs={HUB_TABS.map(t => ({ href: urlOf(t.key), label: t.label, hint: t.label, Icon: TAB_ICONS[t.key], active: tab === t.key, prefetch: false, onSelect: () => go(t.key) }))}
      />
      <div className="fh-body" key={tab}>
        {tab === 'aujourdhui' && <Today data={data} revision={revision} goTab={go} />}
        {tab === 'parcours' && <Parcours data={data} demande={sp?.get('p') ?? null} />}
        {tab === 'catalogue' && <Catalogue data={data} suggest={suggest} />}
        {tab === 'moi' && <Moi data={data} goTab={go} />}
      </div>
    </div>
  )
}

/* ───────────────────────── Un livre et sa légende ───────────────────────── */

function etat(f: HubFormation): { t: string; on?: boolean } {
  if (f.locked) return { t: 'Avec la formule Standard' }
  if (f.progress >= 100) return { t: 'Terminée' }
  if (f.done > 0) return { t: `${f.done} sur ${f.lessons}`, on: true }
  if (f.isNew) return { t: `Nouveau, ${f.duration}`, on: true }
  return { t: f.duration }
}

function Livre({ f }: { f: HubFormation }) {
  const e = etat(f)
  return (
    <Link href={hrefOf(f.slug)} className="fh-l" title={f.title}>
      <BookCover slug={f.slug} titre={f.title} />
      <span className="fh-l-t"><span className="fh-sr">{f.title} : </span>{couvertureDe(f.slug).resultat || f.title}</span>
      <span className={`fh-m${e.on ? ' on' : ''}`}>{e.t}</span>
    </Link>
  )
}

/* ───────────────────────── Aujourd'hui ───────────────────────── */

const SITUATIONS = [
  { t: "Je n'ai pas encore ouvert", s: "Ce qu'il faut déclarer", slug: 'fiscalite-reglementation-lcd-france-2026' },
  { t: 'Je viens de publier', s: 'Une annonce qui donne envie', slug: 'optimiser-annonce-airbnb' },
  { t: 'Je loue depuis un moment', s: 'Gagner plus par nuit', slug: 'tarification-dynamique' },
  { t: "Je gère pour d'autres", s: 'Tes premiers propriétaires', slug: 'creer-conciergerie-lcd' },
]

function Today({ data, revision, goTab }: { data: HubData; revision: React.ReactNode; goTab: (t: HubTab) => void }) {
  const get = (s: string) => data.formations.find(f => f.slug === s)
  const h = data.heroSlug ? get(data.heroSlug) : undefined
  const planned = data.actions.filter(a => !a.doneAt && a.dueAt).slice(0, 2)
  const suite = data.nextSlugs.map(get).filter((f): f is HubFormation => !!f)
  const situations = SITUATIONS.filter(x => get(x.slug))
  const started = !!h && h.done > 0

  return (
    <>
      {h && h.next ? (
        <section className="fh-p fh-hero">
          <div className="fh-hero-b">
            <div>
              <p className="fh-hero-k">{data.isNewMember ? `Bienvenue${data.firstName ? ` ${data.firstName}` : ''}` : started ? 'Reprends où tu en étais' : 'Ton prochain livre'}</p>
              <h1><Titre text={h.next.title} /></h1>
              <p className="fh-hero-d">{started ? `Leçon ${h.next.index} sur ${h.lessons}, ${h.next.duration}.` : `Première leçon, ${h.next.duration}.`} {couvertureDe(h.slug).titre || h.title}.</p>
            </div>
            <div>
              {started && (
                <div className="fh-seg" role="img" aria-label={`${h.done} leçons faites sur ${h.lessons}`}>
                  {Array.from({ length: h.lessons }, (_, i) => <i key={i} className={i < h.done ? 'd' : ''} />)}
                </div>
              )}
              <div className="fh-hero-a">
                <Link href={hrefOf(h.slug, h.next.id)} className="fh-y">{started ? 'Reprendre' : 'Commencer'}</Link>
                <Link href={hrefOf(h.slug)} className="fh-hero-l">Voir le programme</Link>
              </div>
            </div>
          </div>
          <Link href={hrefOf(h.slug)} className="fh-hero-c" aria-label={h.title}><BookCover slug={h.slug} titre={h.title} big /></Link>
        </section>
      ) : (
        <section className="fh-p fh-hero solo">
          <div className="fh-hero-b">
            <div>
              <p className="fh-hero-k">Ta bibliothèque</p>
              <h1>Choisis ton <em>prochain livre</em></h1>
            </div>
            <div className="fh-hero-a"><button type="button" className="fh-y" onClick={() => goTab('catalogue')}>Voir les formations</button></div>
          </div>
        </section>
      )}

      {data.isNewMember && situations.length > 0 && (
        <section className="fh-p">
          <h2 className="fh-h2">Tu préfères partir d&apos;ailleurs ?</h2>
          <p className="fh-m">Choisis ta situation, je t&apos;ouvre la bonne formation.</p>
          <div className="fh-sit">
            {situations.map(x => (
              <Link key={x.slug} href={hrefOf(x.slug)}><b>{x.t}</b><span className="fh-m">{x.s}</span></Link>
            ))}
          </div>
        </section>
      )}

      {suite.length > 0 && (
        <section className="fh-p">
          <div className="fh-sh">
            <h2 className="fh-h2">{data.isNewMember ? 'Bien démarrer' : 'Et après ?'}</h2>
            <button type="button" className="fh-lk" onClick={() => goTab('catalogue')}>Toutes les formations</button>
          </div>
          <p className="fh-m">{data.hasLogement ? 'Choisies pour ta situation' : 'Une idée de par où continuer'}</p>
          <div className="fh-row">{suite.map(f => <Livre key={f.slug} f={f} />)}</div>
        </section>
      )}

      <div className="fh-duo">
        {data.signal && (
          <Link href={data.signal.href} className="fh-p fh-sable">
            <span className="fh-sable-m">Repéré dans ton activité, {data.signal.minutes} min</span>
            <span className="fh-h2">{data.signal.titre}</span>
            <span className="fh-sable-m">{data.signal.detail}</span>
          </Link>
        )}
        {planned.map((a, i) => (
          <Link key={i} href={a.href ?? '/dashboard/formations?onglet=moi'} prefetch={false} className="fh-p fh-pl">
            <span className="fh-m">Prévu {paris(a.dueAt!, { weekday: 'long', day: 'numeric', month: 'long' })} à {paris(a.dueAt!, { hour: '2-digit', minute: '2-digit' })}</span>
            <span className="fh-h2">{a.title}</span>
            <span className="fh-lk">Le faire</span>
          </Link>
        ))}
        {revision}
      </div>
    </>
  )
}

/* ───────────────────────── Parcours ───────────────────────── */

const CLE_PARCOURS = 'jm-parcours'

function Parcours({ data, demande }: { data: HubData; demande: string | null }) {
  const [choisi, setChoisi] = useState<string | null>(demande)
  // Dernier parcours ouvert, gardé sur cet appareil
  useEffect(() => {
    if (demande) return
    try { setChoisi(window.localStorage.getItem(CLE_PARCOURS)) } catch { /* stockage refusé */ }
  }, [demande])

  function choisir(slug: string) {
    setChoisi(slug)
    try { window.localStorage.setItem(CLE_PARCOURS, slug) } catch { /* stockage refusé */ }
    window.history.replaceState({}, '', `${window.location.pathname}?onglet=parcours`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const livres = (slugs: string[]) => slugs.map(s => data.formations.find(f => f.slug === s)).filter((f): f is HubFormation => !!f)
  const p = getParcoursBySlug(choisi) ?? parcoursActuel(data.formations)
  const mes = livres(p.formations)
  const finis = mes.filter(f => f.progress >= 100).length
  const cur = mes.find(f => f.progress < 100)
  const etatDe = (f: HubFormation) => f.progress >= 100 ? 'Terminée' : f.done > 0 ? `${f.done} ${f.done > 1 ? 'leçons' : 'leçon'} sur ${f.lessons}` : f.locked ? 'Avec la formule Standard' : f === cur ? 'À commencer' : 'Ensuite'

  return (
    <>
      <section className="fh-p fh-g" key={p.slug}>
        <p className="fh-hero-k">Ton parcours</p>
        <div className="fh-pa-h">
          <h1>{p.titre} <em>{p.accent}</em></h1>
          <p>{finis > 0 ? `${plural(finis, 'livre')} terminé${finis > 1 ? 's' : ''} sur ${mes.length}` : dureeParcours(mes.map(f => f.duration))}</p>
        </div>
        <div className="fh-pa-l" style={{ ['--n' as string]: mes.length }}>
          {mes.map(f => (
            <Link key={f.slug} href={hrefOf(f.slug)} className={f === cur ? 'on' : ''} title={f.title}>
              <span className="fh-pa-b"><BookCover slug={f.slug} titre={f.title} /></span>
              <span className="fh-sr">{f.title} : </span>
              <span className="fh-pa-s" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, f.progress))}%` }} /></span>
              <span className="fh-pa-t">{etatDe(f)}</span>
            </Link>
          ))}
        </div>
        <div className="fh-hero-a">
          {cur ? (
            <>
              <Link href={hrefOf(cur.slug, cur.locked ? undefined : cur.next?.id)} className="fh-y">{cur.locked ? 'Voir la formation' : cur.done > 0 || finis > 0 ? 'Reprendre' : 'Commencer'}</Link>
              {!cur.locked && cur.next && <span className="fh-pa-n">{cur.next.title}, {cur.next.duration}</span>}
            </>
          ) : <span className="fh-pa-n">Bravo, tu as terminé tout ce parcours.</span>}
        </div>
      </section>

      <div className="fh-pa-i">
        <h2 className="fh-h2">Les autres parcours</h2>
        <p className="fh-m">Change quand tu veux, tes leçons faites restent comptées.</p>
      </div>
      <div className="fh-pa-o">
        {PARCOURS.filter(x => x.slug !== p.slug).map(x => {
          const l = livres(x.formations)
          return (
            <button key={x.slug} type="button" className="fh-p" onClick={() => choisir(x.slug)}>
              <span className="fh-fan" aria-hidden="true">
                {l.map((f, i) => {
                  const d = i - (l.length - 1) / 2
                  return <span key={f.slug} style={{ transform: `translateY(${Math.abs(d) * 3}px) rotate(${d * 3}deg)`, zIndex: 9 - i }}><BookCover slug={f.slug} titre="" /></span>
                })}
              </span>
              <span className="fh-h2">{x.titre} {x.accent}</span>
              <span className="fh-pa-p">{x.pour}</span>
              <span className="fh-m">{dureeParcours(l.map(f => f.duration))}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/* ───────────────────────── Formations ───────────────────────── */

function Catalogue({ data, suggest }: { data: HubData; suggest: React.ReactNode }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const list = useMemo(() => {
    const rang = (f: HubFormation) => (f.done > 0 && f.progress < 100 ? 0 : 1)
    return data.formations
      .filter(f => (filter === 'all' || f.objectifKey === filter)
        && (!q.trim() || norm(`${f.title} ${couvertureDe(f.slug).titre} ${couvertureDe(f.slug).resultat} ${f.objectif} ${f.description}`).includes(norm(q.trim()))))
      .sort((a, b) => rang(a) - rang(b))
  }, [data.formations, filter, q])

  return (
    <>
      <section className="fh-p fh-cat">
        <div className="fh-cat-h">
          <h1>Que veux-tu régler ?</h1>
          <input id="formations-recherche" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Prix, avis, Google…" aria-label="Rechercher une formation" />
        </div>
        <div className="fh-fil" role="group" aria-label="Filtrer les formations">
          <button type="button" className={filter === 'all' ? 'on' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Tout</button>
          {OBJECTIFS.map(o => <button key={o.key} type="button" className={filter === o.key ? 'on' : ''} aria-pressed={filter === o.key} onClick={() => setFilter(o.key)}>{o.label}</button>)}
        </div>
        {list.length ? <div className="fh-grid">{list.map(f => <Livre key={f.slug} f={f} />)}</div>
          : <p className="fh-m">Aucune formation ne correspond. Essaie un autre mot.</p>}
        {data.plan === 'decouverte' && (
          <p className="fh-m fh-plan">Avec la formule Découverte, tu peux ouvrir 2 formations. <Link href="/dashboard/abonnement" className="fh-lk">Passer en Standard</Link></p>
        )}
      </section>
      <section className="fh-p">
        <h2 className="fh-h2">Une formation te manque ?</h2>
        <p className="fh-m" style={{ marginBottom: 14 }}>Dis-moi ce qui t&apos;aiderait : je lis chaque demande avant d&apos;écrire la prochaine.</p>
        {suggest}
      </section>
    </>
  )
}

/* ───────────────────────── Moi ───────────────────────── */

function Moi({ data, goTab }: { data: HubData; goTab: (t: HubTab) => void }) {
  const finished = data.formations.filter(f => f.progress >= 100).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const reading = data.formations.filter(f => f.done > 0 && f.progress < 100).sort((a, b) => b.progress - a.progress)
  const st = data.stats
  // Jamais de zéro affiché seul (docs/claude/design-app.md)
  const chiffres = [
    st.prixMinimum ? { v: `${st.prixMinimum} €`, l: 'ton prix minimum' } : null,
    st.lessons ? { v: String(st.lessons), l: st.lessons > 1 ? 'leçons terminées' : 'leçon terminée' } : null,
    finished.length ? { v: String(finished.length), l: finished.length > 1 ? 'attestations' : 'attestation' } : null,
    st.actionsDone ? { v: String(st.actionsDone), l: st.actionsDone > 1 ? 'actions faites' : 'action faite' } : null,
    st.goodPct ? { v: `${st.goodPct} %`, l: 'de bonnes réponses' } : null,
  ].filter((x): x is { v: string; l: string } => !!x).slice(0, 4)
  const notes = data.saved.filter(s => s.kind === 'note')
  const gardees = data.saved.filter(s => s.kind !== 'note')
  const faites = data.actions.filter(a => a.doneAt).slice(0, 6)

  return (
    <>
      <section className="fh-p fh-g">
        <p className="fh-hero-k">Ce que tu as déjà réglé</p>
        {chiffres.length ? (
          <div className="fh-nums">{chiffres.map(c => <div key={c.l}><b>{c.v}</b><span>{c.l}</span></div>)}</div>
        ) : <h1 className="fh-vide">Ta première leçon s&apos;affichera ici</h1>}
      </section>

      <section className="fh-p">
        <h2 className="fh-h2">Ton étagère</h2>
        <p className="fh-m">{finished.length || reading.length
          ? [finished.length ? `${plural(finished.length, 'livre')} terminé${finished.length > 1 ? 's' : ''}` : '', reading.length ? `${reading.length} en cours` : ''].filter(Boolean).join(', ')
          : 'Elle se remplit à chaque formation commencée.'}</p>
        <div className="fh-grid">
          {reading.map(f => (
            <div key={f.slug}>
              <Link href={hrefOf(f.slug)} aria-label={f.title}><BookCover slug={f.slug} titre={f.title} /></Link>
              <p className="fh-l-t">{f.done} {f.done > 1 ? 'leçons' : 'leçon'} sur {f.lessons}</p>
              <Link href={hrefOf(f.slug, f.next?.id)} className="fh-lk">Reprendre</Link>
            </div>
          ))}
          {finished.map(f => (
            <div key={f.slug}>
              <Link href={hrefOf(f.slug)} aria-label={f.title}><BookCover slug={f.slug} titre={f.title} /></Link>
              <p className="fh-l-t">{f.completedAt ? `Terminée le ${paris(f.completedAt, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Terminée'}</p>
              <Link href={`/dashboard/formations/attestation/${f.slug}`} prefetch={false} className="fh-lk">Voir l&apos;attestation</Link>
            </div>
          ))}
          <button type="button" className="fh-add" onClick={() => goTab('catalogue')}>Choisir ton prochain livre</button>
        </div>
      </section>

      <div className="fh-duo">
        <section className="fh-p">
          <h2 className="fh-h2">Tes notes</h2>
          {notes.length ? notes.map((n, i) => (
            <Link key={i} href={n.href} className="fh-li"><span className="fh-note">{n.label}</span><span className="fh-m">{n.sub}</span></Link>
          )) : <p className="fh-m fh-e">À la fin de chaque leçon, tu peux écrire une note. Elle t&apos;attendra ici.</p>}
        </section>
        <section className="fh-p">
          <h2 className="fh-h2">Gardées pour plus tard</h2>
          {gardees.length ? gardees.slice(0, 10).map((g, i) => (
            <Link key={i} href={g.href} className="fh-li"><span>{g.label}</span><span className="fh-m">{g.sub}</span></Link>
          )) : <p className="fh-m fh-e">Le marque-page en haut d&apos;une leçon la garde ici.</p>}
        </section>
        {faites.length > 0 && (
          <section className="fh-p">
            <h2 className="fh-h2">Tes actions faites</h2>
            {faites.map((a, i) => <div key={i} className="fh-li"><span>{a.title}</span>{a.formationTitle && <span className="fh-m">{a.formationTitle}</span>}</div>)}
          </section>
        )}
      </div>
    </>
  )
}

const CSS = `
.fh { padding: 20px var(--dash-page-px) 48px; display: flex; flex-direction: column; color: var(--text); font-size: 15px; line-height: 1.5; --rb: #0A5A4A; --rt: #fff; --rm: rgba(255,255,255,.8); }
[data-theme=light] .fh { --rb: #EFE6D2; --rt: #0B2A22; --rm: #4a5a50; }
.fh p, .fh h1, .fh h2 { margin: 0; }
.fh h1, .fh h2 { text-wrap: balance; }
.fh a { color: inherit; text-decoration: none; }
.fh button { font: inherit; color: inherit; border: 0; background: none; padding: 0; cursor: pointer; text-align: left; }
.fh a:focus-visible, .fh button:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 4px; border-radius: 6px; }
.fh-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.fh-body { display: flex; flex-direction: column; gap: 10px; min-width: 0; animation: fhIn .3s ease both; }
@keyframes fhIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.fh-p { background: var(--panel-bg); border: 1px solid var(--panel-border); border-radius: 20px; padding: 30px 32px 32px; min-width: 0; }
.fh-hero, .fh-g { color: #fff; border: 0; background: linear-gradient(155deg, #0A5A4A 0%, #004C3F 45%, #00261F 100%); padding: 36px 40px; overflow: hidden; }
[data-theme=dark] .fh-hero, [data-theme=dark] .fh-g { box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); }
.fh-hero { display: grid; grid-template-columns: minmax(0, 1fr) clamp(200px, 24vw, 290px); gap: 44px; }
.fh-hero.solo { grid-template-columns: minmax(0, 1fr); }
.fh-hero-b { display: flex; flex-direction: column; justify-content: space-between; gap: 28px; min-width: 0; }
.fh-hero-k { color: rgba(255,255,255,.76); }
.fh-hero h1, .fh-vide { font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(38px, 4vw, 54px); line-height: 1.07; letter-spacing: -.015em; margin: 12px 0 14px; color: #fff; max-width: 17ch; overflow-wrap: break-word; }
.fh-hero h1 em { color: #FFD56B; }
.fh .fh-vide { font-size: clamp(26px, 3vw, 36px); max-width: none; margin: 12px 0 0; }
.fh-hero-d { font-size: 16px; color: rgba(255,255,255,.86); max-width: 46ch; }
.fh-hero-c { display: block; }
.fh-seg { display: flex; gap: 4px; }
.fh-seg i { flex: 1; height: 5px; border-radius: 9px; background: rgba(255,255,255,.2); }
.fh-seg i.d { background: #FFD56B; }
.fh-hero-a { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-top: 24px; }
.fh .fh-y { display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 26px; border-radius: 99px; background: #FFD56B; color: #3A2C00; font-weight: 600; white-space: nowrap; transition: filter .2s, transform .2s; }
.fh .fh-y:hover { filter: brightness(1.05); transform: translateY(-1px); }
.fh .fh-hero-l { font-size: 14.5px; color: rgba(255,255,255,.88); padding: 10px 0; }
.fh-hero-l:hover { text-decoration: underline; text-underline-offset: 4px; }
.fh-h2 { display: block; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 24px; letter-spacing: -.015em; line-height: 1.2; text-wrap: balance; }
.fh-m { display: block; color: var(--text-3); font-size: 14px; }
.fh-m.on { color: var(--accent-text); font-weight: 600; }
.fh .fh-lk { color: var(--accent-text); font-weight: 600; font-size: 14px; }
.fh-lk:hover { text-decoration: underline; text-underline-offset: 4px; }
.fh-sh { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.fh-sh .fh-lk { white-space: nowrap; }
.fh-h2 + .fh-m, .fh-sh + .fh-m { margin-top: 4px; }
.fh-l { display: block; min-width: 0; }
.fh-l-t { display: block; position: relative; font-weight: 600; font-size: 14.5px; line-height: 1.35; margin-top: 16px !important; }
.fh-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; margin-top: 20px; }
.fh-row > :nth-child(n+5) { display: none; }
@media (min-width: 1500px) { .fh-row { grid-template-columns: repeat(6, minmax(0, 1fr)); } .fh-row > :nth-child(n+5) { display: block; } }
.fh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(164px, 1fr)); gap: 32px 18px; margin-top: 24px; }
.fh-cat { padding: 34px 34px 36px; }
.fh-cat-h { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px 24px; }
.fh-cat h1 { font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(33px, 3.6vw, 46px); line-height: 1.1; letter-spacing: -.015em; }
.fh-cat input { width: 240px; max-width: 100%; height: 44px; padding: 0 18px; border-radius: 99px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font: inherit; font-size: 15px; }
.fh-fil { display: flex; gap: 4px 26px; margin-top: 14px; font-size: 15.5px; overflow-x: auto; scrollbar-width: none; }
.fh-fil::-webkit-scrollbar { display: none; }
.fh .fh-fil button { color: var(--text-3); white-space: nowrap; padding: 8px 0; }
.fh .fh-fil button.on { color: var(--accent-text); font-weight: 600; }
.fh-cat > .fh-m { margin-top: 24px; }
.fh-sit { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 18px; }
.fh-sit a { display: flex; flex-direction: column; justify-content: space-between; gap: 10px; padding: 18px; border-radius: 16px; background: var(--tile-bg); border: 1px solid var(--panel-border); transition: border .2s; }
.fh-sit a:hover { border: 1px solid var(--accent-text); }
.fh-sit b { font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 19px; line-height: 1.25; }
.fh-duo { display: flex; flex-wrap: wrap; gap: 10px; }
.fh-duo > * { flex: 1 1 min(100%, 380px); }
.fh-duo:empty { display: none; }
.fh-sable, .fh-pl { display: flex; flex-direction: column; gap: 10px; }
.fh .fh-sable { background: var(--rb); color: var(--rt); border: 0; }
.fh-sable-m { font-size: 14px; color: var(--rm); }
.fh-nums { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; margin-top: 18px; }
.fh-nums b { display: block; font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(38px, 4.2vw, 54px); line-height: 1.1; white-space: nowrap; }
.fh-nums div:first-child b { color: #FFD56B; }
.fh-nums span { font-size: 14.5px; color: rgba(255,255,255,.82); }
.fh .fh-add { align-self: start; display: grid; place-items: center; aspect-ratio: 3/4; margin: 0 6px 6px 0; padding: 14px; text-align: center; border: 1.5px dashed var(--border); border-radius: 8px; color: var(--text-2); font-family: var(--font-fraunces), serif; font-size: 18px; line-height: 1.25; }
.fh .fh-add:hover { border: 1.5px dashed var(--accent-text); color: var(--accent-text); }
.fh-pa-h { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 10px 24px; }
.fh-pa-h h1 { font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(35px, 4vw, 50px); line-height: 1.07; letter-spacing: -.015em; margin: 10px 0 0; max-width: 13em; }
.fh-pa-h em { color: #FFD56B; }
.fh-pa-h p { font-size: 15.5px; color: rgba(255,255,255,.86); padding-bottom: 6px; }
.fh-pa-l { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 230px)); gap: 26px; margin-top: 34px; }
.fh-pa-l > a { display: block; min-width: 0; }
.fh-pa-b { display: block; border-radius: 7px; }
.fh-pa-l > .on .fh-pa-b { outline: 2px solid #FFD56B; outline-offset: 8px; }
.fh-pa-l > a:hover .bk { transform: translateY(-4px); }
.fh-pa-s { display: block; height: 5px; border-radius: 9px; margin-top: 22px; background: rgba(255,255,255,.22); overflow: hidden; }
.fh-pa-s i { display: block; height: 100%; border-radius: 9px; background: #FFD56B; }
.fh-pa-t { display: block; margin-top: 9px; font-size: 14.5px; color: rgba(255,255,255,.88); }
.fh-pa-l > .on .fh-pa-t { color: #FFD56B; font-weight: 600; }
.fh-pa-n { font-size: 14.5px; color: rgba(255,255,255,.86); }
.fh-pa-i { padding: 24px 4px 8px; }
.fh-pa-o { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.fh .fh-pa-o > button { display: flex; flex-direction: column; background: var(--panel-bg); border: 1px solid var(--panel-border); padding: 28px 30px; transition: border .2s; }
.fh .fh-pa-o > button:hover { border: 1px solid var(--accent-text); }
.fh-fan { display: flex; padding: 6px 0 24px 4px; }
.fh-fan > span { position: relative; flex: 0 1 104px; min-width: 0; }
.fh-fan > span + span { margin-left: -34px; }
.fh-fan .bk-t { display: none; }
.fh-pa-p { color: var(--text-2); margin-top: 6px; }
.fh-pa-p + .fh-m { margin-top: 12px; }
.fh-li { display: block; padding: 12px 0; border-top: 1px solid var(--line-soft); overflow-wrap: anywhere; }
.fh-h2 + .fh-li { border-top: 0; margin-top: 6px; }
a.fh-li:hover { color: var(--accent-text); }
.fh-note { display: block; font-family: var(--font-fraunces), serif; font-size: 18px; line-height: 1.4; white-space: pre-line; }
.fh-e { margin-top: 10px !important; max-width: 46ch; }
@media (max-width: 900px) {
  .fh-sit { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 767px) {
  .fh { padding: 8px 16px 32px; }
  .fh-p { padding: 24px 20px; }
  .fh-hero { grid-template-columns: minmax(0, 1fr); gap: 22px; padding: 22px 20px 26px; }
  .fh-hero-c { order: -1; width: 150px; }
  .fh-hero h1 { font-size: 35px; }
  .fh-cat { padding: 24px 18px; }
  .fh-cat input { width: 100%; }
  .fh-fil { margin-right: -18px; padding-right: 18px; gap: 4px 20px; }
  .fh-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 14px; }
  .fh-row { display: flex; gap: 14px; overflow-x: auto; margin-right: -20px; padding: 6px 20px 18px 0; scrollbar-width: none; scroll-snap-type: x proximity; }
  .fh-row::-webkit-scrollbar { display: none; }
  .fh-row > *, .fh-row > :nth-child(n+5) { display: block; flex: 0 0 150px; scroll-snap-align: start; }
  .fh-pa-l { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 18px; margin-top: 26px; }
  .fh-pa-o { grid-template-columns: minmax(0, 1fr); }
  .fh .fh-pa-o > button { padding: 22px 20px; }
  .fh-fan > span { flex: 0 1 84px; }
  .fh-fan > span + span { margin-left: -28px; }
  .fh-sit { grid-template-columns: minmax(0, 1fr); }
  .fh-nums { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 14px; }
}
@media (prefers-reduced-motion: reduce) { .fh-body { animation: none; } }
`
