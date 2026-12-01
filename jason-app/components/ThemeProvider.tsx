'use client'

import { createContext, useContext, useEffect, useState } from 'react'

// 3 thèmes : light (par défaut), dark, amoled (true black pour OLED).
// toggleTheme : clair ↔ sombre (amoled conservé pour l'existant, hors cycle)
type Theme = 'dark' | 'light' | 'amoled'

interface ThemeCtx {
  theme: Theme
  /** Bascule clair ↔ sombre */
  toggleTheme: () => void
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

  function applyTheme(next: Theme) {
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
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    if (doc.startViewTransition && !reduce) {
      doc.startViewTransition(() => { root.setAttribute('data-theme', next) })
      return
    }
    root.classList.add('theme-switching')
    root.setAttribute('data-theme', next)
    window.setTimeout(() => root.classList.remove('theme-switching'), 300)
  }

  function toggleTheme() {
    // Deux modes proposés : clair ↔ sombre. AMOLED (noir pur) reste pris en
    // charge pour les comptes qui l'avaient déjà, mais n'est plus dans le
    // cycle : quasi identique au sombre, il rendait le bouton confus.
    applyTheme(theme === 'light' ? 'dark' : 'light')
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme: applyTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
