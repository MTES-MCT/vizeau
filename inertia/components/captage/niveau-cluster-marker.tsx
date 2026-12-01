import { fr } from '@codegouvfr/react-dsfr'
import type { Niveau } from './niveau-badge'
import { niveauColors } from './niveau-badge'

export type NiveauClusterMarkerProps = {
  counts: { niveau: Niveau; count: number }[]
  /** Taille en pixels du plus petit groupe ; les groupes plus fournis sont plus grands. */
  size?: number
  isSelected?: boolean
}

const MIN_HALF = 13 + 9

/** Groupe de points sur la carte : anneau découpé par niveau et nombre total au centre. */
export default function NiveauClusterMarker({
  counts,
  size = 40,
  isSelected = false,
}: NiveauClusterMarkerProps) {
  const total = counts.reduce((sum, { count }) => sum + count, 0)
  const r = Math.min(24, 13 + Math.log2(Math.max(total, 1)) * 2)
  const circumference = 2 * Math.PI * r
  // Marge pour l'anneau de sélection (rayon r + 7, trait de 3)
  const half = r + 9
  // La taille en pixels suit le rayon pour que le texte garde la même taille
  const pixelSize = (size * half) / MIN_HALF
  let offset = 0

  return (
    <svg
      width={pixelSize}
      height={pixelSize}
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      role="img"
    >
      <title>{`${total} point${total > 1 ? 's' : ''}`}</title>
      {isSelected && (
        <circle
          r={r + 7}
          fill="none"
          stroke={fr.colors.decisions.text.default.grey.default}
          strokeWidth={3}
        />
      )}
      <circle r={r + 3} fill={fr.colors.decisions.background.default.grey.default} />
      {counts
        .filter(({ count }) => count > 0)
        .map(({ niveau, count }) => {
          const length = (circumference * count) / total
          const segment = (
            <circle
              key={niveau}
              r={r}
              fill="none"
              stroke={
                niveau === 'inconnu' || niveau === 'indetermine'
                  ? fr.colors.decisions.text.disabled.grey.default
                  : niveauColors(niveau).base
              }
              strokeWidth={6}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90)"
            />
          )
          offset += length
          return segment
        })}
      <circle r={r - 3} fill={fr.colors.decisions.background.default.grey.default} />
      <text
        textAnchor="middle"
        dy={4}
        fontSize={11.5}
        fontWeight={700}
        fill={fr.colors.decisions.text.default.grey.default}
      >
        {total}
      </text>
    </svg>
  )
}
