'use client'

// Fenêtre « QR code » de l'Accueil des pros : carte de visite, affichette ou
// QR seul. L'aperçu est l'image elle-même (un canvas à la taille d'impression) :
// ce que le pro voit est ce qu'il télécharge.
import { useEffect, useRef, useState } from 'react'
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr'
import { accrocheAffichette, FORMATS_QR, lienPartage, titrePro, type FormatQr } from '@/lib/pros/partage'
import { Choix, Etapes, Panneau, Versions, useCopie } from './Panneau'
import type { PartagePro } from './ProAccueilClient'

type Theme = 'clair' | 'sombre'
type Images = { qr: HTMLImageElement; clair: HTMLImageElement; sombre: HTMLImageElement }

const image = (src: string) => new Promise<HTMLImageElement>((ok, ko) => {
  const i = new Image()
  i.onload = () => ok(i)
  i.onerror = () => ko(new Error('image'))
  i.src = src
})

function arrondi(c: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + l, y, x + l, y + h, r)
  c.arcTo(x + l, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + l, y, r)
  c.closePath()
}

/** Texte sur 2 lignes au plus, réduit jusqu'à tenir ; rend la hauteur utilisée */
function texte(c: CanvasRenderingContext2D, t: string, police: (px: number) => string, x: number, y: number, o: { max: number; px: number; centre?: boolean; bas?: boolean }): number {
  let px = o.px, lignes = [t]
  for (; px > o.px * 0.45; px -= 2) {
    c.font = police(px)
    if (c.measureText(t).width <= o.max) { lignes = [t]; break }
    const mots = t.split(' ')
    const coupes = mots.slice(1).map((_, i) => [mots.slice(0, i + 1).join(' '), mots.slice(i + 1).join(' ')])
    const ok = coupes.map(l => ({ l, w: Math.max(...l.map(s => c.measureText(s).width)) })).filter(k => k.w <= o.max).sort((a, b) => a.w - b.w)[0]
    if (ok && px <= o.px * 0.9) { lignes = ok.l; break }
  }
  const h = px * 1.14
  c.textAlign = o.centre ? 'center' : 'left'
  c.textBaseline = 'alphabetic'
  const depart = o.bas ? y - h * (lignes.length - 1) : y
  lignes.forEach((l, i) => c.fillText(l, x, depart + i * h))
  return h * lignes.length
}

function dessine(cv: HTMLCanvasElement, format: FormatQr, theme: Theme, im: Images, pro: PartagePro) {
  const { largeur: L, hauteur: H } = FORMATS_QR[format]
  cv.width = L
  cv.height = H
  const c = cv.getContext('2d')
  if (!c) return
  const css = getComputedStyle(document.documentElement)
  const serif = css.getPropertyValue('--font-fraunces').trim() || 'Georgia, serif'
  const sans = css.getPropertyValue('--font-outfit').trim() || 'Arial, sans-serif'
  const nuit = theme === 'sombre'
  const encre = nuit ? '#FFFFFF' : '#003329', doux = nuit ? '#CFE0D9' : '#4A5B54'
  if (nuit) {
    const g = c.createLinearGradient(0, 0, L * 0.6, H)
    g.addColorStop(0, '#005B4B')
    g.addColorStop(1, '#003329')
    c.fillStyle = g
    c.fillRect(0, 0, L, H)
    const j = c.createRadialGradient(L, 0, 0, L, 0, Math.max(L, H) * 0.6)
    j.addColorStop(0, 'rgba(255,213,107,.3)')
    j.addColorStop(1, 'rgba(255,213,107,0)')
    c.fillStyle = j
  } else c.fillStyle = '#FFFFFF'
  c.fillRect(0, 0, L, H)
  // Le QR code reste sombre sur blanc dans les deux versions : il se scanne mieux
  const qr = (x: number, y: number, t: number) => {
    arrondi(c, x, y, t, t, t * 0.08)
    c.fillStyle = '#FFFFFF'
    c.fill()
    if (!nuit && format !== 'seul') { c.strokeStyle = '#DDE3DF'; c.lineWidth = Math.max(3, t * 0.007); c.stroke() }
    const m = t * 0.07
    c.drawImage(im.qr, x + m, y + m, t - 2 * m, t - 2 * m)
  }
  const logo = (x: number, y: number, l: number, centre = false) => {
    const i = nuit ? im.sombre : im.clair, h = (l * i.naturalHeight) / i.naturalWidth
    c.drawImage(i, centre ? x - l / 2 : x, y, l, h)
  }
  const nom = pro.nom || 'Ma fiche', metier = titrePro(pro.metier, pro.ville)
  if (format === 'seul') { qr(nuit ? 90 : 0, nuit ? 90 : 0, nuit ? L - 180 : L); return }
  if (format === 'carte') {
    const t = 380
    qr(L - 66 - t, 96, t)
    c.fillStyle = doux
    texte(c, 'Scannez pour voir ma fiche', p => `400 ${p}px ${sans}`, L - 66 - t / 2, 536, { max: t, px: 27, centre: true })
    logo(66, 96, 190)
    c.fillStyle = encre
    texte(c, nom, p => `400 ${p}px ${serif}`, 66, 480, { max: L - 66 * 2 - t - 44, px: 66, bas: true })
    c.fillStyle = doux
    texte(c, metier, p => `400 ${p}px ${sans}`, 66, 536, { max: L - 66 * 2 - t - 44, px: 30 })
    return
  }
  const x = L / 2
  logo(x, 190, 400, true)
  c.fillStyle = encre
  const h = texte(c, accrocheAffichette(pro.metier), p => `300 ${p}px ${serif}`, x, 560, { max: L - 300, px: 168, centre: true })
  const t = 900, y = 560 + h + 10
  qr(x - t / 2, y, t)
  c.fillStyle = doux
  texte(c, 'Scannez pour voir ma fiche', p => `400 ${p}px ${sans}`, x, y + t + 100, { max: L - 300, px: 58, centre: true })
  c.fillStyle = encre
  texte(c, nom, p => `400 ${p}px ${serif}`, x, H - 260, { max: L - 300, px: 104, centre: true, bas: true })
  c.fillStyle = doux
  texte(c, metier, p => `400 ${p}px ${sans}`, x, H - 170, { max: L - 300, px: 56, centre: true })
}

