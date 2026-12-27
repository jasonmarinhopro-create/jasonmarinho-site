'use client'

import { useMemo, useState, useTransition, type ReactNode } from 'react'
import { ChatText, Check, DownloadSimple, Envelope, ImageSquare, LinkSimple, Lock, MapPin, PencilSimple, Phone, Printer, QrCode, Star, Trash, WifiHigh } from '@phosphor-icons/react/dist/ssr'
import { EnPlus, Erreur, Interrupteur, Ligne, Pastilles } from '@/components/mf/form'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { COULEURS } from '@/lib/affiche/types'
import { imprimer, lireLogo, nomFichier, telecharger } from '@/lib/affiche/sortie'
import { contenuQr, lienComplet, type QrType } from '@/lib/qr/contenu'
import { dessinerQr, svgQr } from '@/lib/qr/dessin'
import { Choix } from '../_ui/ui'
import { createQrRedirect, deleteQrRedirect, updateQrRedirectTarget, type QrRedirect } from './actions'
import type { LogementPret } from './AfficheEtQr'

const TYPES: { v: QrType; t: string; Icon: typeof WifiHigh; mot: string }[] = [
  { v: 'wifi', t: 'Le Wi-Fi se connecte', Icon: WifiHigh, mot: 'Le Wi-Fi' }, { v: 'lien', t: 'Un lien s’ouvre', Icon: LinkSimple, mot: '' }, { v: 'avis', t: 'Un avis Google', Icon: Star, mot: 'Ton avis m’aide beaucoup' },
  { v: 'itineraire', t: 'L’itinéraire', Icon: MapPin, mot: 'Venir ici' }, { v: 'appel', t: 'Il t’appelle', Icon: Phone, mot: 'M’appeler' }, { v: 'sms', t: 'Un SMS', Icon: ChatText, mot: 'M’écrire' }, { v: 'mail', t: 'Un e-mail', Icon: Envelope, mot: 'M’écrire' },
]
const echapper = (x: string) => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export default function Qr({ tabs, logements, id, setId, liens: departLiens }: { tabs: ReactNode; logements: LogementPret[]; id: string | null; setId: (id: string) => void; liens: QrRedirect[] }) {
  const l0 = logements.find(x => x.id === id) ?? null
  const [type, setType] = useState<QrType>('wifi')
  const [ssid, setSsid] = useState(l0?.wifiNom ?? ''), [mdp, setMdp] = useState(l0?.wifiMdp ?? ''), [ouvert, setOuvert] = useState(false)
  const [url, setUrl] = useState(''), [tel, setTel] = useState(l0?.tel ?? ''), [texte, setTexte] = useState(''), [mail, setMail] = useState(''), [adresse, setAdresse] = useState(l0?.adresse ?? '')
  const [mots, setMots] = useState<Partial<Record<QrType, string>>>({})
  const [couleur, setCouleur] = useState('#0B1D16'), [rond, setRond] = useState(true), [transparent, setTransparent] = useState(false), [logo, setLogo] = useState<string | null>(null)
  const [liens, setLiens] = useState(departLiens), [suivi, setSuivi] = useState(false), [choisi, setChoisi] = useState<string | null>(null), [modif, setModif] = useState<{ id: string; v: string } | null>(null)
  const [err, setErr] = useState<string | null>(null), [pending, start] = useTransition()
  const { confirm, dialog } = useConfirm()
  const choisir = (n: string) => { const x = logements.find(y => y.id === n); setId(n); if (!x) return; setSsid(x.wifiNom ?? ''); setMdp(x.wifiMdp ?? ''); setTel(x.tel ?? ''); setAdresse(x.adresse ?? '') }

  const web = type === 'lien' || type === 'avis', lien = liens.find(x => x.id === choisi) ?? null
  const direct = contenuQr(type, { ssid, mdp, ouvert, url, tel, texte, mail, adresse })
  const contenu = web && suivi ? (lien && typeof window !== 'undefined' ? `${window.location.origin}/q/${lien.slug}` : null) : direct
  const mot = mots[type] ?? (TYPES.find(t => t.v === type)!.mot)
  const svg = useMemo(() => contenu ? svgQr(dessinerQr(contenu, rond, !!logo), couleur, transparent ? null : '#FFFFFF', logo) : null, [contenu, rond, couleur, transparent, logo])
  const nom = nomFichier('qr-code', type)

  const creer = () => start(async () => {
    setErr(null)
    const cible = lienComplet(url)
    if (!direct) { setErr('Écris d’abord une adresse complète.'); return }
    const r = await createQrRedirect({ label: mot || (type === 'avis' ? 'Avis Google' : cible.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)), targetUrl: cible, logementId: id })
    if (r.ok) { setLiens(x => [r.redirect, ...x]); setChoisi(r.redirect.id) } else setErr(r.error)
  })
  const changerCible = () => modif && start(async () => {
    setErr(null)
    const cible = lienComplet(modif.v), r = await updateQrRedirectTarget(modif.id, cible)
    if (r.ok) { setLiens(x => x.map(y => y.id === modif.id ? { ...y, target_url: cible } : y)); setModif(null) } else setErr('Écris une adresse complète.')
  })
  const supprimer = async (x: QrRedirect) => {
    if (!await confirm({ title: 'Supprimer ce lien ?', message: 'Les QR codes déjà imprimés avec lui ne marcheront plus.', confirmLabel: 'Supprimer', danger: true })) return
    const r = await deleteQrRedirect(x.id)
    if (r.ok) { setLiens(y => y.filter(z => z.id !== x.id)); if (choisi === x.id) setChoisi(null) } else setErr(r.error)
  }
  const image = () => {
    if (!svg) return
    const i = new Image()
    i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1200; c.getContext('2d')!.drawImage(i, 0, 0, 1200, 1200); telecharger(c.toDataURL('image/png'), `${nom}.png`) }
    i.onerror = () => setErr('L’image n’a pas pu se préparer. Réessaie.')
    i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }
  const papier = () => svg && imprimer(`<div style="width:210mm;height:296mm;display:grid;place-content:center;justify-items:center;gap:8mm;font-family:Georgia,serif;color:#0B1D16"><div style="width:100mm">${svg.replace('width="1200" height="1200"', 'width="100%" style="display:block"')}</div>${mot ? `<div style="font-size:26pt;max-width:160mm;text-align:center">${echapper(mot)}</div>` : ''}</div>`)

  return (
    <div className="mf-g21 ot-af">
      <section className="mf-c ot-pap" style={{ gap: 20 }}>
        <div className="ot-qr" style={{ color: '#0B1D16' }}>{svg
          ? <div role="img" aria-label="Aperçu du QR code" dangerouslySetInnerHTML={{ __html: svg.replace('width="1200" height="1200"', '') }} />
          : <div style={{ aspectRatio: '1', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 12, textAlign: 'center', color: '#54635B' }}><QrCode size={54} />{web && suivi ? 'Crée ton lien pour voir le code.' : 'Remplis les cases, le code apparaît ici.'}</div>}
          {svg && mot && <p style={{ font: '400 21px/1.3 var(--font-fraunces),serif', textAlign: 'center', marginTop: 12 }}>{mot}</p>}
        </div>
      </section>
      <section className="mf-c">
        {tabs}
        <div className="fm">
          <Pastilles label="Que se passe-t-il quand on le scanne ?" value={type} onChange={v => { setType(v); setErr(null) }} choix={TYPES} />
          {['wifi', 'itineraire', 'appel', 'sms'].includes(type) && <Choix logements={logements} id={id} onChange={choisir} />}
          {type === 'wifi' && <>
            <Ligne Icon={WifiHigh} label="Nom du réseau" large><input value={ssid} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Exactement comme sur la box" onChange={e => setSsid(e.target.value)} /></Ligne>
            {!ouvert && <Ligne Icon={Lock} label="Mot de passe" large><input value={mdp} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Avec les majuscules" onChange={e => setMdp(e.target.value)} /></Ligne>}
            <Interrupteur t="Réseau sans mot de passe" on={ouvert} onChange={setOuvert} />
          </>}
          {web && <>
            {!(suivi && lien) && <Ligne Icon={type === 'avis' ? Star : LinkSimple} label={type === 'avis' ? 'Ton lien d’avis Google' : 'Adresse à ouvrir'} large><input type="url" inputMode="url" value={url} autoCapitalize="none" placeholder={type === 'avis' ? 'https://g.page/r/…/review' : 'https://'} onChange={e => setUrl(e.target.value)} /></Ligne>}
            <Interrupteur t="Pouvoir changer le lien plus tard" s="Le code imprimé reste le même, tu changes seulement la page qu’il ouvre" on={suivi} onChange={v => { setSuivi(v); setErr(null) }} />
            {suivi && <div className="w" style={{ display: 'grid', gap: 10 }}>
              {!lien && <button type="button" className="mf-cta l" style={{ justifySelf: 'start' }} onClick={creer} disabled={pending || !direct}>{pending ? 'Création…' : 'Créer ce lien'}</button>}
              {lien && <button type="button" className="mf-lk" onClick={() => { setChoisi(null); setUrl('') }}>Créer un autre lien</button>}
              {liens.length > 0 && <div className="fm-v" style={{ maxHeight: 'none' }}>{liens.map(x => modif?.id === x.id
                ? <div key={x.id} style={{ display: 'flex', gap: 8 }}><input className="mf-in" type="url" aria-label="Nouvelle adresse" value={modif.v} onChange={e => setModif({ id: x.id, v: e.target.value })} /><button type="button" className="mf-ok" aria-label="Enregistrer cette adresse" disabled={pending} onClick={changerCible}><Check size={17} weight="bold" /></button></div>
                : <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 2 }}><button type="button" className={x.id === choisi ? 'on' : ''} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, minHeight: 54, padding: '7px 12px', border: 0, borderRadius: 14, background: x.id === choisi ? '#004C3F' : 'none', color: x.id === choisi ? '#fff' : 'var(--text)', textAlign: 'left', font: '500 15px/1.3 var(--font-outfit),sans-serif' }} aria-pressed={x.id === choisi} onClick={() => setChoisi(x.id)}><span style={{ flex: 1, minWidth: 0 }}>{x.label}{x.target_url.replace(/^https?:\/\/(www\.)?/, '') !== x.label && <small style={{ color: x.id === choisi ? 'rgba(255,255,255,.78)' : undefined }}>{x.target_url.replace(/^https?:\/\/(www\.)?/, '')}</small>}<small style={{ color: x.id === choisi ? 'rgba(255,255,255,.78)' : undefined }}>{x.click_count ? `Ouvert ${x.click_count} fois` : 'Pas encore ouvert'}</small></span></button>
                  <button type="button" className="mf-rb" style={{ flex: 'none' }} aria-label={`Changer la page de ${x.label}`} onClick={() => setModif({ id: x.id, v: x.target_url })}><PencilSimple size={18} /></button><button type="button" className="mf-rb" style={{ flex: 'none' }} aria-label={`Supprimer ${x.label}`} onClick={() => supprimer(x)}><Trash size={18} /></button></div>)}</div>}
            </div>}
          </>}
          {type === 'itineraire' && <Ligne Icon={MapPin} label="Adresse du logement" large><input value={adresse} placeholder="12 rue des Lilas, 69001 Lyon" onChange={e => setAdresse(e.target.value)} /></Ligne>}
          {(type === 'appel' || type === 'sms') && <Ligne Icon={Phone} label="Ton numéro" large><input type="tel" value={tel} placeholder="+33 6 12 34 56 78" onChange={e => setTel(e.target.value)} /></Ligne>}
          {type === 'sms' && <Ligne Icon={ChatText} label="Message déjà écrit" large><input value={texte} maxLength={160} placeholder="Facultatif" onChange={e => setTexte(e.target.value)} /></Ligne>}
          {type === 'mail' && <Ligne Icon={Envelope} label="Ton adresse e-mail" large><input type="email" value={mail} placeholder="toi@exemple.fr" onChange={e => setMail(e.target.value)} /></Ligne>}
          <Ligne Icon={PencilSimple} label="Texte sous le code, à l’impression" large><input value={mot} maxLength={50} placeholder="Facultatif" onChange={e => setMots(m => ({ ...m, [type]: e.target.value }))} /></Ligne>
          <EnPlus t="Couleur, forme et logo">
            <div className="fm-q"><span className="n">La couleur</span><div className="ot-co">{[{ v: '#0B1D16', t: 'Presque noir' }, ...COULEURS.filter(c => c.v !== '#2B2B2B')].map(c => <button key={c.v} type="button" className={c.v === couleur ? 'on' : ''} aria-pressed={c.v === couleur} aria-label={c.t} title={c.t} style={{ background: c.v }} onClick={() => setCouleur(c.v)}>{c.v === couleur && <Check size={18} weight="bold" />}</button>)}</div></div>
            <Pastilles label="La forme" value={rond ? 'rond' : 'carre'} onChange={v => setRond(v === 'rond')} choix={[{ v: 'rond', t: 'Points ronds' }, { v: 'carre', t: 'Carrés' }]} />
            <Interrupteur t="Fond transparent" s="Pour le poser toi-même sur un fond clair" on={transparent} onChange={setTransparent} />
            <div className="mf-wr w" style={{ gap: 18 }}><label className="mf-lk mf-file"><ImageSquare size={17} />{logo ? 'Changer le logo' : 'Mettre mon logo au centre'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const x = await lireLogo(f, 240); if (x) setLogo(x); else setErr('Choisis une image PNG ou JPEG de moins de 12 Mo.') }} /></label>{logo && <button type="button" className="mf-lk del" onClick={() => setLogo(null)}>Retirer</button>}</div>
          </EnPlus>
        </div>
        {err && <Erreur>{err}</Erreur>}
        <div className="mf-wr" style={{ gap: '10px 20px' }}>
          <button type="button" className="mf-cta g" disabled={!svg} onClick={papier}><Printer size={18} />Imprimer</button>
          <button type="button" className="mf-lk" disabled={!svg} onClick={image}><DownloadSimple size={16} />Image</button>
          <button type="button" className="mf-lk" disabled={!svg} onClick={() => svg && telecharger(new Blob([svg], { type: 'image/svg+xml' }), `${nom}.svg`)}><DownloadSimple size={16} />SVG</button>
        </div>
        <small>Essaie-le avec ton téléphone avant d’en imprimer plusieurs.</small>
      </section>
      {dialog}
    </div>
  )
}
