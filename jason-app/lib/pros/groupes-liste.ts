// Liste des groupes Facebook des pros, prévue pour 50 groupes et plus (Jason,
// 23/12/2026) : ceux de la ville d'abord, filtres tirés des tags, recherche sans
// accents. Pur et testé : groupes-liste.test.ts.
export interface GroupeListe { id: string; name: string; members_count: number; tag: string | null }

export const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export const tagsDe = (g: Pick<GroupeListe, 'tag'>) => [...new Set((g.tag ?? '').split(',').map(t => t.trim()).filter(Boolean))]

/** La ville du pro dans le nom du groupe, puis les plus gros groupes, puis l'alphabet */
export function trierGroupes<T extends GroupeListe>(groupes: T[], ville: string | null): T[] {
  const v = sansAccent(ville ?? '').replace(/[^a-z0-9]+/g, ' ').trim()
  const local = (g: T) => v !== '' && ` ${sansAccent(g.name).replace(/[^a-z0-9]+/g, ' ')} `.includes(` ${v} `)
  return [...groupes].sort((a, b) => Number(local(b)) - Number(local(a)) || (b.members_count || 0) - (a.members_count || 0) || a.name.localeCompare(b.name, 'fr'))
}

/** Tags proposés en filtre : les plus portés d'abord, jamais un tag qui ne trie rien */
export function filtresDe(groupes: GroupeListe[]): Array<{ tag: string; n: number }> {
  const n = new Map<string, number>()
  for (const g of groupes) for (const t of tagsDe(g)) n.set(t, (n.get(t) ?? 0) + 1)
  return [...n].filter(([, k]) => k < groupes.length).map(([tag, k]) => ({ tag, n: k })).sort((a, b) => b.n - a.n || a.tag.localeCompare(b.tag, 'fr'))
}

export function chercherGroupes<T extends GroupeListe>(groupes: T[], q: string, tag: string | null): T[] {
  const mots = sansAccent(q).split(/\s+/).filter(Boolean)
  return groupes.filter(g => {
    if (tag && !tagsDe(g).includes(tag)) return false
    const foin = sansAccent(`${g.name} ${g.tag ?? ''}`)
    return mots.every(m => foin.includes(m))
  })
}
