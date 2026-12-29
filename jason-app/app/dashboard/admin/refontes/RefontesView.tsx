'use client'
// Relecture des refontes : une commande ouverte à la fois, rien ne part sans tout cocher et sans le mot de Jason.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Copy, DownloadSimple, Eye, LockSimple, PaperPlaneTilt, PencilSimple, Question } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { blocages, CHANGEMENTS, equipementsOublies, euros, jourDuPoint, jourLong, lireBrouillon, notes, PLACES, PRIX, TITRE_MAX, type Brouillon, type Changement, type Tarif } from '@/lib/refonte/regles'
import { CHEMIN_CSS } from '@/app/refonte/Chemin'
import { RK_CSS } from './refontes-css'
import SuiviCommande from './SuiviCommande'
import type { Detail, Faire, Ligne } from './types'
import { enregistrer, enregistrerParrainage, envoyerPoint, livrer, mettreEnLigne, ouvrirVentes } from './actions'
import { telechargerPlanches } from './planche'

const CSS = `
.re{padding:20px var(--dash-page-px) 48px;display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));align-items:start}
.re .hh-c{height:auto}.re .v{grid-column:span 2;min-height:0;align-self:stretch}.re .st{align-self:stretch}.re .w4{grid-column:1/-1}.re .w3{grid-column:span 3}.re .w2{grid-column:span 2}
.re h1{font:300 40px/1.08 var(--font-fraunces),serif;margin:6px 0 10px;letter-spacing:-.02em;color:#fff}.re h1 em{color:#FFD56B}.re .v p{color:rgba(255,255,255,.76);font-size:14px;margin:0}
.re h2{font:400 19px/1.25 var(--font-fraunces),serif;margin:0;color:var(--text)}.re p{margin:0}
.re-p{display:flex;gap:4px;margin:14px 0 8px}.re-p i{flex:1;height:9px;border-radius:9px;background:var(--tile-bg)}.re-p i.on{background:var(--accent-text)}
.re-g{font-size:12px;border-radius:99px;padding:5px 10px;background:var(--tile-bg);color:var(--text-2);white-space:nowrap}.re-g.y{background:#FFD56B;color:#3A2C00;font-weight:600}
.re-s{font-size:13px;color:var(--text-3)}.re-t{font-size:14px;color:var(--text-2);line-height:1.6;white-space:pre-line;overflow-wrap:anywhere}
.re-c{border-top:1px solid var(--line-soft);padding:13px 0}.re-l{display:grid;grid-template-columns:26px 130px minmax(0,1fr) 66px 34px;gap:12px;align-items:center;font-size:14px;color:var(--text)}.re-l b{font-weight:600}.re-l .p{text-align:right;font-weight:600;color:var(--accent-text)}.re-l .d{min-width:0;overflow-wrap:anywhere}
.re-k{width:24px;height:24px;border-radius:8px;border:1.5px solid var(--text-3);display:grid;place-items:center;background:none;color:#FFD56B;cursor:pointer;padding:0}.re-k[aria-checked=true]{background:#004C3F;border:1.5px solid #004C3F}
.re-i{width:32px;height:32px;border-radius:50%;background:var(--tile-bg);display:grid;place-items:center;color:var(--accent-text);border:0;cursor:pointer;padding:0}.re-i:disabled{opacity:.35;cursor:default}
.re-ed{display:grid;gap:8px;margin:12px 0 4px 38px}.re-ed label{font-size:12.5px;color:var(--text-3);display:grid;gap:4px}
.re input[type=text],.re textarea{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:12px;padding:10px 12px;font:400 15px/1.55 var(--font-outfit),sans-serif;background:var(--bg);color:var(--text)}.re textarea{min-height:110px;resize:vertical}
.re-ph{display:grid;grid-template-columns:28px 76px minmax(0,1fr) minmax(0,150px) auto;gap:8px;align-items:center;font-size:13px;color:var(--text-2)}.re-ph img{width:76px;height:56px;object-fit:cover;border-radius:9px;display:block}
.re-mot{background:rgba(255,213,107,.16);border-radius:16px;padding:15px 17px;margin-top:14px}.re-note{font:300 40px/1 var(--font-fraunces),serif;color:var(--text);margin-left:auto;white-space:nowrap}.re-note em{font-style:normal;color:var(--accent-text)}
.re-al{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line-soft);font-size:13.5px;color:var(--text);line-height:1.45}.re-al svg{flex-shrink:0;margin-top:1px;color:var(--accent-text)}
.re .hh-cta{border:0;cursor:pointer;font-family:inherit;justify-content:center;white-space:normal;text-align:center}.re .hh-cta:disabled{opacity:.55;cursor:default}.re-bt{display:grid;gap:8px;margin-top:14px}.re-bt .hh-cta{margin-top:0}
.re-par{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:12px;background:var(--tile-bg);border-radius:14px;padding:12px 14px}.re-par .hh-cta{margin-top:0}.re-par label.re-s{flex-basis:100%}.re-par input[type=text]{flex:1 1 260px;width:auto}.re-par-c{display:flex;gap:9px;align-items:center;font-size:14px;color:var(--text);margin-right:auto;cursor:pointer}.re-par-c input{width:19px;height:19px;accent-color:#004C3F}
@media(max-width:1100px){.re{grid-template-columns:repeat(2,minmax(0,1fr))}.re .w3,.re .w1{grid-column:1/-1}}
@media(max-width:700px){.re{grid-template-columns:minmax(0,1fr)}.re .v,.re .w3,.re .w4,.re .w2,.re .w1{grid-column:1/-1}.re h1{font-size:34px}.re-l{grid-template-columns:26px minmax(0,1fr) 34px;row-gap:3px}.re-l .d{grid-column:2;grid-row:2}.re-l .p{grid-column:3;grid-row:2}.re-l .re-i{grid-column:3;grid-row:1}.re-ed{margin-left:0}.re-ph{grid-template-columns:22px 60px minmax(0,1fr) auto}.re-ph img{width:60px;height:46px}.re-ph .pi{grid-column:3}.re-ph .fl{grid-column:4;grid-row:1}.re-note{margin-left:0}}
`
const NOMS: Record<Changement, string> = { titre: 'Titre', description: 'Description', photos: 'Couverture et ordre', legendes: 'Légendes', equipements: 'Équipements', regles: 'Règles de la maison' }

