'use client'

// « Mes textes » (24/12/2026, maquette validée par Jason) : les 5 messages l'un
// sous l'autre, puis ceux que l'hôte ajoute. On modifie le message tel que le
// voyageur le recevra. Pas de « boîte à clés » ni de « serrure à code » : l'hôte
// écrit avec ses mots comment on entre (fiche logement, « acces_instructions »).
import { useEffect, useRef, useState } from 'react'
import { ArrowCounterClockwise, CalendarCheck, CaretLeft, ChatCircleText, HandWaving, Key, NotePencil, Plus, SignOut, Star, Tag, Translate, Trash } from '@phosphor-icons/react/dist/ssr'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import EditeurMessage, { type EditeurRef } from '@/components/messages/EditeurMessage'
import MenuPlus from '@/components/messages/MenuPlus'
import { coteDe, textesDe, valeurs, type MessageSources } from '@/lib/messages/compose'
import type { MessagesData, MessagesLogement } from '@/lib/messages/load'
import { MOMENTS, MOMENT_BY_KEY, addDays, type MomentKey, type MomentSetting, type StayForMessages } from '@/lib/messages/sequence'
import { IDEES, INFOS, LANGUES, QUANDS, TEXTES, estPerso, lireQuand, quandDe, quandLabel, type Langue, type TexteHote } from '@/lib/messages/textes'
import { markStepIfNotYet } from '@/lib/onboarding/client'
import { enregistrerTexte, garderInfoLogement, saveMomentSetting, supprimerTexte } from './messages-actions'
import { trouver, type Sources } from './MessagesView'

const ICONES: Record<MomentKey, React.ElementType> = { 'avant-arrivee': CalendarCheck, 'veille-arrivee': Key, arrivee: HandWaving, 'veille-depart': SignOut, avis: Star }
const COL: Record<Langue, 'contenu' | 'contenu_en' | 'contenu_pt'> = { fr: 'contenu', en: 'contenu_en', pt: 'contenu_pt' }
const ENTREE = /\[comment on entre\]/i
const vierge = (cle: string): TexteHote => ({ cle, titre: null, contenu: null, contenu_en: null, contenu_pt: null, note: null, ancrage: null, decalage: null, actif: true })
type Brouillon = { textes: Partial<Record<Langue, string>>; titre?: string; quand?: string; note?: string; acces: Record<string, string> }
const RIEN: Brouillon = { textes: {}, acces: {} }

