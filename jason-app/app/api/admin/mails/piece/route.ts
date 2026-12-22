import { NextResponse, type NextRequest } from 'next/server'
import { isAdminRequest } from '@/lib/mail/admin-guard'
import { readAttachment } from '@/lib/mail/imap'
import type { MailAccountId } from '@/lib/mail/pure'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Pièce jointe d'un e-mail, lue sur le serveur de la boîte au moment du clic.
export async function GET(req: NextRequest) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  const u = req.nextUrl.searchParams
  const acc = u.get('acc') ?? ''
  const path = u.get('path') ?? ''
  const uid = Number(u.get('uid'))
  const index = Number(u.get('i'))
  if (!['guidhote', 'contact_jm', 'jason_jm'].includes(acc) || !path || path.length > 200 || !Number.isInteger(uid) || !Number.isInteger(index)) {
    return NextResponse.json({ error: 'Demande invalide' }, { status: 400 })
  }
  try {
    const f = await readAttachment(acc as MailAccountId, path, uid, index)
    const voir = u.get('voir') === '1' && /^(image\/(png|jpe?g|gif|webp)|application\/pdf)$/i.test(f.mimeType)
    const name = encodeURIComponent(f.filename.replace(/[\r\n"]/g, ''))
    return new NextResponse(new Uint8Array(f.content), {
      headers: {
        'Content-Type': voir ? f.mimeType : 'application/octet-stream',
        'Content-Disposition': `${voir ? 'inline' : 'attachment'}; filename*=UTF-8''${name}`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      },
    })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erreur' }, { status: 500 })
  }
}
