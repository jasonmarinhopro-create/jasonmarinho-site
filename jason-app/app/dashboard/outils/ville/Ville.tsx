'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CaretRight, MagnifyingGlass, Scales, TrendUp } from '@phosphor-icons/react/dist/ssr'
import { Erreur, Ligne, Pastilles } from '@/components/mf/form'
import { anneeVille } from '@/lib/investor/apres-frais'
import type { Marche } from '@/lib/investor/calcul'
import { SURFACES } from '@/lib/investor/comparer'
import { dansGroupe, type GroupeVille } from '@/lib/investor/groupes'
import { marchesCommune, trouverCommune } from '@/lib/investor/achat-actions'
import { villeSeule } from '@/lib/investor/formats'
import type { CommuneTrouvee } from '@/lib/investor/marche'
import { COUNTRY_NOTES, findRegulation, LEVEL_LABELS, REGULATION_VERIFIED_AT } from '@/lib/lcd/regulation'
import { citiesByCountry, SUPPORTED_COUNTRIES, type MarketBenchmark } from '@/lib/lcd/market-benchmarks'
import Depliable from '../../finances/fiscalite/Depliable'
import { cent, eur, INITIALES, MOIS, OutilsPage, pc } from '../_ui/ui'

const TAILLES = ['Studio', '2 pièces', '3 pièces', '4 pièces']
type Tri = 'reste' | 'achat' | 'nuits'
type Groupe = 'toutes' | GroupeVille

