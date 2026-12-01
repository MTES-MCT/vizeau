import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'
import { RadioButtons } from '@codegouvfr/react-dsfr/RadioButtons'
import { fr } from '@codegouvfr/react-dsfr'

import { OptionType } from './index.js'
import MoreButton from '../MoreButton/index'

export type DropdownAction<T> = {
  value: T
  label: string
  iconId?: string
  isCritical?: boolean
  onClick: (value: T) => void
}

export type DropdownItemProps<T> = {
  item: OptionType<T>
  isLast?: boolean
  /** « radio » pour un choix unique ; `name` regroupe alors les boutons. */
  type?: 'checkbox' | 'radio'
  name?: string
  onToggle: (value: T) => void
}

export default function DropdownItem<T extends string | number>({
  item,
  isLast,
  type = 'checkbox',
  name,
  onToggle,
}: DropdownItemProps<T>) {
  const hasActions = item.actions && item.actions.length > 0

  const handleChange = () => onToggle(item.value)

  // Sans compteur ni contenu riche, le libellé reste un simple texte, comme avant
  const label =
    item.count === undefined && !item.content ? (
      item.label
    ) : (
      <span className="flex items-center gap-2 w-full">
        <span className="flex-1">{item.content ?? item.label}</span>
        {item.count !== undefined && (
          <span
            className="fr-text--xs fr-mb-0"
            style={{
              color: fr.colors.decisions.text.mention.grey.default,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {item.count.toLocaleString('fr-FR')}
          </span>
        )}
      </span>
    )
  const nativeInputProps = {
    name: type === 'radio' ? (name ?? 'selector') : item.value.toString(),
    value: item.value,
    onChange: handleChange,
    checked: item.isSelected,
    disabled: item.isDisabled,
  }

  const mappedActions = item.actions?.map((action) => ({
    label: action.label,
    iconId: action.iconId,
    isCritical: action.isCritical,
    onClick: () => action.onClick(item.value),
  }))

  return (
    <div
      className="flex items-center justify-between fr-py-1v fr-px-2v relative"
      style={{
        borderBottom: `${isLast ? 'none' : `solid 1px ${fr.colors.decisions.border.default.grey.default}`}`,
      }}
      role="option"
      aria-selected={item.isSelected}
    >
      <div className="flex-1">
        {type === 'radio' ? (
          <RadioButtons
            small
            className="fr-mb-0"
            name={name ?? 'selector'}
            options={[{ label, nativeInputProps }]}
          />
        ) : (
          <Checkbox small options={[{ label, nativeInputProps }]} />
        )}
      </div>

      {hasActions && <MoreButton actions={mappedActions || []} />}
    </div>
  )
}
