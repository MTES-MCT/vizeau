import { values } from 'lodash-es'
import { GROUPES_CULTURAUX } from '~/functions/cultures_group'

import LegendItem from '~/ui/LegendItem'

export function getCulturesItems(culturesInViewport: string[] | null) {
  return values(GROUPES_CULTURAUX).filter(
    (culture) => !culturesInViewport || culturesInViewport.includes(String(culture.group_code))
  )
}

export function areAllCulturesVisible(
  visibleCultures: string[],
  culturesInViewport: string[] | null
) {
  return getCulturesItems(culturesInViewport).every((culture) =>
    visibleCultures.includes(String(culture.group_code))
  )
}

export default function CulturesFilters({
  visibleCultures,
  culturesInViewport,
  onToggleCulture,
}: {
  visibleCultures: string[]
  /** `null` pour afficher toutes les cultures. */
  culturesInViewport: string[] | null
  onToggleCulture: (code: string) => void
}) {
  const culturesItems = getCulturesItems(culturesInViewport)

  if (culturesItems.length === 0) {
    return <p className="fr-text--sm fr-mb-0">Aucune culture dans la zone visible de la carte.</p>
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        {culturesItems.map((culture) => {
          const isVisible = visibleCultures.includes(String(culture.group_code))
          return (
            <div key={culture.group_code} style={{ opacity: isVisible ? 1 : 0.5 }}>
              <LegendItem
                label={culture.label}
                color={culture.color}
                checked={isVisible}
                onChange={() => onToggleCulture(String(culture.group_code))}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
