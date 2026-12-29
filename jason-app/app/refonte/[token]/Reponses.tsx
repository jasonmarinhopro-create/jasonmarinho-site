'use client'
// Une question par écran, à toucher (29/12/2026, Jason : « simple, comme Décris ton besoin »), et l'annonce qui se
// dessine à côté. Tout reste dans le navigateur tant que rien n'est envoyé ; les photos partent une par une.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Bathtub, Bed, Boat, Broom, Buildings, Car, Check, CookingPot, Desktop, Door, Drop, HandWaving, House, Key, LockKey, Minus, Plus, Siren, Television, Thermometer, Users, UsersThree, WashingMachine, WifiHigh, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/images/compress'
import { PHOTOS_MAX, PHOTOS_MIN, type Photo } from '@/lib/refonte/regles'
import { composer, ENTREES, etapesDe, FACULTATIVES, GENRES, HEURES, manque, NUMEROS, pluriel, PUCES, reprendre, VIDE, type Etape, type GroupePuces, type Saisie } from '@/lib/refonte/questionnaire'
import { demanderPhoto, envoyerReponses } from '../actions'

type Vue = Photo & { apercu: string }
type Ic = typeof House
const I_GENRE: Record<string, Ic> = { Appartement: Buildings, Maison: House, 'Chambre chez moi': Door, Autre: Boat }
const I_ENTREE: Record<string, Ic> = { 'Boîte à clés': Key, 'Serrure connectée': LockKey, 'Je les accueille': HandWaving, 'Quelqu’un les accueille': UsersThree }
const I_EQ: Record<string, Ic> = { wifi: WifiHigh, cuisine: CookingPot, autonome: Key, 'lave-linge': WashingMachine, travail: Desktop, parking: Car, temperature: Thermometer, tv: Television, linge: Broom, fumee: Siren }
const CONTRAIRES: Record<string, string> = { 'Animaux acceptés': 'Pas d’animaux', 'Pas d’animaux': 'Animaux acceptés' }