const ACTIONS: Record<Ligne['action']['cle'], string> = {
  demande: 'Réponds à sa demande', message: 'Envoie ta lettre', photos: 'Prépare ses photos', preparer: 'Annonce à préparer', relire: 'Annonce à relire', valider: 'Regarde son annonce', compte: 'Crée son compte Airbnb',
  annonce: 'Crée son annonce provisoire', cohote: 'Doit t’inviter', ligne: 'Annonce à mettre en ligne', point: 'Point à écrire', finie: 'Terminée', rembourser: 'À rembourser', remboursee: 'Remboursée',
}

export default function RefontesView({ offre, lignes, depuisAnalyse, detail, parrainage, aujourdhui }: { parrainage: string | null; offre: { ouvert: boolean; tarif: Tarif; prix: number; restantes: number }; lignes: Ligne[] | null; depuisAnalyse: number; detail: Detail | null; aujourdhui: string }) {
  const toast = useToast(), { confirm, dialog } = useConfirm(), [occupe, setOccupe] = useState(false), [type, setType] = useState<'tout' | 'refaire' | 'creer'>('tout')
  const jour = aujourdhui.slice(0, 10)
  async function faire(f: () => Promise<{ ok: true } | { error: string }>, bien: string) {
    setOccupe(true)
    const r = await f().catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    setOccupe(false)
    if ('error' in r) toast.error(r.error); else toast.success(bien)
    return 'ok' in r
  }
  async function basculer() {
    if (!(await confirm(offre.ouvert
      ? { title: 'Fermer les ventes', message: 'Le bloc après la note disparaît et la page n’accepte plus de commande. Les commandes en cours continuent.', confirmLabel: 'Fermer les ventes' }
      : { title: 'Ouvrir les ventes', message: 'Le bloc apparaît après chaque note et des clients peuvent payer.', confirmLabel: 'Ouvrir les ventes' }))) return
    await faire(() => ouvrirVentes(!offre.ouvert), offre.ouvert ? 'Ventes fermées' : 'Ventes ouvertes')
  }
  const vendues = PLACES - offre.restantes, valides = (lignes ?? []).filter(l => l.statut !== 'remboursee').length
  if (detail) return <div className="re"><InlineStyle css={HH_CSS + CSS + RK_CSS + CHEMIN_CSS} />{dialog}
    <nav className="rk-nav w4" aria-label="Commandes"><Link className="rk-ret" prefetch={false} href="/dashboard/admin/refontes"><ArrowLeft size={16} />Toutes les commandes</Link><div>{(lignes ?? []).filter(l => l.action.qui || l.id === detail.id).slice(0, 8).map(l => <Link key={l.id} prefetch={false} href={`?n=${l.numero}`} aria-label={`Commande ${l.numero}, ${l.prenom}`} aria-current={l.id === detail.id ? 'page' : undefined} className={`rk-av${l.id === detail.id ? ' on' : ''}${l.retard ? ' a r' : l.action.qui === 'toi' ? ' a' : ''}`}>{l.prenom.slice(0, 1).toUpperCase()}</Link>)}</div></nav>
    <SuiviCommande d={detail} parrainage={parrainage} faire={faire} occupe={occupe} />
    <Commande d={detail} faire={faire} confirm={confirm} occupe={occupe} jour={jour} />
  </div>
  // En premier : ce qui est en retard, puis ce qui attend Jason
  const rang = (l: Ligne) => (l.retard?.qui === 'toi' ? 0 : l.action.qui === 'toi' ? 1 : l.retard ? 2 : l.action.qui ? 3 : 4)
  const triees = [...(lignes ?? [])].sort((a, b) => rang(a) - rang(b) || b.numero - a.numero), aFaire = triees.filter(l => l.action.qui === 'toi' || l.retard), une = aFaire[0]
  return (
    <div className="re">
      <InlineStyle css={HH_CSS + CSS + RK_CSS} />{dialog}
      <section className="hh-c hh-hero v"><div className="hh-hero-top"><p>Annonces Airbnb, à refaire ou à créer</p>
        <h1>{lignes === null ? <>La lecture <em>a échoué</em></> : une ? <>{aFaire.length > 1 ? `${aFaire.length} commandes` : une.prenom} <em>{aFaire.length > 1 ? 'attendent' : 'attend'} ton passage</em></> : lignes.length ? <>Tout est <em>à jour</em></> : <>Ta première commande <em>arrivera ici</em></>}</h1>
        <p>{lignes === null ? 'La base ne répond pas. Recharge dans un instant.' : une ? `${une.prenom} en premier : ${ACTIONS[une.action.cle].toLowerCase()}.` : offre.ouvert ? 'Les ventes sont ouvertes.' : 'Les ventes sont fermées : personne ne peut encore commander.'}</p></div>
        {une && <div className="hh-hero-bottom"><Link className="hh-cta y" prefetch={false} href={`?n=${une.numero}`}>Ouvrir la commande de {une.prenom} <ArrowRight size={14} weight="bold" /></Link></div>}
      </section>
      <section className="hh-c st"><p className="hh-lab">Places à {euros(PRIX.lancement)}</p><p className="hh-big">{offre.restantes}<small>restante{offre.restantes > 1 ? 's' : ''}</small></p><div className="re-p">{Array.from({ length: PLACES }, (_, i) => <i key={i} className={i < vendues ? 'on' : ''} />)}</div><p className="re-s">Commandes payées, remboursées exclues</p></section>
      <section className="hh-c st"><p className="hh-lab">Ventes</p><p className="hh-ct">{offre.ouvert ? 'Ouvertes' : 'Fermées'}</p>{valides > 0 && <p className="re-s" style={{ marginTop: 6 }}>{depuisAnalyse} sur {valides} {valides > 1 ? 'viennent' : 'vient'} du bloc après la note</p>}<button className={`hh-cta ${offre.ouvert ? 'l' : 'g'}`} onClick={basculer} disabled={occupe || lignes === null}>{offre.ouvert ? 'Fermer les ventes' : 'Ouvrir les ventes'}</button></section>
      {!!lignes?.length && <section className="hh-c w4"><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}><h2>Les commandes</h2>{lignes.length > 4 && <div className="hh-tabs">{([['tout', 'Toutes'], ['refaire', 'À refaire'], ['creer', 'À créer']] as const).map(([k, t]) => <button key={k} className={type === k ? 'on' : ''} aria-pressed={type === k} onClick={() => setType(k)}>{t}</button>)}</div>}</div>
        <div className="rk-ls">{choisir(triees, type).map(l => <Link key={l.id} className="rk-lg" prefetch={false} href={`?n=${l.numero}`}><span className="rk-av">{l.prenom.slice(0, 1).toUpperCase()}</span><span className="x"><b>{l.prenom}</b><small>N° {l.numero}, à {l.creation ? 'créer' : 'refaire'}. {ACTIONS[l.action.cle]}</small>{l.action.cle !== 'remboursee' && l.action.cle !== 'rembourser' && <span className="rk-mi" role="img" aria-label={`${l.pas.filter(Boolean).length} étapes sur ${l.pas.length}`}>{l.pas.map((f, i) => <i key={i} className={f ? 'f' : i === l.pas.indexOf(false) ? 'e' : ''} />)}</span>}</span>{l.retard ? <span className="rk-late">{l.retard.jours} j</span> : l.action.qui === 'toi' ? <span className="re-g y">À toi</span> : null}</Link>)}</div>
        {!choisir(triees, type).length && <p className="re-t" style={{ padding: '12px 0' }}>Aucune commande de ce type pour l’instant.</p>}</section>}
      <MonLien lien={parrainage} faire={faire} occupe={occupe} key={parrainage ?? ''} />
    </div>
  )
}

