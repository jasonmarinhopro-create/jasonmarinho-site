// Dessins des trois gestes du client sur Airbnb : compte, annonce, invitation.
// Couleurs portées par deux variables : --d1 (trait et formes), --d2 (touche jaune).
import type { EtapeClient } from '@/lib/refonte/suivi'

const D: Record<EtapeClient, React.ReactNode> = {
  compte: <>
    <rect x="16" y="24" width="88" height="58" rx="11" fill="var(--d3)" stroke="var(--d1)" strokeWidth="2.5" />
    <circle cx="42" cy="47" r="9" fill="var(--d2)" /><path d="M27 71c1-10 8-14 15-14s14 4 15 14" fill="var(--d1)" />
    <path d="M67 45h26M67 56h19M67 67h12" stroke="var(--d1)" strokeWidth="3.5" strokeLinecap="round" opacity=".55" />
    <circle cx="101" cy="27" r="12" fill="var(--d2)" /><path d="m95.5 27 4 4 7-8" fill="none" stroke="#3A2C00" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  annonce: <>
    <path d="M20 86h80" stroke="var(--d1)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M30 84V48l30-25 30 25v36z" fill="var(--d3)" stroke="var(--d1)" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M23 53 60 22l37 31" fill="none" stroke="var(--d1)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M52 84V66a8 8 0 0 1 16 0v18z" fill="var(--d1)" /><rect x="37" y="55" width="11" height="12" rx="2.5" fill="var(--d2)" /><rect x="72" y="55" width="11" height="12" rx="2.5" fill="var(--d2)" />
    <circle cx="60" cy="45" r="4.5" fill="var(--d2)" />
  </>,
  cohote: <>
    <circle cx="40" cy="42" r="13" fill="var(--d1)" /><path d="M17 82c1-17 11-23 23-23s22 6 23 23z" fill="var(--d1)" />
    <circle cx="80" cy="42" r="13" fill="var(--d2)" /><path d="M57 82c1-17 11-23 23-23s22 6 23 23z" fill="var(--d2)" stroke="var(--d4)" strokeWidth="3" />
    <circle cx="60" cy="23" r="11" fill="var(--d3)" stroke="var(--d1)" strokeWidth="2.5" /><path d="M60 18v10M55 23h10" stroke="var(--d1)" strokeWidth="2.5" strokeLinecap="round" />
  </>,
}
export default function Dessin({ quoi }: { quoi: EtapeClient }) { return <svg viewBox="0 0 120 100" aria-hidden focusable="false">{D[quoi]}</svg> }
