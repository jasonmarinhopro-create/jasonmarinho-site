// Vidéos YouTube de Guidhôte sur les pages du site (29/12/2026, accord de Jason).
// Source : data/youtube/programme.json, champs « pages » (où) et « site » (textes)
// d'une vidéo en ligne. La vidéo n'est chargée qu'au clic (youtube-nocookie) :
// ni cookie ni ralentissement avant. Sans JavaScript, le lien ouvre YouTube.
// Idempotent : bloc entre marqueurs, remplacé à chaque construction.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const START = '<!-- VIDEO:START -->'
const END = '<!-- VIDEO:END -->'
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const accent = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>')

const CSS = `<style>.gv-f{display:block;position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#002a21}.gv-f img,.gv-f iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;display:block}.gv-p{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:64px;height:64px;border-radius:50%;background:#FFD56B;color:#003329;display:grid;place-items:center;box-shadow:0 10px 30px rgba(0,0,0,.35);transition:transform .15s}.gv-f:hover .gv-p{transform:translateX(-50%) scale(1.06)}.gv-p svg{width:28px;height:28px;margin-left:4px}.gv-d{position:absolute;right:12px;bottom:12px;padding:4px 10px;border-radius:99px;background:rgba(0,26,17,.82);color:#fff;font:600 13px 'Outfit','Outfit Fallback',sans-serif}.gv-g{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:clamp(24px,4vw,56px);align-items:center}.gv-n{font-size:14px;line-height:1.6;color:#5A6B57;margin:16px 0 0}.gv-a{margin:28px 0;scroll-margin-top:100px}.gv-a figcaption{margin-top:10px;font-size:14px;line-height:1.6;color:#3D5038}.gv-s{scroll-margin-top:80px}@media(max-width:860px){.gv-g{grid-template-columns:minmax(0,1fr)}}</style>`
const JS = `<script>(function(){var a=document.currentScript.parentNode.querySelector(".gv-f");a.addEventListener("click",function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();var d=document.createElement("div"),f=document.createElement("iframe");d.className="gv-f";f.src="https://www.youtube-nocookie.com/embed/"+a.getAttribute("data-yt")+"?autoplay=1&rel=0";f.title=a.getAttribute("data-titre");f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";d.appendChild(f);a.parentNode.replaceChild(d,a);f.focus()})})();</script>`

function donnees(v) {
  return `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'VideoObject', name: v.titre, description: v.site.resume,
    thumbnailUrl: [`https://guidhote.fr/img/video/${v.slug}.webp`], uploadDate: `${v.date}T18:00:00+01:00`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtube_id}`,
    publisher: { '@id': 'https://guidhote.fr/#organization' },
  }).replace(/</g, '\\u003c')}</script>`
}

const lecteur = v => `<a class="gv-f" href="https://www.youtube.com/watch?v=${v.youtube_id}" target="_blank" rel="noopener" data-yt="${v.youtube_id}" data-titre="${esc(v.titre)}" aria-label="Lire la vidéo : ${esc(v.titre)}"><img src="/img/video/${v.slug}.webp" srcset="/img/video/${v.slug}-640.webp 640w, /img/video/${v.slug}.webp 1280w" sizes="(max-width: 860px) 100vw, 660px" width="1280" height="720" alt="" loading="lazy" decoding="async"><span class="gv-p"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg></span><span class="gv-d">${esc(v.duree)}</span></a>`

export function blocVideo(v, modele) {
  const corps = modele === 'article'
    ? `<figure class="gv-a" id="video">${CSS}${lecteur(v)}<figcaption><strong>En vidéo : ${esc(v.titre)}</strong> ${esc(v.site.resume)} ${esc(v.site.note)}</figcaption>${JS}</figure>`
    : `<section class="sec cr gv-s" id="video">${CSS}
  <div class="s-in"><div class="gv-g">
    <div>${lecteur(v)}${JS}</div>
    <div>
      <div class="lbl dk">En vidéo</div>
      <h2 class="h2">${accent(v.site.accroche)}</h2>
      <p style="font-size:16px;line-height:1.7;color:var(--tm);margin:0 0 16px">${esc(v.site.resume)}</p>
      <ul class="ck-list">${v.site.points.map(p => `<li><div class="chk"><i class="ph-bold ph-check"></i></div>${esc(p)}</li>`).join('')}</ul>
      <p class="gv-n">${esc(v.site.note)}</p>
    </div>
  </div></div>
</section>`
  return `${START}\n${corps}\n${donnees(v)}\n${END}\n`
}

/** Page avec le bloc, ou null si le repère est introuvable. */
export function poser(html, v, p) {
  const net = html.replace(new RegExp(`${START}[\\s\\S]*?${END}\\n?`, 'g'), '')
  let i = net.indexOf(p.avant ?? p.apres)
  if (i < 0) return null
  if (!p.avant) {
    i = net.indexOf('</p>', i)
    if (i < 0) return null
    i += 4
    if (net[i] === '\n') i++
  }
  return net.slice(0, i) + blocVideo(v, p.modele) + net.slice(i)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { videos } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/youtube/programme.json'), 'utf8'))
  let n = 0
  for (const v of videos) {
    if (v.etat !== 'en_ligne' || !v.youtube_id || !v.site) continue
    for (const p of v.pages ?? []) {
      const f = path.join(ROOT, p.page)
      const html = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null
      const neuf = html && poser(html, v, p)
      if (!neuf) { console.warn(`Vidéo ${v.slug} : repère introuvable dans ${p.page}`); continue }
      if (neuf !== html) fs.writeFileSync(f, neuf)
      n++
    }
  }
  console.log(`Vidéos posées sur ${n} page(s)`)
}
