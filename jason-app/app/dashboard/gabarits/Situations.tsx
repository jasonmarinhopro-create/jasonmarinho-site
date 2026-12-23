'use client'

// « Un imprévu ? » (24/12/2026) : les messages dont on a besoin un jour. Les 8
// plus courants et ceux de l'hôte d'abord, puis toute la liste (recherche,
// thèmes, favoris). Remplace l'ancienne bibliothèque « Tous les modèles ».
import { useEffect, useRef, useState } from 'react'
import { ArrowCounterClockwise, CalendarPlus, CaretDown, CaretUp, ChatCircleText, Check, Clock, Drop, MagnifyingGlass, Moon, PencilSimple, SpeakerHigh, Star, Suitcase, Thermometer, Translate, WifiSlash } from '@phosphor-icons/react/dist/ssr'
import { createClient } from '@/lib/supabase/client'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import Envoyer from '@/components/messages/Envoyer'
import BulleRemplir, { completer } from '@/components/messages/BulleRemplir'
import EditeurMessage from '@/components/messages/EditeurMessage'
import { remplir, valeurs } from '@/lib/messages/compose'
import type { MessagesLogement } from '@/lib/messages/load'
import type { StayForMessages } from '@/lib/messages/sequence'
import { LANGUES, estPerso, nomInfo, type Langue, type TexteHote } from '@/lib/messages/textes'
import { markStepIfNotYet } from '@/lib/onboarding/client'
import { enregistrerVersion, mettreFavori, oublierVersion } from './messages-actions'
import { PLATEFORME, trouver } from './MessagesView'

export interface Modele { id: string; titre: string; titreOrigine: string; categorie: string; note: string | null; modifie: boolean; favori: boolean; fr: string; en: string | null; pt: string | null }

