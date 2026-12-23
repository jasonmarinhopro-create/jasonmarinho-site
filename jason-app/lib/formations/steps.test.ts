import { describe, it, expect } from 'vitest'
import { parseLesson } from './blocks'
import { lessonSteps, stepLabel, avecExercice } from './steps'

describe('lessonSteps', () => {
  it('bref en 1re étape, une étape par titre, questions puis action à la fin', () => {
    const b = parseLesson([
      ':::bref', '- a', '- b', ':::',
      '## Un', 'Texte un.',
      ':::quiz', '? Q1', '* oui', '- non', ':::',
      '## Deux', 'Texte deux.',
      ':::action', 'titre: Agir', ':::',
      ':::quiz', '? Q2', '* oui', '- non', ':::',
    ].join('\n'))
    const s = lessonSteps(b)
    expect(s.map(x => x.kind)).toEqual(['content', 'content', 'content', 'quiz', 'quiz', 'action'])
    expect(s.map(stepLabel)).toEqual(['En bref', 'Un', 'Deux', 'Vérifie', 'Vérifie', "Passe à l'action"])
  })
  it('leçon ancienne sans bref ni question : étapes par titre seulement', () => {
    const s = lessonSteps(parseLesson('Intro.\n## A\nx\n## B\ny'))
    expect(s.map(stepLabel)).toEqual(['Introduction', 'A', 'B'])
  })
  it('écran trop long : coupé aux sous-titres, longues listes en paquets', () => {
    const long = 'Une phrase assez longue pour remplir la page. '.repeat(18)
    const s = lessonSteps(parseLesson(`## Un\n${long}\n\n### Sous\n${long}`))
    expect(s.map(stepLabel)).toEqual(['Un', 'Sous'])
    const cartes = Array.from({ length: 8 }, (_, i) => `**${i + 1}. Champ**\n${long.slice(0, 200)}`).join('\n\n')
    const c = lessonSteps(parseLesson(`## Les champs\n${cartes}`))
    expect(c.map(stepLabel)).toEqual(['Les champs', 'Les champs (suite)'])
  })
  it('titre sans contenu ignoré', () => {
    const s = lessonSteps(parseLesson('## Vide\n## Plein\ntexte'))
    expect(s.map(stepLabel)).toEqual(['Plein'])
  })
})

describe('avecExercice', () => {
  const steps = lessonSteps(parseLesson('## Un\nTexte.\n\n:::quiz\n? Q\n- a\n* b\n= c\n:::'))
  it("place l'exercice entre le texte et les questions", () => {
    expect(avecExercice(steps, 'mettre-le-bon-prix-lcd', 1).map(s => s.kind)).toEqual(['content', 'calcul', 'quiz'])
  })
  it('ne change pas les autres leçons', () => {
    expect(avecExercice(steps, 'mettre-le-bon-prix-lcd', 2)).toBe(steps)
  })
})
