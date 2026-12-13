// Profil du processeur de l'app sur le serveur OVH (13/12/2026) : pendant N
// secondes, quelles fonctions occupent le processeur. Diagnostic de la
// fluidité, lancé par le workflow « Serveur : diagnostic ». Ne renvoie que des
// noms de fonctions et de fichiers, jamais de donnée. Protégé par CRON_SECRET,
// absent de Vercel.
import { NextResponse } from 'next/server'
import { Session } from 'node:inspector/promises'
import { topFonctions, type CpuProfile } from '@/lib/perf/cpu-profile'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

let enCours = false

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (process.env.VERCEL === '1' || !secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  if (enCours) return NextResponse.json({ error: 'déjà en cours' }, { status: 409 })
  const s = Math.min(120, Math.max(5, Number(new URL(req.url).searchParams.get('s')) || 30))
  enCours = true
  const session = new Session()
  try {
    session.connect()
    await session.post('Profiler.enable')
    await session.post('Profiler.setSamplingInterval', { interval: 2000 })
    await session.post('Profiler.start')
    await new Promise(r => setTimeout(r, s * 1000))
    const { profile } = await session.post('Profiler.stop') as { profile: CpuProfile }
    return NextResponse.json({ secondes: s, ...topFonctions(profile, 40) })
  } finally {
    session.disconnect()
    enCours = false
  }
}