export default function Ville({ villes, mienne, pays, toi, taille: depart, villeToi }: {
  villes: Marche[][]; mienne: Marche[] | null; pays: string; villeToi: string | null; taille: number
  toi: { nom: string; brut: number; garde: number; nuits: number; sejours: number; menage: number | null } | null
}) {
  const [taille, setTaille] = useState(depart)
  const [ajoutees, setAjoutees] = useState<Marche[][]>(() => mienne && !villes.some(v => v[0].insee === mienne[0].insee) ? [mienne] : [])
  const [choisie, setChoisie] = useState(() => mienne?.[0].insee ?? '69123')
  const [q, setQ] = useState(''), [trouvees, setTrouvees] = useState<CommuneTrouvee[]>([]), [err, setErr] = useState<string | null>(null), [cherche, setCherche] = useState(false)
  const [tri, setTri] = useState<Tri>('reste'), [groupe, setGroupe] = useState<Groupe>('toutes'), [toutes, setToutes] = useState(false)
  useEffect(() => {
    if (q.trim().length < 2) { setTrouvees([]); return }
    let vivant = true
    const t = setTimeout(() => trouverCommune(q).then(r => { if (vivant) setTrouvees(r) }).catch(() => { if (vivant) setErr('La recherche ne répond pas. Réessaie dans un instant.') }), 220)
    return () => { vivant = false; clearTimeout(t) }
  }, [q])
  const toutesVilles = useMemo(() => [...ajoutees, ...villes], [ajoutees, villes])
  const choisir = async (c: CommuneTrouvee) => {
    setQ(''); setTrouvees([]); setErr(null)
    if (toutesVilles.some(v => v[0].insee === c.insee)) { setChoisie(c.insee); return }
    setCherche(true)
    const m = await marchesCommune(c.insee).catch(() => null)
    setCherche(false)
    if (!m) { setErr('Cette commune ne répond pas. Réessaie dans un instant.'); return }
    setAjoutees(a => [m, ...a]); setChoisie(c.insee)
  }

  const m = (toutesVilles.find(v => v[0].insee === choisie) ?? toutesVilles[0])[taille], a = anneeVille(m)
  const nom = villeSeule(m.nom), reg = findRegulation(nom, 'FR'), part = m.saison.part, fort = Math.max(...part), surface = SURFACES[taille]
  const lignes = useMemo(() => {
    const rend = (x: { reste: number; achatM2: number | null }) => x.achatM2 ? x.reste / (x.achatM2 * surface) * 100 : null
    const l = toutesVilles.flatMap(v => { const x = anneeVille(v[taille]); return x ? [{ ...x, rend: rend(x) }] : [] })
      .filter(x => groupe === 'toutes' || dansGroupe(x.insee, groupe) || x.insee === choisie)
    return l.sort((x, y) => tri === 'nuits' ? y.nuits - x.nuits || y.reste - x.reste : tri === 'achat' ? (y.rend ?? -1) - (x.rend ?? -1) : y.reste - x.reste)
  }, [toutesVilles, taille, groupe, tri, surface, choisie])
  const fixes = new Set([choisie, mienne?.[0].insee, ...ajoutees.map(v => v[0].insee)])
  const visibles = toutes ? lignes : lignes.filter((x, i) => i < 8 || fixes.has(x.insee))
  const toiLigne = toi ? { plateforme: toi.brut - toi.garde, menage: (toi.menage ?? m.menage) * toi.sejours } : null
  const moi = toi && toiLigne ? { an: toi.brut, reste: toi.garde - toiLigne.menage, ...toiLigne } : null
  const max = Math.max(...lignes.map(x => x.an), moi?.an ?? 0, 1)
  const barre = (x: { an: number; reste: number; plateforme: number; menage: number }) => <span className="ot-ba" aria-hidden="true">{[x.reste, x.plateforme, x.menage].map((n, i) => <i key={i} style={{ width: `${Math.max(0, n) / max * 100}%` }} />)}</span>

  return (
    <OutilsPage>
      <div className="mf-g21 ot-rv">
        <section className="mf-c mf-hero">
          <div>
            <div className="mf-lab">Un {TAILLES[taille].toLowerCase()} à {nom}, sur une année moyenne</div>
            {a ? <div className="mf-xl" aria-live="polite">{cent(a.an)}</div> : <h2 style={{ fontSize: 28, margin: '10px 0 12px' }}>Je n’ai pas de prix par nuit ici</h2>}
            <p>{a ? <>Payés par les voyageurs. Après la plateforme et le ménage, il reste environ <b style={{ color: '#fff', fontWeight: 600 }}>{cent(a.reste)}</b>, avant tes charges et tes impôts.</> : 'Regarde cinq annonces proches sur Airbnb, aux mêmes dates, pour te faire un prix. Le comparatif, lui, marche avec les autres villes.'}</p>
          </div>
          {a && <div className="mf-hs"><div>Prix d’une nuit<b>{eur(a.prix)}</b></div><div>Nuits louées<b>{Math.round(a.nuits)}</b></div><div>Année prudente<b>{cent(a.prudent)}</b></div></div>}
        </section>
        <section className="mf-c">
          <div className="fm">
            <Ligne Icon={MagnifyingGlass} label="Ville ou village, partout en France" large><input value={q} autoComplete="off" placeholder={cherche ? 'Je cherche…' : m.nom} onChange={e => setQ(e.target.value)} /></Ligne>
            {trouvees.length > 0 && <div className="fm-v w">{trouvees.map(c => <button key={c.insee} type="button" onClick={() => choisir(c)}><i>{c.dep}</i><span>{c.nom}</span></button>)}</div>}
            <Pastilles label="Quel logement ?" value={taille} onChange={v => setTaille(Number(v))} choix={TAILLES.map((t, i) => ({ v: i, t }))} />
          </div>
          {err && <Erreur>{err}</Erreur>}
          <div className="mf-li" style={{ border: 0, padding: '4px 0 0', alignItems: 'flex-start' }}>
            <span className={`mf-ic${reg?.niveau === 'encadre' ? '' : ' w'}`}><Scales size={20} /></span>
            <span className="mf-x">{reg ? LEVEL_LABELS[reg.niveau] : 'Règles à vérifier en mairie'}<small>{reg ? <>{reg.resume} <a href={reg.source.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>{reg.source.label}</a></> : 'Numéro d’enregistrement, limite de nuits, changement d’usage : appelle avant de t’engager.'}</small></span>
          </div>
        </section>
      </div>

      <section className="mf-c">
        <div className="mf-ti"><h2>Le même logement ailleurs</h2><div className="mf-seg" role="group" aria-label="Trier">{([['reste', 'Ce qu’il reste'], ['achat', 'Pour un achat'], ['nuits', 'Nuits louées']] as [Tri, string][]).map(([k, t]) => <button key={k} type="button" className={tri === k ? 'on' : ''} aria-pressed={tri === k} onClick={() => setTri(k)}>{t}</button>)}</div></div>
        <p className="mf-p">{tri === 'achat' ? `Ce qu’il reste en un an, comparé au prix d’achat de ${surface} m². Plus le pourcentage est haut, plus vite le logement se rembourse.` : `Un ${TAILLES[taille].toLowerCase()} loué une année moyenne. Touche une ville pour la voir en détail.`}</p>
        <div className="fm-p">{([['toutes', 'Toutes'], ['grandes', 'Grandes villes'], ['mer', 'Bord de mer'], ['autres', 'Villes moyennes et montagne']] as [Groupe, string][]).map(([k, t]) => <button key={k} type="button" className={groupe === k ? 'on' : ''} aria-pressed={groupe === k} onClick={() => { setGroupe(k); setToutes(false) }}>{t}</button>)}</div>
        <div className="ot-le"><span><i style={{ background: 'var(--mf-line)' }} />Ce qu’il te reste</span><span><i style={{ background: '#A9D0C3' }} />La plateforme</span><span><i style={{ background: '#FFE09A' }} />Le ménage</span></div>
        <div className="ot-cp">
          <div className="te" aria-hidden="true"><span>Ville</span><span>Une année</span><span className="n">{tri === 'achat' ? 'Du prix d’achat' : 'Il reste'}</span><span className="n">La nuit</span><span className="n">Nuits</span><span className="n">Achat au m²</span></div>
          {moi && toi && <div className="moi"><span><b style={{ fontWeight: 600 }}>{toi.nom}</b><small>Ton logement, 12 derniers mois</small></span>{barre(moi)}<span className="n g">{tri === 'achat' ? '' : cent(moi.reste)}</span><span className="n">{eur(toi.brut / toi.nuits)}</span><span className="n">{toi.nuits}</span><span className="n" /><span className="ot-ds">{eur(toi.brut / toi.nuits)} la nuit, {toi.nuits} nuits</span></div>}
          {visibles.map((x, i) => { const r = findRegulation(villeSeule(x.nom), 'FR'), diff = a && x.insee !== choisie ? x.reste - a.reste : 0
            return <button key={x.insee} type="button" className={x.insee === choisie ? 'on' : i > 4 && !toutes && !fixes.has(x.insee) ? 'lo' : ''} aria-pressed={x.insee === choisie} onClick={() => setChoisie(x.insee)}>
              <span>{x.nom}<small>{r?.niveau === 'bloquant' ? 'Règles très strictes' : r?.niveau === 'restrictif' ? 'Règles strictes' : r ? 'Règles modérées' : 'Règles à vérifier'}{x.releve ? '' : ', prix indicatif'}</small></span>
              {barre(x)}
              <span className="n g">{tri === 'achat' ? x.rend === null ? '?' : pc(Math.round(x.rend * 10) / 10) : cent(x.reste)}{tri === 'reste' && Math.abs(diff) >= 100 && <small style={{ fontFamily: 'var(--font-outfit),sans-serif' }}>{diff > 0 ? '+' : '-'} {cent(Math.abs(diff))}</small>}</span>
              <span className="n">{eur(x.prix)}</span><span className="n">{Math.round(x.nuits)}{x.nuitsRelevees ? '' : ' env.'}</span><span className="n">{x.achatM2 ? eur(x.achatM2) : '?'}</span>
              <span className="ot-ds">{eur(x.prix)} la nuit, {Math.round(x.nuits)} nuits{x.achatM2 ? `, achat ${eur(x.achatM2)} le m²` : ''}</span>
            </button> })}
        </div>
        {(lignes.length > visibles.length || toutes) && lignes.length > 8 && <button type="button" className="mf-lk" onClick={() => setToutes(v => !v)}>{toutes ? 'Voir moins de villes' : `Voir les ${lignes.length} villes`}</button>}
      </section>

      <div className="mf-g2">
        <section className="mf-c">
          <h2>Les bons mois</h2>
          <div className="ot-bars" role="img" aria-label={`Mois le plus demandé : ${MOIS[part.indexOf(fort)]}`}>{part.map((p, i) => <span key={i} className={p === fort ? 'f' : ''}><i style={{ height: `${p / fort * 82}%` }} />{INITIALES[i]}</span>)}</div>
          <small>{MOIS[part.indexOf(fort)][0].toUpperCase() + MOIS[part.indexOf(fort)].slice(1)} en tête. Nuits louées en {m.saison.region}, Eurostat.</small>
        </section>
        <Link href="/dashboard/investir" prefetch={false} className="mf-c mf-soft ot-t">
          <span className="mf-ic" style={{ background: 'var(--panel-bg)' }}><TrendUp size={21} /></span>
          <h2>Tu penses acheter là-bas ?</h2>
          <p className="mf-p">Prêt, loyers, travaux et ce qu’il reste après impôt : Mon achat fait le calcul complet, avec ta situation.</p>
          <span className="mf-lk">Ouvrir Mon achat<ArrowRight size={15} /></span>
        </Link>
      </div>

      <div className="ot-pl">
      <Etranger pays={pays} ville={villeToi} />
      <Depliable ancre="sources" titre="D’où viennent ces chiffres" texte="Les mêmes que dans Mon achat">
        <p className="mf-p">{m.nuit?.releve ? `Prix à ${nom} : ${m.nuit.source}, relevé de ${m.nuit.date}.` : m.nuit ? `Prix à ${nom} : un repère de ${m.nuit.date}, adapté à la taille du logement.` : `Aucun prix relevé à ${nom}.`} « Prix indicatif » veut dire repère, non relevé sur place, « env. » veut dire nombre de nuits estimé d’après les villes relevées. Je retire 18,6 % pour la plateforme et {eur(m.menage)} de ménage par séjour de {m.saison.sejour.toLocaleString('fr-FR')} nuits. Prix d’achat : ventes réelles des appartements.</p>
        <small>Règles des villes vérifiées en {REGULATION_VERIFIED_AT}. Ce sont des moyennes : ton logement fera plus ou moins.</small>
      </Depliable>
      </div>
    </OutilsPage>
  )
}

/** Moyennes par ville hors de France : ouvert d'office pour un logement à l'étranger */
function Etranger({ pays, ville }: { pays: string; ville: string | null }) {
  const liste = SUPPORTED_COUNTRIES.filter(c => c.code !== 'FR'), ici = liste.some(c => c.code === pays)
  const [code, setCode] = useState<MarketBenchmark['pays']>((ici ? pays : 'PT') as MarketBenchmark['pays'])
  const [ouvert, setOuvert] = useState(ici)
  const villes = citiesByCountry(code).slice().sort((a, b) => b.adrEur * b.occupationAnnuellePct - a.adrEur * a.occupationAnnuellePct), max = Math.max(1, ...villes.map(v => v.adrEur * v.occupationAnnuellePct))
  return (
    <section className="mf-c" id="etranger">
      <button type="button" className="mf-li" style={{ padding: 0 }} aria-expanded={ouvert} onClick={() => setOuvert(v => !v)}><span className="mf-x"><h2>Ailleurs qu’en France</h2><small>Prix moyens de 2024, ville par ville</small></span><CaretRight size={18} style={{ transition: 'transform .25s', transform: ouvert ? 'rotate(90deg)' : undefined }} /></button>
      {ouvert && <>
        <div className="fm-p">{liste.map(c => <button key={c.code} type="button" className={c.code === code ? 'on' : ''} aria-pressed={c.code === code} onClick={() => setCode(c.code)}>{c.label}</button>)}</div>
        <div className="ot-2">{villes.map(v => { const an = v.adrEur * v.occupationAnnuellePct / 100 * 365; return <div key={v.ville} className="mf-li" style={{ flexWrap: 'wrap' }}><span className="mf-x">{v.ville}{v.ville === ville ? ', chez toi' : ''}<small>{eur(v.adrEur)} la nuit, {Math.round(v.occupationAnnuellePct * 3.65)} nuits</small></span><b>{cent(an)}</b><span className="mf-br" style={{ width: '100%', height: 7 }} aria-hidden="true"><i style={{ width: `${v.adrEur * v.occupationAnnuellePct / max * 100}%` }} /></span></div> })}</div>
        {COUNTRY_NOTES[code] && <p className="mf-p">{COUNTRY_NOTES[code]}</p>}
        <small>Payé par les voyageurs en un an, tous logements confondus. Offices de tourisme et instituts nationaux, 2024.</small>
      </>}
    </section>
  )
}
