export const DEFAULT_TIME_ZONE = 'Europe/Paris'

export function formatDateFr(
  date: Date | string | null | undefined,
  timeZone: string = DEFAULT_TIME_ZONE
): string {
  if (!date) return '—'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fr-FR', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatNumericDateFr(
  date: Date | string,
  timeZone: string = DEFAULT_TIME_ZONE
): string {
  return new Date(date).toLocaleDateString('fr-FR', { timeZone })
}
