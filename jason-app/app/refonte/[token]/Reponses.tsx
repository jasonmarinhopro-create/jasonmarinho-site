'use client'
// Les 6 questions et les photos actuelles. Les textes restent dans le navigateur tant que rien n'est envoyé.
import { useEffect, useState } from 'react'
import { X } from '@phosphor-icons/react/dist/ssr'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/images/compress'
import { PHOTOS_MAX, PHOTOS_MIN, type EtatEquipement, type Photo } from '@/lib/refonte/regles'
import { demanderPhoto, envoyerReponses } from '../actions'

type Vue = Photo & { apercu: string }
const VIDE = { titre: '', description: '', lieu: '', couchages: '', arrivee: '', voyageurs: '', regles: '', note: '', avis: '', legendes: 'aucune', parPiece: false, equipements: {} as Record<string, EtatEquipement> }
const ETATS: Array<[EtatEquipement, string]> = [['affiche', 'Affiché'], ['oublie', 'Je l’ai, pas affiché'], ['non', 'Je ne l’ai pas']]

function dimensions(url: string) {
  return new Promise<{ l: number; h: number }>((ok, ko) => { const i = new Image(); i.onload = () => ok({ l: i.naturalWidth, h: i.naturalHeight }); i.onerror = ko; i.src = url })
}

const Seg = ({ nom, v, choix, on }: { nom: string; v: string | undefined; choix: Array<[string, string]>; on: (v: string) => void }) => (
    <div className="rf-seg" role="radiogroup" aria-label={nom}>{choix.map(([k, l]) => <label key={k}><input type="radio" name={nom} checked={v === k} onChange={() => on(k)} /><span>{l}</span></label>)}</div>
)