const choisir = (l: Ligne[], k: 'tout' | 'refaire' | 'creer') => (k === 'tout' ? l : l.filter(x => x.creation === (k === 'creer')))

/** Lien de parrainage Airbnb de Jason : privé, à copier quand il veut */
function MonLien({ lien, faire, occupe }: { lien: string | null; faire: Faire; occupe: boolean }) {
  const toast = useToast(), [v, setV] = useState(lien ?? ''), [ouvert, setOuvert] = useState(!lien)
  return <section className="hh-c w4"><h2>Ton lien de parrainage Airbnb</h2><p className="re-s" style={{ marginTop: 5 }}>Toi seul le vois ici. Il part seulement dans les messages que tu envoies, jamais sur le site.</p>
    <div className="re-par">{ouvert ? <><input type="text" inputMode="url" autoComplete="off" aria-label="Ton lien de parrainage" placeholder="https://www.airbnb.fr/…" value={v} onChange={e => setV(e.target.value)} /><button className="hh-cta g" disabled={occupe || v.trim() === (lien ?? '')} onClick={() => faire(() => enregistrerParrainage(v), v.trim() ? 'Lien enregistré' : 'Lien retiré')}>Enregistrer</button>{lien && <button className="hh-cta l" onClick={() => { setV(lien); setOuvert(false) }}>Annuler</button>}</>
      : <><span className="re-t" style={{ marginRight: 'auto', minWidth: 0 }}>{lien}</span><button className="hh-cta g" onClick={async () => { try { await navigator.clipboard.writeText(lien!); toast.success('Lien copié') } catch { toast.error('La copie n’a pas marché. Réessaie.') } }}><Copy size={15} />Copier</button><button className="hh-cta l" onClick={() => setOuvert(true)}>Changer</button></>}</div>
  </section>
}

