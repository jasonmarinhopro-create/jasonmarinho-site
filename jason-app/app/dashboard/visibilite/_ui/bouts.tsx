'use client'

// Petits morceaux partagés par les trois onglets de Trouver des voyageurs
import { useState, type ElementType, type ReactNode } from 'react'
import { CaretRight, Minus, Plus } from '@phosphor-icons/react/dist/ssr'

/** Une ligne à toucher en entier */
export function Rang({ Icon, t, s, etat = '', onClick, long }: { Icon: ElementType; t: ReactNode; s?: ReactNode; etat?: '' | 'now' | 'ok'; onClick?: () => void; long?: boolean }) {
  const dans = <><span className="mf-ic"><Icon size={19} /></span><span className="mf-x"><b>{t}</b>{s && <small>{s}</small>}</span>{onClick && <CaretRight size={16} />}</>
  const cls = `mf-li tv-r${etat ? ` ${etat}` : ''}${long ? ' li' : ''}`
  return onClick ? <button type="button" className={cls} onClick={onClick}>{dans}</button> : <div className={cls}>{dans}</div>
}

/** Une carte repliée sur téléphone, toujours ouverte sur ordinateur */
export function Pli({ lab, t, children, large }: { lab: string; t: string; children: ReactNode; large?: boolean }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <section className={`mf-c tv-pli${ouvert ? ' ouv' : ''}${large ? ' tv-large' : ''}`}>
      <p className="tv-lab">{lab}</p>
      <div className="tv-pt"><h2>{t}</h2><button type="button" className="tv-plus" aria-expanded={ouvert} aria-label={`${ouvert ? 'Replier' : 'Ouvrir'} : ${t}`} onClick={() => setOuvert(o => !o)}>{ouvert ? <Minus size={18} /> : <Plus size={18} />}</button></div>
      {children}
    </section>
  )
}

/** Titre avec sa partie en jaune entre étoiles : « Libre *du 8 au 11 janvier*. » */
export function Titre({ children }: { children: string }) {
  const [a, b, c] = children.split('*')
  return <h1>{a}{b && <em>{b}</em>}{c}</h1>
}
