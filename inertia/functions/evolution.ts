import { fr } from '@codegouvfr/react-dsfr'

// Null si l'évolution est incalculable : moins de deux valeurs, ou départ à 0
export function getEvolutionPercent(values: number[]): number | null {
  const start = values[0]
  const end = values[values.length - 1]
  if (values.length < 2 || start === 0) return null
  return Math.round(((end - start) / start) * 100)
}

export function formatEvolution(percent: number | null): string {
  if (percent === null) return '–'
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : ''
  return `${sign}${Math.abs(percent).toLocaleString('fr-FR')} %`
}

export function getEvolutionColor(percent: number | null): string {
  if (!percent) return fr.colors.decisions.text.mention.grey.default
  return percent > 0
    ? fr.colors.decisions.text.default.success.default
    : fr.colors.decisions.text.default.warning.default
}
