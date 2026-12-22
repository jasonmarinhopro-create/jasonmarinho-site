'use client'

// Page d'un réseau dans Admin > Réseaux sociaux (22/12/2026) : on y arrive en
// cliquant sur sa carte de l'accueil. En-tête (objectif, rythme, comptes,
// reconnecter), puis les onglets du réseau seul : statistiques, publications,
// commentaires, consignes. Pinterest a ses propres onglets (épingles, consignes).

import { ArrowLeft, ArrowClockwise, Plus, X, ChartBar, Rows, ChatsCircle, ListChecks, PushPin, FilmSlate, Microphone, Lightbulb, CheckCircle, WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import type { PinRow, VideoRow } from '@/lib/social/cm-docs'
import { VOIX_TEXTES, estTon } from '@/lib/social/voix'
import { PLATFORM_META, SPACES, SPACE_WEEK, SPACE_FACTS, type Space } from './constants'
import { SpaceIcons, parisDay, type VisitRow } from './SocialHome'
import type { SocialAccountRow } from './SocialAdmin'

export type SpaceTab = 'stats' | 'publications' | 'comments' | 'consignes' | 'epingles' | 'videos' | 'voix' | 'topos'

export function spaceTabs(space: Space): Array<[SpaceTab, string, typeof ChartBar]> {
  if (space === 'pinterest') return [['epingles', 'Épingles', PushPin], ['consignes', 'Consignes', ListChecks]]
  if (space === 'youtube') return [['videos', 'Vidéos', FilmSlate], ['voix', 'Ma voix', Microphone], ['stats', 'Statistiques', ChartBar], ['publications', 'Shorts', Rows], ['topos', 'Comprendre', Lightbulb], ['consignes', 'Consignes', ListChecks]]
  return [['stats', 'Statistiques', ChartBar], ['publications', 'Publications', Rows], ['comments', 'Commentaires', ChatsCircle], ['consignes', 'Consignes', ListChecks]]
}

export function SpaceHeader({ space, accounts, tab, onTab, onBack, onDisconnect, busy, waiting }: {
  space: Space
  accounts: SocialAccountRow[]
  tab: SpaceTab
  onTab: (t: SpaceTab) => void
  onBack: () => void
  onDisconnect: (id: string) => void
  busy: boolean
  waiting: number
}) {
  const cfg = SPACES[space]
  const accs = accounts.filter(a => a.status === 'active' && (cfg.networks as string[]).includes(a.platform))
  const now = Date.now()
  return (
    <section className="jm-block sp-head">
      <InlineStyle css={CSS} />
      <button type="button" onClick={onBack} className="sp-back"><ArrowLeft size={14} /> Réseaux sociaux</button>
      <div className="sp-top">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0, flex: '1 1 420px' }}>
          <SpaceIcons space={space} size={44} />
          <div style={{ minWidth: 0 }}>
            <h1 style={st.h1}>{cfg.label}</h1>
            <p style={st.sub}>{cfg.objective} {cfg.rhythm}.</p>
          </div>
        </div>
        <div className="sp-accs">
          {space === 'youtube' ? (
            <span className="sh-pill ok"><CheckCircle size={13} weight="fill" style={{ marginRight: 5 }} />Connecté par Make</span>
          ) : space === 'pinterest' ? (
            <span className="sh-pill ok"><CheckCircle size={13} weight="fill" style={{ marginRight: 5 }} />Flux RSS branché au tableau « Location courte durée : conseils d’hôte »</span>
          ) : <>
            {cfg.networks.map(n => {
              const a = accs.find(x => x.platform === n)
              const days = a?.token_expires_at ? Math.floor((new Date(a.token_expires_at).getTime() - now) / 86_400_000) : null
              const warn = !a || (days !== null && days < 10)
              return (
                <span key={n} className={`sh-pill ${!a ? 'off' : warn ? 'warn' : 'ok'}`} title={days !== null ? `Accès valable encore ${days} jours` : undefined}>
                  {warn ? <WarningCircle size={13} weight="fill" style={{ marginRight: 5 }} /> : <CheckCircle size={13} weight="fill" style={{ marginRight: 5 }} />}
                  {a ? (a.display_name ?? PLATFORM_META[n].label) : `${PLATFORM_META[n].label} non connecté`}
                  {a && days !== null && days < 10 ? ` · ${days < 0 ? 'expiré' : `${days} j`}` : ''}
                  {a && <button type="button" onClick={() => onDisconnect(a.id)} disabled={busy} className="sp-x" aria-label={`Déconnecter ${PLATFORM_META[n].label}`} title="Déconnecter"><X size={11} /></button>}
                </span>
              )
            })}
            {cfg.connect && (
              <a href={cfg.connect} className="sp-btn">{accs.length ? <><ArrowClockwise size={13} /> Reconnecter</> : <><Plus size={13} /> Connecter</>}</a>
            )}
          </>}
        </div>
      </div>
      <div className="soc-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
        {spaceTabs(space).map(([key, label, Icon]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => onTab(key)} className={`soc-tab${tab === key ? ' on' : ''}`}>
            <Icon size={16} weight={tab === key ? 'fill' : 'regular'} /> <span>{label}</span>
            {key === 'comments' && waiting > 0 && <span className="soc-badge">{waiting}</span>}
          </button>
        ))}
      </div>
    </section>
  )
}

