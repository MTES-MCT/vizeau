import { Fragment } from 'react'
import Tooltip from '@codegouvfr/react-dsfr/Tooltip'
import LabelInfo from '../LabelInfo'

export type MetasListProps = {
  metas: {
    content: string | null
    iconId: string | null
    tooltip?: string
  }[]
  size?: 'xs' | 'sm' | 'md'
  color?: string
}

export default function MetasList({ metas, size = 'md', color }: MetasListProps) {
  return (
    <div className="flex gap-x-4 gap-y-1 flex-wrap">
      {metas?.map((meta, index) => {
        const labelInfo = (
          <LabelInfo icon={meta.iconId} label={meta.content || ''} size={size} color={color} />
        )
        return meta.tooltip ? (
          <Tooltip key={index + (meta.content ?? '')} kind="hover" title={meta.tooltip}>
            {labelInfo}
          </Tooltip>
        ) : (
          <Fragment key={index + (meta.content ?? '')}>{labelInfo}</Fragment>
        )
      })}
    </div>
  )
}
