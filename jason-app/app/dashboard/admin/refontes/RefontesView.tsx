'use client'
// Relecture des refontes : une commande ouverte à la fois, rien ne part sans tout cocher et sans le mot de Jason.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUp, Check, Copy, DownloadSimple, Eye, LockSimple, PaperPlaneTilt, PencilSimple, Question } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { blocages, CHANGEMENTS, equipementsOublies, euros, jourDuPoint, jourLong, limiteLivraison, lireBrouillon, messageInvitation, notes, PLACES, PRIX, TITRE_MAX, type Brouillon, type Changement, type Photo, type Reponses, type Statut, type Tarif } from '@/lib/refonte/regles'
import { avecParrainage, type Suivi } from '@/lib/refonte/suivi'
import SuiviCommande from './SuiviCommande'
import { enregistrer, enregistrerParrainage, envoyerInvitation, envoyerPoint, livrer, mettreEnLigne, ouvrirVentes, rembourser } from './actions'
import { telechargerPlanches } from './planche'

export interface Ligne { id: string; numero: number; prenom: string; creation: boolean; demandes: number; statut: Statut; paye_at: string; recu_at: string | null; livre_at: string | null; feu_vert_at: string | null; en_ligne_at: string | null; point_at: string | null; retractation_at: string | null }
export interface Detail { id: string; numero: number; creation: boolean; recu_at: string | null; invitation_at: string | null; suivi: Suivi; statut: Statut; prenom: string; email: string; annonce: string; page: string; prix: number; reponses: Reponses | null; photos: Photo[]; urls: string[]; brouillon: Brouillon | null; coches: Record<string, boolean>; mot: string; point: string | null; point_at: string | null; livre_at: string | null; feu_vert_at: string | null; en_ligne_at: string | null; retractation_at: string | null }

