import { ReactNode } from 'react'
import { fr } from '@codegouvfr/react-dsfr'

import { Button } from '@codegouvfr/react-dsfr/Button'
import TruncatedText from '../TruncatedText'

export type SectionCardProps = {
  title?: string
  caption?: string
  description?: string
  titleAs?: 'h2' | 'h3' | 'h4'
  bordered?: boolean
  children: ReactNode
  icon?: string
  size?: 'small' | 'medium'
  background?: 'primary' | 'secondary'
  hideLongTitleTooltip?: boolean
  actionIcon?: string
  actionLabel?: string
  handleAction?: () => void
  additionalAction?: ReactNode
  /** Occupe toute la hauteur du parent : le contenu prend l'espace restant sous l'en-tête. */
  fillHeight?: boolean
}

export default function SectionCard({
  title,
  caption,
  description,
  titleAs = 'h4',
  bordered = true,
  children,
  icon,
  size = 'medium',
  background = 'primary',
  actionIcon,
  handleAction,
  actionLabel,
  additionalAction,
  hideLongTitleTooltip = false,
  fillHeight = false,
}: SectionCardProps) {
  const hasHeader = !!(title || icon || (handleAction && actionIcon))
  return (
    <section
      className={`flex flex-col fr-p-2w${hasHeader ? ' gap-6' : ''}${fillHeight ? ' h-full' : ''}`}
      style={{
        border: bordered
          ? `1px solid ${background === 'primary' ? fr.colors.decisions.border.default.grey.default : 'transparent'}`
          : 'none',
        backgroundColor:
          background === 'primary'
            ? fr.colors.decisions.background.default.grey.default
            : fr.colors.decisions.background.alt.blueFrance.default,
      }}
    >
      {hasHeader && (
        <div className="flex justify-between items-center gap-2 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            {size === 'small' ? (
              <div className={`flex gap-1 ${caption ? 'items-start' : 'items-center'}`}>
                {icon && (
                  <span
                    className={`${icon} fr-icon-md ${caption ? 'fr-mb-2w' : 'fr-mb-0'}`}
                    style={{ color: fr.colors.decisions.text.title.blueFrance.default }}
                    aria-hidden="true"
                  ></span>
                )}

                <div className="flex flex-col">
                  {title && (
                    <TruncatedText
                      maxLines={1}
                      className="fr-mb-0"
                      hideTooltip={hideLongTitleTooltip}
                      as="h6"
                    >
                      {title}
                    </TruncatedText>
                  )}
                  {caption && (
                    <span
                      className="fr-text--sm fr-mb-0"
                      style={{ color: fr.colors.decisions.text.mention.grey.default }}
                    >
                      {caption}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className={`flex gap-1 ${caption ? 'items-start' : 'items-center'}`}>
                {icon && (
                  <span
                    className={`${icon} ${caption ? 'fr-mb-2w' : 'fr-mb-0'}`}
                    style={{ color: fr.colors.decisions.text.title.blueFrance.default }}
                    aria-hidden="true"
                  ></span>
                )}

                <div className="flex flex-col">
                  {title && (
                    <TruncatedText
                      maxLines={2}
                      className="fr-h4 fr-mb-0"
                      hideTooltip={hideLongTitleTooltip}
                      as={titleAs}
                    >
                      {title}
                    </TruncatedText>
                  )}
                  {caption && (
                    <span
                      className="fr-mb-0"
                      style={{ color: fr.colors.decisions.text.mention.grey.default }}
                    >
                      {caption}
                    </span>
                  )}
                  {description && (
                    <p
                      className="fr-text--xs fr-mb-0 fr-mt-1v"
                      style={{ color: fr.colors.decisions.text.mention.grey.default }}
                    >
                      {description}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2 flex-wrap items-center justify-end">
            {additionalAction}
            {handleAction &&
              actionIcon &&
              (size === 'small' ? (
                <Button
                  iconId={actionIcon as any}
                  onClick={handleAction}
                  priority="tertiary"
                  size="small"
                  title={actionLabel || 'Action'}
                  className="whitespace-nowrap"
                />
              ) : (
                <Button
                  iconId={actionIcon as any}
                  onClick={handleAction}
                  priority="secondary"
                  className="whitespace-nowrap"
                >
                  {actionLabel}
                </Button>
              ))}
          </div>
        </div>
      )}

      <div className={fillHeight ? 'flex-1 min-h-0' : undefined}>{children}</div>
    </section>
  )
}
