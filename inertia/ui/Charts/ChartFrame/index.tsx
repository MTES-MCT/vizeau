import type { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import Tooltip from '@codegouvfr/react-dsfr/Tooltip'
import { cx } from '@codegouvfr/react-dsfr/tools/cx'

export type ChartFrameProps = {
  title: ReactNode
  subtitle?: ReactNode
  source?: ReactNode
  onExport?: () => void
  exportLabel?: string
  bordered?: boolean
  children: ReactNode
}

export default function ChartFrame({
  title,
  subtitle,
  source,
  onExport,
  exportLabel = 'Télécharger',
  bordered = true,
  children,
}: ChartFrameProps) {
  const greyText = fr.colors.decisions.text.mention.grey.default

  return (
    <div
      className={cx('flex flex-col', bordered && 'fr-p-5v')}
      style={
        bordered
          ? {
              backgroundColor: fr.colors.decisions.background.default.grey.default,
              border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
            }
          : undefined
      }
    >
      <div className="flex justify-between items-start gap-2 fr-mb-2w">
        <div className="flex flex-col">
          <h4 className="fr-mb-0" style={{ fontSize: '18px', lineHeight: '26px' }}>
            {title}
          </h4>
          {subtitle && (
            <p
              className="fr-mb-0"
              style={{ fontSize: '13px', lineHeight: '20px', color: greyText }}
            >
              {subtitle}
            </p>
          )}
        </div>
        {onExport && (
          <Tooltip kind="hover" title={exportLabel}>
            <button
              type="button"
              className="fr-btn fr-btn--tertiary-no-outline fr-btn--sm fr-icon-download-line"
              aria-label={exportLabel}
              onClick={onExport}
            />
          </Tooltip>
        )}
      </div>
      {children}
      {source && (
        <p className="fr-text--xs fr-mb-0 fr-mt-3v" style={{ color: greyText }}>
          {source}
        </p>
      )}
    </div>
  )
}