const DAYS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']

/** Sections d'APPRENTISSAGES.md (titres ##) avec leurs puces, pour des cartes lisibles. */
export function learningSections(md: string): Array<{ title: string; items: string[] }> {
  const out: Array<{ title: string; items: string[] }> = []
  for (const block of md.split(/\n(?=##\s)/).slice(1)) {
    const [head, ...lines] = block.split('\n')
    const items: string[] = []
    for (const l of lines) {
      const m = /^\s*-\s+(.*)$/.exec(l)
      if (m) items.push(m[1].trim())
      else if (l.trim() && items.length && /^\s{2,}\S/.test(l)) items[items.length - 1] += ` ${l.trim()}`
    }
    out.push({ title: head.replace(/^##\s*/, '').trim(), items: items.map(x => x.replace(/`/g, '')) })
  }
  return out.filter(x => x.items.length)
}

function RichItem({ text }: { text: string }) {
  // « Sujet : suite » : le sujet en gras
  const m = /^([^:]{3,40}) : (.*)$/.exec(text.replace(/\*\*/g, ''))
  return m ? <><b>{m[1]}</b> : {m[2]}</> : <>{text.replace(/\*\*/g, '')}</>
}

export function SpaceConsignes({ space, learnings }: { space: Space; learnings: string | null }) {
  const cfg = SPACES[space]
  const week = SPACE_WEEK[space]
  const facts = SPACE_FACTS[space]
  const sections = learnings ? learningSections(learnings) : []
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>L’objectif de ce réseau</h2>
        <div className="sp-goal">
          <div className="sp-gcard main"><span className="sp-glabel">Ce que je vise</span><p>{cfg.objective}</p></div>
          <div className="sp-gcard"><span className="sp-glabel">Pour qui</span><p>{cfg.audience}</p></div>
          <div className="sp-gcard"><span className="sp-glabel">Ce que je regarde</span><p>{cfg.measure}</p></div>
        </div>
      </section>

      <section className="jm-block" style={st.col}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
          <h2 style={st.title}>La semaine type</h2>
          <span style={st.note}>heure de Paris · préparé la veille par le community manager</span>
        </div>
        <div className="sp-week">
          {DAYS.map((d, k) => {
            const slots = week.filter(w => w.days.includes(k + 1))
            return (
              <div key={d} className={`sp-day${slots.length ? '' : ' empty'}`}>
                <span className="sp-dname">{d}</span>
                {slots.length ? slots.map((w, n) => (
                  <span key={n} className={`sp-slot${w.strong ? ' strong' : ''}`}><b>{w.hour}</b>{w.label}</span>
                )) : <span className="sp-rest">Repos</span>}
              </div>
            )
          })}
        </div>
        {space !== 'pinterest' && space !== 'youtube' && <p style={st.note}>Commentaires : relevés deux fois par jour, réponses écrites au passage de 11 h 37 et publiées dans la foulée.</p>}
      </section>

      <div className="jm-cols2">
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Ce que fait le pilote automatique</h2>
          <ol className="sp-steps">{cfg.consignes.map((c, i) => <li key={i}><span className="sp-num">{i + 1}</span><span>{c}</span></li>)}</ol>
        </section>
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Le savais-tu ?</h2>
          <div className="sp-facts">
            {facts.map((f, i) => (
              <div key={i} className="sp-fact">
                <p>{f.text}</p>
                <a href={f.url} target="_blank" rel="noopener">Source : {f.source}</a>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="jm-block" style={st.col}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
          <h2 style={st.title}>Ce que j’apprends semaine après semaine</h2>
          <span style={st.note}>mis à jour chaque dimanche, tous réseaux</span>
        </div>
        {sections.length ? (
          <div className="sp-learn">
            {sections.map(sec => (
              <div key={sec.title} className="sp-lcard">
                <div className="sp-ltitle">{sec.title}</div>
                <ul className="sh-ul">{sec.items.map((it, i) => <li key={i}><RichItem text={it} /></li>)}</ul>
              </div>
            ))}
          </div>
        ) : <p style={st.note}>Indisponible pour l’instant.</p>}
      </section>
    </div>
  )
}

// Formats de la chaîne. Une règle : ne jamais annoncer comme actif ce qui ne tourne pas encore.
const YT_FORMATS = [
  { nom: 'Le guide', duree: '3 à 8 minutes', role: 'Répond à une question de A à Z. C’est lui qui amène des visites : son lien est cliquable.', cadence: '1 par semaine, le jeudi à 18 h, dès le 7 janvier', etat: 'Lancé', on: true },
  { nom: 'L’extrait', duree: 'moins d’une minute', role: 'Le moment le plus fort du guide, en vertical, qui renvoie vers la vidéo entière.', cadence: '1 par semaine, le samedi à 11 h', etat: 'Suit le guide', on: false },
  { nom: 'Le Reel en Short', duree: '15 à 40 secondes', role: 'Fait découvrir la chaîne, sans travail en plus.', cadence: '2 par semaine à 18 h', etat: 'Actif', on: true },
]
const YT_ETAPES: Array<[string, string]> = [
  ['La question', 'Une question que les hôtes tapent vraiment, prise dans le programme.'],
  ['Le script', 'Écrit à partir de sources officielles, chiffres recalculés.'],
  ['La voix', 'La tienne, reproduite à partir de tes enregistrements. Elle donne le rythme.'],
  ['Les écrans', 'Animés aux couleurs de Guidhôte, contrôlés avant rendu.'],
  ['La mise en ligne', 'Titre, miniature, chapitres et sources, par Make.'],
]

const jourCourt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })

export function YoutubeVideos({ videos, tonsPrets, onVoix }: { videos: VideoRow[]; tonsPrets: string[] | null; onVoix: () => void }) {
  // Ce que Jason a à faire : enregistrer un ton qui manque pour une vidéo à venir
  const manquants = tonsPrets === null ? [] : [...new Set(videos.filter(v => v.etat === 'a_ecrire' && v.date && v.ton && !tonsPrets.includes(v.ton)).map(v => v.ton!))].filter(estTon)
  const premiere = videos.find(v => v.etat === 'a_ecrire' && v.date)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <section className="jm-block yt-todo">
        <div style={{ minWidth: 0, flex: '1 1 340px' }}>
          <h2 style={st.title}>Ce que j’attends de toi</h2>
          <p style={{ ...st.note, fontSize: 14, color: 'var(--text-2)', marginTop: 4 }}>
            {tonsPrets === null ? 'Vérification de tes enregistrements.'
              : manquants.length ? <>Enregistre {manquants.length > 1 ? 'deux tons' : 'un ton'} : <b>{manquants.map(t => VOIX_TEXTES[t].nom.toLowerCase()).join(' et ')}</b>. Une prise de 20 secondes{manquants.length > 1 ? ' chacun' : ''}{premiere?.date ? `, avant le ${jourCourt(premiere.date)}` : ''}.</>
                : 'Rien pour l’instant : tes enregistrements suffisent pour les prochaines vidéos.'}
          </p>
        </div>
        {manquants.length > 0 && <button type="button" className="yt-cta" onClick={onVoix}><Microphone size={18} weight="fill" /> M’enregistrer</button>}
      </section>
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>Le calendrier des vidéos</h2>
        {videos.length === 0 ? <p style={st.note}>Calendrier indisponible pour l’instant.</p> : (
          <ol className="yt-prog">
            {videos.map(v => (
              <li key={v.slug}>
                <span className="yt-date">{v.date ? <>{jourCourt(v.date)}<small>18 h</small></> : 'À dater'}</span>
                <div style={{ minWidth: 0, flex: '1 1 320px' }}>
                  <b>{v.titre}</b>
                  <span style={{ ...st.note, display: 'block', marginTop: 3 }}>Répond à la recherche « {v.question} »{v.note ? `. ${v.note}` : ''}</span>
                </div>
                {v.youtube_id && <a className="yt-lien" href={v.etat === 'en_ligne' ? `https://youtu.be/${v.youtube_id}` : `https://studio.youtube.com/video/${v.youtube_id}/edit`} target="_blank" rel="noopener">{v.etat === 'en_ligne' ? 'Voir la vidéo' : 'Voir dans YouTube Studio'}</a>}
                <span className={`sh-pill ${v.etat === 'pilote' || v.etat === 'en_ligne' || v.etat === 'programmee' ? 'ok' : v.etat === 'attente' ? 'warn' : 'off'}`} style={st.pill}>{v.etatLabel}{v.duree ? `, ${v.duree}` : ''}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>Les trois formats de la chaîne</h2>
        <div className="sp-boards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))' }}>
          {YT_FORMATS.map(f => (
            <div key={f.nom} className="sp-board">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><b>{f.nom}</b><span className={`sh-pill ${f.on ? 'ok' : 'warn'}`} style={st.pill}>{f.etat}</span></div>
              <span style={{ ...st.note, color: 'var(--text-2)' }}>{f.role}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', marginTop: 'auto' }}>{f.cadence}</span>
              <span style={st.note}>{f.duree}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

// Topos (22/12/2026, Jason : « n'hésite pas à me faire des petits topos, je connais pas tout »).
// Une idée par carte, en mots simples ; aucun chiffre sans source.
const YT_TOPOS: Array<{ q: string; r: string; pour: string }> = [
  { q: 'Pourquoi YouTube, et pas seulement Instagram ?', r: 'Un post Instagram vit quelques jours. Une vidéo qui répond à une question continue d’être trouvée par ceux qui la tapent, des mois plus tard, sur YouTube comme dans Google.', pour: 'Chaque guide répond à une recherche précise, affichée dans le calendrier.' },
  { q: 'Comment YouTube choisit-il une vidéo à montrer ?', r: 'Il regarde deux choses : est-ce que les gens cliquent quand ils voient la miniature, et est-ce qu’ils restent ensuite. L’une sans l’autre ne suffit pas.', pour: 'La miniature et le titre font cliquer, les 10 premières secondes font rester.' },
  { q: 'À quoi servent le titre et la miniature ?', r: 'La miniature attrape l’œil, le titre donne la raison de cliquer. S’ils disent la même chose, tu perds une chance de convaincre.', pour: 'Sur ta première vidéo : la miniature montre qui se sert, le titre pose la question.' },
  { q: 'C’est quoi, les chapitres ?', r: 'Les minutages écrits dans la description. Ils découpent la vidéo en parties, qu’on peut ouvrir directement, et YouTube comprend mieux de quoi elle parle.', pour: 'Ils sont créés tout seuls à partir de la voix.' },
  { q: 'C’est quoi, un lien suivi ?', r: 'Un lien normal avec une petite étiquette au bout, « vient de YouTube, vidéo 100 € ». Quand quelqu’un clique, tes statistiques savent d’où il arrive.', pour: 'Chaque vidéo a son étiquette : tu sauras laquelle amène des visites.' },
  { q: 'Pourquoi dire que la voix est synthétique ?', r: 'YouTube demande de le déclarer quand un logiciel fait parler une vraie personne, même si c’est toi. Ne pas le faire peut valoir un avertissement.', pour: 'C’est coché à l’envoi, et la description précise que la voix est la tienne.' },
  { q: 'Pourquoi des Shorts en plus ?', r: 'Ils touchent des gens qui ne te connaissent pas, mais leur lien ne se clique pas. Le Short fait découvrir, le guide amène sur le site.', pour: 'Chaque guide aura son extrait vertical qui renvoie vers lui.' },
  { q: 'Quels chiffres regarder au début ?', r: 'Pas les vues : elles seront basses, c’est normal sur une jeune chaîne. Regarde la durée regardée et les commentaires. Si les gens restent, les vues viendront.', pour: 'Au bout de 4 ou 5 vidéos, je te dirai quels sujets garder.' },
]

export function YoutubeTopos() {
  return (
    <section className="jm-block" style={st.col}>
      <h2 style={st.title}>YouTube, expliqué simplement</h2>
      <div className="yt-topos">
        {YT_TOPOS.map(t => <article key={t.q}><h3>{t.q}</h3><p>{t.r}</p><p className="pour">{t.pour}</p></article>)}
      </div>
      <h2 style={{ ...st.title, marginTop: 6 }}>Comment une vidéo est fabriquée</h2>
      <ol className="yt-etapes">{YT_ETAPES.map(([t, d], i) => <li key={t}><span className="sp-num">{i + 1}</span><b>{t}</b><span>{d}</span></li>)}</ol>
    </section>
  )
}

export function PinterestSpace({ pins, visits }: { pins: PinRow[]; visits: VisitRow[] }) {
  const today = parisDay(new Date())
  const out = pins.filter(p => p.day <= today && !p.projected).reverse()
  const next = pins.filter(p => !out.includes(p))
  const byPin = new Map<string, number>()
  for (const v of visits) if (v.source === 'pinterest') byPin.set(v.campaign, (byPin.get(v.campaign) ?? 0) + 1)
  const total = [...byPin.values()].reduce((a, b) => a + b, 0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <section className="jm-block">
        <div className="jm-strip">
          <div><span style={st.kNum}>{out.length}</span><span style={st.kLbl}>Épingles diffusées</span></div>
          <div><span style={st.kNum}>{next.length}</span><span style={st.kLbl}>À venir, une par jour ouvré</span></div>
          <div><span style={st.kNum}>{total}</span><span style={st.kLbl}>Visites du site, 30 jours</span></div>
          <div><span style={{ ...st.kNum, fontSize: 15 }}>Pinterest Analytics</span><span style={st.kLbl}>Vues et enregistrements</span></div>
        </div>
      </section>
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>Tableaux et flux</h2>
        <p style={st.note}>Chaque tableau lit son propre flux. Dans Pinterest : crée le tableau avec ce nom et cette description, puis Paramètres, Publication automatique, colle l’adresse du flux et choisis le tableau.</p>
        <div className="sp-boards">
          {PIN_BOARDS.map(b => (
            <div key={b.key} className="sp-board">
              <b>{b.nom}</b>
              <span style={st.note}>{b.description}</span>
              <code>https://guidhote.fr/rss-pinterest-{b.key}.xml</code>
            </div>
          ))}
          <div className="sp-board" style={{ opacity: .75 }}>
            <b>Location courte durée : conseils d’hôte</b>
            <span style={st.note}>Le premier tableau : il garde ses épingles, les nouvelles vont dans les tableaux thématiques.</span>
            <code>https://guidhote.fr/rss-pinterest.xml</code>
          </div>
        </div>
      </section>
      <div className="jm-cols2">
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Déjà diffusées</h2>
          {out.length === 0 ? <p style={st.note}>Aucune pour l’instant.</p> : <div className="sp-pins">{out.map(p => <Pin key={p.slug} p={p} visits={byPin.get(p.slug) ?? 0} />)}</div>}
        </section>
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Les prochaines</h2>
          {next.length === 0 ? <p style={st.note}>Plus rien dans la liste : les nouveaux articles du blog seront épinglés au fil de l’eau.</p> : <>
            <p style={st.note}>Dates prévues, une par jour ouvré. Un nouvel article du blog passe devant et décale la suite d’un jour.</p>
            <div className="sp-pins">{next.slice(0, 10).map(p => <Pin key={p.slug} p={p} />)}</div>
            {next.length > 10 && <p style={st.note}>Et {next.length - 10} autres ensuite.</p>}
          </>}
        </section>
      </div>
    </div>
  )
}

// Tableaux Pinterest (scripts/pinterest/build-epingles.mjs, BOARDS)
const PIN_BOARDS = [
  { key: 'calendrier', nom: 'Remplir son calendrier Airbnb', description: 'Prix, saisons, annonce, avis et réservation directe : les conseils pour remplir ta location courte durée toute l’année.' },
  { key: 'accueil', nom: 'Accueil voyageurs et expérience Airbnb', description: 'Check-in, équipement, déco, imprévus et avis 5 étoiles : bien accueillir tes voyageurs en location saisonnière.' },
  { key: 'reglementation', nom: 'Réglementation et fiscalité meublé de tourisme', description: 'Taxe de séjour, déclaration, LMNP, classement, numéro d’enregistrement : les règles de la location meublée de tourisme, sourcées.' },
  { key: 'gestion', nom: 'Gestion location courte durée : outils et ménage', description: 'Ménage, conciergerie, outils, automatisation et prestataires : gérer sa location courte durée sans y passer ses journées.' },
]

function Pin({ p, visits }: { p: PinRow; visits?: number }) {
  return (
    <div className="sp-pin">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://guidhote.fr/img/pinterest/${p.slug}.jpg`} alt="" />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>{p.accroche}</div>
        <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{p.sous}</div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4 }}>{new Date(`${p.day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}{visits !== undefined ? ` · ${visits} visite${visits > 1 ? 's' : ''}` : ''}</div>
      </div>
    </div>
  )
}

const CSS = `
.sp-head{display:flex;flex-direction:column;gap:14px}
.sp-back{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--text-3);align-self:flex-start}
.sp-back:hover{color:var(--accent-text)}
.sp-top{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center}
.sp-accs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.sp-x{all:unset;cursor:pointer;margin-left:6px;display:inline-grid;place-items:center;opacity:.6}
.sp-x:hover{opacity:1}
.sp-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;font-size:12.5px;font-weight:600;background:var(--tile-bg);color:var(--text);text-decoration:none}
.sp-btn:hover{color:var(--accent-text)}
.sp-pins{display:flex;flex-direction:column;gap:10px}
.sp-boards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}
.sp-board{display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--tile-bg);min-width:0}
.sp-board b{font-size:14px;color:var(--text)}
.sp-board code{font-size:12px;color:var(--accent-text);overflow-wrap:anywhere;user-select:all}
.sp-goal{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px}
@media (max-width:900px){.sp-goal{grid-template-columns:minmax(0,1fr)}}
.sp-gcard{padding:16px 18px;border-radius:14px;background:var(--tile-bg);min-width:0}
.sp-gcard.main{background:var(--accent-text);color:var(--panel-bg)}
.sp-gcard p{margin:6px 0 0;font-size:14px;line-height:1.5}
.sp-gcard.main p{font-size:15px;font-weight:600}
.sp-glabel{font-size:11.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;opacity:.75}
.yt-etapes{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
@media (max-width:1000px){.yt-etapes{grid-template-columns:minmax(0,1fr)}}
.yt-etapes li{display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--tile-bg);font-size:13px;line-height:1.45;color:var(--text-2)}
.yt-etapes b{font-size:14px;color:var(--text);margin-top:4px}
.yt-todo{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.yt-cta{appearance:none;border:0;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border-radius:12px;background:#F2BE3D;color:#0E1A14;font-size:14px;font-weight:700}
.yt-cta:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.yt-date{flex:0 0 130px;font-size:13.5px;font-weight:600;color:var(--accent-text)}
.yt-date small{display:block;font-size:12px;font-weight:400;color:var(--text-3)}
.yt-lien{font-size:13px;font-weight:600;color:var(--accent-text)}
.yt-topos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:900px){.yt-topos{grid-template-columns:minmax(0,1fr)}}
.yt-topos article{display:flex;flex-direction:column;gap:8px;padding:18px 20px;border-radius:14px;background:var(--tile-bg)}
.yt-topos h3{margin:0;font-family:inherit;font-size:15px;font-weight:700;color:var(--text);line-height:1.35}
.yt-topos p{margin:0;font-size:14px;line-height:1.55;color:var(--text-2)}
.yt-topos .pour{margin-top:auto;font-weight:600;color:var(--accent-text)}
.yt-prog{list-style:none;margin:0;padding:0}
.yt-prog li{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;align-items:center;padding:12px 0;border-top:1px solid var(--line-soft)}
.yt-prog li:first-child{border-top:0;padding-top:0}
.yt-prog b{font-size:14px;font-weight:600;color:var(--text)}
.sp-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
@media (max-width:860px){.sp-week{grid-template-columns:repeat(2,minmax(0,1fr))}}
.sp-day{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:14px;background:var(--tile-bg);min-height:110px}
.sp-day.empty{background:transparent;border:1.5px dashed var(--line-soft)}
.sp-dname{font-size:12px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--text-3)}
.sp-slot{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:var(--panel-bg);font-size:12.5px;color:var(--text-2);line-height:1.3}
.sp-slot b{font-size:13px;color:var(--accent-text)}
.sp-slot.strong{background:var(--accent-bg)}
.sp-slot.strong{color:var(--text)}
.sp-rest{font-size:12px;color:var(--text-3)}
.sp-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.sp-steps li{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:var(--tile-bg);font-size:13.5px;line-height:1.5;color:var(--text)}
.sp-num{width:24px;height:24px;border-radius:50%;background:var(--accent-text);color:var(--panel-bg);font-size:12px;font-weight:700;display:grid;place-items:center;flex-shrink:0}
.sp-facts{display:flex;flex-direction:column;gap:10px}
.sp-fact{padding:14px 16px;border-radius:14px;background:rgba(242,190,61,.14);border-left:4px solid #F2BE3D}
.sp-fact p{margin:0 0 6px;font-size:14px;line-height:1.55;color:var(--text)}
.sp-fact a{font-size:12px;font-weight:600;color:var(--accent-text)}
.sp-learn{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:900px){.sp-learn{grid-template-columns:minmax(0,1fr)}}
.sp-lcard{padding:16px 18px;border-radius:14px;background:var(--tile-bg);display:flex;flex-direction:column;gap:10px;min-width:0}
.sp-ltitle{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--accent-text)}
.sp-pin{display:flex;gap:12px;align-items:center;padding:8px;border-radius:12px;background:var(--tile-bg)}
.sp-pin img{width:54px;height:81px;border-radius:8px;object-fit:cover;flex-shrink:0}
.sp-head .sh-pill,.sp-accs .sh-pill{display:inline-flex;align-items:center;font-size:12px;font-weight:600;padding:5px 11px;border-radius:999px;white-space:nowrap}
.sh-pill.ok{background:var(--accent-bg);color:var(--accent-text)}
.sh-pill.warn{background:rgba(242,190,61,.2);color:#8A5A00}
.sh-pill.off{background:var(--tile-bg);color:var(--text-3)}
.sh-ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.sh-ul li{position:relative;padding-left:16px;font-size:13.5px;line-height:1.45;color:var(--text)}
.sh-ul li::before{content:"";position:absolute;left:0;top:7px;width:7px;height:7px;border-radius:2px;background:#F2BE3D}
`

const st: Record<string, React.CSSProperties> = {
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 28, lineHeight: 1.15, color: 'var(--text)' },
  sub: { margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 },
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  pill: { display: 'inline-flex', alignItems: 'center', fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' },
  note: { margin: 0, fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.5 },
  kNum: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 24, lineHeight: 1.2, color: 'var(--text)' },
  kLbl: { fontSize: 12.5, color: 'var(--text-3)' },
}
