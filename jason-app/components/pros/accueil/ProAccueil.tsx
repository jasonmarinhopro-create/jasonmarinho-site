// Accueil des pros en grille (22/12/2026, maquettes validées par Jason), même
// style que l'accueil hôte. Un compte tout neuf reçoit des actions à faire à
// la place de chiffres à zéro. Aucune fonction inventée : chaque carte mène à
// une page qui existe.
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { getViewsTrendCached } from '@/lib/pros/views-cached'
import { chargerDemandesRecues } from '@/lib/pros/demandes-recues'
import { avisDuPro } from '@/lib/avis/serveur'
import { resumeAvis, noteFr } from '@/lib/avis/affichage'
import { contactsApercu, docsApercu, type FicheApercu } from '@/lib/pros/apercu'
import { getProOwnerForPage, loadDocuments } from '@/lib/pros/billing-server'
import { displayStatus } from '@/lib/pros/billing'
import { completude } from '@/lib/pros/completude'
import { completudeDeFiche, viewsWindow, heureFr } from '@/lib/pros/accueil'
import { NewsCard } from '@/app/dashboard/HostHub'
import { getProfile } from '@/lib/queries/profile'
import { getCachedPublishedActualites } from '@/lib/queries/cache'
import { forAudience } from '@/lib/actualites/audience'
import { badgeMetier, isFicheUrl } from '@/lib/pros/badge'
import { isLegacyPhoto, thumbPath, PORTFOLIO_BUCKET } from '@/lib/pros/fiche-vitrine'
import { groupsFor, groupOpenUrl, clientSearches, proPostTemplates, ficheShareUrl } from '@/lib/pros/groupes-clients'
import { getCachedCommunityGroups } from '@/lib/queries/cache'
import { loadProWeek, type ProWeekSlot } from '@/lib/menage/pro-week'
import { parisToday, addDaysIso } from '@/lib/stripe/deposit-window'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { ViewsColumns, FicheLink, ClientComposer } from './ProAccueilClient'
import ViewSources from './ViewSources'

const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
const pl = (n: number) => (n > 1 ? 's' : '')
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
const DOC: Record<string, string> = { brouillon: 'Brouillon', en_attente: 'En attente', accepte: 'Accepté', refuse: 'Refusé', expire: 'Expiré' }
const STATUT: Record<string, string> = { nouvelle: 'Nouvelle', repondue: 'Répondue', devis_envoye: 'Devis envoyé', gagnee: 'Gagnée', perdue: 'Perdue' }

