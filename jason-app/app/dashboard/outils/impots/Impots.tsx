'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Star } from '@phosphor-icons/react/dist/ssr'
import { Grand, Interrupteur, Pastilles } from '@/components/mf/form'
import { FISCAL_PARAMS_2026 as P } from '@/lib/lcd/fiscal-params'
import { comparerStatuts, etatTva, LIMITE_CLASSE, LIMITE_NON_CLASSE, marches, simulerImpot } from '@/lib/lcd/outils'
import { useTranche } from '../../finances/revenus/petits'
import Depliable from '../../finances/fiscalite/Depliable'
import { ecrire, eur, lire, OutilsPage, pc } from '../_ui/ui'

const APRES: Record<number, string> = {
  [LIMITE_NON_CLASSE]: 'un logement non classé dépasse la limite du micro',
  23000: 'l’Urssaf demande des cotisations, environ 32 %, à la place des 18,6 %',
  [LIMITE_CLASSE]: 'même classé, tu dépasses la limite du micro',
}
const ETAPES: Record<number, string> = { [LIMITE_NON_CLASSE]: 'Limite non classé', 23000: 'Urssaf', [LIMITE_CLASSE]: 'Fin du micro' }

export default function Impots({ connu, portugal, classe: classeConnu }: { connu: { ca: number; classe: boolean; base: number; micro: boolean; annee: number } | null; portugal: boolean; classe: boolean }) {
  const [tmi, setTmi] = useTranche()
  const [v, setV] = useState(ecrire(connu?.ca ?? 12000))
  const [classe, setClasse] = useState(connu?.classe ?? classeConnu)
  const [benef, setBenef] = useState('')
  const ca = lire(v), exact = !!connu && ca === connu.ca && classe === connu.classe
  const r = simulerImpot({ ca, classe, tmi, base: exact ? connu.base : null })
  const reel = exact && !connu.micro
  const m = marches(ca, classe), gain = simulerImpot({ ca, classe: false, tmi }).total - simulerImpot({ ca, classe: true, tmi }).total
  const b = benef ? lire(benef) : Math.round(ca * 0.7), st = comparerStatuts(b, tmi), tva = etatTva(ca, true)
  const garde = ca > 0 ? Math.round(100 - r.total / ca * 100) : 0

  return (
    <OutilsPage>
      {portugal && <p className="mf-c mf-soft" style={{ display: 'block' }}>Tes logements sont au Portugal : ton estimation est dans <Link prefetch={false} href="/dashboard/finances/fiscalite" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Mes finances</Link>. Le calcul ci-dessous suit les règles françaises.</p>}
      <div className="mf-g21 ot-rv">
        <section className="mf-c mf-hero">
          <div>
            <div className="mf-lab">Garde de côté pour tes impôts</div>
            <div className="mf-xl" aria-live="polite">{eur(r.total)}</div>
            <p style={{ fontSize: 16 }}>{ca <= 0 ? 'Écris ce que tes voyageurs te paient en un an.' : <>Environ, sur {eur(ca)} de locations. Sur 100 € payés, il t’en reste {garde} avant tes dépenses.</>}{r.depasse && !reel ? ' Tu dépasses la limite du micro : une année, rien ne change ; deux de suite, tu passes au réel.' : ''}</p>
          </div>
          <div>
            <div className="mf-re"><span>Tu es imposé sur</span><b>{eur(r.base)}</b></div>
            <div className="mf-re"><span>Impôt, à {pc(tmi * 100)}</span><b>{eur(r.impot)}</b></div>
            <div className="mf-re"><span>{r.urssaf ? 'Cotisations sociales, environ 32 %' : 'Prélèvements sociaux, 18,6 %'}</span><b>{eur(r.social)}</b></div>
          </div>
        </section>
        <section className="mf-c">
          <div className="fm">
            <Grand label="Payé par tes voyageurs en un an" value={null} onChange={() => {}} texte={{ value: v, onChange: setV }} xl large note={connu ? `Tes séjours de ${connu.annee}, déjà réservés compris : ${eur(connu.ca)}. Change-le pour essayer.` : 'Un exemple. Écris ton montant.'} />
            <Interrupteur Icon={Star} t="Logement classé" s="De 1 à 5 étoiles, ou chambre d’hôtes" on={classe} onChange={setClasse} />
            <Pastilles label="Ta tranche, écrite sur ton avis d’impôt" value={tmi} onChange={setTmi} choix={[0, 0.11, 0.3, 0.41, 0.45].map(x => ({ v: x, t: `${Math.round(x * 100)} %` }))} />
          </div>
          {connu && ca !== connu.ca && <button type="button" className="mf-lk" onClick={() => { setV(ecrire(connu.ca)); setClasse(connu.classe) }}>Revenir à mes vrais chiffres</button>}
        </section>
      </div>

      <div className="mf-g21">
        <section className="mf-c">
          <h2>{m.encore !== null ? `Encore ${eur(m.encore)} avant la marche suivante` : 'Tu es sur la dernière marche'}</h2>
          <p className="mf-p ot-p">{m.prochain ? <>À <b>{eur(m.prochain)}</b>, {APRES[m.prochain]}.</> : 'Si ça dure deux années de suite, tu quittes le micro pour le réel.'} Touche une marche pour voir.</p>
          <div className="ot-esc">{m.seuils.map((s, i) => <button key={s} type="button" className={i === m.rang ? 'on' : i < m.rang ? 'pa' : ''} style={{ height: `${46 + i * (54 / (m.seuils.length - 1))}%` }} aria-label={`Essayer ${eur(i ? s * 1.1 : 10000)}`} onClick={() => setV(ecrire(i ? Math.round(s * 1.1 / 100) * 100 : 10000))}><span><b>{i ? eur(s) : 'Départ'}</b><small style={{ display: 'block', color: 'inherit', opacity: .8, marginTop: 4 }}>{ETAPES[s] ?? 'Micro, 18,6 %'}</small></span></button>)}</div>
        </section>
        <section className="mf-c mf-soft">
          <h2>{classe ? 'Ton classement te fait gagner' : 'Faire classer ton logement'}</h2>
          <div className="mf-wr" style={{ alignItems: 'baseline' }}><span className="mf-big">{eur(Math.max(0, gain))}</span><small>d’impôts en moins par an</small></div>
          <p className="mf-p">Classé, la moitié de tes revenus n’est pas imposée, au lieu de 30 %. Et la limite du micro passe de 15 000 à 83 600 €. Le classement dure 5 ans.</p>
          <a className="mf-lk" href="https://www.classement.atout-france.fr" target="_blank" rel="noopener noreferrer">Voir la démarche officielle<ArrowRight size={15} /></a>
        </section>
      </div>

      <div className="ot-pl">
      <Depliable ancre="reel" titre="Micro ou réel ?" texte="Le montant de dépenses à partir duquel le réel devient intéressant">
        <p className="mf-p ot-p">Au micro, {classe ? '50' : '30'} % de tes revenus ne sont pas imposés, sans rien prouver : <b>{eur(ca * r.abattement)}</b> pour {eur(ca)}. Le réel devient intéressant quand tes vraies dépenses et l’amortissement du logement dépassent ce montant. Il demande une vraie comptabilité.</p>
        <Link href="/dashboard/finances/fiscalite" prefetch={false} className="mf-lk">Comparer avec mes dépenses<ArrowRight size={15} /></Link>
      </Depliable>
      <Depliable ancre="tva" titre="Et la TVA ?" texte="Seulement si tu proposes des services d’hôtel">
        <p className="mf-p ot-p"><b>Sans services d’hôtel, ta location est exonérée</b>, quel que soit le montant. Tu entres dans la TVA seulement si tu proposes au moins trois de ces quatre services : petit-déjeuner, ménage pendant le séjour, linge de maison, accueil des voyageurs.</p>
        <p className="mf-p ot-p">Avec ces services, à {eur(ca)} : <b>{tva === 'franchise' ? `rien à facturer, tu es sous ${eur(P.tva.seuilFranchise)}.` : tva === 'tolerance' ? `rien à facturer cette année, mais tu dépasses ${eur(P.tva.seuilFranchise)} : la TVA commence l’an prochain.` : `10 % de TVA à facturer, dès le jour où tu dépasses ${eur(P.tva.seuilTolerance)}.`}</b></p>
        <small>Pour une conciergerie ou d’autres services vendus à part, la limite est de 37 500 €. Article 261 D, 4° du CGI, seuils 2026.</small>
      </Depliable>
      <Depliable ancre="statut" titre="En faire ton métier" texte="Entreprise individuelle ou société : ce qu’il te reste dans les deux cas">
        <div className="fm"><Grand label="Ton bénéfice de l’année, avant impôt" value={null} onChange={() => {}} texte={{ value: benef || ecrire(b), onChange: setBenef }} large note={benef ? undefined : 'Un exemple : 70 % de tes revenus. Écris le tien.'} /></div>
        <div className="mf-duo">
          <div className={st.ei.net >= st.societe.net ? 'on' : ''}><span className="mf-lab">Entreprise individuelle</span><b>{eur(st.ei.net)}</b><small>Cotisations {eur(st.ei.cotisations)}, impôt {eur(st.ei.impot)}. Tu cotises pour ta santé et ta retraite.</small></div>
          <div className={st.societe.net > st.ei.net ? 'on' : ''}><span className="mf-lab">Société (SASU), en dividendes</span><b>{eur(st.societe.net)}</b><small>Impôt de la société {eur(st.societe.is)}, puis {eur(st.societe.dividendes)} sur les dividendes. Aucune retraite, aucune couverture santé par ce biais.</small></div>
        </div>
        <small>Modèle simplifié, sans salaire ni frais de comptable. Fais vérifier ton choix par un expert-comptable avant de créer quoi que ce soit.</small>
      </Depliable>
      <Depliable ancre="sources" titre="D’où vient ce calcul" texte="Les règles 2026 et leurs sources officielles">
        <p className="mf-p">{reel ? 'Tu es au réel : ta base vient de tes vraies dépenses, notées dans Mes finances.' : exact ? `Ta base vient de tes séjours, logement par logement, avec 30 ou 50 % non imposés selon le classement.` : `${eur(ca)} de revenus, ${classe ? 50 : 30} % non imposés (305 € au moins), puis ta tranche et ${r.urssaf ? 'des cotisations estimées à 32 %' : '18,6 % de prélèvements sociaux'}.`} C’est une estimation : ton impôt dépend de tout ton foyer.</p>
        <p className="mf-note">Sources : prélèvements sociaux sur la location meublée (<a href="https://www.impots.gouv.fr/particulier/questions/je-donne-un-bien-en-location-dois-je-payer-des-prelevements-sociaux" target="_blank" rel="noopener noreferrer">impots.gouv.fr</a>), cotisations au-dessus de 23 000 € et minimum de 305 € (<a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F32744" target="_blank" rel="noopener noreferrer">service-public</a>), deux années de dépassement avant de quitter le micro (<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F23267" target="_blank" rel="noopener noreferrer">service-public</a>).</p>
      </Depliable>
      </div>
    </OutilsPage>
  )
}