const COURANTS: [string, string, React.ElementType][] = [
  ['Wi-Fi en panne', 'Le Wi-Fi ne marche pas', WifiSlash], ['Confirmation late check-out accordé', 'Départ plus tard', Clock],
  ['Plainte pour le bruit', 'Trop de bruit', SpeakerHigh], ["Oubli d'effets personnels", 'Un objet oublié', Suitcase],
  ['Problème chauffage / climatisation', 'Chauffage en panne', Thermometer], ['Check-in Tardif', 'Arrivée tardive', Moon],
  ['Voyageur signale un dégât préexistant', 'Un dégât dans le logement', Drop], ['Prolongation de séjour', 'Rester plus longtemps', CalendarPlus],
]
const THEMES: Record<string, string> = {
  confirmation: 'Réservation', airbnb: 'Réservation', checkin: 'Arrivée', bienvenue: 'Bienvenue', probleme: 'Problème', extra: 'Pendant le séjour', saisonnier: 'Saisons',
  upsell: 'Services en plus', checkout: 'Départ', avis: 'Avis', securite: 'Caution et sécurité', conciergerie: 'Conciergerie', autre: 'Autres',
}
const themeDe = (c: string) => THEMES[c] ?? 'Autres'
const plat = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Situations({ modeles: depart, textes, stays, logements, hote, today, toutVoir, categorie }: {
  modeles: Modele[]; textes: TexteHote[]; stays: StayForMessages[]; logements: MessagesLogement[]; hote: string | null; today: string; toutVoir: boolean; categorie: string | null
}) {
  const [modeles, setModeles] = useState(depart)
  const [tout, setTout] = useState(toutVoir)
  const [theme, setTheme] = useState<string | null>(categorie ? themeDe(categorie) : null)
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState<string | null>(null)
  const bloc = useRef<HTMLElement>(null)
  // Venu du calendrier ou d'un ancien lien : la liste est ce qu'il cherche
  useEffect(() => { if (toutVoir) bloc.current?.scrollIntoView({ block: 'start' }) }, [toutVoir])

  const persos: Modele[] = textes.filter(t => estPerso(t.cle) && !t.ancrage && t.actif && t.contenu).map(t => ({
    id: t.cle, titre: t.titre ?? 'Mon message', titreOrigine: '', categorie: 'perso', note: t.note, modifie: false, favori: false, fr: t.contenu!, en: t.contenu_en, pt: t.contenu_pt,
  }))
  const cherche = plat(q.trim())
  const base = [...persos, ...modeles]
  const liste = base.filter(m => (cherche ? plat(`${m.titre} ${m.titreOrigine} ${COURANTS.find(c => c[0] === m.titreOrigine)?.[1] ?? ''} ${m.fr}`).includes(cherche) : true)
    && (cherche || !theme || (theme === 'Favoris' ? m.favori : theme === 'Mes versions' ? m.modifie || m.categorie === 'perso' : themeDe(m.categorie) === theme)))
  if (cherche) liste.sort((a, b) => Number(plat(b.titre).includes(cherche)) - Number(plat(a.titre).includes(cherche)))
  const themes = [...(modeles.some(m => m.favori) ? ['Favoris'] : []), ...(persos.length || modeles.some(m => m.modifie) ? ['Mes versions'] : []), ...new Set(Object.values(THEMES))]
    .filter(t => t === 'Favoris' || t === 'Mes versions' || modeles.some(m => themeDe(m.categorie) === t))
  const enListe = tout || !!cherche
  const actif = base.find(m => m.id === ouvert) ?? null
  const changer = (id: string, x: Partial<Modele>) => setModeles(prev => prev.map(m => m.id === id ? { ...m, ...x } : m))
  const panneau = (m: Modele) => <Panneau key={m.id} m={m} stays={stays} logements={logements} hote={hote} today={today} onChange={x => changer(m.id, x)} />

  return (
    <section className="jr-c" ref={bloc} style={{ scrollMarginTop: 'calc(var(--header-h, 64px) + 10px)' }}>
      <div className="me-hh"><h2>Un imprévu ?</h2>
        <label className="me-sr"><MagnifyingGlass size={17} /><input type="search" aria-label="Chercher un message" placeholder="Wi-Fi, bruit, retard…" value={q} onChange={e => { setQ(e.target.value); setOuvert(null) }} /></label></div>
      {!enListe ? <>
        <div className="me-si">
          {[...persos.map(m => ({ id: m.id, nom: m.titre, Icon: ChatCircleText as React.ElementType })), ...COURANTS.flatMap(([t, nom, Icon]) => { const m = modeles.find(x => x.titreOrigine === t); return m ? [{ id: m.id, nom, Icon }] : [] })].map(({ id, nom, Icon }) => (
            <button type="button" key={id} className={ouvert === id ? 'on' : ''} aria-expanded={ouvert === id} onClick={() => setOuvert(o => o === id ? null : id)}><Icon size={22} />{nom}</button>
          ))}
        </div>
        {actif && <div style={{ marginTop: 12 }}>{panneau(actif)}</div>}
      </> : <>
        {!cherche && <div className="me-ch" style={{ margin: '14px 0' }}>{['Tous', ...themes].map(t => { const on = t === 'Tous' ? !theme : theme === t; return <button type="button" key={t} className={`jc-chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => { setTheme(t === 'Tous' ? null : t); setOuvert(null) }}>{t}</button> })}</div>}
        <div style={{ marginTop: 10 }}>{liste.map(m => (
          <div className="me-li" key={m.id}>
            <button type="button" aria-expanded={ouvert === m.id} onClick={() => setOuvert(o => o === m.id ? null : m.id)}><span><b>{m.titre}</b><small>{m.categorie === 'perso' ? 'Ton message' : themeDe(m.categorie)}{m.modifie ? ', ta version' : ''}</small></span>{m.favori && <Star size={15} weight="fill" />}{ouvert === m.id ? <CaretUp size={16} /> : <CaretDown size={16} />}</button>
            {ouvert === m.id && panneau(m)}
          </div>
        ))}</div>
        {!liste.length && <p className="me-sub" style={{ padding: '10px 0' }}>Aucun message trouvé. Essaie un autre mot, ou écris le tien dans « Mes textes ».</p>}
      </>}
      {!cherche && <button type="button" className="jc-lnk" style={{ marginTop: 10 }} onClick={() => { setTout(t => !t); setTheme(null); setOuvert(null) }}>{tout ? 'Revenir aux plus courants' : 'Voir tous les autres messages'}</button>}
    </section>
  )
}

/** Ce que l'hôte a déjà tapé pour ce logement (gardé dans son navigateur, comme avant) */
const memoire = (id: string | undefined): Record<string, string> => { if (!id) return {}; try { return JSON.parse(localStorage.getItem(`gabarit-memory-${id}`) ?? '{}') } catch { return {} } }
const PERSONNEL = /pr[ée]nom|name|date|jour|heure|time|montant|amount|objet|nombre/i

function Panneau({ m, stays, logements, hote, today, onChange }: { m: Modele; stays: StayForMessages[]; logements: MessagesLogement[]; hote: string | null; today: string; onChange: (x: Partial<Modele>) => void }) {
  const proches = [...stays].filter(s => s.dateDepart >= today).concat(stays.filter(s => s.dateDepart < today)).sort((a, b) => Number(a.dateDepart < today) - Number(b.dateDepart < today) || a.dateArrivee.localeCompare(b.dateArrivee)).slice(0, 6)
  const [pour, setPour] = useState<string | null>(proches[0]?.key ?? null)
  const [langue, setLangue] = useState<Langue>('fr')
  const [tape, setTape] = useState<Record<string, string>>({})
  const [texte, setTexte] = useState<string | null>(null)
  const [edite, setEdite] = useState(false)
  const [garder, setGarder] = useState(false)
  const [titre, setTitre] = useState(m.titre)
  const [note, setNote] = useState(m.note ?? '')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const boite = useRef<HTMLDivElement>(null)
  const { confirm: ask, dialog } = useConfirm()
  const perso = m.categorie === 'perso'
  const stay = proches.find(s => s.key === pour) ?? null
  const lg = stay ? trouver(logements, stay.logementNom) : logements.length === 1 ? logements[0] : null
  useEffect(() => { setTape(memoire(lg?.id)) }, [lg?.id])

  const brut = texte ?? m[langue] ?? ''
  const vals = valeurs(stay, lg, hote, m.categorie === 'checkout' ? 'depart' : 'arrivee', langue)
  const morceaux = remplir(brut, vals)
  const vides = [...new Set(morceaux.filter(x => x.t === 'trou' && !tape[x.v]?.trim()).map(x => x.v))]
  const changerLangue = (l: Langue) => { setLangue(l); setTexte(null); if (!m[l]) setEdite(true) }

  async function fini() {
    if (!garder || perso) { setEdite(false); return }
    if (!brut.trim()) { setInfo('Le message est vide.'); return }
    setBusy(true); setInfo('')
    const cle = langue === 'fr' ? 'content' : langue === 'en' ? 'content_en' : 'content_pt'
    const r = await enregistrerVersion(m.id, { [cle]: brut, title: titre, notes: note }).catch(() => ({ error: 'réseau' }))
    setBusy(false)
    if (r.error) { setInfo("Ce n'est pas enregistré. Réessaie."); return }
    onChange({ [langue]: brut, titre: titre.trim() || m.titre, note: note.trim() || null, modifie: true })
    setTexte(null); setEdite(false); setGarder(false); setInfo('Ta version est enregistrée.')
    void markStepIfNotYet('gabarit')
  }
  async function origine() {
    if (!(await ask({ message: 'Ta version de ce message sera effacée, dans toutes les langues.', confirmLabel: "Revenir au texte d'origine" }))) return
    const r = await oublierVersion(m.id).catch(() => ({ error: 'réseau' }))
    if (r.error) setInfo("Ce n'est pas passé. Réessaie."); else window.location.assign('/dashboard/gabarits?vue=modeles')
  }
  async function favori() {
    const on = !m.favori
    onChange({ favori: on })
    const r = await mettreFavori(m.id, on).catch(() => ({ error: 'réseau' }))
    if (r.error) { onChange({ favori: !on }); setInfo("Ce n'est pas enregistré. Réessaie.") }
  }
  function envoye(par: string) {
    if (lg) try {
      const neuf = Object.fromEntries(Object.entries(tape).filter(([k, v]) => v.trim() && !PERSONNEL.test(k)))
      localStorage.setItem(`gabarit-memory-${lg.id}`, JSON.stringify({ ...memoire(lg.id), ...neuf }))
    } catch {}
    setInfo(par === 'copie' ? 'Message copié.' : 'Message ouvert, il ne te reste qu\'à l\'envoyer.')
    if (!perso) void createClient().rpc('increment_copy_count', { template_id: m.id }).then(() => {}, () => {})
  }
  return (
    <div className="me-pa me-on" ref={boite}>
      {dialog}
      {!edite && proches.length > 0 && <div className="me-ch"><span>Pour</span>{proches.map(s => <button type="button" key={s.key} className={`jc-chip${pour === s.key ? ' on' : ''}`} aria-pressed={pour === s.key} onClick={() => setPour(s.key)}>{s.prenom ?? s.logementNom}</button>)}<button type="button" className={`jc-chip${pour === null ? ' on' : ''}`} aria-pressed={pour === null} onClick={() => setPour(null)}>Quelqu&apos;un d&apos;autre</button></div>}
      {m.note && !edite && <div className="me-nt"><b>Ta note :</b> {m.note}</div>}
      {edite ? <>
        <EditeurMessage key={langue} brut={brut} valeurs={vals} label="Texte du message" onChange={setTexte} />
        {!perso && <label className="me-kp" style={{ justifyContent: 'flex-start', margin: 0 }}><input type="checkbox" checked={garder} onChange={e => setGarder(e.target.checked)} />Garder ce texte pour les prochaines fois</label>}
        {garder && <div className="me-2"><label className="me-f">Son nom<input value={titre} maxLength={120} onChange={e => setTitre(e.target.value)} /></label><label className="me-f">Une note pour toi (facultatif)<input value={note} maxLength={1000} onChange={e => setNote(e.target.value)} /></label></div>}
        <div className="me-one"><button type="button" className="jc-cta g" disabled={busy} onClick={() => void fini()}><Check size={17} />{busy ? 'Un instant…' : garder ? 'Enregistrer' : 'Terminé'}</button></div>
      </> : <>
        <BulleRemplir morceaux={morceaux} tape={tape} onTape={(k, v) => setTape(t => ({ ...t, [k]: v }))} />
        <Envoyer key={pour ?? ''} prenom={stay?.prenom} tel={stay?.tel} email={stay?.email} plateforme={stay ? PLATEFORME[stay.platform] : null} sujet="Votre séjour" texte={completer(morceaux, tape)} onSent={envoye}
          avant={() => { if (!vides.length) return true; setInfo(`Il manque : ${vides.map(nomInfo).join(', ')}.`); boite.current?.querySelector<HTMLInputElement>('input[data-trou]')?.focus(); return false }}
          plus={[
            { label: 'Modifier le texte', Icon: PencilSimple, onClick: () => { setInfo(''); setEdite(true) } },
            ...LANGUES.filter(x => x.key !== langue && (m[x.key] || !perso)).map(x => ({ label: x.key === 'fr' ? 'Revenir au français' : m[x.key] ? `Passer en ${x.nom}` : `Écrire en ${x.nom}`, Icon: Translate, onClick: () => changerLangue(x.key) })),
            ...(perso ? [] : [{ label: m.favori ? 'Retirer des favoris' : 'Mettre en favori', Icon: Star, onClick: () => void favori() }]),
            ...(m.modifie ? [{ label: "Texte d'origine", Icon: ArrowCounterClockwise, onClick: () => void origine() }] : []),
          ]} />
      </>}
      {info && <p role="status" style={{ fontSize: 13.5, color: 'var(--text-2)' }}>{info}</p>}
    </div>
  )
}
