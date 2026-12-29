'use client'
// Page du client : la seule chose que Jason attend de lui, le guide en images, et un mot à lui laisser.
import { useState } from 'react'
import { ArrowRight, Check, Images, Phone } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import Dessin from '../Dessins'
import { TEL_JASON, urlGuide } from '@/lib/refonte/regles'
import { DEMANDE_MAX, etapesClient, type EtapeClient } from '@/lib/refonte/suivi'
import { ajouterPhotos, suivreCommande } from '../actions'
import { envoyerPhotos, type Vue } from './envoi-photos'

const NOMS: Record<EtapeClient, [string, string, string]> = {
  compte: ['Ton compte', 'Crée ton compte Airbnb', 'Avec ta pièce d’identité sous la main.'],
  annonce: ['Ton annonce', 'Pose une annonce provisoire', 'Une adresse, un prix, trois photos. Je refais tout le reste. Bloque ensuite ton calendrier.'],
  cohote: ['Ton invitation', 'Invite-moi comme co-hôte', 'Je pourrai alors mettre ton annonce en ligne à ta place.'],
}
const CSS = `
.ms-g{display:flex;gap:10px}.ms-t{--d1:#8A9A87;--d2:#D3DACF;--d3:#fff;--d4:#EEF2EC;flex:1;min-width:0;background:#EEF2EC;border-radius:16px;padding:14px 6px 12px;text-align:center;font-size:14px;font-weight:500;line-height:1.3;color:var(--s)}.ms-t svg{width:min(84px,100%);display:block;margin:0 auto 6px}.ms-t small{display:block;font-weight:400;font-size:13px}
.ms-t.e{--d1:#004C3F;--d2:#F2BE3D;--d4:#FFF4D2;background:var(--yp);color:var(--ink)}.ms-t.ok{--d1:#fff;--d2:#FFD56B;--d3:rgba(255,255,255,.14);--d4:#0A5A4A;background:linear-gradient(155deg,#0A5A4A,#003B30);color:#fff}.ms-t.ok small{color:var(--y);display:inline-flex;gap:4px;align-items:center}
.ms-b{display:flex;flex-wrap:wrap;gap:10px}.ms-b .rf-b{flex:1 1 200px}.ms-m{background:#EEF2EC;border-radius:18px 18px 5px 18px;padding:12px 16px;font-size:15.5px;white-space:pre-line;overflow-wrap:anywhere;margin-left:auto;width:fit-content;max-width:88%}.ms-m small{display:block;color:var(--s);font-size:13px;margin-top:4px}
.ms-e{display:grid;gap:10px}.rf .ms-m{justify-self:end}.ms-r{display:flex;gap:10px;align-items:flex-end;max-width:92%}.ms-r img{border-radius:50%;flex-shrink:0}.ms-r p{background:var(--g);color:#fff;border-radius:18px 18px 18px 5px;padding:12px 16px;font-size:15.5px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere;min-width:0}
.ms-r p small{display:block;font-size:13px;color:rgba(255,255,255,.72);margin-top:4px}.rf .ms-p{position:relative;display:inline-flex;align-items:center;gap:8px;color:var(--g);font-size:15px;cursor:pointer;width:fit-content}.ms-p input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}.rf .ms-p:focus-within{outline:2px solid var(--g);outline-offset:4px;border-radius:6px}
.rf .ms-z{border:0;background:var(--c);border-radius:16px;min-height:92px}
`