export default function TextesView(p: MessagesData & { sources: Sources; today: string; scopeNom: string | null; scopeChip: React.ReactNode }) {
  const [textes, setTextes] = useState(p.textes)
  const [reglages, setReglages] = useState<MomentSetting[]>(p.settings)
  const [logements, setLogements] = useState(p.logements)
  const [cle, setCle] = useState<string>('veille-arrivee')
  const [ouvert, setOuvert] = useState(false)
  const [ajout, setAjout] = useState(false)
  const [langue, setLangue] = useState<Langue>('fr')
  const [b, setB] = useState<Brouillon>(RIEN)
  const [version, setVersion] = useState(0)
  const [infos, setInfos] = useState(false)
  const [noteOuverte, setNoteOuverte] = useState(false)
  const [tousLog, setTousLog] = useState(false)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<{ ok: boolean; t: string } | null>(null)
  const editeur = useRef<EditeurRef>(null), haut = useRef<HTMLElement>(null)
  const { confirm: ask, dialog } = useConfirm()

  const src: MessageSources = { ...p.sources, settings: reglages, textes }
  const def = MOMENT_BY_KEY[cle as MomentKey], perso = estPerso(cle)
  const ligne = textes.find(t => t.cle === cle) ?? vierge(cle)
  const neuf = perso && !textes.some(t => t.cle === cle)
  const persos = textes.filter(t => estPerso(t.cle))
  const change = neuf || Object.keys(b.textes).length > 0 || b.titre !== undefined || b.quand !== undefined || b.note !== undefined || Object.keys(b.acces).length > 0
  useEffect(() => {
    if (!change) return
    const f = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', f)
    return () => window.removeEventListener('beforeunload', f)
  }, [change])

  // L'aperçu se fait avec un vrai voyageur si l'hôte en a un, sinon Camille
  const reel = p.stays.find(s => s.prenom && s.dateArrivee >= p.today) ?? p.stays.find(s => s.prenom)
  const lg0 = (reel && trouver(logements, reel.logementNom)) ?? logements[0] ?? null
  const stay: StayForMessages = reel ?? { key: '', prenom: 'Camille', logementNom: lg0?.nom ?? 'Studio du Port', dateArrivee: addDays(p.today, 3), dateDepart: addDays(p.today, 6), platform: 'airbnb' }
  const avecAcces = (l: MessagesLogement): MessagesLogement => b.acces[l.id] === undefined ? l : { ...l, infos_pratiques: { ...(l.infos_pratiques ?? {}), acces_instructions: b.acces[l.id] } }
  const lgVu = lg0 ? avecAcces(lg0) : null
  const origine = textesDe(src, cle, stay.platform)
  const brut = b.textes[langue] ?? origine?.[langue] ?? ''
  const vals = valeurs(stay, lgVu, src.hostFullName, coteDe(src, cle), langue)
  const montres = tousLog ? logements : logements.slice(0, 3)

  const quitter = async () => !change || await ask({ message: 'Tes changements ne sont pas enregistrés. Les abandonner ?', confirmLabel: 'Abandonner' })
  const remonter = () => { if (window.matchMedia('(max-width: 900px)').matches) requestAnimationFrame(() => haut.current?.scrollIntoView({ block: 'start' })) }
  function poser(c: string, brouillon: Brouillon = RIEN) { setCle(c); setB(brouillon); setLangue('fr'); setInfo(null); setInfos(false); setNoteOuverte(false); setAjout(false); setOuvert(true); setVersion(v => v + 1); remonter() }
  async function ouvrir(c: string) { if (c === cle && !ajout) { setOuvert(true); remonter(); return } if (await quitter()) poser(c) }

  async function basculer(c: string) {
    const on = estPerso(c) ? !textes.find(t => t.cle === c)?.actif : reglages.find(r => r.moment === c)?.enabled === false
    const mettre = (v: boolean) => estPerso(c) ? setTextes(ts => ts.map(t => t.cle === c ? { ...t, actif: v } : t))
      : setReglages(rs => [...rs.filter(r => r.moment !== c), { moment: c, template_id: rs.find(r => r.moment === c)?.template_id ?? null, enabled: v }])
    mettre(on)
    const r = await (estPerso(c) ? enregistrerTexte(c, { actif: on }) : saveMomentSetting(c, on)).catch(() => ({ error: 'réseau' }))
    if (r.error) { mettre(!on); setInfo({ ok: false, t: "Ce n'est pas enregistré. Réessaie." }) }
  }

  async function enregistrer() {
    const maj: Partial<TexteHote> = {}
    for (const l of Object.keys(b.textes) as Langue[]) maj[COL[l]] = b.textes[l]!.trim() || null
    if (perso) {
      if (b.titre !== undefined) maj.titre = b.titre.trim() || 'Mon message'
      if (b.quand !== undefined) Object.assign(maj, lireQuand(b.quand))
      if (!(maj.contenu ?? ligne.contenu)) { setInfo({ ok: false, t: 'Écris le message en français avant de l\'enregistrer.' }); return }
    }
    if (b.note !== undefined) maj.note = b.note.trim() || null
    setBusy(true); setInfo(null)
    const res = await Promise.all([
      Object.keys(maj).length ? enregistrerTexte(cle, maj) : Promise.resolve({} as { error?: string }),
      ...Object.entries(b.acces).map(([id, v]) => garderInfoLogement(id, 'acces_instructions', v, true)),
    ]).catch(() => [{ error: 'Vérifie ta connexion et réessaie.' }])
    setBusy(false)
    const ko = res.find(r => r.error)
    if (ko) { setInfo({ ok: false, t: ko.error! }); return }
    setTextes(ts => ts.some(t => t.cle === cle) ? ts.map(t => t.cle === cle ? { ...t, ...maj } : t) : [...ts, { ...vierge(cle), ...maj }])
    setLogements(ls => ls.map(avecAcces))
    setB(RIEN); setInfo({ ok: true, t: 'Message enregistré.' })
    void markStepIfNotYet('gabarit')
  }
  async function supprimer() {
    if (!(await ask({ message: `« ${ligne.titre ?? 'Ce message'} » sera supprimé.`, confirmLabel: 'Supprimer' }))) return
    if (!neuf) {
      const r = await supprimerTexte(cle).catch(() => ({ error: 'réseau' }))
      if (r.error) { setInfo({ ok: false, t: "Ce n'est pas passé. Réessaie." }); return }
    }
    setTextes(ts => ts.filter(t => t.cle !== cle))
    poser('veille-arrivee'); setOuvert(false)
  }
  const reprendre = (texte: string) => { setB(x => ({ ...x, textes: { ...x.textes, [langue]: texte } })); setVersion(v => v + 1); setInfo(null) }

  const rang = (c: string, titre: string, quand: string, Icon: React.ElementType, on: boolean) => (
    <div key={c} className={`me-ro${c === cle && !ajout ? ' on' : ''}${on ? '' : ' no'}`}>
      <button type="button" aria-current={c === cle && !ajout ? 'true' : undefined} onClick={() => void ouvrir(c)}><i><Icon size={18} /></i><span style={{ minWidth: 0 }}><b>{titre}</b><small>{on ? quand : 'coupé'}</small></span></button>
      <button type="button" className="me-sw" role="switch" aria-checked={on} aria-label={`Me proposer « ${titre} »`} onClick={() => void basculer(c)}><span /></button>
    </div>
  )
  const min = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

  return (
    <div className="jc-vars jr jf me">
      {dialog}
      <div className={`me-tw${ouvert ? ' edite' : ''}`}>
        <div className="me-lf liste" style={{ display: undefined }}>
          <section className="jr-c">
            {p.scopeChip}
            <h2>Tes 5 messages</h2><p className="me-sub" style={{ marginBottom: 10 }}>Ils sont déjà écrits. Touche un message pour le changer.</p>
            {MOMENTS.map(m => rang(m.key, m.label, m.quand, ICONES[m.key], reglages.find(r => r.moment === m.key)?.enabled !== false))}
          </section>
          <section className="jr-c">
            <div className="me-hh"><h2>Tes autres messages</h2></div>
            {persos.length ? <div style={{ marginTop: 8 }}>{persos.map(t => rang(t.cle, t.titre ?? 'Mon message', min(quandLabel(quandDe(t))), ChatCircleText, t.actif))}</div>
              : <p className="me-sub">Une autre idée ? Ajoute un message, et choisis quand je te le propose.</p>}
            <button type="button" className="jc-cta l" style={{ marginTop: 14 }} onClick={async () => { if (await quitter()) { setB(RIEN); setAjout(true); setOuvert(true); setInfo(null); remonter() } }}><Plus size={16} />Ajouter un message</button>
          </section>
        </div>

        <section className="jr-c me-cv" ref={haut}>
          <button type="button" className="jc-lnk ret" style={{ alignSelf: 'flex-start' }} onClick={async () => { if (await quitter()) { if (neuf) setCle('veille-arrivee'); setB(RIEN); setAjout(false); setOuvert(false); setVersion(v => v + 1) } }}><CaretLeft size={15} weight="bold" />Mes textes</button>
          {ajout ? <>
            <div className="hd"><h2>Un nouveau message</h2><small>Pars d&apos;une idée, tu changeras tout ce que tu veux.</small></div>
            <div className="me-si" style={{ marginTop: 0, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))' }}>{IDEES.map(x => (
              <button type="button" key={x.titre} onClick={() => poser(`perso-${crypto.randomUUID()}`, { textes: { fr: x.texte }, titre: x.quand || x.titre !== 'Message vide' ? x.titre : '', quand: x.quand, acces: {} })}><ChatCircleText size={22} /><span>{x.titre}<small className="me-sub" style={{ fontWeight: 400 }}>{x.titre === 'Message vide' ? 'à écrire toi-même' : min(quandLabel(x.quand))}</small></span></button>
            ))}</div>
          </> : <>
            {perso ? <div className="me-2">
              <label className="me-f">Son nom<input value={b.titre ?? ligne.titre ?? ''} maxLength={80} placeholder="Panier de bienvenue, ménage…" onChange={e => setB(x => ({ ...x, titre: e.target.value }))} /></label>
              <label className="me-f">Quand te le proposer ?<select value={b.quand ?? quandDe(ligne)} onChange={e => setB(x => ({ ...x, quand: e.target.value }))}>{QUANDS.map(q => <option key={q.v} value={q.v}>{q.label}</option>)}</select></label>
            </div> : <div className="hd"><h2>{def?.label}</h2><small>{def?.quand}{langue === 'fr' ? '' : `, en ${LANGUES.find(l => l.key === langue)!.nom}`}</small></div>}
            {perso && langue !== 'fr' && <p className="me-sub">En {LANGUES.find(l => l.key === langue)!.nom}</p>}
            <div>
              <EditeurMessage key={`${cle}|${langue}|${version}`} ref={editeur} brut={brut} valeurs={vals} label="Texte du message" onChange={v => { setInfo(null); setB(x => ({ ...x, textes: { ...x.textes, [langue]: v } })) }} />
              <p className="me-sub" style={{ margin: '10px 2px 0' }}>Les mots <b style={{ color: 'var(--accent-text)' }}>en vert</b> changent tout seuls pour chaque voyageur.</p>
            </div>
            {infos && <div><div className="jc-lab" style={{ marginBottom: 8 }}>Touche une info pour l&apos;ajouter là où tu écrivais</div><div className="me-ch">{INFOS.map(x => <button type="button" key={x.tag} className="jc-chip" onMouseDown={e => e.preventDefault()} onClick={() => editeur.current?.inserer(x.tag)}><Plus size={12} weight="bold" />{x.nom}</button>)}</div></div>}
            {ENTREE.test(brut) && montres.map(l => (
              <label className="me-f" key={l.id}>Comment on entre : {l.nom}
                <textarea rows={2} maxLength={1000} placeholder="La clé est chez la voisine, au 1er étage…" value={b.acces[l.id] ?? l.infos_pratiques?.acces_instructions ?? ''} onChange={e => { setInfo(null); setB(x => ({ ...x, acces: { ...x.acces, [l.id]: e.target.value } })) }} />
              </label>
            ))}
            {ENTREE.test(brut) && !tousLog && logements.length > 3 && <button type="button" className="jc-lnk" style={{ alignSelf: 'flex-start' }} onClick={() => setTousLog(true)}>Voir les {logements.length - 3} autres logements</button>}
            {ENTREE.test(brut) && langue !== 'fr' && logements.length > 0 && <p className="me-sub">Cette phrase est la même dans toutes les langues : pense à la traduire avant d&apos;envoyer.</p>}
            {(noteOuverte || ligne.note || b.note !== undefined) && <label className="me-f">Note pour toi, jamais envoyée<textarea rows={2} maxLength={1000} value={b.note ?? ligne.note ?? ''} onChange={e => setB(x => ({ ...x, note: e.target.value }))} /></label>}
            {info && <p role={info.ok ? 'status' : 'alert'} className={info.ok ? 'me-ok' : 'jc-err'}>{info.t}</p>}
            <div className="me-one">
              <button type="button" className="jc-cta g" disabled={busy || !change} onClick={() => void enregistrer()}>{busy ? 'Un instant…' : 'Enregistrer'}</button>
              <MenuPlus disabled={busy} choix={[
                { label: 'Ajouter une info', Icon: Tag, onClick: () => setInfos(true) },
                ...LANGUES.filter(l => l.key !== langue).map(l => ({ label: `En ${l.nom}`, Icon: Translate, onClick: () => { setLangue(l.key); setInfo(null) } })),
                { label: 'Note pour moi', Icon: NotePencil, onClick: () => setNoteOuverte(true) },
                ...(def && langue !== 'pt' && brut !== TEXTES[def.key][langue] ? [{ label: "Texte d'origine", Icon: ArrowCounterClockwise, onClick: () => reprendre(TEXTES[def.key][langue as 'fr' | 'en']) }] : []),
                ...(perso ? [{ label: 'Supprimer ce message', Icon: Trash, danger: true, onClick: () => void supprimer() }] : []),
              ]} />
            </div>
          </>}
        </section>
      </div>
    </div>
  )
}
