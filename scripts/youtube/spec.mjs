// Contrôle d'un fichier vidéo (data/youtube/videos/<slug>.json) avant fabrication (22/12/2026).
import { TYPES_SCENE } from './templates.mjs'
export const TONS = ['enjoue', 'pose', 'complice']

export function controleVideo(v, description, now = new Date()) {
  const e = []
  const dire = s => String(s).split(' || ')[0]
  if (!/^[a-z0-9-]{3,60}$/.test(v.slug ?? '')) e.push('slug invalide')
  if (!v.titre || v.titre.length > 70) e.push('titre absent ou de plus de 70 caractères')
  if (!TONS.includes(v.ton)) e.push(`ton attendu : ${TONS.join(', ')}`)
  const d = new Date(v.publication ?? '')
  if (Number.isNaN(+d)) e.push('publication : date ISO attendue')
  else if (+d < +now + 3 * 3600_000) e.push('publication : au moins 3 heures dans le futur')
  if (!Array.isArray(v.scenes) || v.scenes.length < 5) e.push('au moins 5 scènes')
  let mots = 0
  for (const [i, s] of (v.scenes ?? []).entries()) {
    if (!TYPES_SCENE.includes(s.type)) e.push(`scène ${i + 1} : type inconnu ${s.type}`)
    if (!s.chapitre) e.push(`scène ${i + 1} : chapitre absent`)
    if (!Array.isArray(s.dit) || !s.dit.length) { e.push(`scène ${i + 1} : rien à dire`); continue }
    for (const p of s.dit) { mots += dire(p).split(/\s+/).length; if (dire(p).length > 190) e.push(`scène ${i + 1} : phrase trop longue (${dire(p).slice(0, 40)})`) }
  }
  if (mots < 330 || mots > 1300) e.push(`${mots} mots : 330 à 1 300 attendus (2 min 30 à 8 min)`)
  const texte = JSON.stringify(v) + (description ?? '')
  if (/—/.test(texte)) e.push('tiret cadratin')
  if (/\p{Extended_Pictographic}/u.test(texte)) e.push('emoji')
  if (!description) e.push('fichier de description absent')
  else {
    if (!description.includes('{{CHAPITRES}}')) e.push('description : {{CHAPITRES}} absent')
    if (!/Sources?\n/.test(description)) e.push('description : bloc Sources absent')
    if (!new RegExp(`https://guidhote\\.fr/\\S+utm_source=youtube&utm_medium=video&utm_campaign=${v.slug}\\b`).test(description)) e.push('description : lien suivi absent')
    if (!/synthèse vocale/.test(description)) e.push('description : mention de la voix de synthèse absente')
    if (/[<>]/.test(description)) e.push('description : < ou > interdits par YouTube')
    if (description.length > 4300) e.push('description trop longue')
  }
  return e
}

/** Fiche « Comprendre » (data/youtube/fiches/<slug>.json) : le sujet expliqué à Jason, point par point, avec les sources. */
export function controleFiche(f, slug) {
  if (!f) return ['fiche Comprendre absente (data/youtube/fiches)']
  const e = [], texte = JSON.stringify(f)
  if (f.slug !== slug) e.push('fiche : slug différent')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.verifie ?? '')) e.push('fiche : date de vérification absente')
  if (!Array.isArray(f.essentiel) || f.essentiel.length < 2) e.push('fiche : au moins 2 phrases dans essentiel')
  if (!Array.isArray(f.points) || f.points.length < 4) e.push('fiche : au moins 4 points')
  for (const [i, p] of (f.points ?? []).entries()) {
    if (!p.titre || !p.simple || !p.exemple) e.push(`fiche, point ${i + 1} : titre, simple et exemple attendus`)
    if (!Array.isArray(p.sources)) e.push(`fiche, point ${i + 1} : sources attendues (liste vide si simple calcul)`)
    for (const s of p.sources ?? []) if (!s.nom || !/^https:\/\//.test(s.url ?? '')) e.push(`fiche, point ${i + 1} : source sans nom ou sans adresse https`)
  }
  if (!(f.points ?? []).some(p => p.sources?.length)) e.push('fiche : aucune source')
  for (const k of ['mots', 'questions']) if (!Array.isArray(f[k]) || f[k].length < 3 || f[k].some(x => !Array.isArray(x) || x.length !== 2)) e.push(`fiche : au moins 3 paires dans ${k}`)
  if (/—/.test(texte)) e.push('fiche : tiret cadratin')
  if (/\p{Extended_Pictographic}/u.test(texte)) e.push('fiche : emoji')
  return e
}
