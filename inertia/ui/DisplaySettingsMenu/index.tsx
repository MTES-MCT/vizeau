import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'
import Checkbox from '@codegouvfr/react-dsfr/Checkbox'
import RadioButtons from '@codegouvfr/react-dsfr/RadioButtons'

export type DisplayColumn = {
  value: string
  label: string
  isVisible: boolean
  isDisabled?: boolean
}

export type DisplaySettingsMenuProps = {
  columns: DisplayColumn[]
  onColumnToggle: (value: string) => void
  groupOptions?: { value: string; label: string }[]
  groupBy?: string
  onGroupByChange?: (value: string) => void
  hint?: string
}

/** Menu « Affichage » d'un tableau : colonnes affichées et regroupement des lignes. */
export default function DisplaySettingsMenu({
  columns,
  onColumnToggle,
  groupOptions,
  groupBy = '',
  onGroupByChange,
  hint,
}: DisplaySettingsMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [isAlignedLeft, setIsAlignedLeft] = useState(false)
  // Noms propres à chaque menu : deux groupes radio de même nom se décochent l'un l'autre
  const groupByName = `regroupement-${useId()}`

  // Sur un écran étroit, le menu aligné à droite du bouton sortirait de l'écran par la gauche
  useLayoutEffect(() => {
    if (!isOpen || !containerRef.current || !menuRef.current) return
    const { right } = containerRef.current.getBoundingClientRect()
    setIsAlignedLeft(right < menuRef.current.offsetWidth)
  }, [isOpen])

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as HTMLElement)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    if (isOpen) {
      document.addEventListener('pointerdown', handlePointerDown)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="h-fit" style={{ position: 'relative' }}>
      <Button
        type="button"
        size="small"
        priority="secondary"
        iconId="fr-icon-settings-5-line"
        onClick={() => setIsOpen(!isOpen)}
        nativeButtonProps={{ 'aria-expanded': isOpen }}
      >
        Affichage
      </Button>

      {isOpen && (
        <div
          ref={menuRef}
          className="absolute shadow-lg fr-p-4v"
          style={{
            top: 'calc(100% + 4px)',
            ...(isAlignedLeft ? { left: 0 } : { right: 0 }),
            zIndex: 50,
            width: 320,
            background: fr.colors.decisions.background.default.grey.default,
            border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
          }}
        >
          <Checkbox
            small
            legend="Colonnes affichées"
            hintText={hint}
            options={columns.map((column) => ({
              label: column.label,
              nativeInputProps: {
                name: 'colonnes',
                value: column.value,
                checked: column.isVisible,
                disabled: column.isDisabled,
                onChange: () => onColumnToggle(column.value),
              },
            }))}
          />
          {groupOptions && onGroupByChange && (
            <RadioButtons
              small
              className="fr-mb-0"
              legend="Regrouper les lignes par"
              name={groupByName}
              options={[{ value: '', label: 'Aucun regroupement' }, ...groupOptions].map(
                (option) => ({
                  label: option.label,
                  nativeInputProps: {
                    value: option.value,
                    checked: groupBy === option.value,
                    onChange: () => onGroupByChange(option.value),
                  },
                })
              )}
            />
          )}
        </div>
      )}
    </div>
  )
}
