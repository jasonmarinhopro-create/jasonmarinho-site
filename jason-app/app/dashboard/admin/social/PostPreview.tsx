'use client'

// Aperçu d'une publication (22/12/2026, Jason : « cliquer dessus pour voir la
// publication, la lire, et si besoin faire des retouches » dans la
// conversation avec Claude). Les visuels dans l'ordre, puis le texte de chaque
// réseau tel qu'il partira.

import { useEffect, useState } from 'react'
import { X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { estGuide } from '@/lib/social/autopilot'
import { isYouTubeId } from '@/lib/social/youtube'
import { PLATFORM_META } from './constants'
import type { SocialPostRow } from './SocialAdmin'

const isVideo = (u: string) => /\.mp4(\?|$)/i.test(u)
const STATUS: Record<string, string> = { pending: 'Programmé', publishing: 'En cours', published: 'Publié', failed: 'Échec' }

export default function PostPreview({ post, onClose }: { post: SocialPostRow; onClose: () => void }) {
  // Texte par réseau : la version propre au réseau si elle existe, sinon le texte du post
  const texts = post.targets.filter(t => !t.platform.endsWith('_story')).map(t => ({ platform: t.platform, text: t.body_override || post.body, status: t.status, error: t.error }))
  const stories = post.targets.some(t => t.platform.endsWith('_story'))
  const tabs = texts.length ? texts : [{ platform: post.platforms[0] ?? 'facebook', text: post.body, status: post.status, error: null }]
  const [tab, setTab] = useState(0)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  const when = post.scheduled_at ? new Date(post.scheduled_at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'sans date'
  // Guide YouTube : la vidéo se lit ici, sa couverture sert d'affiche
  const guide = estGuide(post.media_urls)
  const affiche = post.media_urls.find(u => !isVideo(u))
  const media = guide && post.media_urls.some(isVideo) ? post.media_urls.filter(isVideo) : post.media_urls
  const yt = post.targets.find(t => t.platform === 'youtube' && t.status === 'published' && isYouTubeId(t.external_post_id))?.external_post_id
  const attend = guide && post.status === 'scheduled'
  const cur = tabs[Math.min(tab, tabs.length - 1)]

  return (
    <div className="pp-back" role="dialog" aria-modal="true" aria-label="Aperçu de la publication" onClick={onClose}>
      <InlineStyle css={CSS} />
      <div className="pp-box" onClick={e => e.stopPropagation()}>
        <div className="pp-head">
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{when.charAt(0).toUpperCase() + when.slice(1)}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{stories && !texts.length ? 'Stories' : guide ? 'Guide YouTube' : 'Publication'}{media.length > 1 ? ` · ${media.length} visuels` : ''}</div>
          </div>
          <button type="button" className="pp-x" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </div>

        {media.length > 0 && (
          <div className="pp-media">
            {media.map((u, i) => isVideo(u)
              ? <video key={i} src={u} poster={affiche} controls playsInline preload="metadata" />
              // eslint-disable-next-line @next/next/no-img-element
              : <img key={i} src={u} alt={`Visuel ${i + 1}`} loading="lazy" />)}
          </div>
        )}

        {(texts.length > 0 || !stories) && (
          <div className="pp-text">
            {tabs.length > 1 && (
              <div className="pp-tabs">
                {tabs.map((t, i) => {
                  const m = PLATFORM_META[t.platform]
                  return <button key={t.platform} type="button" className={`pp-tab${i === tab ? ' on' : ''}`} onClick={() => setTab(i)}>{m ? <m.Icon size={14} weight="fill" /> : null}{m?.label ?? t.platform}</button>
                })}
              </div>
            )}
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{PLATFORM_META[cur.platform]?.label ?? cur.platform} · {attend ? 'Déjà chez YouTube, sort à l’heure prévue' : STATUS[cur.status] ?? cur.status}{cur.error ? ` · ${cur.error}` : ''}</div>
            <p className="pp-body">{cur.text}</p>
          </div>
        )}
        {yt && <a href={attend ? `https://studio.youtube.com/video/${yt}/edit` : `https://youtu.be/${yt}`} target="_blank" rel="noopener" style={{ alignSelf: 'flex-start', fontSize: 13.5, fontWeight: 600, color: 'var(--accent-text)' }}>{attend ? 'Ouvrir dans YouTube Studio' : 'Voir sur YouTube'}</a>}
        <p className="pp-note">Une retouche ? Demande-la à Claude dans la conversation, avant l’heure de départ.</p>
      </div>
    </div>
  )
}

const CSS = `
.pp-back{position:fixed;inset:0;z-index:1000;background:rgba(14,26,20,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.pp-box{background:var(--panel-bg);border-radius:18px;width:min(760px,100%);max-height:calc(100vh - 32px);overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:14px;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.pp-head{flex-shrink:0;display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.pp-x{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--tile-bg);color:var(--text);flex-shrink:0}
.pp-media{flex-shrink:0;display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px}
.pp-media img,.pp-media video{height:340px;max-width:100%;border-radius:12px;scroll-snap-align:start;flex-shrink:0;background:var(--tile-bg);object-fit:contain}
.pp-text{display:flex;flex-direction:column;gap:8px}
.pp-tabs{display:flex;gap:6px;flex-wrap:wrap}
.pp-tab{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--text-2);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.pp-tab.on{background:var(--accent-text);border-color:var(--accent-text);color:var(--panel-bg)}
.pp-body{margin:0;white-space:pre-wrap;font-size:14px;line-height:1.6;color:var(--text);background:var(--tile-bg);border-radius:12px;padding:14px 16px}
.pp-note{margin:0;font-size:12.5px;color:var(--text-3)}
@media (max-width:640px){.pp-media img,.pp-media video{height:260px}}
`

/** Aperçu d'une épingle Pinterest (image, accroche, article). */
export function PinPreview({ pin, onClose }: { pin: { slug: string; day: string; accroche: string; sous: string; projected?: boolean }; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const day = new Date(`${pin.day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
  return (
    <div className="pp-back" role="dialog" aria-modal="true" aria-label="Aperçu de l’épingle" onClick={onClose}>
      <InlineStyle css={CSS} />
      <div className="pp-box" style={{ width: 'min(560px,100%)' }} onClick={e => e.stopPropagation()}>
        <div className="pp-head">
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{day.charAt(0).toUpperCase() + day.slice(1)} · {pin.projected ? 'date prévue' : 'dans le flux Pinterest'}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Épingle Pinterest</div>
          </div>
          <button type="button" className="pp-x" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://guidhote.fr/img/pinterest/${pin.slug}.jpg`} alt="" style={{ width: 220, maxWidth: '100%', aspectRatio: '2 / 3', objectFit: 'cover', borderRadius: 12, background: 'var(--tile-bg)', flexShrink: 0 }} />
          <div style={{ flex: '1 1 200px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>{pin.accroche}</div>
            {pin.sous && <div style={{ fontSize: 14, color: 'var(--text-2)' }}>{pin.sous}</div>}
            <a href={`https://guidhote.fr/blog/${pin.slug}`} target="_blank" rel="noopener" style={{ alignSelf: 'flex-start', marginTop: 6, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)' }}>Voir l’article</a>
          </div>
        </div>
        <p className="pp-note">{pin.projected ? 'Date prévue : un nouvel article du blog passe devant et décale la suite d’un jour.' : 'Pinterest lit le flux et publie l’épingle dans les 24 heures.'}</p>
      </div>
    </div>
  )
}
