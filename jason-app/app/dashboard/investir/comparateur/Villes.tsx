'use client'

// Comparer les villes (25/12/2026) : le même logement, au prix moyen de chaque
// commune, classé par ce qu'il en resterait chaque mois.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { MagnifyingGlass, Ruler } from '@phosphor-icons/react/dist/ssr'
import { Erreur, Ligne, Pastilles } from '@/components/mf/form'
import { findRegulation, LEVEL_LABELS } from '@/lib/lcd/regulation'
import { budget, type Marche, type Situation } from '@/lib/investor/calcul'
import { comparer, SURFACES } from '@/lib/investor/comparer'
import { cent, eur, mille, signe, villeSeule } from '@/lib/investor/formats'
import { marchesCommune, trouverCommune } from '@/lib/investor/achat-actions'
import type { CommuneTrouvee } from '@/lib/investor/marche'
import { Bloc, Hero } from '../MonAchat'
import { Cadre } from '../Cadre'

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

export default function Villes({ villes, mienne, situation, tailleDepart, indisponible }: { villes: Marche[][]; mienne: Marche[] | null; situation: Situation | null; tailleDepart: number; indisponible: boolean }) {
  const [taille, setTaille] = useState(tailleDepart), [surf, setSurf] = useState(''), [toutes, setToutes] = useState(false), [choisie, setChoisie] = useState<string | null>(null)
  const [ajoutees, setAjoutees] = useState<Marche[][]>(mienne ? [mienne] : []), [q, setQ] = useState(''), [trouvees, setTrouvees] = useState<CommuneTrouvee[]>([]), [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    if (q.trim().length < 2) { setTrouvees([]); return }
    let vivant = true
    const t = setTimeout(() => { trouverCommune(q).then(r => { if (vivant) setTrouvees(r) }).catch(() => {}) }, 220)
    return () => { vivant = false; clearTimeout(t) }
  }, [q])
  const surface = Number(surf) >= 9 ? Number(surf) : SURFACES[taille], max = situation ? budget(situation).prix : null
  const liste = useMemo(() => {
    const codes = new Set(ajoutees.map(a => a[0].insee))
    return comparer([...ajoutees, ...villes.filter(v => !codes.has(v[0].insee))], taille, surface, situation, max)
  }, [ajoutees, villes, taille, surface, situation, max])
  const ajouter = async (c: CommuneTrouvee) => {
    setQ(''); setTrouvees([]); setErr(null)
    const m = await marchesCommune(c.insee).catch(() => null)
    if (!m) { setErr('Cette commune ne répond pas. Réessaie dans un instant.'); return }
    if (!m[0].prixM2) { setErr(`Trop peu de ventes d’appartements à ${c.nom} pour connaître son prix au m².`); return }
    setAjoutees(a => [m, ...a.filter(z => z[0].insee !== c.insee)]); setChoisie(c.insee)
  }
  const perso = new Set(ajoutees.map(a => a[0].insee)), visibles = toutes ? liste : liste.filter((v, i) => i < 6 || perso.has(v.m.insee) || v.m.insee === choisie)
  const tete = liste.find(v => v.reste !== null), v = liste.find(z => z.m.insee === choisie) ?? tete, logement = taille === 0 ? 'studio' : `T${taille + 1}`
  if (!tete || !v) return <Cadre indisponible><div /></Cadre>
  const reg = findRegulation(villeSeule(v.m.nom), 'FR'), fort = v.m.saison.part.indexOf(Math.max(...v.m.saison.part)), nbDans = liste.filter(z => z.dansBudget).length
  return <Cadre indisponible={indisponible}>
    <div className="iv-g">
      <Hero titre={<>{max !== null && nbDans === 0 ? 'Aucune ville dans ton budget' : <>Sur le papier, <em>{villeSeule(tete.m.nom)}</em> passe en tête</>}</>}
        texte={max === null ? `Un ${logement} de ${surface} m² acheté au prix moyen, tout emprunté sur 25 ans. Ajoute ta situation pour trier selon ton budget.` : nbDans === 0 ? `Un ${logement} de ${surface} m² dépasse ${mille(max)} partout ici. Essaie plus petit, ou ajoute une commune.` : `Un ${logement} de ${surface} m² tient dans tes ${mille(max)} dans ${nbDans} de ces ${liste.length} villes. Ces moyennes ne remplacent pas une visite.`}>
        {max === null && <Link className="hh-cta y" prefetch={false} href="/dashboard/investir?onglet=budget">Estimer mon budget</Link>}
      </Hero>
      <Bloc t="Le logement que tu cherches" i={1}>
        <div className="fm" style={{ marginTop: 14 }}>
          <Pastilles label="Taille" value={taille} onChange={n => { setTaille(Number(n)); setSurf('') }} choix={[0, 1, 2, 3].map(n => ({ v: n, t: n ? `T${n + 1}` : 'Studio' }))} />
          <Ligne Icon={Ruler} label="Surface" unite="m²" large><input inputMode="numeric" autoComplete="off" value={surf} placeholder={String(SURFACES[taille])} onChange={e => setSurf(e.target.value.replace(/\D/g, '').slice(0, 3))} /></Ligne>
          <Ligne Icon={MagnifyingGlass} label="Ajouter une commune" large><input value={q} autoComplete="off" placeholder="Partout en France" onChange={e => setQ(e.target.value)} /></Ligne>
          {trouvees.length > 0 && <div className="iv-c w">{trouvees.map(c => <button key={c.insee} type="button" onClick={() => ajouter(c)}>{c.nom}<small>{c.dep}</small></button>)}</div>}
        </div>
        {err && <Erreur>{err}</Erreur>}
      </Bloc>
      <Bloc t="Ce qu’il resterait chaque mois" i={2}>
        <div style={{ margin: '10px -6px 0' }}>{visibles.map(z => <button key={z.m.insee} type="button" className={`iv-bi${z.m.insee === v.m.insee ? ' on' : ''}`} aria-pressed={z.m.insee === v.m.insee} onClick={() => setChoisie(z.m.insee)}>
          <span className="l"><b>{z.m.nom}</b><i>{z.reste === null ? 'Prix inconnu' : signe(z.reste)}</i></span>
          <span className="l"><span>{mille(z.prix)} à l’achat</span><span>{z.dansBudget === false ? 'Hors budget' : z.loyersAn ? `${cent(z.loyersAn)} par an` : ''}</span></span>
          {z.couvre !== null && <span className="iv-j m" aria-hidden><i className={z.couvre < 100 ? 'y' : ''} style={{ width: `${Math.min(100, z.couvre / 2)}%` }} /></span>}
        </button>)}</div>
        {liste.length > visibles.length || toutes ? <button type="button" className="mf-lk" onClick={() => setToutes(t => !t)}>{toutes ? 'Voir moins' : `Voir les ${liste.length} villes`}</button> : null}
        <p className="iv-p">{situation && situation.epargne > situation.a_garder ? `Avec ton apport de ${eur(situation.epargne - situation.a_garder)}, avant` : 'Avant'} impôt et avant les charges du logement. La barre passe le trait quand les loyers paient tout le prêt.</p>
      </Bloc>
      <Bloc t={v.m.nom} i={3}>
        <h2 className="iv-t">{v.reste === null ? 'Je n’ai pas de prix par nuit ici' : v.reste >= 0 ? 'Les loyers paieraient le prêt' : `Il manquerait ${eur(-v.reste)} par mois`}</h2>
        <div style={{ marginTop: 8 }}>
          <div className="iv-r"><span>Acheter<small>{eur(v.m.prixM2!)} le m² en moyenne</small></span><b className="m">{mille(v.prix)}</b></div>
          {v.m.nuit && <div className="iv-r"><span>Louer à la nuit<small>{eur(v.m.nuit.prix)} la nuit, {v.m.nuits[1]} nuits par an. {v.m.nuit.releve ? `Prix relevé en ${v.m.nuit.date}${v.m.nuit.source.includes('Olympe') ? ', hors saison' : ''}` : `Prix indicatif de ${v.m.nuit.date}`}{v.m.nuitsRelevees ? '' : ', nuits estimées d’après d’autres villes'}</small></span><b className="m">{cent(v.loyersAn!)}</b></div>}
          <div className="iv-r"><span>Rembourser<small>Mensualité, frais d’achat compris</small></span><b className="m">{eur(v.pret)}</b></div>
          {v.lld !== null && v.resteLld !== null && <div className="iv-r"><span>Louer à l’année<small>Loyer de {eur(v.lld)}, une fois le prêt payé</small></span><b className="m">{signe(v.resteLld)}</b></div>}
          <div className="iv-r"><span>Meilleur mois<small>{v.m.saison.region}</small></span><b className="m">{MOIS[fort]}</b></div>
          <div className="iv-r"><span>{reg ? LEVEL_LABELS[reg.niveau] : 'Règles de la mairie'}<small>{reg ? <>{reg.resume} <a href={reg.source.url} target="_blank" rel="noopener" style={{ color: 'var(--accent-text)', textDecoration: 'underline' }}>{reg.source.label}</a></> : 'Je n’ai pas de fiche pour cette commune. Appelle la mairie avant de visiter.'}</small></span></div>
        </div>
        <Link className="mf-lk" style={{ marginTop: 10 }} prefetch={false} href="/dashboard/investir?onglet=biens">Étudier un bien précis</Link>
      </Bloc>
    </div>
  </Cadre>
}
