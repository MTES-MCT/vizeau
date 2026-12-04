const TIME_ZONE = 'Europe/Paris'

export function formatDateFr(date: Date | string | null | undefined): string {
  if (!date) return '—'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fr-FR', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatNumericDateFr(date: Date | string): string {
  return new Date(date).toLocaleDateString('fr-FR', { timeZone: TIME_ZONE })
}
