interface JmLogoProps {
  size?: number
  color?: string // gardé pour compatibilité, inutilisé
  /** Couleur selon le thème du dashboard : crème sur fond sombre, vert en thème clair. */
  adaptive?: boolean
}

/**
 * Logo JM (version A, 07/12/2026). Par défaut blanc et doré, pour un fond vert.
 * Fichiers produits par scripts/marque/build-logo.py (public/marque/).
 */
export default function JmLogo({ size = 22, adaptive = false }: JmLogoProps) {
  const style = { width: size, height: size }
  if (!adaptive) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/marque/guidhote-icone-blanc.svg" alt="Guidhôte" width={size} height={size} style={{ display: 'block', ...style }} />
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="jm-logo-dark" src="/marque/guidhote-icone-sombre.svg" alt="Guidhôte" width={size} height={size} style={style} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="jm-logo-light" src="/marque/guidhote-icone-clair.svg" alt="" width={size} height={size} style={style} />
    </>
  )
}
