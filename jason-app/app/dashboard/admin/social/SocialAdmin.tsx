'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  Plus, ArrowClockwise, X, CheckCircle, XCircle, Clock, UploadSimple, ImageSquare,
  Heart, ChatCircle, CalendarBlank, PencilSimple, Check, ShareNetwork, PaperPlaneTilt, ChartBar, ChatsCircle, Robot, Trash, Rows,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { nextDispatchRun } from '@/lib/social/dispatch-time'
import { createSocialPost, updateSocialPost, retrySocialPost, deleteScheduledPost, disconnectSocialAccount, uploadSocialMedia, refreshPostStats, refreshAllStats, setSocialCadence, markTargetPublished, markTargetFailed, dismissFailedTargets } from './actions'
import { CalendarInput, TimePickerInput } from '@/components/ui/CalendarInput'
import SocialStats from './SocialStats'
import SocialComments from './SocialComments'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import SocialHome, { type SocialCommentRow, type VisitRow } from './SocialHome'
import SocialVoix, { usePrises } from './SocialVoix'
import PostPreview from './PostPreview'
import { estGuide } from '@/lib/social/autopilot'
import type { CompteStat, PinStat } from '@/lib/social/pinterest'
import SocialComprendre from './SocialComprendre'
import { SpaceHeader, SpaceConsignes, PinterestSpace, YoutubeVideos, spaceTabs, type SpaceTab } from './SocialSpace'
import type { PinRow, VideoRow } from '@/lib/social/cm-docs'
import { PLATFORM_META, IMPLEMENTED_PLATFORMS, ALL_PLATFORMS, TARGET_STATUS_LABEL, SPACES, SPACE_ORDER, postOnNetwork, type Space } from './constants'

export interface SocialAccountRow {
  id: string
  platform: 'facebook' | 'instagram' | 'linkedin' | 'threads' | 'youtube' | 'pinterest'
  external_account_id: string
  display_name: string | null
  status: 'active' | 'expired' | 'revoked'
  token_expires_at: string | null
  created_at: string
}

export interface SocialPostTargetRow {
  id: string
  post_id: string
  platform: string
  status: 'pending' | 'publishing' | 'published' | 'failed'
  external_post_id: string | null
  error: string | null
  published_at: string | null
  body_override: string | null
  like_count: number | null
  view_count?: number | null
  comment_count: number | null
  stats_updated_at: string | null
}

export interface CadenceConfig {
  weekdays: number[] // ISO : 1 = lundi ... 7 = dimanche
  timeOfDay: string  // "HH:MM"
}

const WEEKDAY_LABELS: Array<{ iso: number; label: string }> = [
  { iso: 1, label: 'Lun' }, { iso: 2, label: 'Mar' }, { iso: 3, label: 'Mer' },
  { iso: 4, label: 'Jeu' }, { iso: 5, label: 'Ven' }, { iso: 6, label: 'Sam' }, { iso: 7, label: 'Dim' },
]

// Prochain créneau qui matche la cadence, dans le futur, et qui n'entre pas
// en collision avec un post déjà programmé (± 1 min).
function nextFreeSlot(cadence: CadenceConfig, existingScheduled: string[]): Date | null {
  if (cadence.weekdays.length === 0) return null
  const [h, m] = cadence.timeOfDay.split(':').map(Number)
  const taken = new Set(existingScheduled.map(iso => Math.floor(new Date(iso).getTime() / 60000)))
  const now = new Date()
  for (let i = 0; i < 21; i++) {
    const candidate = new Date(now)
    candidate.setDate(candidate.getDate() + i)
    candidate.setHours(h, m, 0, 0)
    const isoDay = candidate.getDay() === 0 ? 7 : candidate.getDay()
    if (!cadence.weekdays.includes(isoDay)) continue
    if (candidate.getTime() <= now.getTime()) continue
    if (taken.has(Math.floor(candidate.getTime() / 60000))) continue
    return candidate
  }
  return null
}

// Date lisible, toujours à l'heure de Paris
function fmtParis(d: Date): string {
  return d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
}

// Format compatible avec la valeur d'un <input type="datetime-local"> (heure locale, sans timezone).
function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function todayDateValue(): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export interface SocialPostRow {
  id: string
  body: string
  media_urls: string[]
  platforms: string[]
  scheduled_at: string | null
  status: 'draft' | 'scheduled' | 'publishing' | 'done' | 'partial' | 'failed'
  created_at: string
  targets: SocialPostTargetRow[]
}

