import type { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import Tooltip from '@codegouvfr/react-dsfr/Tooltip'

export type ChartFrameProps = {
  // Le constat que montre le graphique (ex. « Estives et landes : 60 % de la SAU »)
  title: ReactNode
  // Ce qui est mesuré, avec l'unité
  subtitle?: ReactNode
  // Source des données, affichée sous le graphique
  source?: ReactNode
  // Affiche un bouton de téléchargement en haut à droite
  onExport?: () => void
  // Libellé du bouton de téléchargement, en info-bulle et pour les lecteurs d'écran
  exportLabel?: string
  children: ReactNode
}

/**
 * Cadre commun aux graphiques : constat en titre, mesure et unité en sous-titre, source en pied.
 */
export default function ChartFrame({
  title,
  subtitle,
  source,
  onExport,
  exportLabel = 'Télécharger',
  children,
}: ChartFrameProps) {
  const greyText = fr.colors.decisions.text.mention.grey.default

  return (
    <div
      className="fr-p-5v flex flex-col"
      style={{
        backgroundColor: fr.colors.decisions.background.default.grey.default,
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
      }}
    >
      <div className="flex justify-between items-start gap-2 fr-mb-2w">
        <div className="flex flex-col">
          <h5 className="fr-mb-0" style={{ fontSize: '18px', lineHeight: '26px' }}>
            {title}
          </h5>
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
