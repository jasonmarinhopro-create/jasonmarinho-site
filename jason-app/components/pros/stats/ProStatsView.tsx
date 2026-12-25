'use client'
// « Mes statistiques » des pros, version « le chemin » (25/12/2026, choisie par
// Jason : « ça leur explique comment ça fonctionne »). Quatre étapes, de Google
// à la demande ; toucher une étape ouvre son détail. Calculs : lib/visibility/
// chemin.ts et pro-load.ts.
import { Fragment, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import {
  ArrowRight, ArrowUpRight, CaretDown, CaretRight, CaretUp, ChatCircleText, ChatText, Compass, DeviceMobile, EnvelopeSimple, FacebookLogo,
  FilePdf, Globe, IdentificationCard, Images, InstagramLogo, LinkSimple, MagnifyingGlass, PencilSimple, QrCode, Question, Robot,
  ShareNetwork, Star, Storefront, Tray, WhatsappLogo,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { sansMotSeul } from '@/lib/actualites/detail'
import { barres, conseils, ecart, PERIODES_CHEMIN, rienEncore, type Conseil, type ConseilCle } from '@/lib/visibility/chemin'
import { bestNearly, filterGoogle, frenchDate, sortByImpressions, type MetricKey, type ProStatsData } from '@/lib/visibility/pro-stats'
import { formatDuration, isFirstPage, isVideoQuery, placeOf, type SearchStat, type Share, type SourceKind } from '@/lib/visibility/rules'
import MonthlyReportToggle from './MonthlyReportToggle'
import { PROS_CSS } from './stats-css'

const nf = (n: number) => n.toLocaleString('fr-FR')
const pl = (n: number, mot: string) => (n > 1 ? `${mot}s` : mot)
const rang = (position: number) => { const p = placeOf(position); return p === 1 ? '1er' : `${p}e` }
const TITRES = ['Un hôte te voit sur Google', 'Il ouvre ta fiche', '', 'Il t\'écrit']

const ORIGINE: Record<SourceKind, { nom: string; texte: string; Icon: typeof Globe }> = {
  google: { nom: 'Google', texte: 'Ils ont fait une recherche', Icon: MagnifyingGlass },
  interne: { nom: 'Annuaire Guidhôte', texte: 'Ils cherchaient un pro sur le site', Icon: Storefront },
  facebook: { nom: 'Facebook', texte: 'Un groupe ou une publication', Icon: FacebookLogo },
  instagram: { nom: 'Instagram', texte: 'Ton profil ou une publication', Icon: InstagramLogo },
  whatsapp: { nom: 'WhatsApp', texte: 'Un message avec ton lien', Icon: WhatsappLogo },
  direct: { nom: 'Lien direct', texte: 'Le lien que tu as envoyé', Icon: LinkSimple },
  qr: { nom: 'QR code', texte: 'Ils ont scanné ton code', Icon: QrCode },
  'e-mail': { nom: 'E-mail', texte: 'Un lien dans un e-mail', Icon: EnvelopeSimple },
  ia: { nom: 'Assistant IA', texte: 'ChatGPT ou un autre a donné ton lien', Icon: Robot },
  'autre-reseau': { nom: 'Autre réseau social', texte: 'Une publication avec ton lien', Icon: ShareNetwork },
  'autre-moteur': { nom: 'Autre moteur de recherche', texte: 'Ils ont fait une recherche', Icon: MagnifyingGlass },
  'autre-site': { nom: 'Autre site', texte: 'Un site qui parle de toi', Icon: Compass },
}

export default function ProStatsView({ data: d, basePath, previewId }: { data: ProStatsData; basePath: string; previewId?: string | null }) {
  const photo = d.metier === 'photographe'
  const espace = `/dashboard/ma-fiche-${d.metier}`
  const fiche = `${espace}${previewId ? `?id=${previewId}` : ''}`
  const [etape, setEtape] = useState(1)
  const [tout, setTout] = useState(false) // impression : les quatre détails à la suite
  const [explique, setExplique] = useState(false)
  const [dit, setDit] = useState('')
  const minuterie = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    const avant = () => flushSync(() => { setTout(true); setExplique(true) })
    const apres = () => { setTout(false); setExplique(false) }
    window.addEventListener('beforeprint', avant)
    window.addEventListener('afterprint', apres)
    return () => { window.removeEventListener('beforeprint', avant); window.removeEventListener('afterprint', apres); clearTimeout(minuterie.current) }
  }, [])

  const dire = (t: string) => { setDit(t); clearTimeout(minuterie.current); minuterie.current = setTimeout(() => setDit(''), 4000) }
  const copierLien = async () => {
    if (!d.fiche.publicUrl) return
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ url: d.fiche.publicUrl }); return } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(d.fiche.publicUrl); dire('Lien copié. Colle-le dans un message.') } catch { dire('Le lien n\'a pas pu être copié') }
  }

  const v = (k: MetricKey) => d.metrics[k].value
  const mot = photo ? 'portfolio' : 'site'
  const etapes = [
    { Icon: MagnifyingGlass, titre: TITRES[0], n: v('google'), unite: 'fois' },
    { Icon: IdentificationCard, titre: TITRES[1], n: v('visitors'), unite: pl(v('visitors') ?? 0, 'personne') },
    { Icon: photo ? Images : Globe, titre: `Il va sur ton ${mot} ou Instagram`, n: v('clicks'), unite: pl(v('clicks') ?? 0, 'clic') },
    { Icon: ChatCircleText, titre: TITRES[3], n: v('demandes'), unite: pl(v('demandes') ?? 0, 'demande') },
  ]
  const p = PERIODES_CHEMIN.find(x => x.key === d.period.key) ?? PERIODES_CHEMIN[0]
  const neuve = d.fiche.isActive && rienEncore(d)
  const detail = (k: number) => k === 0 ? <Google d={d} /> : k === 1 ? <Fiche d={d} /> : k === 2 ? <Clics d={d} /> : <Demandes d={d} espace={espace} />

  return (
    <div className="jr jc-vars sx">
      <InlineStyle css={CANAL_CSS + RESA_CSS + PROS_CSS} />
      {d.isAdminPreview && (
        <div className="sx-ad sx-np">
          <Star size={14} weight="fill" /><span>Aperçu admin : la fiche de <strong>{d.fiche.name}</strong>, telle que le pro la voit.</span>
          <Link href={fiche} prefetch={false}>Sa fiche</Link><Link prefetch={false} href={`/dashboard/admin/pros?metier=${d.metier}`}>Retour à l&apos;admin</Link>
        </div>
      )}

      {neuve ? <Neuve d={d} fiche={fiche} espace={espace} copier={copierLien} /> : (
        <>
          <section className="jr-c">
            <div className="sx-h">
              <div>
                <h2 className="sx-t1" role="heading" aria-level={1}>Comment un hôte arrive jusqu&apos;à toi</h2>
                <p className="sx-su">{p.phrase}. {d.fiche.isActive ? 'Touche une étape pour en savoir plus.' : 'Ta fiche n\'est pas en ligne : les chiffres repartiront dès sa publication.'}</p>
              </div>
              <nav className="sx-seg sx-np" aria-label="Période">
                {PERIODES_CHEMIN.map(x => (
                  <Link key={x.key} href={`${basePath}?periode=${x.key}${previewId ? `&id=${previewId}` : ''}`} prefetch={false} scroll={false}
                    className={x.key === p.key ? 'on' : ''} aria-current={x.key === p.key ? 'page' : undefined}>{x.label}</Link>
                ))}
              </nav>
            </div>
            <div className={`sx-ch${tout ? ' tt' : ''}`}>
              {etapes.map((e, k) => {
                const on = tout || etape === k
                return (
                  <Fragment key={k}>
                    <button type="button" className={`sx-e${on ? ' on' : ''}`} style={{ gridColumn: k + 1 }} aria-expanded={on} aria-controls={on ? `etape-${k}` : undefined}
                      onClick={() => setEtape(etape === k && window.matchMedia('(max-width: 860px)').matches ? -1 : k)}>
                      <span className="sx-ro"><e.Icon size={21} /></span><span>{sansMotSeul(e.titre)}</span>
                      <span className="sx-n">{e.n === null ? '?' : nf(e.n)}<small>{e.n === null ? 'bientôt' : e.unite}</small></span>
                      <span className="sx-ca">{on ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</span>
                    </button>
                    {on && <div id={`etape-${k}`} className={`sx-pan a${k}`}>{detail(k)}</div>}
                  </Fragment>
                )
              })}
            </div>
          </section>
          <Conseils d={d} fiche={fiche} espace={espace} copier={copierLien} />
        </>
      )}
      {neuve && d.cityPage && <section className="jr-c"><PageVille d={d} neuve /></section>}

      <section className="jr-c sx-rg">
        <MonthlyReportToggle initialOn={d.monthlyReport.on} canEdit={d.monthlyReport.canEdit} />
        <button type="button" className="sx-np" onClick={() => window.print()}><FilePdf size={18} /><span className="sx-x">Enregistrer cette page en PDF</span><CaretRight size={14} weight="bold" /></button>
        <button type="button" aria-expanded={explique} onClick={() => setExplique(!explique)}><Question size={18} /><span className="sx-x">D&apos;où viennent ces chiffres&nbsp;?</span>{explique ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</button>
        {explique && (
          <div className="sx-ex">
            <p><strong>Les visites</strong> sont comptées par guidhote.fr, sans cookie, sans nom ni adresse IP. Plusieurs pages vues à la suite comptent pour une personne.</p>
            <p><strong>Les clics</strong> sont comptés quand un hôte ouvre ton {mot} ou ton Instagram depuis ta fiche.</p>
            <p><strong>Les demandes</strong> sont les messages envoyés depuis ta fiche ou par « Trouver un pro », les mêmes que dans Demandes reçues.</p>
            <p><strong>Les chiffres de Google</strong> arrivent avec 2 jours de retard. Google cache les recherches trop rares : la liste peut compter moins de vues que le total.</p>
            <p><strong>Depuis quand</strong> : les visites depuis le 19 septembre 2026, les lieux, les écrans et les clics depuis le 5 octobre.</p>
            <a className="sx-l sx-np" href="/dashboard/aide/communaute-compte/statistiques-fiche" target="_blank" rel="noopener">Lire l&apos;article complet<ArrowUpRight size={13} weight="bold" /></a>
          </div>
        )}
      </section>
      <div role="status" aria-live="polite" className="sx-dit">{dit}</div>
    </div>
  )
}

// ── Briques ───────────────────────────────────────────────────────────────

function Seg<T extends string>({ nom, valeur, choix, change }: { nom: string; valeur: T; choix: Array<[T, string]>; change: (v: T) => void }) {
  return <div className="sx-seg" role="group" aria-label={nom}>{choix.map(([k, t]) => <button key={k} type="button" className={k === valeur ? 'on' : ''} aria-pressed={k === valeur} onClick={() => change(k)}>{t}</button>)}</div>
}

function Semaines({ d, k, unite }: { d: ProStatsData; k: 'visitors' | 'demandes'; unite: string }) {
  const m = d.metrics[k]
  const b = barres(m.series, d.period.key, m.since)
  const max = Math.max(1, ...b.map(x => x.valeur))
  const serre = b.length > 5
  // Une date sur trois quand les barres sont serrées, la dernière toujours écrite
  const ecrire = (i: number) => !serre || (b.length - 1 - i) % (d.period.key === '12m' && b.length <= 8 ? 1 : 3) === 0
  return (
    <div className={`sx-wk${serre ? ' m' : ''}`} role="img" aria-label={b.map(x => `${x.label} : ${x.valeur} ${pl(x.valeur, unite)}`).join(', ')}>
      {b.map((x, i) => (
        <div key={x.cle} title={`${x.label} : ${nf(x.valeur)} ${pl(x.valeur, unite)}`}>
          <b>{nf(x.valeur)}</b><i style={{ height: x.valeur ? `${Math.max(4, (x.valeur / max) * 66)}%` : 0 }} /><span><em>{ecrire(i) ? x.court.replace(/(\d|Du) /g, '$1\u00a0').replace(/\u00a0au /, ' au ').replace(/au (\d)/, 'au\u00a0$1') : '\u00a0'}</em></span>
        </div>
      ))}
    </div>
  )
}

function Barres({ lignes, vide }: { lignes: Share[]; vide: string }) {
  const l = lignes.slice(0, 5)
  const max = Math.max(1, ...l.map(x => x.count))
  if (!l.length) return <p className="sx-p">{vide}</p>
  return <ul className="sx-b">{l.map(x => <li key={x.key}><span>{x.label}</span><strong>{nf(x.count)}</strong><i><u style={{ width: `${(x.count / max) * 100}%` }} /></i></li>)}</ul>
}

function Depuis({ date }: { date: string | null }) {
  return date ? <p className="sx-nt">Mesuré depuis le {frenchDate(date)}.</p> : null
}

// ── Les quatre détails ────────────────────────────────────────────────────

function Google({ d }: { d: ProStatsData }) {
  const g = d.google
  const [vue, setVue] = useState<'t' | 'p' | 'x'>('t')
  const [tous, setTous] = useState(false)
  const tri = sortByImpressions(g.queries)
  const lignes = vue === 't' ? tri : vue === 'p' ? filterGoogle(tri, 'premiere') : tri.filter(q => !isFirstPage(q.position))
  return (
    <div className="sx-2">
      <div>
        <div className="sx-h"><h3>Ta place selon ce qu&apos;il écrit</h3>{g.status === 'ok' && tri.length > 4 && <Seg nom="Recherches" valeur={vue} choix={[['t', 'Tout'], ['p', '1re page'], ['x', 'Plus loin']]} change={x => { setVue(x); setTous(false) }} />}</div>
        {g.status === 'error' ? <p className="sx-p">Google ne répond pas pour le moment. Les chiffres reviendront tout seuls.</p>
          : g.status === 'empty' ? <p className="sx-p">Google n&apos;a pas encore montré ta fiche sur la période. Il met souvent 2 à 4 semaines à montrer une nouvelle page.</p>
            : !lignes.length ? <p className="sx-p">{tri.length ? 'Aucune recherche ici sur la période.' : 'Google garde secrètes les recherches trop rares. Elles apparaîtront quand plus d\'hôtes les feront.'}</p>
              : <ul className="sx-g">{(tous ? lignes : lignes.slice(0, 5)).map(q => <Recherche key={q.query} q={q} />)}</ul>}
        {lignes.length > 5 && g.status === 'ok' && <button type="button" className="sx-l sx-np" onClick={() => setTous(!tous)}>{tous ? 'Voir moins' : `Voir les ${lignes.length} recherches`}</button>}
        {g.adminError && <p className="sx-nt">Admin : {g.adminError}</p>}
      </div>
      <div>{d.cityPage ? <PageVille d={d} /> : d.zone && d.zone.villes.length > 0 ? <Zone d={d} /> : <><h3>Comment monter</h3><p className="sx-p">Écris ta ville, tes prestations et le type de logement dans ta présentation. Google compare ces mots à ceux de l&apos;hôte.</p></>}</div>
    </div>
  )
}

function Recherche({ q }: { q: SearchStat }) {
  const note = [
    q.isNew ? 'Nouvelle' : null,
    q.delta ? `${Math.abs(q.delta)} ${pl(Math.abs(q.delta), 'place')} ${q.delta > 0 ? 'gagnée' : 'perdue'}${Math.abs(q.delta) > 1 ? 's' : ''}` : null,
    isVideoQuery(q.query) ? 'Vidéo' : null,
  ].filter(Boolean).join(', ')
  return <li><span className={`sx-pl${isFirstPage(q.position) ? ' t' : ''}`}>{rang(q.position)}</span><span>{q.query}{note && <small>{note}</small>}</span><em>vu {nf(q.impressions)} fois</em></li>
}

function PageVille({ d, neuve }: { d: ProStatsData; neuve?: boolean }) {
  const c = d.cityPage!
  const nom = `La page ${d.metier === 'photographe' ? 'Photographe' : d.metier === 'depannage' ? 'Dépannage' : 'Ménage'} à ${c.label}`
  return (
    <>
      <div className="sx-h">
        {neuve ? <h2>{nom} travaille déjà pour toi</h2> : <h3>{nom}</h3>}
        <a className="sx-l sx-np" href={`https://guidhote.fr${c.path}`} target="_blank" rel="noopener noreferrer">Voir la page<ArrowUpRight size={14} weight="bold" /></a>
      </div>
      <p className="sx-p">{c.listed ? 'Ta fiche y est présentée. Plus cette page monte sur Google, plus on te voit.' : 'Ta fiche y sera présentée dès qu\'elle sera en ligne.'}</p>
      <div className={`sx-3${neuve ? ' t' : ''}`}>
        <div><b>{nf(c.visitors)}</b>{pl(c.visitors, 'personne')} sur la page</div>
        <div><b>{nf(c.toFiche)}</b>{c.toFiche > 1 ? 'ont' : 'a'} ouvert ta fiche</div>
        <div><b>{c.google.status === 'error' ? '?' : nf(c.google.impressions)}</b>fois vue sur Google</div>
      </div>
      {!neuve && c.google.queries.length > 0 && <ul className="sx-g">{c.google.queries.slice(0, 3).map(q => <Recherche key={q.query} q={q} />)}</ul>}
    </>
  )
}

// Ville sans page (09/11/2026) : les pages les plus proches, sans promettre que
// la fiche y figure, et la demande d'une page pour sa ville
function Zone({ d }: { d: ProStatsData }) {
  const z = d.zone!
  return (
    <>
      <h3>{z.ville ? `${z.ville} n'a pas encore sa page` : 'Ta ville n\'a pas encore sa page'}</h3>
      <p className="sx-p">Voici les pages les plus proches, {z.portee === 'departement' ? `dans ton département (${z.departementNom})` : `en ${z.regionNom}`}.</p>
      <div className="sx-vi">{z.villes.map(v => <a key={v.url} href={v.url} target="_blank" rel="noopener noreferrer">{v.label}</a>)}</div>
      <p className="sx-nt">Je choisis les prochaines villes selon les demandes.</p>
      <a className="sx-l sx-np" href={`https://guidhote.fr/chiffres?ville=${encodeURIComponent(z.ville)}#ta-ville`} target="_blank" rel="noopener noreferrer">Demander la page de ma ville<ArrowUpRight size={14} weight="bold" /></a>
    </>
  )
}

function Fiche({ d }: { d: ProStatsData }) {
  const [lieu, setLieu] = useState<'v' | 'r' | 'p'>('v')
  const m = d.metrics.visitors
  const e = ecart(m.value, m.prev)
  const temps = d.metrics.time.value
  const lignes = lieu === 'v' ? d.visits.cities : lieu === 'r' ? d.visits.regions : d.visits.countries
  const vide = 'Pas encore de visite sur la période.'
  if (!m.value) {
    return <><h3>Personne n&apos;a encore ouvert ta fiche</h3><p className="sx-p">{d.fiche.isActive ? 'Envoie ton lien à tes clients ou publie-le dans un groupe d\'hôtes : chaque visite apparaîtra ici.' : 'Les visites reprendront dès que ta fiche sera en ligne.'}</p>{d.visits.adminError && <p className="sx-nt">Admin : {d.visits.adminError}</p>}</>
  }
  return (
    <div className="sx-2">
      <div>
        <h3>Combien, {d.period.key === '12m' ? 'mois après mois' : 'semaine après semaine'}</h3>
        <Semaines d={d} k="visitors" unite="personne" />
        <p className="sx-p">{e ? `Soit ${e}. ` : ''}{temps !== null ? `Chacun te lit ${formatDuration(temps)} en moyenne.` : ''}</p>
        <Depuis date={m.since} />
      </div>
      <div>
        <h3>Comment ils t&apos;ont trouvé</h3>
        <ul className="sx-r">{d.visits.sources.filter(x => x.count > 0).slice(0, 6).map(x => {
          const o = ORIGINE[x.key as SourceKind] ?? ORIGINE['autre-site']
          return <li key={x.key}><span className="sx-i"><o.Icon size={18} /></span><span>{o.nom}<small>{o.texte}</small></span><strong>{nf(x.count)} {pl(x.count, 'personne')}</strong></li>
        })}</ul>
        {d.visits.adminError && <p className="sx-nt">Admin : {d.visits.adminError}</p>}
      </div>
      <div>
        <div className="sx-h"><h3>Où ils se trouvent</h3><Seg nom="Lieu" valeur={lieu} choix={[['v', 'Villes'], ['r', 'Régions'], ['p', 'Pays']]} change={setLieu} /></div>
        <Barres lignes={lignes} vide={vide} /><Depuis date={d.visits.detailsSince} />
      </div>
      <div><h3>Sur quel écran</h3><Barres lignes={d.visits.devices} vide={vide} /></div>
    </div>
  )
}

function Clics({ d }: { d: ProStatsData }) {
  const c = d.clicks
  const ICONES = { portfolio: Images, site: Globe, instagram: InstagramLogo }
  const lignes: Array<{ key: keyof typeof ICONES; label: string; value: number }> = c.daily ? c.items : c.cumulative
  return (
    <div className="sx-2">
      <div>
        <h3>Où ils ont cliqué</h3>
        <ul className="sx-r">{lignes.map(x => {
          const Icon = ICONES[x.key]
          return <li key={x.key}><span className="sx-i"><Icon size={18} /></span><span>Ton {x.key === 'site' ? 'site internet' : x.label.replace('Portfolio', 'portfolio')}</span><strong>{nf(x.value)} {pl(x.value, 'clic')}</strong></li>
        })}</ul>
        {!c.daily ? <p className="sx-nt">Depuis la création de ta fiche.</p> : <Depuis date={d.metrics.clicks.since} />}
      </div>
      <div>
        <h3>À quoi ça sert</h3>
        <p className="sx-p">{d.metier === 'photographe' ? 'Un hôte qui ouvre ton portfolio hésite encore. Montre-lui d\'abord des logements comme le sien, et tes prix.'
          : d.metier === 'depannage' ? 'Un hôte qui va voir ton site hésite encore. Montre-lui des chantiers terminés, tes délais et tes prix.'
            : 'Un hôte qui va voir ton site hésite encore. Montre-lui des photos avant et après, et tes prix.'}</p>
      </div>
    </div>
  )
}

function Demandes({ d, espace }: { d: ProStatsData; espace: string }) {
  const n = d.metrics.demandes.value ?? 0
  const vus = d.visits.visitors
  return (
    <div className="sx-2">
      <div>
        <h3>{n ? `Tes demandes, ${d.period.key === '12m' ? 'mois après mois' : 'semaine après semaine'}` : 'Pas encore de demande sur la période'}</h3>
        {n ? <Semaines d={d} k="demandes" unite="demande" /> : <p className="sx-p">{vus > 0 ? `${nf(vus)} ${vus > 1 ? 'personnes ont' : 'personne a'} vu ta fiche. Un prix de départ et de belles photos aident un hôte à se décider.` : 'Elles arriveront quand des hôtes ouvriront ta fiche.'}</p>}
        {n > 0 && ecart(n, d.metrics.demandes.prev) && <p className="sx-p">Soit {ecart(n, d.metrics.demandes.prev)}.</p>}
      </div>
      <div>
        <h3>Ce qui fait la différence</h3>
        <p className="sx-p">Un hôte écrit souvent à plusieurs pros. Réponds dans la journée, même pour dire que tu rappelles demain.</p>
        <Link className="jc-cta g sx-np" style={{ marginTop: 16 }} href={`${espace}/demandes`}><Tray size={17} />Voir mes demandes</Link>
      </div>
    </div>
  )
}

// ── Conseils ──────────────────────────────────────────────────────────────

const CONSEIL_ICONE: Record<ConseilCle, typeof Globe> = { repondre: ChatText, prix: PencilSimple, groupe: FacebookLogo, google: PencilSimple, telephone: DeviceMobile, lien: LinkSimple }

function Conseils({ d, fiche, espace, copier }: { d: ProStatsData; fiche: string; espace: string; copier: () => void }) {
  const c = conseils({
    visiteurs: d.visits.visitors, demandes: d.metrics.demandes.value ?? 0, facebook: d.visits.sources.find(x => x.key === 'facebook')?.count ?? 0,
    presque: bestNearly(d.google.queries), mobiles: d.visits.devices.find(x => x.key === 'mobile')?.count ?? 0,
    ecrans: d.visits.devices.reduce((n, x) => n + x.count, 0), enLigne: !!d.fiche.publicUrl, photographe: d.metier === 'photographe',
  })
  if (!c.length) return null
  const href: Record<ConseilCle, string | null> = { repondre: `${espace}/demandes`, prix: fiche, google: fiche, groupe: `${espace}/trouver-des-clients`, telephone: d.fiche.publicUrl, lien: null }
  return (
    <section className="jr-c sx-cb sx-np">
      <h2>Pour recevoir plus de demandes</h2>
      <p className="sx-su">{c.length > 2 ? 'Trois choses simples' : c.length === 2 ? 'Deux choses simples' : 'Une chose simple'} à faire cette semaine</p>
      <span className="sx-mc">Mon conseil</span>
      <div className="sx-co">
        {c.map((x, k) => {
          const Icon = CONSEIL_ICONE[x.cle]
          const cls = `jc-cta ${k ? 'l' : 'g'}`
          const h = href[x.cle]
          return (
            <article key={x.cle}>
              <div className="sx-vz" aria-hidden="true"><Dessin c={x} d={d} /></div>
              <span className="sx-pi"><Icon size={18} /></span>
              <div className="sx-tz">
                <h3>{sansMotSeul(x.titre)}</h3><p>{x.texte.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}</p>
                {!h ? <button type="button" className={cls} onClick={copier}>{x.bouton}</button>
                  : h.startsWith('http') ? <a className={cls} href={h} target="_blank" rel="noopener noreferrer">{x.bouton}</a>
                    : <Link className={cls} href={h} prefetch={false}>{x.bouton}</Link>}
              </div>
              <span className="sx-fl"><CaretRight size={14} weight="bold" /></span>
            </article>
          )
        })}
      </div>
    </section>
  )
}

/** Petit dessin de chaque conseil : le vrai nom de la fiche, jamais un faux client */
function Dessin({ c, d }: { c: Conseil; d: ProStatsData }) {
  const nom = d.fiche.name
  const sigle = nom.split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase()
  const ville = d.fiche.ville?.trim() || ''
  const metier = d.metier === 'photographe' ? 'je photographie des logements en location' : d.metier === 'depannage' ? 'je dépanne des logements en location' : 'je fais le ménage de logements en location'
  if (c.cle === 'google') return <div style={{ maxWidth: '100%' }}><div className="sx-rq"><MagnifyingGlass size={16} /><span>{c.recherche}</span></div><div className="sx-mt">{c.place}e<ArrowRight size={16} weight="bold" /><b>1re page</b></div></div>
  if (c.cle === 'repondre') return <div className="sx-pa"><div><i><ChatText size={15} /></i><span><b>Un hôte t&apos;écrit</b><small>Il a peut-être écrit à d&apos;autres</small></span></div>Bonjour, êtes-vous libre samedi{ville ? ` à ${ville}` : ''}&nbsp;?</div>
  if (c.cle === 'groupe' || c.cle === 'lien') return <div className="sx-pa"><div><i>{sigle}</i><span><b>{nom}</b><small>{c.cle === 'groupe' ? 'Dans un groupe d\'hôtes' : 'À mes clients'}</small></span></div>{c.cle === 'groupe' ? `Bonjour, ${metier}${ville ? ` à ${ville} et autour` : ''}.` : 'Bonjour, voici ma fiche si vous voulez me recommander.'}</div>
  return <div className="sx-te"><b>{nom}</b><em>{c.cle === 'prix' ? 'Dès … €' : ville || 'Ma fiche'}</em><u>Contacter</u></div>
}

// ── Fiche toute neuve ─────────────────────────────────────────────────────

function Neuve({ d, fiche, espace, copier }: { d: ProStatsData; fiche: string; espace: string; copier: () => void }) {
  const j = d.fiche.ageDays
  return (
    <div className="sx-ne">
      <section className="jr-c jr-hero">
        <div>
          <div className="k">{j === 0 ? 'En ligne depuis aujourd\'hui' : `En ligne depuis ${j} ${pl(j, 'jour')}`}</div>
          <h1>Ta fiche vient d&apos;arriver, les visites vont&nbsp;suivre</h1>
          <p style={{ marginTop: 12, fontSize: 16, maxWidth: 560 }}>Google met souvent 2 à 4 semaines à montrer une nouvelle page. En attendant, c&apos;est toi qui la fais connaître.</p>
        </div>
        <div className="sx-ov">
          <div><small>Aujourd&apos;hui</small><b>Tu partages ta fiche</b>Tes premiers visiteurs arrivent par ton lien.</div>
          <div><small>Dans 2 à 4 semaines</small><b>Google la montre</b>Tu verras ici ce que les hôtes ont tapé.</div>
          <div><small>Ensuite</small><b>Les chiffres arrivent</b>Visites, clics et demandes, semaine par semaine.</div>
        </div>
      </section>
      <section className="jr-c sx-ja sx-np">
        <h2>Envoie ta fiche à tes&nbsp;clients</h2>
        <p>Ils peuvent la transmettre à d&apos;autres hôtes. C&apos;est le moyen le plus rapide d&apos;avoir tes premières visites.</p>
        <button type="button" className="jc-cta g" onClick={copier}><LinkSimple size={17} />Envoyer mon lien</button>
        <Link className="sx-n2" href={`${espace}/trouver-des-clients`} prefetch={false}><span>Présente-toi dans un groupe d&apos;hôtes<small>Le message est déjà écrit.</small></span><CaretRight size={14} weight="bold" /></Link>
        <Link className="sx-n2" href={fiche} prefetch={false}><span>Relis ta fiche<small>Tes photos, tes prix et tes villes.</small></span><CaretRight size={14} weight="bold" /></Link>
      </section>
    </div>
  )
}
