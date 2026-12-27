import Link from 'next/link'
import GuideTeaser from '../_ui/GuideTeaser'
import { ArrowRight, Camera, CaretRight, Check, House, Paperclip } from '@phosphor-icons/react/dist/ssr'
import type { FinanceData } from '@/lib/finances/load'
import { inScope, CANAL_LABEL } from '@/lib/finances/engine'
import {
  estimerFR, estimerPT, paysDesRecettes, FISCAL_CAT_LABEL, ABATTEMENT, PLAFOND_MICRO, PLAFOND_NON_CLASSE, SEUIL_LMP, PRELEVEMENTS_SOCIAUX,
  type FiscalFR, type FiscalPT,
} from '@/lib/finances/fiscal'
import ScopeChip from '@/components/logements/ScopeChip'
import FiscalGuide from '@/components/finances/FiscalGuide'
import { MfPage, Tete } from '@/components/mf/mf'
import { eur } from '../_ui/ui'
import CompteNeuf from '../_ui/CompteNeuf'
import ImpotHero, { MicroOuReel, type Calcul } from './ImpotHero'
import TaxeSejour, { type TaxeLogement } from './TaxeSejour'
import Dossier from './Dossier'
import { argentDe, baseImposee, ficheDe, honoraires, microApplicable, prochaineLimite, sansFacture, taxeAReverser } from '@/lib/finances/reste'
import Depliable from './Depliable'
import Encart from '@/components/partenaires/Encart'
import { CONSEILS } from '@/lib/ecosysteme/besoins'
import FactureElectronique from './FactureElectronique'
import type { TvaStatus } from '@/lib/finances/einvoicing'

const HREF = '/dashboard/finances/fiscalite'

