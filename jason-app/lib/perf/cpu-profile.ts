// Résumé d'un profil du processeur V8 : temps propre de chaque fonction
// (« self time »), regroupé par nom et fichier. Pur, testé.
export interface CpuProfile {
  nodes: Array<{ id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }>
  samples: number[]
  timeDeltas: number[]
  startTime: number
  endTime: number
}

export function topFonctions(p: CpuProfile, n = 40) {
  const parNoeud = new Map<number, number>()
  p.samples.forEach((id, i) => parNoeud.set(id, (parNoeud.get(id) ?? 0) + (p.timeDeltas[i] ?? 0)))
  const parFonction = new Map<string, number>()
  let occupe = 0
  for (const node of p.nodes) {
    const us = parNoeud.get(node.id) ?? 0
    if (!us) continue
    const { functionName, url, lineNumber } = node.callFrame
    if (functionName === '(idle)' || functionName === '(program)') continue
    occupe += us
    const fichier = url.replace(/^.*\/(\.next|node_modules)\//, '$1/').replace(/^file:\/\//, '')
    const cle = `${functionName || '(anonyme)'} ${fichier}${fichier ? `:${lineNumber + 1}` : ''}`
    parFonction.set(cle, (parFonction.get(cle) ?? 0) + us)
  }
  const total = (p.endTime - p.startTime) / 1000
  const top = [...parFonction].sort((a, b) => b[1] - a[1]).slice(0, n).map(([f, us]) => ({ ms: Math.round(us / 1000), f }))
  return { dureeMs: Math.round(total), occupeMs: Math.round(occupe / 1000), top }
}
