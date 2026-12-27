// Imprimer ou télécharger ce qui a été dessiné dans le navigateur
export function imprimer(corps: string, format = 'A4 portrait') {
  const f = document.createElement('iframe')
  f.setAttribute('aria-hidden', 'true')
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(f)
  const d = f.contentDocument!
  d.open()
  d.write(`<!DOCTYPE html><html><head><title>Guidhôte</title><style>@page{size:${format};margin:0}html,body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${corps}</body></html>`)
  d.close()
  const images = [...d.images].map(i => i.complete ? null : new Promise(ok => { i.onload = i.onerror = ok }))
  Promise.all(images).then(() => {
    const fin = () => setTimeout(() => f.remove(), 500)
    f.contentWindow!.addEventListener('afterprint', fin)
    f.contentWindow!.focus()
    f.contentWindow!.print()
    // Certains téléphones ne préviennent pas : le cadre invisible part plus tard
    setTimeout(() => f.remove(), 120000)
  })
}
export const imprimerAffiche = (c: HTMLCanvasElement) => imprimer(`<img src="${c.toDataURL('image/png')}" style="display:block;width:210mm;height:296.8mm">`)

export function telecharger(contenu: Blob | string, nom: string) {
  const u = typeof contenu === 'string' ? contenu : URL.createObjectURL(contenu)
  const a = document.createElement('a')
  a.href = u; a.download = nom
  document.body.appendChild(a); a.click(); a.remove()
  if (typeof contenu !== 'string') setTimeout(() => URL.revokeObjectURL(u), 4000)
}
export async function pdfAffiche(c: HTMLCanvasElement, nom: string) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  pdf.addImage(c.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297)
  pdf.save(nom)
}
export const nomFichier = (quoi: string, nom: string) => `${quoi}-${nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'logement'}`

/** Image choisie par l'hôte, réduite (elle est gardée avec l'affiche) */
export async function lireLogo(f: File, max = 320): Promise<string | null> {
  if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 12_000_000) return null
  try {
    const i = await createImageBitmap(f), k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k))
    c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height)
    return c.toDataURL('image/png')
  } catch { return null }
}
