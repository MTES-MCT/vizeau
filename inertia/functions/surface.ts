const hectaresFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

export function formatHectares(value: number): string {
  if (value > 0 && value < 1) return '< 1'
  return hectaresFormatter.format(Math.round(value))
}
