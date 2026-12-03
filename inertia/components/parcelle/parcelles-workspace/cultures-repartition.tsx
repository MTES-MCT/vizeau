import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'
import { useState } from 'react'

import { formatHectares } from '~/components/parcelle/parcelles-workspace/selection'
import StackedProgressBar, { type StackedProgressBarSegment } from '~/ui/StackedProgressBar'

type CulturesRepartitionProps = {
  segments: StackedProgressBarSegment[]
  size?: 'sm' | 'md'
}

/* Barre de répartition des cultures, dépliable en une barre par culture. */
export default function CulturesRepartition({ segments, size = 'md' }: CulturesRepartitionProps) {
  const [isOpen, setIsOpen] = useState(false)
  const total = segments.reduce((sum, culture) => sum + culture.value, 0)

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <StackedProgressBar segments={segments} size={size} />
        </div>
        <Button
          type="button"
          priority="tertiary no outline"
          iconId={isOpen ? 'fr-icon-arrow-down-s-line' : 'fr-icon-arrow-right-s-line'}
          size="small"
          iconPosition="right"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          title={
            isOpen ? 'Masquer la répartition des cultures' : 'Afficher la répartition des cultures'
          }
        >
          Détails
        </Button>
      </div>

      {isOpen && (
        // Nom et surface sur une ligne, barre dessous sur toute la largeur : les noms de culture
        // longs ne se tassent plus dans un tiers de colonne
        <ul
          className="flex flex-col gap-2 fr-pt-2v fr-mb-0"
          style={{ listStyle: 'none', padding: 0 }}
        >
          {segments.map((culture) => (
            <li key={culture.label} className="flex flex-col gap-1 fr-pb-0">
              <span className="flex items-baseline justify-between gap-2">
                <span className="fr-text--xs fr-text--bold fr-mb-0">{culture.label}</span>
                <span className="fr-text--xs fr-mb-0 shrink-0">
                  {formatHectares(culture.value)} ha
                </span>
              </span>
              <span
                className="block h-1 rounded-full overflow-hidden"
                // Fond contrasté : la piste reste visible sur le fond gris des tiroirs ouverts
                style={{ backgroundColor: fr.colors.decisions.background.contrast.grey.default }}
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${total > 0 ? (culture.value / total) * 100 : 0}%`,
                    backgroundColor: culture.color,
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
