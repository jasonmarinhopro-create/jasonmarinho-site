'use client'

import { useState, useMemo, useTransition, useLayoutEffect, useRef } from 'react'
import {
  ArrowUpRight, UsersThree, FacebookLogo,
  Star, MagnifyingGlass, CaretDown, CaretUp, X,
  Check, EyeSlash, WifiHigh,
} from '@phosphor-icons/react/dist/ssr'
import { setGroupMembership, restoreAllDismissed } from './actions'
import FacebookTemplatesSection from './FacebookTemplatesSection'
import { cardTitle } from '@/lib/ui/surface'
import { groupOpenUrl } from '@/lib/pros/groupes-clients'

interface Group {
  id: string
  name: string
  platform: 'facebook' | 'whatsapp'
  description: string
  members_count: number
  url: string
  category: string
  tag: string | null
}

type MemberStatus = 'joined' | 'dismissed'

const FEATURED_CATEGORY = 'Groupes Jason & Driing'

const SUPER_CATEGORIES = [
  { id: 'hotes',          label: 'Hôtes LCD',      tags: ['Hôtes LCD', 'Gîtes', 'Investisseurs', 'Animaux'] },
  { id: 'voyageurs',      label: 'Voyageurs',       tags: ['Voyageurs'] },
  { id: 'conciergeries',  label: 'Conciergeries',   tags: ['Conciergeries'] },
  { id: 'regions',        label: 'Régions',         tags: ['Alpes', 'Auvergne', 'Belgique', 'Bourgogne', 'Bretagne', 'Corse', 'Hauts-de-France', 'Île-de-France', 'Montagne', 'Normandie', 'Occitanie', 'PACA', 'Plage', 'Pyrénées', 'Réunion', 'Ski'] },
] as const

// Mapping adresse (mots-clés) → tag région des groupes FB
const REGION_KEYWORDS: Record<string, string[]> = {
  'Île-de-France':   ['paris', 'île-de-france', 'ile-de-france', 'idf', ' 75', ' 77', ' 78', ' 91', ' 92', ' 93', ' 94', ' 95'],
  'PACA':            ['paca', 'provence', 'marseille', 'nice', 'aix-en-provence', 'cannes', 'avignon', 'toulon', 'antibes', ' 13', ' 83', ' 84', ' 04', ' 05', ' 06'],
  'Bretagne':        ['bretagne', 'rennes', 'brest', 'quimper', 'lorient', 'vannes', 'saint-malo', 'dinard', ' 22', ' 29', ' 35', ' 56'],
  'Normandie':       ['normandie', 'rouen', 'caen', 'le havre', 'cherbourg', 'évreux', 'deauville', 'honfleur', ' 14', ' 27', ' 50', ' 61', ' 76'],
  'Occitanie':       ['occitanie', 'toulouse', 'montpellier', 'nîmes', 'nimes', 'perpignan', 'narbonne', 'sète', ' 31', ' 34', ' 11', ' 66', ' 30', ' 81', ' 82', ' 09'],
  'Hauts-de-France': ['hauts-de-france', 'lille', 'amiens', 'roubaix', 'tourcoing', 'arras', 'calais', ' 59', ' 62', ' 60', ' 02', ' 80'],
  'Auvergne':        ['auvergne', 'clermont-ferrand', 'clermont', 'vichy', ' 63', ' 15', ' 43', ' 03'],
  'Bourgogne':       ['bourgogne', 'dijon', 'beaune', 'nevers', 'mâcon', 'macon', 'auxerre', ' 21', ' 58', ' 71', ' 89'],
  'Corse':           ['corse', 'ajaccio', 'bastia', 'porto-vecchio', 'calvi', 'bonifacio', ' 20', ' 2a', ' 2b'],
  'Réunion':         ['réunion', 'reunion', 'saint-denis', 'saint-pierre', 'saint-paul', ' 974'],
  'Belgique':        ['belgique', 'belgium', 'bruxelles', 'brussels', 'liège', 'anvers', 'antwerpen', 'gand', 'ghent', 'namur'],
  'Alpes':           ['alpes', 'chamonix', 'megève', 'megeve', 'grenoble', 'annecy', 'savoie', 'isère', 'haute-savoie', 'tignes', 'val d\'isère', 'val d isere', 'val thorens', 'courchevel', ' 73', ' 74', ' 38'],
  'Pyrénées':        ['pyrénées', 'pyrenees', 'pau', 'tarbes', 'lourdes', 'biarritz', ' 64', ' 65'],
  'Montagne':        ['montagne', 'station de ski', 'massif', 'morzine', 'avoriaz', 'la plagne', 'les arcs', 'serre-chevalier'],
  'Plage':           ['plage', 'côte d\'azur', 'cote d azur', 'arcachon', 'biarritz', 'la baule', 'cap d\'agde', 'cap ferret'],
  'Ski':             ['ski', 'station', 'chamonix', 'megève', 'megeve', 'val thorens', 'courchevel', 'tignes', 'val d\'isère'],
}

