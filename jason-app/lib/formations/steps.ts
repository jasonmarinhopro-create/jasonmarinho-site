// Découpage d'une leçon en étapes plein écran (refonte du 23/11/2026) :
// chaque titre « ## » ouvre une étape ; le bloc « En bref » et ce qui précède
// le premier titre forment la 1re étape ; chaque question devient sa propre
// étape (à la fin) ; l'action de fin de module est la dernière étape. Une
// étape de texte trop longue est coupée à ses sous-titres (`decouper`).
// Calcul pur (test à côté).
import type { Block } from './blocks'

export type Step =
  | { kind: 'content'; title: string | null; blocks: Block[] }
  | { kind: 'quiz'; quiz: Extract<Block, { type: 'quiz' }> }
  | { kind: 'calcul'; outil: 'prix-minimum' }
  | { kind: 'action'; action: Extract<Block, { type: 'action' }> }

type Contenu = Extract<Step, { kind: 'content' }>
/** Au-delà, l'écran est trop long (24/12/2026) : on coupe aux sous-titres. */
const MAX = 1100
const CARTES = 5

function poids(b: Block): number {
  return b.type === 'cards' ? b.items.reduce((n, c) => n + poids(c), 0)
    : b.type === 'exercise' ? b.blocks.reduce((n, x) => n + poids(x), 0)
    : JSON.stringify(b, (k, v) => (k === 'type' || k === 'id' || k === 'style' || k === 'kind' ? undefined : v)).replace(/["{}[\],:]|text|items|body|title|note|null/g, '').length
}

/** Une étape trop longue devient plusieurs écrans, chacun avec son titre. */
export function decouper(s: Contenu): Contenu[] {
  if (s.blocks.reduce((n, b) => n + poids(b), 0) <= MAX) return [s]
  // Sous-parties : un sous-titre ouvre la suivante ; longue liste de rubriques en paquets
  const parts: Contenu[] = []
  let cur: Contenu = { kind: 'content', title: s.title, blocks: [] }
  const push = () => { if (cur.blocks.length) parts.push(cur) }
  for (const b of s.blocks) {
    if (b.type === 'h3') {
      push()
      cur = { kind: 'content', title: b.badge && !/^\d+$/.test(b.badge) ? `${b.badge} : ${b.text}` : b.text, blocks: [] }
      continue
    }
    if (b.type === 'cards' && b.items.length > CARTES) {
      const n = Math.ceil(b.items.length / CARTES)
      const par = Math.ceil(b.items.length / n)
      for (let i = 0; i < b.items.length; i += par) {
        if (i > 0) { push(); cur = { kind: 'content', title: cur.title ? `${cur.title.replace(/ \(suite\)$/, '')} (suite)` : null, blocks: [] } }
        cur.blocks.push({ type: 'cards', items: b.items.slice(i, i + par) })
      }
      continue
    }
    cur.blocks.push(b)
  }
  push()
  // Petites sous-parties qui se suivent : même écran, le sous-titre revient dans le texte
  const out: Contenu[] = []
  let total = 0
  for (const p of parts) {
    const w = p.blocks.reduce((n, b) => n + poids(b), 0)
    const last = out[out.length - 1]
    if (last && total + w <= MAX && p.title && !p.title.endsWith('(suite)')) {
      const suite: Block[] = p.title === last.title ? p.blocks : [{ type: 'h3', text: p.title, id: '' }, ...p.blocks]
      out[out.length - 1] = { ...last, blocks: [...last.blocks, ...suite] }
      total += w
    } else { out.push(p); total = w }
  }
  return out
}

export function lessonSteps(blocks: Block[]): Step[] {
  const steps: Step[] = []
  const quizzes: Step[] = []
  let actionStep: Step | null = null
  let cur: { kind: 'content'; title: string | null; blocks: Block[] } | null = null
  const push = () => { if (cur && cur.blocks.length) steps.push(cur); cur = null }

  for (const b of blocks) {
    if (b.type === 'quiz') { quizzes.push({ kind: 'quiz', quiz: b }); continue }
    if (b.type === 'action') { actionStep = { kind: 'action', action: b }; continue }
    if (b.type === 'h2') {
      push()
      cur = { kind: 'content', title: b.text, blocks: [] }
      continue
    }
    if (!cur) cur = { kind: 'content', title: null, blocks: [] }
    cur.blocks.push(b)
  }
  push()
  const textes = steps.flatMap((s): Step[] => (s.kind === 'content' ? decouper(s) : [s]))
  // Une étape de titre seul (sans contenu) est fusionnée avec la suivante
  return [...textes, ...quizzes, ...(actionStep ? [actionStep] : [])]
}

// Exercices interactifs (22/12/2026) : ajoutés après le texte et avant les
// questions, sans toucher au contenu en base. Clé : `slug:leçon`.
const EXERCICES: Record<string, 'prix-minimum'> = { 'mettre-le-bon-prix-lcd:1': 'prix-minimum' }

export function avecExercice(steps: Step[], slug: string, lessonId: number): Step[] {
  const outil = EXERCICES[`${slug}:${lessonId}`]
  if (!outil) return steps
  const i = steps.findIndex(s => s.kind !== 'content')
  const at = i < 0 ? steps.length : i
  return [...steps.slice(0, at), { kind: 'calcul', outil }, ...steps.slice(at)]
}

/** Libellé court d'une étape (sommaire de la leçon). */
export function stepLabel(s: Step): string {
  if (s.kind === 'quiz') return 'Vérifie'
  if (s.kind === 'calcul') return 'À toi de jouer'
  if (s.kind === 'action') return "Passe à l'action"
  if (s.title) return s.title
  return s.blocks.some(b => b.type === 'bref') ? 'En bref' : 'Introduction'
}
