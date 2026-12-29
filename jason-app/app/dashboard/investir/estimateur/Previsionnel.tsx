'use client'

// Estimer un bien et sortir son prévisionnel PDF (25/12/2026).
import { useState } from 'react'
import { ArrowRight, DownloadSimple, PencilSimple, PiggyBank, Plus, UserCircle } from '@phosphor-icons/react/dist/ssr'
import { Erreur, Interrupteur, Ligne } from '@/components/mf/form'
import { financer, revenus, type Situation } from '@/lib/investor/calcul'
import type { BienEtMarche } from '@/lib/investor/charger'
import { cent, eur, signe, villeSeule } from '@/lib/investor/formats'
import { Bloc, Hero } from '../MonAchat'
import { Cadre, useBien } from '../Cadre'

export default function Previsionnel({ situation, biens, indisponible }: { situation: Situation | null; biens: BienEtMarche[]; indisponible: boolean }) {
  const { x, choix, fenetre, ajouter, corriger } = useBien(biens)
  const [porteur, setPorteur] = useState(''), [fin, setFin] = useState(!!situation), [err, setErr] = useState<string | null>(null), [attente, setAttente] = useState(false)
  if (!x) return <Cadre indisponible={indisponible}><div className="iv-g">
    <Hero titre={<>Combien peut rapporter <em>ce bien</em> ?</>} texte="Recopie l’annonce : tu vois ce qu’il peut rapporter, puis tu télécharges un prévisionnel pour ta banque." bouton="Estimer un bien" onClick={ajouter} />
    <Bloc t="Dans le PDF"><div style={{ marginTop: 8 }}>{[['Le coût complet', 'Prix, frais d’achat, travaux et prêt'], ['Les loyers et les frais', 'Mois par mois, année prudente ou bonne'], ['Le plan B', 'Ce que donne une location à l’année']].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}<small>{l[1]}</small></span></div>)}</div></Bloc>
  </div>{fenetre}</Cadre>

  // Sans situation affichée, le prévisionnel suppose tout emprunté, même si le bien vient du site
  const { marche: m } = x, s = fin ? situation : null, b = s ? x.bien : { ...x.bien, pret: null }, r = revenus(b, s, m), f = financer(b, s, m)
  const telecharger = async () => {
    setErr(null); setAttente(true)
    try {
      const { construirePdf, nomPdf } = await import('@/lib/investor/pdf')
      const doc = construirePdf(b, situation, m, { porteur: porteur.trim(), financement: fin && !!situation })
      if (doc) doc.save(nomPdf(b.nom)); else setErr('Il manque un prix par nuit.')
    } catch { setErr('Le PDF n’a pas pu être créé. Réessaie dans un instant.') }
    setAttente(false)
  }
  const manque = [b.charges === null && 'les charges du logement', !b.surface && 'la surface', !b.dpe && 'le DPE'].filter(Boolean) as string[]
  return <Cadre indisponible={indisponible}>
    {choix}
    <div className="iv-g">
      {r ? <Hero titre={<>Autour de <em>{cent(r.an)}</em> par an</>} texte={`${b.nom}, à ${villeSeule(b.ville)}, loué ${r.nuits} nuits à ${eur(r.prix)}. ${m?.nuit && !b.prix_nuit && !m.nuit.releve ? `Le prix par nuit est un repère de ${m.nuit.date} : vérifie-le sur quelques annonces avant d’aller voir la banque.` : 'C’est une année moyenne, avant les frais.'}`}>
        <div className="iv-hs"><div><small>Coût complet</small><b>{eur(f.total)}</b></div><div><small>Prêt par mois</small><b>{eur(r.mensualite)}</b></div><div><small>Reste par mois</small><b>{signe(r.reste)}</b></div></div>
      </Hero> : <Hero titre={<>Combien la nuit à <em>{villeSeule(b.ville)}</em> ?</>} texte="Je n’ai pas de relevé fiable pour cette commune. Regarde cinq annonces proches de ce bien et note leur prix du milieu." bouton="Indiquer un prix par nuit" onClick={corriger} />}
      <Bloc t="Ton prévisionnel pour la banque" i={1}>
        <div className="fm" style={{ marginTop: 14 }}>
          <Ligne Icon={UserCircle} label="Nom à écrire dessus" large><input value={porteur} maxLength={60} autoComplete="name" placeholder="Facultatif, pas enregistré" onChange={e => setPorteur(e.target.value)} /></Ligne>
          {situation && <div className="w"><Interrupteur Icon={PiggyBank} t="Montrer mon apport" s={fin ? `${eur(f.apport)} d’apport, ${eur(f.pret)} de prêt` : 'Le prêt couvre tout le projet'} on={fin} onChange={setFin} /></div>}
        </div>
        {manque.length > 0 && <p className="iv-p">À compléter pour un PDF plus solide : {manque.join(', ')}.</p>}
        {err && <Erreur>{err}</Erreur>}
        <div className="fm-b"><button type="button" className="mf-cta" disabled={!r || attente} onClick={telecharger}><DownloadSimple size={17} weight="bold" /> {attente ? 'Préparation…' : 'Télécharger le PDF'}</button><button type="button" className="mf-lk" onClick={corriger}><PencilSimple size={15} /> Corriger le bien</button></div>
        <p className="iv-p">Tes revenus, tes crédits et ton épargne n’y sont jamais écrits.</p>
      </Bloc>
      {r && <Bloc t="Ce que lira la banque" i={2}><div style={{ marginTop: 6 }}>{[['Loyers par mois, année moyenne', eur(r.loyers)], ['Commission, ménage et charges', `-\u00a0${eur(r.commission + r.menage + r.charges)}`], ['Mensualité du prêt', `-\u00a0${eur(r.mensualite)}`]].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}</span><b className="m">{l[1]}</b></div>)}<div className="iv-r t"><span><strong>{r.reste >= 0 ? 'Il reste' : 'Il manque'}</strong></span><b className="m">{signe(r.reste)}</b></div></div></Bloc>}
      {r && <Bloc t="Ce qui la rassure, ou pas" i={3}><div style={{ marginTop: 6 }}>
        <div className="iv-r"><span>Nuits pour tout payer<small>Tu en louerais {r.nuits} par an</small></span><b className="m">{r.seuil === null || r.seuil > 365 ? 'Plus de 365' : r.seuil}</b></div>
        <div className="iv-r"><span>Loué à l’année<small>{f.lld ? `Loyer de ${eur(f.lld)}, prêt et charges payés` : 'Indique sa surface pour l’estimer'}</small></span><b className="m">{f.resteLld === null ? '' : signe(f.resteLld)}</b></div>
        <div className="iv-r"><span>Année prudente<small>{b.nuits_an ? 'Tu as fixé toi-même tes nuits' : `${revenus(b, s, m, 'prudent')!.nuits} nuits louées`}</small></span><b className="m">{b.nuits_an ? '' : signe(revenus(b, s, m, 'prudent')!.reste)}</b></div>
      </div></Bloc>}
    </div>
    <button type="button" className="mf-lk" style={{ padding: '2px 4px' }} onClick={ajouter}><Plus size={15} weight="bold" /> Estimer un autre bien <ArrowRight size={14} /></button>
    {fenetre}
  </Cadre>
}