function detectRegions(adresses: string[]): Set<string> {
  const detected = new Set<string>()
  for (const addr of adresses) {
    const text = ' ' + addr.toLowerCase() + ' '
    for (const [region, keywords] of Object.entries(REGION_KEYWORDS)) {
      for (const kw of keywords) {
        if (text.includes(kw.toLowerCase())) {
          detected.add(region)
          break
        }
      }
    }
  }
  return detected
}

function parseTags(tag: string | null): string[] {
  if (!tag) return []
  return tag.split(',').map(t => t.trim()).filter(Boolean)
}

function fmtNum(n: number): string {
  if (n >= 1000) {
    const k = n / 1000
    return `${k % 1 === 0 ? k : k.toFixed(1).replace('.', ',')}k`
  }
  return n.toLocaleString('fr-FR')
}

export default function CommunauteView({
  groups,
  userId,
  initialMemberships,
  userAdresses,
  facebookTemplates,
  userLogements,
  savedFbPosts,
  guide,
}: {
  groups: Group[]
  userId: string | null
  initialMemberships: Record<string, MemberStatus>
  userAdresses: string[]
  facebookTemplates: { id: string; title: string; content: string }[]
  userLogements: { id: string; nom: string; lien_driing: string | null }[]
  savedFbPosts: { id: string; logement_id: string | null; title: string; content: string }[]
  /** Bandeau Guide LCD (composant serveur) posé en bas, dans le flux des blocs */
  guide?: React.ReactNode
}) {
  const [search, setSearch]             = useState('')
  const [activeCategory, setCategory]   = useState<string | null>(null)
  const [activeRegion, setRegion]       = useState<string | null>(null)
  const [featuredOpen, setFeaturedOpen] = useState(false)
  const [memberships, setMemberships]     = useState(initialMemberships)
  const [showDismissed, setShowDismissed] = useState(false)
  const [, startTransition] = useTransition()
  const containerRef = useRef<HTMLDivElement>(null)

  // Force all fade-up elements visible after every render.
  // animation-fill-mode:both sets opacity:0 before the animation fires;
  // React 18 client-side navigation can prevent animations from firing → black screen.
  // Running with no deps array ensures new elements from state changes (e.g. "Voir" click) are also fixed.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.querySelectorAll<HTMLElement>('.fade-up').forEach(el => {
      el.style.animation = 'none'
      el.style.opacity = '1'
      el.style.transform = 'none'
    })
  })

  const joinedGroups = useMemo(
    () => groups.filter(g => memberships[g.id] === 'joined'),
    [groups, memberships]
  )
  const totalReach = joinedGroups.reduce((sum, g) => sum + (g.members_count || 0), 0)
  const dismissedCount = groups.filter(g => memberships[g.id] === 'dismissed').length

  // Total possible (Facebook only, ni rejoint ni dismissed)
  const fbGroups = groups.filter(g => g.platform === 'facebook')
  const totalFbReach = fbGroups.reduce((sum, g) => sum + (g.members_count || 0), 0)
  const coveragePct = totalFbReach > 0 ? Math.round((totalReach / totalFbReach) * 100) : 0
  const unexploitedReach = fbGroups
    .filter(g => !memberships[g.id])
    .reduce((sum, g) => sum + (g.members_count || 0), 0)

  // Régions détectées depuis les adresses des logements de l'utilisateur
  const detectedRegions = useMemo(() => detectRegions(userAdresses), [userAdresses])

  // "Pour toi" : top 4 groupes recommandés
  // - Si régions détectées ET groupes correspondants → recos régionales
  // - Sinon : top 4 groupes par membres (label honnête "Top groupes")
  const recommended = useMemo(() => {
    const candidates = fbGroups.filter(g =>
      !memberships[g.id] && g.category !== FEATURED_CATEGORY
    )
    if (detectedRegions.size > 0) {
      const matched = candidates.filter(g => {
        const tags = parseTags(g.tag)
        return tags.some(t => detectedRegions.has(t))
      })
      if (matched.length > 0) {
        return {
          groups: matched.sort((a, b) => (b.members_count ?? 0) - (a.members_count ?? 0)).slice(0, 4),
          isRegional: true,
        }
      }
    }
    return {
      groups: candidates.sort((a, b) => (b.members_count ?? 0) - (a.members_count ?? 0)).slice(0, 4),
      isRegional: false,
    }
  }, [fbGroups, memberships, detectedRegions])
  const recommendedGroups = recommended.groups
  const isRegionalReco = recommended.isRegional

  // Régions présentes dans les données (pour le sous-filtre)
  const availableRegions = useMemo(() => {
    const regionTags = SUPER_CATEGORIES.find(c => c.id === 'regions')?.tags ?? []
    const set = new Set<string>()
    groups.forEach(g => parseTags(g.tag).forEach(t => { if (regionTags.includes(t as never)) set.add(t) }))
    return [...set].sort()
  }, [groups])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const catTags = activeCategory
      ? SUPER_CATEGORIES.find(c => c.id === activeCategory)?.tags ?? []
      : []
    return groups.filter(g => {
      // Facebook only, les groupes WhatsApp ne sont plus affichés
      if (g.platform !== 'facebook') return false
      if (!showDismissed && memberships[g.id] === 'dismissed') return false
      if (activeRegion && !parseTags(g.tag).includes(activeRegion)) return false
      if (!activeRegion && catTags.length > 0 && !parseTags(g.tag).some(t => catTags.includes(t as never))) return false
      if (!q) return true
      return (
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        parseTags(g.tag).join(' ').toLowerCase().includes(q)
      )
    })
  }, [groups, search, activeCategory, activeRegion, memberships, showDismissed])

  const grouped: Record<string, Group[]> = {}
  filtered.forEach(g => {
    const cat = g.category || 'Général'
    if (!grouped[cat]) grouped[cat] = []
    grouped[cat].push(g)
  })

  const featuredGroups  = grouped[FEATURED_CATEGORY] ?? []
  const otherCategories = Object.entries(grouped).filter(([c]) => c !== FEATURED_CATEGORY)
  const isFiltering = search !== '' || activeCategory !== null || activeRegion !== null

  function toggleJoined(groupId: string) {
    const next: MemberStatus | null = memberships[groupId] === 'joined' ? null : 'joined'
    setMemberships(prev => {
      const u = { ...prev }
      if (next === null) delete u[groupId]
      else u[groupId] = next
      return u
    })
    if (userId) startTransition(() => { setGroupMembership(groupId, next) })
  }

  function dismiss(groupId: string) {
    setMemberships(prev => ({ ...prev, [groupId]: 'dismissed' }))
    if (userId) startTransition(() => { setGroupMembership(groupId, 'dismissed') })
  }

  function restore(groupId: string) {
    setMemberships(prev => { const u = { ...prev }; delete u[groupId]; return u })
    if (userId) startTransition(() => { setGroupMembership(groupId, null) })
  }

  function clearFilters() { setSearch(''); setCategory(null); setRegion(null) }

  function renderCard(g: Group, featured = false) {
    const isJoined    = memberships[g.id] === 'joined'
    const isDismissed = memberships[g.id] === 'dismissed'
    const tags        = parseTags(g.tag)

    return (
      <div
        style={s.card}
        className="fb-gcard"
      >
        {/* Badge masqué */}
        {isDismissed && (
          <div style={s.dismissedBadge}>
            <EyeSlash size={10} />
            Masqué
          </div>
        )}

        {/* Icon + name + tags */}
        <div style={s.cardTop}>
          <div style={{
            ...s.platformIcon,
            background: featured ? 'rgba(255,213,107,0.08)' : 'var(--accent-bg)',
            border: `1px solid ${featured ? 'rgba(255,213,107,0.18)' : 'var(--accent-border)'}`,
          }}>
            <FacebookLogo size={18} color="var(--accent-text)" weight="fill" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={featured ? s.featuredName : s.groupName}>{g.name}</h3>
            {tags.length > 0 && (
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '5px' }}>
                {tags.map(t => (
                  <span key={t} style={featured ? s.tagPill : s.inlineTag}>{t}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        {g.description && <p style={s.desc}>{g.description}</p>}

        {/* Member count */}
        {g.members_count > 0 && (
          <div style={s.statRow}>
            <span style={s.statBubble}>
              <UsersThree size={13} color="var(--accent-text)" weight="fill" />
              <strong style={s.statNum}>{fmtNum(g.members_count)}</strong>
              <span style={s.statLbl}>membres</span>
            </span>
            {isJoined && (
              <span style={s.reachBadge}>
                <WifiHigh size={11} weight="fill" />
                Portée active
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div style={s.actions}>
          <a
            href={groupOpenUrl(g.id, 'hote')} target="_blank" rel="noopener noreferrer"
            style={{ ...s.joinLink, ...(featured ? s.joinLinkFeatured : {}) }}
          >
            Rejoindre <ArrowUpRight size={12} />
          </a>
          {isDismissed ? (
            <button onClick={() => restore(g.id)} style={s.restoreBtn}>Restaurer</button>
          ) : (
            <>
              <button
                onClick={() => toggleJoined(g.id)}
                style={{ ...s.statusBtn, ...(isJoined ? s.statusBtnOn : {}) }}
              >
                <Check size={12} weight={isJoined ? 'bold' : 'regular'} />
                {isJoined ? "J'y suis" : "J'y suis ?"}
              </button>
              {!isJoined && (
                <button onClick={() => dismiss(g.id)} style={s.dismissBtn} title="Pas intéressé">
                  <X size={11} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} style={s.page} className="communaute-no-fade">

      {/* Page en blocs blancs (08/12/2026, règle « Trois blocs ») : le titre
          et la portée dans le 1er bloc, puis les groupes à gauche et le post
          à droite, 10 px entre chaque bloc. Avant : un HubHero dégradé. */}
      <section className="jm-block fb-intro">
        <div style={{ flex: '1 1 420px', minWidth: 0 }}>
          <div style={s.eyebrow}><FacebookLogo size={14} weight="fill" /> Groupes Facebook</div>
          <h1 style={s.pageTitle}>
            Des voyageurs t&apos;attendent, <em style={{ fontStyle: 'italic', color: 'var(--accent-text)' }}>sans commission</em>
          </h1>
          <p style={s.pageDesc}>
            Des centaines de milliers de voyageurs cherchent une location dans ces groupes. Publie ton annonce et reçois des réservations en direct.
          </p>
          <ol style={s.steps}>
            {([['Rejoins', 'les groupes de ta région'], ['Copie', 'ton post prêt à l’emploi'], ['Publie', 'et réponds aux messages']] as const).map(([verb, rest], i) => (
              <li key={verb} style={s.step}>
                <span style={s.stepNum}>{i + 1}</span>
                <span><strong style={{ color: 'var(--text)' }}>{verb}</strong> {rest}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="jm-strip fb-reach">
          <div>
            <span style={s.reachVal}>{fmtNum(totalReach)}</span>
            <span style={s.reachLbl}>voyageurs dans tes {joinedGroups.length > 1 ? `${joinedGroups.length} groupes` : 'groupes'}</span>
            <div style={s.coverageBar}><div style={{ ...s.coverageFill, width: `${coveragePct}%` }} /></div>
          </div>
          <div>
            <span style={{ ...s.reachVal, color: unexploitedReach > 0 ? 'var(--ton-ambre)' : 'var(--text)' }}>
              {unexploitedReach > 0 ? `+${fmtNum(unexploitedReach)}` : '0'}
            </span>
            <span style={s.reachLbl}>encore à atteindre</span>
          </div>
        </div>
      </section>

      <div className="fb-layout">
        <aside className="fb-aside">
          <FacebookTemplatesSection
            templates={facebookTemplates}
            logements={userLogements}
            savedPosts={savedFbPosts}
            joinedCount={joinedGroups.length}
          />
        </aside>
        <div className="fb-main">

      {/* Pour toi : recommandations contextuelles */}
      {recommendedGroups.length > 0 && !isFiltering && (
        <section className="jm-block">
          <div style={s.blockHead}>
            <h2 style={cardTitle}>{isRegionalReco ? 'Recommandés pour toi' : 'À fort potentiel'}</h2>
            {isRegionalReco && (
              <span style={s.recommendedRegions}>
                {Array.from(detectedRegions).slice(0, 3).join(' · ')}
              </span>
            )}
          </div>
          <p style={s.blockSub}>
            {isRegionalReco
              ? 'Détectés depuis l\'adresse de tes logements.'
              : detectedRegions.size > 0
              ? `Aucun groupe pour ${Array.from(detectedRegions)[0]} pour le moment : voici les groupes les plus suivis.`
              : 'Les groupes les plus suivis que tu n\'as pas encore rejoints.'
            }
          </p>
          <div className="dash-grid-2">
            {recommendedGroups.map(g => (
              <div key={g.id}>
                {renderCard(g, false)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Communauté Driing, accordéon discret */}
      {featuredGroups.length > 0 && (
        <section className="jm-block" style={{ paddingTop: 14, paddingBottom: 14 }}>
          <button onClick={() => setFeaturedOpen(v => !v)} style={s.driingHeader}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={14} weight="fill" color="var(--accent-text)" />
              <span style={cardTitle}>Communauté Driing</span>
              <span style={s.sectionCount}>{featuredGroups.length}</span>
            </span>
            <span style={s.driingToggle}>
              {featuredOpen ? <CaretUp size={11} /> : <CaretDown size={11} />}
              {featuredOpen ? 'Réduire' : 'Voir'}
            </span>
          </button>
          {featuredOpen && (
            <div className="dash-grid-2" style={{ marginTop: '14px' }}>
              {featuredGroups.map(g => (
                <div key={g.id}>
                  {renderCard(g, false)}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tous les groupes : recherche, filtres et catégories dans un seul bloc */}
      <section className="jm-block">
        <div style={s.blockHead}>
          <h2 style={cardTitle}>Tous les groupes</h2>
          <span style={s.sectionCount}>{filtered.length}</span>
        </div>
      <div style={s.filtersWrap}>
        {/* Recherche */}
        <div style={s.searchRow}>
          <MagnifyingGlass size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un groupe…"
            style={s.searchInput}
          />
          {search && (
            <button onClick={() => setSearch('')} style={s.clearBtn} aria-label="Effacer">
              <X size={11} />
            </button>
          )}
        </div>

        {/* Catégories : 4 groupes larges */}
        <div style={s.filterLine} className="communaute-filter-line">
          <span style={s.filterLbl} className="filter-lbl">Catégorie</span>
          <div style={s.chipRow}>
            {SUPER_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setCategory(activeCategory === cat.id ? null : cat.id)}
                style={{ ...s.chip, ...(activeCategory === cat.id ? s.chipOn : {}) }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sous-filtre régions, visible seulement quand "Régions" est sélectionné */}
        {activeCategory === 'regions' && availableRegions.length > 0 && (
          <div style={s.filterLine} className="communaute-filter-line">
            <span style={{ ...s.filterLbl, color: 'var(--text-muted)' }} className="filter-lbl">Région</span>
            <div style={s.tagsScroll}>
              {availableRegions.map(r => (
                <button
                  key={r}
                  onClick={() => setRegion(activeRegion === r ? null : r)}
                  style={{ ...s.chip, ...(activeRegion === r ? s.chipOn : {}), flexShrink: 0 }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {isFiltering && (
          <button onClick={clearFilters} style={s.resetLink}>
            <X size={10} /> Effacer les filtres
          </button>
        )}
      </div>

      {/* Aucun résultat */}
      {filtered.length === 0 && isFiltering && (
        <div style={s.empty}>
          <MagnifyingGlass size={28} color="var(--text-muted)" />
          <p>Aucun groupe ne correspond à ta recherche.</p>
          <button onClick={clearFilters} style={s.resetBtn}>Effacer les filtres</button>
        </div>
      )}

      {/* Catégories, séparées par un trait fin */}
      {otherCategories.map(([category, catGroups]) => (
        <div key={category} style={s.section}>
          <div style={s.sectionLabel}>
            <UsersThree size={14} />
            {category}
            <span style={s.sectionCount}>{catGroups.length}</span>
          </div>
          <div className="dash-grid-2">
            {catGroups.map(g => (
              <div key={g.id}>
                {renderCard(g)}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Groupes masqués */}
      {dismissedCount > 0 && (
        <div style={s.dismissedBar}>
          <EyeSlash size={14} color="var(--text-muted)" />
          <span style={{ fontSize: '13px', color: 'var(--text-3)', flex: 1 }}>
            {dismissedCount} groupe{dismissedCount > 1 ? 's' : ''} masqué{dismissedCount > 1 ? 's' : ''}
          </span>
          <button onClick={() => setShowDismissed(v => !v)} style={s.showHiddenBtn}>
            {showDismissed ? 'Masquer' : 'Voir'}
          </button>
          <button
            onClick={() => {
              setMemberships(prev => {
                const u = { ...prev }
                Object.keys(u).forEach(k => { if (u[k] === 'dismissed') delete u[k] })
                return u
              })
              setShowDismissed(false)
              if (userId) startTransition(() => { restoreAllDismissed() })
            }}
            style={s.restoreAllBtn}
          >
            Tout restaurer
          </button>
        </div>
      )}

      {/* État vide */}
      {groups.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-3)' }}>
          <UsersThree size={36} color="var(--text-muted)" />
          <p style={{ marginTop: '12px', fontSize: '14px' }}>Aucun groupe disponible pour l&apos;instant.</p>
        </div>
      )}
      </section>
        </div>
      </div>

      {/* Guide LCD : dans le flux de la page (chargé avec elle, 10 px dessous) */}
      {guide}

      <style>{`
        .fb-intro { display: flex; flex-wrap: wrap; align-items: center; gap: 20px 32px; }
        .fb-reach { flex: 0 1 380px; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        .fb-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; align-items: start; }
        .fb-aside, .fb-main { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
        .fb-gcard { transition: background .15s ease; }
        .fb-gcard:hover { background: var(--accent-bg) !important; }
        @media (max-width: 900px) { .fb-reach { flex-basis: 100%; } }
        @media (min-width: 1200px) {
          .fb-layout { grid-template-columns: minmax(0, 1fr) 400px; }
          .fb-aside { order: 2; position: sticky; top: calc(var(--header-h, 64px) + 10px); }
          .fb-main { order: 1; }
        }
      `}</style>
    </div>
  )
}

/* ─────────────────────── Styles ─────────────────────── */
const s: Record<string, React.CSSProperties> = {
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 10 },
  eyebrow: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--accent-text)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '8px' },
  steps: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px' },
  step: { display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px 6px 6px', borderRadius: '999px', background: 'var(--tile-bg)', fontSize: '13px', color: 'var(--text-2)' },
  stepNum: { width: '22px', height: '22px', borderRadius: '50%', background: 'var(--accent-text)', color: 'var(--bg)', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  reachVal: { fontFamily: 'var(--font-fraunces), serif', fontSize: '28px', lineHeight: 1.1, fontWeight: 500, color: 'var(--accent-text)', fontVariantNumeric: 'tabular-nums' },
  reachLbl: { fontSize: '12.5px', color: 'var(--text-3)', lineHeight: 1.35 },
  blockHead: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
  blockSub: { fontSize: '13px', color: 'var(--text-3)', margin: '4px 0 14px' },
  heroStatVal: { fontFamily: 'var(--font-fraunces), serif', fontSize: '32px', lineHeight: 1.05, fontWeight: 500 },
  heroStatLbl: { fontSize: '12.5px', color: 'var(--text-3)', marginTop: '4px' },
  intro:    { marginBottom: '28px' },
  pageTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(26px,3vw,34px)', fontWeight: 400, color: 'var(--text)', margin: '0 0 8px', lineHeight: 1.15, letterSpacing: '-0.4px' },
  pageDesc: { fontSize: '14.5px', color: 'var(--text-2)', lineHeight: 1.6, margin: '0 0 16px', maxWidth: '600px' },

  /* Stats banner */
  banner: {
    display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap',
    padding: '18px 22px', borderRadius: '16px', marginBottom: '32px',
    background: 'linear-gradient(135deg, rgba(255,213,107,0.07) 0%, rgba(0,76,63,0.07) 100%)',
    border: '1px solid rgba(255,213,107,0.18)',
  },
  bannerStat: { display: 'flex', alignItems: 'center', gap: '12px' },
  bannerDiv:  { width: '1px', height: '36px', background: 'var(--border)', flexShrink: 0 },
  bannerLbl:  { fontSize: '11px', color: 'var(--text-3)', fontWeight: 600, letterSpacing: '0.4px', textTransform: 'uppercase' as const },
  bannerVal:  { fontSize: '20px', fontWeight: 700, color: 'var(--text)', lineHeight: 1.2, marginTop: '2px' },
  bannerSub:  { fontSize: '13px', fontWeight: 400, color: 'var(--text-2)' },
  coverageBar: { height: '5px', background: 'var(--line-soft)', borderRadius: '3px', overflow: 'hidden' as const, width: '100%', marginTop: '8px' },
  coverageFill: { height: '100%', background: 'var(--accent-text)', borderRadius: '3px', transition: 'width 0.4s' },

  /* Filtres */
  filtersWrap: { display: 'flex', flexDirection: 'column' as const, gap: '10px', marginTop: '14px' },
  searchRow: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '12px', background: 'var(--tile-bg)', border: '1px solid var(--line-soft)' },
  searchInput: {
    flex: 1, background: 'transparent', border: 'none', outline: 'none',
    color: 'var(--text)', fontSize: '14px', fontFamily: 'var(--font-outfit), sans-serif',
  } as React.CSSProperties,
  clearBtn: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '6px', width: '20px', height: '20px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0,
  },
  filterLine: { display: 'flex', alignItems: 'center', gap: '10px' },
  filterLbl: {
    fontSize: '11px', fontWeight: 600, letterSpacing: '0.5px',
    textTransform: 'uppercase' as const, color: 'var(--text-3)',
    flexShrink: 0, minWidth: '72px',
  },
  chipRow:  { display: 'flex', gap: '6px', flexWrap: 'wrap' as const },
  tagsScroll: {
    display: 'flex', gap: '6px',
    overflowX: 'auto', paddingBottom: '4px',
    scrollbarWidth: 'none',
  } as React.CSSProperties,
  chip: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 13px', borderRadius: '999px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 500, fontFamily: 'var(--font-outfit), sans-serif', background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', color: 'var(--text-2)', whiteSpace: 'nowrap' as const },
  chipOn: { background: 'var(--accent-bg-2)', border: '1px solid var(--accent-border-2)', color: 'var(--accent-text)', fontWeight: 600 },
  chipTag: {
    background: 'rgba(147,197,253,0.1)', border: '1px solid rgba(147,197,253,0.25)',
    color: 'rgba(147,197,253,0.85)',
  },
  resetLink: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '999px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, fontFamily: 'var(--font-outfit), sans-serif', background: 'none', border: '1px solid var(--line-soft)', color: 'var(--text-3)' },

  /* Empty */
  empty: { textAlign: 'center', padding: '32px 0 8px', color: 'var(--text-3)', fontSize: '14px', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: '10px' },
  resetBtn: { padding: '8px 18px', borderRadius: '10px', cursor: 'pointer', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)', fontSize: '13px' },

  /* Featured section */
  featuredSection: {
    marginBottom: '40px', padding: '22px 24px', borderRadius: '20px',
    background: 'linear-gradient(135deg, rgba(255,213,107,0.05) 0%, rgba(255,213,107,0.02) 100%)',
    border: '1px solid rgba(255,213,107,0.15)',
  },
  featuredHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    gap: '12px', marginBottom: '6px',
  },
  featuredBadge: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '4px 11px', borderRadius: '999px',
    background: 'rgba(255,213,107,0.1)', border: '1px solid rgba(255,213,107,0.25)',
    color: 'var(--accent-text)', fontSize: '12px', fontWeight: 600,
  },
  collapseBtn: {
    display: 'flex', alignItems: 'center', gap: '5px',
    padding: '5px 12px', borderRadius: '8px',
    background: 'var(--surface)', border: '1px solid var(--border)',
    color: 'var(--text-muted)', fontSize: '12px', cursor: 'pointer', flexShrink: 0,
  },
  featuredSub: {
    fontSize: '13px', color: 'var(--text-3)', fontWeight: 300,
    marginBottom: '20px', marginTop: '4px',
  },
  featuredCard: {
    padding: '18px', borderRadius: '14px',
    display: 'flex', flexDirection: 'column' as const, gap: '10px',
    background: 'rgba(255,213,107,0.03)', border: '1px solid rgba(255,213,107,0.1)',
    height: '100%',
  },
  featuredName: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '15px', fontWeight: 400,
    color: 'var(--text)', margin: 0,
  },
  tagPill: {
    fontSize: '11px', fontWeight: 600, letterSpacing: '0.4px',
    color: 'var(--accent-text)', background: 'rgba(0,76,63,0.08)',
    border: '1px solid var(--border)', borderRadius: '100px', padding: '2px 8px',
  },

  /* Pour toi recommendations */
  recommendedSection: {
    marginBottom: '36px',
    padding: '20px 22px',
    borderRadius: '16px',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
  },
  recommendedHeader: {
    display: 'flex', flexDirection: 'column' as const, gap: '4px',
    marginBottom: '14px',
  },
  recommendedLabel: {
    fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)',
    letterSpacing: '0.3px',
  },
  recommendedRegions: { fontSize: '11.5px', fontWeight: 600, color: 'var(--accent-text)', padding: '2px 9px', borderRadius: '100px', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' },
  recommendedSub: {
    fontSize: '12px', color: 'var(--text-2)', fontWeight: 400,
  },

  /* Other sections */
  section: { marginTop: '18px', paddingTop: '18px', borderTop: '1px solid var(--line-soft)' },
  sectionLabel: { display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase' as const, color: 'var(--text-3)', marginBottom: '12px' },
  sectionCount: { fontSize: '11px', fontWeight: 600, padding: '1px 8px', borderRadius: '100px', background: 'var(--tile-bg)', color: 'var(--text-3)', letterSpacing: 0, textTransform: 'none' as const },
  sectionLabelSober: {
    fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px',
    textTransform: 'uppercase' as const, color: 'var(--text-2)',
  },
  driingWrap: { marginBottom: '24px' },
  driingHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: 0, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-outfit), sans-serif' },
  driingToggle: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    fontSize: '12px', fontWeight: 500, color: 'var(--text-3)',
  },
  card: { padding: '16px', borderRadius: '14px', background: 'var(--tile-bg)', border: '1px solid transparent', display: 'flex', flexDirection: 'column' as const, gap: '10px', height: '100%' },

  /* Shared card elements */
  cardTop: { display: 'flex', alignItems: 'flex-start', gap: 'var(--s-3)' },
  platformIcon: {
    width: '40px', height: '40px', borderRadius: 'var(--r-md)', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'transform var(--d-base) var(--ease-spring)',
  },
  groupName: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: 'var(--t-md)', fontWeight: 500,
    color: 'var(--text)', margin: 0,
    letterSpacing: 'var(--ls-snug)',
  },
  inlineTag: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    fontSize: 'var(--t-xs)', fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--r-pill)',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    color: 'var(--accent-text)',
  },
  desc: {
    fontSize: 'var(--t-sm)', fontWeight: 400, color: 'var(--text-2)',
    lineHeight: 'var(--lh-relax)', margin: 0, flex: 1,
  },

  /* Stats row */
  statRow: { display: 'flex', alignItems: 'center', gap: 'var(--s-2)', flexWrap: 'wrap' as const },
  statBubble: { display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)', padding: '4px 10px', borderRadius: 'var(--r-sm)', background: 'var(--panel-bg)', border: '1px solid var(--line-soft)', fontSize: 'var(--t-xs)', color: 'var(--text-2)' },
  statNum: { fontWeight: 700, fontSize: 'var(--t-base)', color: 'var(--text)', fontVariantNumeric: 'tabular-nums' as const },
  statLbl: { color: 'var(--text-3)', fontSize: 'var(--t-xs)' },
  reachBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--success-1)',
    background: 'var(--success-bg)', border: '1px solid var(--success-border)',
    padding: '3px 10px', borderRadius: 'var(--r-pill)',
  },

  /* Card actions */
  actions: {
    display: 'flex', alignItems: 'center', gap: '8px',
    marginTop: 'auto', flexWrap: 'wrap' as const, paddingTop: '4px',
  },
  joinLink: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', textDecoration: 'none', fontSize: '12px', fontWeight: 700, background: 'var(--accent-text)', border: '1px solid var(--accent-text)', color: 'var(--bg)' },
  joinLinkFeatured: {
    background: 'rgba(255,213,107,0.12)', border: '1px solid rgba(255,213,107,0.25)',
    color: 'var(--accent-text)',
  },
  statusBtn: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, background: 'var(--panel-bg)', border: '1px solid var(--line-soft)', color: 'var(--text-3)' },
  statusBtnOn: { background: 'var(--accent-bg-2)', border: '1px solid var(--accent-border-2)', color: 'var(--accent-text)', fontWeight: 600 },
  dismissBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '8px', cursor: 'pointer', background: 'none', border: '1px solid var(--line-soft)', color: 'var(--text-muted)', flexShrink: 0 },
  restoreBtn: {
    fontSize: '11px', color: 'var(--text-muted)', background: 'none',
    border: '1px solid var(--border)', padding: '5px 10px',
    borderRadius: '7px', cursor: 'pointer',
  },

  /* Badge masqué sur la carte */
  dismissedBadge: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    fontSize: '10px', fontWeight: 600, letterSpacing: '0.3px',
    color: 'var(--text-muted)', background: 'var(--surface)',
    border: '1px solid var(--border)', borderRadius: '6px',
    padding: '2px 7px', alignSelf: 'flex-start',
  },

  /* Dismissed bar */
  dismissedBar: { display: 'flex', alignItems: 'center', gap: '10px', marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--line-soft)' },
  showHiddenBtn: { fontSize: '12px', color: 'var(--accent-text)', background: 'none', border: '1px solid var(--accent-border)', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer' },
  restoreAllBtn: { fontSize: '12px', color: 'var(--accent-text)', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', padding: '4px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 },
}