const CSS = `
.rq{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:18px;align-items:start}.rq>*{min-width:0}.rf .rq-f{padding:0;overflow:clip;scroll-margin-top:12px}.rf .rq-f>*+*{margin-top:0}
.rq-h{padding:20px clamp(18px,3vw,32px) 0}.rq-h div{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--s)}.rq-h b{font-weight:600;color:var(--g)}.rq-h i{display:block;height:5px;border-radius:9px;background:#E8ECE5;margin-top:10px;overflow:hidden}.rq-h i::after{content:"";display:block;height:100%;width:var(--p);background:var(--g);border-radius:9px;transition:width .35s}
.rq-c{padding:26px clamp(18px,3vw,32px) 30px;min-height:372px;display:grid;gap:20px;align-content:start;animation:rqin .28s ease-out}.rq-c>*{min-width:0}.rf .rq-c h2{font-size:clamp(27px,3.6vw,36px);outline:none}.rq-c .sous{color:var(--t);margin-top:8px}@keyframes rqin{from{opacity:0;transform:translateX(14px)}}
.rq-a{position:sticky;bottom:0;z-index:3;display:flex;gap:10px;align-items:center;padding:14px clamp(18px,3vw,32px);padding-bottom:max(14px,env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--l)}.rq-a .rf-b{flex:1;width:auto}.rq-r{width:48px;height:48px;border-radius:12px;border:0;background:#EEF2EC;color:var(--g);display:grid;place-items:center;cursor:pointer;flex-shrink:0}
.rq-k{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.rq-k button{position:relative;display:grid;gap:14px;align-content:space-between;justify-items:start;text-align:left;min-height:118px;padding:18px;border-radius:18px;border:1.5px solid var(--l);background:#fff;font:500 16.5px/1.3 var(--font-outfit),sans-serif;color:var(--ink);cursor:pointer;transition:border-color .15s,background .15s}.rq-k svg{color:var(--g);flex-shrink:0}.rq-k button:hover{border-color:#A9B8A4}.rq-k button[aria-pressed=true]{border-color:var(--g);background:#EDF4F0}
.rq-k.p{grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:10px}.rq-k.p button{min-height:0;padding:13px 14px;display:flex;align-items:center;gap:11px;font-size:15.5px;border-radius:14px}.rq-ok{position:absolute;right:12px;top:12px;width:24px;height:24px;border-radius:50%;background:var(--y);display:grid;place-items:center}.rf .rq-ok svg{color:var(--gd)}.rq-k.p .rq-ok{right:-7px;top:-7px;box-shadow:0 0 0 2px #fff}
.rq-p{display:flex;flex-wrap:wrap;gap:9px}.rq-p button{min-height:46px;padding:9px 17px;border-radius:99px;border:1.5px solid var(--l);background:#fff;font:500 15.5px var(--font-outfit),sans-serif;color:var(--ink);cursor:pointer}.rq-p button:hover{border-color:#A9B8A4}.rq-p button[aria-pressed=true]{background:var(--g);border-color:var(--g);color:#fff}
.rq-n{display:grid}.rq-n>div{display:flex;align-items:center;gap:14px;padding:13px 0;border-top:1px solid var(--l)}.rq-n>div:first-child{border:0;padding-top:0}.rq-n svg{color:var(--g)}.rq-n span{flex:1;font-size:17px;font-weight:500}.rq-n b{min-width:34px;text-align:center;font:400 25px var(--font-fraunces),serif}.rq-n button{width:46px;height:46px;border-radius:50%;border:0;background:#EEF2EC;display:grid;place-items:center;cursor:pointer}.rq-n button:disabled{opacity:.35;cursor:default}
.rq-t{font-weight:500;font-size:15.5px;margin-bottom:9px!important}.rq-re{list-style:none;padding:0!important;margin:0}.rq-re li{border-top:1px solid var(--l)}.rq-re li:first-child{border:0}.rq-re button{width:100%;display:grid;align-items:baseline;grid-template-columns:130px minmax(0,1fr) auto;gap:14px;text-align:left;border:0;background:none;font:inherit;font-size:15.5px;color:var(--ink);padding:12px 0;cursor:pointer}.rq-re span{color:var(--s)}.rq-re em{font:500 14.5px var(--font-outfit),sans-serif;text-decoration:underline}.rq-re b{font-weight:500;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.rq-v{position:sticky;top:18px;display:grid;gap:12px}.rq-v .im{position:relative;aspect-ratio:4/3;border-radius:22px;overflow:hidden;background:linear-gradient(150deg,#DCE7DF,#EEF2EC);display:grid;place-items:center;color:#8FA79A}.rq-v img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}.rq-v .tx{padding:0 6px;display:grid;gap:4px}.rq-v h3{font-size:23px!important;overflow-wrap:anywhere}.rq-v p{color:var(--t);font-size:15.5px;overflow-wrap:anywhere}.rq-v .vide{height:13px;border-radius:9px;background:#E4EAE1;margin-top:5px}.rq-v .ps{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.rq-v .ps span{font-size:13.5px;background:#fff;border:1px solid var(--l);border-radius:99px;padding:4px 11px}
@media(max-width:860px){.rq{grid-template-columns:minmax(0,1fr)}.rq-v{display:none}.rq-c{min-height:0}.rq-c .rq-v{display:grid;position:static}}
@media(max-width:480px){.rq-k button{min-height:104px;padding:15px;font-size:15.5px}.rq-k.p{grid-template-columns:repeat(2,minmax(0,1fr))}.rq-k.p button{font-size:14.5px;padding:12px;gap:8px;min-height:62px}.rq-re button{grid-template-columns:minmax(0,1fr) auto;gap:2px 12px}.rq-re b{grid-column:1;grid-row:2}}
@media(prefers-reduced-motion:reduce){.rq-c{animation:none}.rq-h i::after{transition:none}}
`

