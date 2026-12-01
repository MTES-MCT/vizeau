import { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import Badge from '@codegouvfr/react-dsfr/Badge'

import NiveauBadge, { Niveau, NiveauStatut } from './niveau-badge'

export type StatutCaptageCardProps = {
  statut: NiveauStatut
  niveau: Niveau
  label?: string
  meta?: ReactNode
  tags?: { label: string; severity?: 'info' | 'warning' | 'success' | 'error' | 'new' }[]
}

const TITLES: Record<NiveauStatut, string> = {
  administratif: 'Statut administratif',
  estimation: "Estimation Viz'eau",
}

/** Carte d'un des deux statuts d'un point de prélèvement, affichées côte à côte sur la fiche. */
export default function StatutCaptageCard({
  statut,
  niveau,
  label,
  meta,
  tags = [],
}: StatutCaptageCardProps) {
  return (
    <section
      className="flex flex-col gap-2 fr-px-5v fr-py-4v h-full"
      style={{
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        boxShadow: `inset 0 -4px 0 0 ${fr.colors.decisions.border.active.blueFrance.default}`,
        backgroundColor: fr.colors.decisions.background.default.grey.default,
      }}
    >
      <h3
        className="fr-text--xs fr-mb-0 uppercase"
        style={{
          fontWeight: 700,
          letterSpacing: '0.04em',
          color: fr.colors.decisions.text.mention.grey.default,
        }}
      >
        {TITLES[statut]}
      </h3>
      <p className="flex items-center gap-2 fr-text--lg fr-mb-0" style={{ fontWeight: 700 }}>
        <NiveauBadge statut={statut} niveau={niveau} />
        {label && <span>{label}</span>}
      </p>
      {meta && (
        <p
          className="fr-text--sm fr-mb-0"
          style={{ color: fr.colors.decisions.text.mention.grey.default }}
        >
          {meta}
        </p>
      )}
      {tags.length > 0 && (
        <ul className="fr-badges-group fr-mt-1v fr-mb-0">
          {tags.map((tag) => (
            <li key={tag.label}>
              <Badge small noIcon severity={tag.severity}>
                {tag.label}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
