import { Link } from '@adonisjs/inertia/react'
import { fr } from '@codegouvfr/react-dsfr'
import { cx } from '@codegouvfr/react-dsfr/tools/cx'

import './list-item.css'

import MetasList, { MetasListProps } from '../MetasList'
import MoreButton, { MoreButtonProps } from '../MoreButton'
import TagsList, { TagsListProps } from '../TagsList'
import TruncatedText from '../TruncatedText'
import { ReactNode } from 'react'

export type AdditionalInfosProps = {
  iconId?: string
  message?: string
  alert?: {
    text?: string
    severity?: 'infos' | 'warning' | 'error' | 'success'
  }
}

export type ListItemProps = {
  variant?: 'default' | 'compact'
  priority?: 'primary' | 'secondary'
  title?: ReactNode | string
  subtitle?: ReactNode | string
  iconId?: string
  tags?: TagsListProps['tags']
  metas?: MetasListProps['metas']
  actions?: MoreButtonProps['actions']
  additionalInfos?: AdditionalInfosProps
  hasBorder?: boolean
  linkProps?: { href: string; preserveScroll?: boolean; preserveState?: boolean }
  hideTooltip?: boolean
  onClick?: () => void
  disabled?: boolean
  footer?: ReactNode
}

export const AdditionnalInfos = ({
  iconId,
  message,
  alert,
}: {
  iconId?: string
  message?: string
  alert?: { text?: string; severity?: 'infos' | 'warning' | 'error' | 'success' }
}) => {
  const severitiesIcons = {
    infos: { iconId: 'fr-icon-info-fill', color: fr.colors.decisions.text.default.info.default },
    warning: {
      iconId: 'fr-icon-warning-fill',
      color: fr.colors.decisions.text.default.warning.default,
    },
    error: { iconId: 'fr-icon-error-fill', color: fr.colors.decisions.text.default.error.default },
    success: {
      iconId: 'fr-icon-checkbox-fill',
      color: fr.colors.decisions.text.default.success.default,
    },
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      {(iconId || message) && (
        <div
          className="flex items-center gap-1"
          style={{ color: fr.colors.decisions.text.label.blueFrance.default }}
        >
          {iconId && <span className={`${iconId} fr-icon--sm`} aria-hidden="true" />}
          {message && <span className="fr-text--sm fr-mb-0"> {message}</span>}
        </div>
      )}

      {alert && (
        <div className="flex items-center gap-1">
          {alert.severity && (
            <span
              className={`${severitiesIcons[alert.severity || 'infos'].iconId} fr-icon--sm`}
              aria-hidden="true"
              style={{ color: severitiesIcons[alert.severity || 'infos'].color }}
            ></span>
          )}
          {alert?.text && <span className="fr-text--sm fr-mb-0">{alert.text}</span>}
        </div>
      )}
    </div>
  )
}