export default function SocialAdmin({ accounts, posts, cadence, comments, cmReport, cmLearnings, pins, videos, visits, pinStats = [], pinTotals = null }: {
  accounts: SocialAccountRow[]
  posts: SocialPostRow[]
  cadence: CadenceConfig | null
  comments: SocialCommentRow[]
  cmReport: { date: string; text: string } | null
  cmLearnings: string | null
  pins: PinRow[]
  videos: VideoRow[]
  pinStats?: PinStat[]
  pinTotals?: CompteStat | null
  visits: VisitRow[]
}) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const metaConnected = searchParams.get('meta_connected')
  const metaError = searchParams.get('meta_error')
  const linkedinConnected = searchParams.get('linkedin_connected')
  const linkedinError = searchParams.get('linkedin_error')
  const threadsConnected = searchParams.get('threads_connected')
  const pinterestConnected = searchParams.get('pinterest_connected')
  const pinterestError = searchParams.get('pinterest_error')
  const threadsError = searchParams.get('threads_error')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const defaultPlatforms = IMPLEMENTED_PLATFORMS.filter(p => accounts.some(a => a.platform === p && a.status === 'active'))

  const [body, setBody] = useState('')
  const [mediaUrls, setMediaUrls] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [platforms, setPlatforms] = useState<string[]>(defaultPlatforms)
  const [previewPlatform, setPreviewPlatform] = useState<string | null>(defaultPlatforms[0] ?? null)
  const [previewMediaIndex, setPreviewMediaIndex] = useState(0)
  const [scheduleMode, setScheduleMode] = useState<'now' | 'later'>('now')
  const [scheduledAt, setScheduledAt] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  // Espace ouvert (?reseau=meta|threads|linkedin|pinterest), sinon l'accueil
  const spaceParam = searchParams.get('reseau') as Space | null
  const space: Space | null = spaceParam && (SPACE_ORDER as string[]).includes(spaceParam) ? spaceParam : null
  const [tab, setTab] = useState<SpaceTab>('stats')
  const voix = usePrises(space === 'youtube')
  useEffect(() => { if (space) setTab(spaceTabs(space)[0][0]) }, [space])
  const { confirm, dialog } = useConfirm()
  const openSpace = (sp: Space | null) => router.push(sp ? `/dashboard/admin/social?reseau=${sp}` : '/dashboard/admin/social')
  const spaceNets = space ? SPACES[space].networks : []
  // Écrire un post à la main : replié par défaut, le community manager publie tout seul
  const [showComposer, setShowComposer] = useState(false)

  const [showPerNetworkText, setShowPerNetworkText] = useState(true)
  const [bodyOverrides, setBodyOverrides] = useState<Record<string, string>>({})

  const [editingCadence, setEditingCadence] = useState(false)
  const [cadenceWeekdays, setCadenceWeekdays] = useState<number[]>(cadence?.weekdays ?? [1, 3, 5])
  const [cadenceTime, setCadenceTime] = useState(cadence?.timeOfDay ?? '18:00')

  const activeAccounts = accounts.filter(a => a.status === 'active')
  const byPlatform = (p: string) => activeAccounts.filter(a => a.platform === p)
  const orderedPlatforms = ALL_PLATFORMS.filter(p => platforms.includes(p))
  const activePreview = previewPlatform && platforms.includes(previewPlatform) ? previewPlatform : orderedPlatforms[0]
  const previewText = showPerNetworkText ? (bodyOverrides[activePreview ?? ''] ?? '') : body

  const [scheduledDate, scheduledTime] = scheduledAt.split('T')
  function setScheduledDate(d: string) {
    setScheduledAt(`${d}T${scheduledTime || '18:00'}`)
  }
  function setScheduledTime(t: string) {
    setScheduledAt(`${scheduledDate || todayDateValue()}T${t}`)
  }

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  const upcomingAll = posts.filter(p => p.status === 'scheduled')
    .sort((x, y) => (x.scheduled_at ?? '').localeCompare(y.scheduled_at ?? ''))
  const upcoming = upcomingAll.filter(p => postOnNetwork(p.platforms, spaceNets))
  const history = posts.filter(p => p.status !== 'scheduled' && postOnNetwork(p.platforms, spaceNets))
  const waitingComments = comments.filter(c => (spaceNets as string[]).includes(c.platform) && (c.reply_status === 'nouveau' || c.reply_status === 'a_envoyer')).length

  // Calculé seulement dans le navigateur : il dépend de l'heure courante et du
  // fuseau (serveur Vercel en UTC, navigateur à Paris). Calculé aussi au rendu
  // serveur, le texte différait et React levait l'erreur #425.
  const freeSlot = mounted && cadence ? nextFreeSlot(cadence, upcoming.map(p => p.scheduled_at!).filter(Boolean)) : null

  function applyFreeSlot() {
    if (!freeSlot) return
    setScheduleMode('later')
    setScheduledAt(toDatetimeLocalValue(freeSlot))
  }

  function saveCadence() {
    startTransition(async () => {
      const result = await setSocialCadence({ weekdays: cadenceWeekdays, timeOfDay: cadenceTime })
      if (!result.error) { setEditingCadence(false); router.refresh() }
    })
  }

  function refreshStats(postId: string) {
    startTransition(async () => {
      await refreshPostStats(postId)
      router.refresh()
    })
  }

  function togglePlatform(p: string) {
    if (!IMPLEMENTED_PLATFORMS.includes(p) || byPlatform(p).length === 0) return
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    if (mediaUrls.length + files.length > 10) {
      setError('Maximum 10 images (limite du carrousel Instagram).')
      return
    }
    setError(null)
    setUploading(true)
    for (const file of Array.from(files)) {
      const fd = new FormData()
      fd.append('file', file)
      const res = await uploadSocialMedia(fd)
      if (res.ok && res.url) {
        setMediaUrls(prev => [...prev, res.url!])
      } else {
        setError(res.error ?? 'Échec de l\'upload.')
        break
      }
    }
    setUploading(false)
  }

  function toggleSameText() {
    if (showPerNetworkText) {
      // passage à un texte unique : on récupère le premier texte par réseau déjà rempli
      if (!body.trim()) {
        const firstOverride = orderedPlatforms.map(p => bodyOverrides[p]).find(v => v?.trim())
        if (firstOverride) setBody(firstOverride)
      }
    } else if (body.trim()) {
      // retour au texte par réseau : on pré-remplit les cases vides avec le texte unique
      setBodyOverrides(prev => {
        const merged = { ...prev }
        for (const p of orderedPlatforms) {
          if (!merged[p]?.trim()) merged[p] = body
        }
        return merged
      })
    }
    setShowPerNetworkText(v => !v)
  }

  function startEdit(post: SocialPostRow) {
    setTab('publications')
    setShowComposer(true)
    setEditingPostId(post.id)
    setBody(post.body)
    setMediaUrls(post.media_urls)
    setPreviewMediaIndex(0)
    setPlatforms(post.platforms)
    setPreviewPlatform(post.platforms[0] ?? null)
    const overrides: Record<string, string> = {}
    let anyOverride = false
    for (const t of post.targets) {
      if (t.body_override) { overrides[t.platform] = t.body_override; anyOverride = true }
    }
    setBodyOverrides(overrides)
    setShowPerNetworkText(anyOverride)
    setScheduleMode('later')
    setScheduledAt(post.scheduled_at ? toDatetimeLocalValue(new Date(post.scheduled_at)) : '')
    setError(null)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setShowComposer(false)
    setEditingPostId(null)
    setBody('')
    setMediaUrls([])
    setPlatforms(defaultPlatforms)
    setBodyOverrides({})
    setShowPerNetworkText(true)
    setScheduleMode('now')
    setScheduledAt('')
    setError(null)
  }

  function removeImage(url: string) {
    setMediaUrls(prev => prev.filter(u => u !== url))
    setPreviewMediaIndex(0)
  }

  function moveImage(index: number, dir: -1 | 1) {
    setMediaUrls(prev => {
      const target = index + dir
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  function submit() {
    setError(null)
    const effectiveBody = showPerNetworkText
      ? (orderedPlatforms.map(p => bodyOverrides[p]).find(v => v?.trim()) ?? '')
      : body
    const payload = {
      body: effectiveBody,
      mediaUrls,
      platforms,
      bodyOverrides: showPerNetworkText ? bodyOverrides : {},
      scheduledAt: scheduleMode === 'later' && scheduledAt ? new Date(scheduledAt).toISOString() : null,
    }
    startTransition(async () => {
      const result = editingPostId
        ? await updateSocialPost(editingPostId, payload)
        : await createSocialPost(payload)
      if (result.error) {
        setError(result.error)
      } else {
        setEditingPostId(null)
        setBody('')
        setMediaUrls([])
        setPlatforms(defaultPlatforms)
        setBodyOverrides({})
        setShowPerNetworkText(true)
        setScheduleMode('now')
        setScheduledAt('')
        router.refresh()
      }
    })
  }

  // Ces trois actions renvoient le résultat au lieu de le jeter (comme
  // avant) : sur mobile/webview, window.prompt/confirm/alert peuvent ne
  // rien afficher et renvoyer immédiatement — un échec silencieux du
  // serveur (token expiré, etc.) passait totalement inaperçu, ce qui
  // rendait ces boutons impossibles à déboguer depuis un retour utilisateur
  // ("ça ne marche pas"). Chaque PostCard affiche maintenant l'erreur
  // réelle, sans dépendre d'aucune boîte de dialogue native.
  async function retry(postId: string) {
    const result = await retrySocialPost(postId)
    router.refresh()
    return result
  }

  async function removePost(postId: string) {
    const result = await deleteScheduledPost(postId)
    router.refresh()
    return result
  }

  async function dismissFailed(postId: string) {
    const result = await dismissFailedTargets(postId)
    router.refresh()
    return result
  }

  async function markPublished(targetId: string) {
    const result = await markTargetPublished(targetId)
    router.refresh()
    return result
  }

  async function markFailed(targetId: string) {
    const result = await markTargetFailed(targetId)
    router.refresh()
    return result
  }

  async function disconnect(accountId: string) {
    // Une déconnexion par erreur arrête les publications du réseau (LinkedIn, 25/12/2026)
    const nom = accounts.find(a => a.id === accountId)?.display_name ?? 'ce compte'
    if (!await confirm({ title: `Déconnecter ${nom} ?`, message: 'Plus rien ne partira sur ce réseau tant que tu ne l’auras pas reconnecté.', confirmLabel: 'Déconnecter', danger: true })) return
    startTransition(async () => {
      await disconnectSocialAccount(accountId)
      router.refresh()
    })
  }

  function refreshAll() {
    startTransition(async () => {
      await refreshAllStats()
      router.refresh()
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontFamily: 'var(--font-outfit), sans-serif' }}>
      <InlineStyle css={NAV_CSS} />
      {dialog}

      {(metaConnected || linkedinConnected || threadsConnected || pinterestConnected) && (
        <div style={s.banner('var(--accent-text)', 'var(--accent-bg)')}>{pinterestConnected ? 'Compte Pinterest connecté.' : threadsConnected ? 'Compte Threads connecté.' : linkedinConnected ? 'Page LinkedIn Guidhôte connectée.' : 'Compte Meta connecté.'}</div>
      )}
      {metaError && (
        <div style={s.banner('var(--danger-text)', 'var(--danger-bg)')}>Échec de connexion Meta : {decodeURIComponent(metaError)}</div>
      )}
      {pinterestError && (
        <div style={s.banner('var(--danger-text)', 'var(--danger-bg)')}>Échec de connexion Pinterest : {pinterestError}</div>
      )}
      {threadsError && (
        <div style={s.banner('var(--danger-text)', 'var(--danger-bg)')}>Échec de connexion Threads : {decodeURIComponent(threadsError)}</div>
      )}
      {linkedinError && (
        <div style={s.banner('var(--danger-text)', 'var(--danger-bg)')}>Échec de connexion LinkedIn : {decodeURIComponent(linkedinError)}</div>
      )}

      {!space && (
        <SocialHome posts={posts} comments={comments} accounts={accounts} report={cmReport} visits={visits} pins={pins} videos={videos} pinTotals={pinTotals} onOpen={openSpace} />
      )}

      {space && (
        <SpaceHeader space={space} accounts={accounts} tab={tab} onTab={setTab} onBack={() => openSpace(null)} onDisconnect={disconnect} busy={isPending} waiting={waitingComments} />
      )}

      {space && tab === 'stats' && (
        <SocialStats posts={posts} onRefreshAll={refreshAll} refreshing={isPending} net={spaceNets} />
      )}

      {space && tab === 'comments' && <SocialComments comments={comments} net={spaceNets} />}

      {space && tab === 'consignes' && <SpaceConsignes space={space} learnings={cmLearnings} />}

      {space === 'youtube' && tab === 'videos' && <YoutubeVideos videos={videos} tonsPrets={voix.prises ? voix.prises.map(p => p.ton) : null} onVoix={() => setTab('voix')} />}
      {space === 'youtube' && tab === 'voix' && <SocialVoix prises={voix.prises} erreur={voix.erreur} onChange={voix.recharger} />}
      {space === 'youtube' && tab === 'topos' && <SocialComprendre videos={videos} />}
      {space === 'pinterest' && tab === 'epingles' && <PinterestSpace pins={pins} visits={visits} stats={pinStats} totals={pinTotals} connected={accounts.some(a => a.platform === 'pinterest' && a.status === 'active')} />}

      {space && tab === 'publications' && (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="jm-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' as const }}>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.55, flex: '1 1 320px' }}>
          Tout ce qui est programmé et publié, par le community manager ou par toi.
        </p>
        {!showComposer && (
          <button type="button" onClick={() => setShowComposer(true)} style={s.smallBtn}>
            <PencilSimple size={13} /> Écrire un post à la main
          </button>
        )}
      </div>

      {showComposer && (
      <div style={s.mainGrid} className="jm-social-grid">
        {/* Composeur */}
        <section style={s.card} className="jm-block jm-social-card">
          <h2 style={s.cardTitle}>{editingPostId ? 'Modifier la publication programmée' : 'Créer une publication'}</h2>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
            {ALL_PLATFORMS.map(platform => {
              const meta = PLATFORM_META[platform]
              const implemented = IMPLEMENTED_PLATFORMS.includes(platform)
              const connected = byPlatform(platform).length > 0
              const usable = implemented && connected
              const active = platforms.includes(platform)
              return (
                <button
                  key={platform}
                  type="button"
                  disabled={!usable}
                  onClick={() => { togglePlatform(platform); if (!active) setPreviewPlatform(platform) }}
                  style={{
                    ...s.platformToggle,
                    opacity: usable ? 1 : 0.4,
                    cursor: usable ? 'pointer' : 'not-allowed',
                    borderColor: active ? meta.color : 'var(--border)',
                    background: active ? `color-mix(in srgb, ${meta.color} 12%, transparent)` : 'var(--bg-2)',
                    color: active ? meta.color : 'var(--text)',
                  }}
                  title={!implemented ? 'Bientôt disponible' : !connected ? 'Connecte ce compte pour le sélectionner' : undefined}
                >
                  <meta.Icon size={16} weight="fill" style={{ color: meta.color }} />
                  {meta.label}
                </button>
              )
            })}
          </div>

          {/* Zone glisser-déposer — visuels créés ailleurs (Claude Design, photos...) */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files) }}
            onClick={() => fileInputRef.current?.click()}
            style={{ ...s.dropzone, borderColor: dragOver ? 'var(--accent-text)' : 'var(--border)', background: dragOver ? 'var(--bg-2)' : 'transparent' }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={e => handleFiles(e.target.files)}
              style={{ display: 'none' }}
            />
            <UploadSimple size={22} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              {uploading ? 'Envoi en cours…' : 'Glisse tes visuels ici ou clique : plusieurs images font un carrousel'}
            </span>
          </div>

          {mediaUrls.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
              {mediaUrls.map((url, i) => (
                <div key={url} style={s.thumbWrap}>
                  <Image src={url} alt="" fill sizes="64px" style={{ objectFit: 'cover' }} />
                  <span style={s.thumbIndex}>{i + 1}</span>
                  <button onClick={() => removeImage(url)} style={s.thumbRemove} title="Retirer">
                    <X size={11} weight="bold" />
                  </button>
                  {mediaUrls.length > 1 && (
                    <div style={s.thumbMoveRow}>
                      <button
                        type="button"
                        onClick={() => moveImage(i, -1)}
                        disabled={i === 0}
                        style={{ ...s.thumbMoveBtn, opacity: i === 0 ? 0.3 : 1 }}
                        title="Déplacer avant"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(i, 1)}
                        disabled={i === mediaUrls.length - 1}
                        style={{ ...s.thumbMoveBtn, opacity: i === mediaUrls.length - 1 ? 0.3 : 1 }}
                        title="Déplacer après"
                      >
                        ›
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {mediaUrls.length > 1 && (
            <p style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: 0 }}>
              Ordre du carrousel : utilise les flèches ‹ › sur chaque image pour la déplacer.
            </p>
          )}

          {showPerNetworkText ? (
            orderedPlatforms.map(p => {
              const meta = PLATFORM_META[p]
              const text = bodyOverrides[p] ?? ''
              return (
                <div key={p} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: meta.color }}>
                    <meta.Icon size={14} weight="fill" /> {meta.label}
                  </span>
                  <textarea
                    value={text}
                    onChange={e => setBodyOverrides(prev => ({ ...prev, [p]: e.target.value }))}
                    placeholder={`Légende ${meta.label}…`}
                    rows={4}
                    style={s.textarea}
                  />
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{text.length} caractères</span>
                </div>
              )
            })
          ) : (
            <>
              <textarea
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder="Le texte de ton post…"
                rows={5}
                style={s.textarea}
              />
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{body.length} caractères</span>
            </>
          )}

          {orderedPlatforms.length > 0 && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: 'var(--text-2)', cursor: 'pointer' }}>
              <input type="checkbox" checked={!showPerNetworkText} onChange={toggleSameText} />
              Texte identique pour tous les réseaux
            </label>
          )}

          {/* Cadence */}
          <div style={s.cadenceBox}>
            {editingCadence ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as const }}>
                  {WEEKDAY_LABELS.map(({ iso, label }) => {
                    const active = cadenceWeekdays.includes(iso)
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setCadenceWeekdays(prev => active ? prev.filter(d => d !== iso) : [...prev, iso].sort())}
                        style={{ ...s.dayChip, ...(active ? { background: 'var(--accent-text)', color: 'var(--bg)', border: '1px solid var(--accent-text)' } : {}) }}
                      >
                        {label}
                      </button>
                    )
                  })}
                  <input type="time" value={cadenceTime} onChange={e => setCadenceTime(e.target.value)} style={s.input} />
                </div>
                <button type="button" onClick={saveCadence} disabled={isPending} style={s.smallBtn}>
                  <Check size={13} /> Enregistrer la cadence
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' as const }}>
                <CalendarBlank size={15} style={{ color: 'var(--text-muted)' }} />
                <span style={{ fontSize: 13 }}>
                  Cadence {cadence ? <strong>{WEEKDAY_LABELS.filter(w => cadence.weekdays.includes(w.iso)).map(w => w.label).join(' · ')} à {cadence.timeOfDay}</strong> : <span style={{ color: 'var(--text-muted)' }}>non définie</span>}
                </span>
                <button type="button" onClick={() => setEditingCadence(true)} style={s.linkBtn}>
                  <PencilSimple size={12} /> Modifier
                </button>
                {freeSlot && (
                  <button type="button" onClick={applyFreeSlot} style={s.freeSlotBtn}>
                    Prochain créneau libre : {freeSlot.toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                  </button>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' as const }}>
            <label style={s.radioLabel}>
              <input type="radio" checked={scheduleMode === 'now'} onChange={() => setScheduleMode('now')} /> Publier maintenant
            </label>
            <label style={s.radioLabel}>
              <input type="radio" checked={scheduleMode === 'later'} onChange={() => setScheduleMode('later')} /> Programmer
            </label>
            {scheduleMode === 'later' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
                <div style={{ width: 190 }}>
                  <CalendarInput value={scheduledDate ?? ''} onChange={setScheduledDate} placeholder="Choisir une date" />
                </div>
                <div style={{ width: 130 }}>
                  <TimePickerInput value={scheduledTime ?? ''} onChange={setScheduledTime} placeholder="Heure" />
                </div>
              </div>
            )}
          </div>
          {scheduleMode === 'later' && mounted && scheduledAt && (
            <p style={s.dispatchNote}>
              <Clock size={13} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Les posts programmés partent au passage automatique de chaque matin : celui-ci partira le{' '}
                <strong>{fmtParis(nextDispatchRun(new Date(scheduledAt)))}</strong> (heure de Paris), dans le quart d&apos;heure qui suit.
              </span>
            </p>
          )}

          {error && <div style={s.banner('var(--danger-text)', 'var(--danger-bg)')}>{error}</div>}

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button onClick={submit} disabled={isPending || uploading} style={s.primaryBtn}>
              {isPending ? 'Envoi…' : editingPostId ? 'Enregistrer les modifications' : scheduleMode === 'now' ? 'Publier maintenant' : 'Programmer'}
            </button>
            <button type="button" onClick={cancelEdit} disabled={isPending} style={s.smallBtn}>
              {editingPostId ? 'Annuler' : 'Fermer'}
            </button>
          </div>
        </section>

        {/* Aperçu + historique */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section style={s.card} className="jm-block jm-social-card">
            <h2 style={s.cardTitle}>Aperçu</h2>
            {platforms.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Sélectionne un réseau pour voir l'aperçu.</p>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 6 }}>
                  {orderedPlatforms.map(p => {
                    const meta = PLATFORM_META[p]
                    return (
                      <button
                        key={p}
                        onClick={() => setPreviewPlatform(p)}
                        style={{ ...s.previewTab, ...(activePreview === p ? { border: `1px solid ${meta.color}`, color: meta.color } : {}) }}
                      >
                        {meta.label}
                      </button>
                    )
                  })}
                </div>
                <div style={s.previewCard}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px' }}>
                    {activePreview && (
                      <span style={{ color: PLATFORM_META[activePreview].color, display: 'flex' }}>
                        {(() => { const I = PLATFORM_META[activePreview].Icon; return <I size={20} weight="fill" /> })()}
                      </span>
                    )}
                    <span style={{ fontSize: 13, fontWeight: 600 }}>
                      {byPlatform(activePreview ?? '')[0]?.display_name ?? 'Ta page'}
                    </span>
                  </div>
                  <div style={s.previewMedia}>
                    {mediaUrls.length > 0 ? (
                      <>
                        <Image
                          key={mediaUrls[Math.min(previewMediaIndex, mediaUrls.length - 1)]}
                          src={mediaUrls[Math.min(previewMediaIndex, mediaUrls.length - 1)]}
                          alt=""
                          fill
                          sizes="320px"
                          style={{ objectFit: 'cover' }}
                        />
                        {mediaUrls.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() => setPreviewMediaIndex(i => (i - 1 + mediaUrls.length) % mediaUrls.length)}
                              style={{ ...s.carouselNavBtn, left: 8 }}
                              title="Image précédente"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewMediaIndex(i => (i + 1) % mediaUrls.length)}
                              style={{ ...s.carouselNavBtn, right: 8 }}
                              title="Image suivante"
                            >
                              ›
                            </button>
                            <div style={s.carouselDots}>
                              {mediaUrls.map((u, i) => (
                                <span
                                  key={u}
                                  style={{
                                    ...s.carouselDot,
                                    background: i === previewMediaIndex ? '#fff' : 'rgba(255,255,255,0.45)',
                                  }}
                                />
                              ))}
                            </div>
                          </>
                        )}
                      </>
                    ) : (
                      <ImageSquare size={28} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </div>
                  <p style={{ padding: '10px 12px', margin: 0, fontSize: 13, whiteSpace: 'pre-wrap' as const }}>
                    {previewText || <span style={{ color: 'var(--text-muted)' }}>Ton texte apparaîtra ici…</span>}
                  </p>
                </div>
              </>
            )}
          </section>

        </div>
      </div>
      )}

      <div style={s.mainGrid} className="jm-social-grid">
          <section style={s.card} className="jm-block jm-social-card">
            <h2 style={s.cardTitle}>À venir ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Rien de programmé.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {upcoming.map(post => <PostCard key={post.id} post={post} onRetry={retry} onEdit={startEdit} onRefreshStats={refreshStats} onMarkPublished={markPublished} onMarkFailed={markFailed} onDelete={removePost} onDismiss={dismissFailed} disabled={isPending} />)}
              </div>
            )}
          </section>

          <section style={s.card} className="jm-block jm-social-card">
            <h2 style={s.cardTitle}>Publiées récemment</h2>
            {history.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Aucun post pour le moment.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 480, overflowY: 'auto' as const }}>
                {history.map(post => <PostCard key={post.id} post={post} onRetry={retry} onEdit={startEdit} onRefreshStats={refreshStats} onMarkPublished={markPublished} onMarkFailed={markFailed} onDelete={removePost} onDismiss={dismissFailed} disabled={isPending} />)}
              </div>
            )}
          </section>
      </div>
      </div>
      )}

      {/* mainGrid n'avait aucun point de rupture mobile : sur un écran
          étroit, les deux colonnes (1.1fr/0.9fr) se répartissaient quand
          même côte à côte au lieu de s'empiler, écrasant le composeur. */}
      <style>{`
        @media (max-width: 860px) {
          .jm-social-grid { grid-template-columns: minmax(0, 1fr) !important; }
          .jm-social-card { padding: 14px !important; }
        }
      `}</style>
    </div>
  )
}

