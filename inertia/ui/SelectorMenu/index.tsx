import { fr } from '@codegouvfr/react-dsfr'
import { groupBy } from 'lodash-es'
import Button from '@codegouvfr/react-dsfr/Button'
import Input from '@codegouvfr/react-dsfr/Input'
import DropdownItem from '../InputWithSelector/dropdown-item'
import { OptionType } from '../InputWithSelector'
import React, { useId, useLayoutEffect, useRef, useState } from 'react'

const MENU_MAX_HEIGHT = '190px'
const MENU_Z_INDEX = 9999
const MENU_PLACEHOLDER = 'Aucune option disponible'

export type SelectorMenuProps<T extends string | number> = {
  options?: OptionType<T>[]
  placeholder?: string
  isMenuFullWidth?: boolean
  additionalActions?: React.ReactNode
  searchPlaceholder?: string
  onClearAll?: () => void
  type?: 'checkbox' | 'radio'
  minWidth?: number
  onOptionChange: (updatedOption: OptionType<T>) => void
}

type GroupHeaderProps = {
  id: string
  groupName: string
}

function GroupHeader({ id, groupName }: GroupHeaderProps) {
  return (
    <div
      className="font-bold fr-p-2v"
      style={{
        background: fr.colors.decisions.background.actionHigh.blueFrance.default,
        color: fr.colors.decisions.background.default.grey.default,
      }}
      id={id}
    >
      {groupName}
    </div>
  )
}

type OptionGroupProps<T extends string | number> = {
  groupName: string
  /** Nom des boutons radio, propre à chaque menu pour ne pas mêler deux menus d'une même page. */
  name: string
  options: OptionType<T>[]
  type?: 'checkbox' | 'radio'
  onToggle: (value: T) => void
}

function OptionGroup<T extends string | number>({
  groupName,
  name,
  options,
  type,
  onToggle,
}: OptionGroupProps<T>) {
  const headerId = useId()

  return (
    <div role={groupName ? 'group' : undefined} aria-labelledby={groupName ? headerId : undefined}>
      {groupName && <GroupHeader id={headerId} groupName={groupName} />}
      {options.map((option, index) => (
        <DropdownItem
          key={option.value}
          item={option}
          onToggle={onToggle}
          type={type}
          name={name}
          isLast={index === options.length - 1}
        />
      ))}
    </div>
  )
}

export default function SelectorMenu<T extends string | number>({
  placeholder,
  options,
  isMenuFullWidth = false,
  onOptionChange,
  additionalActions,
  searchPlaceholder,
  onClearAll,
  type = 'checkbox',
  minWidth,
}: SelectorMenuProps<T>) {
  const [searchTerm, setSearchTerm] = useState('')
  const menuId = useId()
  const menuRef = useRef<HTMLDivElement>(null)
  const [isAlignedRight, setIsAlignedRight] = useState(false)

  // Un menu plus large que son bouton peut sortir de l'écran : il s'aligne alors à droite du bouton
  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!minWidth || !menu) return
    setIsAlignedRight(menu.getBoundingClientRect().right > document.documentElement.clientWidth)
  }, [minWidth])

  const normalize = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const visibleOptions = searchTerm
    ? options?.filter((opt) => normalize(opt.label).includes(normalize(searchTerm)))
    : options

  const handleToggle = (value: T) => {
    const optionToUpdate = options?.find((opt) => opt.value === value)
    if (!optionToUpdate) return

    const updatedOption = {
      ...optionToUpdate,
      // Un bouton radio ne se désélectionne pas en cliquant à nouveau dessus
      isSelected: type === 'radio' ? true : !optionToUpdate.isSelected,
    }
    onOptionChange(updatedOption)
  }

  const optionsByGroup = groupBy(visibleOptions ?? [], (opt) => opt.group || '')
  const groupNames = Object.keys(optionsByGroup)
  const hasOptions = visibleOptions && visibleOptions.length > 0
  const hasSelection = options?.some((opt) => opt.isSelected)

  return (
    <div
      ref={menuRef}
      className="absolute shadow-lg flex flex-col gap-1 fr-p-2v"
      style={{
        top: '100%',
        left: isAlignedRight ? 'auto' : 0,
        right: 0,
        zIndex: MENU_Z_INDEX,
        background: fr.colors.decisions.background.default.grey.default,
        width: isMenuFullWidth ? '100%' : 'fit-content',
        minWidth,
      }}
    >
      {/* L'en-tête reste hors de la zone qui défile pour garder la recherche visible */}
      {(searchPlaceholder || onClearAll) && (
        <div className="flex flex-col gap-1">
          {searchPlaceholder && (
            <Input
              label={searchPlaceholder}
              hideLabel
              className="fr-mb-1v"
              nativeInputProps={{
                type: 'search',
                placeholder: searchPlaceholder,
                value: searchTerm,
                autoComplete: 'off',
                onChange: (e) => setSearchTerm(e.target.value),
              }}
            />
          )}
          {/* En tête de liste mais hors défilement ; toujours affiché, grisé sans sélection,
              pour ne pas décaler les options au premier clic */}
          {onClearAll && (
            <Button
              type="button"
              size="small"
              priority="tertiary no outline"
              className="self-end"
              disabled={!hasSelection}
              onClick={onClearAll}
            >
              Tout décocher
            </Button>
          )}
        </div>
      )}

      <div
        className="flex flex-col gap-1"
        style={{ maxHeight: MENU_MAX_HEIGHT, overflowY: 'auto', overflowX: 'hidden' }}
      >
        {hasOptions ? (
          groupNames.map((groupName) => (
            <OptionGroup
              key={groupName}
              groupName={groupName}
              name={`${menuId}-${groupName}`}
              options={optionsByGroup[groupName]}
              type={type}
              onToggle={handleToggle}
            />
          ))
        ) : (
          <div
            className="w-full italic text-center"
            style={{ color: fr.colors.decisions.text.mention.grey.default }}
          >
            {placeholder || MENU_PLACEHOLDER}
          </div>
        )}
      </div>

      {additionalActions && <div className="w-full">{additionalActions}</div>}
    </div>
  )
}
