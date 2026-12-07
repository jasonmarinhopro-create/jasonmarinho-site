// Lien de parrainage → inscription du métier choisi, avec le code (cookie de
// 30 jours pour « Créer ma fiche » dans l'app, ?parrain= pour le site).
import { NextResponse } from 'next/server'
import { codeValide } from '@/lib/parrainage/regles'
import { metierParSlug } from '@/lib/pros/metiers'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: { code: string } }) {
  const code = String(params.code || '').toLowerCase()
  const m = metierParSlug(new URL(req.url).searchParams.get('m'))
  if (!codeValide(code) || !m) return NextResponse.redirect('https://jasonmarinho.com/tarifs')
  const res = NextResponse.redirect(`${m.inscription}?parrain=${code}`)
  res.cookies.set('jm_parrain', code, { maxAge: 30 * 86_400, httpOnly: true, sameSite: 'lax', secure: true, path: '/' })
  return res
}
