import type { ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { DsfrProviderBase, StartDsfrOnHydration } from '@codegouvfr/react-dsfr/next-app-router'
import type {} from '@codegouvfr/react-dsfr/spa'

declare module '@codegouvfr/react-dsfr/spa' {
  interface RegisterLink {
    Link: typeof Link
  }
}

/**
 * `startReactDsfr` lance le JS du DSFR avant l'hydratation, qui modifie alors le HTML rendu
 * côté serveur. Ce provider (sans dépendance à Next malgré son chemin) attend l'hydratation.
 */
export default function DsfrProvider({ children }: { children: ReactNode }) {
  return (
    <DsfrProviderBase lang="fr" Link={Link} defaultColorScheme="system">
      {children}
      <StartDsfrOnHydration />
    </DsfrProviderBase>
  )
}
