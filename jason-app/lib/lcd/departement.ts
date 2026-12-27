/** Département d'une adresse française, d'après son code postal (2A et 2B compris) */
export function departementDe(adresse: string | null | undefined): string | null {
  const cp = [...(adresse ?? '').matchAll(/\b(\d{5})\b/g)].pop()?.[1]
  if (!cp) return null
  if (cp.startsWith('97') || cp.startsWith('98')) return cp.slice(0, 3)
  if (cp.startsWith('20')) return Number(cp) < 20200 ? '2A' : '2B'
  return cp.slice(0, 2)
}
