import { useState, useRef, useEffect } from 'react'

import SelectorMenu from '../SelectorMenu'
import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'
import { DropdownAction } from '../InputWithSelector/dropdown-item'

export type OptionType<T extends string | number> = {
  value: T
  label: string
  isSelected: boolean
  group?: string
  actions?: DropdownAction<T>[]
  count?: number
  content?: React.ReactNode
  isDisabled?: boolean
}

export type ButtonWithSelectorProps<T extends string | number> = {
  label: string
  priority?: 'primary' | 'secondary' | 'tertiary' | 'tertiary no outline'
  size?: 'small' | 'medium'
  options: OptionType<T>[]
  onOptionChange: (option: OptionType<T>) => void
  showSelection?: boolean
  onClear?: () => void
  searchPlaceholder?: string
  type?: 'checkbox' | 'radio'
  footer?: React.ReactNode
  menuMinWidth?: number
}

export default function ButtonWithSelector<T extends string | number>({
  label,
  priority = 'secondary',
  size = 'medium',
  options,
  onOptionChange,
  showSelection = false,
  onClear,
  searchPlaceholder,
  type,
  footer,
  menuMinWidth,
}: ButtonWithSelectorProps<T>) {
  const selected = options.filter((opt) => opt.isSelected)
  const isActive = showSelection && selected.length > 0
  const summary =
    selected.length <= 2
      ? selected.map((opt) => opt.label).join(', ')
      : `${selected.length} sélectionnés`
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Fermer le dropdown au clic en dehors ou avec Échap
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      // Ignore clicks on dropdown action menu
      const target = event.target as HTMLElement
      if (target.closest('.dropdown-action-menu')) return
      if (containerRef.current && !containerRef.current.contains(target)) {
        setDropdownOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setDropdownOpen(false)
      containerRef.current?.querySelector('button')?.focus()
    }
    if (dropdownOpen) {
      document.addEventListener('pointerdown', handlePointerDown)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dropdownOpen])

  return (
    <div style={{ position: 'relative' }} ref={containerRef} className="flex">
      <Button
        className="fr-m-0"
        size={size}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        priority={isActive ? 'primary' : priority}
        iconId={dropdownOpen ? 'fr-icon-arrow-up-s-line' : 'fr-icon-arrow-down-s-line'}
        iconPosition="right"
        style={{
          justifyContent: 'space-between',
          width: '100%',
        }}
        type="button"
        nativeButtonProps={{ 'aria-expanded': dropdownOpen }}
      >
        <span>
          {label}
          {isActive && <strong> : {summary}</strong>}
        </span>
      </Button>

      {onClear && isActive && (
        <Button
          className="fr-m-0"
          size={size}
          iconId="fr-icon-close-line"
          priority="primary"
          title={`Retirer le filtre ${label}`}
          onClick={onClear}
          type="button"
          style={{
            borderLeft: `1px solid color-mix(in srgb, ${fr.colors.decisions.text.inverted.blueFrance.default} 40%, transparent)`,
          }}
        />
      )}

      {options?.length > 0 && dropdownOpen && (
        <SelectorMenu
          options={options}
          onOptionChange={onOptionChange}
          searchPlaceholder={searchPlaceholder}
          onClearAll={onClear}
          type={type}
          additionalActions={footer}
          minWidth={menuMinWidth}
        />
      )}
    </div>
  )
}
