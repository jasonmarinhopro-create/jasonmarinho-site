'use client'

// Fenêtres de « Mon achat » : ma situation, un bien, mes données, les sources,
// passage en hôte. Champs communs : components/mf/form.tsx.
import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowsLeftRight, CreditCard, Key, MapPin, Moon, PencilSimple, PiggyBank, Ruler, Tag, Umbrella, Wallet, Wrench } from '@phosphor-icons/react/dist/ssr'
import { Dpe, EnPlus, Erreur, Fenetre, Interrupteur, Ligne, Pastilles, Valider } from '@/components/mf/form'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { REGLES, type Bien, type Situation } from '@/lib/investor/calcul'
import { devenirLogement, enregistrerBien, enregistrerSituation, supprimerBien, toutEffacer, trouverCommune } from '@/lib/investor/achat-actions'
import type { BienRepris } from '@/lib/investor/bien-lien'
import type { CommuneTrouvee } from '@/lib/investor/marche'

const lire = (t: string): number | null => { const n = Number(t.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.')); return t.trim() && Number.isFinite(n) && n >= 0 ? n : null }
const ecrire = (n: number | null | undefined) => n === null || n === undefined ? '' : String(n).replace('.', ',')

function Nombre({ v, set, ...p }: { v: string; set: (t: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <input inputMode="decimal" autoComplete="off" value={v} onChange={e => set(e.target.value.replace(/[^\d,.\s]/g, ''))} {...p} />
}

export function FenetreSituation({ s, onClose, onFait }: { s: Situation | null; onClose: () => void; onFait: () => void }) {
  const [pas, setPas] = useState(0), [err, setErr] = useState<string | null>(null), [pending, start] = useTransition()
  const [f, setF] = useState({
    statut: s?.statut ?? 'salarie' as Situation['statut'], a_deux: s?.a_deux ? 'oui' : 'non', duree: s?.duree ?? 25,
    revenus: ecrire(s?.revenus), credits: ecrire(s?.credits), loyer: ecrire(s?.loyer), epargne: ecrire(s?.epargne), a_garder: ecrire(s?.a_garder), taux: ecrire(s?.taux),
  })
  const set = (k: keyof typeof f) => (v: string | number) => setF(x => ({ ...x, [k]: v }))
  const montant = (k: 'revenus' | 'credits' | 'loyer' | 'epargne' | 'a_garder' | 'taux', label: string, Icon: typeof Wallet, extra?: { autoFocus?: boolean; placeholder?: string; unite?: string }) =>
    <Ligne Icon={Icon} label={label} unite={extra?.unite ?? '€'} large><Nombre v={f[k]} set={set(k)} placeholder={extra?.placeholder ?? 'Rien'} autoFocus={extra?.autoFocus} /></Ligne>
  const suite = () => {
    setErr(null)
    if (pas === 1 && !lire(f.revenus)) { setErr('Indique tes revenus nets par mois.'); return }
    if (pas < 2) { setPas(pas + 1); return }
    start(async () => {
      const n = (k: 'revenus' | 'credits' | 'loyer' | 'epargne' | 'a_garder') => lire(f[k]) ?? 0
      const r = await enregistrerSituation({ statut: f.statut, a_deux: f.a_deux === 'oui', revenus: n('revenus'), credits: n('credits'), loyer: n('loyer'), epargne: n('epargne'), a_garder: n('a_garder'), duree: Number(f.duree), taux: lire(f.taux) })
      if (r.error) setErr(r.error); else onFait()
    })
  }
  const titres = [['Qui achète ?', 'Trois écrans, une minute.'], ['Chaque mois', f.a_deux === 'oui' ? 'Additionne vos deux revenus et vos crédits.' : 'Des montants nets, à peu près.'], ['Ton apport', 'Ce que tu peux mettre dans l’achat.']]
  return (
    <Fenetre title={titres[pas][0]} sous={titres[pas][1]} etape={[pas + 1, 3]} onClose={onClose}>
      <form noValidate onSubmit={e => { e.preventDefault(); if (!pending) suite() }}>
        <div className="fm">
          {pas === 0 && <>
            <Pastilles label="Tu achètes" value={f.a_deux} onChange={set('a_deux')} choix={[{ v: 'non', t: 'Seul' }, { v: 'oui', t: 'À deux' }]} />
            <Pastilles label="Ton travail" value={f.statut} onChange={set('statut')} choix={[{ v: 'salarie', t: 'Salarié ou fonctionnaire' }, { v: 'independant', t: 'Indépendant' }]} />
            {f.statut === 'independant' && <p className="iv-n w">Beaucoup de banques regardent la moyenne de tes deux ou trois derniers bilans. Pars de cette moyenne.</p>}
          </>}
          {pas === 1 && <>
            {montant('revenus', 'Revenus nets', Wallet, { autoFocus: true, placeholder: 'Par mois' })}
            {montant('credits', 'Crédits déjà en cours', CreditCard)}
            {montant('loyer', 'Loyer que tu paies', Key)}
          </>}
          {pas === 2 && <>
            {montant('epargne', 'Épargne totale', PiggyBank, { autoFocus: true })}
            {montant('a_garder', 'À garder de côté', Umbrella)}
            <Pastilles label="Durée du prêt" value={f.duree} onChange={set('duree')} choix={[15, 20, 25].map(d => ({ v: d, t: `${d} ans` }))} />
            <EnPlus t="Une banque t’a donné un taux ?" ouvert={!!f.taux}>{montant('taux', 'Taux du prêt, hors assurance', Tag, { unite: '%', placeholder: ecrire(REGLES.taux) })}</EnPlus>
          </>}
          <div className="w">{err && <Erreur>{err}</Erreur>}<div className="fm-b"><button className="mf-cta" disabled={pending}>{pas < 2 ? 'Continuer' : pending ? 'Enregistrement…' : 'Voir mon budget'}</button>{pas > 0 && <button type="button" className="mf-lk" onClick={() => setPas(pas - 1)}>Retour</button>}</div></div>
        </div>
      </form>
    </Fenetre>
  )
}

export function FenetreBien({ b, repris: r = null, onClose, onFait }: { b: Bien | null; repris?: BienRepris | null; onClose: () => void; onFait: () => void }) {
  const [err, setErr] = useState<string | null>(null), [pending, start] = useTransition(), { confirm, dialog } = useConfirm()
  const [insee, setInsee] = useState(b?.code_insee ?? r?.insee ?? null), [ville, setVille] = useState(b?.ville ?? r?.ville ?? ''), [trouvees, setTrouvees] = useState<CommuneTrouvee[]>([])
  const [f, setF] = useState({ nom: b?.nom ?? '', type: b?.type ?? r?.type ?? 'appartement' as Bien['type'], chambres: b?.chambres ?? r?.chambres ?? 1, dpe: b?.dpe ?? r?.dpe ?? '', prix: ecrire((b ?? r)?.prix || null), surface: ecrire((b ?? r)?.surface), travaux: ecrire((b ?? r)?.travaux || null), charges: ecrire((b ?? r)?.charges), loyer: ecrire(b?.loyer_lld), nuit: ecrire(b ? b.prix_nuit : r?.nuit) })
  const set = (k: keyof typeof f) => (v: string | number) => setF(x => ({ ...x, [k]: v }))
  useEffect(() => {
    if (insee || ville.trim().length < 2) { setTrouvees([]); return }
    let vivant = true
    const t = setTimeout(() => { trouverCommune(ville).then(r => { if (vivant) setTrouvees(r) }).catch(() => {}) }, 220)
    return () => { vivant = false; clearTimeout(t) }
  }, [ville, insee])
  const enregistrer = () => {
    setErr(null)
    if (!insee) { setErr('Choisis la commune dans la liste.'); return }
    if (!lire(f.prix)) { setErr('Indique le prix demandé.'); return }
    if (!lire(f.surface)) { setErr('Indique la surface : elle sert à comparer le prix et le loyer.'); return }
    start(async () => {
      const res = await enregistrerBien({ id: b?.id, nom: f.nom.trim() || `${f.type === 'maison' ? 'Maison' : f.chambres ? `T${Number(f.chambres) + 1}` : 'Studio'} à ${ville}`, code_insee: insee, type: f.type, chambres: Number(f.chambres), surface: lire(f.surface), dpe: f.dpe || null, prix: lire(f.prix) ?? 0, travaux: lire(f.travaux) ?? 0, charges: lire(f.charges), loyer_lld: lire(f.loyer), prix_nuit: lire(f.nuit), nuits_an: b?.nuits_an ?? null, pret: r?.pret ?? null })
      if (res.error) setErr(res.error); else onFait()
    })
  }
  const retirer = async () => {
    if (!b || !await confirm({ title: 'Retirer ce bien ?', message: `« ${b.nom} » et ses vérifications seront effacés.`, confirmLabel: 'Retirer', danger: true })) return
    start(async () => { const r = await supprimerBien(b.id); if (r.error) setErr(r.error); else onFait() })
  }
  return (
    <Fenetre title={b ? b.nom : 'Un bien à étudier'} sous="Recopie l’annonce. Le reste se calcule." onClose={onClose} width={580}>
      <form noValidate onSubmit={e => { e.preventDefault(); if (!pending) enregistrer() }}>
        <div className="fm">
          <Ligne Icon={MapPin} label="Commune" large rempli={!!insee}><input value={ville} autoComplete="off" autoFocus={!b} placeholder="Où se trouve-t-il ?" onChange={e => { setVille(e.target.value); setInsee(null) }} /></Ligne>
          {trouvees.length > 0 && <div className="iv-c w">{trouvees.map(c => <button key={c.insee} type="button" onClick={() => { setInsee(c.insee); setVille(c.nom); setTrouvees([]) }}>{c.nom}<small>{c.dep}</small></button>)}</div>}
          <Ligne Icon={Tag} label="Prix demandé" unite="€"><Nombre v={f.prix} set={set('prix')} placeholder="Frais d’agence compris" /></Ligne>
          <Ligne Icon={Ruler} label="Surface" unite="m²"><Nombre v={f.surface} set={set('surface')} placeholder="Celle de l’annonce" /></Ligne>
          <Pastilles label="Type" value={f.type} onChange={set('type')} choix={[{ v: 'appartement', t: 'Appartement' }, { v: 'maison', t: 'Maison' }]} />
          <Pastilles label="Chambres" value={f.chambres} onChange={set('chambres')} choix={[0, 1, 2, 3, 4].map(n => ({ v: n, t: n === 0 ? 'Studio' : n === 4 ? '4 et plus' : String(n) }))} />
          <Dpe value={f.dpe} onChange={set('dpe')} />
          <Ligne Icon={Wrench} label="Travaux et meubles" unite="€"><Nombre v={f.travaux} set={set('travaux')} placeholder="Rien" /></Ligne>
          <Ligne Icon={Wallet} label="Charges par mois" unite="€"><Nombre v={f.charges} set={set('charges')} placeholder="Voir dessous" /></Ligne>
          <p className="iv-p w" style={{ margin: 0 }}>Charges : copropriété, taxe foncière, assurance, énergie et internet, ramenés au mois.</p>
          {r && <p className="iv-n w">Prêt repris de ta simulation : {r.pret.apport.toLocaleString('fr-FR')} € d’apport, {r.pret.duree} ans à {ecrire(r.pret.taux)} %. Tu pourras le changer en ajoutant ta situation.</p>}
          <EnPlus t="Préciser le nom et les loyers" ouvert={!!b}>
            <Ligne Icon={PencilSimple} label="Nom" large><input value={f.nom} onChange={e => set('nom')(e.target.value)} maxLength={80} placeholder="T2 rue des Lilas" /></Ligne>
            <Ligne Icon={Moon} label="Prix par nuit" unite="€"><Nombre v={f.nuit} set={set('nuit')} placeholder="Moyenne connue" /></Ligne>
            <Ligne Icon={Key} label="Loyer au mois" unite="€"><Nombre v={f.loyer} set={set('loyer')} placeholder="Moyenne connue" /></Ligne>
          </EnPlus>
          <Valider err={err} pending={pending} onClose={onClose} t={b ? 'Enregistrer' : 'Étudier ce bien'} />
          {b && <button type="button" className="mf-lk del w" disabled={pending} onClick={retirer}>Retirer ce bien</button>}
        </div>
      </form>
      {dialog}
    </Fenetre>
  )
}

export function FenetreDonnees({ vide, onClose, onSituation }: { vide: boolean; onClose: () => void; onSituation: () => void }) {
  const [err, setErr] = useState<string | null>(null), [pending, start] = useTransition(), { confirm, dialog } = useConfirm()
  const effacer = async () => {
    if (!await confirm({ title: 'Tout effacer ?', message: 'Ta situation et tous les biens étudiés seront supprimés pour de bon. Tes logements côté hôte restent.', confirmLabel: 'Tout effacer', danger: true })) return
    start(async () => { const r = await toutEffacer(); if (r.error) setErr(r.error); else onClose() })
  }
  return (
    <Fenetre title="Tes données" sous="Aucune banque n’y a accès, et je n’affiche ta situation nulle part ailleurs." onClose={onClose}>
      <div className="iv-r"><span>Gardé<small>Tes montants, tes biens et tes vérifications</small></span></div>
      <div className="iv-r"><span>Jamais demandé<small>Fiches de paie, relevés de compte, pièce d’identité</small></span></div>
      <div className="iv-r"><span>Effacé tout seul<small>Ta situation, après 12 mois sans ouvrir cette page</small></span></div>
      {err && <Erreur>{err}</Erreur>}
      <div className="fm-b"><button type="button" className="mf-cta" onClick={onSituation}>{vide ? 'Remplir ma situation' : 'Modifier ma situation'}</button><button type="button" className="mf-lk del" disabled={pending} onClick={effacer}>Tout effacer</button></div>
      {dialog}
    </Fenetre>
  )
}

const SOURCES: Array<[string, string, string, string]> = [
  ['Prix à la nuit et nuits louées', 'Relevés de septembre 2026 à Paris, Lyon, Bordeaux et au Pays basque, logements entiers ayant reçu un avis dans l’année. Chiffres calculés à partir des données. Les nuits sont estimées d’après les avis Airbnb seuls, donc plutôt prudentes.', 'Inside Airbnb, CC BY 4.0', 'https://insideairbnb.com/get-the-data/'],
  ['Prix à la nuit en Normandie, et ménage', 'Relevés d’octobre 2026, donc hors saison. Le coût du ménage vient aussi de là, pour toute la France.', 'Observatoire Olympe, CC BY', 'https://www.data.gouv.fr/datasets/observatoire-olympe-de-la-location-courte-duree-en-normandie-annonces-airbnb'],
  ['Mois forts et durée des séjours', 'Nuits louées en 2025 sur les grandes plateformes, par région.', 'Eurostat', 'https://ec.europa.eu/eurostat/databrowser/view/tour_ce_omn12/default/table'],
  ['Loyers au mois', 'Loyers d’annonce de 2025, charges comprises, estimés pour chaque commune.', 'Carte des loyers, ministère du Logement et ANIL', 'https://www.data.gouv.fr/datasets/carte-des-loyers-indicateurs-de-loyers-dannonce-par-commune-en-2025'],
  ['Prix d’achat au m²', 'Ventes d’appartements de 2022 à 2026.', 'Pillr, d’après les ventes DVF', 'https://www.data.gouv.fr/datasets/rendement-locatif-brut-estime-des-appartements-par-commune-a-partir-des-ventes-dvf-et-de-la-carte-des-loyers'],
]
export function FenetreSources({ onClose }: { onClose: () => void }) {
  return (
    <Fenetre title="D’où viennent les chiffres" onClose={onClose} width={620}>
      {SOURCES.map(([t, d, n, u]) => <div key={t} className="iv-r"><span>{t}<small>{d} <a href={u} target="_blank" rel="noopener" style={{ color: 'var(--accent-text)', textDecoration: 'underline' }}>{n}</a></small></span></div>)}
      <div className="iv-r"><span>Ailleurs<small>Dans d’autres grandes villes, le prix par nuit est un repère indicatif de 2024 (2026 pour Chamonix). Sans relevé sur place, les nuits louées sont celles de Lyon, Bordeaux et du Pays basque réunis.</small></span></div>
      <div className="iv-r"><span>Calculs<small>Taux de {ecrire(REGLES.taux)} % si tu n’en indiques pas, assurance de {ecrire(REGLES.assurance)} %, frais d’achat de {Math.round(REGLES.frais * 100)} %, commission Airbnb de {ecrire(Math.round(REGLES.commission * 1000) / 10)} % TVA comprise. Tout est avant impôt. Ce sont des estimations : la banque décide.</small></span></div>
    </Fenetre>
  )
}

export function FenetreHote({ b, mensualite, aSituation, onClose }: { b: Bien; mensualite: string; aSituation: boolean; onClose: () => void }) {
  const router = useRouter(), [garder, setGarder] = useState(false), [err, setErr] = useState<string | null>(null), [pending, start] = useTransition()
  const creer = () => start(async () => {
    const r = await devenirLogement(b.id, garder)
    if (r.error || !r.id) setErr(r.error ?? 'Création impossible pour le moment.'); else router.push(`/dashboard/logements/${r.id}`)
  })
  return (
    <Fenetre title={`${b.nom} devient ton logement`} sous="Rien à ressaisir, et tu pourras tout modifier." onClose={onClose}>
      <div className="iv-r"><span>Repris sur sa fiche<small>Nom, ville, type, surface, chambres et DPE</small></span></div>
      <div className="iv-r"><span>À noter toi-même dans Mes finances<small>Ta mensualité, {mensualite} ici. Reprends celle de ton offre de prêt.</small></span></div>
      {aSituation && <div style={{ marginTop: 10 }}><Interrupteur Icon={ArrowsLeftRight} t="Garder ma situation pour un autre achat" s={garder ? 'Elle reste enregistrée' : 'Sinon, elle est effacée'} on={garder} onChange={setGarder} /></div>}
      <Valider err={err} pending={pending} onSave={creer} onClose={onClose} t="Créer mon logement" enCours="Création…" />
    </Fenetre>
  )
}
