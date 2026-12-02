import { fr } from '@codegouvfr/react-dsfr'

function firstNonNullIndex(values: (number | null)[]): number {
  return values.findIndex((value) => value !== null)
}

export function lastNonNullIndex(values: (number | null)[]): number {
  return values.findLastIndex((value) => value !== null)
}

/**
 * Évolution en pourcentage, arrondie à l'unité, entre la première et la dernière valeur non
 * nulle d'une série. Null si elle est incalculable (moins de deux valeurs, ou départ à 0).
 */
export function getEvolutionPercent(values: (number | null)[]): number | null {
  const first = firstNonNullIndex(values)
  const last = lastNonNullIndex(values)
  if (first === -1 || first === last) return null
  const start = values[first] as number
  const end = values[last] as number
  if (start === 0) return null
  return Math.round(((end - start) / start) * 100)
}

export function formatEvolution(percent: number | null): string {
  if (percent === null) return '–'
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : ''
  return `${sign}${Math.abs(percent).toLocaleString('fr-FR')} %`
}

export function getEvolutionColor(percent: number | null): string {
  if (percent === null || percent === 0) return fr.colors.decisions.text.mention.grey.default
  return percent > 0
    ? fr.colors.decisions.text.default.success.default
    : fr.colors.decisions.text.default.warning.default
}
