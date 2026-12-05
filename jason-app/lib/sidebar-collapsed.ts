// Menu réduit (choix propre à l'appareil, Sidebar.tsx) : gardé en
// localStorage ET dans un cookie lu par le serveur (05/12/2026). Sans le
// cookie, le menu sortait d'abord en grand (252 px) puis se réduisait à
// 68 px une fois le JavaScript chargé : une barre qui s'ouvre puis se
// referme sur la gauche pendant le chargement.
export const SIDEBAR_COLLAPSED_COOKIE = 'jm-sidebar-collapsed'

export function writeSidebarCollapsedCookie(on: boolean) {
  try {
    document.cookie = on
      ? `${SIDEBAR_COLLAPSED_COOKIE}=1; Path=/; Max-Age=31536000; SameSite=Lax; Secure`
      : `${SIDEBAR_COLLAPSED_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`
  } catch { /* ignore */ }
}
