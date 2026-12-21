import { fr } from '@codegouvfr/react-dsfr'
import Button from '@codegouvfr/react-dsfr/Button'

import './empty-placeholder.css'

type PlaceholderSize = 'sm' | 'md' | 'lg'

const PICTOGRAM_SIZES: Record<PlaceholderSize, number> = { sm: 56, md: 110, lg: 320 }
const ICON_CLASSES: Record<PlaceholderSize, string> = {
  sm: '',
  md: 'custom-size',
  lg: 'custom-size-large',
}
const LABEL_CLASSES: Record<PlaceholderSize, string> = {
  sm: 'fr-mt-2v fr-mb-0 fr-text--sm',
  md: 'fr-mt-5v fr-mb-2v fr-text--md',
  lg: 'fr-mt-5v fr-mb-2v fr-text--xl',
}

type IllustrationProps = {
  pictogram?: React.ElementType
  illustrativeIcon?: string
  illustrationSrc?: string
  size: PlaceholderSize
}

const Illustration = ({
  size,
  pictogram,
  illustrativeIcon,
  illustrationSrc,
}: IllustrationProps) => {
  const customSize = PICTOGRAM_SIZES[size]

  if (pictogram) {
    const PictogramComponent = pictogram
    return <PictogramComponent height={customSize} width={customSize} />
  }
  if (illustrativeIcon) {
    return (
      <span
        className={`${illustrativeIcon} ${ICON_CLASSES[size]}`}
        aria-hidden="true"
        style={{
          color: fr.colors.decisions.text.actionHigh.blueFrance.default,
        }}
      ></span>
    )
  }

  if (illustrationSrc) {
    return <img src={illustrationSrc} alt="" height={customSize} width={customSize} />
  }
  return null
}

export type EmptyPlaceholderProps = {
  priority?: 'primary' | 'secondary'
  size?: PlaceholderSize
  label: string
  illustrativeIcon?: string
  illustrationSrc?: string
  pictogram?: React.ElementType
  hint?: string
  buttonLabel?: string
  actionAriaLabel?: string
  buttonIcon?: string
  handleClick?: () => void
  isDisabled?: boolean
}
export default function EmptyPlaceholder({
  priority = 'primary',
  size = 'md',
  label,
  pictogram,
  illustrativeIcon,
  illustrationSrc,
  hint,
  buttonLabel,
  actionAriaLabel,
  buttonIcon,
  handleClick,
  isDisabled,
}: EmptyPlaceholderProps) {
  return (
    <div
      className="flex flex-col items-center fr-p-4v"
      style={{
        backgroundColor:
          priority === 'secondary'
            ? 'transparent'
            : fr.colors.decisions.background.alt.blueFrance.default,
      }}
    >
      <div>
        <div className="flex flex-col items-center">
          <Illustration
            pictogram={pictogram}
            illustrativeIcon={illustrativeIcon}
            illustrationSrc={illustrationSrc}
            size={size}
          />
          {label && (
            <span className={`${LABEL_CLASSES[size]} text-center`} style={{ fontWeight: 300 }}>
              {label}
            </span>
          )}
        </div>

        {hint && (
          <p className={`fr-text--${size === 'lg' ? 'md' : 'sm'} text-center font-bold`}>{hint}</p>
        )}
      </div>

      {buttonLabel && (
        <Button
          size={size === 'lg' ? 'large' : size === 'sm' ? 'small' : 'medium'}
          iconId={buttonIcon as any}
          onClick={handleClick}
          aria-label={actionAriaLabel || buttonLabel}
          className="fr-mt-2v"
          disabled={isDisabled}
        >
          {buttonLabel}
        </Button>
      )}
    </div>
  )
}
