'use client'

// Rentabilité et fiscalité (25/12/2026) : ce qu'il reste après impôt, micro ou
// réel, et ce qui change si le prix ou les nuits bougent. Rien n'est enregistré,
// sauf la tranche d'impôt, dans le navigateur, partagée avec Mes finances.
import { useEffect, useState } from 'react'
import { ArrowCounterClockwise, CalendarCheck, Star, Tag } from '@phosphor-icons/react/dist/ssr'
import { Interrupteur, Ligne, Pastilles } from '@/components/mf/form'
import type { Bien, Situation } from '@/lib/investor/calcul'
import type { BienEtMarche } from '@/lib/investor/charger'
import { AMORT, apresImpot, TRANCHES } from '@/lib/investor/impot'
import { cent, eur, signe, villeSeule } from '@/lib/investor/formats'
import { Bloc, Hero } from '../MonAchat'
import { Cadre, useBien } from '../Cadre'

const CLE = 'jm-tranche-impot'
const pc = (n: number) => `${n.toFixed(1).replace('.', ',')}\u00a0%`

export default function ApresImpot({ situation, biens, indisponible }: { situation: Situation | null; biens: BienEtMarche[]; indisponible: boolean }) {
  const { x, choix, fenetre, ajouter, corriger } = useBien(biens)
  const [tranche, setTranche] = useState(11), [classe, setClasse] = useState(false)
  const [essai, setEssai] = useState<{ id: string; prix: string; nuits: string }>({ id: '', prix: '', nuits: '' })
  useEffect(() => { try { const t = Number(window.localStorage.getItem(CLE)); if (window.localStorage.getItem(CLE) !== null && (TRANCHES as readonly number[]).includes(t)) setTranche(t) } catch {} }, [])
  const garder = (t: number) => { setTranche(t); try { window.localStorage.setItem(CLE, String(t)) } catch {} }
  if (!x) return <Cadre indisponible={indisponible}><div className="iv-g">
    <Hero titre={<>Et <em>après impôt</em> ?</>} texte="Ajoute un bien : je compare les deux façons de déclarer et je te dis ce qu’il resterait vraiment." bouton="Étudier un bien" onClick={ajouter} />
    <Bloc t="Ce que tu sauras"><div style={{ marginTop: 8 }}>{[['Micro ou réel', 'Le régime où tu paies le moins'], ['Le vrai rendement', 'Avant et après les frais'], ['Et si tu négocies ?', 'Change le prix, tout se recalcule']].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}<small>{l[1]}</small></span></div>)}</div></Bloc>
  </div>{fenetre}</Cadre>

  const e = essai.id === x.bien.id ? essai : { id: x.bien.id, prix: '', nuits: '' }, m = x.marche
  const b: Bien = { ...x.bien, prix: Number(e.prix) > 0 ? Number(e.prix) : x.bien.prix, nuits_an: Number(e.nuits) > 0 ? Math.min(365, Number(e.nuits)) : x.bien.nuits_an }
  const o = { tranche, classe }, a = apresImpot(b, situation, m, o), avant = apresImpot(x.bien, situation, m, o)
  const change = !!(e.prix || e.nuits), chiffre = (t: string) => t.replace(/\D/g, '').slice(0, 8)
  if (!a || !avant) return <Cadre indisponible={indisponible}>{choix}<div className="iv-g"><Hero titre={<>Combien la nuit à <em>{villeSeule(b.ville)}</em> ?</>} texte="Je n’ai pas de relevé fiable pour cette commune. Il me faut un prix par nuit pour calculer l’impôt." bouton="Indiquer un prix par nuit" onClick={corriger} /></div>{fenetre}</Cadre>
  const ecart = a.reste - avant.reste
  const regimes = [['micro', 'Micro-BIC', `Abattement de ${a.abattement * 100} % sur les loyers, aucune charge à prouver`, a.micro], ['reel', 'Régime réel', 'Frais, intérêts et une part du logement déduits, avec un comptable en pratique', a.reel]] as const
  return <Cadre indisponible={indisponible}>
    {choix}
    <div className="iv-g">
      <Hero titre={a.reste >= 0 ? <>Il te resterait <em>{eur(a.reste)}</em> par mois</> : <>Il te manquerait <em>{eur(-a.reste)}</em> par mois</>}
        texte={`${b.nom}, après impôt, une année moyenne.${b.charges === null ? ' Ses charges ne sont pas encore comptées.' : ''} Pendant ce temps, tes mensualités remboursent ${eur(a.capitalMois)} de ton prêt chaque mois.`}
        bouton={b.charges === null ? 'Ajouter ses charges' : undefined} onClick={corriger}>
        <div className="iv-hs"><div><small>Avant impôt</small><b>{signe(a.r.reste)}</b></div><div><small>Impôt par mois</small><b>{eur(a.impotMois)}</b></div><div><small>Rendement net</small><b>{pc(a.net)}</b></div></div>
      </Hero>
      <Bloc t="Ta situation" i={1}><div className="fm" style={{ marginTop: 14 }}>
        <Pastilles label="Ta tranche d’impôt" value={tranche} onChange={t => garder(Number(t))} choix={TRANCHES.map(t => ({ v: t, t: `${t} %` }))} />
        <div className="w"><Interrupteur Icon={Star} t="Logement classé, de 1 à 5 étoiles" s={classe ? 'Abattement de 50 %, jusqu’à 83\u00a0600\u00a0€ de loyers' : 'Abattement de 30 %, jusqu’à 15\u00a0000\u00a0€ de loyers'} on={classe} onChange={setClasse} /></div>
      </div><p className="iv-p">Ta tranche est écrite sur ton avis d’impôt. S’y ajoutent {a.cotisations ? 'des cotisations sociales, estimées à 32 %, car tes loyers dépassent 23 000 €' : '18,6 % de prélèvements sociaux'}.</p></Bloc>
      <Bloc t="Micro ou réel ?" i={2}><h2 className="iv-t">{!a.micro.possible ? 'Tes loyers dépassent le plafond du micro' : a.micro.impot === a.reel.impot ? 'Les deux se valent' : `Le ${a.choix === 'micro' ? 'micro-BIC' : 'régime réel'} te coûterait ${eur(Math.abs(a.micro.impot - a.reel.impot))} de moins par an`}</h2>
        <div style={{ marginTop: 8 }}>{regimes.map(([k, t, d, g]) => <div key={k} className="iv-r"><span><strong style={{ fontWeight: a.choix === k ? 600 : 400 }}>{t}</strong><small>{g.possible ? `${d}. Imposé sur ${eur(g.base)}` : `Au-dessus de ${eur(a.plafondMicro)} de loyers deux années de suite, il n’est plus possible`}</small></span><b className="m">{g.possible ? `${eur(g.impot)} par an` : ''}</b></div>)}</div>
        {a.choix === 'reel' && a.micro.possible && a.micro.impot - a.reel.impot < 600 && <p className="iv-p">L’écart est faible : un comptable peut coûter plus que ce que tu gagnes.</p>}
      </Bloc>
      <Bloc t="Et si…" i={3}><div className="fm" style={{ marginTop: 14 }}>
        <Ligne Icon={Tag} label="Tu l’achetais à" unite="€"><input inputMode="numeric" autoComplete="off" value={e.prix} placeholder={String(x.bien.prix)} onChange={z => setEssai({ ...e, prix: chiffre(z.target.value) })} /></Ligne>
        <Ligne Icon={CalendarCheck} label="Tu louais" unite="nuits"><input inputMode="numeric" autoComplete="off" value={e.nuits} placeholder={String(avant.r.nuits)} onChange={z => setEssai({ ...e, nuits: chiffre(z.target.value).slice(0, 3) })} /></Ligne>
      </div>
        <div className="iv-s"><span>{change ? 'Par rapport à aujourd’hui' : 'Change un chiffre pour voir la différence'}</span>{change ? <b>{signe(ecart)} par mois</b> : <b>{signe(a.reste)} par mois</b>}<small>{change ? `Il ${a.reste >= 0 ? 'te resterait' : 'te manquerait'} ${eur(Math.abs(a.reste))} après impôt.` : 'Après impôt, avec les chiffres de ton bien.'}</small></div>
        {change && <button type="button" className="mf-lk" style={{ marginTop: 8 }} onClick={() => setEssai({ id: '', prix: '', nuits: '' })}><ArrowCounterClockwise size={15} /> Revenir à mon bien</button>}
      </Bloc>
      <Bloc t="Au régime réel, une première année" i={4}><div style={{ marginTop: 6 }}>{[['Loyers encaissés', cent(a.r.an)], ['Commission, ménage et charges', `-\u00a0${eur(a.detail.exploitation)}`], ['Intérêts et assurance du prêt', `-\u00a0${eur(a.detail.interets)}`], ['Usure du logement et des meubles', `-\u00a0${eur(a.detail.amortissement)}`]].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}</span><b className="m">{l[1]}</b></div>)}<div className="iv-r t"><span><strong>Imposé sur</strong></span><b className="m">{eur(a.reel.base)}</b></div></div></Bloc>
      <Bloc t="Ce que rapporte l’achat" i={5}><div style={{ marginTop: 6 }}>
        <div className="iv-r"><span>Rendement brut<small>Loyers d’une année, sur le coût complet de {eur(a.f.total)}</small></span><b className="m">{pc(a.brut)}</b></div>
        <div className="iv-r"><span>Rendement net<small>Une fois commission, ménage et charges payés, avant prêt et impôt</small></span><b className="m">{pc(a.net)}</b></div>
        <div className="iv-r"><span>Prêt remboursé la première année<small>Cette part devient ton patrimoine</small></span><b className="m">{eur(a.capitalMois * 12)}</b></div>
      </div></Bloc>
      <section className="hh-c s4"><p className="iv-n" style={{ margin: 0 }}><strong>À partir de 2027, l’usure du logement serait limitée</strong> à {String(AMORT.taux * 100).replace('.', ',')} % et {eur(AMORT.plafond)} par an pour un meublé de tourisme au réel. Le calcul en tient déjà compte, mais la loi votée le 18 décembre 2026 attend encore l’avis du Conseil constitutionnel.</p>
        <p className="iv-p">Je compte le terrain pour 20 % du prix et j’étale travaux et meubles sur 10 ans. Non comptés : le comptable, la CFE, les frais d’achat et l’impôt à la revente. Fais confirmer ces chiffres par un expert-comptable.</p></section>
    </div>
    {fenetre}
  </Cadre>
}