const CSS = `
.re{padding:20px var(--dash-page-px) 48px;display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));align-items:start}
.re .hh-c{height:auto}.re .v{grid-column:span 2;min-height:0;align-self:stretch}.re .st{align-self:stretch}.re .w4{grid-column:1/-1}.re .w3{grid-column:span 3}
.re h1{font:300 40px/1.08 var(--font-fraunces),serif;margin:6px 0 10px;letter-spacing:-.02em;color:#fff}.re h1 em{color:#FFD56B}.re .v p{color:rgba(255,255,255,.76);font-size:14px;margin:0}
.re h2{font:400 19px/1.25 var(--font-fraunces),serif;margin:0;color:var(--text)}.re p{margin:0}
.re-p{display:flex;gap:4px;margin:14px 0 8px}.re-p i{flex:1;height:9px;border-radius:9px;background:var(--tile-bg)}.re-p i.on{background:var(--accent-text)}
.re-r{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line-soft);color:var(--text);text-decoration:none;font-size:14px}.re-r b{font-weight:600;display:block}.re-r .n{width:34px;height:34px;border-radius:10px;background:var(--tile-bg);color:var(--accent-text);display:grid;place-items:center;font-weight:600;flex-shrink:0}.re-r .x{flex:1;min-width:0}.re-r.on .n{background:#004C3F;color:#FFD56B}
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
.re-q dt{font-size:12.5px;color:var(--text-3);margin-top:12px}.re-q dd{margin:2px 0 0}.re-q{margin:0}
.re-ty{font-size:12px;font-weight:600;color:var(--accent-text);margin-right:6px}.re-ty.c{color:#8A6100}
.re-et{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0;padding:0;list-style:none}.re-et li{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;padding:5px 11px;border-radius:99px;background:var(--tile-bg);color:var(--text-3)}.re-et li.f{background:var(--accent-bg);color:var(--accent-text)}.re-et li.e{background:#FFD56B;color:#3A2C00;font-weight:600}
.re-fi{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto}.re-fi button{border:0;cursor:pointer;font:500 13px var(--font-outfit),sans-serif;padding:8px 14px;border-radius:99px;background:var(--tile-bg);color:var(--text-2)}.re-fi button[aria-pressed=true]{background:#004C3F;color:#fff}
.re-par{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:12px;background:var(--tile-bg);border-radius:14px;padding:12px 14px}.re-par .hh-cta{margin-top:0}.re-par label.re-s{flex-basis:100%}.re-par input[type=text]{flex:1 1 260px;width:auto}.re-par-c{display:flex;gap:9px;align-items:center;font-size:14px;color:var(--text);margin-right:auto;cursor:pointer}.re-par-c input{width:19px;height:19px;accent-color:#004C3F}
.re-su{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;margin-top:18px}.re-su>div{min-width:0}.re-su h3{font:600 14px var(--font-outfit),sans-serif;color:var(--text);margin:0 0 4px}.re-ac{display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-radius:14px;padding:13px 16px;margin-top:14px;background:var(--tile-bg);color:var(--text);font-size:15px}.re-ac.t{background:#FFD56B;color:#3A2C00}.re-ac b{font-weight:600}
.re-li{display:flex;gap:11px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line-soft);font-size:14px;color:var(--text);line-height:1.45}.re-li>span{min-width:0;flex:1;overflow-wrap:anywhere;white-space:pre-line}.re-li small{display:block;font-size:12.5px;color:var(--text-3)}.re-li .re-k{flex-shrink:0}.re-li.ok>span{color:var(--text-3)}.re-su textarea{min-height:84px;margin-top:8px}.re-su .hh-cta{margin-top:8px}
@media(max-width:1100px){.re-su{grid-template-columns:minmax(0,1fr)}.re{grid-template-columns:repeat(2,minmax(0,1fr))}.re .w3,.re .w1{grid-column:1/-1}}
@media(max-width:700px){.re-fi{margin-left:0}.re{grid-template-columns:minmax(0,1fr)}.re .v,.re .w3,.re .w4,.re .w1{grid-column:1/-1}.re h1{font-size:34px}.re-l{grid-template-columns:26px minmax(0,1fr) 34px;row-gap:3px}.re-l .d{grid-column:2;grid-row:2}.re-l .p{grid-column:3;grid-row:2}.re-l .re-i{grid-column:3;grid-row:1}.re-ed{margin-left:0}.re-ph{grid-template-columns:22px 60px minmax(0,1fr) auto}.re-ph img{width:60px;height:46px}.re-ph .pi{grid-column:3}.re-ph .fl{grid-column:4;grid-row:1}.re-note{margin-left:0}}
`
const NOMS: Record<Changement, string> = { titre: 'Titre', description: 'Description', photos: 'Couverture et ordre', legendes: 'Légendes', equipements: 'Équipements', regles: 'Règles de la maison' }

