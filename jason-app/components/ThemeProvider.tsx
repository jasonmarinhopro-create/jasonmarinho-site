'use client'

import { createContext, useContext, useEffect, useState } from 'react'

// 3 thèmes : light (par défaut), dark, amoled (true black pour OLED).
// toggleTheme : clair ↔ sombre (amoled conservé pour l'existant, hors cycle)
type Theme = 'dark' | 'light' | 'amoled'

interface ThemeCtx {
  theme: Theme
  /** Bascule clair ↔ sombre ; avec le clic, le thème se propage depuis le bouton */
  toggleTheme: (e?: React.MouseEvent<HTMLElement>) => void
  /** Setter direct pour les UI qui exposent les 3 options */
  setTheme: (t: Theme) => void
}

const ThemeContext = createContext<ThemeCtx>({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {},
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light')

  useEffect(() => {
    // Read theme set by the inline script (already applied on <html>)
    const stored = document.documentElement.getAttribute('data-theme') as Theme | null
    if (stored === 'light' || stored === 'dark' || stored === 'amoled') setThemeState(stored)
  }, [])

  function applyTheme(next: Theme, depuis?: HTMLElement) {
    setThemeState(next)
    const root = document.documentElement
    // Barre d'état du téléphone : même couleur que le fond de la page
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', next === 'dark' ? '#03302A' : next === 'amoled' ? '#000000' : '#F7F8F6')
    try { localStorage.setItem('theme', next) } catch {}
    // 30/11/2026 (Jason : « effets bizarres, pas fluide » sur Trouver des
    // voyageurs et Partenaires) : les fonds en dégradé ne peuvent pas fondre
    // et sautaient pendant que le reste fondait. Fondu de toute la page d'un
    // bloc (View Transitions) quand le navigateur sait le faire ; sinon,
    // ancien fondu des couleurs (html.theme-switching, globals.css).
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<unknown> } }
    if (doc.startViewTransition && !reduce) {
      if (depuis) {
        // Cercle qui part du centre du bouton jusqu'au coin le plus éloigné
        const r = depuis.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
        root.style.setProperty('--tx', `${x}px`)
        root.style.setProperty('--ty', `${y}px`)
        root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
        root.classList.add('theme-reveal')
      }
      const t = doc.startViewTransition(() => { root.setAttribute('data-theme', next) })
      const fin = () => root.classList.remove('theme-reveal')
      t.finished.then(fin, fin)
      return
    }
    root.classList.add('theme-switching')
    root.setAttribute('data-theme', next)
    window.setTimeout(() => root.classList.remove('theme-switching'), 300)
  }

  function toggleTheme(e?: React.MouseEvent<HTMLElement>) {
    // Deux modes proposés : clair ↔ sombre. AMOLED (noir pur) reste pris en
    // charge pour les comptes qui l'avaient déjà, mais n'est plus dans le
    // cycle : quasi identique au sombre, il rendait le bouton confus.
    applyTheme(theme === 'light' ? 'dark' : 'light', e?.currentTarget.querySelector<HTMLElement>('.jm-more-sw') ?? e?.currentTarget)
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme: t => applyTheme(t) }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