/* eslint-disable @next/next/no-img-element */
export default function MonSuivi({ jeton, creation, etapes, demandes, inviter, place }: { place: number; jeton: string; creation: boolean; inviter: boolean; etapes: Partial<Record<EtapeClient, string>>; demandes: Array<{ id: string; texte: string; at: string; fait: boolean; reponse: string | null; jason: boolean }> }) {
  const [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState<{ ou: 'etape' | 'demande'; t: string } | null>(null), [texte, setTexte] = useState(''), [photo, setPhoto] = useState<string | null>(null)
  async function aller(c: Parameters<typeof suivreCommande>[1]) {
    setEnvoi(true); setErreur(null)
    const r = await suivreCommande(jeton, c).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    setEnvoi(false)
    if ('error' in r) { setErreur({ ou: c.type, t: r.error }); return false }
    return true
  }
  async function photos(f: File[]) {
    const l: Vue[] = []
    setErreur(null)
    const { erreur: e } = await envoyerPhotos(jeton, f, place, setPhoto, p => l.push(p))
    const r = l.length ? await ajouterPhotos(jeton, l.map(({ chemin, l, h }) => ({ chemin, l, h }))).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' })) : null
    setPhoto(null)
    const t = r && 'error' in r ? r.error : e
    if (t) setErreur({ ou: 'demande', t })
  }
  const pas = etapesClient(creation), ici = pas.find(k => !etapes[k])
  return <>
    <InlineStyle css={CSS} />
    {inviter && <section className="rf-c np">
      {ici ? <div><p className="rf-k">Ce que j’attends de toi</p><h2 style={{ marginTop: 4 }}>{NOMS[ici][1]}</h2><p className="rf-t" style={{ marginTop: 8 }}>{NOMS[ici][2]}</p></div> : <div><h2>Tout est bon <em>de ton côté</em></h2><p className="rf-t" style={{ marginTop: 8 }}>Je suis prévenu, je prends la suite.</p></div>}
      {pas.length > 1 && <div className="ms-g">{pas.map(k => <div key={k} className={`ms-t${etapes[k] ? ' ok' : k === ici ? ' e' : ''}`}><Dessin quoi={k} />{NOMS[k][0]}<small>{etapes[k] ? <><Check size={13} weight="bold" />Fait</> : k === ici ? 'À faire' : 'Ensuite'}</small></div>)}</div>}
      {ici && <div className="ms-b"><a className="rf-b" href={`${urlGuide(creation).replace('https://app.guidhote.fr', '')}${ici === 'compte' ? '' : `#${ici === 'cohote' ? 'inviter' : ici}`}`} target="_blank" rel="noopener">Le guide en images<ArrowRight size={17} weight="bold" /></a><button type="button" className="rf-b c" disabled={envoi} onClick={() => aller({ type: 'etape', cle: ici })}><Check size={17} weight="bold" />C’est fait</button></div>}
      {erreur?.ou === 'etape' && <p className="rf-e" role="alert">{erreur.t}</p>}
    </section>}
    <section className="rf-c np"><div className="rf-h"><h3>Un mot à me dire ?</h3><a className="rf-cp" style={{ textDecoration: 'none' }} href={`tel:+33${TEL_JASON.replace(/\D/g, '').slice(1)}`}><Phone size={15} weight="fill" />{TEL_JASON}</a></div>
      {demandes.map(d => d.jason ? <div key={d.id} className="ms-r"><img src="https://guidhote.fr/signature-jason.jpg" alt="Jason" width={38} height={38} /><p>{d.texte}<small>{d.at}</small></p></div> : <div key={d.id} className="ms-e"><p className="ms-m">{d.texte}<small>{d.at}{!d.reponse && (d.fait ? ', réglé' : ', bien reçu')}</small></p>{d.reponse && <div className="ms-r"><img src="https://guidhote.fr/signature-jason.jpg" alt="Jason" width={38} height={38} /><p>{d.reponse}</p></div>}</div>)}
      <textarea className="ms-z" aria-label="Ta question ou ta demande" placeholder="Une question, une idée, un détail à changer… Je te réponds ici et par e-mail." maxLength={DEMANDE_MAX} value={texte} onChange={e => setTexte(e.target.value)} />
      {erreur?.ou === 'demande' && <p className="rf-e" role="alert">{erreur.t}</p>}
      <button type="button" className="rf-b c" disabled={envoi || texte.trim().length < 3} onClick={async () => { if (await aller({ type: 'demande', texte })) setTexte('') }}>{envoi ? 'Envoi…' : 'Envoyer'}</button>
      {place > 0 && <label className="ms-p"><Images size={18} />{photo ?? 'Ajouter des photos'}<input type="file" multiple accept="image/*" disabled={!!photo} onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void photos(f) }} /></label>}
    </section>
  </>
}