function etat(l: Ligne, jour: string): { t: string; d: string; y?: boolean } {
  if (l.statut === 'remboursee') return { t: 'Remboursée', d: 'Rien à faire' }
  if (l.retractation_at) return { t: 'À rembourser', d: 'Le client a changé d’avis', y: true }
  if (l.demandes) return { t: 'Demande reçue', d: l.demandes > 1 ? `${l.demandes} demandes attendent ta réponse` : 'Une demande attend ta réponse', y: true }
  if (l.statut === 'attend_client') return { t: 'Attend le client', d: 'Il doit envoyer ses réponses et ses photos' }
  if (l.statut === 'livree') {
    if (l.feu_vert_at && !l.en_ligne_at) return { t: 'À mettre en ligne', d: 'Le client t’invite comme co-hôte sur Airbnb', y: true }
    if (l.point_at) return { t: 'Terminée', d: 'Livrée, point envoyé' }
    const p = jourDuPoint(l.livre_at!)
    return jour >= p ? { t: 'Point à écrire', d: 'Livrée il y a 30 jours', y: true } : { t: 'Livrée', d: `Point à écrire le ${jourLong(p)}` }
  }
  const d = `À livrer au plus tard le ${jourLong(limiteLivraison(l.recu_at!))}`
  return l.statut === 'a_relire' ? { t: 'À relire', d, y: true } : { t: 'À préparer', d, y: true }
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
  const aFaire = (lignes ?? []).filter(l => etat(l, jour).y), une = aFaire.find(l => l.statut === 'a_relire') ?? aFaire[aFaire.length - 1]
  const vendues = PLACES - offre.restantes, valides = (lignes ?? []).filter(l => l.statut !== 'remboursee').length
  return (
    <div className="re">
      <InlineStyle css={HH_CSS + CSS} />{dialog}
      <section className="hh-c hh-hero v"><div className="hh-hero-top"><p>Annonces Airbnb, à refaire ou à créer</p>
        <h1>{lignes === null ? <>La lecture <em>a échoué</em></> : une ? <>{aFaire.length} commande{aFaire.length > 1 ? 's' : ''} <em>{aFaire.length > 1 ? 'attendent' : 'attend'} ton passage</em></> : lignes.length ? <>Tout est <em>à jour</em></> : <>Ta première commande <em>arrivera ici</em></>}</h1>
        <p>{lignes === null ? 'La base ne répond pas, ou la migration 255 n’est pas encore passée. Recharge dans un instant.' : une ? `N° ${une.numero}, ${une.prenom}, annonce à ${une.creation ? 'créer' : 'refaire'} : ${etat(une, jour).t.toLowerCase()}. ${etat(une, jour).d}.` : offre.ouvert ? 'Les ventes sont ouvertes.' : 'Les ventes sont fermées : personne ne peut encore commander.'}</p></div>
        {une && une.id !== detail?.id && <div className="hh-hero-bottom"><Link className="hh-cta y" prefetch={false} href={`?n=${une.numero}`}>Ouvrir <ArrowRight size={14} weight="bold" /></Link></div>}
      </section>
      <section className="hh-c st"><p className="hh-lab">Places à {euros(PRIX.lancement)}</p><p className="hh-big">{offre.restantes}<small>restante{offre.restantes > 1 ? 's' : ''}</small></p><div className="re-p">{Array.from({ length: PLACES }, (_, i) => <i key={i} className={i < vendues ? 'on' : ''} />)}</div><p className="re-s">Commandes payées, remboursées exclues</p></section>
      <section className="hh-c st"><p className="hh-lab">Ventes</p><p className="hh-ct">{offre.ouvert ? 'Ouvertes' : 'Fermées'}</p>{valides > 0 && <p className="re-s" style={{ marginTop: 6 }}>{depuisAnalyse} sur {valides} {valides > 1 ? 'viennent' : 'vient'} du bloc après la note</p>}<button className={`hh-cta ${offre.ouvert ? 'l' : 'g'}`} onClick={basculer} disabled={occupe || lignes === null}>{offre.ouvert ? 'Fermer les ventes' : 'Ouvrir les ventes'}</button></section>
      {!!lignes?.length && <section className="hh-c w4"><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}><h2>Les commandes</h2><div className="re-fi">{([['tout', 'Toutes'], ['refaire', 'À refaire'], ['creer', 'À créer']] as const).map(([k, t]) => <button key={k} aria-pressed={type === k} onClick={() => setType(k)}>{t} · {choisir(lignes, k).length}</button>)}</div></div><div style={{ marginTop: 8 }}>{!choisir(lignes, type).length && <p className="re-t" style={{ padding: '12px 0' }}>Aucune commande de ce type pour l’instant.</p>}{choisir(lignes, type).map(l => { const e = etat(l, jour); return <Link key={l.id} className={`re-r${l.id === detail?.id ? ' on' : ''}`} prefetch={false} href={`?n=${l.numero}`}><span className="n">{l.numero}</span><span className="x"><b>{l.prenom}</b><span className="re-s"><span className={`re-ty${l.creation ? ' c' : ''}`}>{l.creation ? 'À créer' : 'À refaire'}</span>{e.d}</span></span><span className={`re-g${e.y ? ' y' : ''}`}>{e.t}</span></Link> })}</div></section>}
      {detail && <Commande d={detail} parrainage={parrainage} faire={faire} confirm={confirm} occupe={occupe} jour={jour} />}
      <MonLien lien={parrainage} faire={faire} occupe={occupe} key={parrainage ?? ''} />
    </div>
  )
}