export default function FiscaliteContent({ data, searchParams, einvoicing }: {
  data: FinanceData
  searchParams: { annee?: string }
  einvoicing: { guessedTva: TvaStatus; hasMention: boolean }
}) {
  const current = Number(data.today.slice(0, 4))
  const year = searchParams.annee === String(current - 1) ? current - 1 : current
  const input = { lines: data.allLines, charges: data.allCharges, logements: data.logements, year, today: data.today }
  const pays = paysDesRecettes(data.allLines, data.logements, year)
  const fr = pays.includes('FR') ? estimerFR(input) : null
  const pt = pays.includes('PT') ? estimerPT(input) : null
  const queDuPortugal = data.logements.length > 0 && data.logements.every(l => l.pays === 'PT')

  // Part du logement choisi dans les recettes de l'année
  const part = data.scope.logement
    ? data.allLines.filter(l => !l.horsRevenus && l.aDeclarer && l.date.startsWith(String(year)) && inScope(l, data.scope)).reduce((s, l) => s + l.brut, 0)
    : null
  const totalFoyer = (fr?.recettesAnnee ?? 0) + (pt?.recettesAnnee ?? 0)

  // Facture électronique (05/10/2026) : réforme française, pas pour un hôte
  // qui n'a que des logements au Portugal.
  const facture = (fr || data.logements.some(l => l.pays !== 'PT')) && (
    <Depliable ancre="facture-electronique" titre="Facture électronique : ta situation" texte="3 questions, et tu sais si tu es concerné.">
      <FactureElectronique today={data.today} guessedTva={einvoicing.guessedTva} hasMention={einvoicing.hasMention} hasChambresHotes={data.logements.some(l => l.typeLogement === 'chambres-hotes')} />
    </Depliable>
  )
  const guide = queDuPortugal || (pt && !fr) ? <GuideTeaser country="PT" /> : <>{pt && <GuideTeaser country="PT" />}<GuideTeaser country="FR" /></>
  const note = <p className="mf-note">Un repère pour mettre de côté, pas un conseil fiscal : ton impôt dépend de tout ton foyer. Fais valider ton choix par un comptable ou par le service des impôts des entreprises.</p>

  if (data.allLines.length === 0 && data.allCharges.length === 0) {
    return <CompteNeuf logement={data.logement} nom={data.scope.logement?.nom ?? data.choices[0]?.nom ?? null} today={data.today} titre="Tes impôts, ton dossier et tes limites seront ici">{facture}{guide}</CompteNeuf>
  }

  const annees = (
    <nav className="mf-seg" aria-label="Année">
      {[current, current - 1].map(y => <Link key={y} prefetch={false} scroll={false} href={y === current ? HREF : `${HREF}?annee=${y}`} className={y === year ? 'on' : ''}>{y}</Link>)}
    </nav>
  )
  const chip = data.choices.length > 1 ? <ScopeChip choices={data.choices.map(c => ({ id: c.id, nom: c.nom }))} activeId={data.activeId} onGreen /> : null
  const avecFR = !!fr && fr.recettesAnnee > 0

  const microAnnee = microApplicable(data.allLines, data.logements, year)
  // Le micro ne s'applique plus cette année : la déclaration se fait au réel
  const auReel = avecFR && !microAnnee
  const calcul: Calcul | null = fr && avecFR ? {
    year, ps: PRELEVEMENTS_SOCIAUX, recettes: fr.recettesAnnee, aVenir: fr.recettesAnnee - fr.recettesAjour,
    micro: fr.microEligible, microAnnee, base: baseImposee(fr, microAnnee), baseMicro: fr.baseMicro, baseReel: fr.baseReel,
    abattement: (Object.keys(fr.parCat) as Array<keyof typeof fr.parCat>).filter(c => fr.parCat[c] > 0).map(c => `${Math.round(ABATTEMENT[c] * 100)} % en ${FISCAL_CAT_LABEL[c].toLowerCase()}`).join(', '),
    commissions: fr.commissions, charges: fr.charges, amortissements: fr.amortissements, amortissementsSaisis: fr.amortissementsSaisis,
    titre: VERDICTS[fr.verdict].titre, texte: VERDICTS[fr.verdict].texte(fr),
  } : null

  // Dossier de l'année : le logement affiché, ou tous ceux de l'hôte
  const geres = data.logements.filter(l => l.gere)
  const aMoi = (x: { logementId: string | null; logementNom: string }) => !!data.logement?.gere || !ficheDe(x, data.logements)?.gere
  const lignes = data.lines.filter(l => aMoi(l) && !l.horsRevenus && l.date.startsWith(String(year)) && l.date <= data.today)
  const depenses = data.charges.filter(c => aMoi(c) && c.date.startsWith(String(year)) && c.date <= data.today)
  const arg = argentDe(lignes, depenses, `${year}-01-01`, `${year}-12-31`, data.today)
  const sans = depenses.filter(sansFacture).length
  const factures = new Set(depenses.map(c => c.facture).filter(Boolean)).size
  const hono = honoraires(data.lines, data.logements, `${year}-01-01`, `${year}-12-31`, data.today)
  const recuGeres = argentDe(data.lines.filter(l => ficheDe(l, data.logements)?.gere), [], `${year}-01-01`, `${year}-12-31`, data.today).recu

  // Taxe de séjour : logements en France, séjours en direct
  const taxes: TaxeLogement[] = (data.scope.logement ? (data.logement ? [data.logement] : []) : data.logements)
    .filter(l => (l.pays ?? 'FR').toUpperCase() === 'FR')
    .map(l => {
      const r = data.reglages.logements[l.id], t = taxeAReverser(data.allLines, l, data.reglages, data.today)
      return { id: l.id, nom: l.nom, classe: !!l.classementEtoiles, taxe: r?.taxe ?? null, mode: r?.taxeMode ?? 'euro', date: r?.taxeDate ?? null, sejours: t.sejours, total: t.total }
    })
  const taxesVues = taxes.length > 1 ? taxes.filter(t => t.sejours.length > 0 || t.date) : taxes
  const limite = fr && prochaineLimite(fr)

  return (
    <MfPage>
      {calcul && <ImpotHero annees={annees} chip={chip} c={calcul} />}
      {pt && pt.recettesAnnee > 0 && <Portugal pt={pt} annees={avecFR ? null : annees} chip={avecFR ? null : chip} />}
      {!avecFR && !(pt && pt.recettesAnnee > 0) && (
        <section className="mf-c mf-hero">
          <div className="mf-ti">{annees}{chip}</div>
          <h1>Rien à déclarer en {year} pour l&apos;instant</h1>
          <p style={{ maxWidth: '60ch' }}>{geres.length > 0 && recuGeres > 0 ? 'Les recettes de tes propriétaires ne sont pas les tiennes : c’est à eux de les déclarer.' : 'Dès que tes séjours auront un montant, tu verras ici combien garder pour tes impôts.'}</p>
          {recuGeres === 0 && <Link prefetch={false} href="/dashboard/finances/revenus" className="mf-cta y" style={{ alignSelf: 'flex-start' }}>Écrire un montant</Link>}
        </section>
      )}
      {part !== null && !data.logement?.gere && totalFoyer > 0 && part < totalFoyer && (
        <p className="mf-note">Les impôts comptent tous tes logements ensemble. {data.scope.logement?.nom} représente {eur(part)} sur {eur(totalFoyer)}.</p>
      )}
      {geres.length > 0 && recuGeres > 0 && (
        <p className="mf-note">Pas compté dans tes impôts : {eur(recuGeres)} reçus pour tes propriétaires. {hono > 0 ? `Tes honoraires (${eur(hono)}) sont une autre activité, déclarée à part.` : ''}</p>
      )}

      <div className="mf-g21">
        <section className="mf-c" style={taxesVues.length > 1 ? { alignSelf: 'start' } : undefined}>
          <Tete t={`Ton dossier ${year}`}>{data.scope.logement && data.choices.length > 1 && <small>{data.scope.logement.nom}</small>}</Tete>
          {lignes.length + depenses.length === 0 ? <small>Il se remplira avec tes séjours et tes dépenses de {year}.</small> : (
            <>
              <div>
                <div className="mf-li"><span className="mf-ic"><Check size={19} /></span><span className="mf-x">Tes recettes<small>{lignes.length} ligne{lignes.length > 1 ? 's' : ''}{arg.parCanal.some(c => c.canal === 'airbnb' || c.canal === 'booking') ? `, dont ${arg.parCanal.filter(c => c.canal === 'airbnb' || c.canal === 'booking').map(c => `${eur(c.brut)} par ${CANAL_LABEL[c.canal]}`).join(' et ')}` : ''}. Compare avec le récapitulatif de la plateforme.</small></span><b>{eur(arg.recu)}</b></div>
                {arg.depenses > 0 && <div className="mf-li"><span className="mf-ic"><Check size={19} /></span><span className="mf-x">Tes dépenses<small>Classées par type</small></span><b>{eur(arg.depenses)}</b></div>}
                {arg.credit > 0 && <div className="mf-li"><span className="mf-ic"><Check size={19} /></span><span className="mf-x">Ton crédit<small>{arg.capital > 0 ? `${eur(arg.interets)} d’intérêts, ${eur(arg.capital)} de capital` : 'Sans la part de capital'}</small></span><b>{eur(arg.credit)}</b></div>}
                {factures > 0 && <div className="mf-li"><span className="mf-ic"><Paperclip size={19} /></span><span className="mf-x">{factures} facture{factures > 1 ? 's' : ''} gardée{factures > 1 ? 's' : ''}<small>{factures > 1 ? 'Rangées' : 'Rangée'} par date dans le dossier</small></span></div>}
                {sans > 0 && <Link prefetch={false} href={`/dashboard/finances/journal?periode=${year === current ? 'annee' : 'annee-1'}&filtre=sans-facture`} className="mf-li"><span className="mf-ic w"><Camera size={19} /></span><span className="mf-x">{sans} dépense{sans > 1 ? 's' : ''} sans facture<small>Utile au réel. Au micro, rien ne se déduit.</small></span><CaretRight size={15} /></Link>}
              </div>
              <Dossier annee={year} />
              <small>Un seul fichier : le résumé, toutes les lignes pour ton comptable et tes factures.</small>
            </>
          )}
        </section>
        <div className="mf-st">
          {taxesVues.length > 0 && <TaxeSejour logements={taxesVues} today={data.today} />}
          {fr && avecFR && (
            <section className="mf-c">
              <Tete t="Ta prochaine limite" />
              {limite ? <>
                <Limite label={limite.cle === 'urssaf' ? 'Cotisations sociales' : limite.cle === 'micro' ? 'Micro, tous tes logements' : 'Micro, logements non classés'} montant={limite.montant} plafond={limite.plafond} />
                <small>Encore {eur(limite.plafond - limite.montant)}. {limite.cle === 'urssaf' ? `Au-dessus, tu paies l’Urssaf à la place des 18,6 %. Le micro va jusqu’à ${eur(PLAFOND_MICRO)}.` : `Si tu la dépasses deux années de suite, tu passes au réel.${limite.cle === 'nonClasse' ? ` Classé, ton logement irait jusqu’à ${eur(PLAFOND_MICRO)}.` : ''}`}</small>
              </> : <small>Tu as dépassé toutes les limites du micro. Parles-en à un comptable.</small>}
              <Link prefetch={false} href="/dashboard/outils/impots" className="mf-lk">Et si je gagnais plus ?<ArrowRight size={15} /></Link>
            </section>
          )}
        </div>
      </div>

      {auReel && (
        <section className="mf-c">
          <Tete t="Ta déclaration au réel" />
          <small>Il te faut un bilan et une liasse fiscale. Tes chiffres sont prêts à exporter dans ton dossier.</small>
          <Encart id="indy-reel" nom={CONSEILS.indy.nom} couleur={CONSEILS.indy.couleur} href={CONSEILS.indy.href} titre="Tu préfères ne pas la remplir à la main ?" texte="Indy la prépare à partir de tes comptes. Le premier mois est offert." bouton="Essayer Indy" />
        </section>
      )}

      <Depliable ancre="comprendre" aussi="facture-electronique" titre="Comprendre" texte="Micro ou réel, les règles et leurs sources, la facture électronique, un logiciel de compta.">
        {fr && calcul && <div className="mf-g2"><MicroOuReel c={calcul} /><div className="mf-st"><France fr={fr} /></div></div>}
      {fr && (
        <div className={auReel ? 'mf-g2' : 'mf-g3'}>
          <section className="mf-c"><Tete t="Les dates à retenir" /><small>Déclaration au printemps {year + 1}, début mai au réel. CFE avant le 15 décembre, sauf sous 5 000 € de revenus. Taxe de séjour à reverser pour tes réservations en direct.</small><Link href="/dashboard/actualites#dates" className="mf-lk">Ouvrir mes dates<ArrowRight size={15} /></Link></section>
          <section className="mf-c"><Tete t="Les règles, avec leur source" /><small>Ce que tu peux déduire, ton crédit, tes travaux, ton logement classé.</small><FiscalGuide title="Lire les règles" /></section>
          {/* Partenaire Indy (30/09/2026) : lien affilié, toujours rel="sponsored" + mention visible. Au réel, l'encart du dessus le remplace. */}
          {!auReel && <section className="mf-c"><Tete t="Ta compta sans tableur" /><small>Indy suit tes revenus, reçoit tes factures électroniques et peut préparer ta déclaration au réel. Lien affilié : je touche une commission si tu t&apos;inscris, sans surcoût pour toi.</small>
            <div className="mf-wr" style={{ marginTop: 'auto', gap: '4px 18px' }}>
              <a href="https://urlr.me/FEqNfy" target="_blank" rel="sponsored noopener" className="mf-lk">Essayer Indy, 1er mois offert<ArrowRight size={15} /></a>
              <a href="https://www.indy.fr/facturation-electronique/?utm_source=1994&utm_medium=affiliate&utm_campaign=affilae&utm_content=facturation&promocode=PREMIERMOIS&ae=1994" target="_blank" rel="sponsored noopener" className="mf-lk">Factures seulement, gratuit</a>
              <a href="https://guidhote.fr/blog/indy-lmnp-location-courte-duree-avis-2026" target="_blank" rel="noopener" className="mf-lk">Mon avis</a>
            </div>
          </section>}
        </div>
      )}
      {facture}
      {guide}
      {avecFR && (
        <p className="mf-note">
        Sources : seuils micro-BIC 2026 (<a href="https://www.legifiscal.fr/actualites-fiscales/4436-nouveaux-seuils-micro-entreprises-annee-2026.html" target="_blank" rel="noopener noreferrer">LégiFiscal</a>),
        chambres d&apos;hôtes à 50 % (<a href="https://www.aurep.com/publications-et-agenda/chambres-dhotes-et-regime-micro-bic-la-ligne-est-fixee/" target="_blank" rel="noopener noreferrer">AUREP</a>),
        prélèvements sociaux de 18,6 % sur la location meublée (<a href="https://www.impots.gouv.fr/particulier/questions/je-donne-un-bien-en-location-dois-je-payer-des-prelevements-sociaux" target="_blank" rel="noopener noreferrer">impots.gouv.fr</a>),
        deux années de suite au-dessus de la limite avant de quitter le micro (<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F23267" target="_blank" rel="noopener noreferrer">service-public</a>),
        cotisations au-dessus de 23 000 € et rien à payer sous 305 € (<a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F32744" target="_blank" rel="noopener noreferrer">service-public</a>),
        taxe de séjour (<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F31635" target="_blank" rel="noopener noreferrer">service-public</a>),
        pièces à garder six ans (<a href="https://bofip.impots.gouv.fr/bofip/645-PGP.html/identifiant=BOI-CF-COM-10-10-30-20250903" target="_blank" rel="noopener noreferrer">BOFiP</a>).
        </p>
      )}
      </Depliable>
      {note}
    </MfPage>
  )
}

function France({ fr }: { fr: FiscalFR }) {
  const { nonClasse } = fr.parCat
  return (
    <>
      <section className="mf-c">
        <Tete t="Tes limites" />
        {nonClasse > 0 && <Limite label="Logements non classés, au micro" montant={nonClasse} plafond={PLAFOND_NON_CLASSE} />}
        <Limite label="Tous tes logements, au micro" montant={fr.recettesAnnee} plafond={PLAFOND_MICRO} />
        <Limite label="Avant les cotisations sociales" montant={fr.recettesAnnee} plafond={SEUIL_LMP} />
        {fr.lmpPossible && <p className="mf-p">Au-dessus de {eur(SEUIL_LMP)}, tu dois des cotisations sociales (Urssaf) à la place des 18,6 %. Si tes locations dépassent aussi les autres revenus de ton foyer, tu deviens loueur professionnel : ton impôt et ta revente changent. Parles-en à un comptable.</p>}
        {fr.exclues > 0 && <small>{fr.exclues} paiement{fr.exclues > 1 ? 's' : ''} hors fiscalité dans ton journal, pas compté{fr.exclues > 1 ? 's' : ''} ici.</small>}
      </section>
      <section className="mf-c">
        <Tete t={fr.logements.length > 1 ? 'Tes logements' : 'Ton logement'} />
        <div>{fr.logements.map(l => (
          <div className="mf-li" key={l.logementId ?? l.nom}>
            <span className="mf-ic"><House size={19} /></span>
            <span className="mf-x">{l.nom}<small>{FISCAL_CAT_LABEL[l.cat]}, {Math.round(ABATTEMENT[l.cat] * 100)} % non imposés{l.sansFiche ? ', sans fiche' : ''}{l.cat === 'nonClasse' && l.logementId && <>. <Link href={`/dashboard/logements/${l.logementId}#caracteristiques`} style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Il a des étoiles ?</Link></>}</small></span>
            <b>{eur(l.recettes)}</b>
          </div>
        ))}</div>
      </section>
    </>
  )
}

const VERDICTS: Record<FiscalFR['verdict'], { titre: string; texte: (f: FiscalFR) => string }> = {
  aucun: { titre: 'Pas encore de recettes', texte: () => "L'estimation apparaîtra avec tes premiers séjours." },
  micro: {
    titre: 'Le micro est le plus simple, et le moins cher avec tes chiffres',
    texte: () => "Tu déclares ce qu'ont payé tes voyageurs, la part non imposée est retirée toute seule.",
  },
  micro_a_completer: {
    titre: 'Tu peux rester au micro',
    texte: () => "Pour savoir si le réel te coûterait moins, note dans ton journal le prix de ton logement et de tes meubles : c'est souvent ce qui fait la différence.",
  },
  reel_conseille: {
    titre: 'Le réel te ferait sans doute payer moins',
    texte: () => "Il demande une comptabilité, et se choisit auprès du service des impôts des entreprises.",
  },
  reel_ou_classement: {
    titre: 'Tu dépasses la limite des logements non classés',
    texte: f => `Tes logements non classés (${eur(f.parCat.nonClasse)}) dépassent ${eur(PLAFOND_NON_CLASSE)}. Avec 1 à 5 étoiles, le micro va jusqu'à ${eur(PLAFOND_MICRO)}, et la moitié n'est pas imposée. Tu passes au réel si tu dépasses deux années de suite.`,
  },
  reel_obligatoire: {
    titre: 'Tu dépasses la limite du micro',
    texte: f => `Tes revenus (${eur(f.recettesAnnee)}) dépassent ${eur(PLAFOND_MICRO)}, la limite du micro. Tu passes au réel si tu dépasses deux années de suite.`,
  },
}

function Limite({ label, montant, plafond }: { label: string; montant: number; plafond: number }) {
  const r = montant / plafond
  return (
    <div>
      <div className="mf-ti" style={{ marginBottom: 8, gap: '0 12px' }}><span>{label}</span><small style={{ whiteSpace: 'nowrap' }}>{eur(montant)} sur {eur(plafond)}</small></div>
      <div className="mf-br" role="img" aria-label={`${Math.round(r * 100)} %`}><i className={r > 1 ? 'rd' : r > 0.8 ? 'am' : ''} style={{ width: `${Math.min(100, r * 100)}%` }} /></div>
    </div>
  )
}

function Portugal({ pt, annees, chip }: { pt: FiscalPT; annees: React.ReactNode; chip: React.ReactNode }) {
  return (
    <>
      <section className="mf-c mf-hero">
        {(annees || chip) && <div className="mf-ti">{annees}{chip}</div>}
        <div className="mf-hh mid">
          <div>
            <div className="mf-lab">Au Portugal, tu seras imposé sur environ</div>
            <div className="mf-xl">{eur(pt.base)}</div>
            <p style={{ fontSize: 16 }}>pour {pt.year}, au régime simplifié d&apos;un AL en appartement ou maison.</p>
          </div>
          <div>
            <div className="mf-cal"><span>Payé par tes voyageurs</span><b>{eur(pt.recettesAnnee)}</b></div>
            <div className="mf-cal"><span>Part imposée<small>coefficient {String(pt.coefficient).replace('.', ',')}</small></span><b>{Math.round(pt.coefficient * 100)} %</b></div>
            <div className="mf-cal"><span>Revenu imposable estimé</span><b>{eur(pt.base)}</b></div>
          </div>
        </div>
      </section>
      <section className="mf-c">
        <Tete t="Ta limite avant l’IVA" />
        <Limite label="Exonération d'IVA, article 53" montant={pt.recettesAnnee} plafond={pt.seuilIva} />
        <p className="mf-p">{pt.sousSeuilIva
          ? `Sous ${eur(pt.seuilIva)} de chiffre d'affaires, un résident fiscal portugais peut rester exonéré d'IVA. Depuis juillet 2025, un non-résident n'y a plus droit.`
          : `Au-delà de ${eur(pt.seuilIva)}, l'IVA à 6 % s'applique à l'hébergement (Portugal continental).`}
          {' '}Chaque séjour doit être facturé sur le Portail des Finances (e-fatura) ou avec un logiciel certifié.</p>
        <p className="mf-note">Source : <a href="https://portal.occ.pt/index.php/pt-pt/noticias/regime-especial-de-isencao-do-iva-artigo-53o-civa" target="_blank" rel="noopener noreferrer">Ordem dos Contabilistas Certificados</a> (seuil de 15 000 € depuis 2025). Fais valider par un contabilista certificado.</p>
      </section>
    </>
  )
}