function dimensions(url: string) {
  return new Promise<{ l: number; h: number; vignette: string }>((ok, ko) => {
    const i = new Image()
    i.onload = () => {
      // Petite vignette gardée avec la saisie : les photos restent visibles si la page est rechargée
      const c = document.createElement('canvas'), e = 260 / i.naturalWidth
      c.width = 260; c.height = Math.max(1, Math.round(i.naturalHeight * e))
      c.getContext('2d')?.drawImage(i, 0, 0, c.width, c.height)
      ok({ l: i.naturalWidth, h: i.naturalHeight, vignette: c.toDataURL('image/jpeg', .6) })
    }
    i.onerror = ko; i.src = url
  })
}

const Cartes = ({ choix, v, icones, on, petites }: { choix: ReadonlyArray<readonly [string, string]>; v: string | string[]; icones: Record<string, Ic>; on: (k: string) => void; petites?: boolean }) => (
  <div className={`rq-k${petites ? ' p' : ''}`}>{choix.map(([k, l]) => { const I = icones[k] ?? Drop, oui = Array.isArray(v) ? v.includes(k) : v === k; return <button key={k} type="button" aria-pressed={oui} onClick={() => on(k)}><I size={petites ? 21 : 30} />{l}{oui && <span className="rq-ok"><Check size={14} weight="bold" /></span>}</button> })}</div>
)
const Pastilles = ({ choix, v, on }: { choix: ReadonlyArray<readonly [string, string]>; v: string | string[]; on: (k: string) => void }) => (
  <div className="rq-p">{choix.map(([k, l]) => <button key={k} type="button" aria-pressed={Array.isArray(v) ? v.includes(k) : v === k} onClick={() => on(k)}>{l}</button>)}</div>
)
const paires = (l: readonly string[]) => l.map(x => [x, x] as const)

/** L'annonce telle qu'elle se remplit */
function Apercu({ x, photo, creation }: { x: Saisie; photo?: string; creation: boolean }) {
  const titre = creation ? x.nom || (x.genre ? `${x.genre === 'Autre' ? 'Ton logement' : x.genre === 'Chambre chez moi' ? 'Chambre' : x.genre}${x.ville ? `, ${x.ville}` : ''}` : '') : x.titre
  return <aside className="rq-v" aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className="im">{photo ? <img src={photo} alt="" /> : <House size={54} weight="light" />}</div>
    <div className="tx"><h3>{titre || 'Ton annonce prend forme ici'}</h3>
      {creation && x.genre ? <p>{pluriel(x.voyageurs, 'voyageur')} · {pluriel(x.chambres, 'chambre')} · {pluriel(x.lits, 'lit')}</p> : !creation && x.ville ? <p>{x.ville}</p> : <><div className="vide" style={{ width: '78%' }} /><div className="vide" style={{ width: '52%' }} /></>}
      {!!(x.autour.length + x.pieces.length) && <div className="ps">{[...x.autour, ...x.pieces].slice(0, 7).map(p => <span key={p}>{p}</span>)}</div>}
    </div></aside>
}

