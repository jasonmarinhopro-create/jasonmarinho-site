// Lien perdu : le client tape son e-mail et le reçoit à nouveau.
import type { Metadata } from 'next'
import Cadre from '../Cadre'
import Retrouver from './Retrouver'

export const metadata: Metadata = { title: 'Retrouver ma commande · Guidhôte', robots: { index: false, follow: false } }
export default function Page() { return <Cadre etroit><Retrouver /></Cadre> }
