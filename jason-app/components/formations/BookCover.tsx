// Un livre de la bibliothèque des formations : couverture en papier découpé,
// reliure et tranche. La taille suit la largeur du parent (ratio 3/4).
// Le SVG vient de lib/formations/couvertures.ts (constantes écrites à la main).
import { couvertureDe } from '@/lib/formations/couvertures'

export default function BookCover({ slug, titre, big = false }: { slug: string; titre?: string; big?: boolean }) {
  const c = couvertureDe(slug, titre)
  return (
    <span className={`bk${big ? ' big' : ''}`} aria-hidden="true">
      <svg className="bk-art" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" style={{ background: c.fond }} dangerouslySetInnerHTML={{ __html: c.scene }} />
      <b className="bk-t" style={{ color: c.encre }}>{c.titre}</b>
      <i className="bk-r" />
    </span>
  )
}

/** À injecter une fois par page avec InlineStyle. */
export const BOOK_CSS = `
.bk { position: relative; display: block; aspect-ratio: 3/4; container-type: inline-size; margin: 0 6px 6px 0; border-radius: 3px 7px 7px 3px; box-shadow: 2px 1px 0 #FBF8EF, 3px 2px 0 #D8D2C2, 5px 3px 0 #FBF8EF, 6px 4px 0 #CFC8B6, 10px 16px 26px -10px rgba(0,30,24,.42); transition: transform .3s cubic-bezier(.2,.8,.2,1); }
.bk.big { margin: 0 11px 11px 0; box-shadow: 3px 1px 0 #FBF8EF, 4px 2px 0 #D8D2C2, 7px 3px 0 #FBF8EF, 8px 4px 0 #D8D2C2, 10px 5px 0 #FBF8EF, 11px 6px 0 #CFC8B6, 20px 34px 50px -16px rgba(0,0,0,.65); }
.bk-art { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 3px 7px 7px 3px; overflow: hidden; }
.bk-art > * { filter: drop-shadow(0 -1px 5px rgba(0,20,15,.32)); }
.bk-t { position: absolute; left: 13%; right: 8%; top: 8%; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 15px; font-size: max(15px, 11.2cqw); line-height: 1.14; letter-spacing: -.01em; text-wrap: balance; }
.bk-r { position: absolute; inset: 0; border-radius: 3px 7px 7px 3px; background: linear-gradient(90deg, rgba(0,0,0,.2) 0%, rgba(255,255,255,.22) 2.5%, rgba(255,255,255,0) 5%, rgba(0,0,0,.16) 6.5%, rgba(255,255,255,.12) 8.5%, rgba(255,255,255,0) 14%); }
a:hover > .bk { transform: translateY(-5px); }
@media (prefers-reduced-motion: reduce) { .bk { transition: none; } a:hover > .bk { transform: none; } }
`