export default function Reponses({ creation, jeton, equipements }: { creation: boolean; jeton: string; equipements: Array<{ id: string; label: string }> }) {
  const [x, setX] = useState<Saisie>(VIDE), [photos, setPhotos] = useState<Vue[]>([]), [n, setN] = useState(0), [pret, setPret] = useState(false)
  const [envoi, setEnvoi] = useState<string | null>(null), [erreur, setErreur] = useState('')
  const cle = `refonte-q-${jeton}`, etapes = useMemo(() => etapesDe(creation), [creation]), e = etapes[n], haut = useRef<HTMLElement>(null), titre = useRef<HTMLHeadingElement>(null), bouge = useRef(false)

  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(cle) ?? 'null')
      if (g) { setX(reprendre(g.x)); setPhotos((Array.isArray(g.photos) ? g.photos : []).filter((p: Vue) => typeof p?.chemin === 'string')); setN(Math.min(Math.max(0, Number(g.n) || 0), etapes.length - 1)) }
    } catch { /* rien de gardé */ }
    setPret(true)
  }, [cle, etapes.length])
  useEffect(() => { if (pret) try { localStorage.setItem(cle, JSON.stringify({ x, n, photos })) } catch { /* navigation privée ou mémoire pleine */ } }, [pret, cle, x, n, photos])
  // Le bouton retour du téléphone revient à la question d'avant
  useEffect(() => { const f = (ev: PopStateEvent) => { const k = ev.state?.rq; bouge.current = true; setErreur(''); setN(typeof k === 'number' ? Math.min(k, etapes.length - 1) : 0) }; window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f) }, [etapes.length])
  useEffect(() => { if (!bouge.current) return; bouge.current = false; haut.current?.scrollIntoView({ block: 'start' }); titre.current?.focus({ preventScroll: true }) }, [n])

  const maj = (m: Partial<Saisie>) => { setErreur(''); setX(v => ({ ...v, ...m })) }
  const aller = (k: number) => {
    setErreur(''); bouge.current = true
    window.history.replaceState({ ...window.history.state, rq: n }, ''); window.history.pushState({ ...window.history.state, rq: k }, '')
    setN(k)
  }
  const suite = (y: Saisie = x) => { const m = manque(e, y, photos.length); if (m) setErreur(m); else aller(n + 1) }
  /** Une seule réponse possible : la toucher suffit pour avancer */
  const choisir = (m: Partial<Saisie>) => { const y = { ...x, ...m }; maj(m); if (!manque(e, y, photos.length)) window.setTimeout(() => suite(y), 220) }
  const basculer = (k: GroupePuces | 'equipements' | 'affiches', v: string) => { const l = x[k] as string[]; maj({ [k]: l.includes(v) ? l.filter(y => y !== v) : [...l.filter(y => y !== CONTRAIRES[v]), v] }) }

  async function ajouter(fichiers: File[]) {
    setErreur('')
    const lot = fichiers.slice(0, PHOTOS_MAX - photos.length)
    let rates = 0
    for (const [i, f] of lot.entries()) {
      setEnvoi(`Photo ${i + 1} sur ${lot.length}…`)
      try {
        const blob = await compressImage(f, 1600, 0.8), url = URL.createObjectURL(blob), { vignette, ...d } = await dimensions(url).finally(() => URL.revokeObjectURL(url))
        const p = await demanderPhoto(jeton, blob.type)
        if ('error' in p) { setErreur(p.error); break }
        const { error } = await createClient().storage.from('refonte-photos').uploadToSignedUrl(p.chemin, p.token, blob, { contentType: blob.type })
        if (error) throw error
        setPhotos(t => [...t, { chemin: p.chemin, ...d, apercu: vignette }])
      } catch { rates++ }
    }
    if (rates) setErreur(`${rates} photo${rates > 1 ? 's' : ''} pas envoyée${rates > 1 ? 's' : ''}. Réessaie avec des photos JPEG ou PNG.`)
    else if (fichiers.length > lot.length) setErreur(`${PHOTOS_MAX} photos au plus.`)
    setEnvoi(null)
  }
  async function envoyer() {
    const k = etapes.findIndex(y => manque(y, x, photos.length))
    if (k >= 0) { const m = manque(etapes[k], x, photos.length); aller(k); setErreur(m!); return }
    setErreur(''); setEnvoi('Envoi…')
    const r = await envoyerReponses(jeton, composer(x, creation, equipements.map(q => q.id)), photos.map(({ chemin, l, h }) => ({ chemin, l, h }))).catch(() => ({ error: 'Vérifie ta connexion et réessaie. Tes réponses sont gardées.' }))
    if ('ok' in r) { try { localStorage.removeItem(cle) } catch { /* rien */ } } else setErreur(r.error)
    setEnvoi(null)
  }

  const Texte = (k: 'lieu' | 'couchages' | 'arrivee' | 'atouts' | 'reglesTexte' | 'description', label: string, aide: string, max = 1800) => <div><label htmlFor={k}>{label}</label><textarea id={k} rows={3} value={x[k]} maxLength={max} placeholder={aide} onChange={ev => maj({ [k]: ev.target.value })} style={{ marginTop: 8 }} /></div>
  const Ligne = (k: 'titre' | 'note' | 'avis' | 'ville' | 'nom' | 'prix' | 'nuits' | 'numeroValeur', label: string, aide: string, max: number, chiffres?: boolean) => <div><label htmlFor={k}>{label}</label><input id={k} type="text" inputMode={chiffres ? 'decimal' : undefined} value={x[k]} maxLength={max} placeholder={aide} onChange={ev => maj({ [k]: ev.target.value })} onKeyDown={ev => { if (ev.key === 'Enter') suite() }} style={{ marginTop: 8 }} /></div>
  const T = (t: string, sous?: string) => <div><h2 ref={titre} tabIndex={-1}>{t}</h2>{sous && <p className="sous">{sous}</p>}</div>
  const puces = (k: GroupePuces) => <Pastilles choix={paires(PUCES[k])} v={x[k]} on={v => basculer(k, v)} />

  const NOMS: Record<Etape, string> = { annonce: 'Ton annonce', genre: 'Ton logement', taille: 'La taille', lieu: 'L’endroit', pieces: 'Les lits', equipements: 'Sur place', affiches: 'Déjà affiché', arrivee: 'L’arrivée', public: 'Tes voyageurs', regles: 'Tes règles', nom: 'Nom et prix', numero: 'Le numéro', photos: 'Tes photos', envoi: 'On relit' }
  const eq = (ids: string[]) => equipements.filter(q => ids.includes(q.id)).map(q => q.label).join(', ')
  const RESUME: Partial<Record<Etape, string>> = {
    annonce: x.titre, genre: x.genre, taille: `${pluriel(x.voyageurs, 'voyageur')}, ${pluriel(x.chambres, 'chambre')}, ${pluriel(x.lits, 'lit')}`, lieu: [x.ville, ...x.autour].filter(Boolean).join(', '), pieces: [...x.pieces, x.couchages].filter(Boolean).join(', '),
    equipements: eq(x.equipements) || 'Rien de coché', affiches: eq(x.affiches.filter(i => x.equipements.includes(i))) || 'Aucun', arrivee: [x.entree, x.heure].filter(Boolean).join(', '), public: [...x.public, x.atouts].filter(Boolean).join(', '), regles: [...x.regles, x.reglesTexte].filter(Boolean).join(', ') || 'Aucune',
    nom: [x.nom, x.prix && `${x.prix} € la nuit`, x.nuits && `${x.nuits} nuits minimum`].filter(Boolean).join(', ') || 'Pas encore choisi', numero: x.numero === 'oui' ? x.numeroValeur : NUMEROS.find(q => q[0] === x.numero)?.[1] ?? '', photos: pluriel(photos.length, 'photo'),
  }

  const ecran: Record<Etape, () => React.ReactNode> = {
    annonce: () => <>{T('Ton annonce, aujourd’hui', 'Ouvre-la à côté et copie ce qui est écrit.')}{Ligne('titre', 'Son titre', 'Appartement cosy centre-ville', 120)}{Texte('description', 'Sa description, si tu en as une', 'Colle tout le texte, même s’il est court.', 6000)}<div className="rf-2 k">{Ligne('note', 'Ta note sur 5', '4,8', 4, true)}{Ligne('avis', 'Nombre d’avis', '12', 6, true)}</div></>,
    genre: () => <>{T('C’est quel logement ?')}<Cartes choix={paires(GENRES)} v={x.genre} icones={I_GENRE} on={v => choisir({ genre: v })} /></>,
    taille: () => <>{T('Il est grand comment ?')}<div className="rq-n">{([['voyageurs', 'Voyageurs', Users, 1, 16], ['chambres', 'Chambres', Door, 0, 20], ['lits', 'Lits', Bed, 1, 30], ['sdb', 'Salles de bain', Bathtub, 0, 12]] as const).map(([k, l, I, min, max]) => <div key={k}><I size={25} /><span>{l}</span><button type="button" aria-label={`${l} : un de moins`} disabled={x[k] <= min} onClick={() => maj({ [k]: x[k] - 1 })}><Minus size={18} weight="bold" /></button><b aria-live="polite">{x[k]}</b><button type="button" aria-label={`${l} : un de plus`} disabled={x[k] >= max} onClick={() => maj({ [k]: x[k] + 1 })}><Plus size={18} weight="bold" /></button></div>)}</div></>,
    lieu: () => <>{T('Il est où ?', 'La ville ou le quartier suffit, garde ton adresse exacte pour Airbnb.')}{Ligne('ville', 'Ville ou quartier', 'Toulouse, quartier Saint-Cyprien', 120)}<div><p className="rq-t">Ce qu’on rejoint à pied</p>{puces('autour')}</div>{Texte('lieu', 'Combien de minutes, si tu sais', 'Métro à 4 minutes, boulangerie en bas de l’immeuble')}</>,
    pieces: () => <>{T('Où est-ce qu’on dort ?', 'Et ce qu’il y a en plus.')}{puces('pieces')}{Texte('couchages', 'Pièce par pièce, si tu veux préciser', 'Chambre 1 : lit de 160. Salon : canapé-lit pour deux.')}</>,
    equipements: () => <>{T('Il y a quoi sur place ?', 'Touche tout ce que tu as.')}<Cartes petites choix={equipements.map(q => [q.id, q.label] as const)} v={x.equipements} icones={I_EQ} on={v => basculer('equipements', v)} /></>,
    affiches: () => <>{T('Et sur ton annonce ?', 'Touche ceux qui y sont déjà cochés. Je m’occupe des oubliés.')}{x.equipements.length ? <Cartes petites choix={equipements.filter(q => x.equipements.includes(q.id)).map(q => [q.id, q.label] as const)} v={x.affiches} icones={I_EQ} on={v => basculer('affiches', v)} /> : <p className="rf-t">Tu n’as rien coché à l’écran d’avant.</p>}</>,
    arrivee: () => <>{T('Comment ils entrent ?')}<Cartes choix={paires(ENTREES)} v={x.entree} icones={I_ENTREE} on={v => maj({ entree: v })} /><div><p className="rq-t">À partir de quelle heure</p><Pastilles choix={paires(HEURES)} v={x.heure} on={v => maj({ heure: v })} /></div>{Texte('arrivee', 'Étage, stationnement, autre chose ?', '2e étage sans ascenseur, place gratuite dans la rue. N’écris aucun code.', 1200)}</>,
    public: () => <>{T(creation ? 'Tu aimerais accueillir qui ?' : 'Qui vient chez toi ?')}{puces('public')}{Texte('atouts', creation ? 'Ce que ton logement a de mieux pour eux' : 'Ce qu’ils aiment, ce qu’ils reprochent', creation ? 'Très calme la nuit, grande table pour manger ensemble' : 'Ils adorent la terrasse, on me parle souvent du bruit de la rue')}</>,
    regles: () => <>{T('Tes règles de la maison ?', 'Je les écris dans une forme qu’Airbnb accepte.')}{puces('regles')}{Texte('reglesTexte', creation ? 'Autre chose à demander' : 'Colle celles de ton annonce, avec tes consignes de départ', creation ? 'Sortir les poubelles en partant' : 'Copie le texte tel quel', 2600)}</>,
    nom: () => <>{T('Un nom, un prix ?', 'Laisse vide ce que tu n’as pas encore choisi, on en parlera.')}{Ligne('nom', 'Le nom de ton logement', 'La Maison du Port', 80)}<div className="rf-2 k">{Ligne('prix', 'Prix par nuit (€)', '85', 6, true)}{Ligne('nuits', 'Nuits minimum', '2', 3, true)}</div></>,
    numero: () => <>{T('Tu as ton numéro d’enregistrement ?', 'En France, c’est ta mairie qui le donne, et il doit être sur l’annonce.')}<Pastilles choix={NUMEROS} v={x.numero} on={v => v === 'oui' ? maj({ numero: v }) : choisir({ numero: v as Saisie['numero'] })} />{x.numero === 'oui' && Ligne('numeroValeur', 'Recopie-le ici', '13 caractères en général', 40)}{x.numero === 'inconnu' && <p className="rf-t">Pas grave. Appelle ta mairie dès maintenant, je prépare ton annonce pendant ce temps.</p>}</>,
    photos: () => <>{T(creation ? 'Montre-moi ton logement' : 'Tes photos actuelles', creation ? 'Ton téléphone suffit : en plein jour, à l’horizontale, une photo par angle.' : 'Dans l’ordre de ton annonce.')}
      {photos.length < PHOTOS_MAX && <div className="rf-dep"><b style={{ fontWeight: 600 }}>{envoi ?? (photos.length ? 'Ajouter d’autres photos' : 'Choisir mes photos')}</b><span className="rf-s">{photos.length ? `${pluriel(photos.length, 'photo')} sur ${PHOTOS_MAX} au plus` : `De ${PHOTOS_MIN} à ${PHOTOS_MAX}, plusieurs à la fois, sans personne dessus`}</span><input type="file" multiple accept="image/*" disabled={!!envoi} aria-label="Choisir mes photos" onChange={ev => { const f = [...(ev.target.files ?? [])]; ev.target.value = ''; void ajouter(f) }} /></div>}
      {photos.length > 0 && <div className="rf-gr">{photos.map((p, i) => <figure key={p.chemin}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.apercu} alt={`Photo ${i + 1}`} /><span className="rf-no">{i + 1}</span><button type="button" className="rf-x" aria-label={`Retirer la photo ${i + 1}`} onClick={() => setPhotos(photos.filter(q => q !== p))}><X size={15} weight="bold" /></button></figure>)}</div>}
      {!creation && photos.length > 0 && <><div><p className="rq-t">Elles ont une légende ?</p><Pastilles choix={[['toutes', 'Toutes'], ['quelques', 'Quelques-unes'], ['aucune', 'Aucune']]} v={x.legendes} on={v => maj({ legendes: v as Saisie['legendes'] })} /></div><div><p className="rq-t">Rangées par pièce sur Airbnb ?</p><Pastilles choix={[['oui', 'Oui'], ['non', 'Non']]} v={x.parPiece} on={v => maj({ parPiece: v as Saisie['parPiece'] })} /></div></>}</>,
    envoi: () => <>{T('Tout est bon ?', 'Touche une ligne pour la changer.')}<ul className="rq-re">{etapes.filter(k => k !== 'envoi').map(k => <li key={k}><button type="button" onClick={() => aller(etapes.indexOf(k))}><span>{NOMS[k]}</span><b>{RESUME[k] || 'À remplir'}</b><em>Changer</em></button></li>)}</ul><p className="rf-s">Je supprime tes photos 90 jours après la livraison. Elles ne deviennent jamais un exemple public sans ton accord écrit.</p></>,
  }
  const vide = FACULTATIVES.includes(e) && ({ equipements: !x.equipements.length, affiches: !x.affiches.length, regles: !x.regles.length && !x.reglesTexte.trim(), nom: !x.nom && !x.prix && !x.nuits } as Partial<Record<Etape, boolean>>)[e]

  return <div className="rq"><InlineStyle css={CSS} />
    <section className="rf-c rq-f" ref={haut} aria-label="Tes réponses">
      <div className="rq-h"><div><b>{NOMS[e]}</b><span>{n + 1} sur {etapes.length}</span></div><i style={{ ['--p' as string]: `${((n + 1) / etapes.length) * 100}%` }} /></div>
      <div className="rq-c" key={e}>{ecran[e]()}{erreur && <p className="rf-e" role="alert">{erreur}</p>}</div>
      <div className="rq-a">{n > 0 && <button type="button" className="rq-r" aria-label="Question d’avant" onClick={() => aller(n - 1)}><ArrowLeft size={20} weight="bold" /></button>}
        <button type="button" className={`rf-b${vide ? ' c' : ''}`} disabled={!!envoi || !pret} onClick={() => (e === 'envoi' ? void envoyer() : suite())}>{envoi ?? (e === 'envoi' ? 'Envoyer à Jason' : vide ? 'Passer' : 'Continuer')}</button></div>
    </section>
    <Apercu x={x} photo={photos[0]?.apercu} creation={creation} />
  </div>
}
