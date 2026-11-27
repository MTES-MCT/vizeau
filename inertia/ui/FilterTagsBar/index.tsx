import { ReactNode } from 'react'
import Tag from '@codegouvfr/react-dsfr/Tag'

export type FilterTag<T extends string> = {
  value: T
  label: ReactNode
  count: number
  isPressed: boolean
}

export type FilterTagsBarProps<T extends string> = {
  /** Nom du groupe, lu par les lecteurs d'écran. */
  ariaLabel: string
  tags: FilterTag<T>[]
  onToggle: (value: T) => void
}

/**
 * Filtres rapides : étiquettes DSFR sélectionnables, chacune avec son nombre de résultats.
 * Sert à la répartition par estimation et aux vues de travail de la liste des points.
 */
export default function FilterTagsBar<T extends string>({
  ariaLabel,
  tags,
  onToggle,
}: FilterTagsBarProps<T>) {
  return (
    <ul className="fr-tags-group fr-mb-0" aria-label={ariaLabel}>
      {tags.map((tag) => (
        <li key={tag.value}>
          <Tag
            as="button"
            pressed={tag.isPressed}
            nativeButtonProps={{ type: 'button', onClick: () => onToggle(tag.value) }}
          >
            <span className="flex items-center gap-2">
              {tag.label}
              <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
                {tag.count.toLocaleString('fr-FR')}
              </strong>
            </span>
          </Tag>
        </li>
      ))}
    </ul>
  )
}
