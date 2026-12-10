import { useSyncExternalStore } from 'react'
import { DEFAULT_TIME_ZONE } from '~/functions/date'

const subscribe = () => () => {}
const getClientTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const getServerTimeZone = () => DEFAULT_TIME_ZONE

// Pendant l'hydratation, React utilise le fuseau du serveur pour que le HTML corresponde,
// puis refait un rendu avec celui du navigateur.
export function useTimeZone(): string {
  return useSyncExternalStore(subscribe, getClientTimeZone, getServerTimeZone)
}