const choisir = (l: Ligne[], k: 'tout' | 'refaire' | 'creer') => (k === 'tout' ? l : l.filter(x => x.creation === (k === 'creer')))

type Faire = (f: () => Promise<{ ok: true } | { error: string }>, bien: string) => Promise<boolean>
/** Lien de parrainage Airbnb de Jason : privé, à copier quand il veut */
function MonLien({ lien, faire, occupe }: { lien: string | null; faire: Faire; occupe: boolean }) {
  const toast = useToast(), [v, setV] = useState(lien ?? ''), [ouvert, setOuvert] = useState(!lien)
  return <section className="hh-c w4"><h2>Ton lien de parrainage Airbnb</h2><p className="re-s" style={{ marginTop: 5 }}>Toi seul le vois ici. Il part seulement dans les messages que tu envoies, jamais sur le site.</p>
    <div className="re-par">{ouvert ? <><input type="text" inputMode="url" autoComplete="off" aria-label="Ton lien de parrainage" placeholder="https://www.airbnb.fr/…" value={v} onChange={e => setV(e.target.value)} /><button className="hh-cta g" disabled={occupe || v.trim() === (lien ?? '')} onClick={() => faire(() => enregistrerParrainage(v), v.trim() ? 'Lien enregistré' : 'Lien retiré')}>Enregistrer</button>{lien && <button className="hh-cta l" onClick={() => { setV(lien); setOuvert(false) }}>Annuler</button>}</>
      : <><span className="re-t" style={{ marginRight: 'auto', minWidth: 0 }}>{lien}</span><button className="hh-cta g" onClick={async () => { try { await navigator.clipboard.writeText(lien!); toast.success('Lien copié') } catch { toast.error('La copie n’a pas marché. Réessaie.') } }}><Copy size={15} />Copier</button><button className="hh-cta l" onClick={() => setOuvert(true)}>Changer</button></>}</div>
  </section>
}

