// Planches numérotées (12 photos par image) à joindre à la conversation avec Claude, fabriquées dans le navigateur.
export async function telechargerPlanches(numero: number, urls: string[]): Promise<void> {
  const C = 3, L = 520, H = 390, P = 12
  for (let d = 0; d < urls.length; d += P) {
    const lot = urls.slice(d, d + P), c = document.createElement('canvas')
    c.width = C * L; c.height = Math.ceil(lot.length / C) * H
    const g = c.getContext('2d')!
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
    const images = await Promise.all(lot.map(async u => createImageBitmap(await (await fetch(u, { cache: 'no-store' })).blob())))
    images.forEach((b, i) => {
      const x = (i % C) * L, y = Math.floor(i / C) * H, k = Math.min((L - 12) / b.width, (H - 12) / b.height)
      g.drawImage(b, x + (L - b.width * k) / 2, y + (H - b.height * k) / 2, b.width * k, b.height * k)
      g.fillStyle = '#004C3F'; g.fillRect(x + 8, y + 8, 64, 44)
      g.fillStyle = '#fff'; g.font = '600 28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d + i + 1), x + 40, y + 31)
    })
    const a = document.createElement('a')
    a.href = c.toDataURL('image/jpeg', 0.85); a.download = `refonte-${numero}-planche-${d / P + 1}.jpg`; a.click()
  }
}