export default async function ProAccueil({ kind, apercu }: { kind: ProKind; apercu?: FicheApercu }) {
  const m = METIERS[kind]
  const user = await getAuthIdentity()
  if (!user) redirect(`/auth/login?as=${m.slug}`)
  // Vue admin : la fiche vient d'ApercuPro, qui a vérifié l'accès ; tout ce qui
  // concerne les hôtes est masqué (lib/pros/masque.ts).
  const fiche = apercu ?? (await getServiceClient().from(m.table).select('*').eq('user_id', user.id).maybeSingle()).data as Record<string, unknown> | null
  if (!fiche) redirect(m.espace)

  const supabase = await createClient()
  const proId = String(fiche.id)
  const today = parisToday()
  const [views, demandes, avis, owner, allGroups, week, profile, allNews] = await Promise.all([
    getViewsTrendCached(kind, proId),
    apercu ? contactsApercu(kind, proId).then(contacts => ({ contacts })) : chargerDemandesRecues(supabase, kind, proId),
    avisDuPro(kind, proId),
    apercu ? null : getProOwnerForPage(kind),
    getCachedCommunityGroups(),
    kind === 'cleaner' ? loadProWeek(today, addDaysIso(today, 6), apercu ? { apercuUserId: apercu.user_id ?? '' } : undefined).catch(() => ({ clients: 0, slots: [] as ProWeekSlot[] })) : Promise.resolve(null),
    getProfile(),
    getCachedPublishedActualites(),
  ])
  const docsRaw = (apercu ? await docsApercu(kind, proId) : owner ? (await loadDocuments(kind, owner)).docs : []).filter(d => d.kind === 'devis')
  const docs = docsRaw

  const online = fiche.status === 'active' && fiche.is_public !== false
  const shareUrl = online && fiche.slug ? `https://guidhote.fr${m.fiche(String(fiche.slug))}` : null
  const postUrl = online ? ficheShareUrl(m.slug as never, (fiche.slug as string | null) ?? null) : null
  const ville = String(fiche.ville ?? '').trim()
  const prenom = String(fiche.pseudo || fiche.full_name || '').trim().split(/\s+/)[0] ?? ''
  const jauge = completude(completudeDeFiche(m.slug as never, fiche), m.slug as never)
  const todo = jauge.points.filter(p => !p.done)
  const done = jauge.points.filter(p => p.done)
  const contacts = demandes.contacts
  const nouvelles = contacts.filter(c => c.status === 'nouvelle').length
  const duMois = contacts.filter(c => c.created_at.slice(0, 7) === today.slice(0, 7)).length
  const publies = avis.filter(a => a.statut !== 'retire')
  const note = resumeAvis(publies.map(a => a.note))
  const groups = groupsFor(allGroups, m.slug as never).slice(0, 2).map(g => ({ name: g.name, url: groupOpenUrl(g.id, m.slug as never) }))
  // Sans groupe classé pour ce métier : des recherches Facebook autour de sa ville
  const places = groups.length ? groups : clientSearches(m.slug as never, ville || null).slice(0, 2).map(x => ({ name: x.label, url: x.url }))
  const news = forAudience(allNews, m.slug as never).slice(0, 3)
  const clics = (Number(fiche.portfolio_clicks_count ?? fiche.site_clicks_count) || 0) + (Number(fiche.instagram_clicks_count) || 0)
  // La fiche garde des chemins de stockage, pas des adresses (comme Ma fiche)
  const firstPhoto = (Array.isArray(fiche.portfolio_photos) ? fiche.portfolio_photos.map(String) : []).find(x => !isLegacyPhoto(x))
  const photo = firstPhoto ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PORTFOLIO_BUCKET}/${thumbPath(firstPhoto)}` : null
  const metierBadge = badgeMetier(m.slug === 'menage' ? 'ménage' : m.slug === 'depannage' ? 'dépannage' : 'photographe')
  const partage = metierBadge && shareUrl
    ? { metier: metierBadge, url: shareUrl, nom: String(fiche.pseudo || fiche.full_name || '').trim(), ville: ville || null, photo }
    : null
  const badge = shareUrl && isFicheUrl(shareUrl) ? { site: siteHost(String(fiche.portfolio_url || fiche.site_url || '')) } : null
  const v = viewsWindow(views.daily)
  const vues14 = v.last7 + v.prev7

  const statuts = docs.map(d => ({ st: displayStatus(d, today), total: d.total_ttc, month: d.issue_date?.slice(0, 7) }))
  const acceptes = statuts.filter(d => d.st === 'accepte')
  const attente = statuts.filter(d => d.st === 'en_attente')

  const slots = week?.slots ?? []
  const todaySlots = slots.filter(s => s.date === today)
  const nextSlot = todaySlots.find(s => !s.done)

  const isNew = contacts.length === 0 && publies.length === 0 && docs.length === 0 && slots.length === 0 && vues14 === 0
  const planningVide = kind === 'cleaner' && (week?.clients ?? 0) === 0 && slots.length === 0
  const dateRaw = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
  const dateLabel = dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1)
  const base = m.espace

  const live = kind === 'cleaner' && todaySlots.length > 0
    ? <><b>{todaySlots.length} ménage{pl(todaySlots.length)}</b> aujourd&apos;hui{nextSlot ? <>, le prochain à <em>{heureFr(nextSlot.start)}, {nextSlot.logement}</em></> : ', tout est fait'}</>
    : nouvelles > 0
      ? <><b>{nouvelles} demande{pl(nouvelles)}</b> attend{nouvelles > 1 ? 'ent' : ''} ta réponse</>
      : online
        ? <>Ta fiche est en ligne{ville ? ` à ${ville}` : ''}</>
        : <>Ta fiche n&apos;est pas encore en ligne</>

  const acceptedTotal = acceptes.reduce((a, d) => a + d.total, 0)
  const pendingTotal = attente.reduce((a, d) => a + d.total, 0)
  const stats = [
    kind === 'cleaner'
        ? { k: 'Ménages, 7 jours', v: String(slots.length), s: week && week.clients > 0 ? `chez ${week.clients} hôte${pl(week.clients)}` : slots.length ? 'notés à la main' : 'colle un lien de planning', href: `${base}/planning` }
        : { k: 'Demandes ce mois', v: String(duMois), s: nouvelles > 0 ? `${nouvelles} à traiter` : 'rien à traiter', href: `${base}/demandes` },
    { k: 'Clics sur tes liens', v: String(clics), s: 'depuis ta fiche', href: `${base}/statistiques` },
    acceptes.length
        ? { k: 'Devis acceptés', v: eur(acceptedTotal), s: `${acceptes.length} devis`, href: `${base}/devis` }
        : { k: 'Vues, 7 jours', v: String(v.last7), s: 'sur ta fiche', href: `${base}/statistiques` },
  ]
  const lastDocs = [...docsRaw].sort((a, b) => String(b.issue_date).localeCompare(String(a.issue_date))).slice(0, 2)

  // ── Cartes ──
  let i = 1
  const card = (area: string, span: 1 | 2 | 4) => ({ className: `hh-c pa-${area} pa-s${span}`, style: { ['--i' as string]: i++ } })
  // Une fiche complète n'a plus rien à demander : sa carte disparaît. Un devis
  // ne reste affiché que tant qu'il attend une réponse (ou avant le premier).
  const showFiche = todo.length > 0
  const showDevis = docs.length === 0 || statuts.some(d => d.st === 'en_attente' || d.st === 'brouillon')

  const todayPart = (
    <section {...card('today', 2)}>
      <Lab>Aujourd&apos;hui</Lab>
      {todaySlots.length > 0 ? (
        <div className="hh-tl">
          {todaySlots.slice(0, 5).map(s => (
            <Link key={s.id} href={`${base}/planning`} prefetch={false} className={s.done ? 'done' : s.id === nextSlot?.id ? 'now' : undefined}>
              <b>{heureFr(s.start)} · {s.logement}</b>{s.client ? ` · ${s.client}` : ''}
              <small>{s.done ? 'Fait' : s.sameDay ? 'Arrivée le jour même' : s.end ? `Jusqu’à ${heureFr(s.end)}` : 'À faire'}{s.adresse ? ` · ${s.adresse}` : ''}</small>
            </Link>
          ))}
        </div>
      ) : (
        <>
          <div className="hh-ct">{planningVide ? 'Ton planning se remplit tout seul' : 'Pas de ménage aujourd’hui'}</div>
          <p className="hh-note">{planningVide ? 'Demande à un hôte son lien de planning ménage et colle-le : ses départs s’affichent ici, à la bonne heure.' : 'Les prochains départs sont dans ta semaine.'}</p>
          <Link href={`${base}/planning`} prefetch={false} className="hh-cta l hh-int">{planningVide ? 'Coller un lien de planning' : 'Ouvrir Mes ménages'}</Link>
        </>
      )}
    </section>
  )

  const fichePart = showFiche ? (
    <section {...card('fiche pa-card-center', 1)}>
      <Lab>Ma fiche</Lab>
      <div className="pa-done">
        <div className="pa-dial" role="img" aria-label={`Fiche complète à ${jauge.pct} %`}>
          <svg viewBox="0 0 76 76" aria-hidden>
            <circle cx="38" cy="38" r="33" fill="none" stroke="var(--tile-bg)" strokeWidth="6" />
            {jauge.pct > 0 && <circle cx="38" cy="38" r="33" fill="none" stroke="var(--accent-text)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(207 * jauge.pct) / 100} 207`} transform="rotate(-90 38 38)" />}
          </svg>
          <strong>{jauge.pct} %</strong>
        </div>
        {jauge.next && (
          <>
            <div className="hh-ct">{jauge.next.label}</div>
            <Link href={`${base}#${jauge.next.anchor}`} prefetch={false} className="hh-cta g hh-int">Compléter ma fiche <ArrowRight size={13} weight="bold" /></Link>
          </>
        )}
        {todo.length > 1 && <p className="hh-small">Encore {todo.length - 1} étape{pl(todo.length - 1)} ensuite</p>}
      </div>
    </section>
  ) : null

  const demandesPart = (
    <section {...card('dem', 2)}>
      <Lab>{contacts.length ? 'Demandes reçues' : 'Décrocher tes premières demandes'}</Lab>
      {contacts.length > 0 ? (
        <>
        <div className="hh-list">
          {contacts.slice(0, 3).map(c => (
            <Link key={c.id} href={`${base}/demandes`} prefetch={false} className="hh-row">
              <span className={`hh-ic${c.status === 'nouvelle' ? ' y' : ''}`}>{(c.verrouillee ? c.apercu?.ville : c.contact_name)?.trim().charAt(0).toUpperCase() || 'H'}</span>
              <span className="hh-tx">
                {c.verrouillee ? `${c.apercu?.besoin ?? 'Demande'}${c.apercu?.ville ? ` · ${c.apercu.ville}` : ''}` : c.contact_name || 'Un hôte'}
                <small>{shortDay(c.created_at)} · {c.verrouillee ? 'à débloquer' : STATUT[c.status] ?? c.status}</small>
              </span>
              <span className="hh-btn">{c.status === 'nouvelle' ? 'Répondre' : 'Voir'}</span>
            </Link>
          ))}
        </div>
        <Link href={`${base}/demandes`} prefetch={false} className="hh-note hh-int pa-foot">Toutes mes demandes <ArrowRight size={12} weight="bold" /></Link>
        </>
      ) : (
        <>
          <p className="hh-note">Pas encore de demande : c&apos;est normal les premières semaines. Voici de quoi aller chercher la première.</p>
          <div className="hh-list">
            <Link href={`${base}/trouver-des-clients`} prefetch={false} className="hh-row">
              <span className="hh-ic y">1</span>
              <span className="hh-tx">Publie dans les groupes Facebook<small>ton message est prêt à copier</small></span>
              <span className="hh-btn">Voir</span>
            </Link>
            <a href={partage ? '#whatsapp' : '#partager'} className="hh-row">
              <span className="hh-ic">2</span>
              <span className="hh-tx">Envoie ta fiche aux hôtes que tu connais<small>WhatsApp, e-mail ou lien à copier</small></span>
              <span className="hh-btn">Envoyer</span>
            </a>
            {badge && (
              <a href="#badge" className="hh-row">
                <span className="hh-ic">3</span>
                <span className="hh-tx">Mets le badge Guidhôte sur ton site<small>il mène à ta fiche et à tes avis</small></span>
                <span className="hh-btn">Voir</span>
              </a>
            )}
          </div>
        </>
      )}
    </section>
  )

  const avisPart = (
    <section {...card('avis', 1)}>
      <Lab>Avis</Lab>
      {note ? (
        <>
          <div className="hh-big">{noteFr(note.moyenne)}<small><span className="hh-stars">★★★★★</span> {note.nombre} avis</small></div>
          {publies.find(a => a.commentaire) && (
            <>
              <p className="hh-quote">« {String(publies.find(a => a.commentaire)!.commentaire).slice(0, 140)} »</p>
            </>
          )}
          <Link href={`${base}/avis`} prefetch={false} className="hh-cta l hh-int">Voir mes avis</Link>
        </>
      ) : (
        <>
          <div className="hh-ct">Ton premier avis arrive après ta première mission</div>
          <p className="hh-note">Après une mission obtenue par une demande d&apos;hôte, je demande son avis à l&apos;hôte. Pour décrocher cette première mission, partage ta fiche :</p>
          <a href="#partager" className="hh-cta l hh-int">Partager ma fiche</a>
        </>
      )}
    </section>
  )

  const vuesPart = isNew ? (
    <section {...card('vis', 4)}>
      <Lab>Qui voit ta fiche</Lab>
      <div className="pa-soon">
        <div className="pa-soon-bars" aria-hidden>{[34, 52, 28, 66, 44, 78, 58, 88, 62, 72, 48, 84, 68, 96].map((h, k) => <i key={k} style={{ height: `${h}%` }} />)}</div>
        <div>
          <div className="hh-ct">Tes visites s’afficheront ici</div>
          <p className="hh-note">Chaque fois qu’un hôte ouvre ta fiche, la visite est comptée, jour par jour. Tu verras aussi d’où il vient : Google, l’annuaire, Facebook ou ton lien partagé.</p>
          <a href="#partager" className="hh-cta g hh-int">Partager ma fiche</a>
        </div>
      </div>
    </section>
  ) : (
    <section {...card('vis', 4)}>
      <Lab>Qui voit ta fiche</Lab>
      <div className="pa-views">
        <div>
          <div className="hh-big">{vues14}<small>vue{pl(vues14)} en 14 jours</small></div>
          <ViewsColumns days={v.days} />
        </div>
        <div>
          <div className="pa-sub">D&apos;où ils viennent, sur 30 jours</div>
          <Suspense fallback={<p className="hh-note">Chargement…</p>}>
            <ViewSources metier={m.slug as never} fiche={fiche as never} db={getServiceClient()} />
          </Suspense>
          <Link href={`${base}/statistiques`} prefetch={false} className="hh-note hh-int">Toutes mes statistiques <ArrowRight size={12} weight="bold" /></Link>
        </div>
      </div>
    </section>
  )

  const devisPart = (
    <section {...card('devis', 1)}>
      <Lab>Mes devis</Lab>
      {docs.length > 0 ? (
        <>
          <div className="pa-money">
            {acceptedTotal > 0 ? <><b>{eur(acceptedTotal)}</b><span>acceptés</span></>
              : pendingTotal > 0 ? <><b>{eur(pendingTotal)}</b><span>en attente de réponse</span></>
              : <><b>{docs.length}</b><span>devis à envoyer</span></>}
          </div>
          <div className="pa-split" aria-hidden>
            {acceptedTotal > 0 && <i style={{ flex: acceptedTotal, background: 'var(--accent-text)' }} />}
            {pendingTotal > 0 && <i style={{ flex: pendingTotal, background: '#FFD56B' }} />}
          </div>
          <div className="pa-leg">
            {acceptedTotal > 0 && <span style={{ ['--c' as string]: 'var(--accent-text)' }}>Acceptés {eur(acceptedTotal)}</span>}
            {pendingTotal > 0 && <span style={{ ['--c' as string]: '#FFD56B' }}>En attente {eur(pendingTotal)}</span>}
          </div>
          <div className="hh-list">
            {lastDocs.map(d => {
              const st = displayStatus(d, today)
              return (
                <Link key={d.id} href={`${base}/devis`} prefetch={false} className="hh-row">
                  <span className="hh-ic">{d.client_name?.trim().charAt(0).toUpperCase() || 'D'}</span>
                  <span className="hh-tx">{d.client_name || 'Devis sans nom'}<small>{d.issue_date ? `${shortDay(d.issue_date)} · ` : ''}{eur(d.total_ttc)}</small></span>
                  <span className={`pa-st${st === 'accepte' ? '' : ' w'}`}>{DOC[st] ?? st}</span>
                </Link>
              )
            })}
          </div>
          <Link href={`${base}/devis/nouveau`} prefetch={false} className="hh-cta l hh-int">Nouveau devis</Link>
        </>
      ) : (
        <div className="pa-center">
          <div className="pa-sheet" aria-hidden><i /><i /><i /><i /><i /></div>
          <div className="hh-ct">Crée ton premier devis</div>
          <p className="hh-note">Envoyé par lien, le client l&apos;accepte en ligne.</p>
          <Link href={`${base}/devis/nouveau`} prefetch={false} className="hh-cta g hh-int">Créer mon premier devis</Link>
        </div>
      )}
    </section>
  )

  const clientsPart = (
    <section {...card('clients', 2)}>
      <Lab>Trouver des clients</Lab>
      <ClientComposer
        templates={proPostTemplates(m.slug as never, { prenom, ville, lien: postUrl })}
        author={prenom || 'Toi'} ficheUrl={postUrl} photo={photo}
        ficheTitle={`${String(fiche.pseudo || fiche.full_name || 'Ma fiche')}${ville ? `, ${ville}` : ''}`}
        groups={places} startEmpty={isNew}
      />
      <Link href={`${base}/trouver-des-clients`} prefetch={false} className="hh-note hh-int">Tous les groupes <ArrowRight size={12} weight="bold" /></Link>
    </section>
  )

  const newsPart = (
    <NewsCard news={news} lastSeen={profile?.last_seen_actualites_at ?? '1970-01-01T00:00:00Z'} i={i++} href={`${base}/actualites`} className={`pa-newsc${isNew ? ' pa-s4' : ''}`} empty="Les nouveautés de ton métier s’affichent ici." />
  )

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <InlineStyle css={HH_CSS} />
      <div className={`hh-grid pa-grid`}>
        <section className={`hh-c hh-hero pa-hero${isNew ? ' is-new' : ''}`} style={{ ['--i' as string]: 0 }}>
          <div className="hh-hero-top">
            <div className="hh-date">{dateLabel}</div>
            <h1 className="hh-h1">{isNew ? 'Bienvenue' : 'Bonjour'}{prenom ? <> <em>{prenom}</em></> : null}</h1>
            <div className="hh-live"><span className="hh-pulse" aria-hidden /><span>{live}</span></div>
          </div>
          {!isNew && (
            <div className="hh-hstats">
              {stats.map(st => <Link key={st.k} href={st.href} prefetch={false}><small>{st.k}</small><b>{st.v}</b><i>{st.s}</i></Link>)}
            </div>
          )}
          {partage
            ? <FicheLink pro={partage} badge={badge} />
            : <div className="pa-link" id="partager"><div className="pa-link-top"><span>Ta fiche publique</span></div><p className="hh-lead" style={{ marginTop: 8, fontSize: 13 }}>Ton lien à partager apparaît ici dès que ta fiche est en ligne.</p></div>}
        </section>

        {vuesPart}
        {kind === 'cleaner' && !isNew && !planningVide && <WeekAgenda slots={slots} today={today} href={`${base}/planning`} i={i++} />}
        {isNew ? (
          <>
            <div className="pa-rows">
              {kind === 'cleaner' && todayPart}
              {demandesPart}
              {fichePart}
              {clientsPart}
              {showDevis && devisPart}
            </div>
            {newsPart}
          </>
        ) : (
          <>
            <div className="pa-rows">
              {kind === 'cleaner' && todayPart}
              {demandesPart}
              {avisPart}
              {fichePart}
              {showDevis && devisPart}
            </div>
            <div className="pa-rows">
              {clientsPart}
              {newsPart}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** « https://www.monsite.fr/page » → « monsite.fr », pour l'aperçu du badge */
function siteHost(u: string): string | null {
  const h = u.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0]
  return h.includes('.') ? h : null
}

function Lab({ children }: { children: React.ReactNode }) {
  return <div className="hh-lab">{children}</div>
}

function WeekAgenda({ slots, today, href, i }: { slots: ProWeekSlot[]; today: string; href: string; i: number }) {
  const days = Array.from({ length: 7 }, (_, k) => addDaysIso(today, k))
  return (
    <section className="hh-c pa-week pa-s4" style={{ ['--i' as string]: i }}>
      <Lab>Ma semaine · {slots.length} ménage{pl(slots.length)}</Lab>
      <div className="pa-days">
        {days.map(d => {
          const dt = new Date(`${d}T12:00:00Z`)
          const mine = slots.filter(x => x.date === d).sort((x, y) => x.start.localeCompare(y.start))
          return (
            <div key={d} className={`pa-day${d === today ? ' on' : ''}${mine.length ? '' : ' free'}`}>
              <div className="pa-dh"><span>{d === today ? 'Aujourd’hui' : dt.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')}</span><b>{dt.getUTCDate()}</b></div>
              <div className="pa-jobs">
                {mine.length === 0 && <span className="pa-libre">libre</span>}
                {mine.slice(0, 3).map(x => (
                  <Link key={x.id} href={href} prefetch={false} className={`pa-job${x.done ? ' done' : x.sameDay ? ' tight' : ''}`}
                    title={`${heureFr(x.start)} · ${x.logement}${x.client ? ` · ${x.client}` : ''}${x.adresse ? ` · ${x.adresse}` : ''}`}>
                    <b>{heureFr(x.start)}</b><span>{x.logement}</span>
                  </Link>
                ))}
                {mine.length > 3 && <Link href={href} prefetch={false} className="pa-more">et {mine.length - 3} de plus</Link>}
              </div>
            </div>
          )
        })}
      </div>
      <div className="hh-legend">
        <span style={{ ['--c' as string]: '#7FB3A3' }}>fait</span>
        <span style={{ ['--c' as string]: '#004C3F' }}>à faire</span>
        <span style={{ ['--c' as string]: '#E0A800' }}>arrivée le jour même</span>
      </div>
    </section>
  )
}