function Commande({ d, faire, confirm, occupe, jour }: { d: Detail; faire: Faire; confirm: ReturnType<typeof useConfirm>['confirm']; occupe: boolean; jour: string }) {
  const toast = useToast()
  const [b, setB] = useState(d.brouillon), [coches, setCoches] = useState(d.coches), [mot, setMot] = useState(d.mot), [point, setPoint] = useState(d.point ?? ''), [lien, setLien] = useState('')
  const [ouvert, setOuvert] = useState<Changement | null>(null), [modifie, setModifie] = useState(false)
  useEffect(() => { if (!modifie) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f) }, [modifie])
  const changer = (m: Partial<Brouillon>, c: Changement) => { setB(x => x && { ...x, ...m }); setCoches(x => ({ ...x, [c]: false })); setModifie(true) }
  const sauver = async () => { const ok = !!b && await faire(() => enregistrer(d.id, { brouillon: b, coches, mot }), 'Enregistré'); if (ok) setModifie(false); return ok }
  const copier = async (t: string, quoi: string) => { try { await navigator.clipboard.writeText(t); toast.success(`${quoi} copié`) } catch { toast.error('La copie n’a pas marché. Réessaie.') } }
  const r = d.reponses
  if (!r || d.retractation_at || d.statut === 'remboursee') return null

  const g = r.logement
  const fiche: Array<[string, string]> = g ? [['Nom', g.nom || 'Pas encore choisi'], ['Logement', `${g.genre || 'Type pas donné'}, ${g.voyageurs + g.chambres + g.lits ? `${g.voyageurs} voyageurs, ${g.chambres} chambres, ${g.lits} lits, ${g.sdb} salles de bain` : 'taille pas donnée'}`], ['Prix et séjour', [g.prix !== null && `${g.prix} € la nuit`, g.nuits !== null && `${g.nuits} nuits minimum`].filter(Boolean).join(', ') || 'Pas encore choisis'], ['Numéro d’enregistrement', g.numero === 'oui' ? g.numeroValeur || 'Numéro reçu, pas recopié : à lui demander' : g.numero === 'demande' ? 'Demandé, pas encore reçu' : !g.numero ? 'Pas répondu' : 'Ne sait pas : à voir avec sa mairie avant la mise en ligne']] : []
  const reponses = <dl className="rk-re">{([...(r.creation ? [] : [['Titre actuel', r.titre], ['Description actuelle', r.description || 'Aucune']] as const), ...fiche, ['Où il est', r.lieu], ['Pièces et lits', r.couchages], ['Arrivée', r.arrivee], [r.creation ? 'Voyageurs qu’il aimerait accueillir' : 'Voyageurs', r.voyageurs], [r.creation ? 'Règles qu’il veut poser' : 'Règles affichées', r.regles || 'Pas données'], [r.creation ? 'Équipements sur place' : 'Équipements oubliés', !Object.keys(r.equipements).length ? 'Pas répondu' : equipementsOublies(r).join(', ') || 'Aucun']] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || 'Pas répondu'}</dd></div>)}</dl>
  if (!b) return <>
    <section className="hh-c w4" id="travail"><h2>Prépare son annonce avec Claude</h2>
      <ol className="rk-3"><li><b>1. Ses photos</b>Numérotées, pour que Claude les reconnaisse.<button className="hh-cta g" onClick={() => telechargerPlanches(d.numero, d.urls).catch(() => toast.error('Les photos ne se téléchargent pas. Recharge la page et réessaie.'))}><DownloadSimple size={15} />Télécharger</button></li>
        <li><b>2. La consigne</b>Tout ce que Claude doit savoir, déjà écrit.<button className="hh-cta g" onClick={() => copier(`Prépare la ${d.creation ? 'création' : 'refonte'} n° ${d.numero}. Suis docs/claude/refonte-annonce.md, partie « Préparer une commande ». Les photos numérotées sont jointes.`, 'Consigne')}><Copy size={15} />Copier</button></li>
        <li><b>3. Claude Code</b>Colle les deux dans une conversation sur ton site. Le brouillon arrive ici, prêt à relire.</li></ol></section>
    <section className="hh-c w4"><h2>Ses réponses</h2>{reponses}</section></>

  const lu = lireBrouillon(b, d.photos.length)!, n = notes(r, d.photos, lu.b), bloc = blocages(lu.erreurs, coches, mot), livree = d.statut === 'livree'
  const note = CHANGEMENTS.reduce((t, c) => t + (coches[c] ? n.points[c] : 0), n.avant.score)
  const AV: Record<Changement, [string, string]> = {
    titre: [r.titre, b.titres[0] ?? ''], description: [`${r.description.length} caractères`, `${b.description.length} caractères, ${b.description.split(/\n{2,}/).length} paragraphe${b.description.split(/\n{2,}/).length > 1 ? 's' : ''}`],
    photos: ['Photo 1 en premier', `Photo ${b.photos[0]?.n ?? '?'} en premier, ${new Set(b.photos.map(p => p.piece)).size} pièces`], legendes: [r.legendes === 'aucune' ? 'Aucune' : r.legendes === 'quelques' ? 'Quelques-unes' : 'Toutes', `${b.photos.filter(p => p.legende).length} sur ${d.photos.length}`],
    equipements: [r.creation ? 'À cocher sur l’annonce' : 'Oubliés sur l’annonce', equipementsOublies(r).join(', ') || 'Aucun oubli'], regles: ['À corriger pour Airbnb', b.regles.length ? `${b.regles.length} règle${b.regles.length > 1 ? 's' : ''}` : 'Rien à changer'],
  }
  const Titre = ({ t }: { t: string }) => <span style={{ color: [...t].length > TITRE_MAX ? '#B42318' : undefined }}>{[...t].length} / {TITRE_MAX}</span>
  const bouger = (i: number, k: number) => { const p = [...b.photos]; [p[i], p[i + k]] = [p[i + k], p[i]]; changer({ photos: p }, 'photos') }
  const editeur: Record<Changement, React.ReactNode> = {
    titre: b.titres.map((t, i) => <label key={i}><span>{i ? `Titre ${i + 1}` : 'Le titre conseillé'} · <Titre t={t} /></span><input type="text" value={t} onChange={e => changer({ titres: b.titres.map((x, j) => (j === i ? e.target.value : x)) }, 'titre')} /></label>).concat(<label key="pq">Pourquoi ce titre<input type="text" value={b.pourquoi.titre} onChange={e => changer({ pourquoi: { ...b.pourquoi, titre: e.target.value } }, 'titre')} /></label>),
    description: <><label>Description<textarea style={{ minHeight: 280 }} value={b.description} onChange={e => changer({ description: e.target.value }, 'description')} /></label><label>Pourquoi cette description<input type="text" value={b.pourquoi.description} onChange={e => changer({ pourquoi: { ...b.pourquoi, description: e.target.value } }, 'description')} /></label></>,
    photos: <>{b.photos.map((p, i) => <div className="re-ph" key={p.n}><b>{i + 1}</b>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={d.urls[p.n - 1]} alt={`Photo ${p.n}`} /><span>{p.legende}</span><span className="pi">{p.piece}</span><span className="fl" style={{ display: 'flex', gap: 4 }}><button className="re-i" aria-label="Monter" disabled={!i} onClick={() => bouger(i, -1)}><ArrowUp size={14} /></button><button className="re-i" aria-label="Descendre" disabled={i === b.photos.length - 1} onClick={() => bouger(i, 1)}><ArrowDown size={14} /></button></span></div>)}
      <label>Pourquoi cette couverture<input type="text" value={b.pourquoi.couverture} onChange={e => changer({ pourquoi: { ...b.pourquoi, couverture: e.target.value } }, 'photos')} /></label>
      <label>Photos à refaire, une par ligne<textarea value={b.aRefaire.join('\n')} onChange={e => changer({ aRefaire: e.target.value.split('\n') }, 'photos')} /></label>
      {b.essentiel.map((x, i) => <label key={i}>Changement important {i + 1} : {x.titre}<input type="text" value={x.texte} onChange={e => changer({ essentiel: b.essentiel.map((y, j) => (j === i ? { ...y, texte: e.target.value } : y)) }, 'photos')} /></label>)}</>,
    legendes: b.photos.map((p, i) => <label key={p.n}>Photo {p.n}, {p.piece}<input type="text" value={p.legende} onChange={e => changer({ photos: b.photos.map((y, j) => (j === i ? { ...y, legende: e.target.value } : y)) }, 'legendes')} /></label>),
    equipements: <p className="re-t">{r.creation ? 'Le client a dit les avoir sur place.' : 'Le client a dit les avoir sans les afficher.'} Vérifie que ça colle avec ses photos et ses autres réponses.</p>,
    regles: b.regles.length ? b.regles.map((g, i) => <label key={i}><span>Avant : {g.avant}</span><input type="text" value={g.apres} onChange={e => changer({ regles: b.regles.map((y, j) => (j === i ? { ...y, apres: e.target.value } : y)) }, 'regles')} /></label>) : <p className="re-t">Aucune règle à corriger. Relis quand même ce que le client a collé.</p>,
  }
  return <>
    <section className="hh-c w3" id="travail">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 22px', alignItems: 'center', marginBottom: 12 }}><h2>Ce qui change dans son annonce</h2><div className="re-note">{r.creation ? <em>{note}<span className="re-s"> / 100</span></em> : <>{n.avant.score} <em>→ {note}</em></>} {note !== n.apres.score && <span className="re-s" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>{n.apres.score} quand tout est coché</span>}</div></div>
      {CHANGEMENTS.map(c => <div className="re-c" key={c}><div className="re-l"><button className="re-k" role="checkbox" aria-checked={!!coches[c]} aria-label={`${NOMS[c]} relu`} onClick={() => { setCoches({ ...coches, [c]: !coches[c] }); setModifie(true) }}><Check size={15} weight="bold" /></button><b>{NOMS[c]}</b><span className="d">{!(r.creation && ['titre', 'description', 'photos', 'legendes'].includes(c)) && <span className="re-s" style={{ display: 'block' }}>{AV[c][0]}</span>}{AV[c][1]}</span><span className="p" style={n.points[c] ? undefined : { color: 'var(--text-3)', fontWeight: 400 }}>{n.points[c] ? `${n.points[c] > 0 ? '+' : ''}${n.points[c]}` : c === 'regles' ? 'hors note' : '0'}</span><button className="re-i" aria-label={`Modifier : ${NOMS[c]}`} aria-expanded={ouvert === c} onClick={() => setOuvert(ouvert === c ? null : c)}><PencilSimple size={15} /></button></div>{ouvert === c && <div className="re-ed">{editeur[c]}</div>}</div>)}
      <div className="re-mot"><label className="re-s" htmlFor="re-mot">Ton mot au client (obligatoire, jamais rempli par l’IA)</label><textarea id="re-mot" style={{ marginTop: 8 }} value={mot} maxLength={1500} onChange={e => { setMot(e.target.value); setModifie(true) }} placeholder="Ce que tu changerais en premier chez lui, et pourquoi." /></div>
      <details style={{ marginTop: 18 }}><summary className="re-t" style={{ cursor: 'pointer' }}>Relire ses réponses</summary>{reponses}</details>
    </section>
    <section className="hh-c w1"><h2>Avant d’envoyer</h2>
      <div style={{ marginTop: 8 }}>{bloc.length ? bloc.map(x => <div className="re-al" key={x}><LockSimple size={16} />{x}</div>) : <div className="re-al"><Check size={16} weight="bold" />Tout est relu</div>}{b.aVerifier.map(x => <div className="re-al" key={x}><Question size={16} weight="bold" />À vérifier : {x}</div>)}</div>
      <div className="re-bt">
        <button className="hh-cta g" onClick={sauver} disabled={occupe || !modifie}>{modifie ? 'Enregistrer' : 'Enregistré'}</button>
        <a className="hh-cta l" href={`/dashboard/admin/refontes/apercu/${d.id}`}><Eye size={15} />Voir le rapport</a>
        {!livree && <button className="hh-cta y" disabled={occupe || !!bloc.length} onClick={async () => { if (!(await confirm({ title: 'Envoyer au client', message: `${d.prenom} reçoit un e-mail avec ton mot et le lien de son rapport.`, confirmLabel: 'Envoyer' }))) return; if (modifie && !(await sauver())) return; await faire(() => livrer(d.id), 'Rapport envoyé') }}><PaperPlaneTilt size={15} />Envoyer au client</button>}
      </div>
      {livree && d.feu_vert_at && !d.en_ligne_at && <div className="re-mot"><p className="re-t"><b style={{ fontWeight: 600 }}>À mettre en ligne en co-hôte</b>{'\n'}Accepte son invitation sur Airbnb. Colle les textes depuis « Voir le rapport ». Ne touche à rien d’autre.</p>{!d.annonce && <input type="text" aria-label="Lien de l’annonce publiée" placeholder="https://www.airbnb.fr/rooms/…" style={{ marginTop: 10 }} value={lien} onChange={e => setLien(e.target.value)} />}<button className="hh-cta g" disabled={occupe || (!d.annonce && !lien.trim())} onClick={async () => { if (await confirm({ title: 'Annonce en ligne', message: `${d.prenom} reçoit un e-mail pour vérifier son annonce et retirer ton accès. Retire-toi aussi de ton côté.`, confirmLabel: 'C’est en ligne' })) await faire(() => mettreEnLigne(d.id, lien), 'Client prévenu') }}>C’est en ligne</button></div>}
      {livree && <div className="re-mot"><p className="re-s">{d.point_at ? 'Le point à 30 jours est parti' : jour >= jourDuPoint(d.livre_at!) ? 'C’est le jour du point : relis l’annonce en ligne, puis écris' : `Point à écrire le ${jourLong(jourDuPoint(d.livre_at!))}`}</p>{d.point_at ? <p className="re-t" style={{ marginTop: 6 }}>{d.point}</p> : <><textarea aria-label="Ton point à 30 jours" style={{ marginTop: 8 }} value={point} onChange={e => setPoint(e.target.value)} placeholder="Ce qui est bien en place, et ce que tu ajusterais." /><button className="hh-cta g" disabled={occupe || point.trim().length < 30} onClick={async () => { if (await confirm({ title: 'Envoyer le point', message: `${d.prenom} le reçoit par e-mail.`, confirmLabel: 'Envoyer' })) await faire(() => envoyerPoint(d.id, point), 'Point envoyé') }}>Envoyer le point</button></>}</div>}
    </section>
  </>
}