function PostCard({ post, onRetry, onEdit, onRefreshStats, onMarkPublished, onMarkFailed, onDelete, onDismiss, disabled }: {
  onDismiss: (id: string) => Promise<{ error?: string }>
  post: SocialPostRow
  onRetry: (id: string) => Promise<{ error?: string }>
  onDelete: (id: string) => Promise<{ error?: string }>
  onEdit: (post: SocialPostRow) => void
  onRefreshStats: (id: string) => void
  onMarkPublished: (targetId: string) => Promise<{ error?: string }>
  onMarkFailed: (targetId: string) => Promise<{ error?: string }>
  disabled: boolean
}) {
  const thumb = post.media_urls.find(u => !/\.mp4(\?|$)/i.test(u)) ?? post.media_urls[0]
  const hasPublished = post.targets.some(t => t.status === 'published')
  const totalLikes = post.targets.reduce((sum, t) => sum + (t.like_count ?? 0), 0)
  const totalComments = post.targets.reduce((sum, t) => sum + (t.comment_count ?? 0), 0)
  const statsKnown = post.targets.some(t => t.stats_updated_at)

  // État local à la carte : les actions (Relancer, ✓, ✗) affichaient leur
  // résultat nulle part avant — un échec côté serveur (session expirée,
  // ligne introuvable...) passait inaperçu et le bouton semblait juste ne
  // rien faire. On garde le retour de l'action ici pour l'afficher.
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const { confirm, dialog } = useConfirm()
  const [voir, setVoir] = useState(false)
  // Vidéo longue déjà envoyée à YouTube avec sa date : elle se gère dans YouTube Studio
  const guide = estGuide(post.media_urls)

  async function run(action: () => Promise<{ error?: string }>) {
    setBusy(true)
    setActionError(null)
    const result = await action()
    setBusy(false)
    if (result?.error) setActionError(result.error)
  }

  const isDisabled = disabled || busy

  return (
    <div style={s.postRow}>
      {dialog}
      {voir && <PostPreview post={post} onClose={() => setVoir(false)} />}
      <div style={{ display: 'flex', gap: 10 }}>
        {thumb && (
          <div style={{ ...s.postThumb, cursor: 'pointer' }} onClick={() => setVoir(true)}>
            <Image src={thumb} alt="" fill sizes="48px" style={{ objectFit: 'cover' }} />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
            <p style={{ margin: 0, fontSize: 13.5, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' as const, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
              {post.body || <em style={{ color: 'var(--text-muted)' }}>(image seule)</em>}
            </p>
            <button type="button" onClick={() => setVoir(true)} style={s.smallBtn}>Voir</button>
            {post.status === 'scheduled' && !guide && (
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {/* Une série de stories se refait par la routine, pas dans le formulaire */}
                {!post.platforms.every(p => p.endsWith('_story')) && (
                  <button onClick={() => onEdit(post)} disabled={disabled} style={s.smallBtn}>
                    <PencilSimple size={13} /> Modifier
                  </button>
                )}
                <button
                  onClick={async () => { if (await confirm({ title: 'Supprimer ce post ?', message: 'Il ne partira pas. Rien n’a encore été publié.', confirmLabel: 'Supprimer', danger: true })) run(() => onDelete(post.id)) }}
                  disabled={isDisabled} style={s.smallBtn} title="Supprimer avant son départ"
                >
                  <Trash size={13} />
                </button>
              </div>
            )}
            {(post.status === 'failed' || post.status === 'partial' || post.status === 'publishing') && (
              <button onClick={() => run(() => onRetry(post.id))} disabled={isDisabled} style={s.smallBtn}>
                <ArrowClockwise size={13} />
                {busy ? '...' : post.status === 'publishing' ? 'Relancer' : 'Réessayer'}
              </button>
            )}
            {(post.status === 'failed' || post.status === 'partial') && (
              <button
                onClick={async () => { if (await confirm({ title: 'Retirer cet échec ?', message: 'Trop tard pour relancer : l’échec disparaît de la liste et des statistiques. Ce qui a été publié sur les autres réseaux reste.', confirmLabel: 'C’est vu' })) run(() => onDismiss(post.id)) }}
                disabled={isDisabled} style={s.smallBtn} title="Trop tard pour relancer : retirer l’échec"
              >
                <Check size={13} /> C’est vu
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as const, marginTop: 6, alignItems: 'center' }}>
            {post.targets.map(t => {
              const story = t.platform.endsWith('_story')
              const meta = PLATFORM_META[t.platform.replace(/_story$/, '')]
              const StatusIcon = t.status === 'published' ? CheckCircle : t.status === 'failed' ? XCircle : Clock
              const statusColor = t.status === 'published' ? 'var(--accent-text)' : t.status === 'failed' ? 'var(--danger-text)' : 'var(--text-muted)'
              return (
                <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span title={t.error ?? undefined} style={{ ...s.targetPill, color: statusColor }}>
                    {meta && <meta.Icon size={12} weight="fill" style={{ color: meta.color }} />}
                    <StatusIcon size={12} weight="fill" />
                    {story ? 'Story · ' : ''}{guide && post.status === 'scheduled' ? 'Chez YouTube, sort à l’heure prévue' : TARGET_STATUS_LABEL[t.status] ?? t.status}
                  </span>
                  {t.status === 'pending' && (
                    <button
                      onClick={() => run(() => onMarkPublished(t.id))} disabled={isDisabled}
                      style={{ ...s.iconBtn, width: 'auto', padding: '0 6px' }}
                      title="Publiée pour de vrai (vérifié à l'œil) mais le statut n'a pas suivi : corrige seulement l'affichage, ne republie pas"
                    >
                      <Check size={11} />
                    </button>
                  )}
                  {t.status === 'published' && !guide && (
                    <button
                      onClick={() => run(() => onMarkFailed(t.id))} disabled={isDisabled}
                      style={{ ...s.iconBtn, width: 'auto', padding: '0 6px' }}
                      title="Rien n'a été publié sur ce réseau (vérifié à l'œil) : repasse en échec pour pouvoir réessayer, ne supprime rien côté Meta"
                    >
                      <XCircle size={11} />
                    </button>
                  )}
                </span>
              )
            })}
            {statsKnown && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Heart size={11} weight="fill" /> {totalLikes}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><ChatCircle size={11} weight="fill" /> {totalComments}</span>
              </span>
            )}
            {hasPublished && (
              <button onClick={() => onRefreshStats(post.id)} disabled={isDisabled} style={s.iconBtn} title="Actualiser les stats">
                <ArrowClockwise size={12} />
              </button>
            )}
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {(() => {
                // Priorité : vraie date de publication (le plus fiable une
                // fois publié) > date programmée (à venir) > date de
                // création (dernier recours) — auparavant on retombait
                // directement sur created_at dès que scheduled_at était vidé
                // par "Publier maintenant", affichant une date de plusieurs
                // jours avant la publication réelle.
                const publishedAt = post.targets.find(t => t.published_at)?.published_at
                const display = publishedAt ?? post.scheduled_at ?? post.created_at
                return fmtParis(new Date(display))
              })()}
              {post.status === 'scheduled' && post.scheduled_at && (
                <> · part vers le {fmtParis(nextDispatchRun(new Date(post.scheduled_at)))}</>
              )}
            </span>
          </div>
          {post.targets.filter(t => t.status === 'failed' && t.error).map(t => {
            const meta = PLATFORM_META[t.platform.replace(/_story$/, '')]
            return (
              <p key={t.id} style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--danger-text)', display: 'flex', gap: 5, alignItems: 'flex-start' }}>
                {meta && <meta.Icon size={11} weight="fill" style={{ color: meta.color, flexShrink: 0, marginTop: 2 }} />}
                <span>{t.error}</span>
              </p>
            )
          })}
          {actionError && (
            <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--danger-text)', fontWeight: 600 }}>
              Échec de l&apos;action : {actionError}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// Barre des onglets et filtre par réseau (21/12/2026)
const NAV_CSS = `
.soc-nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px !important}
.soc-tabs{display:flex;gap:4px;padding:4px;border-radius:12px;background:var(--tile-bg);overflow-x:auto;max-width:100%}
.soc-tab{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border:0;border-radius:9px;background:transparent;color:var(--text-2);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
.soc-tab:hover{color:var(--text)}
.soc-tab.on{background:var(--panel-bg);color:var(--accent-text);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.soc-badge{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--accent-text);color:var(--panel-bg);font-size:11px;font-weight:700;display:inline-grid;place-items:center}
.soc-filter{display:flex;gap:6px;flex-wrap:wrap}
.soc-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--text-2);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s}
.soc-chip:hover{border-color:var(--accent-text)}
.soc-chip.on{background:var(--accent-text);border-color:var(--accent-text);color:var(--panel-bg)}
@media (max-width:640px){.soc-tab span{display:none}.soc-tab{padding:10px 12px}}
`

const s: Record<string, any> = {
  // minWidth 0 : sans lui, une ligne longue (date, badges) élargissait la
  // carte au-delà de l'écran sur téléphone (24/10/2026)
  // Blocs blancs de la règle « Trois blocs » (21/12/2026) : la classe jm-block
  // donne fond, bordure et marges ; ici seulement la disposition
  card: {
    minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14,
  },
  cardTitle: {
    margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)', lineHeight: 1.3,
  },
  banner: (color: string, bg: string) => ({
    padding: '10px 14px', borderRadius: 10, fontSize: 13.5, color, background: bg,
  }),
  mainGrid: {
    display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 0.9fr)', gap: 10, alignItems: 'start',
  },
  // Pas de borderBottom partagé ici : une fine ligne grise sous tous les
  // onglets se confondait visuellement avec le soulignement coloré de
  // l'onglet actif, laissant croire que tous étaient sélectionnés.
  tabRow: {
    display: 'flex', gap: 6, paddingBottom: 0, overflowX: 'auto' as const,
  },
  tabBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '9px 4px', borderRadius: 0, border: 'none', borderBottom: '2px solid transparent',
    background: 'transparent', color: 'var(--text-muted)', fontSize: 14, fontWeight: 600,
    fontFamily: 'inherit', cursor: 'pointer', marginRight: 14, whiteSpace: 'nowrap' as const, flexShrink: 0,
  },
  // Propriété complète, pas borderBottomColor seul : quand React retire une
  // propriété détaillée, la couleur retombait sur celle du texte et les
  // onglets déjà visités restaient soulignés
  tabBtnActive: {
    color: 'var(--accent-text)', borderBottom: '2px solid var(--accent-text)',
  },
  accountRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '7px 10px', borderRadius: 9,
    background: 'var(--bg-2)', border: '1px solid var(--border)',
  },
  iconBtn: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 20, height: 20, borderRadius: 6, border: 'none',
    background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer',
  },
  connectBtn: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
    padding: '7px 14px', borderRadius: 9, fontSize: 13, fontWeight: 600,
    background: 'var(--accent-text)', color: 'var(--bg)', textDecoration: 'none',
  },
  smallBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'inherit',
    padding: '5px 10px', borderRadius: 7, fontSize: 12, fontWeight: 500,
    background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text)',
    cursor: 'pointer', flexShrink: 0,
  },
  dropzone: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
    padding: '26px 16px', borderRadius: 12, border: '1.5px dashed var(--border)',
    cursor: 'pointer', textAlign: 'center' as const, transition: 'background 0.15s, border-color 0.15s',
  },
  thumbWrap: {
    position: 'relative' as const, width: 64, height: 64, borderRadius: 8, overflow: 'hidden',
    border: '1px solid var(--border)',
  },
  thumbRemove: {
    position: 'absolute' as const, top: 3, right: 3,
    width: 18, height: 18, borderRadius: '50%', border: 'none',
    background: 'rgba(0,0,0,0.6)', color: '#fff', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  thumbIndex: {
    position: 'absolute' as const, top: 3, left: 3,
    minWidth: 15, height: 15, padding: '0 3px', borderRadius: 8,
    background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 9.5, fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  thumbMoveRow: {
    position: 'absolute' as const, bottom: 3, left: 3, right: 3,
    display: 'flex', justifyContent: 'space-between', gap: 4,
  },
  thumbMoveBtn: {
    width: 20, height: 18, borderRadius: 5, border: 'none',
    background: 'rgba(0,0,0,0.6)', color: '#fff', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, lineHeight: 1, padding: 0,
  },
  carouselNavBtn: {
    position: 'absolute' as const, top: '50%', transform: 'translateY(-50%)',
    width: 26, height: 26, borderRadius: '50%', border: 'none',
    background: 'rgba(0,0,0,0.5)', color: '#fff', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 16, lineHeight: 1,
  },
  carouselDots: {
    position: 'absolute' as const, bottom: 8, left: '50%', transform: 'translateX(-50%)',
    display: 'flex', gap: 4,
  },
  carouselDot: {
    width: 5, height: 5, borderRadius: '50%',
  },
  textarea: {
    width: '100%', padding: '10px 12px', borderRadius: 9,
    border: '1px solid var(--border)', background: 'var(--bg-2)', color: 'var(--text)',
    fontFamily: 'inherit', fontSize: 14, resize: 'vertical' as const,
  },
  input: {
    padding: '9px 12px', borderRadius: 9,
    border: '1px solid var(--border)', background: 'var(--bg-2)', color: 'var(--text)',
    fontFamily: 'inherit', fontSize: 13.5,
  },
  platformToggle: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '8px 13px', borderRadius: 9, border: '1px solid var(--border)',
    fontSize: 13.5, fontWeight: 600, fontFamily: 'inherit', color: 'var(--text)',
  },
  radioLabel: {
    display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, cursor: 'pointer',
  },
  primaryBtn: {
    alignSelf: 'flex-start', fontFamily: 'inherit',
    padding: '11px 20px', borderRadius: 10, fontSize: 14, fontWeight: 700,
    background: 'var(--accent-text)', color: 'var(--bg)', border: 'none', cursor: 'pointer',
  },
  previewTab: {
    fontFamily: 'inherit',
    padding: '5px 11px', borderRadius: 7, fontSize: 12, fontWeight: 600,
    background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text-muted)',
    cursor: 'pointer',
  },
  // Largeur bornée : sur grand écran, l'aperçu carré prenait toute la colonne
  previewCard: {
    width: '100%', maxWidth: 440, alignSelf: 'center' as const,
    borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden', background: 'var(--bg-2)',
  },
  previewMedia: {
    position: 'relative' as const, width: '100%', aspectRatio: '1 / 1',
    background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  postRow: {
    padding: 12, borderRadius: 10, minWidth: 0, background: 'var(--bg-2)', border: '1px solid var(--border)',
  },
  postThumb: {
    position: 'relative' as const, width: 48, height: 48, borderRadius: 8, overflow: 'hidden',
    flexShrink: 0, border: '1px solid var(--border)',
  },
  targetPill: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    padding: '3px 9px', borderRadius: 100, fontSize: 11, fontWeight: 600,
    background: 'var(--surface)', border: '1px solid var(--border)',
  },
  linkBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    background: 'none', border: 'none', padding: 0,
    fontSize: 12, fontWeight: 600, color: 'var(--accent-text)', cursor: 'pointer',
  },
  cadenceBox: {
    padding: '10px 12px', borderRadius: 10,
    background: 'var(--bg-2)', border: '1px solid var(--border)',
  },
  dayChip: {
    fontFamily: 'inherit',
    padding: '6px 10px', borderRadius: 7, fontSize: 12.5, fontWeight: 600,
    background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)',
    cursor: 'pointer',
  },
  freeSlotBtn: {
    padding: '5px 11px', borderRadius: 100, fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
    background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)',
    cursor: 'pointer',
  },
  asideLabel: {
    fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase' as const, color: 'var(--text-3)',
  },
  asideSep: { height: 1, background: 'var(--border)', margin: '2px 0' },
  reconnectLink: {
    display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600,
    color: 'var(--accent-text)', textDecoration: 'none',
  },
  dispatchNote: {
    display: 'flex', gap: 7, margin: 0, padding: '9px 12px', borderRadius: 10, fontSize: 12.5, lineHeight: 1.5,
    color: 'var(--text-2)', background: 'rgba(255,213,107,0.14)', border: '1px solid rgba(183,121,31,0.30)',
  },
}
