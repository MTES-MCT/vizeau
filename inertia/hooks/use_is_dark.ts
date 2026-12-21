import { useSyncExternalStore } from 'react'

const THEME_ATTRIBUTE = 'data-fr-theme'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: [THEME_ATTRIBUTE] })
  return () => observer.disconnect()
}

/** `useIsDark` de react-dsfr lève une erreur au rendu serveur sans son provider, propre à Next.js. */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.getAttribute(THEME_ATTRIBUTE) === 'dark',
    () => false
  )
}
