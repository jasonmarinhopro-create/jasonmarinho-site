// « Où en es-tu ? » (26/12/2026) : réponse du pro à l'e-mail du jour 5, sans
// connexion. Confirmation par bouton : un antivirus qui ouvre les liens des
// e-mails ne répond pas à la place du pro.
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { appliquerSuitePro, etatSuitePro } from '@/lib/demandes/suite-serveur'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Où en es-tu ? · Guidhôte', robots: { index: false, follow: false } }

const DASH = { photographe: 'ma-fiche-photographe', menage: 'ma-fiche-menage', depannage: 'ma-fiche-depannage' } as const

async function repondre(formData: FormData) {
  'use server'
  const token = String(formData.get('token') ?? '')
  const ok = await appliquerSuitePro(token)
  redirect(`/demande/suite/${encodeURIComponent(token)}?${ok ? 'ok=1' : 'erreur=1'}`)
}

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const { token: raw } = await params
  const q = await searchParams
  const token = decodeURIComponent(raw)
  const e = await etatSuitePro(token, q.ok === '1')
  const qui = e.etat === 'invalide' ? '' : e.prenom || 'l’hôte'
  const TITRES = { fait: `Tu travailles avec ${qui} ?`, en_cours: `Tu es en contact avec ${qui} ?`, non: 'Tu ne peux finalement pas ?' }
  const EXPLIQUE = {
    fait: 'La demande passe en « Gagnée » dans tes Demandes reçues.',
    en_cours: 'Je le note, et je ne t’envoie pas d’autre rappel.',
    non: 'La demande repart chez un autre pro de la zone. Elle passe en « Perdue » dans tes Demandes reçues.',
  }
  const BOUTONS = { fait: 'Oui, c’est bon', en_cours: 'Oui, on en parle', non: 'Je ne peux pas' }
  const MERCI = {
    fait: 'Bravo, et merci de me l’avoir dit.',
    en_cours: 'Merci. Bonne discussion avec l’hôte.',
    non: 'Pas de souci. Je cherche un autre pro pour cette demande.',
  }
  return (
    <main style={s.page}>
      <div style={s.card}>
        <div style={s.brand}>Guidhôte</div>
        {e.etat === 'invalide' ? (
          <>
            <h1 style={s.title}>Lien introuvable</h1>
            <p style={s.text}>Ce lien n’est plus valable. Tu retrouves la demande dans ton espace, rubrique Demandes reçues.</p>
            <a href="/auth/login" style={s.btn}>Ouvrir mon espace</a>
          </>
        ) : e.etat === 'fait' ? (
          <>
            <h1 style={s.title}>C’est noté</h1>
            <p style={s.text}>{MERCI[e.reponse]}</p>
            <a href={`/dashboard/${DASH[e.metier]}/demandes`} style={s.link}>Voir mes Demandes reçues</a>
          </>
        ) : (
          <>
            <h1 style={s.title}>{TITRES[e.reponse]}</h1>
            <p style={s.text}>{EXPLIQUE[e.reponse]}</p>
            {q.erreur && <p style={{ ...s.text, color: 'var(--danger-text)' }}>La réponse n’est pas passée. Essaie encore dans un instant.</p>}
            <form action={repondre}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" style={s.btn}>{BOUTONS[e.reponse]}</button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', background: 'var(--bg)' },
  card: { width: '100%', maxWidth: 480, background: 'var(--panel-bg)', border: '1px solid var(--panel-border)', borderRadius: 20, padding: '32px 28px', display: 'flex', flexDirection: 'column', gap: 14 },
  brand: { fontFamily: 'var(--font-fraunces), serif', fontSize: 18, color: 'var(--text)' },
  title: { fontFamily: 'var(--font-fraunces), serif', fontSize: 26, fontWeight: 400, color: 'var(--text)', margin: 0, lineHeight: 1.2 },
  text: { fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6, margin: 0 },
  btn: { display: 'inline-block', textAlign: 'center', textDecoration: 'none', padding: '12px 22px', borderRadius: 999, border: 'none', background: '#FFD56B', color: '#3A2C00', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  link: { fontSize: 14, fontWeight: 600, color: 'var(--accent-text)' },
}