export default function Reponses({ creation, jeton, equipements }: { creation: boolean; jeton: string; equipements: Array<{ id: string; label: string }> }) {
  const [x, setX] = useState(VIDE), [photos, setPhotos] = useState<Vue[]>([])
  const [envoi, setEnvoi] = useState<string | null>(null), [erreur, setErreur] = useState('')
  const cle = `refonte-${jeton}`
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem(cle) ?? 'null'); if (g) setX({ ...VIDE, ...g }) } catch { /* rien de gardé */ } }, [cle])
  const maj = (m: Partial<typeof VIDE>) => { const n = { ...x, ...m }; setX(n); try { localStorage.setItem(cle, JSON.stringify(n)) } catch { /* navigation privée */ } }
  const T = (k: 'lieu' | 'couchages' | 'arrivee' | 'voyageurs' | 'description' | 'regles', titre: string, aide: string, max = 2000) => (
    <div><label htmlFor={k}>{titre}</label><p className="rf-ai">{aide}</p><textarea id={k} value={x[k]} maxLength={max} onChange={e => maj({ [k]: e.target.value })} /></div>
  )
  const n = (i: number) => (creation ? i - 1 : i)
  const etats: typeof ETATS = creation ? [['oublie', 'Je l’ai'], ['non', 'Je ne l’ai pas']] : ETATS
  async function ajouter(fichiers: File[]) {
    setErreur('')
    const lot = fichiers.slice(0, PHOTOS_MAX - photos.length)
    let rates = 0
    for (const [i, f] of lot.entries()) {
      setEnvoi(`Photo ${i + 1} sur ${lot.length}…`)
      try {
        const blob = await compressImage(f, 1600, 0.8), apercu = URL.createObjectURL(blob), d = await dimensions(apercu)
        const p = await demanderPhoto(jeton, blob.type)
        if ('error' in p) { setErreur(p.error); break }
        const { error } = await createClient().storage.from('refonte-photos').uploadToSignedUrl(p.chemin, p.token, blob, { contentType: blob.type })
        if (error) throw error
        setPhotos(t => [...t, { chemin: p.chemin, ...d, apercu }])
      } catch { rates++ }
    }
    if (rates) setErreur(`${rates} photo${rates > 1 ? 's' : ''} pas envoyée${rates > 1 ? 's' : ''}. Réessaie avec des photos JPEG ou PNG.`)
    else if (fichiers.length > lot.length) setErreur(`${PHOTOS_MAX} photos au plus.`)
    setEnvoi(null)
  }
  async function envoyer(e: React.FormEvent) {
    e.preventDefault(); setErreur(''); setEnvoi('Envoi…')
    const r = await envoyerReponses(jeton, x, photos.map(({ chemin, l, h }) => ({ chemin, l, h }))).catch(() => ({ error: 'Vérifie ta connexion et réessaie. Tes réponses sont gardées.' }))
    if ('ok' in r) { try { localStorage.removeItem(cle) } catch { /* rien */ } } else setErreur(r.error)
    setEnvoi(null)
  }
  return (
    <form onSubmit={envoyer} style={{ display: 'grid', gap: 18 }} noValidate>
      {!creation && <section className="rf-c"><h3>1. Ton annonce aujourd’hui</h3>
        <div><label htmlFor="titre">Le titre</label><input id="titre" type="text" value={x.titre} maxLength={120} onChange={e => maj({ titre: e.target.value })} style={{ marginTop: 6 }} /></div>
        {T('description', 'La description', 'Copie tout le texte, même s’il est court. Laisse vide si tu n’en as pas.', 6000)}
        <div className="rf-2 k"><div><label htmlFor="note">Ta note sur 5</label><input id="note" type="text" inputMode="decimal" placeholder="4,8" value={x.note} onChange={e => maj({ note: e.target.value })} style={{ marginTop: 6 }} /></div><div><label htmlFor="avis">Nombre d’avis</label><input id="avis" type="text" inputMode="numeric" placeholder="12" value={x.avis} onChange={e => maj({ avis: e.target.value })} style={{ marginTop: 6 }} /></div></div>
      </section>}
      <section className="rf-c"><h3>{n(2)}. Où il est</h3>{T('lieu', 'L’adresse approximative et ce qu’il y a à pied', 'Le lieu connu le plus proche, le métro, la boulangerie, la plage, avec les minutes à pied.')}</section>
      <section className="rf-c"><h3>{n(3)}. Les pièces et les lits</h3>{T('couchages', 'Ce qu’il y a dans chaque pièce', 'La taille des lits, ce qu’on trouve dans la cuisine, la salle de bain, dehors.')}</section>
      <section className="rf-c"><h3>{n(4)}. Les équipements</h3><p className="rf-ai">{creation ? 'Ce qui sera sur place quand tu ouvriras.' : '« Affiché » : la case est cochée sur ton annonce.'}</p>
        <div>{equipements.map(q => <div className="rf-eq" key={q.id}><span>{q.label}</span><Seg nom={q.label} v={x.equipements[q.id]} choix={etats} on={v => maj({ equipements: { ...x.equipements, [q.id]: v as EtatEquipement } })} /></div>)}</div>
      </section>
      <section className="rf-c"><h3>{n(5)}. L’arrivée</h3>{T('arrivee', 'Comment tes voyageurs entrent', 'À partir de quelle heure, boîte à clés ou accueil, stationnement, étage. N’écris aucun code d’accès.', 1500)}</section>
      <section className="rf-c"><h3>{n(6)}. Tes voyageurs</h3>{creation ? T('voyageurs', 'Qui tu aimerais accueillir', 'Couples, familles, salariés en déplacement… et ce que ton logement a de mieux pour eux.') : T('voyageurs', 'Qui vient, ce qu’ils aiment, ce qu’ils reprochent', 'Reprends ce qui revient dans tes avis, en bien et en mal.')}{T('regles', 'Tes règles de la maison et tes consignes de départ (facultatif)', creation ? 'Animaux, tabac, bruit, départ : écris ce que tu veux demander. Je le mets dans une forme qu’Airbnb accepte.' : 'Copie ce qui est affiché sur ton annonce. Depuis le 20 novembre 2026, Airbnb vérifie ces règles : je corrige celles qui ne passent plus.', 3000)}</section>
      <section className="rf-c"><h3>{creation ? 'Les photos de ton logement' : 'Tes photos actuelles'}</h3><p className="rf-ai">{creation ? 'Prises au téléphone, à l’horizontale, en plein jour.' : 'Dans l’ordre de ton annonce.'} De {PHOTOS_MIN} à {PHOTOS_MAX} photos. Évite celles où l’on reconnaît quelqu’un.</p>
        {photos.length > 0 && <div className="rf-gr">{photos.map((p, i) => <figure key={p.chemin}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.apercu} alt={`Photo ${i + 1}`} /><span className="rf-no">{i + 1}</span><button type="button" className="rf-x" aria-label={`Retirer la photo ${i + 1}`} onClick={() => setPhotos(photos.filter(q => q !== p))}><X size={15} weight="bold" /></button></figure>)}</div>}
        {photos.length < PHOTOS_MAX && <div className="rf-dep"><b style={{ fontWeight: 600 }}>{envoi ?? (photos.length ? 'Ajouter d’autres photos' : 'Choisir mes photos')}</b><span className="rf-s">Tu peux en prendre plusieurs à la fois</span><input type="file" multiple accept="image/*" disabled={!!envoi} aria-label="Choisir mes photos" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void ajouter(f) }} /></div>}
        {!creation && <><div className="rf-eq"><span>Elles ont une légende ?</span><Seg nom="Légendes" v={x.legendes} choix={[['toutes', 'Toutes'], ['quelques', 'Quelques-unes'], ['aucune', 'Aucune']]} on={v => maj({ legendes: v })} /></div>
        <div className="rf-eq"><span>Rangées par pièce sur Airbnb ?</span><Seg nom="Rangées par pièce" v={x.parPiece ? 'oui' : 'non'} choix={[['oui', 'Oui'], ['non', 'Non']]} on={v => maj({ parPiece: v === 'oui' })} /></div></>}
      </section>
      {erreur && <p className="rf-e" role="alert">{erreur}</p>}
      <button className="rf-b g" disabled={!!envoi}>{envoi ?? 'Envoyer mes réponses et mes photos'}</button>
      <p className="rf-s">Je supprime tes photos 90 jours après la livraison. Elles ne deviennent jamais un exemple public sans ton accord écrit.</p>
    </form>
  )
}
