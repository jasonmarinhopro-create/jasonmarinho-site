'use client'

import { useCallback, useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'
import Link from 'next/link'
import { BookOpen, Car, CaretDown, Check, Clock, DownloadSimple, FirstAid, ImageSquare, ListChecks, Lock, Phone, Printer, Thermometer, Trash, WifiHigh } from '@phosphor-icons/react/dist/ssr'
import { Erreur, Interrupteur, Ligne, Pastilles } from '@/components/mf/form'
import { dessinerAffiche } from '@/lib/affiche/dessin'
import { imprimerAffiche, lireLogo, nomFichier, pdfAffiche, telecharger } from '@/lib/affiche/sortie'
import { COULEURS, MAX_REGLES, REGLES, STYLES, afficheDeDepart, type AfficheData, type Bloc, type CleBloc } from '@/lib/affiche/types'
import { Choix } from '../_ui/ui'
import { saveAffiche } from './actions'
import type { LogementPret } from './AfficheEtQr'

/** Un sujet de l'affiche, sur une ligne : le toucher ouvre ses champs, l'interrupteur le montre ou le cache */
function Sujet({ Icon, t, s, on, onChange, ouvert, ouvrir, children }: { Icon: ElementType; t: string; s?: string; on: boolean; onChange: (v: boolean) => void; ouvert?: boolean; ouvrir?: (v: boolean) => void; children?: ReactNode }) {
  const deplie = on && !!ouvert && !!children
  return (
    <div className="ot-l">
      <div className="fm-s">
        <button type="button" className="ot-lt" aria-expanded={children ? deplie : undefined} onClick={() => { if (!on) { onChange(true); ouvrir?.(true) } else if (children) ouvrir?.(!deplie); else onChange(false) }}><Icon size={21} /><span>{t}{s && <small>{s}</small>}</span>{on && children && <CaretDown size={15} style={{ transition: 'transform .2s', transform: deplie ? 'rotate(180deg)' : undefined }} />}</button>
        <button type="button" role="switch" className="ot-in" aria-checked={on} aria-label={`Montrer : ${t}`} onClick={() => { onChange(!on); ouvrir?.(!on) }}><i aria-hidden /></button>
      </div>
      {deplie && <div>{children}</div>}
    </div>
  )
}

const TEXTES: { k: CleBloc; Icon: ElementType; t: string; label: string; ex: string }[] = [
  { k: 'parking', Icon: Car, t: 'Se garer', label: 'Où se garer', ex: 'Place 14, au sous-sol' },
  { k: 'waste', Icon: Trash, t: 'Les poubelles', label: 'Où, et comment trier', ex: 'Dans la cour. Bac jaune pour les emballages' },
  { k: 'climate', Icon: Thermometer, t: 'Le chauffage et la clim', label: 'Comment régler', ex: 'Le bouton rond de l’entrée' },
]

export default function Affiche({ tabs, logements, id, setId, standard }: { tabs: ReactNode; logements: LogementPret[]; id: string | null; setId: (id: string) => void; standard: boolean }) {
  const l = logements.find(x => x.id === id) ?? null
  const [d, setD] = useState<AfficheData>(() => l?.data ?? afficheDeDepart(null))
  const [etat, setEtat] = useState<'' | 'attente' | 'ok'>(''), [err, setErr] = useState<string | null>(null), [occupe, setOccupe] = useState(false), [ouvert, setOuvert] = useState<string | null>(d.wifiSsid ? null : 'wifi')
  const o = (k: string) => ({ ouvert: ouvert === k, ouvrir: (v: boolean) => setOuvert(x => v ? k : x === k ? null : x) })
  const toile = useRef<HTMLCanvasElement>(null), idAffiche = useRef(l?.afficheId ?? null), touche = useRef(false), tour = useRef(0)
  const changer = (p: Partial<AfficheData>) => { touche.current = true; setD(x => ({ ...x, ...p })) }
  const bloc = (k: CleBloc, p: Partial<Bloc>) => { touche.current = true; setD(x => ({ ...x, blocks: { ...x.blocks, [k]: { ...x.blocks[k], ...p } } })) }

  useEffect(() => {
    const n = ++tour.current
    const t = setTimeout(async () => {
      const c = await dessinerAffiche(d, { filigrane: !standard, echelle: 1.5 }).catch(() => null)
      const v = toile.current
      if (!c || !v || n !== tour.current) return
      v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0)
    }, tour.current === 1 ? 0 : 140)
    return () => clearTimeout(t)
  }, [d, standard])

  // Gardée toute seule, une seconde après la dernière touche. Une file : deux
  // enregistrements à la suite créaient deux affiches pour le même logement.
  const file = useRef<Promise<void>>(Promise.resolve()), aGarder = useRef<AfficheData | null>(null)
  const garder = useCallback(() => {
    if (!l) return
    file.current = file.current.then(async () => {
      const x = aGarder.current
      if (!x) return
      aGarder.current = null
      const r = await saveAffiche({ logementId: l.id, data: x as unknown as Record<string, unknown>, existingId: idAffiche.current ?? undefined }).catch(() => null)
      if (r && 'id' in r && r.id) { idAffiche.current = r.id; l.afficheId = r.id; setErr(null); setEtat(aGarder.current ? 'attente' : 'ok') }
      else { setEtat(''); setErr('Je n’ai pas pu garder tes changements. Vérifie ta connexion.') }
    })
  }, [l])
  useEffect(() => {
    if (!touche.current || !l) return
    l.data = d
    aGarder.current = d
    setEtat('attente')
    const t = setTimeout(garder, 1000)
    return () => clearTimeout(t)
  }, [d, l, garder])
  // Changement de logement ou d'onglet avant la fin de la seconde
  const dernier = useRef(garder)
  dernier.current = garder
  useEffect(() => () => { if (aGarder.current) dernier.current() }, [])

  const sortir = async (quoi: 'papier' | 'pdf' | 'image') => {
    setErr(null); setOccupe(true)
    try {
      const c = await dessinerAffiche(d, { filigrane: !standard, echelle: 3 }), nom = nomFichier('affiche', d.logementNom)
      if (quoi === 'papier') imprimerAffiche(c)
      else if (quoi === 'pdf') await pdfAffiche(c, `${nom}.pdf`)
      else telecharger(c.toDataURL('image/png'), `${nom}.png`)
    } catch { setErr('L’affiche n’a pas pu se préparer. Réessaie.') }
    setOccupe(false)
  }
  const regle = (v: typeof REGLES[number]['v']) => {
    const a = d.selectedRules
    if (a.includes(v)) return changer({ selectedRules: a.filter(x => x !== v) })
    const sans = a.filter(x => !(v === 'no-pets' && x === 'pets-ok') && !(v === 'pets-ok' && x === 'no-pets'))
    if (sans.length < MAX_REGLES) changer({ selectedRules: [...sans, v] })
  }

  return (
    <div className="mf-g21 ot-af">
      <section className="mf-c ot-pap"><canvas ref={toile} className="ot-a4" width={794} height={1123} role="img" aria-label={`Aperçu de l’affiche ${d.logementNom}`} /></section>
      <section className="mf-c">
        {tabs}
        <div className="mf-ti"><h2>{l ? `Déjà remplie avec ${l.nom}` : 'Remplis-la en une minute'}</h2>{etat && <small role="status">{etat === 'ok' ? <><Check size={13} weight="bold" /> Gardée</> : 'Je garde…'}</small>}</div>
        <div className="fm">
          <Choix logements={logements} id={id} onChange={setId} />
          {!l && <Ligne label="Nom du logement" large><input value={d.logementNom} maxLength={60} placeholder="La Grange" onChange={e => changer({ logementNom: e.target.value })} /></Ligne>}
          <Sujet {...o('wifi')} Icon={WifiHigh} t="Le Wi-Fi" s={d.wifiSsid ? `« ${d.wifiSsid} »` : 'Le voyageur vise le code, et il est connecté'} on={!d.sansWifi} onChange={v => changer({ sansWifi: !v })}>
            <Ligne Icon={WifiHigh} label="Nom du réseau"><input value={d.wifiSsid ?? ''} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={60} placeholder="Exactement comme sur la box" onChange={e => changer({ wifiSsid: e.target.value })} /></Ligne>
            <Ligne Icon={Lock} label="Mot de passe"><input value={d.wifiPassword ?? ''} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={90} placeholder="Avec les majuscules" onChange={e => changer({ wifiPassword: e.target.value })} /></Ligne>
          </Sujet>
          <Sujet {...o('depart')} Icon={Clock} t="Le départ" s={d.blocks.checkout.time ? `Avant ${d.blocks.checkout.time}` : undefined} on={d.blocks.checkout.enabled} onChange={v => bloc('checkout', { enabled: v })}>
            <Ligne label="Avant quelle heure"><input value={d.blocks.checkout.time ?? ''} maxLength={20} placeholder="11 h" onChange={e => bloc('checkout', { time: e.target.value })} /></Ligne>
            <Ligne label="Que faire en partant"><input value={d.blocks.checkout.text ?? ''} maxLength={160} placeholder="Laisse les clés dans la boîte" onChange={e => bloc('checkout', { text: e.target.value })} /></Ligne>
          </Sujet>
          <Sujet {...o('hote')} Icon={Phone} t="Comment te joindre" s={d.blocks.host.enabled ? d.blocks.host.phone || 'Numéro à écrire' : undefined} on={d.blocks.host.enabled} onChange={v => bloc('host', { enabled: v })}>
            <Ligne label="Téléphone"><input type="tel" value={d.blocks.host.phone ?? ''} maxLength={30} placeholder="06 12 34 56 78" onChange={e => bloc('host', { phone: e.target.value })} /></Ligne>
            <Ligne label="Prénom, et quand appeler"><input value={d.blocks.host.name ?? ''} maxLength={60} placeholder="Facultatif" onChange={e => bloc('host', { name: e.target.value })} /></Ligne>
          </Sujet>
          <Sujet {...o('regles')} Icon={ListChecks} t="Les règles" s={d.selectedRules.length ? REGLES.filter(r => d.selectedRules.includes(r.v)).map(r => r.fr).join(', ') : 'Six au plus, avec leurs dessins'} on={d.selectedRules.length > 0} onChange={v => changer({ selectedRules: v ? afficheDeDepart(l).selectedRules : [] })}>
            <div className="fm-p">{REGLES.map(r => { const on = d.selectedRules.includes(r.v); return <button key={r.v} type="button" className={on ? 'on' : ''} aria-pressed={on} disabled={!on && d.selectedRules.length >= MAX_REGLES && !['no-pets', 'pets-ok'].includes(r.v)} onClick={() => regle(r.v)}>{r.fr}</button> })}</div>
          </Sujet>
          {TEXTES.map(x => <Sujet key={x.k} {...o(x.k)} Icon={x.Icon} t={x.t} s={d.blocks[x.k].enabled ? d.blocks[x.k].text || 'À écrire' : undefined} on={d.blocks[x.k].enabled} onChange={v => bloc(x.k, { enabled: v })}>
            <Ligne label={x.label}><input value={d.blocks[x.k].text ?? ''} maxLength={200} placeholder={x.ex} onChange={e => bloc(x.k, { text: e.target.value })} /></Ligne>
          </Sujet>)}
          <Sujet {...o('livret')} Icon={BookOpen} t="Ton livret d’accueil" s="Un deuxième code vers le reste des informations" on={d.blocks.guide.enabled} onChange={v => bloc('guide', { enabled: v })}>
            <Ligne label="Son adresse"><input type="url" inputMode="url" value={d.blocks.guide.url ?? ''} autoCapitalize="none" placeholder="https://" onChange={e => bloc('guide', { url: e.target.value })} /></Ligne>
          </Sujet>
          <Sujet Icon={FirstAid} t="Les numéros d’urgence" s={(d.pays ?? 'FR') === 'FR' ? '112, 15, 18 et 17' : 'Le 112'} on={d.showEmergency} onChange={v => changer({ showEmergency: v })} />
          <div className="ot-l">
            <button type="button" className="fm-s" aria-expanded={ouvert === 'style'} onClick={() => setOuvert(x => x === 'style' ? null : 'style')}><ImageSquare size={21} /><span>Style, couleur, langue et logo<small>{STYLES.find(x => x.v === d.style)?.t}, {(COULEURS.find(c => c.v.toLowerCase() === d.accentColor.toLowerCase())?.t ?? 'ta couleur').toLowerCase()}, {d.language === 'en' ? 'anglais' : 'français'}</small></span><span className="mf-lk" style={{ flex: 'none' }}>{ouvert === 'style' ? 'Fermer' : 'Changer'}</span></button>
            {ouvert === 'style' && <div>
              <Pastilles label="Le style" value={d.style ?? 'couleur'} onChange={v => changer({ style: v })} choix={STYLES} />
              <p className="mf-p">Doux et Blanc utilisent beaucoup moins d’encre.</p>
              <div className="fm-q"><span className="n">La couleur</span><div className="ot-co">{COULEURS.map(c => { const on = c.v.toLowerCase() === d.accentColor.toLowerCase(); return <button key={c.v} type="button" className={on ? 'on' : ''} aria-pressed={on} aria-label={c.t} title={c.t} style={{ background: c.v }} onClick={() => changer({ accentColor: c.v })}>{on && <Check size={18} weight="bold" style={c.v === '#FFD56B' ? { color: '#0B1D16' } : undefined} />}</button> })}</div></div>
              <Pastilles label="La langue des titres" value={d.language} onChange={v => changer({ language: v })} choix={[{ v: 'fr', t: 'Français' }, { v: 'en', t: 'Anglais' }]} />
              {l && <Ligne label="Nom écrit sur l’affiche"><input value={d.logementNom} maxLength={60} onChange={e => changer({ logementNom: e.target.value })} /></Ligne>}
              <Ligne label="Un mot d’accueil"><input value={d.tagline ?? ''} maxLength={90} placeholder="Faites comme chez vous." onChange={e => changer({ tagline: e.target.value })} /></Ligne>
              <div className="mf-wr" style={{ gap: 18 }}>
                <label className="mf-lk mf-file"><ImageSquare size={17} />{d.logoUrl ? 'Changer mon logo' : 'Ajouter mon logo'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const x = await lireLogo(f); if (x) changer({ logoUrl: x }); else setErr('Choisis une image PNG ou JPEG de moins de 12 Mo.') }} /></label>
                {d.logoUrl && <button type="button" className="mf-lk del" onClick={() => changer({ logoUrl: undefined })}>Retirer le logo</button>}
              </div>
            </div>}
          </div>
        </div>
        {err && <Erreur>{err}</Erreur>}
        {!standard && <p className="mf-p" style={{ background: 'var(--mf-soft)', borderRadius: 16, padding: '12px 15px' }}>Avec l’offre Découverte, un filigrane reste sur l’affiche. <Link href="/dashboard/abonnement" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>L’enlever</Link></p>}
        <div className="mf-wr" style={{ gap: '10px 20px' }}>
          <button type="button" className="mf-cta g" disabled={occupe} onClick={() => sortir('papier')}><Printer size={18} />Imprimer</button>
          <button type="button" className="mf-lk" disabled={occupe} onClick={() => sortir('pdf')}><DownloadSimple size={16} />PDF</button>
          <button type="button" className="mf-lk" disabled={occupe} onClick={() => sortir('image')}><DownloadSimple size={16} />Image</button>
        </div>
      </section>
    </div>
  )
}