export default function ListItem({
  tags,
  title,
  subtitle,
  metas,
  actions,
  priority = 'primary',
  variant = 'default',
  iconId,
  additionalInfos,
  hasBorder = false,
  linkProps,
  hideTooltip = false,
  onClick: onClickProp,
  disabled = false,
  footer,
}: ListItemProps) {
  // Un élément désactivé garde l'apparence primary et n'est plus cliquable
  const effectivePriority = disabled ? 'primary' : priority
  const onClick = disabled ? undefined : onClickProp
  const isLink = Boolean(linkProps) && !disabled
  const isClickable = isLink || Boolean(onClick)
  // Un <button> ne peut pas contenir le bouton du menu d'actions
  const isButton = !isLink && Boolean(onClick) && !actions?.length
  let Wrapper: typeof Link | 'button' | 'div' = 'div'
  let wrapperProps = {}
  if (isLink && linkProps) {
    Wrapper = Link
    wrapperProps = {
      href: linkProps.href,
      preserveScroll: linkProps.preserveScroll,
      preserveState: linkProps.preserveState,
    }
  } else if (isButton) {
    Wrapper = 'button'
    wrapperProps = { type: 'button' }
  }
  const handleClick = onClick
    ? (e: React.MouseEvent) => {
        e.stopPropagation()
        e.preventDefault()
        onClick()
      }
    : undefined
  const wrapperClassName = cx(
    isClickable && 'list-item-effect',
    onClick && 'cursor-pointer',
    isButton && 'w-full text-left',
    disabled && 'relative'
  )
  const disabledProps = disabled ? { 'aria-disabled': true } : {}
  const disabledOverlay = disabled && (
    <div className="list-item-disabled-overlay" aria-hidden="true" />
  )

  if (variant === 'compact') {
    return (
      <Wrapper
        {...wrapperProps}
        {...disabledProps}
        className={wrapperClassName}
        onClick={handleClick}
      >
        <div
          className={`flex flex-col gap-3 w-full ${hasBorder ? 'fr-p-1w' : ''}`}
          style={{
            border: hasBorder
              ? `1px solid ${fr.colors.decisions.border.default.grey.default}`
              : 'none',
            backgroundColor:
              effectivePriority === 'primary'
                ? fr.colors.decisions.background.default.grey.default
                : fr.colors.decisions.background.alt.blueFrance.default,
          }}
        >
          <div className="flex flex-col gap-3">
            {additionalInfos && (
              <AdditionnalInfos
                iconId={additionalInfos?.iconId}
                message={additionalInfos?.message}
                alert={additionalInfos?.alert}
              />
            )}
            <div>
              <div className="items-center flex gap-2">
                <div className="flex flex-1 items-center gap-2 flex-wrap min-w-0">
                  <div className="flex items-center gap-1 min-w-0">
                    {iconId && (
                      <span
                        className={`${iconId} fr-icon--md`}
                        aria-hidden="true"
                        style={{ color: fr.colors.decisions.text.label.blueFrance.default }}
                      ></span>
                    )}
                    {typeof title === 'string' ? (
                      <div className="flex-1 min-w-0">
                        <TruncatedText maxLines={1} className="fr-m-0 fr-text--md font-bold">
                          {title}
                        </TruncatedText>
                      </div>
                    ) : (
                      <div className="flex-1">{title}</div>
                    )}
                  </div>
                  {tags && tags.length > 0 && <TagsList tags={tags} limit={5} size="sm" />}
                </div>

                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    e.preventDefault()
                  }}
                >
                  {actions && actions.length > 0 && (
                    <MoreButton actions={actions} disabled={disabled} />
                  )}
                </div>
              </div>

              {metas && metas.length > 0 && <MetasList metas={metas} size="sm" />}
              {footer && <div className="fr-mt-1v">{footer}</div>}
            </div>
          </div>
        </div>
        {disabledOverlay}
      </Wrapper>
    )
  }

  return (
    <Wrapper
      {...wrapperProps}
      {...disabledProps}
      className={wrapperClassName}
      onClick={handleClick}
    >
      <div
        className="fr-card flex-1 fr-p-2w flex flex-col gap-3 w-full"
        style={{
          backgroundColor:
            effectivePriority === 'primary'
              ? fr.colors.decisions.background.default.grey.default
              : fr.colors.decisions.background.alt.blueFrance.default,
        }}
      >
        {additionalInfos && (
          <AdditionnalInfos
            iconId={additionalInfos?.iconId}
            message={additionalInfos?.message}
            alert={additionalInfos?.alert}
          />
        )}
        <div>
          {tags && tags.length > 0 && <TagsList tags={tags} size="sm" limit={5} />}

          <div className="flex items-start">
            <div className="flex flex-1 flex-col min-w-0">
              <div className="flex items-center gap-1 min-w-0">
                {iconId && (
                  <span
                    className={`${iconId} fr-icon--md`}
                    aria-hidden="true"
                    style={{ color: fr.colors.decisions.text.label.blueFrance.default }}
                  ></span>
                )}
                {typeof title === 'string' ? (
                  <div className="flex-1 min-w-0">
                    <TruncatedText
                      maxLines={1}
                      className="fr-m-0 fr-text--md font-bold"
                      hideTooltip={hideTooltip}
                    >
                      {title}
                    </TruncatedText>
                  </div>
                ) : (
                  title
                )}
              </div>
              {typeof subtitle === 'string' ? (
                <TruncatedText
                  maxLines={1}
                  className="fr-mb-0 fr-text--sm"
                  style={{ color: fr.colors.decisions.text.mention.grey.default }}
                  hideTooltip={hideTooltip}
                >
                  {subtitle}
                </TruncatedText>
              ) : (
                subtitle
              )}
            </div>

            <div
              onClick={(e) => {
                e.stopPropagation()
                e.preventDefault()
              }}
            >
              {actions && actions.length > 0 && (
                <MoreButton actions={actions} disabled={disabled} />
              )}
            </div>
          </div>

          {metas && metas.length > 0 && <MetasList metas={metas} size="sm" />}
          {footer && <div className="fr-mt-1v">{footer}</div>}
        </div>
      </div>
      {disabledOverlay}
    </Wrapper>
  )
}
