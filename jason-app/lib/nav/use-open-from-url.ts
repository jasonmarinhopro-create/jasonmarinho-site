'use client'
// Liens directs du bouton « + » de la barre du bas (29/11/2026) : une page
// ouverte avec ?new=… lance son formulaire, puis le paramètre est retiré de
// l'adresse (un rechargement ou un retour ne le rouvre pas). Lu dans
// window.location pour ne pas imposer de Suspense (useSearchParams).
import { useEffect, useRef } from 'react'

export function useOpenFromUrl(value: string, open: () => void, param = 'new') {
  const done = useRef(false)
  const openRef = useRef(open)
  openRef.current = open
  useEffect(() => {
    if (done.current) return
    const url = new URL(window.location.href)
    if (url.searchParams.get(param) !== value) return
    done.current = true
    url.searchParams.delete(param)
    window.history.replaceState(window.history.state, '', url.pathname + (url.search ? url.search : '') + url.hash)
    openRef.current()
  }, [value, param])
}
