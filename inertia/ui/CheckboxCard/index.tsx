import type { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

import TruncatedText from '../TruncatedText'
import MetasList, { MetasListProps } from '../MetasList'
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'

import './checkbox-card.css'
import TagsList, { TagsListProps } from '../TagsList'

export type CheckboxCardProps = {
  value: string
  title: string
  subtitle?: string
  iconId?: string
  metas?: MetasListProps['metas']
  tags?: TagsListProps['tags']
  isSelected?: boolean
  onCheck?: (value: string, checked: boolean) => void
  footer?: ReactNode
}

export default function CheckboxCard({
  value,
  title,
  subtitle,
  iconId,
  metas,
  tags,
  isSelected = false,
  onCheck,
  footer,
}: CheckboxCardProps) {
  return (
    <div
      className="checkbox-card-effect flex flex-col gap-3 w-full fr-p-1w cursor-pointer"
      style={{
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
        backgroundColor: fr.colors.decisions.background.default.grey.default,
      }}
    >
      <div className="flex gap-2">
        {iconId && (
          <div
            className="flex items-center justify-center w-fit fr-p-1w aspect-square"
            style={{
              backgroundColor: fr.colors.decisions.background.flat.blueFrance.default,
              color: fr.colors.decisions.text.inverted.grey.default,
            }}
          >
            <span className={`${iconId} fr-icon--lg aspect-square`} aria-hidden="true" />
          </div>
        )}

        <div className="flex flex-col gap-1 w-full">
          <div className="flex flex-col w-full">
            <div className="flex gap-2 items-center flex-wrap">
              <TruncatedText maxLines={1} className="fr-m-0 fr-text--lg font-bold">
                {title}
              </TruncatedText>
              {tags && tags.length > 0 && <TagsList tags={tags} limit={5} size="sm" />}
            </div>

            {subtitle && (
              <TruncatedText
                maxLines={1}
                className="fr-mb-0 fr-text--sm"
                style={{ color: fr.colors.decisions.text.mention.grey.default }}
              >
                {subtitle}
              </TruncatedText>
            )}
          </div>
          {metas && metas.length > 0 && <MetasList metas={metas} size="xs" />}
          {footer}
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox
            options={[
              {
                label: <span className="fr-sr-only">{title}</span>,
                nativeInputProps: {
                  name: value,
                  value: value,
                  checked: isSelected,
                  onChange: () => onCheck && onCheck(value, !isSelected),
                },
              },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