function Commande({ d, parrainage, faire, confirm, occupe, jour }: { d: Detail; parrainage: string | null; faire: Faire; confirm: ReturnType<typeof useConfirm>['confirm']; occupe: boolean; jour: string }) {
  const toast = useToast()
  const [b, setB] = useState(d.brouillon), [coches, setCoches] = useState(d.coches), [mot, setMot] = useState(d.mot), [point, setPoint] = useState(d.point ?? ''), [lien, setLien] = useState(''), [message, setMessage] = useState(() => { const m = messageInvitation({ prenom: d.prenom, creation: d.creation, url: d.page }); return parrainage ? avecParrainage(m, parrainage, true) : m })
  // Lien changé en bas de page : le message ouvert suit, sans perdre les retouches
  const [lienVu, setLienVu] = useState(parrainage)
  if (lienVu !== parrainage) { setLienVu(parrainage); setMessage(m => { const base = lienVu ? avecParrainage(m, lienVu, false) : m; return parrainage ? avecParrainage(base, parrainage, true) : base }) }
  const [ouvert, setOuvert] = useState<Changement | null>(null), [modifie, setModifie] = useState(false)
  useEffect(() => { if (!modifie) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f) }, [modifie])
  const changer = (m: Partial<Brouillon>, c: Changement) => { setB(x => x && { ...x, ...m }); setCoches(x => ({ ...x, [c]: false })); setModifie(true) }
  const sauver = async () => { const ok = !!b && await faire(() => enregistrer(d.id, { brouillon: b, coches, mot }), 'Enregistré'); if (ok) setModifie(false); return ok }
  const copier = async (t: string, quoi: string) => { try { await navigator.clipboard.writeText(t); toast.success(`${quoi} copié`) } catch { toast.error('La copie n’a pas marché. Réessaie.') } }
  const r = d.reponses
  const remb = d.statut !== 'remboursee' && <button className="hh-cta l" disabled={occupe} onClick={async () => { if (await confirm({ title: 'Rembourser', message: `${euros(d.prix)} repartent sur la carte de ${d.prenom}. Un e-mail le prévient. On ne peut pas revenir en arrière.`, confirmLabel: `Rembourser ${euros(d.prix)}`, danger: true })) await faire(() => rembourser(d.id), 'Remboursement parti') }}>Rembourser {euros(d.prix)}</button>
  const infos = <><p className="re-s" style={{ marginTop: 6, overflowWrap: 'anywhere' }}>{d.email}</p><div className="re-bt">{d.annonce ? <a className="hh-cta l" href={d.annonce} target="_blank" rel="noopener noreferrer">Voir l’annonce en ligne</a> : <p className="re-g y" style={{ textAlign: 'center' }}>Annonce à créer</p>}<button className="hh-cta l" onClick={() => copier(d.page, 'Lien du client')}><Copy size={15} />Lien du client</button>{remb}</div></>
  const suivi = <SuiviCommande d={d} faire={faire} occupe={occupe} />
  const tete = `Commande n° ${d.numero}, annonce à ${d.creation ? 'créer' : 'refaire'}`
  // Création : utile dès le paiement. Refonte : après l'envoi du rapport.
  const inviter = (d.creation || d.statut === 'livree') && !d.en_ligne_at && <section className="hh-c w4">
    <h2>{d.creation ? 'Son compte Airbnb et ton invitation' : 'Ton invitation comme co-hôte'}</h2>
    <p className="re-t" style={{ marginTop: 6 }}>{d.invitation_at ? `Message envoyé le ${jourLong(d.invitation_at.slice(0, 10))}. Tu peux le renvoyer.` : d.creation ? 'À envoyer dès maintenant : il crée son compte et son annonce, puis t’invite. Toi, tu fais le reste.' : 'À envoyer s’il ne t’a pas encore invité. Les mêmes étapes sont déjà sur sa page de commande.'}</p>
    <textarea aria-label="Message au client" style={{ marginTop: 12, minHeight: 420 }} maxLength={4000} value={message} onChange={e => setMessage(e.target.value)} />
    {d.creation && <div className="re-par">{parrainage ? <label className="re-par-c"><input type="checkbox" checked={message.includes(parrainage)} onChange={e => setMessage(m => avecParrainage(m, parrainage, e.target.checked))} />Avec mon lien de parrainage</label> : <span className="re-s">Colle ton lien de parrainage en bas de cette page pour le mettre dans ce message.</span>}</div>}
    <div className="hh-chips"><button className="hh-cta g" disabled={occupe || message.trim().length < 30} onClick={async () => { if (await confirm({ title: 'Envoyer le message', message: `${d.prenom} le reçoit par e-mail à ${d.email}.`, confirmLabel: 'Envoyer' })) await faire(() => envoyerInvitation(d.id, message), 'Message envoyé') }}><PaperPlaneTilt size={15} />{d.invitation_at ? 'Renvoyer par e-mail' : 'Envoyer par e-mail'}</button><button className="hh-cta l" onClick={() => copier(message, 'Message')}><Copy size={15} />Copier</button></div>
  </section>
  const cote = (enfants?: React.ReactNode) => <section className="hh-c w1"><h2>{enfants ? 'Avant d’envoyer' : d.prenom}</h2>{enfants}{infos}</section>

  if (!r || d.retractation_at || d.statut === 'remboursee') return <>{suivi}<section className="hh-c w3"><p className="hh-lab">{tete}</p><h2 style={{ marginTop: 6 }}>{d.statut === 'remboursee' ? 'Remboursée' : d.retractation_at ? 'Le client a changé d’avis : rembourse-le' : 'J’attends ses réponses et ses photos'}</h2><p className="re-t" style={{ marginTop: 8 }}>{d.statut === 'remboursee' ? 'Rien à faire.' : d.retractation_at ? 'La loi te donne 14 jours après sa demande. Le remboursement part de Stripe.' : 'Une relance part toute seule 3 jours après le paiement.'}</p></section>{cote()}{d.statut !== 'remboursee' && !d.retractation_at && inviter}</>

  const reponses = <dl className="re-q">{([...(r.creation ? [] : [['Titre actuel', r.titre], ['Description actuelle', r.description || 'Aucune']] as const), ['Où il est', r.lieu], ['Pièces et lits', r.couchages], ['Arrivée', r.arrivee], [r.creation ? 'Voyageurs qu’il aimerait accueillir' : 'Voyageurs', r.voyageurs], [r.creation ? 'Règles qu’il veut poser' : 'Règles affichées', r.regles || 'Pas données'], [r.creation ? 'Équipements sur place' : 'Équipements oubliés', equipementsOublies(r).join(', ') || 'Aucun']] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="re-t">{v}</dd></div>)}</dl>
  if (!b) return <>
    {suivi}
    <section className="hh-c w3"><p className="hh-lab">{tete}</p><h2 style={{ marginTop: 6 }}>À préparer avec Claude</h2><p className="re-t" style={{ marginTop: 8 }}>1. Télécharge les photos numérotées. 2. Copie la consigne. 3. Colle les deux dans une conversation Claude Code sur ton site. Le brouillon arrive ici, prêt à relire.</p>
      <div className="hh-chips"><button className="hh-cta g" onClick={() => telechargerPlanches(d.numero, d.urls).catch(() => toast.error('Les photos ne se téléchargent pas. Recharge la page et réessaie.'))}><DownloadSimple size={15} />Photos numérotées</button><button className="hh-cta l" onClick={() => copier(`Prépare la ${d.creation ? 'création' : 'refonte'} n° ${d.numero}. Suis docs/claude/refonte-annonce.md, partie « Préparer une commande ». Les photos numérotées sont jointes.`, 'Consigne')}><Copy size={15} />Copier la consigne</button></div>
      <h2 style={{ marginTop: 26 }}>Ses réponses</h2>{reponses}</section>{cote()}{inviter}</>

  const lu = lireBrouillon(b, d.photos.length)!, n = notes(r, d.photos, lu.b), bloc = blocages(lu.erreurs, coches, mot), livree = d.statut === 'livree'
  const note = CHANGEMENTS.reduce((t, c) => t + (coches[c] ? n.points[c] : 0), n.avant.score)
  const AV: Record<Changement, [string, string]> = {
    titre: [r.titre, b.titres[0] ?? ''], description: [`${r.description.length} caractères`, `${b.description.length} caractères, ${b.description.split(/\n{2,}/).length} paragraphes`],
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
    {suivi}
    <section className="hh-c w3">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 22px', alignItems: 'center', marginBottom: 12 }}><div><p className="hh-lab">{tete}</p><h2>{d.prenom}</h2></div><div className="re-note">{r.creation ? <em>{note}<span className="re-s"> / 100</span></em> : <>{n.avant.score} <em>→ {note}</em></>} {note !== n.apres.score && <span className="re-s" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>{n.apres.score} quand tout est coché</span>}</div></div>
      {CHANGEMENTS.map(c => <div className="re-c" key={c}><div className="re-l"><button className="re-k" role="checkbox" aria-checked={!!coches[c]} aria-label={`${NOMS[c]} relu`} onClick={() => { setCoches({ ...coches, [c]: !coches[c] }); setModifie(true) }}>{coches[c] && <Check size={14} weight="bold" />}</button><b>{NOMS[c]}</b><span className="d">{!(r.creation && ['titre', 'description', 'photos', 'legendes'].includes(c)) && <span className="re-s" style={{ display: 'block' }}>{AV[c][0]}</span>}{AV[c][1]}</span><span className="p" style={n.points[c] ? undefined : { color: 'var(--text-3)', fontWeight: 400 }}>{n.points[c] ? `${n.points[c] > 0 ? '+' : ''}${n.points[c]}` : c === 'regles' ? 'hors note' : '0'}</span><button className="re-i" aria-label={`Modifier : ${NOMS[c]}`} aria-expanded={ouvert === c} onClick={() => setOuvert(ouvert === c ? null : c)}><PencilSimple size={15} /></button></div>{ouvert === c && <div className="re-ed">{editeur[c]}</div>}</div>)}
      <div className="re-mot"><label className="re-s" htmlFor="re-mot">Ton mot au client (obligatoire, jamais rempli par l’IA)</label><textarea id="re-mot" style={{ marginTop: 8 }} value={mot} maxLength={1500} onChange={e => { setMot(e.target.value); setModifie(true) }} placeholder="Ce que tu changerais en premier chez lui, et pourquoi." /></div>
      <details style={{ marginTop: 18 }}><summary className="re-t" style={{ cursor: 'pointer' }}>Relire ses réponses</summary>{reponses}</details>
    </section>
    {cote(<>
      <div style={{ marginTop: 8 }}>{bloc.length ? bloc.map(x => <div className="re-al" key={x}><LockSimple size={16} />{x}</div>) : <div className="re-al"><Check size={16} weight="bold" />Tout est relu</div>}{b.aVerifier.map(x => <div className="re-al" key={x}><Question size={16} weight="bold" />À vérifier : {x}</div>)}</div>
      <div className="re-bt">
        <button className="hh-cta g" onClick={sauver} disabled={occupe || !modifie}>{modifie ? 'Enregistrer' : 'Enregistré'}</button>
        <a className="hh-cta l" href={`/dashboard/admin/refontes/apercu/${d.id}`}><Eye size={15} />Voir le rapport</a>
        {!livree && <button className="hh-cta y" disabled={occupe || !!bloc.length} onClick={async () => { if (!(await confirm({ title: 'Envoyer au client', message: `${d.prenom} reçoit un e-mail avec ton mot et le lien de son rapport.`, confirmLabel: 'Envoyer' }))) return; if (modifie && !(await sauver())) return; await faire(() => livrer(d.id), 'Rapport envoyé') }}><PaperPlaneTilt size={15} />Envoyer au client</button>}
      </div>
      {livree && d.feu_vert_at && !d.en_ligne_at && <div className="re-mot"><p className="re-t"><b style={{ fontWeight: 600 }}>À mettre en ligne en co-hôte</b>{'\n'}Accepte son invitation sur Airbnb. Colle les textes depuis « Voir le rapport ». Ne touche à rien d’autre.</p>{!d.annonce && <input type="text" aria-label="Lien de l’annonce publiée" placeholder="https://www.airbnb.fr/rooms/…" style={{ marginTop: 10 }} value={lien} onChange={e => setLien(e.target.value)} />}<button className="hh-cta g" disabled={occupe || (!d.annonce && !lien.trim())} onClick={async () => { if (await confirm({ title: 'Annonce en ligne', message: `${d.prenom} reçoit un e-mail pour vérifier son annonce et retirer ton accès. Retire-toi aussi de ton côté.`, confirmLabel: 'C’est en ligne' })) await faire(() => mettreEnLigne(d.id, lien), 'Client prévenu') }}>C’est en ligne</button></div>}
      {livree && <div className="re-mot"><p className="re-s">{d.point_at ? 'Le point à 30 jours est parti' : jour >= jourDuPoint(d.livre_at!) ? 'C’est le jour du point : relis l’annonce en ligne, puis écris' : `Point à écrire le ${jourLong(jourDuPoint(d.livre_at!))}`}</p>{d.point_at ? <p className="re-t" style={{ marginTop: 6 }}>{d.point}</p> : <><textarea aria-label="Ton point à 30 jours" style={{ marginTop: 8 }} value={point} onChange={e => setPoint(e.target.value)} placeholder="Ce qui est bien en place, et ce que tu ajusterais." /><button className="hh-cta g" disabled={occupe || point.trim().length < 30} onClick={async () => { if (await confirm({ title: 'Envoyer le point', message: `${d.prenom} le reçoit par e-mail.`, confirmLabel: 'Envoyer' })) await faire(() => envoyerPoint(d.id, point), 'Point envoyé') }}>Envoyer le point</button></>}</div>}
    </>)}
    {inviter}
  </>
}
