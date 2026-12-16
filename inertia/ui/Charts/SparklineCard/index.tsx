import { fr } from '@codegouvfr/react-dsfr'

import TruncatedText from '~/ui/TruncatedText'
import ColorSwatch from '~/ui/ColorSwatch'
import Sparkline, { type SparklineProps } from '~/ui/Charts/Sparkline'
import { formatHectares } from '~/functions/surface'
import { formatEvolution, getEvolutionColor, getEvolutionPercent } from '~/functions/evolution'

export default function SparklineCard({ label, color, years, values }: SparklineProps) {
  const lastIndex = years.length - 1
  const evolution = getEvolutionPercent(values)

  return (
    <div
      className="fr-p-3v flex flex-col gap-1 min-w-0"
      style={{
        backgroundColor: fr.colors.decisions.background.default.grey.default,
        border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <ColorSwatch color={color} />
        <TruncatedText maxLines={1} className="fr-text--sm fr-mb-0 font-bold min-w-0">
          {label}
        </TruncatedText>
      </div>

      <div className="flex items-baseline gap-1">
        <span className="font-bold" style={{ fontSize: '18px', lineHeight: '26px' }}>
          {formatHectares(values[lastIndex])}
        </span>
        <span
          className="fr-text--sm fr-mb-0"
          style={{ color: fr.colors.decisions.text.mention.grey.default }}
        >
          ha en {years[lastIndex]}
        </span>
        <span
          className="fr-text--sm fr-mb-0 fr-ml-auto font-bold"
          style={{ color: getEvolutionColor(evolution) }}
        >
          {formatEvolution(evolution)}
        </span>
      </div>

      {years.length > 1 && <Sparkline label={label} color={color} years={years} values={values} />}
    </div>
  )
}
