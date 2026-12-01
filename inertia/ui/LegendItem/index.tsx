import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'
import { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import { Tooltip } from '@codegouvfr/react-dsfr/Tooltip'

export type LegendItemProps = {
  hint?: string
  label: string
  color?: string
  symbol?: ReactNode
  count?: number
  description?: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
}

export default function LegendItem({
  hint,
  label,
  color,
  symbol,
  count,
  description,
  checked,
  disabled,
  onChange,
}: LegendItemProps) {
  return (
    <Checkbox
      className="fr-mb-0"
      small
      options={[
        {
          label: (
            <div className="flex items-center gap-2 w-full">
              {symbol}
              {!symbol && color && (
                <div
                  className={`w-3 h-3 rounded-full shrink-0 ${color}`}
                  style={{ backgroundColor: color }}
                />
              )}
              <span className="fr-text--sm fr-mb-0 flex items-center gap-1">
                {label}
                {hint && (
                  <span onClickCapture={(e) => e.stopPropagation()}>
                    <Tooltip kind="hover" title={hint} />
                  </span>
                )}
              </span>
              {count !== undefined && (
                <span
                  className="fr-text--xs fr-mb-0 fr-ml-auto"
                  style={{
                    color: fr.colors.decisions.text.mention.grey.default,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {count.toLocaleString('fr-FR')}
                </span>
              )}
            </div>
          ),
          hintText: description,
          nativeInputProps: {
            name: label.toLowerCase(),
            value: label.toLowerCase(),
            checked: checked,
            disabled: disabled,
            onChange: onChange,
          },
        },
      ]}
    />
  )
}