export default function QrDialog({ pro, onClose }: { pro: PartagePro; onClose: () => void }) {
  const lien = lienPartage(pro.url, 'qr')
  const [format, setFormat] = useState<FormatQr>('carte')
  const [theme, setTheme] = useState<Theme>('clair')
  const [im, setIm] = useState<Images | null>(null)
  const [erreur, setErreur] = useState(false)
  const cv = useRef<HTMLCanvasElement>(null)
  const { bouton, aLaMain } = useCopie()
  const f = FORMATS_QR[format]

  useEffect(() => {
    let off = false, adresse = ''
    ;(async () => {
      const { default: QRCodeStyling } = await import('qr-code-styling')
      const q = new QRCodeStyling({ width: 1200, height: 1200, data: lien, margin: 0, dotsOptions: { color: '#003329', type: 'rounded' }, cornersSquareOptions: { color: '#003329', type: 'extra-rounded' }, cornersDotOptions: { color: '#003329' }, backgroundOptions: { color: '#FFFFFF' }, qrOptions: { errorCorrectionLevel: 'M' } })
      const brut = await q.getRawData('png')
      if (!(brut instanceof Blob)) throw new Error('qr')
      adresse = URL.createObjectURL(brut)
      const css = getComputedStyle(document.documentElement)
      const [qr, clair, sombre] = await Promise.all([
        image(adresse), image('/marque/guidhote-logo-clair.svg'), image('/marque/guidhote-logo-blanc.svg'),
        ...['300', '400'].map(p => document.fonts.load(`${p} 60px ${css.getPropertyValue('--font-fraunces') || 'serif'}`).catch(() => null)),
        document.fonts.load(`400 30px ${css.getPropertyValue('--font-outfit') || 'sans-serif'}`).catch(() => null),
      ]) as HTMLImageElement[]
      if (!off) setIm({ qr, clair, sombre })
    })().catch(() => { if (!off) setErreur(true) })
    return () => { off = true; if (adresse) URL.revokeObjectURL(adresse) }
  }, [lien])
  useEffect(() => { if (im && cv.current) dessine(cv.current, format, theme, im, pro) }, [im, format, theme, pro])

  function telecharger() {
    cv.current?.toBlob(b => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = `${f.fichier}-guidhote.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    }, 'image/png')
  }

  return (
    <Panneau label="QR code de ma fiche" onClose={onClose} vue={
      <>
        <div className="pa-print">
          <canvas ref={cv} key={format} className={im ? 'ok' : undefined} role="img" aria-label={`Aperçu : ${f.nom}`} style={{ aspectRatio: `${f.largeur} / ${f.hauteur}` }} />
        </div>
        <Versions label="Version" options={[['clair', 'Clair'], ['sombre', 'Sombre']]} valeur={theme} onChange={setTheme} />
      </>
    }>
      <h3>Ton QR code</h3>
      <p className="hh-note">{erreur ? 'Le QR code n’a pas pu s’afficher. Recharge la page, ou copie ton lien.' : 'Un coup de téléphone dessus, et ta fiche s’ouvre.'}</p>
      <Choix titre="Tu veux" options={(Object.keys(FORMATS_QR) as FormatQr[]).map(k => [k, FORMATS_QR[k].nom])} valeur={format} onChange={setFormat} />
      <Etapes etapes={f.etapes} />
      {aLaMain}
      <div className="hh-actions">
        <button type="button" className="hh-cta g" disabled={!im} onClick={telecharger}><DownloadSimple size={14} weight="bold" /> Télécharger</button>
        {bouton('lien', lien, 'Copier mon lien', 'Lien copié', 'l')}
      </div>
    </Panneau>
  )
}
