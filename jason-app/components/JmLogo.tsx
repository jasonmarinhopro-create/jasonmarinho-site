interface JmLogoProps {
  size?: number
  color?: string // gardé pour compatibilité, inutilisé
}

/**
 * Logo JM (version A, 07/12/2026) : blanc et doré, pour un fond vert ou sombre.
 * Fichiers produits par scripts/marque/build-logo.py (public/marque/).
 */
export default function JmLogo({ size = 22 }: JmLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/marque/logo-jm-blanc.svg"
      alt="Jason Marinho"
      width={size}
      height={size}
      style={{ display: 'block', width: size, height: size }}
    />
  )
}
