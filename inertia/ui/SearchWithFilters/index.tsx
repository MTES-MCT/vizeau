import { ChangeEvent, ReactNode, useState } from 'react'

import { fr } from '@codegouvfr/react-dsfr'
import { SearchBar } from '@codegouvfr/react-dsfr/SearchBar'
import Button from '@codegouvfr/react-dsfr/Button'
import SmallSection from '~/ui/SmallSection'

export type SearchWithFiltersProps = {
  searchPlaceholder?: string
  onSearchChange: (e: ChangeEvent<HTMLInputElement>) => void
  defaultSearchValue?: string
  searchValue?: string
  activeFiltersCount?: number
  children?: ReactNode
}

export default function SearchWithFilters({
  searchPlaceholder = 'Rechercher',
  onSearchChange,
  defaultSearchValue,
  searchValue,
  activeFiltersCount = 0,
  children,
}: SearchWithFiltersProps) {
  const [showFilters, setShowFilters] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <SearchBar
          className="flex flex-1"
          renderInput={({ className, id, type }) => (
            <input
              className={className}
              id={id}
              placeholder={searchPlaceholder}
              type={type}
              onChange={onSearchChange}
              value={searchValue}
              defaultValue={defaultSearchValue}
            />
          )}
        />
        {children && (
          <div style={{ position: 'relative' }}>
            <Button
              title={
                activeFiltersCount > 0
                  ? `Affichage des filtres (${activeFiltersCount} actif${activeFiltersCount > 1 ? 's' : ''})`
                  : 'Affichage des filtres'
              }
              iconId="fr-icon-filter-line"
              priority={showFilters ? 'primary' : 'secondary'}
              onClick={() => setShowFilters(!showFilters)}
              nativeButtonProps={{ 'aria-expanded': showFilters }}
            />
            {activeFiltersCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute fr-text--xs fr-mb-0 fr-px-1v text-center"
                style={{
                  top: -6,
                  right: -6,
                  minWidth: 18,
                  height: 18,
                  borderRadius: 9,
                  lineHeight: '18px',
                  fontWeight: 700,
                  color: fr.colors.decisions.text.inverted.grey.default,
                  background: fr.colors.decisions.background.flat.error.default,
                  pointerEvents: 'none',
                }}
              >
                {activeFiltersCount}
              </span>
            )}
          </div>
        )}
      </div>

      {children && (
        <div className={showFilters ? undefined : 'hidden'}>
          <SmallSection priority="secondary" title="Filtres" iconId="fr-icon-filter-line" hasBorder>
            {children}
          </SmallSection>
        </div>
      )}
    </div>
  )
}
